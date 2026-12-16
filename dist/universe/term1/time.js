// Đài Giờ Sao. The hands and the calendar are drawn from the same civil
// time the child edits. No wall clock, local timezone or rendering state.
const ink = '#194860', gold = '#ffc656', paper = '#fff7db';
const pad = n => String(n).padStart(2,'0');
const digital = (h,m) => pad(h)+':'+pad(m);
const mark = m => m/5 || 12;
const short = h => h%12 || 12;
const choice = (state,id,label,title) => ({
  id,label,title,selected:state.reason===id,next:state.reason===id ? null : {...state,reason:id},
});
const purpose = lesson => lesson===75 ? 'Mở vườn' : lesson===35 ? 'Giao hàng' : lesson===36 ? 'Mở hội' : 'Hẹn tàu';

function drawClock(d,{hour,minute},repair) {
  const x=-2.85, y=-1.14;
  const polar = (turn,r) => [x+r*Math.sin(turn*2*Math.PI),y-r*Math.cos(turn*2*Math.PI)];
  const disc = (r,color,e) => d.poly(Array.from({length:48},(_,i)=>polar(-i/48,r)),color,e);
  d.slab(x,y,4.17,4.09,ink,-.09);
  disc(2,gold,-.04);
  disc(1.89,paper,0);
  for (let i=0;i<60;i++) {
    const major=i%5===0;
    d.line(...polar(i/60,major?1.67:1.78),...polar(i/60,1.85),ink,major ? .065 : .028,.01);
    if (major) d.label(String(mark(i)),...polar(i/60,1.46),'tick');
  }
  // The hour hand moves continuously: 08:15 is 247.5°, not 240°.
  d.line(x,y,...polar((hour%12+minute/60)/12,.85),ink,.17,.035);
  d.line(x,y,...polar(minute/60,1.16),'#b33232',.095,.055);
  disc(.12,gold,.075);
  d.slab(2.25,y,5.3,3.82,ink,-.08);
  d.slab(2.25,y,5.08,3.57,paper,-.015);
  d.slab(2.25,-1.65,4.42,.85,gold,.015);
  d.label('Bảng 24 giờ',2.25,-2.48,'tick');
  d.label(digital(hour,minute),2.25,-1.65,'pin');
  d.label('Kim dài → '+mark(minute),2.25,-.7,'tick');
  d.label(repair?'Sai giờ hay phút?':'Buổi: đổi 12 giờ',2.25,.05,'tick');
}

function clock(level,seed,lesson) {
  const repair=lesson===32;
  const n=seed+(lesson===29||repair?[0,2,9]:[1,5,10])[level];
  const hour=[8,7,9,6][Math.floor(n/6)%4]+[0,0,12,12,0,12][n%6];
  const minute=[15,0,0,30,30,15][n%6], goal=digital(hour,minute);
  const reason=repair ? (n%2?'hour':'minute') : '';
  const initial={
    hour: repair ? hour-Number(reason==='hour') : (hour+11)%24,
    minute: reason==='hour' ? minute : (minute+15)%45, reason:'',
  };
  const old=digital(initial.hour,initial.minute);
  const spoken=short(hour)+' giờ'+(minute===30?' rưỡi':minute?' 15 phút':'')+(hour<12?' sáng':' tối');
  const why=reason==='hour'?'giờ':'phút';
  return {
    fingerprint:'clock-'+hour+'-'+minute+(repair?'-'+reason:''),
    prompt: repair ? 'Sửa '+old+' về '+goal+'. Rùa đọc sai phần giờ hay phút?' :
      purpose(lesson)+' lúc '+(level===2?goal:spoken)+'. Đặt giờ, kim dài và buổi.',
    initial,confirm:repair?'Sửa vé':'Kéo chuông',
    hints:[
      'Kim ngắn chỉ giờ. Kim dài đi một vòng là 60 phút. Một ngày có 24 giờ.',
      'Ví dụ: 5 giờ 30 phút sáng là 05:30. Kim dài chỉ 6, kim ngắn giữa 5 và 6.',
      'Đặt giờ ở '+short(hour)+', chọn →'+mark(minute)+' cho kim dài. '+
        (repair?'So '+old+' với '+goal+': khác phần '+why+'.':'Chọn buổi để bảng hiện '+goal+'.'),
    ],
    describe(s) {
      const {hour:h,minute:m}=s;
      const moves=[0,15,30].map(value=>({
        id:'m'+value,label:'→'+mark(value),title:'Đặt kim dài ở số '+mark(value),
        selected:m===value,next:m===value?null:{...s,minute:value},
      }));
      if (repair) {
        moves.unshift({id:'hSwap',label:'Giờ ↔',title:'Đổi giữa hai nấc giờ',next:{...s,hour:h===hour?h-1:hour}});
        moves.push(choice(s,'hour','Giờ','Rùa đọc sai phần giờ'),choice(s,'minute','Phút','Rùa đọc sai phần phút'));
      } else {
        moves.unshift({id:'hDown',label:'Giờ −',title:'Lùi một giờ',next:{...s,hour:(h+23)%24}},
          {id:'hUp',label:'Giờ +',title:'Tiến một giờ',next:{...s,hour:(h+1)%24}});
        moves.push({id:'period',label:'Buổi',title:'Đổi buổi, cách 12 giờ',next:{...s,hour:(h+12)%24}});
      }
      const feedback=h%12!==hour%12?'Kim ngắn chưa ở đúng giờ hẹn.' :
        h!==hour?'Hai buổi có cùng mặt kim. Xem lại bảng 24 giờ.' :
        m!==minute?'Kim dài đang chỉ '+mark(m)+', tức '+m+' phút. Xem lại vạch phút.' :
        s.reason!==reason?'So hai phần trước và sau dấu hai chấm. Phần nào đã đổi?':'';
      return {
        text:digital(h,m)+'. Kim ngắn '+(m?'qua ':'chỉ ')+short(h)+', kim dài chỉ '+mark(m)+'.'+
          (s.reason?' Con chọn: '+(s.reason==='hour'?'giờ':'phút')+'.':''),
        moves,ready:!feedback,attempted:h!==initial.hour||m!==initial.minute||!!s.reason,feedback,
        success:spoken+' là '+goal+'. Kim dài chỉ '+mark(minute)+', kim ngắn '+
          (minute?'đã nhích qua ':'chỉ ')+short(hour)+'.'+(repair?' Rùa nhầm phần '+why+'.':''),
        draw:d=>drawClock(d,s,repair),
      };
    },
  };
}

