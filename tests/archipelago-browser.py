"""Run the story with sound off and keyboard controls on the selected engine."""
import os
from playwright.sync_api import sync_playwright

def journey(browser):
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.goto(os.environ['BASE_URL'])
    p.evaluate("""async()=>{
      const {fresh,KEY}=await import('/state.js'),{recordMission}=await import('/island.js')
      const s=fresh();s.sound=false;recordMission(s.island,'m01',3,s.island.rulesVersion)
      localStorage.setItem(KEY,JSON.stringify(s))
    }""")
    def enter():
        p.reload()
        for selector in ['.nav [data-nav=island]','[data-act=hud-missions]','[data-act=archipelago]']:
            p.locator(selector).press('Enter')
    def state():
        return p.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).archipelago")
    def press(*actions):
        for key in actions:
            if ':' in key:
                act,v=key.split(':')
                sel=f'[data-harbor="{act}"][data-value="{v}"]'
            else:sel=f'[data-arch="{key}"]'
            p.locator(sel).press('Enter')
    def split(n):
        return [k for i in range(n) for k in (f'piece:{i}',f'target:{int(i>=n//2)}')]
    def steps(*ns):return ['add-'+str(n) for n in ns]
    balance=['piece:0','target:0','piece:1','target:0','piece:2','target:1','piece:3','target:1']
    solutions=[
      ['pair-0','pair-1','pair-2','pair-3','pick-2','answer:8'],['hour:1']*2,steps(5,5),
      ['piece:0','target:1'],['pick-0'],steps(2,2,2,2,2,2),
      ['play','answer:8'],steps(2,2),steps(5,5),split(8),['pick-2','add-2'],steps(5,2,2,1),
      steps(2,2,2,2),steps(5,5,5,5),split(6),['chance0-0','chance1-1','chance2-2'],
      ['answer:6'],steps(5,5,2,2,2,2,2)+['pick-1'],['pick-1','cell-0','cell-2'],balance,
      ['piece:4','target:0','piece:2','target:0'],steps(5,5,-1),['hour:1']*2,
      balance+['pick-1','color-2']+steps(5,5)]
    try:
        enter()
        for i,actions in enumerate(solutions):
            press('next',*actions)
            if i==2:
                before=state()['active']
                press('exit')
                for selector in ['[data-act=harbor]','[data-harbor=compass]','[data-region=turtle-bay]','[data-act=exp-map]','[data-act=archipelago]']:
                    p.locator(selector).press('Enter')
                assert state()['active']==before
            if i==5:
                before=state()
                enter()
                assert state()==before
                p.evaluate("""()=>{const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
                 if(k==='vuontoan-v1'){Storage.prototype.setItem=orig;throw Error('quota')}orig.call(this,k,v)}}""")
                press('check')
                assert state()==before
                press('retry')
            else:press('check')
            assert len(state()['solutions'])==i+1,i
        press(*(['stage']*5),'word-0','word-1','show')
        assert p.locator('[data-fruit]').count()==20
        assert state()['name']==[0,1]
        press('show','map')
        for trip in range(8):
            p.locator('.arch-grid summary').nth(trip//2).press('Enter')
            p.locator(f'.arch-grid [data-arch="start-{24+trip}"]').press('Enter')
            k=state()['active']['seed']%4
            actions=[
                ['hour:1']*k+[f'pick-{k}'],
                steps(3+k,7),
                steps(3+k,1,1,1,1,1),
                [f'pick-{k}',f'add-{k+1}'],
                [f'row-{k}']+steps(5,5,*([2]*k)),
                [f'answer:{6+2*k}'],
                steps(*[[3,3,3,-1],[5,2,2,2,-2],[7,2,2,2,-3],[9,2,2,2,-4]][k]),
                []
            ][trip]
            if trip==7:
                for field,moves in [('bins',balance),('fee',[b for n in [[4],[4,0],[4,2],[4,2,0]][k] for b in (f'piece:{n}','target:0')])]:
                    for move in moves:
                        action,value=move.split(':')
                        p.locator(f'[data-box="{field}"] [data-harbor="{action}"][data-value="{value}"]').press('Enter')
            press(*actions,'check')
            assert state()['active'] is None,trip
        assert len(state()['pets'])==3
        p.locator('.arch-grid summary').first.tap()
        p.locator('.arch-grid [data-arch="start-3"]').tap()
        p.set_viewport_size({'width':1000,'height':1050})
        source=p.locator('[data-harbor=piece][data-value="0"]')
        dest=p.locator('[data-harbor=target][data-value="1"]')
        source.drag_to(dest)
        assert 0 in state()['active']['d']['bins'][1]
        press('check')
        assert state()['active'] is None
        assert not errors,errors
    except Exception:
        print(errors,p.locator('body').inner_text()[:650])
        raise

with sync_playwright() as pw:
    for engine in [getattr(pw,os.environ.get('BROWSER_ENGINE','chromium'))]:
        browser=engine.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--no-sandbox','--enable-unsafe-swiftshader']) if engine.name=='chromium' else engine.launch()
        journey(browser)
        browser.close()
        print('PASS',engine.name)
