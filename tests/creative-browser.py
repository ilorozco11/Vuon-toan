"""Visual/device assertions for a supported preview environment; no server is started here."""
import os,json
from playwright.sync_api import sync_playwright,expect
BASE_URL=os.environ.get('BASE_URL','http://127.0.0.1:4173')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 try:
  page=browser.new_page(viewport={'width':1194,'height':834},has_touch=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE_URL)
  payload=page.evaluate('''async()=>{const {fresh}=await import('./state.js');const {MISSIONS,recordMission}=await import('./island.js');const {editWorld,buildAccess}=await import('./creative.js');const s=fresh();for(const m of MISSIONS)recordMission(s.island,m.id,3,2);const w=s.island.worlds[0];editWorld(w,{type:'object',kind:'robot',position:{x:7,y:7,z:0},color:2},buildAccess(s.island));editWorld(w,{type:'object',kind:'mushroom',position:{x:10,y:7,z:0},color:3},buildAccess(s.island));s.workshop.pins=1;return JSON.stringify(s)}''')
  page.close();page=browser.new_page(viewport={'width':1194,'height':834},has_touch=True);page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script('if(!sessionStorage.getItem("creative-seeded")){localStorage.setItem("vuontoan-v1",'+json.dumps(payload)+');sessionStorage.setItem("creative-seeded","1")}');page.goto(BASE_URL);page.locator('.nav [data-nav="island"]').click()
  def state():return page.evaluate('JSON.parse(localStorage.getItem("vuontoan-v1"))')
  def open_menu():page.locator('.island-hud-top [data-act="hud-menu"]').click()
  def tab(name):
   open_menu();page.locator('.creative-tabs [data-tab="'+name+'"]').click()
  page.locator('.island-hotbar [data-act="hud-inventory"]').first.click();page.locator('.creative-advanced [data-tool="link"]').click();page.locator('rect[data-object="o1"]').click();page.locator('rect[data-object="o2"]').click()
  assert state()['island']['worlds'][0]['links']['o1']=='o2'
  page.locator('[data-tool="select"]').click();page.locator('rect[data-object="o1"]').click();before=state()['island']['worlds'][0]
  open_menu();page.locator('.creative-tabs [data-act="run"]').click();expect(page.locator('.creative-stage-hint')).to_contain_text('Xong chuyến',timeout=6000)
  open_menu();page.locator('.creative-tabs [data-act="run"]').click();assert state()['island']['worlds'][0]==before
  open_menu()
  with page.expect_download() as download:page.locator('.creative-tabs [data-act="photo"]').click()
  assert download.value.suggested_filename.endswith('.png');download.value.save_as('/tmp/vuon-creative-postcard.png')
  page.reload();page.locator('.nav [data-nav="island"]').click();assert state()['island']['worlds'][0]['links']['o1']=='o2'
  for size in [{'width':834,'height':1194},{'width':390,'height':844},{'width':1194,'height':834}]:
   page.set_viewport_size(size)
   for tab in ['build','workshop','ideas','missions']:
    tab_name=tab;open_menu();page.locator('.creative-tabs [data-tab="'+tab_name+'"]').click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(size,tab)
   open_menu();page.locator('.creative-tabs [data-tab="build"]').click()
   page.locator('.island-hotbar [data-act="hud-inventory"]').first.click()
   for palette in ['blocks','toys','decor']:
    page.locator('[data-palette="'+palette+'"]').click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(size,palette)
   page.locator('.island-hotbar [data-act="hud-inventory"]').first.click()
  open_menu();page.locator('.creative-tabs [data-tab="workshop"]').click()
  page.get_by_role('button',name='＋ Bật đồ chơi',exact=True).click();page.locator('[data-work="preview"]').click()
  assert state()['workshop']['pins']==1
  page.locator('[data-work="start"]').click();expect(page.locator('.work-result')).to_be_visible()
  assert state()['workshop']['pins']==0 and state()['workshop']['run']['status']=='done'
  assert state()['island']['worlds'][0]==before
  page.locator('.island-hud-top [data-act="hud-world"]').click();page.locator('[data-world="world-2"]').click();assert state()['island']['activeWorldId']=='world-2';assert state()['island']['worlds'][1]['objects']==[]
  assert not errors,errors
  print('PASS: creative linking, non-destructive playback, PNG export, reload and phone/iPad layouts.')
 except:
  from pathlib import Path
  Path('/tmp/vuon-browser-artifacts').mkdir(parents=True,exist_ok=True)
  if not page.is_closed():page.screenshot(path='/tmp/vuon-browser-artifacts/creative-browser.py-failure.png',full_page=True)
  raise
 finally:browser.close()
