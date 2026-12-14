import os
BASE_URL=os.environ.get("BASE_URL","http://127.0.0.1:4173")
from playwright.sync_api import sync_playwright,expect
import json
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 try:
  page=browser.new_page(viewport={'width':834,'height':1194},has_touch=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE_URL)
  def state():return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))")
  def seed(payload):
   global page
   page.close();page=browser.new_page(viewport=current_size,has_touch=True);page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script("if(!localStorage.getItem('vuontoan-v1'))localStorage.setItem('vuontoan-v1',"+json.dumps(payload)+");");page.goto(BASE_URL)
  current_size={'width':834,'height':1194}
  def fixture(family,variant):
   payload=page.evaluate('''async ([family,v])=>{const {fresh}=await import('./state.js');const {activityQuestion,initialInteraction}=await import('./activities.js');const st=fresh();st.session={engine:2,lesson:7,phase:'practice',questions:[activityQuestion(family,v)],index:0,score:0,answered:false,wrong:false,matched:[],game:family,context:'garden',attempts:0};st.session.interaction=initialInteraction(st.session.questions[0]);return JSON.stringify(st)}''',[family,variant])
   seed(payload);page.locator('[data-resume]').click()
  def action(a,v=None):
   sel='[data-action="'+a+'"]'+('[data-value="'+str(v)+'"]' if v is not None else '')
   page.locator(sel).first.click()
  def solve_activity():
   s=state()['session'];q=s['questions'][s['index']];assert q['type']!='input';d=q['data'];f=q['family'];assert page.locator('input:not([type=hidden])').count()==0
   if f=='ten':
    for i in range(d['gap']-(s.get('interaction') or {}).get('moved',0)):action('move')
    action('value',q['answer'])
   elif f=='line':
    action('direction',-1 if d['subtract'] else 1);action('step',1)
    for i in range(d['b']):action('jump')
   elif f=='shop':
    ids=next([i for i in range(6) if mask&(1<<i)] for mask in range(1,64) if sum(d['packages'][i] for i in range(6) if mask&(1<<i))==d['need'])
    for i in ids:action('select',i)
   elif f=='shape':
    if d['mode']<3:
     for i in range(d['sides'] if d['mode']<2 else 3):action('select',i)
     action('value',q['answer'])
    elif d['mode']==3:action('shape',4)
    elif d['mode']==4:
     for i in range(2):
      action('piece',i)
      while state()['session']['interaction']['rotation']!=(d['rotation']+2*i)%4:action('rotate')
      action('place',i)
    else:action('mark',0);action('mark',d['length'])
   elif f=='time':
    if d['mode']<3:action('hour',d['h']);action('minute',d['m'])
    else:action('day',q['answer'])
   elif f=='place1000':
    for key in ['h','t','u']:
     for _ in range(d[key]):action(key,1)
    action('value',q['answer'])
   elif f=='regroup1000':
    if d['subtract']:
     while state()['session']['interaction']['u']<d['B']['u']:
      if state()['session']['interaction']['t']<1:action('borrow-hundreds')
      action('borrow-tens')
     while state()['session']['interaction']['t']<d['B']['t']:action('borrow-hundreds')
     action('remove-subtrahend')
    else:
     if state()['session']['interaction']['u']>=10:action('carry-ones')
     if state()['session']['interaction']['t']>=10:action('carry-tens')
    action('value',q['answer'])
   elif f=='groups':
    for _ in range(d['total']):action('group-add')
    action('value',q['answer'])
   elif f=='wallet':
    ids=next([i for i in range(len(d['bills'])) if mask&(1<<i)] for mask in range(1,1<<len(d['bills'])) if sum(d['bills'][i] for i in range(len(d['bills'])) if mask&(1<<i))==d['need'])
    for i in ids:action('pick-bill',i)
   elif f=='clock15':
    action('hour',d['h']);action('minute',d['m'])
   page.locator('#activity-check').click();assert state()['session']['answered'];assert not state()['session']['wrong'],q
  for f in ['ten','line','shop','shape','time','place1000','regroup1000','groups','wallet','clock15']:
   for v in range(6):
    fixture(f,v)
    if v==0:page.screenshot(path='/tmp/vuon-browser-artifacts/activity-'+f+'.png',full_page=True)
    solve_activity()
  # Pointer drag works for clock hands while touch buttons remain the fallback.
  fixture('clock15',3);action('drag-hand','minute');box=page.locator('[data-clock-drag]').bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down();page.mouse.move(box['x'],box['y']+box['height']/2);page.mouse.up();assert state()['session']['interaction']['minute']==45
  action('drag-hand','hour');box=page.locator('[data-clock-drag]').bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);page.mouse.down();page.mouse.move(box['x']+box['width'],box['y']+box['height']/2);page.mouse.up();assert state()['session']['interaction']['hour']==3
  # Resume in-progress manipulation.
  fixture('ten',0);action('move');page.reload();page.locator('[data-resume]').click();assert state()['session']['interaction']['moved']==1
  # Two errors -> worked demonstration -> similar unscored task.
  action('value',next(a for a in state()['session']['questions'][0]['choices'] if a!=state()['session']['questions'][0]['answer']));page.locator('#activity-check').click();assert not state()['session']['answered'];assert state()['session']['attempts']==1
  page.reload();page.locator('[data-resume]').click();assert 'thử lại' in page.locator('.feedback').inner_text()
  action('value',next(a for a in state()['session']['questions'][0]['choices'] if a!=state()['session']['questions'][0]['answer']));page.locator('#activity-check').click();assert state()['session']['needsRepair']
  for _ in range(3):page.locator('#demo-step').click()
  assert state()['session']['demoStep']==3
  original=state()['session']['questions'][0]['prompt'];page.locator('#next').click();assert state()['session']['isRepair'];assert state()['session']['questions'][0]['prompt']!=original
  solve_activity();assert state()['session']['score']==0
  # Full new lesson including halfway choice and protected assessment scoring.
  seed(page.evaluate("async()=>JSON.stringify((await import('./state.js')).fresh())"));page.locator('[data-nav="map"]').first.click();page.locator('[data-lesson="7"]').click();page.locator('#practice').click()
  for i in range(8):
   if i==4:
    expect(page.locator('[data-context="picnic"]')).to_be_visible();page.reload();page.locator('[data-resume]').click();page.locator('[data-context="picnic"]').click()
   s=state()['session'];q=s['questions'][s['index']];assert q['type']!='input'
   if q['type']=='activity':solve_activity()
   elif q['type']=='input':page.locator('#number-answer').fill(q['answer']);page.locator('#answer-form button').click()
   else:page.locator('[data-answer="'+str(q['choices'].index(q['answer']))+'"]').click()
   page.locator('#next').click()
  assert state()['session']['phase']=='test'
  for i in range(5):
   s=state()['session'];q=s['questions'][s['index']];assert q['type']!='input';assert page.locator('#hint').is_disabled()
   if q['type']=='input':page.locator('#number-answer').fill(q['answer']);page.locator('#answer-form button').click()
   else:page.locator('[data-answer="'+str(q['choices'].index(q['answer']))+'"]').click()
   page.locator('#next').click()
  assert state()['results']['7']['best']==5 and len(state()['rewards'])==2
  # Visual bounds at portrait, landscape and phone widths.
  for size in [{'width':1194,'height':834},{'width':390,'height':844}]:
   current_size=size;page.set_viewport_size(size)
   for f,v in [('ten',0),('line',0),('shop',1),('shape',4),('shape',5),('time',5)]:
    fixture(f,v);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(size,f,v)
  # v1 current question remains available with earned stars.
  payload=page.evaluate('''async()=>{const {fresh}=await import('./state.js');const {makeQuestion}=await import('./content.js');const s=fresh();s.version=1;s.rewards=['test:1'];s.session={lesson:1,phase:'practice',questions:[makeQuestion('number',0)],index:0,score:0,answered:false,wrong:false,matched:[]};return JSON.stringify(s)}''')
  seed(payload);page.locator('[data-resume]').click();assert page.locator('.question-title').is_visible();assert '5 ngôi sao' in page.locator('.top-actions > span.pill').inner_text()
  # Backup export/import, invalid JSON, and storage failure.
  page.locator('[data-nav="parent"]:visible').first.click()
  gate=page.locator('.parent-gate');nums=[int(x) for x in __import__('re').findall(r'\d+',gate.inner_text())[:2]];gate.locator('[data-parent-answer="'+str(nums[0]*nums[1])+'"]').click()
  with page.expect_download() as event:page.locator('#export').click()
  download=event.value;download.save_as('/tmp/vuon-v2-backup.json')
  page.locator('#import-file').set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{bad'})
  expect(page.locator('#import-status')).to_contain_text('JSON')
  page.locator('#import-file').set_input_files('/tmp/vuon-v2-backup.json');page.locator('#confirm-dialog').click()
  assert state()['version']==16 and state()['rewards']==['test:1']
  page.locator('summary').filter(has_text='Về nội dung học và quản lý dữ liệu').click();page.locator('#reset').click();page.locator('#cancel-dialog').click();assert state()['rewards']==['test:1']
  # New island: new math progress unlocks individual material types, persistent three-world builder.
  current_size={'width':1194,'height':834}
  seed(page.evaluate("async()=>JSON.stringify((await import('./state.js')).fresh())"))
  page.locator('.nav [data-nav="island"]').click();expect(page.locator('h1')).to_contain_text('Đảo phát minh')
  page.locator('[data-act="hud-missions"]').click();page.locator('[data-act="mission"][data-mission="m01"]').click()
  for i in range(9):
   if i in (3,6):page.locator('#island-replay').click()
   s=state()['session'];q=s['questions'][s['index']];assert q['type']=='choice'
   page.locator('[data-answer="'+str(q['choices'].index(q['answer']))+'"]').click();page.locator('#next').click()
   if i==0:page.reload();page.locator('[data-resume]').click()
  assert state()['island']['missions']['m01']['best']==3;assert state()['island']['missions']['m01']['completed']
  page.locator('#island-build').click();expect(page.locator('#creative-stage')).to_be_visible();page.locator('[data-act="hud-close-help"]').first.click()
  page.locator('.island-hotbar [data-material="wood"]').click();expect(page.locator('[role="dialog"]')).to_contain_text('nhiệm vụ 3');page.locator('[data-act="close-preview"]').click();page.locator('.creative-palette [data-material="grass"]').click();page.locator('[data-cell="7,7"]').click()
  assert state()['island']['worlds'][0]['voxels']['7,7,0']['material']=='grass'
  page.locator('[data-act="undo"]').click();assert '7,7,0' not in state()['island']['worlds'][0]['voxels']
  page.locator('[data-act="redo"]').click();page.reload();page.locator('.nav [data-nav="island"]').click()
  assert state()['version']==16 and state()['island']['worlds'][0]['voxels']['7,7,0']['material']=='grass'
  page.locator('[data-act="hud-missions"]').click()
  page.locator('.expedition [data-tab="missions"]').click()
  expect(page.locator('[data-act="mission"][data-mission="m02"]')).to_be_enabled()
  context=browser.new_context();context.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}")
  denied=context.new_page();denied.goto(BASE_URL);denied.locator('[data-daily]').click();expect(denied.locator('#storage-note')).to_contain_text('không lưu')
  assert not errors,errors
  print('PASS: all 60 touch templates; lessons, quests and island; rewards, persistent building, backup and responsive layout.')
 except:
  from pathlib import Path
  Path('/tmp/vuon-browser-artifacts').mkdir(parents=True,exist_ok=True)
  if not page.is_closed():page.screenshot(path='/tmp/vuon-browser-artifacts/activities-browser.py-failure.png',full_page=True)
  raise
 finally:browser.close()
