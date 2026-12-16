import { solution as plot } from './term1-harvest-solver.mjs';
import { solution as watch } from './term1-time-solver.mjs';
import { solution as workshop } from './term1-geometry-solver.mjs';
import { train } from '../dist/universe/term1/train.js';

const repeat = (n,id)=>Array(n).fill(id);
function rail(kind,level,seed,lesson) {
  const p=train(kind,level,seed,lesson);
  const nums=p.prompt.match(/\d+/g)?.map(Number);
  if(kind==='number') {
    const [a,b]=level===2?[Math.floor(nums[0]/10),nums[0]%10]:nums;
    return [...(level===2?['empty']:[]),...repeat(a,'ten'),...repeat(b,'one'),'tag-'+(a*10+b)];
  }
  if(kind==='terms') return ['role-0','role-0','role-1'];
  if(kind==='dispatch') return ['role-0','role-1','role-2'];
  if(kind==='line') {
    const [from,n,step]=nums,right=p.prompt.includes('phải');
    return [...repeat(n,right?'right':'left'),'tag-'+(from+(right?n:-n)*step)];
  }
  if(kind==='compare100') {
    const [x,y]=p.describe(p.initial).text.match(/\d+/g).map(Number);
    return ['first-'+(p.prompt.includes('nhiều')?Math.max(x,y):Math.min(x,y))];
  }
  if(kind==='difference') {
    const [x,,y]=p.describe(p.initial).text.match(/\d+/g).map(Number);
    return ['match',...repeat(Math.abs(x-y),x>y?'b':'a')];
  }
  const [a,b]=nums, add=!p.prompt.includes('giao ');
  const load=(n,key)=>[...repeat(Math.floor(n/10),key+'-10'),...repeat(n%10,key+'-1')];
  const path=[];
  if(!p.initial.direction) path.push(add?'receive':'send');
  if(p.initial.source) path.push(...load(a,'source'));
  if(!add && a%10<b%10) path.push('open');
  path.push(...load(b,'dock'));
  if(add && a%10+b%10>=10) path.push('bind');
  if(p.prompt.includes('biển')) path.push('tag-'+(add?a+b:a-b));
  return path;
}

export function solution(kind,level,seed,lesson) {
  const solve=['clock','calendar'].includes(kind)?watch:
    ['lines','shapes','flatshapes','draw','assembly'].includes(kind)?workshop:
    ['add20','story20','sub20','moreless','kg','litre'].includes(kind)?plot:rail;
  return solve(kind,level,seed,lesson);
}
