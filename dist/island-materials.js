// Heights count the number of solid terrain cells below the building surface.
export const SIZE = 24, HEIGHT = 10;
export function groundLevel(x, y) {
  if (x < 16 && y < 16) return 0;
  const distance = Math.max(Math.abs(x - 19), Math.abs(y - 18));
  return Math.max(0, 3 - Math.floor(distance / 2));
}
export const additions = {
  grass: [['leaves','Lá cây','#589d51'],['moss','Rêu','#839750'],['snow','Đất phủ tuyết','#e9f4ff']],
  wood: [['oak','Ván sồi','#b38853'],['birch','Ván bạch dương','#e7d399'],['glass','Kính','#bdeaf0']],
  soil: [['sand','Cát','#f1d996'],['red-sand','Cát đỏ','#cf8150'],['clay','Đất sét','#a9b2c3']],
  stone: [['gravel','Sỏi','#99918a'],['cobble','Đá cuội','#8e999a'],['sandstone','Đá sa thạch','#d4bf86']],
  brick: [['coal','Quặng than','#686b72'],['iron','Quặng sắt','#bc9684'],['tnt','TNT','#dc5741']],
  water: [['lava','Dung nham','#ff8232'],['obsidian','Đá núi lửa','#574866'],['glowstone','Đá phát sáng','#ffce59']]
};
const neighbors = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export function settleEdit(world, action) {
  const falls=[];
  const {position, type} = action;
  if (!position || !['block','detonate','erase'].includes(type)) return falls;
  const {x,y,z} = position, columns = new Set([x+','+y]);
  const voxels = world.voxels;
  for (const [dx,dy,dz] of neighbors) {
    const nx=x+dx, ny=y+dy, key=[nx,ny,z+dz].join(',');
    if (type==='detonate') {
      delete voxels[key];
      columns.add(nx+','+ny);
    } else if (type==='block' && action.material==='water' && voxels[key]?.material==='lava') {
      voxels[key].material='obsidian';
    } else if (type==='block' && action.material==='lava' && voxels[key]?.material==='water') {
      voxels[[x,y,z]].material='obsidian';
    }
  }
  const objects = new Set(world.objects.map(o=>[o.x,o.y,o.z].join(',')));
  for (const column of columns) {
    const [cx,cy]=column.split(',').map(Number);
    let floor=groundLevel(cx,cy);
    for (let level=floor; level<HEIGHT; level++) {
      const key=column+','+level, block=voxels[key];
      if (!block && !objects.has(key)) continue;
      if (['sand','red-sand','gravel'].includes(block?.material)) {
        if (floor<level) { voxels[column+','+floor]=block; delete voxels[key]; falls.push({key:column+','+floor,distance:level-floor}); }
        floor++;
      } else floor=level+1;
    }
  }
  return falls;
}
