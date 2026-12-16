// Carry the retry key through nested imports (WebKit caches failed module jobs).
const { diorama } = await import('./diorama.js'+new URL(import.meta.url).search);

export function adapter(view, done, event, cursor) {
  const {objects, span, position:{placed}, check:{objectiveFacts:facts}} = view;
  const full = placed.length === 2;
  const first = facts.holes[0] ?? 0;
  const at = cursor ?? first;
  const trouble = [];
  if (facts.overlaps.length) trouble.push('chồng ở vạch '+facts.overlaps[0]);
  if (facts.holes.length) trouble.push('hở ở vạch '+facts.holes[0]);
  if (facts.excess) trouble.push('thừa '+facts.excess+' cm');
  const report = trouble.join(', ');
  const note = done ? 'Cầu vừa khít! '+placed.map(p => p.length).join(' + ')+' = '+span+' cm.' :
    full ? (report ? 'Cầu '+report+'. Lùi để sửa nhé.' : 'Vừa khít rồi. Cho tàu qua nhé!') :
    'Đặt ván từ vạch '+at+'. Chạm ván bên dưới. Dùng mũi tên để đổi vạch.';
  return {
    note, at, count:'Ghép hai ván bắc cầu dài '+span+' cm',
    controls:[['left','←','Dời mốc sang trái'], ['right','→','Dời mốc sang phải'],['check','Qua cầu']],
    draw(bounds) {
      // A single row in landscape keeps plank hit areas apart at 48px.
      const wide = bounds.width >= 500 && bounds.height-bounds.top-bounds.bottom < 265;
      const {slab,model,target,label,finish} = diorama(bounds,wide?20:12.2,wide?8:10.4);
      const ink = '#193958', board = '#ffe19a';
      slab(0,-1.48,11.8,4.33,ink,-.7,.2);
      slab(0,-1.48,11.73,4.22,'#98d8ee',-.62);
      for (const s of [-1,1]) {
        model('cloud',s*4.4,-3.65,1.75,-.45);
        slab(4.9*s,-2.03,1.8,1.92,'#529c59',.02,.46);
        slab(4.9*s,-2.03,1.78,1.11,'#794831',.08);
      }
      slab(0,-.47,8.86,1.11,'#ffedbb',.05);
      for (let i=0;i<=span;i++) {
        slab(i-4,-.84,.044,.3,ink,.06);
        label(String(i),i-4,-.42,'tick');
      }
      for (const [index,part] of placed.entries()) {
        const length = Math.min(part.length, span-part.at);
        const mid = part.at-4+length/2;
        const h = .1+index*.045;
        slab(mid,-2.03,length-.03,1.21,index?'#f7ae4c':'#f7cd6c',h,.31);
        for (let i=1;i<length;i++) slab(part.at-4+i,-2.03,.033,1.17,'#9d5e27',h+.01);
      }
      const marks = (list,text) => {
        for (const i of list) {
          slab(i-3.5,-2.03,.94,1.08,'#a43135',.2);
          label(text,i-3.5,-2.18,'issue');
        }
      };
      if ((!done && full) || facts.excess) {
        marks(facts.holes,'?');
        marks(facts.overlaps,'×');
        if (facts.excess) label('+'+facts.excess,4.74,-2.21,'issue');
      }
      if (!full) {
        slab(at-4,-2,.064,2.05,'#59379c',.23);
        label('▼',at-4,-3.09,'pin');
      }
      model('train',done ? 4.93 : -4.93,-2.04,1.74,.14,done);
      const [row,w,d] = wide ? [2,19,2.5] : [2.67,11.82,4.22];
      slab(0,row,w,d,ink,-.12,.36);
      slab(0,row,w-.12,d-.06,'#287271',-.04);
      for (const [i,plank] of objects.entries()) {
        const x = wide ? [-7.53,-2.82,2.43,7.1][i] : i%2 ? 2.91 : -2.91;
        const y = wide ? row : i<2 ? 1.69 : 3.67;
        if (placed.some(part => part.id === plank.id)) continue;
        slab(x,y,plank.length,1.54,'#ad602d',.05,.22);
        slab(x,y,plank.length-.055,1.41,board,.10);
        for(let n=1;n<plank.length;n++) slab(x-plank.length/2+n,y-.51,.04,.31,'#744124',.12);
        const text = plank.length+' cm';
        if (full) label(text,x,y+.08,'stone');
        else target(plank.id,'Đặt ván '+text+' số '+(i+1)+' từ vạch '+at,x,y,plank.length,wide?2.3:1.92,text);
      }
      return finish(done && event?.type === 'check' ? {dx:-9.86,dz:0,lift:.22,duration:970} : null);
    },
  };
}
