import {companion,city} from './home.js';
import {routes,jobSets} from './routes.js';

export const REGIONS=[
 ['companion','Rồng Lá','Sự Sống','dragon','Mở trứng dưới cây'],
 ['city','Thành phố Hải Âu','Sáng Tạo','house','Giúp Rồng nở'],
 ['detective','Học viện Thám tử','Trí Tuệ','magnifier','Giúp Rồng nở'],
 ['dino','Thung lũng Khủng long','Thời Gian','dino','Hoàn thành 10 việc'],
 ['ocean','Vương quốc Đại Dương','Đại Dương','submarine','Hoàn thành Bến tàu ở thành phố'],
 ['space','Vũ trụ Kỳ Diệu','Bầu Trời','rocket','Khám phá đảo mây cùng Rồng'],
 ['park','Công viên Phát minh','Phát Minh','fair','Hoàn thành Nông trại'],
].map(([id,title,gem,asset,gate])=>({id,title,gem,asset,gate}));
const pad=n=>String(n).padStart(2,'0');
const skills={
 add:'add20',bigadd:'add1000',take:'number',ten:'pairs10',share:'div2',bundle5:'mult5',bundle2:'mult2',
 subtract:'sub20',order:'order1000',sort:'tally',split:'lengthcalc',ruler:'draw',length:'lengthcalc',
 find:'line',line:'line',neighbor:'next1000',place:'place1000',shorter:'lengthcalc',path:'lengthcalc',
 kg:'kg',litre:'litre',clock:'clockquarter',date:'calendarfull',shape:'flatshapes',solid:'solids',
 hundred:'pairs100',light:'tally',chart:'pictograph',tally:'tally',cost:'money',change:'money',pay:'money',
 round:'round1000',missing:'pairs10',basket:'div5',harvest:'mult5',shipment:'div2',inventory:'sub20',
 evidence:'draw',witness:'clockquarter',deduce:'lengthcalc',solve:'realpractice',program:'multmeaning',extra:'patterns'
};
function make(region,chapter,step,scene,place,kind='story'){
 const skill=skills[scene.interaction];
 if(!skill)throw Error('Missing skill: '+scene.interaction);
 return {...scene,region,chapter,step,place,kind,skill,version:1,
   id:region+'-'+(kind==='story'?pad(chapter):kind)+'-'+pad(step)};
}
export const MISSIONS=REGIONS.flatMap(({id})=>{
 const original={companion,city}[id];
 if(original)return original.flatMap((c,i)=>c.scenes.map((s,j)=>make(id,i+1,j+1,{...s,outcome:j===c.scenes.length-1?c.outcome:''},c.title)));
 return routes[id].flatMap((c,i)=>c.names.map((title,j)=>make(id,i+1,j+1,{
   title,story:c.place,interaction:c.modes[j],asset:c.asset,noun:c.noun,
   outcome:j===c.names.length-1?(c.outcome||c.place+' đã sẵn sàng đón khách!'):''
 },c.place)));
});
export const JOBS=REGIONS.flatMap(({id,title})=>jobSets[id].map((spec,j)=>{
 const [name,interaction,asset]=spec.split('/');
 return make(id,1,j+1,{title:name,interaction,asset,story:title},title,'job');
}));
export const EXTRAS=REGIONS.map(({id,title,asset})=>make(id,1,1,{title:'Mật mã nâng cao',interaction:'extra',asset,story:title},title,'extra'));
const index=new Map([...MISSIONS,...JOBS,...EXTRAS].map(m=>[m.id,m]));
export const missionById=id=>index.get(id);
