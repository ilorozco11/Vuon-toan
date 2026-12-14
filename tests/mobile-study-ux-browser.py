"""Mobile visual assertions before Playwright can auto-scroll a covered action."""
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ['BASE_URL'].split('?')[0].rstrip('/') + '/?view=island'
ENGINE = os.environ.get('BROWSER_ENGINE', 'chromium')


def session(page):
    return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session")


def in_view(page, selector):
    # Probe both edges as well as the centre to catch clipping by the exercise
    # panel, fixed navigation, or an award toast. No scrolling in this assertion.
    test = """selector => {
      const e=document.querySelector(selector);
      if(!e)return false;
      const r=e.getBoundingClientRect();
      return r.width>0 && r.height>0 && r.top>=0 && r.bottom<=innerHeight &&
        [r.top+6,r.top+r.height/2,r.bottom-6].every(y=>
          e.contains(document.elementFromPoint(r.left+r.width/2,y)));
    }"""
    try:
        page.wait_for_function(test, arg=selector, timeout=3500)
    except Exception as error:
        raise AssertionError((selector, page.viewport_size, page.locator(selector).bounding_box())) from error


def answer(page, correct=True):
    s = session(page)
    q = s['questions'][s['index']]
    index = next(i for i, value in enumerate(q['choices']) if (value == q['answer']) == correct)
    page.locator(f'[data-answer="{index}"]').tap()


def check_answer(page):
    in_view(page, '#next')
    in_view(page, '.study .feedback')
    page.locator('#next').tap()


def test_review(page):
    page.goto(BASE)
    start = page.locator('.trail-default [data-act=mission]')
    start.tap()
    answer(page, False)
    in_view(page, '.study .feedback')
    expect(page.locator('.feedback')).to_contain_text('bó que')
    page.locator('#hint').tap()
    in_view(page, '.study .feedback')
    expect(page.locator('.feedback')).to_contain_text(' + ')
    answer(page)
    check_answer(page)
    saved = session(page)
    assert saved['index'] == 1 and saved['score'] == 0
    page.reload()
    expect(start).to_contain_text('Tiếp tục')
    start.tap()
    assert session(page)['questions'] == saved['questions'] and session(page)['index'] == 1
    for _ in range(2):
        answer(page)
        check_answer(page)
    expect(page.locator('.study .success')).to_contain_text('2/3 câu tự làm đúng')
    page.locator('#island-build').tap()
    expect(page.locator('#creative-island')).to_have_attribute('data-walk','true')
    expect(page.locator('.trail-title')).to_have_text('Còn 2 bài để mở Cỏ')
    expect(start).to_contain_text('Ôn bài 2')
    # No starter material yet. The normal clock trail should still be playable.
    page.locator('[data-act=trail-map]').tap()
    page.locator('[data-stop=clock]').tap()
    page.locator('[data-act=trail-interact]').tap()
    page.locator('[data-answer]').first.wait_for()
    answer(page)
    in_view(page, '#next')
    in_view(page, '.study .feedback')
    assert page.locator('.study .feedback').inner_text().count('1 pin') == 1


