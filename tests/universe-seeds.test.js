import test from 'node:test';
import assert from 'node:assert/strict';
import { seeds } from '../dist/universe/term2/seeds.js';
import { missions } from '../dist/universe/term2/catalog.js';
import { diorama } from '../dist/universe/diorama.js';
import { solveSeeds } from './helpers/solve-seeds.js';

const fields = missions.filter(d=>d.section==='Vườn hạt');
const range = n => Array.from({length:n},(_,i)=>i);
const move = (p,s,id) => p.describe(s).moves.find(m=>m.id===id)?.next;
function play(p,ids,s=p.initial) {
  for (const id of ids) {
    const next=move(p,s,id);
    assert.ok(next,p.prompt+' / '+id+' / '+JSON.stringify(s));
    s=next;
  }
  return p.describe(s);
}

function checkMesh(scene) {
  const d=diorama({width:320,height:568,top:180,bottom:76},12,7.6);
  scene.draw(d);
  const {vertices,labels}=d.finish();
  assert.ok(vertices.length && vertices.every(Number.isFinite));
  assert.ok(labels.length && labels.every(l=>l.x>0 && l.x<320 && l.y>180 && l.y<492));
}

test('Greenhouse: all 28 fields × 3 modes are bounded, deterministic and solvable',()=>{
  assert.equal(fields.length,28);
  for (const {kind,lesson} of fields) for(const level of [0,1,2]) {
    const seen=new Set();
    for (const seed of [...range(20),0xffffffff]) {
      const p=seeds(kind,level,seed,lesson);
      const {operation,groups,each,total}=p.params;
      assert.ok([groups,each].every(n=>Number.isInteger(n) && n>=1 && n<=10));
      assert.ok([2,5].includes(operation==='share'?groups:each));
      assert.equal(total,groups*each);
      assert.equal(p.hints.length,3);
      seen.add(p.fingerprint);
      const start=p.describe(p.initial);
      assert.ok(!start.attempted && !start.ready);
      const path=solveSeeds(p);
      assert.ok(path.length>0 && path.length<=17);
      const scene=play(p,path);
      assert.ok(scene.ready && scene.attempted && scene.success);
      for(const view of [start,scene]) {
        assert.ok(view.moves.length<=6 && view.moves.every(m=>m.title && m.label));
        assert.equal(new Set(view.moves.map(m=>m.id)).size,view.moves.length);
        if (!seed) checkMesh(view);
      }
      const again=seeds(kind,level,seed,lesson);
      assert.equal(again.fingerprint,p.fingerprint);
      assert.equal(play(again,path).text,scene.text);
    }
    assert.ok(seen.size>=6,kind);
  }
});

test('B37: 2+2+2 is 2×3, not just six seeds spread arbitrarily',()=>{
  const p=seeds('multmeaning',0,0,37);
  assert.equal(play(p,['more','more']).attempted,false);
  const uneven=['more','load','more','more','load']; // [2,1,3]
  assert.equal(play(p,uneven).ready,false);
  const fixed=play(p,[...uneven,'lift','lift','less','load','load']);
  assert.ok(fixed.ready);
  assert.match(fixed.success,/2\+2\+2 = 2 × 3 = 6/);
  assert.equal(play(p,['lift','more','more','more','load','load']).ready,false);
});

test('B38/B42: assign roles by position, not just value; changing grouping is a preview',()=>{
  const p=seeds('multterms',0,0,38);
  const alt=play(p,['flip']);
  assert.match(alt.text,/2 khay, mỗi khay 5 hạt/);
  assert.match(play(p,['flip','trays']).text,/5 khay, mỗi khay 2 hạt/);
  assert.equal(alt.attempted,false);
  checkMesh(alt);
  assert.equal(play(p,['role-0','role-1','role-0']).ready,false);
  assert.equal(play(p,['flip','flip','role-0','role-0','role-1']).ready,true);
  const q=seeds('divterms',0,0,42);
  assert.match(play(q,['trays']).text,/5 khay, mỗi khay 4 hạt/);
  const wrong=['role-0','role-2','role-1'];
  assert.equal(play(q,wrong).ready,false);
  const fixed=play(q,[...wrong,'peel','peel','role-1','role-2']);
  assert.ok(fixed.ready);
  assert.match(fixed.success,/20 : 5 = 4.*4 hạt mỗi khay/);
});

