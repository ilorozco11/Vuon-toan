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
      const stage = diorama(bounds,12,7.6);
      const {slab,model,target,label,finish} = stage;
      slab(0,0,11.95,7.28,edge,-.35,.44);
      slab(0,-1.13,11.74,4.71,lawn,-.12,.2);
      scene.draw(stage);
      // At low landscape heights the model scales down; keep finger targets separate.
      const n = scene.moves.length, stride = Math.max(11.82/n, 49/stage.unit);
      for (const [index,move] of scene.moves.entries()) {
        const x = stride*(index-(n-1)/2), y = 2.38;
        const selected = !!move.selected;
        slab(x,y,stride-.14,1.98,selected?'#b76427':'#144d5c',-.08,.2);
        slab(x,y,stride-.22,1.83,selected?'#ffcf52':move.next?'#fffbe4':'#c0d6d4',.055,.15);
        if (done) continue;
        target(move.id,move.title,x,y-.04,stride-.1,1.9,move.label);
      }
      if (done) {
        for (const x of [-4.2,4.2]) model(prop,x,3,.98,.12);
        label('✓  '+mode.name,0,2.32);
      }
      return finish();
    },
  };
}
