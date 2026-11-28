// Hand-calculated answers. These are independent of the catalog's scoring metadata.
const groups = (...sizes) => {
  let piece=0;
  return sizes.map(size=>Array.from({length:size},()=>piece++));
};

export const STORY_ANSWERS = [
  6, [[3,0]], 18, groups(4,4), [8,30], 13,
  '3 khay, 4 hạt lẻ', [[0,1,2,3,4],[5,6,7,8,9],[],[],[]], 3, [[3,0],[2,1]], [[4,2],[5,3]], 7,
  12, groups(6,6), [[3,4]], [[0,2,4]], groups(5,4,3), 'Lượt đầu',
  [[1,3,2,0]], [[0,1,2,4,5,6,7,9,10]], groups(7,7), '370', [9,15], '2026-05-02',
  [[2,0],[3,1]], 150, groups(5,5,5), '2026-05-15', '50', groups(2,2,2,2,2,2),
  8, [[2,3,1]], groups(5,5,5), groups(5,5,5), 'Cam', groups(6,6)
];

export function repeatAnswer(id,seed,index) {
  const n=seed%7+2;
  switch (id) {
    case 'dock-planks': return [[3,0]];
    case 'dock-clock': return [n,n%2?15:30];
    case 'garden-water': return [[3,0],[1,2]];
    case 'garden-delivery': {
      const perBoat=3+seed%3;
      return [groups(...Array(perBoat*2).fill(2)),groups(perBoat,perBoat),perBoat*2][index];
    }
    case 'market-money': {
      const ten=n+5>=10, base=ten?10:5;
      const extra=n+5-base;
      return [[ten?6:4,...(extra>=2?[2]:[]),...(extra%2?[0]:[]),...(extra===4?[3]:[])]];
    }
    case 'market-chart': return ['Ổi','Cam','Táo'][n%3];
    case 'rail-order': return [[3,1,0,2]];
    case 'rail-calendar': return '2026-05-0'+n;
    case 'post-split': return groups(...Array(n%3+2).fill(5));
    case 'post-address': return n*100+9;
    case 'fair-tally': return n+5;
    case 'fair-tables': return groups(n,n);
    default: throw Error('Unknown repeat '+id);
  }
}
