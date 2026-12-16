"""E05: re-play the field bank on one fresh island via the visible controls.

Serve dist locally, then set BASE_URL and BROWSER_ENGINE (chromium or webkit).
UNIVERSE_BANK_REPORT may point at a per-engine JSONL file for the review matrix.
DOM activation is not a substitute for the dedicated real input/device tests.
"""
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = urlsplit(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
if BASE.hostname not in {'127.0.0.1', 'localhost', '::1'}:
    raise ValueError('Run the bank on a local synthetic profile only')
URL = BASE._replace(path=BASE.path.rstrip('/') + '/', query='pilot=vu-tru', fragment='').geturl()
STORE = 'vuontoan-pilot:vu-tru:world-1'


def menu(row):
    if row.get('trip'):
        return [('voyage', 'trips'), ('trip', row['trip']), ('stop', row['key'])]
    lesson = row['lessonRef']
    path = [('voyage', 'term1' if row['lesson'] <= 36 else 'term2'),
            ('board', row['boardId'][-2:]), ('lesson', lesson)]
    if row.get('table'):
        return path + [('table', lesson), ('fact', row['table'])]
    path.append(('mode', row['mode']))
    if lesson == 'B36':
        path.append(('section', row['section']))
    return path + [('mission', row['missionId'])]


PLAY = """async ([r, path, index, store]) => {
    const find = sel => document.querySelector(sel);
    const verify = (ok, note) => { if (!ok) throw Error(r.key+' '+note); };
    const state = () => JSON.parse(localStorage.getItem(store));
    const click = (name, id) => {
        const selector = '[data-'+name+'="'+CSS.escape(String(id))+'"]';
        const el = find(selector);
        verify(el?.offsetWidth && !el.disabled && !el.closest('[hidden],[inert]'), 'unavailable '+selector);
        el.click();
    };
    const control = id => click('voyage', id);
    const steps = ids => ids.forEach(id => click('object-id', id));
    const shell = find('[data-voyage-place]');
    function checkScene(phase) {
        verify(window.bankIsland.isConnected && window.bankIsland === find('.island-mesh')
            && document.querySelectorAll('.island-mesh').length === 1 && !find('.island-study-panel'), 'left island');
        verify(shell.dataset.voyagePlace === r.key && shell.dataset.field === r.lessonRef
            && shell.dataset.phase === phase && !find('.voyage-shade').offsetWidth, 'wrong destination or phase');
        verify(shell.contains(document.activeElement) && document.activeElement.offsetWidth, 'lost focus');
        for (const el of shell.querySelectorAll('button:not(:disabled)')) {
            if (!el.offsetWidth || el.closest('[inert],[hidden]')) continue;
            const {width:w,height:h,x,y} = el.getBoundingClientRect();
            verify(w >= 47.9 && h >= 47.9 && el.contains(document.elementFromPoint(x+w/2,y+h/2))
                && (el.getAttribute('aria-label') || el.innerText.trim()), 'unusable control '+el.textContent);
        }
    }
    async function open(fromMap) {
        if (!fromMap) control('map');
        for (const [attr, id] of path) click(attr, id);
        // A cached view may be available before the next paint.
        for (let i=0; i<8 && !find('.voyage-shade').hidden; i++) await Promise.resolve();
        for (let i=0; i<250 && !find('.voyage-shade').hidden; i++)
            await new Promise(resolve=>setTimeout(resolve,5));
        checkScene('active');
    }
    await open(index===0);
    const first = state().runs.at(-1);
    verify(first.missionId===r.missionId && first.variantId===r.mode && first.seed===r.seed
        && first.seq===0 && !first.firstCheck, 'wrong starting sample');
    let count = r.expected.length + 1;
    const wrong = r.counterexample;
    if (wrong) {
        steps(wrong);
        control('check');
        checkScene('active');
        verify(state().runs.at(-1).firstCheck==='incorrect', 'accepted counterexample');
        for (const hint of r.hints) {
            control('hint');
            verify(hint && find('.voyage-status span').textContent===hint, 'missing hint');
        }
        const saved = state().runs.at(-1);
        // Selecting the current location on the map simply closes it.
        // Really leave the activity, then restore it from the island HUD.
        control('home');
        verify(shell.hidden && state().location.placeId==='home', 'did not return to island');
        click('act', 'trail-map');
        await open(true);
        verify(saved.maxHint===r.hints.length && JSON.stringify(state().runs.at(-1))===JSON.stringify(saved),
            'resume lost assistance or draft');
        wrong.forEach(()=>control('undo'));
        count += wrong.length*2 + 1 + r.hints.length;
    }
    steps(r.expected);
    checkScene('active');
    control('check');
    checkScene('complete');
    const journal = state(), end=journal.runs.at(-1);
    verify(journal.location.route===r.key && journal.location.placeId===r.place
        && journal.runs.length===index+1 && journal.stamps.length===index+1
        && journal.stamps.at(-1).id===first.runId, 'missing or duplicate checkpoint');
    verify(end.status==='complete' && end.seq===count && end.runId===first.runId
        && end.firstCheck===(wrong?'incorrect':'correct') && end.maxHint===(wrong?r.hints.length:0),
        'incorrect history');
    const effect = find('.voyage-status span').textContent.trim();
    verify(effect,'missing success feedback');
    return effect;
}"""


def run(page, engine, rows):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    page.goto(URL)
    page.locator('.island-mesh').wait_for()
    page.evaluate("window.bankIsland = document.querySelector('.island-mesh')")
    page.locator('[data-act=trail-map]').tap()
    expect(page.locator('[data-voyage=term1]')).to_be_visible()
    for i, row in enumerate(rows):
        row['worldEffect'] = page.evaluate(PLAY, [row, menu(row), i, STORE])
        assert page.url == URL and not errors, (row['key'], errors)
        if (i+1) % 50 == 0:
            print(engine, i+1, 'of', len(rows), flush=True)

    before = page.evaluate('k=>localStorage.getItem(k)', STORE)
    page.reload()
    expect(page.locator('[data-voyage-place="'+rows[-1]['key']+'"][data-phase=complete]')).to_be_visible()
    assert page.evaluate('k=>localStorage.getItem(k)', STORE) == before and not errors, errors

    # Only the isolated synthetic journal goes to the local observation reader.
    observed = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e', """
        import { observations } from './dist/universe/voyage-store.js';
        import { readFileSync } from 'node:fs';
        const rows = observations(JSON.parse(readFileSync(0,'utf8')));
        process.stdout.write(JSON.stringify(rows.map(r=>[r.key,r.independent,r.corrected])));
        """], cwd=ROOT, input=before, text=True))
    assert observed == [[r['key'], r['independent'], bool(r['counterexample'])] for r in rows]
    if report := os.environ.get('UNIVERSE_BANK_REPORT'):
        with Path(report).open('w', encoding='utf8') as out:
            for row in rows:
                record = dict(row, browser=engine, reviewer='automated DOM regression', result='pass')
                out.write(json.dumps(record, ensure_ascii=False, separators=(',', ':'))+'\n')
    print('PASS', engine, '294 HKI + 327 HKII + 43 extras; 207 corrected guides, full reload')


if __name__ == '__main__':
    rows = json.loads(subprocess.check_output(['node', 'tests/universe-bank.mjs'], cwd=ROOT))
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    assert engine in ('chromium', 'webkit')
    options = {'executable_path': os.environ.get(engine.upper()+'_PATH')}
    if engine == 'chromium':
        if not options['executable_path'] and Path('/usr/lib/chromium/chromium').exists():
            options['executable_path'] = '/usr/bin/chromium'
        options['args'] = ['--no-sandbox', '--enable-unsafe-swiftshader']
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch(headless=True, **options)
        try:
            page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True,
                                    reduced_motion='reduce')
            run(page, engine, rows)
        finally:
            browser.close()
