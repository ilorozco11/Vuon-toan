"""Exercise an already-saved, unreachable quest through the real application UI."""
import json, os
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get('BASE_URL', 'http://127.0.0.1:4173')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium' if os.path.exists('/usr/bin/chromium') else None), args=['--no-sandbox'])
    source = browser.new_page()
    source.goto(BASE_URL)
    for used_hint in [False, True]:
        payload = source.evaluate('''async usedHint => {
          const {fresh}=await import('./state.js');
          const {questQuestion,finishQuest,stageKey}=await import('./quests.js');
          const state=fresh();
          for(let level=1;level<3;level++) for(let round=1;round<=4;round++)
            finishQuest(state,{questId:stageKey('time',level,round),score:6},'2026-10-27');
          const q=questQuestion('time',3,2,true);
          Object.assign(q.data,{mode:5,day:2,month:1,year:2026});
          q.answer='0'; q.prompt='Hôm nay ngày 2 tháng 10. Chạm ngày trước đó 2 ngày.';
          q.steps=['Tìm ngày 2.','Đi lùi hai ngày.','Chạm ngày 0.'];q.explanation=q.steps.join(' ');
          state.session={engine:2,lesson:7,game:'time',questId:'time:3:1',phase:'practice',
            questions:[q],index:0,score:0,matched:[],context:'garden',answered:false,wrong:false,
            attempts:0,hintLevel:usedHint?1:0,usedHint,interaction:null};
          return JSON.stringify(state);
        }''', used_hint)
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.add_init_script("if(!localStorage.getItem('vuontoan-v1'))localStorage.setItem('vuontoan-v1'," + json.dumps(payload) + ");")
        page.goto(BASE_URL)
        page.locator('[data-resume]').click()
        state = lambda: page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1'))")
        q = state()['session']['questions'][0]
        assert (q['data']['day'], q['answer'], q['data']['month'], q['data']['year']) == (3, '1', 1, 2026)
        assert 'tháng 1 năm 2026' in page.locator('.question-title').inner_text()
        page.locator('[data-action="day"][data-value="1"]').click()
        page.locator('#activity-check').click()
        assert state()['session']['answered'] is True
        assert state()['session']['score'] == (0 if used_hint else 1)
        page.close()
    source.close()
    browser.close()
print('PASS: saved invalid calendar quests are repaired and remain playable without inflating assisted scores.')
