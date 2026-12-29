"""Start from the real homepage, including interrupted and assisted play."""
import os
from playwright.sync_api import sync_playwright

engine = os.getenv('BROWSER_ENGINE','chromium')
with sync_playwright() as pw:
    browser = getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'),
        args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    page = browser.new_page(viewport={'width':360,'height':640},has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(os.getenv('BASE_URL','http://localhost:4173').split('?')[0])
    def control(key):
        return page.locator('[data-gem="'+key+'"]')
    def enter():
        page.locator('[data-act=adventure-egg]').tap()
    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).adventure")
    enter()
    for i in range(5):
        page.locator('[data-gem^=start-]').first.press('Enter')
        if i==0:
            control('pick-1').tap()
            control('submit').tap()
            assert state()['checkpoints']['companion']['wrong']
            page.reload()
            enter()
            assert control('pick-1').get_attribute('aria-pressed')=='true'
            control('clear').tap()
        if i==2:
            page.set_viewport_size({'width':844,'height':390})
        solution=page.evaluate("""async () => {
          const {problemFor}=await import('/adventure/math.js');
          const run=JSON.parse(localStorage.getItem('vuontoan-v1')).adventure.checkpoints.companion;
          return problemFor(run.id,run.seed).solution;
        }""")
        for j,row in enumerate(solution):
            if j:
                control('bin-'+str(j)).tap()
            for index in row:
                control('pick-'+str(index)).tap()
        if i==4:
            page.evaluate("""() => {
              window.saveItem=Storage.prototype.setItem;
              Storage.prototype.setItem=function(k,v){
                if(k==='vuontoan-v1') throw new DOMException('full','QuotaExceededError');
                return window.saveItem.call(this,k,v);
              }
            }""")
            control('submit').tap()
            assert len(state()['completed'])==4
            page.evaluate('Storage.prototype.setItem=window.saveItem; void 0')
            control('retry').tap()
        else:
            control('submit').tap()
        assert len(state()['completed'])==i+1
    control('map').tap()
    for region in ('city','detective'):
        assert control('region-'+region).is_enabled()
    control('region-city').tap()
    control('district').tap()
    control('place').tap()
    assert sum(map(len,state()['life']['districts'].values()))==1
    control('undo').tap()
    assert not any(state()['life']['districts'].values())
    control('map').tap()
    control('album').tap()
    control('photo').tap()
    control('photo-0').tap()
    with page.expect_download() as download:
        control('download').tap()
    assert download.value.path().stat().st_size>5000
    assert not errors,errors
    browser.close()
    print('PASS',engine,'egg, reload, retry, rotation and branching')
