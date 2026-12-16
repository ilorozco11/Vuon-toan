// Carry the retry key through nested imports (WebKit caches failed module jobs).
const { diorama } = await import('./diorama.js'+new URL(import.meta.url).search);

export function adapter(view, done, event) {
  const { aboard, tick, value } = view.position;
  const { objects, start, jumps } = view;
  const x = i => (i-2.5)*2;
  const landed = tick !== start;
  const goal = 'Từ '+objects[start].value+', đi '+jumps+' bước sang phải →';
  let note = !aboard ? 'Chạm bạn Rùa bên bờ để đưa bạn lên bè.' :
    !landed ? 'Chạm hòn đá nơi bè cần dừng.' : 'Bè ở vạch '+value+'. Con thử cập bến nhé!';
  if (event?.type === 'check' && !done)
    note = (view.check.reason === 'far' ? 'Bè đi quá xa.' : 'Bè chưa tới nơi.')+' Lùi rồi đếm từng khoảng nhé.';
  if (done) note = 'Từ 1 qua 2, 3, tới 4. Rùa đã tới bờ!';
  return {
    note, count:goal,
    controls:[['check','Cập bến']],
    draw(bounds) {
      const {slab,model,target,label,finish} = diorama(bounds,12.5,7.6);
      slab(0,0,12.3,6.6,'#094e68',-.4,.45);
      for (let i=0;i<11;i++) slab(0,-3+i*.6,12.16,.61,i%2?'#55d1cc':'#4ec5c6',-.35);
      for (const s of [-1,1]) {
        slab(4.35*s,-2.04,3.16,1.97,'#f3c87a',-.1);
        slab(4.35*s,-2.19,3.14,1.84,'#a1d858',0);
      }
      model('tree',5.05,-2.34,1.38);
      model('flower',3.18,-2.45,.83);
      model('grass',-5.34,-2.2,.86);
      const stream = .68;
      slab(0,stream,11.55,.11,'#113b5c',0);
      for (let i=0;i<4;i++) slab(5.52+.1*i,stream,.12,.62-.15*i,'#113b5c',.02);
      objects.forEach(({id,value},i)=>{
        const active = i === tick;
        slab(x(i),stream,.09,.63,'#113b5c',.04);
        slab(x(i),1.96,1.69,1.47,active?'#fbac37':'#196b8c',-.04,.33);
        slab(x(i),1.96,1.53,1.32,active?'#ffea83':'#fbf7de',.06);
        if (aboard && !landed && !active) target(id,'Đi tới vạch '+value,x(i),1.92,1.92,1.83,String(value));
        else label(String(value),x(i),1.92,'stone');
      });
      const raft = x(tick);
      const moving = event?.type === 'move';
      const from = !aboard || !landed ? -4.15 : x(start);
      const pos = aboard ? raft : -4.15;
      const z = aboard ? -.18 : -2;
      model('turtle',pos,z,1.91,aboard ? .09 : 0,moving);
      if (!aboard) target('turtle','Đưa Rùa lên bè',pos,-2.34,2.3,2.25);
      for (let i=-1;i<=1;i++) slab(raft+i*.48,-.14,.46,1.07,'#efac53',.07);
      for (const y of [-.47,.21]) slab(raft,y,1.44,.075,'#5a4129',.08);
      if (done) model('flag',raft+.52,-.59,1.03,.08);
      return finish(moving ? {dx:from-pos,dz:landed?0:-1.82/.64,lift:.58,duration:420} : null);
    },
  };
}
