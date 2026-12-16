import assert from 'node:assert/strict';
import test from 'node:test';
import { adapter } from '../dist/universe/term1/view.js';
import { openStudio,studioKey,validStudio } from '../dist/universe/term2/studio.js';

const key=studioKey('world-1');
function fixture() {
  const data=new Map([['legacy','do not change'],['vuontoan-pilot:vu-tru:world-1','unchanged voyage']]);
  let writes=0,permit=true,quota=false;
  const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(quota) throw Error();data.set(k,v);writes++;}};
  return {data,get writes(){return writes;},allow(v){permit=v;},quota(v){quota=v;},
    open:(slot='world-1')=>openStudio(slot,()=>permit,()=>storage)};
}
const act=(s,...ids)=>ids.forEach(id=>assert.equal(s.act(id),'',id));
const stage=(s,kind,row,col)=>act(s,'new-'+kind,'row-'+row,'col-'+col);
const put=(s,kind,row,col)=>{stage(s,kind,row,col);act(s,'confirm-item');};
const choose=(s,row,col)=>act(s,'choose-cell','row-'+row,'col-'+col,'edit-item');
const wire=(s,row,col)=>act(s,'choose-command','row-'+row,'col-'+col,'add-command');
const shot=(s,bounds={width:320,height:568,top:156,bottom:68})=>adapter(s.view(),false).draw(bounds);

test('X01 preview owns no writes; selecting the same occupied cell never replaces its item',()=>{
  const f=fixture(),s=f.open();
  stage(s,'flag',0,1);
  const before=shot(s).vertices;
  act(s,'rotate','color');
  assert.match(s.view().scene.text,/màu lam, hướng qua phải.*Chưa thay đổi/);
  assert.notDeepEqual(shot(s).vertices,before);
  assert.equal(f.writes,0);
  assert.equal(s.state.draft.items.length,0);
  act(s,'confirm-item');
  assert.equal(f.writes,1);
  assert.deepEqual(f.open().state.draft.items,[{kind:'flag',row:0,col:1,layer:0,turn:1,color:1}]);
  const saved=s.state;
  stage(s,'water',0,1);
  assert.match(s.view().scene.text,/Ô này đang có đồ/);
  assert.ok(s.act('confirm-item'));
  act(s,'edit-item','delete-item');
  assert.match(s.view().scene.text,/Lấy cờ tại hàng 1, ô 2/);
  act(s,'cancel-delete','garden');
  assert.equal(s.state,saved);
  choose(s,0,1);
  act(s,'delete-item','confirm-delete');
  assert.equal(s.state.draft.items.length,0);
  act(s,'history','undo');
  assert.deepEqual(s.state.draft,saved.draft);
  act(s,'redo');
  assert.equal(s.state.draft.items.length,0);
  assert.equal(f.data.get('legacy'),'do not change');
  assert.equal(f.data.get('vuontoan-pilot:vu-tru:world-1'),'unchanged voyage');
});

test('X01 full garden, strict bounds, explicit clear, slot isolation and capped undo/redo',()=>{
  const f=fixture(),s=f.open();
  for(let n=0;n<15;n++) put(s,['tree','block','flag'][n%3],Math.floor(n/5),n%5);
  assert.equal(s.state.draft.items.length,15);
  assert.equal(s.state.undo.length,12);
  act(s,'history','clear');
  assert.equal(s.state.draft.items.length,15);
  act(s,'confirm-clear');
  assert.equal(s.state.draft.items.length,0);
  act(s,'undo');
  assert.equal(s.state.draft.items.length,15);
  assert.equal(s.state.undo.length+s.state.redo.length,12);
  assert.equal(f.open('world-2').state.draft.items.length,0);
  const w2=f.open('world-2');put(w2,'lamp',0,0);
  assert.equal(f.open('world-2').state.draft.items.length,1);
  assert.deepEqual(f.open().state,s.state);
  const hostile=()=>structuredClone(s.state);
  for(const mutate of [
    t=>t.unknown=true,t=>t.slot='world-2',t=>t.rules=2,t=>t.theme='anything',
    t=>t.draft.items[0].kind=['tree'],t=>t.draft.items[0].kind='__proto__',
    t=>t.draft.items[0].layer=1,t=>t.draft.items[0].turn=4,t=>t.draft.items[0].color='0',
    t=>t.draft.items[0].row=3,t=>t.draft.items[0].col=5,t=>t.draft.items[1]={...t.draft.items[0]},
    t=>{delete t.draft.items[1];},t=>t.draft.commands=[0],t=>t.draft.items.push(t.draft.items[0]),
    t=>t.exhibit={items:[],commands:[]},t=>t.redo.push(t.draft),t=>t.undo[0].commands=[-1],
  ]) {
    const bad=hostile();mutate(bad);
    assert.equal(validStudio(bad,'world-1'),false);
    assert.ok(s.replaceState(bad));
  }
  assert.ok(validStudio(s.state,'world-1'));
  assert.ok(!validStudio(s.state,'world-1\n'));
});

