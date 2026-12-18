// Excursions are deliberately ephemeral. Only accepting a real job invokes
// the journal; looking around never displaces a suspended run or grants XP.
import {registry} from './registry.js';
import {levels, missions, routeKey} from './fields.js';
import {runAt} from './voyage-store.js';
import {townSnapshot} from './learning-town.js';

const landmarks = {
  home: ['Nhà','Vườn hạt','house','flower','Trồng hoa',1.48],
  'turtle-bay': ['Vịnh','Bến tàu','turtle','boat','Thả thuyền',2.52],
  'firefly-forest': ['Đóm','Đài Sao','jar','lamp','Thắp đèn',2.48],
  'floating-market': ['Chợ','Chợ đêm','market','crate','Xếp hàng',1.62],
  'cloud-bridge': ['Cầu','Xưởng gió','bridge','flag','Cắm cờ',1.98],
  'wind-station': ['Ga','Xưởng gió','train','crate','Gom thùng',2.56],
  'star-observatory': ['Sao','Đài Sao','telescope','star','Gọi sao',2.15],
  'tide-isle': ['Triều','Đài giờ','clock','boat','Đón tàu',1.21],
  'light-song-cave': ['Nhạc','Hang nhạc','crystal','crystal','Ghép nhịp',2.06],
  'curious-grove': ['Cây','Vườn hạt','tree','carrot','Gieo hạt',1.49],
  'wind-kingdom': ['Gió','Cổng sao','windmill','balloon','Thả bóng',1.21],
};
export const destinations = new Map(registry.places.map(p=>['atlas:'+p.placeId,p]));
const localJobs = new Map(registry.places.map(({placeId})=>[placeId,missions.filter(d=>
  d.placeId===placeId && !d.table && !d.trip)]));
const guide = d=>routeKey(d,levels[0]);

export function atlasView(place,state,step=0,lesson=0,town=townSnapshot(state)) {
  const {placeId,name,exits}=destinations.get(place);
  const [,section,model,prop,verb,scale]=landmarks[placeId];
  const district=town[placeId];
  const jobs=localJobs.get(placeId);
  const unfinished=jobs.filter(d=>runAt(state,guide(d))?.status!=='complete');
  const saved=unfinished.find(d=>runAt(state,guide(d)));
  const job=saved ?? unfinished.find(d=>d.lesson===lesson) ?? unfinished[0] ?? jobs[0];
  const focus=unfinished.length ? (saved?'Làm tiếp':'Thử có mẫu') : 'Xem lại';
  const text=verb+': '+step+'/3. '+job.lessonRef+' · '+job.label+'.';
  const moves=exits.map(({placeId:id})=>{
    const next=destinations.get('atlas:'+id);
    return {id:'atlas:'+id,title:'Tới '+next.name,label:landmarks[id][0]};
  });
  function draw({slab,model:put,line,target}) {
    // Raised centre island and three sockets. Symbols and words, not colour,
    // carry the route names and the actions. The toy has no time limit.
    const meadow=section==='Vườn hạt';
    slab(0,-1.08,11.44,4.4,meadow?'#b8de89':'#92d7e0',-.05);
    for(let i=0;i<7;i++) slab(i*.53-3.98,-.42,.41,.22,'#fff7d8',.02);
    slab(-2.59,-1.08,4.96,3.4,'#9b623a',.04);
    slab(-2.59,-1.19,4.96,3.27,'#fff2cd',.14);
    put(model,-2.59,.02,scale,.16);
    // Ready → worksite → open plaza. This geometry reflects the saved
    // lesson only; the three free trial sockets below never change it.
    const colour='#705c48';
    slab(-2.58,-2.18,3.85,.59,colour,.27,.1);
    slab(-2.58,-2.18,3.73,.48,'#f9e7b3',.31,.09);
    if (district.phase==='ready') {
      put('crate',-4.12,-2.12,.43,.33);
    } else if (district.phase==='scaffold') {
      for (const x of [-4.02,-1.14]) {
        slab(x,-2.17,.12,.14,colour,.83,.53);
        put('crate',x,-2.08,.49,.33);
      }
      slab(-2.58,-2.17,2.91,.12,'#b18155',.76,.13);
      slab(-2.58,-2.17,2.91,.12,'#b18155',.52,.11);
    } else {
      for (const x of [-3.93,-1.22]) put('lamp',x,-2.17,.64,.33);
      put('flag',-2.58,-2.17,.61,.33);
    }
    const label=step===3?'Làm lại':verb;
    // A tap on the large model is equivalent to the explicit action below.
    if (model==='crystal') for (let i=0;i<3;i++) line(.8,-2.2+i*.3,5,-2.2+i*.3,'#18527a');
    for (let i=0;i<3;i++) {
      const x=1.28+i*1.6;
      slab(x,-.19,1.33,.87,'#265c67',.02);
      slab(x,-.25,1.17,.68,'#fff6c8',.1);
      if(i<step) put(prop,x,-.14,prop==='crystal'?1+i*.33:1,.16);
    }
    put('bunny',3.08,-1.89,.8,.08);
    target('try',label,-2.59,-1,4.96,3.31);
  }
  return {
    d:{section,boardId:'atlas'},prompt:name,text,town:district,scene:{moves,text,draw},
    actions:[...moves.map(m=>({type:'move',targetId:m.id})),{type:'move',targetId:'try'}],
    launch:guide(job),
    dock:[
      {id:'try',label:step===3?'Làm lại':verb},
      {id:'begin',label:focus,title:focus+': '+job.label,primary:true},
      {id:'places',label:'10 vùng'},
    ],
  };
}
