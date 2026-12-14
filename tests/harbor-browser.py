"""Play the harbor through La bàn in Chromium and WebKit."""
import os
import re
from pathlib import Path
from contextlib import contextmanager
from playwright.sync_api import expect, sync_playwright

BASE = os.environ['BASE_URL']
KEY = 'vuontoan-v1'


def saved(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', KEY)


def control(page, name, value=None):
    suffix = '' if value is None else f'[data-value="{value}"]'
    return page.locator(f'[data-harbor="{name}"]{suffix}')


def press(page, name, value=None):
    control(page, name, value).press('Enter')


def enter_compass(page):
    page.locator('.nav [data-nav=island]').click()
    page.locator('[data-act=hud-missions]').click()


def click_harbor(page):
    page.locator('[data-act=harbor]').click()


def unlock_compass(page):
    enter_compass(page)
    assert page.locator('[data-act=harbor]').count() == 0
    page.locator('.expedition [data-mission=m01]').tap()
    for step in range(9):
        if step in (3,6): page.locator("#island-replay").tap()
        session = saved(page)['session']
        question = session['questions'][session['index']]
        page.locator(f'[data-answer="{question["choices"].index(question["answer"])}"]').tap()
        page.locator('#next').tap()
    page.locator('#island-build').tap()
    page.locator('[data-act=hud-close-help]').first.tap()
    page.locator('[data-act=hud-missions]').tap()
    expect(page.locator('[data-act=harbor]')).to_contain_text('Xây bến đầu tiên')


def groups(*sizes):
    start = 0
    result = []
    for count in sizes:
        result.append(list(range(start,start+count)))
        start += count
    return result


STORY = [
    ('option',1), ('bins',[[3,0]]), ('answer',18), ('bins',groups(4,4)), ('clock',(8,30)), ('answer',13),
    ('option',1), ('bins',groups(5,5,0,0,0)), ('answer',3), ('bins',[[3,0],[2,1]]), ('bins',[[4,2],[5,3]]), ('answer',7),
    ('option',1), ('bins',groups(6,6)), ('bins',[[3,4]]), ('bins',[[0,2,4]]), ('bins',groups(5,4,3)), ('option',0),
    ('bins',[[1,3,2,0]]), ('bins',[[0,1,2,4,5,6,7,9,10]]), ('bins',groups(7,7)), ('amount','370'), ('clock',(9,15)), ('date','2026-05-02'),
    ('bins',[[2,0],[3,1]]), ('answer',150), ('bins',groups(5,5,5)), ('date','2026-05-15'), ('amount','50'), ('bins',groups(2,2,2,2,2,2)),
    ('option',1), ('bins',[[2,3,1]]), ('bins',groups(5,5,5)), ('bins',groups(5,5,5)), ('option',1), ('bins',groups(6,6)),
]


def supply(page, kind, answer):
    if kind == 'bins':
        for index, pieces in enumerate(answer):
            for piece in pieces:
                press(page,'piece',piece)
                press(page,'target',index)
    elif kind == 'clock':
        hour, minute = answer
        for _ in range(min(hour,12-hour)):
            press(page,'hour',1 if hour<6 else -1)
        for _ in range(min(minute,60-minute)//5):
            press(page,'minute',1 if minute<30 else -1)
    elif kind == 'amount':
        control(page,'amount').press_sequentially(answer)
    elif kind == 'date':
        if not control(page,'answer',answer).count():
            press(page,'month',1)
        press(page,'answer',answer)
    else:
        press(page,kind,answer)


def fail_write(page):
    page.evaluate("""() => {
      window.nativeSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {throw new DOMException('Quota', 'QuotaExceededError')};
    }""")


def restore_writer(page):
    page.evaluate('() => {Storage.prototype.setItem = window.nativeSetItem}')


def finish_story(page, index, quota=False):
    press(page,'begin')
    supply(page,*STORY[index])
    if quota:
        before = saved(page)
        fail_write(page)
    press(page,'check')
    if quota:
        expect(control(page,'retry')).to_be_visible()
        assert saved(page) == before
        assert not page.locator('.harbor-receipt').count()
        restore_writer(page)
        press(page,'retry')
    expect(page.locator('.harbor-receipt')).to_be_visible()
    assert len(saved(page)['harbor']['builtLayouts']) == index+1


def lighthouse(page):
    control(page,'lighthouse').click()
    page.locator('[data-region=turtle-bay]').click()
    page.locator('[data-mission=turtle-bay-1]').click()
    board=page.locator('.exploration-activity')
    for _ in range(3):
        session=saved(page)['session']
        q=session['questions'][session['index']]
        spec=q['data']
        token=0
        if spec['mode']=='load':
            for i in range(len(spec['labels'])):
                board.locator(f'[data-action=bin][data-value="{i}"]').click()
                for _ in range(int(q['answer'])):
                    board.locator(f'[data-action=choose][data-value="{token}"]').click()
                    token+=1
        else:
            board.locator(f'[data-action=choose][data-value="{spec["labels"].index(q["answer"])}"]').click()
        page.locator('#activity-check').click()
        page.locator('#next').click()
    page.locator('#exp-return').click()
    page.locator('[data-act=exp-map]').click()
    click_harbor(page)


def finish_pipes(page):
    press(page,'begin')
    control(page,'piece',3).tap()
    control(page,'target',0).tap()
    control(page,'valve').tap()
    expect(page.locator('.harbor-water-status')).to_contain_text('dừng ở 5 m')
    assert page.locator('.harbor-water').first.evaluate('el => getComputedStyle(el).animationName') == 'none'
    control(page,'piece',0).tap()
    before=saved(page)['harbor']
    page.reload()
    enter_compass(page)
    click_harbor(page)
    expect(control(page,'piece',0)).to_have_attribute('aria-pressed','true')
    assert saved(page)['harbor']==before
    page.set_viewport_size({'width':844,'height':390})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    lighthouse(page)
    assert saved(page)['harbor']==before
    expedition=saved(page)['island']['exploration']
    assert expedition['turtle-bay-1']['completed']
    page.set_viewport_size({'width':390,'height':844})
    press(page,'target',0)
    supply(page,'bins',[[],[2,1]])
    press(page,'valve')
    expect(page.locator('.harbor-water-status')).to_have_text('Nước đã tới cả hai luống.')
    press(page,'check')
    assert saved(page)['harbor']['builtLayouts']['h10']==[[3,0],[2,1]]
    assert saved(page)['island']['exploration']==expedition


def finish_trip(page):
    while True:
        press(page,'begin')
        har=saved(page)['harbor']
        run=har['activeRun']
        n=run['seed']%7+2
        totals={
            'dock-planks':('bins',[[3,0]]),
            'dock-clock':('clock',(n,15 if n%2 else 30)),
            'garden-water':('bins',[[3,0],[1,2]]),
            'rail-calendar':('date',f'2026-05-0{n}'),
            'market-chart':('option',(1-n)%3),
            'rail-order':('bins',[[3,1,0,2]]),
            'post-address':('answer',n*100+9),
            'post-split':('bins',groups(*([5]*(n%3+2)))),
            'fair-tally':('option',1),
            'fair-tables':('bins',groups(n,n)),
        }
        if run['id']=='market-money':
            base=10 if n>=5 else 5
            diff=n+5-base
            answer=[[6 if base==10 else 4]+([2] if diff>=2 else [])+([0] if diff%2 else [])+([3] if diff==4 else [])]
            supply(page,'bins',answer)
        elif run['id']=='garden-delivery':
            per_boat=3+run['seed']%3
            supply(page,*[('bins',groups(*([2]*(per_boat*2)))),('bins',groups(per_boat,per_boat)),('option',1)][run['index']])
        else:
            supply(page,*totals[run['id']])
        press(page,'check')
        expect(page.locator('.harbor-receipt')).to_be_visible()
        if saved(page)['harbor']['activeRun'] is None:
            return run['id'],run['seed']
        press(page,'next')


def mobile(browser):
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    with check_errors(page):
        page.goto(BASE)
        unlock_compass(page)
        click_harbor(page)
        for index in range(36):
            if index==9:
                finish_pipes(page)
            else:
                finish_story(page,index,quota=(index==5))
            if index<35:
                press(page,'next')
        expect(page.locator('.harbor h1')).to_have_text('Chuông khai hội đã vang!')
        assert page.locator('.harbor-finale li').count()==6
        assert len([obj for obj in saved(page)['island']['worlds'][0]['objects'] if obj['kind'].startswith('harbor-')])==6
        page.get_by_role('button',name='Mở Sổ việc →').click()
        expect(page.locator('.harbor-letter')).to_contain_text('Thư Hải Âu')
        assert page.locator('.harbor-map .built').count()==6
        press(page,'next')
        first=finish_trip(page)
        press(page,'next')
        second=finish_trip(page)
        assert first[0]!=second[0] and first[1]<second[1]
        assert saved(page)['harbor']['completedTrips']==2
        page.reload()
        enter_compass(page)
        click_harbor(page)
        expect(page.locator('.harbor-letter')).to_contain_text('2 việc')
    page.close()


def import_v13(page):
    page.locator('[data-nav=parent]:visible').first.click()
    factors=[int(n) for n in re.findall(r'\d+',page.locator('.parent-gate strong').inner_text())]
    page.locator(f'[data-parent-answer="{factors[0]*factors[1]}"]').click()
    fixture=Path(__file__).with_name('fixtures')/'v13-harbor-backup.json'
    page.locator('#import-file').set_input_files(fixture)
    page.locator('#confirm-dialog').click()
    state=saved(page)
    assert state['version']==16
    assert state['harbor']['builtLayouts']=={}
    assert state['island']['worlds'][0]['voxels']['7,7,0']['material']=='grass'


def desktop(browser):
    page=browser.new_page(viewport={'width':1200,'height':900})
    with check_errors(page):
        page.goto(BASE)
        import_v13(page)
        page.evaluate("""async key => {
          const {SIZE,HEIGHT,groundLevel}=await import("./island-materials.js");
          const s=JSON.parse(localStorage.getItem(key)), w=s.island.worlds[0];
          for (let y=0;y<SIZE;y++) for (let x=0;x<SIZE;x++) for (let z=groundLevel(x,y);z<HEIGHT;z++)
            w.voxels[[x,y,z]]={material:'grass',color:0};
          localStorage.setItem(key,JSON.stringify(s));
        }""",KEY)
        page.reload()
        enter_compass(page)
        page.locator('[data-act=harbor]').press('Enter')
        for index in range(6):
            if index==1:
                press(page,'begin')
                source=control(page,'piece',3)
                target=control(page,'target',0)
                source.drag_to(target)
                assert saved(page)['harbor']['activeRun']['draft']['answer']==[[3]]
                supply(page,'bins',[[0]])
                press(page,'check')
            else:
                finish_story(page,index)
            if index<5:
                press(page,'next')
        assert saved(page)['harbor']['rewardQueue']==['harbor-dock']
        expect(page.locator('.harbor-prize')).to_contain_text('đang chờ bé trong Kho đồ')
        press(page,'reward','harbor-dock')
        expect(page.locator('[data-kind=harbor-dock][data-act=object]')).to_contain_text('Đang chờ đặt')
        page.locator('[data-act=hud-world]').click()
        page.locator('[data-act=world][data-world=world-2]').click()
        page.locator('.island-hotbar [data-act=hud-inventory]').last.click()
        page.locator('[data-act=palette][data-palette=decor]').click()
        page.locator('[data-act=object][data-kind=harbor-dock]').click()
        page.locator('#creative-stage').press('ArrowRight')
        page.locator('#creative-stage').press('Enter')
        state=saved(page)
        assert state['harbor']['rewardQueue']==[]
        assert state['island']['worlds'][1]['objects'][0]['kind']=='harbor-dock'
        page.locator('.island-hotbar [data-act=hud-inventory]').last.click()
        page.locator('[data-tool=erase]').press('Enter')
        page.locator('#creative-stage').press('Enter')
        assert saved(page)['island']['worlds'][1]['objects']==[]
        assert saved(page)['harbor']==state['harbor']
    page.close()



@contextmanager
def check_errors(page):
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    try:
        yield
        assert not errors,errors
    except BaseException:
        directory=Path(os.environ.get('BROWSER_ARTIFACTS_DIR','/tmp/vuon-browser-artifacts'))
        directory.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=directory/'harbor-failure.png',full_page=True)
        raise


engine=os.environ.get('BROWSER_ENGINE','chromium')
with sync_playwright() as playwright:
    if engine=='webkit':
        browser=playwright.webkit.launch()
    else:
        binary=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None)
        browser=playwright.chromium.launch(executable_path=binary,args=['--no-sandbox','--enable-unsafe-swiftshader'])
    try:
        mobile(browser)
        desktop(browser)
    finally:
        browser.close()
print(f'PASS ({engine}): mobile story, pipe resume, exploration, fair and two jobs; desktop v13 import, keyboard, drag and full-world rewards.')
