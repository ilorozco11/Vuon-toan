import { geometry } from '../island-geometry.js';

// Same basis as paintCargo. x = across; y = down the play field. Points
// are projected onto the DOM only for readable labels + accessible controls.
export function diorama({width,height,top,bottom}, columns, rows) {
  const mesh = geometry(), buttons = [], labels = [];
  const room = Math.max(1,height-top-bottom);
  const unit = Math.min((width-8)/columns, room/rows, 86);
  const cx = width/2, cy = top + room/2;
  const point = (x,y) => ({x:cx+x*unit, y:cy+y*unit});
  function slab(x,y,w,d,color,h=0,thickness=.18) {
    const points = (level) => [[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b]) =>
      [11.5+x+a*w/2, level, 11.5+(y+b*d/2)/.64]);
    const t = points(h), b = points(h-thickness);
    mesh.face(t,color);
    for (let i=0;i<4;i++) mesh.face([t[i],t[(i+1)%4],b[(i+1)%4],b[i]],color,.73);
  }
  function model(kind,x,y,scale,base=0,animate=false) {
    mesh.model(kind,11.5+x,base,11.5+y/.64,scale,0,0,animate ? 8 : 0);
  }
  function target(id, title, x, y, width, height, label='') {
    buttons.push({id,title,...point(x,y),w:Math.max(48,unit*width),h:Math.max(48,unit*height),label});
  }
  function label(text,x,y,kind='') { labels.push({text,...point(x,y),kind}); }
  function finish(motion=null) {
    return {cx,cy,unit,vertices:mesh.array(),buttons,labels,motion};
  }
  return {slab, model, target, label, finish, unit};
}