def test_return_from_panel(page, route):
    page.goto(BASE.split('?')[0])
    if route == 'compass':
        page.locator('[data-act=hud-missions]').tap()
        page.locator('.exp-invitation [data-act=mission][data-mission=m01]').tap()
    else:
        page.locator('.island-hud-top [data-act=hud-menu]').tap()
        page.locator('.creative-tabs [data-tab=missions]').tap()
        page.get_by_text('Xem 36 bài ôn', exact=True).tap()
        page.locator('[data-act=semester-lesson][data-lesson="1"]').tap()
    assert session(page)['semesterLesson'] == 1
    for _ in range(3):
        answer(page)
        check_answer(page)
    expect(page.locator('.study .success')).to_contain_text('3/3 câu tự làm đúng')
    page.locator('#island-build').tap()
    # data-walk alone is insufficient: a cached panel can still hide the scene.
    expect(page.locator('#creative-island')).to_have_attribute('data-walk','true')
    expect(page.locator('#creative-stage .island-mesh')).to_be_visible()
    expect(page.locator('.expedition, .creative-mission-page')).to_have_count(0)
    expect(page.locator('.trail-title')).to_have_text('Còn 2 bài để mở Cỏ')
    start = page.locator('.trail-default [data-act=mission]')
    expect(start).to_contain_text('Ôn bài 2')
    start.tap()
    assert session(page)['semesterLesson'] == 2
    if route == 'menu':
        # After all three lessons, the same result button should open build mode.
        for lesson in (2, 3):
            if lesson == 3:
                page.locator('#island-replay').tap()
            for _ in range(3):
                answer(page)
                check_answer(page)
        page.locator('#island-build').tap()
        expect(page.locator('#creative-island')).to_have_attribute('data-walk','false')
        expect(page.locator('#creative-stage .island-mesh')).to_be_visible()
        expect(page.locator('.island-hotbar [data-act=material][data-material=grass]')).to_be_visible()


def test_train(page):
    page.evaluate("""async()=>{
      const {fresh,KEY}=await import('/state.js');
      const {recordMission}=await import('/island.js');
      const s=fresh();recordMission(s.island,'m01',2,2);
      localStorage.setItem(KEY,JSON.stringify(s));
    }""")
    page.reload()
    page.locator('[data-act=trail-map]').tap()
    page.locator('[data-stop=clock]').tap()
    page.locator('[data-act=trail-interact]').tap()
    page.locator('#activity-understood').tap()
    assert session(page)['islandMission']=='wind-station-1'
    for i in range(3):
        solution = page.evaluate("""async()=>{
          const {demonstrate}=await import('/activities.js');
          const s=JSON.parse(localStorage.getItem('vuontoan-v1')).session;
          return demonstrate(s.questions[s.index],3);
        }""")
        action = 'journey-choose' if not i else 'choose'
        for group in (['left','right','line'] if not i else ['selected']):
            for pos in solution[group]:
                page.locator(f'.exploration-activity [data-action="{action}"][data-value="{pos}"]').tap()
            if group in ('left','right'):
                follow = '[data-action="journey-next"]'
                in_view(page, follow)
                page.locator(follow).tap()
        in_view(page, '#activity-check')
        page.locator('#activity-check').tap()
        assert session(page)['score'] == i + 1
        check_answer(page)
    page.locator('#exp-return').tap()
    badge = page.locator('.trail-pins [data-special-badge="wind-station"]')
    expect(badge).to_have_count(1)
    page.reload()
    expect(badge).to_have_count(1)


with sync_playwright() as pw:
    if ENGINE == 'webkit':
        browser = pw.webkit.launch(executable_path=os.environ.get('WEBKIT_PATH'))
    else:
        chrome = os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None)
        browser = pw.chromium.launch(executable_path=chrome, args=['--no-sandbox','--enable-unsafe-swiftshader'])
    try:
        errors = []
        def phone(w, h):
            page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,reduced_motion='reduce')
            # Stable offline font metrics; WebKit must not wait for Google Fonts.
            page.route('https://fonts.googleapis.com/**', lambda route: route.abort())
            page.set_default_timeout(8500)
            page.set_default_navigation_timeout(30000)
            page.on('pageerror',lambda error: errors.append(str(error)))
            return page

        for w,h in [(360,640),(390,844)]:
            page = phone(w, h)
            test_review(page)
            if w == 360:
                test_train(page)
            assert not errors, errors
            page.close()
            print(f'PASS {ENGINE} {w}x{h}: feedback, CTA, restore, locked progress, clock; train on compact phone')
        for route in ('compass', 'menu'):
            page = phone(390, 844)
            test_return_from_panel(page, route)
            assert not errors, errors
            page.close()
            print(f'PASS {ENGINE}: {route} → lesson 1 → walk; earned materials → build on menu route')
    finally:
        browser.close()
