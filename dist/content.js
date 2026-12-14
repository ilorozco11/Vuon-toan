import {questionFingerprint} from './learning-history.js';
import {choiceQuestion} from './question-policy.js';
import {extraChapters,extraLessons} from './grade2-catalog.js';
import {extendedQuestion,lineQuestion} from './grade2-questions.js';
export const chapters=['Ôn tập & khám phá','Cộng, trừ trong phạm vi 20','Đo lường quanh em','Cộng, trừ trong phạm vi 100','Thế giới hình học','Thời gian của em','Về đích học kỳ 1',...extraChapters];
const specs=[
['Ôn tập các số đến 100',0,'number','Nhận biết chục, đơn vị và so sánh các số.','47 = 40 + 7',['4 chục là 40.','Thêm 7 đơn vị, ta được 47.','Khi so sánh, nhìn hàng chục trước, rồi đến hàng đơn vị.'],'Mỗi bó 10 que là một chục. Đếm theo chục sẽ nhanh hơn đếm từng que.'],
['Tia số. Số liền trước, số liền sau',0,'line','Tìm số đứng ngay trước hoặc ngay sau một số.','24 → 25 → 26',['Trên tia số, các số tăng dần từ trái sang phải.','Số liền trước 25 là 24: bớt 1.','Số liền sau 25 là 26: thêm 1.'],'Bước sang phải một ô: cộng 1. Bước sang trái một ô: trừ 1.'],
['Các thành phần của phép cộng, phép trừ',0,'terms','Gọi đúng tên các số trong phép cộng và phép trừ.','12 + 5 = 17 · 17 − 5 = 12',['12 và 5 là các số hạng; 17 là tổng.','Trong 17 − 5 = 12: 17 là số bị trừ, 5 là số trừ, 12 là hiệu.','Lấy tổng trừ đi một số hạng sẽ được số hạng kia.'],'Đọc phép tính thành lời để nhớ tên từng thành phần.'],
['Hơn, kém nhau bao nhiêu',0,'difference','Tìm phần chênh lệch giữa hai số.','9 − 6 = 3',['Thỏ có 9 củ cà rốt, Sóc có 6 củ.','Ghép mỗi củ của Sóc với một củ của Thỏ.','Thỏ dư 3 củ, nên Thỏ hơn Sóc 3 củ.'],'Muốn biết hơn hoặc kém bao nhiêu, lấy số lớn trừ số bé.'],
['Ôn tập phép cộng, phép trừ (không nhớ) trong phạm vi 100',0,'nocarry','Cộng, trừ hàng đơn vị rồi đến hàng chục.','34 + 25 = 59',['4 + 5 = 9 đơn vị.','3 chục + 2 chục = 5 chục.','5 chục và 9 đơn vị là 59.'],'Đặt các chữ số cùng hàng thẳng cột với nhau.'],
['Luyện tập chung',0,'review1','Ôn số đến 100 và phép cộng, trừ không nhớ.','46 − 23 = 23',['6 − 3 = 3 đơn vị.','4 chục − 2 chục = 2 chục.','Kiểm tra: 23 + 23 = 46.'],'Dùng phép tính ngược để kiểm tra kết quả.'],
['Phép cộng (qua 10) trong phạm vi 20',1,'add20','Tách số để làm đầy một chục trước.','8 + 5 = 13',['8 cần thêm 2 để thành 10.','Tách 5 thành 2 và 3.','8 + 2 = 10; 10 + 3 = 13.'],'Làm đầy 10 trước, rồi cộng phần còn lại.'],
['Bảng cộng (qua 10)',1,'add20','Nhận ra các cặp số có tổng qua 10.','9 + 6 = 15',['9 + 1 = 10.','6 gồm 1 và 5, nên còn cộng thêm 5.','9 + 6 = 15; đổi chỗ: 6 + 9 cũng bằng 15.'],'Đổi chỗ các số hạng thì tổng không đổi.'],
['Bài toán về thêm, bớt một số đơn vị',1,'story20','Chọn phép cộng khi thêm và phép trừ khi bớt.','7 + 5 = 12',['Có 7 bông hoa, trồng thêm 5 bông.','Tìm tất cả: lấy 7 + 5.','Có tất cả 12 bông hoa.'],'Đọc kỹ điều xảy ra: thêm vào hay lấy bớt đi?'],
['Luyện tập chung',1,'mix20','Vận dụng cộng qua 10 trong câu chuyện nhỏ.','6 + 7 = 13',['6 cần 4 để thành 10.','7 gồm 4 và 3.','6 + 4 + 3 = 13.'],'Có thể đổi 6 + 7 thành 7 + 6 nếu em thấy dễ hơn.'],
['Phép trừ (qua 10) trong phạm vi 20',1,'sub20','Trừ về 10 rồi trừ tiếp phần còn lại.','14 − 6 = 8',['Tách 6 thành 4 và 2.','14 − 4 = 10.','10 − 2 = 8.'],'Đưa số về 10 trước để tính nhẩm dễ hơn.'],
['Bảng trừ (qua 10)',1,'sub20','Dùng bảng cộng để nhớ bảng trừ.','13 − 5 = 8',['Nhớ 8 + 5 = 13.','Vậy 13 − 5 = 8.','Và 13 − 8 = 5.'],'Một phép cộng giúp em nhớ hai phép trừ.'],
['Bài toán về nhiều hơn, ít hơn một số đơn vị',1,'moreless','Tìm số lượng của bạn khi biết nhiều hơn hoặc ít hơn.','8 + 4 = 12',['Lan có 8 nhãn vở. Mai có nhiều hơn Lan 4 nhãn.','Mai có: 8 + 4 = 12 nhãn.','Nếu Mai có ít hơn Lan 4 nhãn thì tính 8 − 4.'],'Phân biệt “nhiều hơn bao nhiêu” với “có nhiều hơn 4”.'],
['Luyện tập chung',1,'review20','Ôn cộng, trừ qua 10 và bài toán có lời văn.','15 − 7 = 8',['15 − 5 = 10.','Còn trừ 2: 10 − 2 = 8.','Kiểm tra: 8 + 7 = 15.'],'Ghi đơn vị ở đáp số của bài toán có lời văn.'],
['Ki-lô-gam',2,'kg','Đọc và tính khối lượng theo ki-lô-gam.','3 kg + 5 kg = 8 kg',['Ki-lô-gam viết tắt là kg.','Cân dùng để đo khối lượng.','Gộp túi gạo 3 kg và 5 kg được 8 kg.'],'Chỉ cộng, trừ các số đo có cùng đơn vị.'],
['Lít',2,'litre','Đọc và tính lượng chất lỏng theo lít.','6 l − 2 l = 4 l',['Lít viết tắt là l.','Bình có 6 l nước, rót ra 2 l.','Bình còn 4 l nước.'],'Nhớ viết đơn vị l sau kết quả.'],
['Thực hành và trải nghiệm với ki-lô-gam, lít',2,'measure','Chọn đơn vị phù hợp và giải tình huống đo lường.','Gạo: kg · Nước: l',['Dùng cân để biết túi gạo nặng bao nhiêu kg.','Dùng ca có vạch để đong số lít nước.','Đọc đơn vị trước khi tính.'],'Thực hành cân hoặc đong cùng người lớn.'],
['Luyện tập chung',2,'measure','Ôn cách dùng kg và l trong cuộc sống.','7 kg + 4 kg = 11 kg',['Hai túi có khối lượng 7 kg và 4 kg.','Tính 7 + 4 = 11.','Tổng khối lượng là 11 kg.'],'Không cộng số đo kg với số đo l.'],
['Phép cộng (có nhớ) số có hai chữ số với số có một chữ số',3,'add1','Cộng đơn vị và đổi 10 đơn vị thành 1 chục.','27 + 5 = 32',['7 + 5 = 12, gồm 1 chục và 2 đơn vị.','Viết 2 ở hàng đơn vị, nhớ 1 chục.','2 chục + 1 chục = 3 chục. Kết quả 32.'],'Tính nhẩm: 27 + 3 = 30, rồi cộng thêm 2.'],
['Phép cộng (có nhớ) số có hai chữ số với số có hai chữ số',3,'add2','Cộng hai số có hai chữ số và nhớ sang hàng chục.','36 + 27 = 63',['6 + 7 = 13: viết 3, nhớ 1.','3 + 2 + 1 = 6 chục.','Kết quả là 63.'],'Nhớ cộng thêm 1 vào hàng chục.'],
['Luyện tập chung',3,'addmix','Luyện cộng có nhớ trong phạm vi 100.','48 + 16 = 64',['8 + 6 = 14: viết 4, nhớ 1.','4 + 1 + 1 = 6.','48 + 16 = 64.'],'Ước lượng tổng trước, rồi kiểm tra kết quả.'],
['Phép trừ (có nhớ) số có hai chữ số cho số có một chữ số',3,'sub1','Đổi một chục thành 10 đơn vị khi cần.','42 − 7 = 35',['2 không đủ trừ 7: đổi 1 chục thành 10 đơn vị.','12 − 7 = 5.','Còn 3 chục: kết quả 35.'],'Tính nhẩm: 42 − 2 = 40, rồi trừ thêm 5.'],
['Phép trừ (có nhớ) số có hai chữ số cho số có hai chữ số',3,'sub2','Trừ có nhớ và điều chỉnh hàng chục.','53 − 28 = 25',['Đổi 1 chục: 13 − 8 = 5.','Hàng chục còn 4; 4 − 2 = 2.','53 − 28 = 25.'],'Sau khi đổi 1 chục, hàng chục của số bị trừ giảm 1.'],
['Luyện tập chung',3,'mix100','Luyện cộng, trừ có nhớ và kiểm tra bằng phép tính ngược.','61 − 25 = 36',['11 − 5 = 6 sau khi đổi 1 chục.','5 − 2 = 3 chục.','Kiểm tra: 36 + 25 = 61.'],'Tổng hoặc số bị trừ là số lớn nhất trong bộ ba số này.'],
['Điểm, đoạn thẳng, đường thẳng, đường cong, ba điểm thẳng hàng',4,'lines','Phân biệt các nét và nhận biết điểm thẳng hàng.','A • ───────── • B',['Điểm được đánh dấu bằng chấm và đặt tên bằng chữ cái.','Đoạn thẳng AB có hai đầu mút A và B.','Ba điểm cùng nằm trên một đường thẳng là ba điểm thẳng hàng.'],'Đường thẳng kéo dài về hai phía; đoạn thẳng có hai đầu mút.'],
['Đường gấp khúc. Hình tứ giác',4,'shapes','Đếm đoạn của đường gấp khúc và cạnh của hình tứ giác.','3 cm + 4 cm = 7 cm',['Đường gấp khúc gồm các đoạn thẳng nối tiếp nhau.','Độ dài đường gấp khúc bằng tổng độ dài các đoạn.','Hình tứ giác có 4 cạnh và 4 đỉnh.'],'Dùng ngón tay đi một vòng quanh hình để đếm đủ các cạnh.'],
['Thực hành gấp, cắt, ghép, xếp hình, vẽ đoạn thẳng',4,'draw','Biết dùng thước và nhận ra hình ghép.','Vẽ đoạn thẳng dài 5 cm',['Đánh dấu điểm đầu tại vạch 0 của thước.','Đánh dấu điểm cuối tại vạch 5 cm.','Nối hai điểm bằng nét thẳng theo cạnh thước.'],'Vạch 0 mới là điểm bắt đầu đo, không phải mép thước. Nếu cắt giấy, nhờ người lớn hỗ trợ.'],
['Luyện tập chung',4,'geometry','Ôn điểm, đoạn thẳng, đường gấp khúc và hình tứ giác.','4 cạnh → hình tứ giác',['Quan sát các nét thẳng hay cong.','Đếm cạnh và đỉnh của hình kín.','Cộng các độ dài để tìm độ dài đường gấp khúc.'],'Đánh dấu điểm bắt đầu để không đếm trùng một cạnh.'],
['Ngày – giờ, giờ – phút',5,'clock','Đọc giờ đúng, giờ rưỡi và hiểu đơn vị thời gian.','1 ngày = 24 giờ · 1 giờ = 60 phút',['Kim ngắn chỉ giờ, kim dài chỉ phút.','Kim dài chỉ 12: giờ đúng; chỉ 6: 30 phút.','Kim ngắn nằm giữa 3 và 4, kim dài chỉ 6: 3 giờ 30 phút.'],'Xem kim ngắn trước, rồi xem kim dài.'],
['Ngày – tháng',5,'calendar','Đọc ngày, thứ và số ngày trong tháng trên lịch.','Hôm nay thứ Ba → ngày mai thứ Tư',['Mỗi tuần có 7 ngày.','Trên lịch, tìm hàng của ngày và cột của thứ.','Các tháng có thể có số ngày khác nhau; hãy xem lịch.'],'Ngày tiếp theo thường tăng 1; cuối tháng cần chuyển sang tháng mới.'],
['Thực hành và trải nghiệm xem đồng hồ, xem lịch',5,'time','Dùng đồng hồ và lịch để sắp xếp hoạt động.','7 giờ: ăn sáng · 8 giờ: học bài',['Xác định kim giờ và kim phút.','Đọc ngày trong ô lịch.','Chọn thời điểm phù hợp cho việc học và nghỉ.'],'Liên hệ giờ với hoạt động quen thuộc để dễ nhớ.'],
['Luyện tập chung',5,'time','Ôn đọc giờ và ngày trong tuần.','Thứ Sáu → Thứ Bảy → Chủ nhật',['Đọc giờ bằng hai kim đồng hồ.','Nhớ thứ tự các ngày trong tuần.','Dùng lịch để kiểm tra ngày liền trước, liền sau.'],'Một tuần sau vẫn là cùng thứ.'],
['Ôn tập phép cộng, phép trừ trong phạm vi 20, 100',6,'finalcalc','Tổng hợp các cách tính nhẩm và đặt tính.','38 + 24 = 62',['8 + 4 = 12: viết 2, nhớ 1.','3 + 2 + 1 = 6.','Kiểm tra: 62 − 24 = 38.'],'Chọn tách số để tính nhẩm hoặc đặt tính khi cần.'],
['Ôn tập hình phẳng',6,'geometry','Nhận biết hình và tính độ dài đường gấp khúc.','2 cm + 5 cm + 3 cm = 10 cm',['Đường gấp khúc có 3 đoạn.','Cộng 2 + 5 + 3.','Ghép 2 + 3 = 5, rồi 5 + 5 = 10 cm.'],'Đếm số đoạn trước khi cộng để không bỏ sót.'],
['Ôn tập đo lường',6,'finalmeasure','Ôn kg, l, đồng hồ và lịch.','1 giờ = 60 phút',['Khối lượng: dùng kg. Lượng nước: dùng l.','Đọc giờ bằng đồng hồ; đọc ngày bằng lịch.','Kiểm tra đơn vị trước khi trả lời.'],'Đơn vị giúp em hiểu con số đang nói về điều gì.'],
['Ôn tập chung',6,'final','Kết nối các kỹ năng đã học trong học kỳ 1.','Em đã đi được một chặng đường thật xa!',['Đọc đề, tìm điều đã biết và điều cần tìm.','Chọn cách tính hoặc quan sát phù hợp.','Kiểm tra lại, rồi viết đáp số.'],'Làm chậm mà hiểu đúng, sau đó em sẽ tính nhanh hơn.']
];
export const lessons=specs.map((s,i)=>({id:i+1,title:s[0],chapter:s[1],skill:s[2],goal:s[3],example:s[4],steps:s[5],tip:s[6],minLevel:1,extension:false})).concat(extraLessons.map((l,i)=>({...l,id:i+37})));
export const rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
export const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=rand(0,i);[b[i],b[j]]=[b[j],b[i]]}return b};
const pick=a=>a[rand(0,a.length-1)];
// Bound generation even if a replay supplies a constant pseudo-random stream.
const options=answer=>[answer,...shuffle([-10,-2,-1,1,2,10].map(delta=>answer+delta).filter(n=>n>=0&&n<=100)).slice(0,3)];
function q(prompt,answer,explanation,visual='',choices=null){return {prompt,answer:String(answer),explanation,visual,choices:choices?shuffle(choices.map(String)):typeof answer==='number'?options(answer).map(String):[],type:'choice'}}
const dots=n=>'🟠'.repeat(Math.min(n,10));
export function clockSvg(h,m){let ang=(h%12+m/60)*30*Math.PI/180,ma=m*6*Math.PI/180;return `<svg class="math-clock" viewBox="0 0 220 160" role="img" aria-label="Đồng hồ để bé đọc giờ"><circle cx="110" cy="80" r="69" fill="#fff" stroke="#bacda4" stroke-width="5"/>${Array.from({length:12},(_,i)=>{const a=(i+1)*Math.PI/6;return `<text x="${110+52*Math.sin(a)}" y="${86-52*Math.cos(a)}" text-anchor="middle" font-size="18" fill="#426144">${i+1}</text>`}).join('')}<path d="M110 80L${110+34*Math.sin(ang)} ${80-34*Math.cos(ang)}" stroke="#365e44" stroke-width="6" stroke-linecap="round"/><path d="M110 80L${110+48*Math.sin(ma)} ${80-48*Math.cos(ma)}" stroke="#d49e37" stroke-width="4" stroke-linecap="round"/><circle cx="110" cy="80" r="5" fill="#365e44"/></svg>`}
const shapeSvg=(kind,lengths=[3,4,5])=>`<svg viewBox="0 0 320 140" role="img" aria-label="${kind==='quad'?'Hình kín có các cạnh thẳng':kind==='zig'?'Đường gồm các đoạn nối tiếp':'Các điểm và nét vẽ'}">${kind==='quad'?'<polygon points="70,110 100,25 230,40 260,110" fill="#edf0d2" stroke="#6f8e57" stroke-width="5"/>':kind==='zig'?'<polyline points="40,100 110,30 200,100 280,35" fill="none" stroke="#6f8e57" stroke-width="5"/><text x="58" y="55" font-size="22">' + lengths[0] + ' cm</text><text x="143" y="52" font-size="22">' + lengths[1] + ' cm</text><text x="232" y="94" font-size="22">' + lengths[2] + ' cm</text>':'<path d="M40 80H280" stroke="#6f8e57" stroke-width="4"/><circle cx="60" cy="80" r="5"/><circle cx="160" cy="80" r="5"/><circle cx="260" cy="80" r="5"/><text x="53" y="60" font-size="22">A</text><text x="153" y="60" font-size="22">B</text><text x="253" y="60" font-size="22">C</text>'}</svg>`;
function arithmetic(skill){let a,b,sub=false;
if(skill==='nocarry'){a=rand(2,7)*10+rand(3,8);b=rand(1,2)*10+rand(0,Math.min(a%10,9-a%10));sub=!!rand(0,1)}
else if(skill==='add20'){a=rand(3,9);b=rand(11-a,9)}
else if(skill==='sub20'){a=rand(11,18);b=rand(a-9,9);sub=true}
else if(skill==='add1'){a=rand(1,8)*10+rand(2,9);b=rand(10-a%10,9)}
else if(skill==='add2'){a=rand(1,5)*10+rand(2,9);b=rand(1,Math.min(3,8-Math.floor(a/10)))*10+rand(10-a%10,9)}
else if(skill==='sub1'){a=rand(2,9)*10+rand(0,7);b=rand(a%10+1,9);sub=true}
else {a=rand(3,9)*10+rand(0,7);b=rand(1,Math.floor(a/10)-1)*10+rand(a%10+1,9);sub=true}
let answer=sub?a-b:a+b, explanation;
if(sub){const u=a%10,v=b%10;explanation=u<v?`Đổi 1 chục: ${u+10} − ${v} = ${u+10-v}. Hàng chục: ${Math.floor(a/10)-1} − ${Math.floor(b/10)} = ${Math.floor(answer/10)}. Vậy ${a} − ${b} = ${answer}.`:`Trừ đơn vị rồi trừ chục: ${a} − ${b} = ${answer}.`}
else if(a<10){const gap=10-a;explanation=`Tách ${b} thành ${gap} và ${b-gap}. ${a} + ${gap} = 10; 10 + ${b-gap} = ${answer}.`}
else {explanation=`Hàng đơn vị: ${a%10} + ${b%10} = ${a%10+b%10}.${a%10+b%10>=10?' Viết '+answer%10+', nhớ 1 chục.':''} Hàng chục: ${Math.floor(a/10)} + ${Math.floor(b/10)}${a%10+b%10>=10?' + 1':''} = ${Math.floor(answer/10)}. Kết quả ${answer}.`}
const expr=`${a} ${sub?'−':'+'} ${b}`,r=q(expr+' = ?',answer,explanation,expr+' = 🌱');
r.model={op:sub?'sub':'add',a,b};
const u=a%10,v=b%10;
if(sub&&u<v)r.hints=[`Nhìn hàng đơn vị: ${u} chưa đủ trừ ${v}. Bé đổi một chục nhé.`,`Đổi 1 chục thành 10 đơn vị. Tính ${u+10} − ${v}, rồi bớt 1 ở hàng chục trước khi trừ tiếp.`];
else if(!sub&&u+v>=10)r.hints=[`Bé cộng ${u} và ${v} trước. Có đủ để gộp thành một chục không?`,`Tách ${v} thành ${10-u} và ${v-(10-u)}. Gộp đủ 10 thì thêm 1 vào hàng chục.`];
else r.hints=['Bắt đầu ở hàng đơn vị, rồi đến hàng chục.',`Bé tính ${u} ${sub?'−':'+'} ${v} trước. Sau đó tính riêng hàng chục nhé.`];
return r}
const mixtures={review1:['number','line','nocarry','terms','difference'],mix20:['add20','story20'],review20:['add20','sub20','moreless','story20'],addmix:['add1','add2'],mix100:['add1','add2','sub1','sub2'],finalcalc:['add20','sub20','add2','sub2'],geometry:['lines','shapes','draw'],time:['clock','calendar'],finalmeasure:['kg','litre','clock','calendar','clock'],final:['number','add2','sub2','shapes','kg','clock','calendar']};
function mixedQuestion(skill,index,level){
 const list=mixtures[skill],component=list[index%list.length];
 // The subskill index advances at each visit instead of sharing its parent's parity.
 // In particular, the clock is always at an even position in lessons 31 and 32.
 let variant=Math.floor(index/list.length);
 if(skill==='finalmeasure'&&component==='clock')variant=index%5===2?1:0;
 if(skill==='final'&&component==='clock')variant=variant%2;
 return makeQuestion(component,variant,level);
}
function clockQuestion(index){
 const mode=index%5;
 if(mode===4){
  const reverse=Math.floor(index/5)%2===1;
  return reverse?q('Kim phút quay một vòng hết 60 phút. Đó là mấy giờ?',1,'Kim phút đi trọn một vòng là 60 phút, tức 1 giờ.','⏳',[1,2,3]):q('Một giờ có bao nhiêu phút?',60,'Một vòng của kim phút dài 60 phút, tức 1 giờ.','⏳',[12,24,30,60]);
 }
 const h=rand(1,12),m=mode%2?30:0,next=h%12+1,prev=(h+10)%12+1;
 const time=(hour,minute)=>`${hour} giờ${minute?' 30 phút':''}`;
 const clock=q('Đồng hồ đang chỉ mấy giờ?',time(h,m),`Kim ngắn ${m?'nằm giữa '+h+' và '+next:'chỉ '+h}; kim dài chỉ ${m?'6 nên là 30 phút':'12 nên là giờ đúng'}.`,clockSvg(h,m),[time(h,m),time(next,m),time(h,30-m),time(prev,m)]);
 clock.model={op:'clock',h,m};
 clock.hints=['Nhìn kim dài trước. Nó đang chỉ 12 hay 6?', 'Kim dài chỉ 12 là giờ đúng, chỉ 6 là giờ rưỡi. Nếu kim ngắn ở giữa, lấy số giờ kim vừa đi qua.'];
 return clock;
}
export function makeQuestion(skill,index=0,level=1){
const extended=extendedQuestion(skill,index,level,clockSvg);if(extended)return extended;
if(skill==='lines')return lineQuestion(index,level);
let r;
if(mixtures[skill])return mixedQuestion(skill,index,level);
if(['nocarry','add20','sub20','add1','add2','sub1','sub2'].includes(skill))r=arithmetic(skill);
else if(skill==='number'){
 const a=rand(1,9),b=rand(0,9),n=a*10+b;
 if(index%4===3){
  const m=rand(10,99),sign=n===m?'=':n>m?'>':'<';
  r=q('So sánh: '+n+' … '+m,sign,`So sánh hàng chục trước; nếu bằng nhau, so sánh hàng đơn vị. ${n} ${sign} ${m}.`,'',['>','<','=']);
  r.model={op:'compare',a:n,b:m};
  r.hints=['Nhìn chữ số hàng chục của mỗi số.', 'Nếu bằng chục, hãy so hai chữ số bên phải. Miệng dấu mở về số lớn hơn.'];
 }else if(index%2){
  r=q(`Số ${n} có mấy chục?`,a,`${n} = ${a*10} + ${b}, gồm ${a} chục và ${b} đơn vị.`,'',[a,b,(a+1)%10,(a+9)%10]);
  r.model={op:'digit',n,place:10};
  r.hints=['Đọc từ trái sang phải.', 'Trong số có hai chữ số, chữ số bên trái cho biết có mấy chục.'];
 }else{
  r=q(`${a} chục và ${b} đơn vị tạo thành số nào?`,n,`${a} chục = ${a*10}. ${a*10} + ${b} = ${n}.`,`${'▰ '.repeat(a)} + ${'● '.repeat(b)||'0'}`,[n,b*10+a,n-10,n+(n<90?10:-1),a*10+(b+1)%10]);
  r.model={op:'place',h:0,t:a,u:b};
  r.hints=['Mỗi thanh là một bó 10 que, mỗi chấm là một que lẻ.',`Đếm ${a} bó theo chục: ${Array.from({length:a},(_,i)=>(i+1)*10).join(', ')}. Sau đó thêm ${b} que lẻ.`];
 }
}
else if(skill==='line'){const n=rand(2,98),next=index%2===0;r=q(`Số liền ${next?'sau':'trước'} của ${n} là số nào?`,n+(next?1:-1),`${next?'Thêm':'Bớt'} 1: ${n} ${next?'+':'−'} 1 = ${n+(next?1:-1)}.`,next?`${n-1} ⟶ ${n} ⟶ ?`:`? ⟶ ${n} ⟶ ${n+1}`)}
else if(skill==='terms'){
 const b=rand(2,9),isSub=index%2,position=Math.floor(index/2)%3;
 let a=rand(11,30);if(isSub&&a===2*b)a++;
 const vals=[a,b,isSub?a-b:a+b],names=isSub?['số bị trừ','số trừ','hiệu']:['số hạng thứ nhất','số hạng thứ hai','tổng'];
 const equation=`${a} ${isSub?'−':'+'} ${b} = ${vals[2]}`;
 r=q(`Trong ${equation}, ${names[position]} là số nào?`,vals[position],names.map((n,i)=>`${n}: ${vals[i]}`).join('; '),equation,vals);
 r.model={op:'term',values:vals,position};
 r.hints=['Đọc từ trái sang phải. Bé đang tìm số nào trong phép tính?',`Thứ tự là: ${names.join(' → ')}.`];
}
else if(skill==='difference'){const b=rand(2,8),a=rand(b+1,15),row=(n,label)=>`<div class="object-row"><b>${label}</b>${Array.from({length:n},()=>'<span>🥕</span>').join('')}</div>`;r=q(`Thỏ có ${a} củ cà rốt, Sóc có ${b} củ. Thỏ nhiều hơn Sóc bao nhiêu củ?`,a-b,`Lấy số lớn trừ số bé: ${a} − ${b} = ${a-b} (củ).`,row(a,'Thỏ')+row(b,'Sóc'))}
else if(skill==='story20'||skill==='moreless'){const a=rand(6,9),b=rand(2,5),add=index%2===0;const prompt=skill==='story20'?`Có ${a} bông hoa, ${add?'trồng thêm':'hái bớt'} ${b} bông. ${add?'Có tất cả':'Còn lại'} bao nhiêu bông?`:`Lan có ${a} nhãn vở. Mai có ${add?'nhiều':'ít'} hơn Lan ${b} nhãn. Mai có bao nhiêu nhãn?`,items=(n,removed=0)=>`<div class="object-cluster">${Array.from({length:n},(_,i)=>`<span class="${i>=n-removed?'item-removed':''}">${skill==='story20'?'🌷':'📒'}</span>`).join('')}</div>`,visual=skill==='story20'?(add?items(a)+items(b):items(a,b)):items(a)+items(add?a+b:a-b);r=q(prompt,add?a+b:a-b,`${add?'Thêm/nhiều hơn nên cộng':'Bớt/ít hơn nên trừ'}: ${a} ${add?'+':'−'} ${b} = ${add?a+b:a-b}.`,visual)}
else if(skill==='measure'){
 if(index%3!==0)return makeQuestion(index%3===1?'kg':'litre',Math.floor(index/3),level);
 const liquid=Math.floor(index/3)%2;
 const item=liquid?pick(['nước trong bình','sữa trong chai','dầu trong can']):pick(['túi gạo','rổ cam','bao bột']);
 r=q(`Để ${liquid?'đong lượng':'cân khối lượng'} ${item}, em dùng đơn vị nào?`,liquid?'l':'kg','Dùng cân để đo khối lượng theo kg. Dùng ca đong để đo dung tích theo lít.',liquid?'🫗 💧':'⚖️',['kg','l','giờ']);
}
else if(skill==='kg'||skill==='litre'){const a=rand(4,9),b=rand(1,4),add=index%2===0,unit=skill==='kg'?'kg':'l';r=q(skill==='kg'?`Túi gạo có ${a} kg, ${add?'thêm':'lấy ra'} ${b} kg. Bây giờ có bao nhiêu kg gạo?`:`Bình có ${a} l nước, ${add?'thêm':'rót ra'} ${b} l. Bây giờ có bao nhiêu l nước?`,add?a+b:a-b,`${a} ${unit} ${add?'+':'−'} ${b} ${unit} = ${add?a+b:a-b} ${unit}.`,skill==='kg'?'⚖️ 🍚':'🫗 💧')}
else if(skill==='shapes'){
 const a=rand(2,6),b=rand(2,6),c=rand(2,6);
 if(index%4===0)r=q('Hình trong tranh có bao nhiêu cạnh?',4,'Đi một vòng quanh hình, em đếm được 4 cạnh. Đây là hình tứ giác.',shapeSvg('quad'),[3,4,5]);
 if(index%4===1)r=q('Đường gấp khúc trong tranh dài bao nhiêu cm?',a+b+c,`Cộng độ dài 3 đoạn: ${a} + ${b} + ${c} = ${a+b+c} cm.`,shapeSvg('zig',[a,b,c]),[a+b+c,a+b,b+c,a+c,a+b+c+1]);
 if(index%4===2)r=q(`Đường gấp khúc gồm hai đoạn dài ${a} cm và ${b} cm. Tổng độ dài là bao nhiêu cm?`,a+b,`${a} + ${b} = ${a+b} cm.`);
 if(index%4===3)r=q('Hình tứ giác có mấy đỉnh?',4,'Hình tứ giác có 4 cạnh và 4 đỉnh.',shapeSvg('quad'),[3,4,5]);
 if(index%4===1)r.model={op:'sum',values:[a,b,c]};
}
else if(skill==='draw'){
 const n=rand(2,9),start=rand(1,4);
 if(index%4===0)r=q(`Vẽ đoạn thẳng dài ${n} cm, đầu tiên đặt tại vạch 0. Đầu còn lại ở vạch mấy cm?`,n,`Khoảng cách từ 0 đến ${n} là ${n} cm.`,'📏');
 if(index%4===1)r=q(`Cắt ${n} hình vuông, mỗi hình theo một đường chéo. Bé được mấy hình tam giác?`,2*n,`Mỗi hình vuông cho hai tam giác: ${n} + ${n} = ${2*n}.`,'◩ '.repeat(n));
 if(index%4===2)r=q('Để vẽ đoạn thẳng, em dùng dụng cụ nào?','Thước thẳng','Dùng cạnh thước thẳng để nối hai điểm.','✏️',['Thước thẳng','Ca đong','Đồng hồ','Cân']);
 if(index%4===3)r=q(`Một đoạn thẳng bắt đầu ở vạch ${start} cm và kết thúc ở vạch ${start+n} cm. Đoạn thẳng dài mấy cm?`,n,`Tính khoảng cách giữa hai vạch: ${start+n} − ${start} = ${n} cm.`,'📏',[n,start+n,n+1,n-1]);
}
else if(skill==='clock')r=clockQuestion(index);
else if(skill==='calendar'){const days=['thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy','Chủ nhật'];const d=rand(0,6),n=rand(2,26);if(index%3===0)r=q(`Hôm nay là ${days[d]}. Ngày mai là thứ mấy?`,days[(d+1)%7],`Sau ${days[d]} là ${days[(d+1)%7]}.`,'📅',shuffle(days.filter(x=>x!==days[(d+1)%7])).slice(0,3).concat(days[(d+1)%7]));else if(index%3===1)r=q(`Hôm nay là ngày ${n} tháng 10. Ngày mai là ngày mấy tháng 10?`,n+1,`Ngày tiếp theo: ${n} + 1 = ${n+1}.`,'🗓️');else {const target=rand(1,31),day=(target+2)%7;const cal='<div class="calendar-heading">Tháng 10 năm 2026</div><div class="math-scroll" tabindex="0" role="region" aria-label="Lịch tháng, vuốt ngang để xem đủ"><div class="mini-calendar">'+['T2','T3','T4','T5','T6','T7','CN'].map(x=>'<b>'+x+'</b>').join('')+'<span></span>'.repeat(3)+Array.from({length:31},(_,i)=>'<span class="'+(i+1===target?'marked':'')+'">'+(i+1)+'</span>').join('')+'</div></div>';r=q('Nhìn tờ lịch: ngày '+target+' tháng 10 là thứ mấy?',days[day],'Tìm ô ngày '+target+', rồi nhìn lên tên thứ ở đầu cột.',cal,shuffle(days.filter(x=>x!==days[day])).slice(0,3).concat(days[day]))}}
if(!r)throw new Error('Unknown skill '+skill);
r.skill=skill;r.minLevel=1;r.variant=index;
if(!r.hints)r.hints=skillHints(skill,r);
return choiceQuestion(r,level);
}
function skillHints(skill,r){
 const prompts={
  calendar:r.visual.includes('mini-calendar')?'Tìm ngày có màu, rồi dò thẳng lên đầu cột. T2 là thứ Hai, CN là Chủ nhật.':r.prompt.includes('ngày mấy')?'Sang ngày mai, số ghi ngày tăng thêm 1.':'Đọc theo vòng: Hai, Ba, Tư, Năm, Sáu, Bảy, Chủ nhật rồi lại đến thứ Hai.',
  clock:'Kim phút quay một vòng đi qua 12 khoảng. Mỗi khoảng là 5 phút.',
  difference:'Ghép mỗi củ của Sóc với một củ của Thỏ. Đếm phần còn dư.',
  story20:'Trồng thêm thì gộp lại; hái bớt thì bỏ phần đã gạch đi.',
  moreless:'Mai có nhiều hơn hay ít hơn Lan? Nhiều hơn thì thêm, ít hơn thì bớt.',
  line:r.prompt.includes('trước')?'Lùi đúng một ô trên tia số.':'Tiến đúng một ô trên tia số.',
  kg:'Túi gạo nặng thêm hay nhẹ đi? Thêm thì cộng, lấy ra thì trừ.',
  litre:'Nước trong bình tăng hay giảm? Thêm thì cộng, rót ra thì trừ.',
  measure:'Khối lượng thì dùng cân, dung tích thì dùng ca đong. Bé cần dụng cụ nào?',
  shapes:r.prompt.includes('cm')?'Lần theo đường gấp khúc, cộng mỗi đoạn đúng một lần.':'Đếm từ một góc, đi quanh hình đến khi quay về góc đó.',
  draw:r.prompt.includes('chéo')?'Mỗi đường chéo chia hình vuông thành hai tam giác.':'Đếm số khoảng giữa hai vạch, không đếm số vạch. Dùng dụng cụ có cạnh thẳng.'
 };
 return [lessons.find(l=>l.skill===skill)?.tip||'Bé thử vẽ ra giấy nhé.',prompts[skill]||'Thử kiểm tra bằng phép tính ngược nhé.'];
}
export function makeMatch(skill){const qs=[];for(let tries=0;qs.length<3&&tries<100;tries++){const x=makeQuestion(skill,tries*4);if(!isNaN(Number(x.answer))&&!qs.some(y=>y.answer===x.answer||y.label===x.prompt)&&x.prompt.length<80&&!/trong tranh|Nét vẽ|Có mấy điểm|Nhìn tờ lịch/.test(x.prompt))qs.push(x)}if(qs.length<3)return makeQuestion(skill,0);return {type:'match',skill,prompt:'Chạm một thẻ bên trái, rồi chạm đáp án đúng bên phải.',pairs:qs.map((x,i)=>({id:i,label:x.prompt,answer:x.answer})),right:shuffle(qs.map(x=>x.answer)),answer:'matched',explanation:'Mỗi thẻ đã tìm được người bạn đúng của mình!'}}
// A five-question form must never repeat a scored item (even if answer buttons move).
// Preserve each planned template before falling back to another one for small banks.
export function questionSet(lesson,count,practice=false,round=0){
 const out=[],seen=new Set(),level=lesson.minLevel||1;
 const start=lesson.skill==='final'?round*5:lesson.skill==='terms'?round%6:0;
 for(let i=0;i<count;i++){
  const slot=start+i;
  let item;
  for(let attempt=0;attempt<128;attempt++){
   const variant=slot+(attempt<8?0:attempt-7);
   const candidate=practice&&i===5&&attempt===0&&lesson.id<=36?makeMatch(lesson.skill):makeQuestion(lesson.skill,variant,level);
   const key=questionFingerprint(candidate);
   if(!seen.has(key)){seen.add(key);item=candidate;break}
  }
  if(!item)throw Error('Not enough distinct questions: '+lesson.skill);
  out.push(item);
 }
 return out;
}
