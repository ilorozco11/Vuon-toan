const { diorama } = await import('../diorama.js'+new URL(import.meta.url).search);
const tones = {
  'Vườn hạt':['#196d62','#e3f5c2','flower'],
  'Đài Sao':['#3b487b','#e8e5ff','flower'],
  'Xưởng gió':['#17668b','#d9f0ff','flag'],
  'Hang nhạc':['#334b79','#dcf4ff','tree'],
  'Bến tàu':['#177488','#b3ebea','turtle'],
  'Cổng sao':['#375488','#d9e8fb','flower'],
  'Chợ đêm':['#b76439','#fff0bb','tree'],
  'Đài giờ':['#54548d','#e3e6fb','flag'],
};

export function adapter(view, done, event) {
  const {d,scene,mode} = view;
  const checked = event?.type === 'check';
  const note = done ? scene.success : (checked ? scene.feedback+' ' : '')+scene.text;
  return {
    note, count:done ? d.label + ' · Xong!' : view.prompt,
    controls:[['check',view.confirm]],
    draw(bounds) {
      const [edge,lawn,prop] = d.boardId.endsWith('02') ? ['#32805d','#e4f6bc','flower'] : tones[d.section];
      const n=scene.moves.length;
      // With enlarged text the six narrow instrument tiles become two
      // rows in portrait, or one full-width row in landscape. Project
      // the 3D plinth and the hit areas from the same measurements.
      const expanded=bounds.large && !done && n>0;
      const room=bounds.height-bounds.top-bounds.bottom;
      const cols=Math.min(n,bounds.width<525?3:6);
      const rows=expanded?Math.ceil(n/cols):0;
      const rowSize=expanded?Math.min(104,Math.max(64,Math.min(bounds.width*.21,room*.33))):0;
      const fieldHeight=Math.max(1,room-rowSize*rows-6);
      const fieldUnit=Math.min((bounds.width-8)/12,fieldHeight/5.2,86);
      const diagram={...bounds,height:bounds.top+fieldHeight+2.4*fieldUnit,bottom:0};
      const stage=diorama(expanded?diagram:bounds,12,7.6);
      const {slab,model,target,label,finish} = stage;
      slab(0,expanded?-1.14:0,11.95,expanded?4.99:7.28,edge,-.35,.44);
      slab(0,-1.13,11.74,4.71,lawn,-.12,.2);
      scene.draw(stage);
      // At low landscape heights the model scales down; keep finger targets separate.
      const stride = expanded ? Math.min(bounds.width-10,960)/cols/stage.unit
        : Math.max(11.82/n, 49/stage.unit);
      const depth = expanded ? rowSize/stage.unit : 2;
      for (const [index,move] of scene.moves.entries()) {
        const x = stride*(expanded?index%cols-(cols-1)/2:index-(n-1)/2);
        const y = expanded ? (bounds.height-bounds.bottom-stage.cy-4-
          (rows-Math.floor(index/cols)-.5)*rowSize)/stage.unit : 2.38;
        const selected = !!move.selected;
        slab(x,y,stride-.14,depth-.02,selected?'#b76427':'#144d5c',-.08,.2);
        slab(x,y,stride-.22,depth-.17,selected?'#ffcf52':move.next?'#fffbe4':'#c0d6d4',.055,.15);
        if (done) continue;
        target(move.id,move.title,x,y-.04,stride-.1,depth-.1,move.label);
      }
      if (done) {
        for (const x of [-4.2,4.2]) model(prop,x,3,.98,.12);
        label('✓  '+mode.name,0,2.32);
      }
      return finish();
    },
  };
}
