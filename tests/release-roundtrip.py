"""Offline compatibility check between *actual builds*, not relabelled JSON.

Use: python3 tests/release-roundtrip.py --v15 /path/to/v15 --rollback /path/to/v16
Each path is a checkout containing dist/. --candidate defaults to this checkout.
Routes are intercepted in a disposable browser context; no hosted service or real
progress is read. The rollback target is the old v16; v15 MUST refuse v16 writes.
"""
import argparse
import tempfile
import shutil
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ORIGIN = 'http://127.0.0.1:4173'
KEY = 'vuontoan-v1'

# Run this factory in the historical source tree. Do not import current factories
# or rely on a changed registry to check its own saved identifiers.
SEED = """async kind => {
  const {fresh,KEY,validState} = await import('./state.js');
  const {recordMission,missionQuestion} = await import('./island.js');
  const {stageQuestions} = await import('./quests.js');
  const {initialInteraction,updateInteraction} = await import('./activities.js');
  const {validSession} = await import('./session-validation.js');
  const s=fresh();
  recordMission(s.island,'m01',3,2);
  s.island.worlds[0].voxels['7,7,0']={material:'grass',color:0};
  s.rewards=['practice:1','test:1'];
  s.results[1]={best:5,last:4,attempts:2};
  s.days=['2026-11-15'];
  s.sync={enabled:true,lastSyncedRevision:3};
  s.storageRevision=42;
  s.quests['ten:1:1']={best:6,last:5,attempts:2};
  const base={engine:2,lesson:7,phase:'practice',matched:[],index:0,score:0,
              wrong:false,answered:false,attempts:0,context:'garden'};
  if(kind==='quest'){
    const questId='detective:1:1';
    s.session={...base,game:'detective',questId,questions:stageQuestions(questId,{})};
  }else if(kind==='journey'){
    const id='wind-station-1';
    const questions=[4,5,6].map(v=>missionQuestion(id,v,2));
    const interaction=initialInteraction(questions[0]);
    if(s.version===15) updateInteraction(questions[0],interaction,'choose',1);
    else {
      updateInteraction(questions[0],interaction,'journey-choose',questions[0].data.stages[0].correct);
      updateInteraction(questions[0],interaction,'journey-next',0);
    }
    s.session={...base,game:'island',islandMission:id,islandRulesVersion:2,questions,interaction};
  }else if(kind==='finished'){
    for(const region of ['turtle-bay','firefly-forest','floating-market','cloud-bridge',
                         'wind-station','star-observatory']){
      for(let n=1;n<=4;n++)recordMission(s.island,region+'-'+n,3,2);
    }
    s.island.beacon=true;
    for(const id of ['cloud-bridge-3','wind-station-1','floating-market-4']){
      s.island.exploration[id].showcase=true;
    }
  }
  if(!validState(s)||!validSession(s.session,s))throw Error('Invalid synthetic '+kind+' fixture');
  localStorage.setItem(KEY,JSON.stringify(s));
  return s;
}"""


def raw(page):
    return page.evaluate('key=>localStorage.getItem(key)', KEY)


def state(page):
    return json.loads(raw(page))


def unchanged(before, after, fields):
    for field in fields:
        assert after[field] == before[field], f'{field} changed during release handoff'


def parent_panel(page):
    page.locator('[data-nav=parent]:visible').first.click()
    a, b = map(int, re.findall(r'\d+', page.locator('.parent-gate strong').inner_text()))
    page.locator(f'[data-parent-answer="{a*b}"]').click()