test('B39/40/43/44: all ten table facts, same divisor in both sharing contexts',()=>{
  for(const [lesson,kind,k] of [[39,'mult2',2],[40,'mult5',5],[43,'div2',2],[44,'div5',5]]) {
    for(const seed of range(10)) {
      const p=seeds(kind,1,seed,lesson);
      const n=seed+1;
      assert.equal(p.params.total,k*n);
      const path=solveSeeds(p);
      const scene=play(p,path);
      assert.ok(scene.ready);
      assert.ok(scene.success.includes(lesson<41?k+' × '+n+' = '+k*n:k*n+' : '+k+' = '+n));
      if(lesson<41) continue;
      for(const role of ['share','pack']) {
        const {each,groups}=seeds(role,1,seed,lesson).params;
        assert.equal(role==='share'?groups:each,k);
      }
    }
  }
});

test('B41: both readings of 20 : 5, no overdraw and no credit for the wrong unit',()=>{
  for(const [kind,size,count,answer,other] of [['share',4,5,'seed','tray'],['pack',5,4,'tray','seed']]) {
    const p=seeds(kind,0,0,41);
    assert.match(p.prompt,kind==='share'?/20 hạt chia đều vào 5 khay/:/20 hạt, mỗi khay 5 hạt/);
    const path=[...Array(size).fill('more'),...Array(count-1).fill('load')];
    const filled=play(p,path);
    assert.equal(filled.attempted,false);
    assert.equal(filled.moves.find(m=>m.id==='load').next,null);
    const wrong=play(p,[...path,'unit-'+other]);
    assert.ok(wrong.attempted && !wrong.ready);
    const fixed=play(p,[...path,'unit-'+other,'unit-'+answer]);
    assert.ok(fixed.ready);
    assert.match(fixed.success,kind==='share'?/20 : 5 = 4. Mỗi khay có 4 hạt/:/20 : 5 = 4. Có 4 khay/);
    assert.equal(play(p,[...path,'unit-'+answer,'lift']).ready,false);
  }
});

test('B45/B71: a sign or unit alone cannot replace the physical groups',()=>{
  for(const seed of range(20)) {
    const p=seeds('storymult',1,seed,45);
    const {each,groups,total}=p.params;
    assert.notEqual(each+groups,total);
    assert.equal(play(p,['mark-groups']).ready,false);
    const trays=solveSeeds(p).slice(0,-1);
    assert.equal(play(p,trays).attempted,false);
    assert.equal(play(p,[...trays,'mark-add']).ready,false);
    assert.equal(play(p,[...trays,'mark-add','mark-groups']).ready,true);
    for(const kind of ['share','pack']) {
      const q=seeds(kind,1,seed,71);
      assert.match(q.prompt,/luống/);
      const wrong=kind==='share'?'unit-tray':'unit-seed';
      assert.equal(play(q,[...solveSeeds(q),wrong]).ready,false);
    }
  }
});

test('B75: accept every valid partition of two beds, reject and repair wrong trays',()=>{
  for(const seed of range(8)) {
    const p=seeds('multmeaning',1,seed,75);
    const {groups,each}=p.params;
    assert.match(p.prompt,/mỗi luống 1 đến 5 khay/);
    let choices=0;
    for(let i=0;i<=groups;i++) {
      if(i>5 || groups-i>5) continue;
      const path=[...Array(i).fill('a-'+each),...Array(groups-i).fill('b-'+each)];
      assert.equal(play(p,path).ready,i>0 && i<groups);
      if(i>0 && i<groups) choices++;
    }
    assert.ok(choices>=2);
  }
  const p=seeds('multmeaning',0,0,75);
  const wrong=['b-2','b-2','b-2','b-2','b-2','a-5']; // all 20 used, but not 5 per tray
  assert.ok(play(p,wrong).attempted && !play(p,wrong).ready);
  assert.ok(play(p,[...wrong,...Array(5).fill('lift-b'),'b-5','b-5']).ready);
});