// Integer civil days, independent of DST, with Monday at column zero.
const ms=86400000;
const civil=(year,month,date)=>Date.UTC(year,month-1,date)/ms;
const weekday=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'];
function parts(day) {
  const date=new Date(day*ms), year=date.getUTCFullYear(), month=date.getUTCMonth()+1;
  const first=civil(year,month,1), last=civil(year,month+1,0);
  const col=(day+3)%7,offset=(first+3)%7;
  return {year,month,first,last,col,offset,row:Math.floor((day-first+offset)/7),num:date.getUTCDate()};
}
function stamp(day) {
  const {num,month,year}=parts(day);
  return num+'/'+month+'/'+year;
}

function drawCalendar(d,day,oldTicket) {
  const {month,year,first,last,offset,col,num}=parts(day);
  const rows=Math.ceil((offset+last-first+1)/7),step=3.48/rows;
  const x=c=>-.96+c*1.01, y=r=>-2.62+(r+.5)*step;
  d.slab(-4,-1.14,2.96,4.07,ink,-.08);
  d.slab(-4,-1.14,2.78,3.86,paper,-.01);
  d.slab(-4,-.89,2.56,.82,gold,.01);
  d.label('Tháng '+month,-4,-2.55,'tick');
  d.label(String(year),-4,-1.86,'tick');
  d.label(String(num),-4,-.89,'pin');
  d.label(weekday[col],-4,.07,'tick');
  d.slab(1.56,-1.15,7.95,4.13,ink,-.065);
  d.slab(1.56,-2.92,7.86,.54,'#a7e4db',0);
  d.label('H',-2.03,-2.92,'tick');
  for (let i=0;i<7;i++) d.label(i===6?'CN':'T'+(i+2),x(i),-2.92,'tick');
  for (let i=0;i<rows;i++) {
    d.slab(-2.03,y(i),.68,step-.04,'#a7e4db',0);
    d.label(String(i+1),-2.03,y(i),'tick');
  }
  for (let i=first;i<=last;i++) {
    const cell=i-first+offset, cx=x(cell%7), cy=y(Math.floor(cell/7));
    d.slab(cx,cy,.96,step-.04,i===day?gold:paper,.005);
    if (i===oldTicket) {
      d.line(cx-.42,cy-.21,cx-.42,cy+.18,ink,.045,.03);
      d.poly([[cx-.42,cy-.21],[cx-.42,cy],[cx-.22,cy-.11]],'#a33126',.04);
    }
    if (i===day) d.line(cx-.32,cy+step*.39,cx+.32,cy+step*.39,ink,.05,.025);
    d.label(String(i-first+1),cx,cy,i===day?'pin':'tick');
  }
}

