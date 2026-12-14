"""Own the local server for the entire suite, wait for HTTP readiness, and always tear down."""
import os,sys,time,subprocess,urllib.request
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
try:
 for attempt in range(30):
  try:
   with urllib.request.urlopen(url,timeout=1) as response:
    if response.status==200:break
  except OSError:time.sleep(.1)
 else:raise RuntimeError('Browser server did not become ready')
 env={**os.environ,'BASE_URL':url}
 suites=['island-hud-browser.py','exploration-browser.py','harbor-browser.py','archipelago-browser.py'] if os.environ.get('ISLAND_BROWSER_ONLY')=='1' else ['activities-browser.py','quests-browser.py','calendar-regression-browser.py','creative-browser.py','island-3d-browser.py','island-hud-browser.py','exploration-browser.py','harbor-browser.py','archipelago-browser.py','improvements-browser.py','storage-browser.py']
 for suite in suites:
  print('Running '+suite,flush=True)
  result=subprocess.run([sys.executable,'-u',str(root/'tests'/suite)],env=env,cwd=root,timeout=600,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
  print(result.stdout,flush=True);(artifacts/(suite+'.log')).write_text(result.stdout)
  if result.returncode:sys.exit(result.returncode)
finally:server.shutdown();server.server_close()
