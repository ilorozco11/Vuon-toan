"""Two real tabs share one origin and one write lease, including the initially empty case."""
import os,re,json
from playwright.sync_api import sync_playwright,expect
BASE_URL=os.environ.get('BASE_URL','http://127.0.0.1:4173')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None),args=['--no-sandbox'])
 context=browser.new_context();context.tracing.start(screenshots=True,snapshots=True,sources=True)
 try:
  a=context.new_page();b=context.new_page();a.goto(BASE_URL);b.goto(BASE_URL)
  expect(a.locator('[data-daily]')).to_be_visible();expect(b.locator('.migration-gate')).to_contain_text('thẻ khác')
  assert a.evaluate("localStorage.getItem('vuontoan-v1')") is None
  a.locator('[data-daily]').click();s=a.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))");q=s['session']['questions'][0];a.locator('[data-answer="'+str(q['choices'].index(q['answer']))+'"]').click()
  raw=a.evaluate("localStorage.getItem('vuontoan-v1')");b.close();assert a.evaluate("localStorage.getItem('vuontoan-v1')")==raw
  b=context.new_page();b.goto(BASE_URL);expect(b.locator('.migration-gate')).to_be_visible();a.close();b.reload();expect(b.locator('[data-resume]')).to_be_visible()
  stored=b.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))");assert stored['session']['score']==1
  b.locator('[data-nav="parent"]:visible').first.click();numbers=[int(n) for n in re.findall(r'\d+',b.locator('.parent-gate strong').inner_text())];b.locator(f'[data-parent-answer="{numbers[0]*numbers[1]}"]').click()
  stale=context.new_page();stale.goto(BASE_URL);expect(stale.locator('.migration-gate')).to_be_visible()
  b.locator('summary').filter(has_text='Về nội dung học và quản lý dữ liệu').click();b.locator('#reset').click();b.locator('#confirm-dialog').click();stale.close()
  state=b.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))");assert state['session'] is None and state['learningHistory']['days']=={}
  b.reload();expect(b.locator('[data-daily]')).to_be_visible()
  context.close()
  # Unsupported lock API must offer read-only recovery, never a silent unprotected writer.
  context=browser.new_context();context.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
  page=context.new_page();page.goto(BASE_URL);expect(page.locator('.migration-gate')).to_contain_text('chưa hỗ trợ lưu an toàn');assert page.evaluate("localStorage.getItem('vuontoan-v1')") is None
  context.close()
 except:
  from pathlib import Path
  Path('/tmp/vuon-browser-artifacts').mkdir(parents=True,exist_ok=True)
  if context.pages:
   context.pages[-1].screenshot(path='/tmp/vuon-browser-artifacts/storage-failure.png',full_page=True)
  try:context.tracing.stop(path='/tmp/vuon-browser-artifacts/storage-trace.zip')
  except:pass
  raise
 finally:browser.close()
print('PASS: empty two-tab race, stale tab close, writer takeover, reset and unsupported locks.')
