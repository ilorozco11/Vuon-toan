// The oracle uses only the quantities and the visible starting position.
export function solveSeeds(p) {
  const {kind,each,groups,lesson,order,operation} = p.params;
  if (kind==='multterms' || kind==='divterms') {
    const jobs = kind==='multterms'?[0,0,1]:[0,1,2];
    return [...p.initial.tags.map(()=>'peel'),...order.map(i=>'role-'+jobs[i])];
  }
  if (lesson===75 && kind==='multmeaning') {
    const first = Math.floor(groups/2);
    return [...p.initial.b.map(()=>'lift-b'),...Array(first-p.initial.a.length).fill('a-'+each),
      ...Array(groups-first).fill('b-'+each)];
  }
  const existing = p.initial.trays;
  const bad = existing.filter(n=>n!==each).length;
  const dial = each<=5 ? Array(each).fill('more') : Array(11-each).fill('less');
  const unit = kind==='storymult'?['mark-groups']:operation==='multiply'?[]:[operation==='share'?'unit-seed':'unit-tray'];
  return [...Array(bad).fill('lift'),...dial,...Array(groups-existing.length+bad).fill('load'),...unit];
}
