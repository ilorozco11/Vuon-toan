"""E05: real control path, motion, resize and bounded resources on a synthetic island.

The six layouts and 20 return trips are regressions, not device FPS benchmarks.
WebGL is real; the audio graph is silent and instrumented, not a listening test.
PILOT_COLD_RUNS=3 adds an optional Chromium network profile before this suite.
"""
import base64
import gzip
import os
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

BASE = urlsplit(os.environ.get('BASE_URL', 'http://127.0.0.1:4173'))
if BASE.hostname not in {'localhost', '127.0.0.1', '::1'}:
    raise ValueError('Only run against the local Worker with synthetic data')
URL = BASE._replace(path=BASE.path.rstrip('/')+'/', query='pilot=vu-tru', fragment='').geturl()
SIZES = [(360, 640), (640, 360), (390, 844), (844, 390), (768, 1024), (1280, 800)]

# Track only resources that should survive scene changes. Do not retain
# detached buttons or rely on a browser-specific JS heap or garbage collector.
PROBE = """() => {
  const p = window.probe = {programs:0, buffers:0, paints:0, time:null, listeners:0,
    contexts:0, loops:0, starts:0, maxAudio:0, maxLoops:0};
  const gl=WebGLRenderingContext.prototype;
  for (const [name,key] of [['createProgram','programs'],['createBuffer','buffers']]) {
    const original=gl[name];
    gl[name]=function(...args){ p[key]++; return original.apply(this,args); };
  }
  const clock=new WeakSet(), loc=gl.getUniformLocation, uniform=gl.uniform1f;
  gl.getUniformLocation=function(program,name){
    const handle=loc.call(this,program,name);
    if (name==='time' && handle) clock.add(handle);
    return handle;
  };
  gl.uniform1f=function(handle,value){
    if (clock.has(handle)) { p.time=value; p.paints++; }
    return uniform.call(this,handle,value);
  };
  for(const [name,delta] of [['addEventListener',1],['removeEventListener',-1]]) {
    const original=EventTarget.prototype[name];
    EventTarget.prototype[name]=function(type,fn,opts){
      if (!opts?.once && ((this===document && type==='visibilitychange') ||
          (this===window && type==='resize') ||
          (type==='click' && this instanceof Element && this.matches('[data-voyage-place]'))))
        p.listeners+=delta;
      return original.call(this,type,fn,opts);
    };
  }
  window.AudioContext=class {
    constructor(){ p.maxAudio=Math.max(p.maxAudio,++p.contexts); }
    close(){ p.contexts--; return Promise.resolve(); }
    resume(){ return Promise.resolve(); }
    suspend(){ return Promise.resolve(); }
    get currentTime(){ return 0; }
    createGain(){
      return {connect(){}, disconnect(){}, gain:{
        linearRampToValueAtTime(){}, cancelScheduledValues(){}, setTargetAtTime(){}
      }};
    }
    createBuffer(_,size){ const data=new Float32Array(size); return {getChannelData:()=>data}; }
    createBufferSource(){
      let running=false;
      return {connect(){}, start(){
        if (this.loop) {running=true; p.starts++; p.maxLoops=Math.max(p.maxLoops,++p.loops);}
      }, stop(){ if(running) {p.loops--; running=false;} }};
    }
  };
}"""

# Trigger measured text growth, not a CSS transform: both the control boxes
# and ResizeObserver-driven projection must reflow. Object hit areas are
# repainted on resize, so target their labels with persistent CSS rules.
LARGE = """() => {
  const panel=document.querySelector('[data-voyage-place]');
  const nodes=[panel,...panel.querySelectorAll('*')];
  const sizes=nodes.map(n=>parseFloat(getComputedStyle(n).fontSize)*2+'px');
  const style=document.createElement('style');
  style.id='text-stress';
  const css=new Set();
  nodes.forEach((n,i)=>{
    if(n.parentElement.matches('.voyage-board')) {
      const key=n.matches('button')?'button':n.className?'.'+n.className:'span:not([class]), span[class=""]';
      css.add('#creative-island .voyage-board :is('+key+') {font-size:'+sizes[i]+'!important}');
    } else n.style.setProperty('font-size',sizes[i],'important');
  });
  style.textContent=[...css].join(' '); document.head.append(style);
}"""

RESET = """() => {
  document.getElementById('text-stress')?.remove();
  for (const e of document.querySelectorAll('[data-voyage-place],[data-voyage-place] *'))
    e.style.removeProperty('font-size');
}"""

