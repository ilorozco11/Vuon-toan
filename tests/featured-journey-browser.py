"""Exercise five featured cards through the actual 3D journey without production data."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.environ['BASE_URL']
KEY = 'vuontoan-v1'
ROUTES = [
    ('bridge','cloud-bridge-3'), ('bridge','cloud-bridge-4'), ('clock','wind-station-1'),
    ('market','floating-market-3'), ('market','floating-market-4')
]

def session(page):
    return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session")

def start(page, marker, mission):
    page.goto(BASE)
    page.evaluate("""async id=>{
      const {fresh,KEY}=await import('/state.js');
      const {recordMission}=await import('/island.js');
      const {explorationRegion,explorationMission}=await import('/island-exploration.js');
      const s=fresh(); recordMission(s.island,'m01',2,2);
      for(const m of explorationRegion(explorationMission(id).region).missions){
        if(m.id===id)break; recordMission(s.island,m.id,2,2);
      }
      localStorage.setItem(KEY,JSON.stringify(s));
    }""", mission)
    page.reload()
    expect(page.locator('#creative-island[data-view="3d"]')).to_be_visible()
    page.locator('[data-act=trail-map]').click()
    page.locator(f'[data-stop="{marker}"]').click()
    page.locator('[data-act=trail-interact]').click()
    expect(page.locator('.journey-board')).to_be_visible()
    assert session(page)['islandMission']==mission

def plan(page):
    return page.evaluate("""async()=>{
      const s=JSON.parse(localStorage.getItem('vuontoan-v1')).session;
      const {demonstrate}=await import('/activities.js');
      return demonstrate(s.questions[s.index],3);
    }""")

def action(page, act, index=None):
    target=f'[data-action="{act}"]'+(f'[data-value="{index}"]' if index is not None else '')
    page.locator('.exploration-activity '+target).click()

launch = os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/lib/chromium/chromium') else None)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=launch,args=['--no-sandbox','--enable-unsafe-swiftshader'])
    for i,(marker,mission) in enumerate(ROUTES):
        page=browser.new_page(viewport={'width':390 if i%2==0 else 1280,'height':844},has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(8500)
        start(page,marker,mission)
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        hint=page.locator('#activity-understood')
        if hint.is_visible():hint.click()
        q=session(page)['questions'][0]
        assert q['policyVersion']==2
        solution=plan(page)
        stages=q['data']['stages']
        for index in range(len(stages)):
            for pos in solution[('left','right','line')[index]]:action(page,'journey-choose',pos)
            if index==len(stages)-1:break
            assert not page.locator('#activity-check').is_visible()
            action(page,'journey-next',0)
            if i==0 and index==0:
                saved=session(page)
                for _ in range(2):
                    page.reload()
                    page.locator('.trail-default [data-act=mission]').click()
                    expect(page.locator('.journey-board')).to_be_visible()
                    new=session(page)
                    assert new['interaction']==saved['interaction']
                    assert new['questions']==saved['questions']
                    assert new['score']==saved['score']==0
        page.locator('#activity-check').click()
        assert session(page)['score']==1 and session(page)['answered']
        page.locator('#next').click()
        for index in (1,2):
            assert session(page)['questions'][index]['policyVersion']==1
            for pos in plan(page)['selected']:
                action(page,'choose',pos)
            page.locator('#activity-check').click()
            assert session(page)['score']==index+1
            page.locator('#next').click()
        assert session(page)['phase']=='result'
        if mission in ('cloud-bridge-3','wind-station-1','floating-market-4'):
            assert session(page)['islandShowcase']==mission.rsplit('-',1)[0]
            page.locator('#exp-return').click()
            expect(page.locator('#creative-island[data-view="3d"]')).to_be_visible()
            assert session(page) is None
            region=mission.rsplit('-',1)[0]
            badge=page.locator(f'.trail-pins [data-special-badge="{region}"]')
            expect(badge).to_have_count(1)
            page.reload()
            expect(badge).to_have_count(1)
            expect(page.locator('.trail-title')).not_to_have_text('Đã hoàn thành thử thách!')
        assert not errors,errors
        page.close()
    browser.close()
print('PASS: five featured cards through 3D, paused-step restore, legacy transfer cards, region result and return.')
