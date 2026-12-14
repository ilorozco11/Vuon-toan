import {weeklyEvidence,localDay} from './learning-history.js';
import {topicBySkill,recommendedTopics} from './curriculum.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title=row=>esc(topicBySkill.get(row.skill)?.title||row.skill);
const evidence=row=>`${row.correct}/${row.independent} câu tự đúng lần đầu trong ${row.days} ngày (${row.distinct} câu khác nhau)`;
function homePractice(row){
 const hints={
  clock:!row.half?'Đặt đồng hồ ở 3 giờ rưỡi, nhờ con đọc giờ và chỉ kim phút. Đổi sang một giờ rưỡi khác để con tự thử.':'Chỉnh đồng hồ sang giờ đúng rồi giờ rưỡi. Hỏi con vì sao kim ngắn lại nằm giữa hai số.',
  calendar:'Mở lịch tháng này, nhờ con tìm hôm nay và chỉ cùng thứ ở tuần sau.',
  terms:'Viết 17 − 5 = 12. Nhờ con chỉ số trừ rồi đổi phép tính để con tìm hiệu.',
  number:'Bó 2 chục que, để thêm 4 que lẻ. Hỏi con có bao nhiêu que rồi đổi số bó.',
  add1:'Dùng que tính, nhờ con bó 10 que lẻ lại khi cộng.',
  add2:'Cùng đặt 26 + 17 theo cột. Khi đủ 10 đơn vị, hỏi con bó mới sẽ đặt ở đâu.',
  sub1:'Dùng các bó 10 que để con thử đổi một bó lấy 10 que lẻ rồi bớt đi.',
  sub2:'Thử 43 − 18 với 4 bó chục và 3 que lẻ. Sau khi đổi một bó, hỏi con còn mấy bó.'
 };
 return hints[row.skill]||'Cùng xem lại một ví dụ, rồi đổi số để con tự giải và nói cách làm.';
}
export function parentWeeklyReport(history,learning,today=localDay()){
 const report=weeklyEvidence(history,today);
 const partialClock=report.rows.find(r=>r.skill==='clock'&&(!r.whole||!r.half));
 const focus=report.review||partialClock;
 const next=focus?topicBySkill.get(focus.skill):recommendedTopics(learning,today)[0];
 return `<section class="panel weekly-report" aria-labelledby="weekly-title"><h2 id="weekly-title">7 ngày gần đây, con đang học thế nào?</h2>
 <p class="muted">${report.from} → ${report.to} · Sổ học bắt đầu ${report.startedOn}. ${report.startedOn>report.from?'Đây là báo cáo một phần tuần.':''}</p>
 <p><b>Điểm mạnh:</b> ${report.strong?`${title(report.strong)} — ${evidence(report.strong)}. Con có thể thử dùng cách giải này trong bài mới.`:report.eligible?'Chưa đủ độ chính xác hoặc chưa thử đủ dạng bài để kết luận.':'Chưa đủ dữ liệu để kết luận. Cần tự thử ít nhất 5 câu khác nhau trong ít nhất 2 ngày.'}</p>
 <p><b>Nên ôn:</b> ${report.review?`${title(report.review)}: ${evidence(report.review)}.` :partialClock?`Đọc đồng hồ: chưa ghi nhận con tự đọc đúng ${!partialClock.whole&&!partialClock.half?'giờ đúng và giờ rưỡi':!partialClock.whole?'giờ đúng':'giờ rưỡi'} trong tuần.`:'Chưa có đủ bằng chứng để chọn một kỹ năng cần ôn. Điều này không có nghĩa con đã vững mọi phần.'}</p>
 ${focus?`<p><b>Thử cùng con:</b> ${homePractice(focus)}</p>`:''}
 ${next?`<p><b>Việc tiếp theo:</b> ${report.review?'Ôn lại':'Khám phá'} ${esc(next.title)} qua 6 câu vừa sức.</p><button class="btn" data-weekly-drill="${next.skill}">${report.review?'Luyện phần cần ôn':'Bắt đầu chuyến tiếp theo'} →</button>`:''}
 <p class="muted">Đã ghi ${report.items} lượt theo ngày; ${report.assisted} lượt có hỗ trợ.${report.guided?` Trong đó có ${report.guided} lượt làm theo hướng dẫn, không tính là tự giải.`:''} ${report.items===0?'Hãy cho con bắt đầu một chuyến học; sổ này không suy đoán từ điểm cũ.':''}</p>
 <details><summary>Bằng chứng và cách nhận xét</summary><p>Chỉ tính lần trả lời đầu tiên chưa dùng gợi ý. Câu làm lại, câu sửa sai tương tự, bài ghép đôi và phần gia đình không dùng để kết luận. Cùng một câu chỉ tính một lần mỗi ngày; đổi thứ tự đáp án không tạo bằng chứng mới.</p><p>Điểm mạnh: tự đúng từ 80%. Cần ôn: dưới 60%, ưu tiên tỉ lệ thấp nhất, rồi phần có nhiều bằng chứng hơn. Mỗi kết luận cần ít nhất 5 câu tự thử khác nhau trong 2 ngày trở lên. Riêng đọc đồng hồ, để gọi là điểm mạnh, con cần tự đọc đúng cả giờ đúng và giờ rưỡi. Lượt sai lần đầu rồi được trợ giúp nằm ở cả hai cột. Đây là nhận xét theo quy tắc từ bài đã làm, không thay thế đánh giá của giáo viên.</p>
 ${report.rows.length?`<div class="math-scroll"><table class="table"><thead><tr><th>Kỹ năng</th><th>Tự đúng / tự thử</th><th>Câu khác nhau</th><th>Ngày</th><th>Có hỗ trợ</th><th>Sửa đúng sau sai</th></tr></thead><tbody>${report.rows.map(row=>`<tr><td>${title(row)}</td><td>${row.correct}/${row.independent}</td><td>${row.distinct}</td><td>${row.days}</td><td>${row.assisted}</td><td>${row.corrected}</td></tr>`).join('')}</tbody></table></div>`:'<p>Chưa có câu phù hợp trong khoảng ngày này.</p>'}</details></section>`;
}