function calendar(level,seed,lesson) {
  const repair=lesson===32, relative=!repair&&(lesson===30||level===2);
  const n=seed+level*7, y=2026+4*(Math.floor(n/14)%4);
  // Each pair includes a real adjacent date. Reverse the pair to practise
  // finding yesterday, including 1 March after both kinds of February.
  const [year,month,num]=[[y,4,30],[y,5,31],[y,2,28],[y+2,2,29],[y+2,2,28],[y,12,31],[y,9,14]][n%7];
  const earlier=civil(year,month,num), forward=Math.floor(n/7)%2===0;
  const source=earlier+Number(!forward);
  const target=repair?civil(year,month,10+n%11):earlier+Number(forward);
  const t=parts(target), why=n%2?'row':'column', conflict=why==='row'?'hàng':'cột';
  const start=repair ? target+(why==='row'?-7:t.col===6?-1:1) : source+(forward?-2:2);
  const initial={day:start,reason:''};
  const oldTicket=repair ? start : level===2 ? source : null;
  const prompt=repair?'Sửa dấu ngày '+parts(start).num+' về '+weekday[t.col]+', hàng '+(t.row+1)+'. Sai hàng hay cột?' :
    oldTicket!==null?'Vé cũ '+stamp(source)+'. Dời chuyến sang ngày liền '+(forward?'sau.':'trước.') :
    relative?'Đóng dấu ngày liền '+(forward?'sau ':'trước ')+stamp(source)+'.' :
      purpose(lesson)+' ngày '+stamp(target)+'. Chọn ngày để đóng dấu.';
  return {
    fingerprint:'calendar-'+target+(repair?'-'+why:''),
    prompt,initial,confirm:'Đóng dấu',
    hints:[
      repair?'Dò hàng ngang từ số bên trái. Dò cột dọc từ tên thứ.':'Hết tháng thì lật sang tháng sau. Từ ngày 1, lật ngược để tìm hôm qua.',
      repair?'Ví dụ: ngày 3 và 10 cách nhau 7 ngày, cùng thứ, khác hàng.':
        'Ví dụ: tháng 6 có 30 ngày. Ngày sau 30/6 là 1/7.',
      'Tìm tháng '+t.month+' năm '+t.year+', hàng '+(t.row+1)+', cột '+weekday[t.col]+'. Đặt dấu ở ngày '+t.num+'.'+
        (repair?' Dấu cũ sai '+conflict+'.':''),
    ],
    describe(s) {
      const p=parts(s.day);
      const move=(id,label,title,day,enabled)=>({id,label,title,next:enabled?{...s,day}:null});
      const moves=[[-1,'prev'],[1,'next'],[-7,'weekBack'],[7,'weekAhead']].map(([delta,id])=>
        move(id,(delta>0?'+':'−')+Math.abs(delta)+' n',(delta>0?'Tiến ':'Lùi ')+Math.abs(delta)+' ngày',
          s.day+delta,s.day+delta>=p.first&&s.day+delta<=p.last));
      if (repair) moves.push(choice(s,'row','Hàng','Dấu cũ sai hàng'),choice(s,'column','Cột','Dấu cũ sai cột'));
      else moves.push(move('monthBack','‹ Th.','Lật về cuối tháng trước',p.first-1,p.first>civil(year,month-1,1)),
        move('monthAhead','Th. ›','Lật sang đầu tháng sau',p.last+1,p.last<civil(year,month+2,0)));
      const feedback=p.first!==t.first?'Xem lại tên tháng và năm. Dùng nút Th. để lật lịch.' :
        repair&&p.col!==t.col?'Dấu đang ở cột '+weekday[p.col]+'. Dò lại tên thứ.' :
        s.day!==target?'Dấu đang ở ngày '+p.num+', hàng '+(p.row+1)+'. Dò lại ô hẹn.' :
        repair&&s.reason!==why?'So dấu cũ và dấu mới. Chúng khác hàng hay khác cột?':'';
      return {
        text:weekday[p.col]+', '+stamp(s.day)+', hàng '+(p.row+1)+'.'+
          (s.reason?' Con chọn: '+(s.reason==='row'?'hàng':'cột')+'.':repair?' Cờ chỉ dấu cũ.':' n: ngày. Th.: tháng.'),
        moves,ready:!feedback,attempted:s.day!==start||!!s.reason,feedback,
        success:weekday[t.col]+', '+stamp(target)+(relative?' liền '+(forward?'sau ':'trước ')+stamp(source):', hàng '+(t.row+1))+'.'+
          (repair?' Dấu cũ sai '+conflict+'.':''),
        draw:d=>drawCalendar(d,s.day,oldTicket),
      };
    },
  };
}

export function time(kind,level,seed,lesson) {
  if (kind==='clock') return clock(level,seed,lesson);
  if (kind==='calendar') return calendar(level,seed,lesson);
  throw new RangeError('Unknown time task');
}
