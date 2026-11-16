# Complete current browser regression suite.
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name('activities-browser.py')))

runpy.run_path(str(Path(__file__).with_name('quests-browser.py')))
runpy.run_path(str(Path(__file__).with_name('creative-browser.py')))
