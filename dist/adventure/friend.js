import { geometry } from '../island-geometry.js';
import { project } from '../island-camera.js';
import { figure } from './figures.js';

const gems = ['#99ed69','#ffb42c','#8ddeff','#55d9bb','#3795ff','#ad8df8','#f76986'];
const offsets = [[-1,1],[-1,0],[0,1],[1,-1],[1,0],[0,-1],[1,1],[-1,-1]];

// This tree and its fruit belong to the story, not to the child's block grid.
export function memoryTree(heights, friend) {
  const {kind, tree=0} = friend;
  const model = geometry();
  const x = 10, y = 9, z = heights[x][y];
  const size = 1.7 + tree * .19;
  model.shadow(x,z+.025,y,1,.82,'#85b94d');
  model.model('tree',x-.5,z+.04,y-.62,size,.4,1);
  for (let i=0;i<tree;i++) {
    const t = (i / 7) * Math.PI * 2;
    model.top(x+Math.cos(t)*.71,z+.06,y+Math.sin(t)*.71,.16,.16,gems[i]);
    model.mesh(figure('crystal',{variant:i}),x+Math.cos(t)*.71,z+.07,y+Math.sin(t)*.71,.67,.87);
  }
  if(kind==='egg') model.mesh(figure('egg'),x+.1,z+.032,y+.18,1.18,Math.PI/4);
  return model.array();
}

export function companionBody({kind,stage=0,color=0}) {
  const model = geometry();
  model.shadow(0,.029,0,.427,.318,'#8a9f49',4);
  model.mesh(figure(kind,{paint:color,winged:stage>=30}),0,.035,0,stage>=15?1.24:1.04,0,4);
  return model.array();
}

// Pick a clear square to the side, checking both the surface and placed props.
// No free neighbour is possible in a completely enclosed build. In that case
// the companion floats above the player, never inside a wall.
export function followerPosition(actor, rotation, heights, occupied) {
  const cellX = Math.round(actor.x), cellY = Math.round(actor.y);
  const floor = heights[cellX][cellY];
  const c = [1,0,-1,0][rotation], s = [0,-1,0,1][rotation];
  for (const [u,v] of offsets) {
    const dx = u*c-v*s, dy = v*c+u*s;
    const x = cellX+dx, y = cellY+dy;
    const z = heights[x]?.[y];
    if (z === undefined || Math.abs(z-floor)>1 || occupied?.has(x+','+y)) continue;
    return {x:actor.x+dx, y:actor.y+dy, z:actor.z-floor+z};
  }
  return {...actor,z:actor.z+2.18};
}

export function projectFriend(button, point, camera, focus, width, height) {
  const p = project(point.x, point.y, point.z-.2, camera.rotation);
  const x = width/2 + ((p.x-480)*camera.zoom+480+camera.panX-focus.cx)*focus.scale;
  const y = height/2 + ((p.y-310)*camera.zoom+310+camera.panY-focus.cy)*focus.scale;
  button.hidden = x<24 || x>width-24 || y<76 || y>height-(height<500?88:177);
  if (button.hidden) return;
  button.style.left = Math.round(x)+'px';
  button.style.top = Math.round(y)+'px';
}