class Release:
    def __init__(self, browser, args):
        self.roots = {key: (getattr(args, key) / 'dist').resolve(strict=True)
                      for key in ('v15', 'rollback', 'candidate')}
        # Keep the pinned renderer for recovery, with the v17 reader and its
        # validation dependencies. Use pristine v16 for every legacy seed.
        self.roots['v16'] = self.roots['rollback']
        self.recovery = tempfile.TemporaryDirectory()
        fallback = Path(self.recovery.name) / 'dist'
        shutil.copytree(self.roots['v16'], fallback)
        shutil.copy2(self.roots['candidate'] / 'state.js', fallback / 'state.js')
        shutil.copytree(self.roots['candidate'] / 'adventure', fallback / 'adventure')
        self.roots['rollback'] = fallback
        self.root = self.roots['v15']
        self.ctx = browser.new_context(viewport={'width':390,'height':844}, has_touch=True,
                                       reduced_motion='reduce', service_workers='block')
        self.ctx.route('**/*', self.route)
        self.vault = None
        self.remote_revision = 0
        self.requested_bases = []
        self.errors = []
        self.page = self.ctx.new_page()
        self.page.set_default_timeout(9000)
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))

    def route(self, route):
        req = route.request
        if not req.url.startswith(ORIGIN + '/'):
            return route.abort()   # fonts, etc. never leave this process
        url = urlsplit(req.url)
        if url.path == '/neutral':
            return route.fulfill(content_type='text/html', body='<title>Staging</title>')
        if url.path == '/api/sync/history':
            return route.fulfill(json={'history':[{'revision':2}]})
        if url.path == '/api/sync':
            if req.method == 'PUT':
                body = req.post_data_json
                self.requested_bases.append(body['baseRevision'])
                if body['baseRevision'] != self.remote_revision:
                    return route.fulfill(status=409, json={'currentRevision':self.remote_revision})
                self.vault = body
                self.remote_revision += 1
                return route.fulfill(json={'revision':self.remote_revision})
            if 'revision=2' in url.query:
                return route.fulfill(status=404, json={'error':'Phiên bản không còn trong lịch sử.'})
            if not self.vault:
                return route.fulfill(status=404, json={'error':'Không tìm thấy bản sao.'})
            return route.fulfill(json={**self.vault,'revision':self.remote_revision})
        path = (self.root / (url.path.lstrip('/') or 'index.html')).resolve()
        if self.root not in path.parents or not path.is_file():
            return route.fulfill(status=404, body='Unknown local file')
        route.fulfill(path=path, headers={'Cache-Control':'no-store'})

    def deploy(self, release, view='camp', expect_view=True):
        self.root = self.roots[release]
        self.page.goto(ORIGIN + '/?view=' + view)
        if expect_view:
            selector = '#creative-island[data-view="3d"]' if view=='island' else '[data-daily], [data-resume]'
            expect(self.page.locator(selector).first).to_be_visible()
        assert not self.errors, self.errors

    def seed(self, release, kind):
        self.page.goto(ORIGIN+'/neutral')
        self.page.evaluate('key=>localStorage.removeItem(key)',KEY)
        self.deploy('v16' if release == 'rollback' else release)
        saved = self.page.evaluate(SEED, kind)
        assert saved['version'] == (15 if release=='v15' else 16)
        return saved

    def quest(self):
        p = self.page
        old = self.seed('v15','quest')
        p.add_init_script("""{
          const set=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k==='vuontoan-v1' && sessionStorage.getItem('noSpace'))
              throw new DOMException('quota','QuotaExceededError');
            return set.call(this,k,v);
          }}""")
        original = raw(p)
        p.evaluate("sessionStorage.setItem('noSpace','1')")
        self.deploy('candidate',expect_view=False)
        expect(p.locator('#migration-retry')).to_be_visible()
        p.locator('#migration-retry').click()
        assert raw(p)==original, 'failed migration must preserve all original bytes'
        with p.expect_download() as backup:
            p.locator('#migration-backup').click()
        assert backup.value.path().read_text() == original
        p.evaluate("sessionStorage.removeItem('noSpace')")
        p.locator('#migration-retry').click()
        expect(p.locator('[data-resume]')).to_be_visible()
        migrated = state(p)
        assert migrated['version']==17 and migrated['storageRevision']>old['storageRevision']
        unchanged(old,migrated,['sync','results','rewards','quests','island','session'])
        p.locator('[data-resume]').click()
        stale = self.ctx.new_page()
        stale.goto(ORIGIN+'/?view=camp')
        expect(stale.locator('.migration-gate')).to_contain_text('thẻ khác')
        for index in range(6):
            if index==3:
                p.locator('[data-context=garden]').click()
            q = state(p)['session']['questions'][index]
            p.locator(f'[data-answer="{q["choices"].index(q["answer"])}"]').click()
            if index==0:
                answered = state(p)
                assert answered['session']['answered'] and answered['session']['score']==1
                stale.close()
                self.deploy('rollback')
                unchanged(answered,state(p),['sync','session','island','quests','rewards'])
                p.locator('[data-resume]').click()
                expect(p.locator('#next')).to_be_visible()
            if index==2:
                self.deploy('candidate')
                p.locator('[data-resume]').click()
            if index == 5:
                # The answer was saved but the final award cannot be committed.
                # Retrying must not grant two attempts, two badges, or two payouts.
                before = raw(p)
                p.evaluate("sessionStorage.setItem('noSpace','1')")
                p.locator('#next').click()
                expect(p.locator('#storage-note')).to_be_visible()
                assert raw(p) == before, 'failed award commit changed saved bytes'
                p.evaluate("sessionStorage.removeItem('noSpace')")
            p.locator('#next').click()
        done = state(p)
        assert done['session']['phase']=='result' and done['session']['questStarsGained']==3
        assert done['quests']['detective:1:1']=={'best':6,'last':6,'attempts':1}
        for build in ('rollback','candidate'):
            self.deploy(build)
            expect(p.locator('[data-resume]')).to_have_count(0)
            unchanged(done,state(p),['results','rewards','quests','workshop','learningHistory','island'])
        # Let the outgoing v16 page finish its legitimate pagehide write
        # before capturing the exact bytes that v15 must not overwrite.
        p.goto(ORIGIN+'/neutral')
        before = raw(p)
        self.deploy('v16',expect_view=False)
        expect(p.locator('.migration-gate')).to_contain_text('mới hơn')
        assert raw(p)==before, 'old v16 code overwrote a v17 save'
        self.deploy('v15',expect_view=False)
        expect(p.locator('.migration-gate')).to_contain_text('mới hơn')
        assert raw(p)==before, 'old v15 code overwrote a v16 save'
        self.deploy('candidate')
        print('PASS: v15 quota retry + exact backup, two tabs, answered quest across rollback, award quota retry, no duplicate rewards, v15 read-only.')

    def journeys(self):
        p = self.page
        for version in ('v15','rollback'):
            original=self.seed(version,'journey')
            for release in ('candidate','rollback','candidate'):
                self.deploy(release)
                expect(p.locator('[data-resume]')).to_be_visible()
                p.locator('[data-resume]').click()
                expect(p.locator('.exploration-activity')).to_be_visible()
                if version=='rollback':
                    expect(p.locator('.journey-board')).to_be_visible()
                unchanged(original,state(p),['session','island','quests','sync'])
        # Generate one new v2 question through the candidate's own checkpoint,
        # then roll it back while the student is in the middle of the card.
        self.seed('rollback','base')
        self.deploy('candidate','island')
        p.locator('[data-act=trail-map]').click()
        p.locator('[data-stop=clock]').click()
        p.locator('[data-act=trail-interact]').click()
        expect(p.locator('.journey-board')).to_be_visible()
        if p.locator('#activity-understood').is_visible():
            p.locator('#activity-understood').click()
        p.locator('.journey-board [data-action=journey-choose]').first.click()
        p.locator('.journey-board [data-action=journey-next]').click()
        midway=state(p)
        assert midway['session']['interaction']['step']==1
        self.deploy('rollback')
        p.locator('[data-resume]').click()
        expect(p.locator('.journey-board')).to_be_visible()
        unchanged(midway,state(p),['session','island','quests','sync'])
        print('PASS: legacy, featured and candidate-written journey interactions across rollback.')

    def island(self):
        p = self.page
        original = self.seed('rollback','finished')
        self.deploy('candidate','island')
        expect(p.locator('.trail-pins [data-special-badge]')).to_have_count(3)
        stage = p.locator('#creative-stage')
        stage.focus()
        stage.press('ArrowRight')
        expect(stage).to_have_attribute('data-rabbit','9,8')
        expect(stage).to_be_focused()
        p.locator('[data-act=trail-build]').tap()
        p.locator('[data-cell="10,10"]').tap()
        expect(p.locator('[data-spark]')).to_have_count(0)
        built = state(p)
        assert len(built['island']['exploration'])==24
        unchanged(original['island'],built['island'],['beacon','exploration','missions'])
        assert set(built['island']['worlds'][0]['voxels'])=={'7,7,0','10,10,0'}
        for release in ('rollback','candidate'):
            self.deploy(release,'island')
            expect(p.locator('.trail-pins [data-special-badge]')).to_have_count(3)
            unchanged(built,state(p),['island','results','rewards','quests','workshop'])
        print('PASS: 24 milestones, 3 showcases, keyboard movement, reduced-motion touch build and rollback.')

    def backup(self):
        p = self.page
        self.deploy('candidate')
        parent_panel(p)
        p.locator('#passport').fill('ABCDEFGHIJKLMNOPQRSTUVWXY2')
        before = raw(p)
        p.locator('#cloud-load').click()
        expect(p.locator('#cloud-status')).to_contain_text('Không tìm thấy bản sao.')
        expect(p.locator('#confirm-dialog')).to_have_count(0)
        assert raw(p)==before, 'missing remote vault changed a local save'
        p.locator('#cloud-history').click()
        p.locator('#cloud-status button').click()
        expect(p.locator('#cloud-status')).to_contain_text('Phiên bản không còn trong lịch sử.')
        expect(p.locator('#confirm-dialog')).to_have_count(0)
        assert raw(p)==before, 'expired vault history changed a local save'
        # A vault now exists at the exact revision of the old local receipt.
        # A pasted passport after a reload has not been linked to that receipt:
        # coincidence is not authorization to replace this other vault.
        self.remote_revision = state(p)['sync']['lastSyncedRevision']
        assert self.remote_revision == 3
        p.locator('#cloud-save').click()
        expect(p.locator('#cloud-status')).to_contain_text('Đám mây đang ở bản 3')
        p.locator('#cancel-dialog').click()
        assert self.requested_bases == [0] and self.vault is None
        assert raw(p) == before, 'cancelling a conflict changed a local save'
        p.locator('#cloud-save').click()
        p.locator('#confirm-dialog').click()
        expect(p.locator('#cloud-status')).to_contain_text('Đã sao lưu an toàn bản 4.')
        assert self.requested_bases == [0,0,3]
        assert 'ciphertext' in self.vault and 'island' not in self.vault and 'session' not in self.vault
        assert state(p)['sync']['lastSyncedRevision'] == 4
        # A second save to the confirmed passport can use the acknowledged base.
        p.locator('#cloud-save').click()
        expect(p.locator('#cloud-status')).to_contain_text('Đã sao lưu an toàn bản 5.')
        assert self.requested_bases == [0,0,3,4]
        uploaded = state(p)
        assert uploaded['sync']['lastSyncedRevision']==5
        self.seed('rollback','quest')
        self.deploy('candidate')
        parent_panel(p)
        p.locator('#passport').fill('ABCDEFGHIJKLMNOPQRSTUVWXY2')
        before = raw(p)
        p.locator('#cloud-load').click()
        p.locator('#cancel-dialog').click()
        assert raw(p)==before, 'cancelled cloud restore changed local progress'
        p.locator('#cloud-load').click()
        with p.expect_download() as backup:
            p.locator('#confirm-dialog').click()
        assert json.loads(backup.value.path().read_text())['session']==json.loads(before)['session']
        expect(p.locator('#toast')).to_contain_text('Đã khôi phục')
        for release in ('rollback','candidate'):
            self.deploy(release)
            restored=state(p)
            assert restored['session'] is None
            unchanged(uploaded,restored,['sync','results','rewards','quests','island','workshop'])
        print('PASS: unavailable vault, revision collision, encrypted save, cancel, pre-restore download and restored rollback.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--v15',type=Path,required=True)
    parser.add_argument('--rollback',type=Path,required=True)
    parser.add_argument('--candidate',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--engine',choices=('chromium','webkit'),default='chromium')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=getattr(pw,args.engine).launch(executable_path=os.getenv(args.engine.upper()+'_PATH'))
        try:
            release=Release(browser,args)
            release.quest()
            release.journeys()
            release.island()
            release.backup()
            assert not release.errors, release.errors
            release.ctx.close()
        finally:
            browser.close()
