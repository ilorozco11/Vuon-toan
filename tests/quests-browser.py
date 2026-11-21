import os
BASE_URL=os.environ.get("BASE_URL","http://127.0.0.1:4173")
from playwright.sync_api import sync_playwright,expect
import json
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None),args=['--no-sandbox'])
 try:
  page=browser.new_page(viewport={'width':1194,'height':834},has_touch=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE_URL)
  def state():return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))")
  def action(a,v=None):page.locator('[data-action="'+a+'"]'+('[data-value="'+str(v)+'"]' if v is not None else '')).first.click()
  def solve(hint=False):
   s=state()['session'];q=s['questions'][s['index']];assert q['type']!='input'
   if hint:page.locator('#activity-hint' if q['type']=='activity' else '#hint').click()
   if q['type']=='activity':
    d=q['data'];f=q['family']
    if f=='ten':
     for _ in range(d['gap']-(s.get('interaction') or {}).get('moved',0)):action('move')
     action('value',q['answer'])
    elif f=='line':
     action('direction',-1 if d['subtract'] else 1);action('step',1)
     for _ in range(d['b']):action('jump')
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
     else:action('mark',d.get('start',0));action('mark',d.get('start',0)+d['length'])
    else:
     if d['mode']<3:action('hour',d['h']);action('minute',d['m'])
     else:action('day',q['answer'])
    page.locator('#activity-check').click()
   elif q['type']=='input':page.locator('#number-answer').fill(q['answer']);page.locator('#answer-form button').click()
   else:page.locator('[data-answer="'+str(q['choices'].index(q['answer']))+'"]').click()
   assert state()['session']['answered'],q
   page.locator('#next').click()
  def complete(hints=0):
   for i in range(6):
    if i==3:
     expect(page.locator('[data-context="garden"]')).to_be_visible();page.reload();page.locator('[data-resume]').click();page.locator('[data-context="garden"]').click()
    solve(i<hints)
  page.locator('[data-nav="games"]').first.click();assert page.locator('[data-world]').count()==6
  page.screenshot(path='/tmp/vuon-browser-artifacts/quest-hub.png',full_page=True)
  page.locator('[data-world="detective"]').click();assert page.locator('[data-stage]:disabled').count()==3
  page.locator('[data-level="3"]').click();assert page.locator('[data-stage]:disabled').count()==4
  page.locator('[data-level="1"]').click();page.screenshot(path='/tmp/vuon-browser-artifacts/quest-map.png',full_page=True)
  page.locator('[data-stage="detective:1:1"]').click();complete()
  assert state()['quests']['detective:1:1']['best']==6;assert state()['session']['questStarsGained']==3
  page.reload();assert page.locator('[data-resume]').count()==0;assert state()['quests']['detective:1:1']['attempts']==1
  page.locator('[data-nav="games"]').first.click();page.locator('[data-world="detective"]').click();page.locator('[data-stage="detective:1:1"]').click();complete(4)
  assert state()['quests']['detective:1:1']['best']==6;assert state()['session']['score']==2;assert state()['session']['questStarsGained']==0
  page.locator('#quest-next').click();assert state()['session']['questId']=='detective:1:2'
  # Save/resume after one solved question and abandon only through explicit UI confirmation.
  solve();page.reload();page.locator('[data-resume]').click();assert state()['session']['index']==1
  page.locator('[data-nav="games"]').click()
  if page.locator('#all-worlds').count():page.locator('#all-worlds').click()
  page.locator('[data-world="line"]').click();page.locator('[data-stage="line:1:1"]').click();page.locator('#confirm-dialog').click();complete(4)
  assert state()['quests']['line:1:1']['best']==2;assert page.locator('#quest-next').count()==0
  page.locator('#quest-map').click();assert page.locator('[data-stage="line:1:2"]').is_disabled()
  # Test all worlds at all tiers with legitimately seeded preceding completion records.
  for family in ['ten','line','shop','shape','time']:
   for level in [1,2,3]:
    payload=page.evaluate('''async ([family,level])=>{const {fresh}=await import('./state.js');const {stageKey,finishQuest,stageQuestions}=await import('./quests.js');const st=fresh();for(let l=1;l<level;l++)for(let r=1;r<=4;r++)finishQuest(st,{questId:stageKey(family,l,r),score:6},'2026-10-27');const key=stageKey(family,level,1);st.session={engine:2,lesson:7,game:family,questId:key,phase:'practice',questions:stageQuestions(key,st.recent),index:0,score:0,matched:[],context:'garden',answered:false,wrong:false,attempts:0};return JSON.stringify(st)}''',[family,level])
    page.close();page=browser.new_page(viewport={'width':834,'height':1194},has_touch=True);page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("if(!localStorage.getItem('vuontoan-v1'))localStorage.setItem('vuontoan-v1',"+json.dumps(payload)+");")
    page.goto(BASE_URL);page.locator('[data-resume]').click();complete();assert state()['quests'][family+':'+str(level)+':1']['best']==6
  # Map, levels, badges and parent layouts at phone/tablet widths.
  page.locator('#quest-map').click()
  for size in [{'width':390,'height':844},{'width':834,'height':1194}]:
   page.set_viewport_size(size)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   for level in [1,2,3]:page.locator('[data-level="'+str(level)+'"]').click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.locator('#all-worlds').click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   page.locator('[data-world="time"]').click()
  page.locator('[data-nav="garden"]').click();assert page.locator('.quest-badge').count()==6
  page.locator('[data-nav="parent"]:visible').first.click()
  gate=page.locator('.parent-gate');nums=[int(x) for x in __import__('re').findall(r'\d+',gate.inner_text())[:2]];gate.locator('[data-parent-answer="'+str(nums[0]*nums[1])+'"]').click()
  with page.expect_download() as event:page.locator('#export').click()
  event.value.save_as('/tmp/vuon-v3-quests.json');before=state()['quests'];page.locator('#import-file').set_input_files('/tmp/vuon-v3-quests.json');page.locator('#confirm-dialog').click();assert state()['quests']==before
  assert not errors,errors
  print('PASS: level gates, first pass, replay best scores, no duplicate awards, assisted scoring, halfway resume, all five interactive worlds at three tiers, responsive hub/maps, badges and v3 backup.')
 except:
  from pathlib import Path
  Path('/tmp/vuon-browser-artifacts').mkdir(parents=True,exist_ok=True)
  if not page.is_closed():page.screenshot(path='/tmp/vuon-browser-artifacts/quests-browser.py-failure.png',full_page=True)
  raise
 finally:browser.close()
