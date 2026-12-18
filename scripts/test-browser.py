"""Own the local server for the entire suite, wait for HTTP readiness, and always tear down."""
import json,os,sys,time,subprocess,urllib.request
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
root=Path(__file__).resolve().parents[1]
artifacts=Path(os.environ.get('BROWSER_ARTIFACTS_DIR','/tmp/vuon-browser-artifacts'));artifacts.mkdir(parents=True,exist_ok=True)
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(root/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
worker=None
try:
 for attempt in range(30):
  try:
   with urllib.request.urlopen(url,timeout=1) as response:
    if response.status==200:break
  except OSError:time.sleep(.1)
 else:raise RuntimeError('Browser server did not become ready')
 env={**os.environ,'BASE_URL':url}
 # Boot the candidate Worker for the opt-in tests, not just the loose JS.
 pilots=['wind-train-browser.py','universe-browser.py','universe-term1-browser.py',
         'universe-hkii-browser.py','universe-atelier-browser.py',
         'universe-atlas-browser.py','universe-inkline-browser.py','universe-p4-display-browser.py']
 if os.environ.get('UNIVERSE_BANK')=='1':pilots.append('universe-bank-browser.py')
 island_suites=[
  *pilots,'island-hud-browser.py','exploration-browser.py','harbor-browser.py',
  'archipelago-browser.py','mobile-study-ux-browser.py','place-value-hints-browser.py',
 ]
 suites=island_suites if os.environ.get('ISLAND_BROWSER_ONLY')=='1' else [
  'activities-browser.py','quests-browser.py','calendar-regression-browser.py',
  'creative-browser.py','island-3d-browser.py','featured-journey-browser.py',
  'island-draft-browser.py',*island_suites,'improvements-browser.py','storage-browser.py',
 ]
 if os.environ.get('UNIVERSE_ONLY')=='1':suites=pilots
 # WebKit's Linux headless engine may be built without a WebGL device.
 # Test the actual recovery path only when the engine itself lacks WebGL.
 if os.environ.get('BROWSER_ENGINE')=='webkit' and (os.environ.get('ISLAND_BROWSER_ONLY')=='1' or suites is pilots):
  from playwright.sync_api import sync_playwright,expect
  with sync_playwright() as pw:
   browser=pw.webkit.launch(headless=True,executable_path=os.environ.get('WEBKIT_PATH'))
   page=browser.new_page(viewport={'width':390,'height':844})
   page.goto(url+'/?view=camp')
   if not page.evaluate("!!document.createElement('canvas').getContext('webgl')"):
    page.goto(url)
    expect(page.locator('#creative-island[data-view=unavailable]')).to_be_visible()
    expect(page.locator('#creative-stage')).to_have_count(0)
    page.locator('[data-act=trail-retry]').click()
    expect(page.locator('.trail-offline')).to_be_visible()
    page.locator('[data-act=exit]').click()
    expect(page.locator('[data-daily]').first).to_be_visible()
    print('PASS WebKit: recovery to Today. SKIP 3D gameplay and harbor: this engine has no WebGL. Verify on Safari hardware.',flush=True)
    if suites is pilots or os.environ.get('UNIVERSE_BANK')=='1':
     raise RuntimeError('Cannot verify requested pilots without WebGL.')
    suites=[]
   browser.close()
 if suites:
  subprocess.run(['node','scripts/build-worker.mjs'],cwd=root,check=True,timeout=60)
  worker=subprocess.Popen(['node','scripts/serve-pilot-worker.mjs'],cwd=root,stdout=subprocess.PIPE,text=True)
  package=json.loads(worker.stdout.readline())
  print('Packaged Worker (loopback only):',package,flush=True)
 for suite in suites:
  if suite in pilots:
   env['BASE_URL']=package['url']
  elif suite in ('island-3d-browser.py','featured-journey-browser.py','island-draft-browser.py','mobile-study-ux-browser.py','place-value-hints-browser.py'):
   env['BASE_URL']=url
  else:
   env['BASE_URL']=url+'/?view=camp'
  print('Running '+suite,flush=True)
  result=subprocess.run([sys.executable,'-u',str(root/'tests'/suite)],env=env,cwd=root,timeout=1800 if suite=='universe-bank-browser.py' else 600,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
  print(result.stdout,flush=True);(artifacts/(suite+'.log')).write_text(result.stdout)
  if result.returncode:sys.exit(result.returncode)
finally:
 if worker:
  worker.terminate()
  try:worker.wait(timeout=5)
  except subprocess.TimeoutExpired:worker.kill();worker.wait()
 server.shutdown();server.server_close()