test('X02 commands can be reordered and tested one step at a time without writes',()=>{
  const f=fixture(),s=f.open();
  put(s,'lamp',0,0);put(s,'spring',1,2);put(s,'water',2,4);put(s,'tree',0,1);
  act(s,'commands','choose-command','row-0','col-1');
  assert.match(s.view().scene.text,/Chọn đèn, bệ nhún hoặc vòi nước/);
  assert.ok(s.act('add-command'));
  act(s,'commands');
  wire(s,0,0);
  act(s,'choose-command','row-0','col-0');
  assert.ok(s.act('add-command'));
  act(s,'commands');
  wire(s,1,2);wire(s,2,4);
  assert.ok(s.act('choose-command'));
  act(s,'command-2','up','up');
  assert.deepEqual(s.state.draft.commands,[14,0,7]);
  const before=s.state,writes=f.writes;
  act(s,'run');
  assert.match(s.view().scene.text,/Chưa chạy lệnh nào/);
  const shots=[shot(s).vertices];
  for(const phrase of [/1\/3 · Vòi đã tưới/,/2\/3 · Đèn đã bật/,/3\/3 · Bệ đã nhún/]) {
    act(s,'next');assert.match(s.view().scene.text,phrase);
    const post=shot(s).vertices;
    assert.notDeepEqual(post,shots.at(-1));shots.push(post);
  }
  assert.ok(s.act('next'));
  assert.equal(s.state,before);assert.equal(f.writes,writes);
  act(s,'replay');assert.deepEqual(shot(s).vertices,shots[0]);
  act(s,'commands','command-1','remove-command');
  assert.deepEqual(s.state.draft.commands,[14,7]);
  assert.equal(s.state.draft.items.length,4);
  act(s,'garden');choose(s,2,4);act(s,'delete-item','confirm-delete');
  assert.deepEqual(s.state.draft.commands,[7]);
  act(s,'history','undo');
  assert.deepEqual(s.state.draft.commands,[14,7]);
  assert.deepEqual(f.open().state,s.state);
});

test('Exhibit is a snapshot of placed items only, never aliases the draft or its history',()=>{
  const f=fixture(),s=f.open();
  put(s,'lamp',1,2);act(s,'commands');wire(s,1,2);
  act(s,'garden','exhibit','show');
  assert.equal(s.state.exhibit,null);
  act(s,'confirm-show');
  const old=s.state.exhibit;
  assert.deepEqual(old,s.state.draft.items);
  assert.notEqual(old,s.state.draft.items);
  assert.deepEqual(old.map(o=>o.kind),['lamp']);
  act(s,'garden');choose(s,1,2);act(s,'rotate','color','confirm-item');
  assert.deepEqual(s.state.exhibit,old);
  assert.notDeepEqual(s.state.exhibit,s.state.draft.items);
  act(s,'history','undo','garden','exhibit','hide');
  assert.ok(s.state.exhibit);
  act(s,'confirm-hide');
  assert.equal(s.state.exhibit,null);
  assert.deepEqual(s.state.draft.items,old);
  assert.deepEqual(s.state.draft.commands,[7]);
});

