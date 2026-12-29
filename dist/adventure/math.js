import {missionById,REGIONS} from './catalog.js';

const sum = xs=>xs.reduce((a,b)=>a+b,0);
const indices = n=>Array.from({length:n},(_,i)=>i);
const rotate = (xs,n)=>xs.slice(n%xs.length).concat(xs.slice(0,n%xs.length));
const clockText = (h,m)=>h+' giờ'+(m?' '+m+' phút':'');
const shortDate = d=>d.getUTCDate()+'/'+(d.getUTCMonth()+1);
export function problemFor(id,seed=0){
 const m=missionById(id),kind=m.interaction;
 const k=seed+3*m.chapter+m.step+REGIONS.findIndex(r=>r.id===m.region)*7;
 const a=2+k%5,b=1+(Math.floor(k/3)+seed)%6;
 const common={kind,bins:['Đã chọn'],mode:'pick'};
 function pick(prompt,answer,others,hint,visual=null){
  const values=rotate([answer,...others],k);
  return {...common,prompt,values,solution:[[values.indexOf(answer)]],hint,visual};
 }
 function number(prompt,answer,hint,unit='',visual=null){
  const label=x=>String(x)+unit;
  return pick(prompt,label(answer),[answer-1,answer+1,answer+2].map(label),hint,visual);
 }
 function join(prompt,target,unit,values,solution){
  return {...common,mode:'sum',prompt,weights:values,target,values:values.map(v=>v+unit),
   hint:'Cộng các mảnh đã chọn. Đích là '+target+unit+'.',solution:[solution]};
 }
 function task(){
 switch(kind){
  case 'take':return {...common,mode:'count',prompt:'Chạm chọn đúng '+a+' '+(m.noun||'vật')+'.',
    values:indices(8).map(i=>i+1),target:a,solution:[indices(a)],hint:'Đếm mỗi vật sáng lên một lần.'};
  case 'order':{
   const n=100*a+b;
   const values=rotate([n+10,n-1,n+1,n],k);
   return {...common,mode:'sequence',prompt:'Chạm lần lượt từ số bé đến số lớn.',values,
    solution:[indices(4).sort((i,j)=>values[i]-values[j])],hint:'So hàng trăm trước, rồi đến chục và đơn vị.'};
  }
  case 'sort':case 'share':case 'split':{
   const split=kind==='split',sort=kind==='sort';
   const n=2+k%3;
   const weights=split?[a,1,a+1,2]:Array(n*2).fill(1);
   const tags=rotate(indices(2*n).map(i=>i%2),k);
   const pair=m.region==='dino'?['bone','rock']:m.asset==='carrot'?['carrot','fruit']:['turtle','bunny'];
   const bins=sort?(pair[0]==='bone'?['Xương','Đá']:pair[0]==='carrot'?['Cà rốt','Quả']:['Rùa','Thỏ']):['Nhóm 1','Nhóm 2'];
   return {...common,bins,weights,tags,assets:sort?tags.map(i=>pair[i]):null,mode:sort?'classify':'balance',
    prompt:sort?'Chọn một ngăn rồi chạm từng vật cùng loại.':split?'Chia hết bốn đoạn thành hai nhóm dài bằng nhau.':'Chia đều '+weights.length+' '+(m.noun||'món')+' vào hai nhóm.',
    values:weights.map((v,i)=>split?v+' m':sort?bins[tags[i]]+' '+(i+1):i+1),
    solution:split?[[0,3],[1,2]]:sort?[0,1].map(t=>indices(n*2).filter(i=>tags[i]===t)):[indices(n),indices(n).map(i=>i+n)],
    hint:sort?'Nhìn hình và tên ngăn. Đổi ngăn trước khi chọn loại tiếp theo.':'Chọn nhóm, rồi chạm từng vật. Hai tổng cần bằng nhau.'};
  }
  case 'ten':case 'missing':case 'hundred':{
   const goal=kind==='hundred'?100:10,n=goal===100?10*a+b:a;
   return number('Đã có '+n+'. Thêm mấy để đủ '+goal+'?',goal-n,'Lấy '+goal+' trừ '+n+'.');
  }
  case 'find':case 'line':return number('Từ mốc '+a+', tiến thêm '+b+' bước, mỗi bước 1 ô. Đến số nào?',a+b,'Đếm khoảng cách, bắt đầu ở ô sau mốc.');
  case 'ruler':case 'evidence':{
   const n=kind==='evidence'?5+m.chapter%5:a;
   return number('Đặt đầu vật ở vạch 0. Vật dài bao nhiêu xăng-ti-mét?',n,'Đếm số khoảng trên thước.',' cm',{type:'ruler',n});
  }
  case 'length':case 'kg':case 'litre':{
   const unit={length:' m',kg:' kg',litre:' l'}[kind],n=a+4;
   return join('Chọn các phần sao cho tổng vừa đủ '+n+unit+'.',n,unit,[a,3,4,a+1,1],[0,2]);
  }
  case 'shorter':return number('Lối suối dài '+(a+b)+' m. Lối rừng dài '+a+' m. Lối rừng ngắn hơn mấy mét?',b,'Lấy độ dài lớn trừ độ dài nhỏ.',' m');
  case 'path':return number('Đường qua ba đoạn '+a+' m, '+b+' m và 3 m. Dài tất cả mấy mét?',a+b+3,'Cộng độ dài cả ba đoạn.',' m');
  case 'subtract':case 'inventory':{
   const total=kind==='inventory'?10:a+b,sold=kind==='inventory'&&!seed?6:b;
   return number('Có '+total+' '+(m.noun||'món')+', chuyển đi '+sold+'. Còn lại bao nhiêu?',total-sold,'Lấy số ban đầu trừ số chuyển đi.');
  }
  case 'bundle2':case 'bundle5':case 'harvest':{
   const n=kind==='bundle2'?2:5,count=kind==='harvest'&&!seed?4:a;
   return number('Có '+count+' nhóm, mỗi nhóm '+n+' '+(m.noun||'món')+'. Tất cả bao nhiêu?',count*n,'Cộng '+n+' lặp lại '+count+' lần.');
  }
  case 'basket':case 'shipment':{
   const size=kind==='basket'?5:2,quantity=seed?size*a:kind==='basket'?20:4;
   return number(kind==='basket'?'Đóng '+quantity+' quả cam, mỗi giỏ 5 quả. Cần mấy giỏ?':'Chia '+quantity+' giỏ cam đều lên hai xe. Mỗi xe mấy giỏ?',quantity/size,'Dùng phép chia '+quantity+' : '+size+'.');
  }
  case 'neighbor':return number('Điền biển còn thiếu giữa '+(100*a+b-1)+' và '+(100*a+b+1)+'.',100*a+b,'Thêm 1 vào số đứng trước.');
  case 'place':return number('Chọn số có '+a+' trăm, '+b+' chục và 2 đơn vị.',100*a+10*b+2,'Viết lần lượt trăm, chục, đơn vị.');
  case 'round':return number('Giảm '+(a*100)+' đồng đi 100 đồng. Giá mới là bao nhiêu?',(a-1)*100,'Bớt một trăm.',' đ');
  case 'bigadd':return number('Phố có '+(a*100+b)+' người và '+(b*10+1)+' người mới. Tổng cộng bao nhiêu?',100*a+11*b+1,'Cộng riêng đơn vị, chục và trăm.');
  case 'cost':return number('Hai món giá '+a*100+' đồng và '+b*100+' đồng. Cần trả bao nhiêu?',(a+b)*100,'Cộng hai giá tiền.',' đ');
  case 'pay':case 'change':{
   const t=500*(2+k%3),values=[500,500,1000,1000,2000];
   return join(kind==='pay'?'Chọn tiền trả đúng '+t+' đồng.':'Khách đưa 5000 đồng, giá '+(5000-t)+' đồng. Chọn tiền thừa.',t,' đ',values,t===1000?[2]:t===1500?[0,2]:[4]);
  }
  case 'clock':case 'witness':{
   const h=kind==='witness'?(m.chapter===2?8:7+m.chapter%5):2+k%9,minute=kind==='witness'?30:[0,15,30][k%3];
   return pick('Đồng hồ chỉ mấy giờ?',clockText(h,minute),[clockText(h+1,minute),clockText(h,(minute+15)%60)],'Kim ngắn chỉ giờ, kim dài chỉ phút.',{type:'clock',h,minute});
  }
  case 'date':{
   const y=2026+Math.floor(k/12)%3,month=1+k%12,end=new Date(Date.UTC(y,month,0));
   const after=i=>shortDate(new Date(+end+i*86400000));
   return pick('Hôm nay là '+shortDate(end)+'/'+y+', ngày cuối tháng. Sau '+b+' ngày là ngày nào?',after(b),[after(b-1),after(b+1)],'Ngày tiếp theo là mùng 1 tháng mới.');
  }
  case 'shape':case 'solid':{
   const solid=kind==='solid',n=k%3;
   const labels=solid?['Khối trụ','Khối cầu','Khối hộp']:['Tam giác','Hình vuông','Hình tròn'];
   const clue=solid?['có hai đáy tròn','lăn mọi hướng như quả bóng','có sáu mặt phẳng']:['có ba cạnh','có bốn góc vuông và bốn cạnh bằng nhau','tròn như mặt đồng hồ'];
   return pick('Chọn hình '+clue[n]+'.',labels[n],labels.filter((_,i)=>i!==n),'Quan sát mặt, cạnh và góc.');
  }
  case 'tally':case 'light':return number('Mỗi vạch ứng với một vật. Có bao nhiêu vật?',a+b,'Một nhóm đủ năm có bốn vạch và một nét ngang.','',{type:'tally',n:a+b});
  case 'chart':{
   const counts=rotate([a,a+b,a-1],k),labels=['A','B','C'];
   return pick('Mỗi chấm là một vật. Hàng nào nhiều nhất?',labels[counts.indexOf(a+b)],labels.filter((_,i)=>counts[i]!==a+b),'Đếm từng hàng rồi so sánh.',{type:'chart',counts});
  }
  case 'program':{
   const target=k%2?10:20;
   return {...common,mode:'program',prompt:'Chọn số bước mỗi lượt, rồi chọn số lần lặp để đi đúng '+target+' ô.',
    values:[1,2,5,10],target,solution:[[1,target===10?2:3]],hint:'Số bước × số lượt = quãng đường.'};
  }
  case 'deduce':case 'solve':{
   const n=5+m.chapter%5,h=m.chapter===2?8:7+m.chapter%5,gap=1+(m.chapter+seed)%4;
   if(kind==='deduce')return number('Đo thêm một vết dài '+(n+gap)+' cm. Dài hơn dấu '+n+' cm bao nhiêu?',gap,'So sánh bằng phép trừ.',' cm');
   const names=rotate(['Sóc','Thỏ','Gấu'],m.chapter-1);
   return pick('Ai khớp cả hai dấu hiệu '+n+' cm và '+h+' giờ 30?',names[0],rotate(names.slice(1),seed),'Gạch bỏ người sai giờ hoặc sai kích thước.',{type:'clues',rows:rotate([names[0]+' · '+n+' cm · '+h+':30',names[1]+' · '+(n+2)+' cm · '+h+':30',names[2]+' · '+n+' cm · '+h+':00'],m.chapter+seed)});
  }
  case 'extra':return number('Tiếp tục dãy '+[a,a+b,a+2*b].join(', ')+', …',a+3*b,'Tìm số thêm vào mỗi lần.');
  case 'add':return number('Có '+a+' '+(m.noun||'món')+', nhận thêm '+b+'. Có tất cả bao nhiêu?',a+b,'Đếm tiếp '+b+' từ '+a+'.');
  default:throw Error('Unknown activity '+kind);
 }
 }
 const p=task();
 return {...p,facts:[p.prompt,p.visual??null,p.weights??null,p.values]};
}
export const beginAnswer=p=>p.bins.map(()=>[]);
export function validAnswer(p,d){
 if(!Array.isArray(d)||d.length!==p.bins.length||!d.every(row=>Array.isArray(row)&&row.length<=p.values.length))return false;
 const all=d.flat();
 return all.every(i=>Number.isInteger(i)&&i>=0&&i<p.values.length)&&new Set(all).size===all.length&&(p.mode!=='pick'||all.length<=1);
}
export function placeItem(p,d,i,bin){
 const next=d.map(row=>row.filter(x=>x!==i));
 if(!d[bin].includes(i)){
  if(p.mode==='pick')next[bin]=[i];else next[bin].push(i);
 }
 return next;
}
export function correctAnswer(p,d){
 if(!validAnswer(p,d))return false;
 const chosen=d[0],total=row=>sum(row.map(i=>p.weights[i]));
 switch(p.mode){
  case 'sum':return total(chosen)===p.target;
  case 'count':return chosen.length===p.target;
  case 'balance':return d.flat().length===p.values.length&&total(chosen)===total(d[1]);
  case 'classify':return d.flat().length===p.values.length&&d.every((row,b)=>row.every(i=>p.tags[i]===b));
  case 'program':return chosen.length===2&&p.values[chosen[0]]*p.values[chosen[1]]===p.target;
  default:return JSON.stringify(d)===JSON.stringify(p.solution);
 }
}
