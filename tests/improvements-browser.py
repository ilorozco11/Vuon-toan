"""Focused feedback regression: real browser + local storage; cloud transport is stubbed."""
import os, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
BASE_URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173')
ARTIFACTS = Path('/tmp/vuon-browser-artifacts')
ARTIFACTS.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None), args=['--no-sandbox'])
    for width, height in [(390, 844), (834, 1194), (1280, 900)]:
        context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=True)
        context.add_init_script('''window.voiceList=[];window.spoken=[];window.cancelCount=0;
        const synth=new EventTarget();synth.getVoices=()=>window.voiceList;synth.cancel=()=>window.cancelCount++;synth.speak=u=>window.spoken.push(u);
        Object.defineProperty(window,'speechSynthesis',{value:synth});window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};''')
        page = context.new_page(); errors = [];page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE_URL)
        def state(): return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))")
        def parent():
            page.locator('[data-nav="parent"]:visible').first.click()
            if page.locator('.parent-gate').count():
                nums = [int(n) for n in re.findall(r'\d+', page.locator('.parent-gate strong').inner_text())]
                page.locator(f'[data-parent-answer="{nums[0]*nums[1]}"]').click()
        assert page.locator('.hero .btn:visible').count() == 1
        assert not page.locator('.curriculum-link').is_visible()
        page.screenshot(path=str(ARTIFACTS / f'today-{width}.png'), full_page=True)
        page.locator('[data-daily]').click();assert len(state()['session']['questions']) == 6
        expect(page.locator('#speak-prompt')).to_be_disabled()
        page.evaluate("voiceList=[{lang:'vi-VN'}];speechSynthesis.dispatchEvent(new Event('voiceschanged'))")
        expect(page.locator('#speak-prompt')).to_be_enabled();assert page.evaluate('spoken.length') == 0
        page.locator('#speak-prompt').click();expect(page.locator('#speak-prompt')).to_contain_text('Dừng')
        expected = page.evaluate("async()=>{const {cleanMathSpeech}=await import('./speech.js');return cleanMathSpeech(JSON.parse(localStorage.getItem('vuontoan-v1')).session.questions[0].prompt)}")
        assert page.evaluate('spoken[0].text') == expected
        page.locator('#speak-prompt').click();expect(page.locator('#speak-prompt')).to_contain_text('Nghe')
        # A second tab must not overwrite the committed answer when it closes.
        stale = context.new_page();stale.goto(BASE_URL)
        for i in range(6):
            q = state()['session']['questions'][i]
            page.locator(f'[data-answer="{q["choices"].index(q["answer"])}"]').click()
            if i == 0:
                committed = state();stale.close();assert state() == committed
                page.reload();page.locator('[data-resume]').click()
            page.locator('#next').click()
            if state()['session'].get('halfway'): page.locator('[data-context="garden"]').click()
        assert state()['session']['phase'] == 'result'
        page.locator('#finish').click();assert page.locator('[data-resume]').count() == 0
        parent();expect(page.locator('.weekly-report')).to_contain_text('Chưa đủ dữ liệu')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        # Seed a second observed day for the deterministic weekly threshold and drill routing.
        seeded = page.evaluate('''async()=>{const {fresh}=await import('./state.js');const {localDay,shiftDay,emptyLearningHistory}=await import('./learning-history.js');const {recordLearning}=await import('./curriculum.js');const s=fresh(),day=localDay();s.learningHistory=emptyLearningHistory(shiftDay(day,-6));for(let i=0;i<6;i++)recordLearning(s.learning,{phase:'test'},{skill:'mult2',type:'choice',prompt:'Bài '+i,answer:'2'},i<2,shiftDay(day,-(i%2)),s.learningHistory);return s}''')
        page.evaluate("s=>localStorage.setItem('vuontoan-v1',JSON.stringify(s))",seeded);page.reload();parent()
        assert page.locator('[data-weekly-drill]').get_attribute('data-weekly-drill') == 'mult2'
        page.screenshot(path=str(ARTIFACTS / f'parent-{width}.png'), full_page=True)
        original_history = state()['learningHistory']
        with page.expect_download() as download: page.locator('#export').click()
        path = ARTIFACTS / f'backup-{width}.json';download.value.save_as(str(path))
        page.locator('#import-file').set_input_files(str(path));page.locator('#confirm-dialog').click()
        assert state()['learningHistory'] == original_history
        # Restore controls should remain reachable after local import.
        page.locator('.nav [data-nav="home"]').click();parent()
        saved = {}
        def vault(route):
            if route.request.method == 'PUT':
                saved.update(route.request.post_data_json);route.fulfill(json={'revision':1})
            else: route.fulfill(json={**saved,'revision':1})
        page.route('**/api/sync?*',vault);page.route('**/api/sync',vault)
        page.locator('#passport').fill('ABCDEFGHIJKLMNOPQRSTUVWXY2');page.locator('#cloud-save').click()
        expect(page.locator('#cloud-status')).to_contain_text('Đã sao lưu')
        assert 'ciphertext' in saved and 'learningHistory' not in json.dumps(saved)
        page.locator('#cloud-load').click();page.locator('#confirm-dialog').click()
        expect(page.locator('#toast')).to_contain_text('Đã khôi phục bản đám mây')
        assert state()['learningHistory'] == original_history
        page.locator('[data-weekly-drill]').click();assert state()['session']['curriculum']['skill'] == 'mult2'
        page.locator('.nav [data-nav="games"]').click();page.locator('[data-free="family"]').click()
        page.locator('[data-family-answer="adult:0"]').click();assert page.locator('.family-complete').count() == 0
        page.locator('[data-family-answer="child:0"]').click();expect(page.locator('.family-complete')).to_be_visible()
        assert state()['learningHistory'] == original_history
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        context.close()
    browser.close()
print('PASS: Today, six questions, reload, late voices, stop, stale tab, weekly report, local/encrypted backups and family isolation at 390/834/1280px.')