CHECK = """() => {
  const panel=document.querySelector('[data-voyage-place]');
  const root=document.querySelector('#creative-island'), issues=[];
  const canvas=document.querySelector('.island-mesh');
  const dpr=Math.min(devicePixelRatio,2);
  if (canvas.width!==Math.round(canvas.clientWidth*dpr) ||
      canvas.height!==Math.round(canvas.clientHeight*dpr)) issues.push('backing buffer');
  const buttons=[...root.querySelectorAll('button:not(:disabled)')]
      .filter(b=>b.offsetWidth&&!b.closest('[inert]'));
  if (!buttons.length) issues.push('no controls');
  for (const el of buttons) {
    const box=el.getBoundingClientRect();
    const name=el.dataset.objectId||el.dataset.voyage||el.dataset.act||el.textContent;
    if (box.width<48 || box.height<48) issues.push([name,box.width,box.height]);
    if (el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1) issues.push([name,'text']);
    if (el.closest('.voyage-compass')) continue; // intentionally scrollable
    for (const [x,y] of [[.5,.5],[.05,.5],[.95,.5],[.5,.05],[.5,.95]]) {
      const at=document.elementFromPoint(box.left+box.width*x,box.top+box.height*y);
      if (!el.contains(at)) { issues.push([name,'covered',at?.className,x,y]); break; }
    }
  }
  for (const el of panel.querySelectorAll('.voyage-compass,.voyage-routes,.voyage-status,.voyage-dock,.voyage-tools'))
    if (el.offsetWidth && el.scrollWidth>el.clientWidth+1) issues.push([el.className,'overflow']);
  if (panel.dataset.field && !panel.querySelector('.voyage-board').inert) {
    // A clock can have six working buttons and still be unusable if the
    // hour numerals collide. Include annotations and disabled choices.
    const labels=[...panel.querySelectorAll('.voyage-board :is(button,span)')];
    const boxes=labels.map(el=>el.getBoundingClientRect());
    boxes.forEach((box,i)=>{
      if(box.left < -1 || box.right>innerWidth+1 || box.top < -1 || box.bottom>innerHeight+1)
        issues.push(['outside',labels[i].textContent]);
      for(let j=0;j<i;j++) {
        const b=boxes[j];
        if(Math.min(box.right,b.right)-Math.max(box.left,b.left)>3 &&
           Math.min(box.bottom,b.bottom)-Math.max(box.top,b.top)>3)
          issues.push(['overlap',labels[i].textContent,labels[j].textContent]);
      }
    });
  }
  const readout=panel.querySelector('.voyage-status');
  if (!readout.closest('[inert]') && readout.scrollHeight>readout.clientHeight && readout.tabIndex!==0)
    issues.push('scrollable prompt not focusable');
  return issues;
}"""


def settle(page):
    page.evaluate("""() => new Promise(resolve=>requestAnimationFrame(()=>
        requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(0)))))""")


def check(page):
    settle(page)
    issues = page.evaluate(CHECK)
    assert not issues, (page.viewport_size, issues)


def rotate(page, sizes):
    for width, height in sizes:
        page.set_viewport_size({'width': width, 'height': height})
        check(page)
        page.evaluate(LARGE)
        check(page)
        page.evaluate(RESET)