test('CAS, read failure, write ownership and full disk do not announce or mutate the build',()=>{
  const f=fixture(),s=f.open(),stale=f.open();
  stage(s,'lamp',0,0);
  const baseline=s.state;
  f.quota(true);assert.match(s.act('confirm-item'),/Chưa lưu được/);
  assert.equal(s.state,baseline);assert.equal(f.writes,0);
  assert.match(s.view().prompt,/Xem thử/);
  f.quota(false);f.allow(false);
  assert.match(s.act('confirm-item'),/Xưởng đã đổi/);
  f.allow(true);act(s,'confirm-item');
  const original=f.data.get(key);
  stage(stale,'tree',1,1);assert.match(stale.act('confirm-item'),/Xưởng đã đổi/);
  assert.match(stale.replaceState(s.state),/Xưởng đã đổi/);
  assert.equal(f.data.get(key),original);
  const next=structuredClone(s.state);next.draft.items=[];
  assert.equal(s.replaceState(next),'');
  assert.deepEqual(s.state.draft.items,[]);
  next.draft.commands.push(7);
  assert.deepEqual(s.state.draft.commands,[]);
  assert.match(stale.clear(),/Xưởng đã đổi/);
  assert.equal(s.clear(),'');
  assert.deepEqual(s.state,{
    format:1,rules:1,slot:'world-1',theme:'vuon-hat',draft:{items:[],commands:[]},undo:[],redo:[],exhibit:null
  });
  s.dispose();assert.ok(s.act('history'));assert.ok(s.replaceState(next));
  for(const raw of ['{bad',JSON.stringify({format:2}),' '.repeat(32001)]) {
    f.data.set(key,raw);
    const corrupted=f.open();
    assert.match(corrupted.error,/Chưa đọc được/);
    assert.equal(corrupted.act('new-flag'),corrupted.error);
    assert.equal(corrupted.replaceState(baseline),corrupted.error);
    assert.equal(corrupted.clear(),corrupted.error);
    assert.equal(f.data.get(key),raw);
  }
  const unset=openStudio('world-1',()=>true,()=>{throw Error();});
  assert.match(unset.error,/Chưa đọc được/);
});

test('Bounded, finite shared 3D diorama and equivalent ≥48px controls',()=>{
  const s=fixture().open();
  const bounds=[{width:320,height:568,top:153,bottom:66},{width:568,height:320,top:86,bottom:66},
    {width:390,height:844,top:168,bottom:80},{width:1280,height:800,top:200,bottom:68}];
  function check() {
    const v=s.view();
    assert.ok(v.scene.moves.length<=6 && v.dock.length<=4);
    assert.deepEqual(v.actions.map(a=>a.targetId),v.scene.moves.map(m=>m.id));
    for(const b of bounds) {
      const model=shot(s,b);
      assert.ok(model.vertices.length>0 && model.vertices.length<500000 && model.vertices.every(Number.isFinite));
      assert.equal(model.buttons.length,v.scene.moves.length);
      for(const [i,p] of model.buttons.entries()) {
        assert.ok(p.w>=48 && p.h>=48);
        assert.ok(p.x-p.w/2>=0 && p.x+p.w/2<=b.width);
        assert.ok(p.y-p.h/2>=b.top && p.y+p.h/2<=b.height-b.bottom);
        if(i) assert.ok(model.buttons[i-1].x+model.buttons[i-1].w/2<p.x-p.w/2);
      }
    }
  }
  check();
  for(let n=0;n<15;n++) {
    const kind=['tree','flag','block','lamp','spring','water'][n%6],r=Math.floor(n/5),c=n%5;
    act(s,'new-'+kind,'row-'+r);check();act(s,'col-'+c,'rotate','color');check();act(s,'confirm-item');
  }
  check();act(s,'commands');wire(s,0,3);wire(s,0,4);wire(s,1,0);act(s,'command-1');check();
  act(s,'run','next','next','next');check();act(s,'commands','garden','exhibit','show','confirm-show');check();
});
