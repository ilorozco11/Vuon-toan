// Test-only, derives a route from authored facts, never the live reducer.
export function solveMarket(problem) {
  const p=problem.params;
  switch(p.kind) {
    case 'solids':
      return p.required.map(v=>'part-'+p.pieces.indexOf(v));
    case 'lengthunits': {
      const cm={cm:1,dm:10,m:100,km:100000};
      for (const unit of p.units) {
        if (p.target ? unit!==p.target : cm[unit]>=cm[p.unit]) continue;
        const value=cm[p.unit]*p.from/cm[unit];
        if (!p.values.includes(value)) continue;
        const out=[];
        if(problem.initial.value!==value) out.push('num-'+value);
        if(problem.initial.mark!==unit) out.push('mark-'+unit);
        return out;
      }
      break;
    }
    case 'measurechoice':
      if (['bút chì','viên phấn','chìa khóa'].includes(p.item)) return ['tool-ruler','unit-cm'];
      if (p.item.startsWith('đường')) return ['tool-post','unit-km'];
      return ['tool-tape', p.size>3?'unit-dm':'unit-m'];
    case 'money': {
      for(let mask=1;mask<2**p.bills.length;mask++) {
        if(p.bills.reduce((a,b,i)=>a+((mask>>i)&1)*b,0)!==p.goal) continue;
        return p.bills.flatMap((_,i)=>Boolean(mask&(1<<i))!==problem.initial.selected.includes(i)?['bill-'+i]:[]);
      }
      break;
    }
    case 'lengthcalc': {
      const span=p.to-p.from;
      const out=[...Array(p.starts.indexOf(p.from)).fill('start'),...Array(p.ends.indexOf(p.to)).fill('end')];
      if (p.other===null) return [...out,'read-'+span];
      return [...out,...Array(p.values.indexOf(span)+1).fill('read'),'cmp-'+(Math.sign(span-p.other)+1)];
    }
  }
  throw Error('No market route: '+JSON.stringify(p));
}