def exercise(page):
    def tool(key):
        page.locator(f'[data-voyage="{key}"]').tap()

    def route(key):
        page.locator(f'.voyage-routes [data-route-to="{key}"]').tap()
        page.locator(f'[data-voyage-place="{key}"]').wait_for()

    def options():
        tool('map')
        tool('family')
        tool('options')

    def toggle(name):
        page.locator(f'[data-pref="{name}"]').tap()

    def frozen():
        page.wait_for_function('window.probe.time===0')
        settle(page)
        before = page.evaluate('probe.paints')
        settle(page)
        assert page.evaluate('probe.paints') == before

    def moving():
        page.wait_for_function('window.probe.time>0')

    page.add_init_script('('+PROBE+')()')
    responses = []
    page.on('response', lambda r: responses.append(r))
    page.goto(URL, wait_until='domcontentloaded')
    page.locator('[data-act=trail-map]').wait_for()
    page.evaluate("""() => {
        window.mesh=document.querySelector('.island-mesh');
        window.context3D=mesh.getContext('webgl');
    }""")
    moving()
    # The HUD precedes the async compass import, especially on a cold cache.
    page.locator('[data-voyage-place]').wait_for(state='attached')
    check(page)
    page.locator('[data-act=trail-map]').tap()
    page.locator('.voyage-compass').wait_for()
    initial = sum(len(gzip.compress(r.body(), mtime=0)) for r in responses
                  if r.status==200 and urlsplit(r.url).netloc == BASE.netloc)
    assert 0 < initial <= 2_000_000, initial
    route('wind-station')
    options()
    toggle('reduced')
    tool('close')
    frozen()
    page.locator('[data-object-id=crate-4]').tap()
    frozen()
    options()
    toggle('reduced')
    toggle('large')
    tool('close')
    moving()
    page.emulate_media(reduced_motion='reduce')
    frozen()
    page.emulate_media(reduced_motion='no-preference')
    moving()
    page.emulate_media(reduced_motion='reduce')
    frozen()
    check(page)
    options()
    toggle('large')
    tool('close')
    # Rotate in the middle of sorting cargo; layout changes may not alter work.
    journal = "localStorage.getItem('vuontoan-pilot:vu-tru:world-1')"
    before = page.evaluate(journal)
    rotate(page, SIZES)
    assert before and before == page.evaluate(journal)
    tool('map')
    rotate(page, SIZES[:2])
    route('turtle-bay')
    page.locator('[data-object-id=turtle]').tap()
    rotate(page, SIZES[:2])
    tool('map')
    route('cloud-bridge')
    rotate(page, SIZES[:2])
    tool('home')
    page.set_viewport_size(dict(width=360, height=640))
    check(page)
    print('Display: six sizes; 200% text simulation; DPR cap; reduced motion; '
          f'{initial} bytes re-gzipped first-party through compass (no remote fonts)', flush=True)

    baseline = page.evaluate('({...probe})')
    assert baseline['programs'] == 1 and baseline['buffers'] == 3 and baseline['listeners'] > 0, baseline
    # First trip allows the music to start. Later trips also cover release
    # before the score has finished rendering. Use live DOM controls for
    # the endurance pass; real taps and edge hit testing are exercised above.
    result = page.evaluate("""async () => {
      const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));
      const wait=async condition=>{
        for(let i=0;i<240;i++) { if(condition()) return; await next(); }
        throw Error('Timed out waiting for '+condition);
      };
      const click=selector=>{
        const el=document.querySelector(selector);
        if (!el?.offsetWidth || el.closest('[inert]') || el.disabled) throw Error('missing '+selector);
        el.click();
      };
      const go=async place=>{
        click('.voyage-routes [data-route-to='+place+']');
        await wait(()=>document.querySelector('[data-voyage-place='+place+']')?.offsetWidth);
        if (probe.contexts!==1) throw Error('audio context lost or duplicated');
      };
      const initial=probe.listeners;
      for (let i=0;i<20;i++) {
        click('[data-act=trail-map]');
        click('[data-voyage=music]');
        if(i===0) await wait(()=>probe.loops===1);
        await go('wind-station');
        click('[data-voyage=map]');
        await go('cloud-bridge');
        click('[data-voyage=home]');
        await wait(()=>!document.querySelector('[data-voyage-active]'));
        if (mesh!==document.querySelector('.island-mesh') || mesh.getContext('webgl')!==context3D ||
            context3D.isContextLost() || document.querySelectorAll('.island-mesh').length!==1)
          throw Error('canvas/context replaced at '+i);
        if (probe.listeners!==initial || probe.contexts || probe.loops || probe.time!==0)
          throw Error('resource drift at '+i+' '+JSON.stringify(probe));
      }
      return {...probe};
    }""")
    for key in ('programs', 'buffers', 'listeners'):
        assert result[key] == baseline[key], result
    assert result['maxAudio'] == result['maxLoops'] == 1 and result['starts'] >= 1, result
    assert page.url == URL
    print('20 Home → Ga → Bridge → Home cycles:', result, flush=True)



