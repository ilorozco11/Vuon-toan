export const escapeText = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const button=(id,label,style='',attributes='')=>'<button type="button" data-gem="'+id+'" class="'+style+'" '+attributes+'>'+label+'</button>';
export const choice=(id,label,on)=>button(id,label,'','aria-pressed="'+on+'"');
export const heading=(title,story='')=>'<h2 tabindex="-1">'+title+'</h2>'+(story?'<p>'+story+'</p>':'');
export const options=(entries,key)=>Object.entries(entries).map(([value,text])=>'<option value="'+value+'" '+(key==value?'selected':'')+'>'+text+'</option>').join('');
export const labelSelect=(id,label,entries,key)=>'<label>'+label+' <select data-select="'+id+'">'+options(entries,key)+'</select></label>';

function clock({h,minute}){
 const positions=Array.from({length:12},(_,i)=>{
  const angle=i*Math.PI/6;
  return '<text x="'+(50+38*Math.sin(angle))+'" y="'+(54-38*Math.cos(angle))+'">'+(i||12)+'</text>';
 });
 return '<svg class="gem-clock" viewBox="0 0 100 100" role="img" aria-label="Kim giờ qua số '+h+', kim phút chỉ số '+(minute/5||12)+'"><circle cx="50" cy="50" r="48" fill="#fff9da" stroke="#32635a" stroke-width="3"/><g font-size="11" fill="#234041" text-anchor="middle">'+positions.join('')+'</g><g stroke-linecap="round"><path d="M50 50V28" transform="rotate('+(h*30+minute/2)+' 50 50)" stroke="#244d52" stroke-width="5"/><path d="M50 50V17" transform="rotate('+minute*6+' 50 50)" stroke="#ca5135" stroke-width="3"/></g></svg>';
}
export function visual(v){
 if(!v)return '';
 if(v.type==='clock')return clock(v);
 if(v.type==='ruler')return '<div class="gem-ruler"><b style="width:'+v.n*10+'%"></b>'+Array.from({length:11},(_,i)=>'<span>'+i+'</span>').join('')+'</div>';
 if(v.type==='chart')return v.counts.map((n,i)=>'<div class="gem-chart">'+['A','B','C'][i]+' · '+'●'.repeat(n)+'</div>').join('');
 if(v.type==='tally')return '<span class="gem-tally">'+'<s>||||</s> '.repeat(Math.floor(v.n/5))+'|'.repeat(v.n%5)+'</span>';
 if(v.type==='clues')return '<div class="gem-clues">'+v.rows.map(line=>'<span>'+line+'</span>').join('')+'</div>';
 return '';
}
export function work(m,p,run){
 const summary=row=>row.map(i=>p.values[i]).join(p.mode==='program'?' × ':' · ');
 const hint=run.hint===2?'Thử cách này · '+p.solution.map(summary).join(' / '):run.hint?p.hint:'';
 const teacher=run.family&&['companion-01-03','companion-01-04'].includes(m.id);
 const wrong=p.mode==='sequence'?[...p.values].sort((a,b)=>b-a).join(' → '):p.values.find((v,i)=>i!==p.solution[0][0]);
 const instruction=teacher?'Thỏ chọn '+wrong+'. Bé sửa giúp Thỏ nhé!':run.family?'Đến lượt bé · Cùng làm với gia đình':m.place;
 const header='<div class="gem-instruction"><div><small>'+instruction+'</small><h2>'+m.title+'</h2><strong>'+p.prompt+'</strong></div>'+visual(p.visual)+'</div>';
 const bins=p.bins.map((name,i)=>{
  const value=summary(run.draft[i]);
  const text=name+(value?' · '+value:'');
  return p.bins.length===1?'<span>'+text+'</span>':choice('bin-'+i,text,i===run.bin);
 }).join('');
 const foot=(hint?'<p role="status">'+hint+'</p>':'')+'<div class="gem-row">'+bins+'</div><div class="gem-row">'+button('hint','Gợi ý')+button('clear','Xếp lại')+button('submit','Kiểm tra','gold')+'</div>';
 return {header,foot};
}
