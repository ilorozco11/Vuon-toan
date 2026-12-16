import { solveSeeds } from './helpers/solve-seeds.js';
import { solveMarket } from './helpers/solve-market.js';
import { solveThousands } from './helpers/solve-thousands.js';
import { solveSurvey } from './helpers/solve-survey.js';
import { solution as first } from './term1-paths.mjs';
import { generate } from '../dist/universe/term2/generate.js';
export function solution(kind,level,seed,lesson) {
  const p=generate(kind,level,seed,lesson);
  if (/^(mult|div|storymult|storydiv|share|pack)/.test(kind)) return solveSeeds(p);
  if (['solids','lengthunits','lengthcalc','measurechoice','money'].includes(kind)) return solveMarket(p);
  if (['tally','pictograph','chance'].includes(kind)) return solveSurvey(p);
  if (['lines','shapes','flatshapes','draw','assembly','kg','litre','clock','calendar'].includes(kind))
    return first(kind,level,seed,lesson);
  if (kind==='lamps') return Array(4).fill('string-5');
  if (kind==='holds') return ['hold-0-5','hold-0-5','hold-1-5','hold-1-5'];
  if(lesson===69) {
    const {a,delta}=p.params, b=Math.abs(delta);
    const path=[delta>0?'attach':'remove'];
    if (delta<0 && a%10<b%10) path.push('break');
    path.push(...Array(Math.floor(b/10)).fill('post-10'), ...Array(b%10).fill('post-1'));
    if(delta>0 && a%10+b%10>=10) path.push('pack');
    return path;
  }
  return solveThousands(p);
}
