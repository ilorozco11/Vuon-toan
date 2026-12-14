import {SIZE,groundLevel,COLORS,MATERIALS,isToy} from './creative.js';
export const escapeXML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
import {rotateCell,project,svgTransform} from './island-camera.js';
export {rotateCell,project};
const points=p=>p.map(a=>a.join(',')).join(' ');
const poly=(p,fill,more='')=>`<polygon points="${points(p)}" fill="${fill}" ${more}/>`;
const top=(x,y)=>[[x,y-12],[x+24,y],[x,y+12],[x-24,y]];
const darken=(color,amount)=>'#'+color.slice(1).match(/../g).map(c=>Math.max(0,Math.min(255,parseInt(c,16)+amount)).toString(16).padStart(2,'0')).join('');
function materialDetail(material) {
 const flecks=(fill)=>`<path d="M-12 -2h5v3h-5zm14 4h4v3H2zm3-9h3v2H5z" fill="${fill}"/>`;
 switch(material){
  case 'sand': case 'red-sand': case 'gravel': return flecks('#79674e88');
  case 'oak': case 'birch': case 'sandstone': return '<path d="m-16-3 19 9m-8-15 19 9" stroke="#70523388" fill="none"/>';
  case 'glass': return '<path d="m-11 1 10-5m-5 8 12-6" stroke="#fff" stroke-width="2"/>';
  case 'coal': return flecks('#333440');
  case 'iron': return flecks('#e5be9c');
  case 'snow': return flecks('#bdd8e8');
  case 'clay': return flecks('#8895ad');
  case 'moss': case 'leaves': return flecks('#365f39aa');
  case 'obsidian': return flecks('#9b7eb0');
  case 'cobble': return '<path d="m-17 0 5-5 8 3-2 6-11-4m16-1 8-4 7 4-6 6z" fill="none" stroke="#667268"/>';
  default:return '';
 }
}
const naturalColors=new Map(MATERIALS.slice(6).map(([id,,color])=>[id,color]));
const harborMiniatures={
 'harbor-dock':`<path d="M-27-11H25M-23 4V-26M-9 9V-20M10 4V-26" fill="none" stroke="#855339" stroke-width="5"/><path d="M-15-22H26L17-8H-9Z" fill="#ad633a"/><path d="M4-22V-63L25-27H4Z" fill="#fff3cd"/><path d="M-8-6h26" stroke="#a8e1de"/>`,
 'harbor-garden':`<path d="M-29-12 0-25 29-14 0 0Z" fill="#a97447"/><path d="M-20-9 8-21M-9-4 19-16" stroke="#eecea0" stroke-width="3"/><path d="M-14-15v-21M9-16v-30" stroke="#448b55" stroke-width="4"/><path d="M-14-26Q-31-24-27-40Q-15-40-14-26Q-14-40-4-38Q1-25-14-26ZM9-33Q-7-32-4-46Q8-46 9-33Q9-48 23-49Q29-35 9-33Z" fill="#7fa163"/><circle cx="16" cy="-38" r="5" fill="#efaa53"/>`,
 'harbor-market':`<path d="M-28-13H28L22 2H-22Z" fill="#a96b46"/><path d="M-20-13v-32M20-13v-32" stroke="#88634b" stroke-width="4"/><path d="M-28-43-17-61H17L28-43Z" fill="#f0a274"/><path d="M-13-43-9-61M6-43 4-61" stroke="#fff1cf" stroke-width="6"/><path d="M-14-23H15v10h-29Z" fill="#edd8a5"/><circle cx="-7" cy="-24" r="5" fill="#f59c4c"/><circle cx="7" cy="-24" r="5" fill="#e57c3f"/>`,
 'harbor-rail':`<path d="M-24-8v-29H7v29M-29-39H12v7h-41Z" fill="#7592b1"/><path d="M7-19h20v11H7ZM17-19v-19h7v19" fill="#f4c66a"/><path d="M-17-30H-1v12h-16Z" fill="#fff7d6"/><circle cx="-16" cy="-6" r="7" fill="#5d5767"/><circle cx="16" cy="-6" r="7" fill="#5d5767"/>`,
 'harbor-post':`<path d="M-2 7v-29H5V7" fill="#ae7859"/><path d="M-25-22v-23q0-15 16-15h18q17 0 17 15v23Z" fill="#e9a1ab"/><path d="M-20-47h34v18h-34ZM-20-47l17 10 17-10" fill="#fff5d5"/><path d="M20-47v-23h15l-4 7h-11" fill="#bc5674"/>`,
 'harbor-fair':`<path d="M-24-7v-33H24v33Z" fill="#edc778"/><path d="M-32-39 0-67 32-39Z" fill="#b28ac4"/><path d="M-8-7v-21H8v21" fill="#f6a184"/><path d="M-32-36q32 13 64 0" fill="none" stroke="#854c71"/><g fill="#fff3ac"><circle cx="-24" cy="-33" r="4"/><circle cx="-12" cy="-28" r="4"/><circle cx="0" cy="-27" r="4"/><circle cx="12" cy="-28" r="4"/><circle cx="24" cy="-33" r="4"/></g>`
};
export function objectArt(kind,color=0,setting=0,rotation=0){const c=COLORS[color]||COLORS[0],ink='#302c27';let art='';
 if(kind==='balloon')art=`<path d="M-19-54L-8-8M0-64V-8M19-54L8-8" fill="none"/><ellipse cx="-19" cy="-57" rx="13" ry="17" fill="#f6a6bd"/><ellipse cy="-68" rx="15" ry="20" fill="${c}"/><ellipse cx="19" cy="-57" rx="13" ry="17" fill="#a8d8f0"/><path d="M-13-13H13L9 3H-9Z" fill="#d9a968"/><path d="M-10-5H10"/>`;
 else if(kind==='rainbow')art=`<g transform="scale(${[.7,1,1.25][setting]||1})"><path d="M-12 0A32 32 0 0 1 52 0" fill="none" stroke="#f3a1b5" stroke-width="9"/><path d="M-4 0A24 24 0 0 1 44 0" fill="none" stroke="#ffd66d" stroke-width="7"/><path d="M4 0A16 16 0 0 1 36 0" fill="none" stroke="#a8d8f0" stroke-width="7"/></g><circle cx="-12" cy="1" r="8" fill="#302c27"/><circle cx="10" cy="1" r="8" fill="#302c27"/><path d="M-17-8L-5-35L16-26L5-3Z" fill="${c}"/><ellipse cx="6" cy="-32" rx="12" ry="6" transform="rotate(22 6 -32)" fill="#fff3d7"/>`;
 else if(kind==='mushroom')art=`<path d="M-9-24L-11 1Q0 9 11 1L9-24" fill="#fff3d7"/><path d="M-29-23Q-21-64 0-55Q22-63 29-23Q0-13-29-23Z" fill="${c}"/><ellipse cx="-12" cy="-35" rx="6" ry="4" fill="white" stroke="none"/><circle cx="9" cy="-43" r="5" fill="white" stroke="none"/><path d="M-5-6Q0 0 5-6" fill="none"/><text x="19" y="-63" font-size="20" fill="#9a70bd" stroke="none">♪</text>`;
 else if(kind==='portal')art=`<ellipse cy="2" rx="26" ry="9" fill="#d6c5ee"/><ellipse cy="-31" rx="24" ry="35" fill="${c}"/><ellipse cy="-31" rx="16" ry="27" fill="#7563a4"/><path d="M-9-34Q15-53 10-26Q-4-7-9-34" fill="none" stroke="#fff1c6" stroke-width="3"/><path d="M20-65V-53M14-59H26" stroke="#e7ad41"/>`;
 else if(kind==='spring')art=`<ellipse cy="4" rx="24" ry="9" fill="#a8d8f0"/><path d="M-12-2L12-9L-12-16L12-23" fill="none" stroke="#6d80a1" stroke-width="4"/><path d="M-26-24Q-36-40-19-41Q-16-61 1-51Q18-61 24-42Q40-39 27-24Z" fill="${c}"/><path d="M-8-38Q0-30 8-38" fill="none"/>`;
 else if(kind==='robot')art=`<path d="M-11-4V7M11-4V7M-23-29L-32-16M23-29L32-16" stroke-width="5"/><rect x="-22" y="-46" width="44" height="44" rx="8" fill="${c}"/><path d="M0-46V-57"/><circle cy="-60" r="4" fill="#ffd66d"/><rect x="-15" y="-37" width="30" height="14" rx="6" fill="#fff9ec"/><circle cx="-6" cy="-30" r="2" fill="${ink}"/><circle cx="6" cy="-30" r="2" fill="${ink}"/><path d="M-12-12H12" stroke-width="3"/><text x="0" y="-7" text-anchor="middle" stroke="none" font-size="15">${['★','♥','☺'][setting]}</text>`;
 else if(kind==='gift-turtle-bay')art=`<path d="M-25-8L-31 1L-21 5L-12-2M13-5L20 5L29 1L24-9" fill="#76aa6d"/><path d="M-27-8Q-26-38-4-40Q18-41 22-9Q0 4-27-8Z" fill="${c}"/><circle cx="24" cy="-14" r="9" fill="#92c47d"/><circle cx="28" cy="-16" r="1.5" fill="${ink}"/><path d="M-9-39Q-5-64 16-58Q13-40-9-39Z" fill="#9ec35e"/><path d="M-10-38L5-50" fill="none"/>`;
 else if(kind==='gift-firefly-forest')art=`<rect x="-20" y="-54" width="40" height="58" rx="12" fill="#cde6df"/><rect x="-17" y="-61" width="34" height="10" rx="3" fill="${c}"/><path d="M-9-59Q0-76 9-59" fill="none"/><g fill="#ffde72"><circle cx="-8" cy="-35" r="4"/><circle cx="9" cy="-27" r="4"/><circle cx="-5" cy="-15" r="4"/></g>`;
 else if(kind==='gift-floating-market')art=`<path d="M-30-17H29L20 2H-16Z" fill="${c}"/><path d="M0-17V-63L25-22H0Z" fill="#ffefd0"/><path d="M-24-15V-28H-5V-15" fill="#b58866"/><circle cx="-19" cy="-29" r="5" fill="#ec9d6b"/><circle cx="-10" cy="-30" r="5" fill="#e6b850"/>`;
 else if(kind==='gift-cloud-bridge')art=`<path d="M-33 4V-9Q0-49 33-9V4H16V-8Q0-22-16-8V4Z" fill="${c}"/><path d="M-31-13Q0-57 31-13M-23-23V-35M0-33V-47M23-23V-35" fill="none" stroke="#f3e1b7" stroke-width="4"/>`;
 else if(kind==='gift-wind-station')art=`<path d="M-29-7V-39H-7V-22H20V-7Z" fill="${c}"/><path d="M17-19V-40H9V-19Z" fill="#a9c6d6"/><rect x="-25" y="-36" width="14" height="13" rx="2" fill="#f7edcb"/><path d="M20-12L30-5H20Z" fill="#ffd472"/><circle cx="-15" cy="-4" r="9" fill="#655769"/><circle cx="12" cy="-4" r="7" fill="#655769"/>`;
 else if(kind==='gift-star-observatory')art=`<path d="M0-29V-10L-16 6M0-10L16 6M0-10V7" fill="none" stroke-width="4"/><path d="M-22-22L-28-33L18-61L26-47Z" fill="${c}"/><ellipse cx="22" cy="-54" rx="6" ry="10" transform="rotate(-30 22 -54)" fill="#a8d9e9"/><circle cy="-29" r="5" fill="#eccc79"/>`;
 else if(Object.hasOwn(harborMiniatures,kind))art=`<path d="M-35-7L0-19L35-7L0 7Z" fill="${c}"/><path d="M-35-7V1L0 15L35 1V-7L0 7Z" fill="#e9ba78"/>${harborMiniatures[kind]}`;
 else if(kind==='tree')art=`<path d="M-4 5V-36H4V5" fill="#bd8c60"/><path d="M-27-26L0-68L27-26Z" fill="${c}"/><path d="M-21-41L0-74L21-41Z" fill="${c}"/>`;
 else if(kind==='flower')art=`<path d="M0 2V-29M0-9Q-20-27-15-5Z" fill="#a6c67b"/><circle cy="-35" r="17" fill="${c}"/><circle cy="-35" r="6" fill="#ffd66d"/>`;
 else if(kind==='flag')art=`<path d="M-10 3V-61" stroke-width="4"/><path d="M-8-60H25L14-45L25-31H-8Z" fill="${c}"/>`;
 else if(kind==='door'||kind==='window')art=`<rect x="-21" y="${kind==='door'?-55:-43}" width="42" height="${kind==='door'?60:42}" rx="${kind==='door'?17:5}" fill="${c}"/><path d="M-12-34H12M0-43V-25" stroke="#fff7dd" stroke-width="4"/><circle cx="12" cy="-9" r="3" fill="#f5cd67"/>`;
 else if(kind==='fence')art=`<path d="M-27-25H27M-27-10H27" stroke="${c}" stroke-width="8"/><path d="M-22 6V-38M0 6V-38M22 6V-38" stroke="${c}" stroke-width="9"/>`;
 else if(kind==='table'||kind==='chair')art=`<path d="M-18 7V-14M18 7V-14" stroke-width="5"/><path d="M-25-17L0-29L25-17L0-5Z" fill="${c}"/>${kind==='chair'?`<path d="M-21-20V-48L0-58V-30Z" fill="${c}"/>`:''}`;
 else if(kind==='lamp')art=`<path d="M0 5V-45" stroke-width="5"/><circle cy="-48" r="15" fill="#ffe88e"/><path d="M-11 5H11" stroke-width="5"/>`;
 else if(kind==='gift')art=`<rect x="-22" y="-35" width="44" height="36" rx="3" fill="${c}"/><path d="M-25-30H25M0-35V2" stroke="#fff7de" stroke-width="6"/><path d="M0-36Q-30-67-16-65Q1-66 0-36Q1-66 16-65Q30-67 0-36Z" fill="#fff7de"/>`;
 else if(kind==='cloud')art=`<path d="M-28-8Q-41-30-22-34Q-19-57 0-43Q17-59 24-33Q44-25 28-8Z" fill="${c}"/>`;
 else art=`<path d="M0 5V-43" stroke-width="5"/><rect x="-26" y="-52" width="52" height="32" rx="5" fill="${c}"/><text y="-29" text-anchor="middle" font-size="23" stroke="none">★</text>`;
 return `<g stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="${rotation%2?'scale(-1 1)':''}">${art}<path d="M-5 12L0 17L5 12" fill="${c}" transform="rotate(${rotation*90} 0 12)"/></g>`;
}
export const sceneStyles=`
.toy-active.balloon{animation:float-up .9s ease-in-out both}.toy-active.mushroom{animation:bop .9s ease-in-out both}.toy-active.spring{animation:hop .9s ease-in-out both}.toy-active.portal{animation:portal-glow .9s ease-in-out both}.toy-active.robot{animation:bop .9s ease-in-out both}.toy-active.rainbow{animation:wobble .9s ease-in-out both}
@keyframes float-up{50%{transform:translateY(calc(-18px * var(--power,1)))}}@keyframes bop{30%,70%{transform:translateY(-12px) scale(1.08,.93)}}@keyframes hop{50%{transform:translate(20px,calc(-22px * var(--power,1)))}}@keyframes portal-glow{45%{opacity:.25;transform:scale(.8)}75%{opacity:1;transform:scale(1.12)}}@keyframes wobble{40%{transform:rotate(-9deg)}70%{transform:rotate(6deg)}}
@media(prefers-reduced-motion:reduce){.toy-active{animation:none!important}}
`;
export function ghostSVG(ghost,rotation){let body="";
 if(ghost){const p=project(ghost.x,ghost.y,ghost.z,rotation);body+='<g data-ghost="" pointer-events="none">';body+=poly(top(p.x,p.y),ghost.invalid?'#ef555588':'#fff4bd77',`data-preview="${ghost.x},${ghost.y},${ghost.z}" data-valid="${!ghost.invalid}" stroke="${ghost.invalid?'#a22222':'#3b6452'}" stroke-width="3" pointer-events="none"`);if(ghost.kind)body+=`<g transform="translate(${p.x} ${p.y+12})" opacity=".45" pointer-events="none">${objectArt(ghost.kind,ghost.color||0)}</g>`;else body+=poly([[p.x-24,p.y],[p.x,p.y+12],[p.x+24,p.y],[p.x+24,p.y+24],[p.x,p.y+36],[p.x-24,p.y+24]],'#ffffff44','stroke="#496347" stroke-dasharray="4 3" pointer-events="none"');body+='</g>'}
 return body;
}
export function sceneSVG(world,{mesh=false,effect=null,layer=0,hitLayer=layer,showAll=false,selection=null,ghost=null,pendingPortal=null,active=null,running=false,reduced=false,exporting=false}={}){
 const camera=world.camera,rotation=camera.rotation,items=[],faces=[];
 const directGround=!running&&!exporting&&hitLayer===0;
 const falls=new Map((effect?.falls||[]).map(f=>[f.key,f.distance]));
 for(let x=0;x<SIZE;x++)for(let y=0;y<SIZE;y++){
  const height=groundLevel(x,y),p=project(x,y,height,rotation),surface=p.y+24;
  const [rx,ry]=rotateCell(x,y,rotation);
  const fill=height?'#a4ac99':x>=21||y>=21?'#e5cf91':(x+y)%2?'#c3dc9e':'#b9d48e';
  const drop=24*(height+1);
  const sides=poly([[p.x-24,surface],[p.x,surface+12],[p.x,surface+12+drop],[p.x-24,surface+drop]],'#a39270')+
    poly([[p.x,surface+12],[p.x+24,surface],[p.x+24,surface+drop],[p.x,surface+12+drop]],'#897853');
  if(mesh){
   if(directGround)items.push({depth:rx+ry-.1,html:poly(top(p.x,surface),'transparent',`data-cell="${x},${y}"`)});
   continue;
  }
  const target=directGround?`data-cell="${x},${y}" style="cursor:crosshair"`:'';
  items.push({depth:rx+ry-.1,html:(height||rx===SIZE-1||ry===SIZE-1?sides:'')+poly(top(p.x,surface),fill,`stroke="#a9b287" stroke-width=".7" ${target}`)});
 }
 let body=`<defs><linearGradient id="scene-sky" x2="0" y2="1"><stop stop-color="#e5f1f3"/><stop offset="1" stop-color="#fff1d4"/></linearGradient><marker id="link-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#7960a3"/></marker></defs><style>${sceneStyles}</style><g ${mesh?'display="none"':''}><rect x="-120" y="-95" width="1200" height="865" fill="url(#scene-sky)"/><circle cx="840" cy="80" r="28" fill="#ffdc79" stroke="#efd19a" stroke-width="2"/><g fill="#fffdf4" opacity=".9"><ellipse cx="155" cy="100" rx="75" ry="15"/><ellipse cx="120" cy="88" rx="28" ry="22"/><ellipse cx="165" cy="81" rx="40" ry="29"/><ellipse cx="745" cy="220" rx="55" ry="12"/><ellipse cx="730" cy="207" rx="26" ry="21"/></g></g><g data-camera-world="" transform="${svgTransform(camera)}"><ellipse ${mesh?'display="none"':''} cx="480" cy="480" rx="335" ry="91" fill="#7a9c9f" opacity=".12"/>`;
 for(const [key,b] of Object.entries(world.voxels)){const [x,y,z]=key.split(',').map(Number),p=project(x,y,z,rotation),[rx,ry]=rotateCell(x,y,rotation),color=b.color===0&&!b.painted?(naturalColors.get(b.material)||COLORS[0]):COLORS[b.color];const muted=!showAll&&!running&&!exporting&&z>layer;
 const dirs=[[[0,1],[1,0]],[[-1,0],[0,1]],[[0,-1],[-1,0]],[[1,0],[0,-1]]][rotation];
 const blocked=(dx,dy,dz)=>Boolean(world.voxels[[x+dx,y+dy,z+dz]]);
 const [left,right]=dirs.map(([dx,dy])=>blocked(dx,dy,0)),above=blocked(0,0,1);
 if((showAll||running||exporting)&&left&&right&&above)continue;
 if(!running&&!exporting)faces.push({x,y,z,depth:rx+ry+z*.04});
 if(mesh)continue;
 const hidden=showAll||running||exporting;
 const fall=falls.get(key),detail=materialDetail(b.material);
 items.push({depth:rx+ry+z*.04,html:`<g pointer-events="none" ${muted?'opacity=".24"':''}>${fall&&!reduced?`<animateTransform attributeName="transform" type="translate" from="0 ${-24*fall}" to="0 0" dur=".28s"/>`: ''}${left&&hidden?'':poly([[p.x-24,p.y],[p.x,p.y+12],[p.x,p.y+36],[p.x-24,p.y+24]],darken(color,-24),'stroke="#554c3933"')}${right&&hidden?'':poly([[p.x,p.y+12],[p.x+24,p.y],[p.x+24,p.y+24],[p.x,p.y+36]],darken(color,-42),'stroke="#554c3933"')}${above&&hidden?'':poly(top(p.x,p.y),color,'stroke="#554c3955"')}${above&&hidden?'':detail?`<g transform="translate(${p.x} ${p.y})">${detail}</g>`:b.material==='tnt'?`<text x="${p.x-11}" y="${p.y+17}" fill="#fff" font-size="10" font-weight="bold">TNT</text>`:b.material==='lava'||b.material==='glowstone'?`<path d="M${p.x-14} ${p.y}l8 -3 6 4 10 -5" fill="none" stroke="#ffe78d" stroke-width="3">${b.material==='lava'&&!reduced&&!exporting?'<animate attributeName="opacity" values=".5;1;.5" dur="2.5s" repeatCount="indefinite"/>':''}</path>`:b.material==='brick'?`<path d="M${p.x-18} ${p.y+10}l12 6m6 8l12-6" stroke="#6a4d4155"/>`:b.material==='water'?`<path d="M${p.x-11} ${p.y}q6-4 12 0t12 0" fill="none" stroke="white" opacity=".7"/>`:b.material==='wood'?`<path d="M${p.x-14} ${p.y}l14-7m-5 12l15-8" stroke="#66503144"/>`:b.material==='grass'?`<path d="M${p.x-7} ${p.y}l4 3l2-7m5 3l3 3l2-5" fill="none" stroke="#4d6c3755"/>`:b.material==='soil'?`<g fill="#704e3b55"><circle cx="${p.x-8}" cy="${p.y}" r="1.6"/><circle cx="${p.x+6}" cy="${p.y+3}" r="1.4"/></g>`:`<path d="M${p.x-8} ${p.y-5}l7 4l-3 5m3-5l9-2" fill="none" stroke="#566a7544"/>`}</g>`});
 }
 for(const o of world.objects){if(mesh&&selection?.id!==o.id)continue;const p=project(o.x,o.y,o.z,rotation),[rx,ry]=rotateCell(o.x,o.y,rotation),on=active&&(active.id===o.id||active.partnerId===o.id);items.push({depth:rx+ry+.01+o.z*.04,html:`<g data-object="${o.id}" transform="translate(${p.x} ${p.y+12})" ${!showAll&&!running&&!exporting&&o.z>layer?'opacity=".3"':''}><ellipse cy="4" rx="24" ry="10" fill="#43402a" opacity=".13"/>${selection?.id===o.id?'<ellipse cy="4" rx="31" ry="15" fill="none" stroke="#9c6acc" stroke-width="3"/>':''}<g class="${on&&!reduced?'toy-active ':''}${o.kind}" style="--power:${o.setting+1}">${objectArt(o.kind,o.color,o.setting,(o.rotation+rotation)%4)}</g>${on?'<text x="0" y="-83" font-size="22" text-anchor="middle">🐰</text>':''}</g>`})}
 body+=items.sort((a,b)=>a.depth-b.depth).map(i=>i.html).join('');
 // A selected horizontal slice is the editing surface. Objects above it fade out.
 if(!running&&!exporting){if(!directGround)for(let x=0;x<SIZE;x++)for(let y=0;y<SIZE;y++){const p=project(x,y,Math.max(hitLayer,groundLevel(x,y)),rotation);body+=poly(top(p.x,p.y+(hitLayer?0:24)),hitLayer?'#fff8df14':'transparent',`data-cell="${x},${y}" stroke="${hitLayer?'#887c5a55':'transparent'}" stroke-width=".8" style="cursor:crosshair"`)}
  // Visible block faces are hit-tested in painter order above the ground slice.
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {x,y,z} of faces){const p=project(x,y,z,rotation),attr=`data-block="${x},${y},${z}"`;body+=poly([[p.x-24,p.y],[p.x,p.y+12],[p.x,p.y+36],[p.x-24,p.y+24]],'transparent',`${attr} data-face="left"`)+poly([[p.x,p.y+12],[p.x+24,p.y],[p.x+24,p.y+24],[p.x,p.y+36]],'transparent',`${attr} data-face="right"`)+poly(top(p.x,p.y),'transparent',`${attr} data-face="top"`)}
  // Object hit areas are explicit and stay reachable above the slice.
  for(const o of world.objects.filter(o=>showAll||o.z===layer)){const p=project(o.x,o.y,o.z,rotation);body+=`<rect data-object="${o.id}" x="${p.x-24}" y="${p.y-52}" width="48" height="72" rx="10" fill="transparent" style="cursor:pointer"/>`}
 }
 for(const [from,to] of Object.entries(world.links)){const a=world.objects.find(o=>o.id===from),b=world.objects.find(o=>o.id===to);if(!a||!b)continue;const p=project(a.x,a.y,a.z,rotation),q=project(b.x,b.y,b.z,rotation);body+=`<path d="M${p.x} ${p.y-28} Q${(p.x+q.x)/2} ${Math.min(p.y,q.y)-90} ${q.x} ${q.y-28}" fill="none" stroke="#7960a3" stroke-width="2.5" stroke-dasharray="5 6" marker-end="url(#link-arrow)" pointer-events="none" opacity=".85"/>`}
 if(!running&&!exporting)body+=ghostSVG(ghost,rotation);
 if(pendingPortal&&!running&&!exporting){const p=project(pendingPortal.x,pendingPortal.y,pendingPortal.z,rotation);body+=`<g pointer-events="none" opacity=".6" transform="translate(${p.x} ${p.y+12})">${objectArt('portal',4)}<text y="-83" font-size="13" fill="#695086" text-anchor="middle">Cửa đầu tiên</text></g>`}
 if(effect?.spark&&!reduced){
  const {x,y,z}=effect.spark,p=project(x,y,z,rotation);
  body+=`<g data-spark="" pointer-events="none" transform="translate(${p.x} ${p.y})">${Array.from({length:8},(_,i)=>{
    const angle=Math.PI*2*i/8,dx=Math.round(Math.cos(angle)*33),dy=Math.round(Math.sin(angle)*19)-22;
    return `<path fill="${['#fff16d','#fcfaf1','#ffaf4f'][i%3]}" d="M0-5 2-1 5 0 2 1 0 5 -2 1 -5 0 -2-1Z"><animateTransform attributeName="transform" type="translate" from="0 8" to="${dx} ${dy}" dur=".46s" fill="freeze"/><animate attributeName="opacity" values="1;1;0" dur=".46s" fill="freeze"/></path>`;
  }).join('')}</g>`;
 }
 if(!reduced)for(const {key} of effect?.falls||[]){
  const [x,y,z]=key.split(',').map(Number),p=project(x,y,z,rotation);
  body+=`<g pointer-events="none" fill="#c3a377" opacity="0"><animate attributeName="opacity" values="0;.8;0" begin=".22s" dur=".28s" fill="freeze"/><rect x="${p.x-16}" y="${p.y+22}" width="4" height="3"/><rect x="${p.x+11}" y="${p.y+23}" width="3" height="3"/></g>`;
 }
 if(effect?.blast&&!reduced){
  const {x,y,z}=effect.blast,p=project(x,y,z,rotation);
  body+=`<g pointer-events="none" fill="#ffd769">${[-1,0,1].map(dx=>`<rect x="${p.x}" y="${p.y}" width="5" height="5"><animateTransform attributeName="transform" type="translate" to="${dx*28} -22" dur=".28s"/><animate attributeName="opacity" from="1" to="0" dur=".28s" fill="freeze"/></rect>`).join('')}</g>`;
 }
 // Mesh objects are drawn by WebGL. Mark each active endpoint in the projected
 // overlay without duplicating its artwork, changing selection or catching taps.
 if(mesh && active && !exporting){
  for(const object of world.objects){
   if(object.id!==active.id && object.id!==active.partnerId)continue;
   const p=project(object.x,object.y,object.z,rotation);
   body+=`<g data-active-toy="${escapeXML(object.id)}" pointer-events="none" transform="translate(${p.x} ${p.y+16})" fill="none">
    <ellipse rx="27" ry="12" stroke="#18534b" stroke-width="6"/>
    <ellipse rx="27" ry="12" stroke="#ffe566" stroke-width="3"/>
    <path d="M-7 -80 0 -72 7 -80Z" fill="#ffe566" stroke="#18534b" stroke-width="2"/>
   </g>`;
  }
 }
 if(active){const a=world.objects.find(o=>o.id===active.id),b=world.objects.find(o=>o.id===(active.partnerId||active.targetId));if(a){const p=project(a.x,a.y,a.z,rotation),q=b?project(b.x,b.y,b.z,rotation):{x:p.x+65,y:p.y-40};body+=`<g pointer-events="none"><text font-size="23" text-anchor="middle" x="${reduced?q.x:0}" y="${reduced?q.y-38:0}">${a.kind==='robot'?['⭐','💗','😊'][a.setting]:a.kind==='mushroom'?'♫':a.kind==='rainbow'?'🌈':a.kind==='portal'?['✦','◌','✿'][a.setting]:'🐰'}${reduced?'':`<animateMotion dur=".85s" fill="freeze" path="M${p.x} ${p.y-46} Q${(p.x+q.x)/2} ${Math.min(p.y,q.y)-110} ${q.x} ${q.y-35}"/>`}</text></g>`}}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -95 1200 865" preserveAspectRatio="xMidYMid meet" aria-label="${escapeXML(world.name)} : ${Object.keys(world.voxels).length} khối, ${world.objects.length} đồ vật" role="img">${body}</g>${exporting?`<text x="35" y="584" font-family="sans-serif" font-weight="bold" font-size="22" fill="#39362e">${escapeXML(world.name)} · Vườn Toán của bé</text>`:''}</svg>`;
}
