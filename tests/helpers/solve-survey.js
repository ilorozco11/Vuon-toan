// Test-only path generator. Solve from the supplied specimen list, not ready,
// success, feedback or renderer coordinates. Both B67 trails are supported.
export function solveSurvey(p,site=0) {
  const {kind,tokens,less,target,box,count,goal}=p.params;
  const steps=[];
  const visit=p.initial.site===null;
  if (visit) steps.push('visit-'+site);
  if(kind==='chance') {
    if(goal!==null) {
      const hits=goal===0?count:goal===1?1:0;
      for(let i=0;i<count;i++) steps.push('put-'+(i<hits?target:1-target));
    } else {
      const hits=box.filter(v=>v===target).length;
      steps.push('say-'+(hits===0?2:hits===box.length?0:1),'draw');
    }
    return steps;
  }
  const list=visit&&site?[...tokens].reverse():tokens;
  if(kind==='tally') {
    // A repair may leave a pre-tagged object behind. Navigate to it after
    // attaching every blank tag rather than assuming a fixed cursor.
    const marks=visit&&site?[...p.initial.marks].reverse():[...p.initial.marks];
    let at=0;
    for(let k=0;k<list.length;k++) {
      if (marks[at]===list[at]) {
        const wrong=marks.findIndex((v,i)=>v!==list[i]);
        if(wrong===-1) break;
        while(at!==wrong) {
          steps.push('next');
          at=(at+1)%list.length;
        }
      }
      steps.push('tag-'+list[at]);
      marks[at]=list[at];
      const next=marks.indexOf(null);
      if(next!==-1) at=next;
    }
    return steps;
  }
  if(kind==='pictograph') {
    const a=list.filter(x=>x===0).length, b=list.length-a;
    for(const [t,n] of [a,b].entries()) {
      const needed=n-p.initial.bars[t];
      for(let i=0;i<Math.abs(needed);i++) steps.push((needed>0?'add-':'cut-')+t);
    }
    const sign=less?b-a:a-b;
    steps.push('compare','pick-'+(sign===0?2:sign>0?0:1));
    return steps;
  }
  throw new RangeError('Unrecognised task');
}
