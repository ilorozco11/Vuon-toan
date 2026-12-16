import { platform, stationLayout } from '../wind-platform.js';

export function adapter(view, done, event) {
  const { tens, dock, loose, remaining } = view.position;
  // The rendering adapter is explicitly pinned to the 47 + 8 fixture.
  const steps = Array.from({length:8},(_,i)=>i).filter(i=>!remaining.includes('crate-'+i));
  if (tens === 5) steps.push('bundle');
  let note = 'Chạm từng thùng ở bến để chuyển thêm 8 thùng lên tàu.';
  if (loose >= 10) note = 'Mình bó 10 thùng lẻ lại cho gọn nhé!';
  else if (!dock) note = 'Bến trống rồi. Kéo còi cho tàu đi nhé!';
  else if (steps.length) note = 'Còn '+dock+' thùng ở bến. Chuyển nốt lên toa nhé!';
  if (done) note = '47 + 8 = 55. Tàu đã lăn bánh!';
  return {
    note, count:'Toa: '+tens+' bó, '+loose+' lẻ  ·  Bến: '+dock,
    controls:[['move','Xếp 1'],['bundle','Bó 10'],['check','Kéo còi']],
    draw({width,height,top,bottom}) {
      const e = event?.type;
      const effect = e === 'move' ? Number(event.targetId.split('-')[1]) :
        e === 'check' && done ? 'depart' : e;
      const shot = platform({steps,complete:done},stationLayout(width,height,top,bottom),effect);
      const size = Math.min(shot.unit*2,Math.max(48,shot.unit*1.85));
      return {...shot, labels:[], buttons:shot.buttons.map(({id,x,y})=>({
        id:'crate-'+id, x, y, w:size, h:size, title:'Xếp thùng số '+(id+1),
      }))};
    },
  };
}