def instruments(page):
    # Three draft slots, one fresh profile. Exercise both semesters with
    # contrasting geometry: round dial, full calendar and grouped objects.
    page.goto(URL)
    # A wide offline fallback makes the clock check reproducible even on a
    # workstation with narrower web fonts installed. No font is downloaded.
    page.add_style_tag(content='#creative-island [data-voyage-place], '
                       '#creative-island [data-voyage-place] * '
                       '{font-family:"DejaVu Sans",sans-serif!important}')
    page.locator('[data-act=trail-map]').tap()
    for i, (term, board, lesson, kind) in enumerate([
            ('term1', '06', 'B29', 'clock'),
            ('term2', '14', 'B73', 'calendar'),
            ('term2', '14', 'B75', 'multmeaning')]):
        if i:
            page.locator('[data-voyage=map]').tap()
        mission = f'g2.kntt.{lesson.lower()}.field.{kind}'
        for key, value in [('voyage', term), ('board', board), ('lesson', lesson),
                           ('mode', 'solo'), ('mission', mission)]:
            page.locator(f'[data-{key}="{value}"]').tap()
        page.locator(f'[data-field="{lesson}"] .voyage-board button').first.wait_for()
        if kind == 'clock':
            # Headless Chromium can skip drawing pixels formerly covered by
            # the island prompt. DOM hit testing alone misses the clear hole.
            check(page)
            shot = base64.b64encode(page.screenshot()).decode('ascii')
            clear = page.evaluate("""async data=>{
              const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
              const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
              const canvas=document.createElement('canvas');
              const w=canvas.width=bitmap.width, h=canvas.height=bitmap.height;
              const ctx=canvas.getContext('2d');
              ctx.drawImage(bitmap,0,0); bitmap.close();
              const px=ctx.getImageData(0,0,w,h).data;
              let blank=0;
              for(let i=3;i<px.length;i+=4) if(!px[i]) blank++;
              return blank;
            }""", shot)
            assert not clear, ('missing canvas pixels', clear)
        rotate(page, [(320, 568), (568, 320), *SIZES[:2]])
    print('Instruments: 320/360, portrait/landscape, 100% and 200%', flush=True)


def cold_start(browser, runs):
    """Opt-in local Chromium CDP network simulation, not a physical Android gate."""
    samples = []
    for run in range(runs):
        page = browser.new_page(viewport=dict(width=360, height=640), has_touch=True,
                                is_mobile=True, device_scale_factor=3)
        try:
            session = page.context.new_cdp_session(page)
            session.send('Network.enable')
            session.send('Network.setCacheDisabled', {'cacheDisabled': True})
            session.send('Network.emulateNetworkConditions', {
                'offline': False, 'latency': 100,
                'downloadThroughput': 10_000_000 / 8, 'uploadThroughput': 2_000_000 / 8,
            })
            page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
            page.goto(URL, wait_until='domcontentloaded')
            page.locator('.island-mesh').wait_for()
            page.locator('[data-act=trail-map]').tap()
            page.locator('.voyage-routes [data-route-to=wind-station]').wait_for()
            ms, size = page.evaluate("""() => [Math.round(performance.now()),
              [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
                .filter(e=>new URL(e.name).origin===location.origin)
                .reduce((n,e)=>n+e.encodedBodySize,0)]""")
            samples.append(ms)
            print(f'Cold profile {run+1}/{runs}: {ms}ms to open compass; '
                  f'{size} bytes encoded first-party bodies (no remote fonts)', flush=True)
        finally:
            page.close()
    rank = (3 * runs + 3) // 4
    print(f'p75 nearest-rank {sorted(samples)[rank-1]}ms (n={runs}) · '
          'Chromium emulated mobile 360×640 DPR3, 10/2 Mbps, 100ms latency; '
          'fresh browser contexts, includes automation overhead; not physical Android.', flush=True)


with sync_playwright() as p:
    engine = os.environ.get('BROWSER_ENGINE', 'chromium')
    path = os.environ.get(engine.upper()+'_PATH')
    if not path and engine=='chromium' and os.path.exists('/usr/lib/chromium/chromium'):
        path='/usr/bin/chromium'
    args = ['--no-sandbox', '--enable-unsafe-swiftshader'] if engine=='chromium' else []
    browser = getattr(p, engine).launch(headless=True, executable_path=path, args=args)
    cold_runs = int(os.environ.get('PILOT_COLD_RUNS', '0'))
    if engine == 'chromium' and cold_runs > 0:
        cold_start(browser, cold_runs)
    page = browser.new_page(viewport=dict(width=360, height=640), has_touch=True,
                            reduced_motion='no-preference')
    page.set_default_timeout(20_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    exercise(page)
    page.close()
    page = browser.new_page(viewport=dict(width=320, height=568), has_touch=True,
                            reduced_motion='reduce')
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    instruments(page)
    # Separate clean device profile: no forced high-resolution backing
    # buffer during the desktop and endurance passes on software renderers.
    page.close()
    page = browser.new_page(viewport=dict(width=360, height=640), has_touch=True,
                            device_scale_factor=3, reduced_motion='reduce')
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    page.goto(URL)
    page.locator('[data-act=trail-map]').tap()
    page.locator('.voyage-routes [data-route-to=wind-station]').tap()
    page.locator('[data-object-id=crate-0]').wait_for()
    check(page)
    assert page.evaluate('devicePixelRatio') == 3 and not errors, errors
    print('PASS E05 display and resource checks:', engine, browser.version)
    browser.close()
