import {weeklyEvidence,localDay} from './learning-history.js';
import {topicBySkill,recommendedTopics} from './curriculum.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title=row=>esc(topicBySkill.get(row.skill)?.title||row.skill);
const evidence=row=>`${row.correct}/${row.independent} câu tự đúng lần đầu trong ${row.days} ngày`;
export function parentWeeklyReport(history,learning,today=localDay()){
 const report=weeklyEvidence(history,today),next=report.review?topicBySkill.get(report.review.skill):recommendedTopics(learning,today)[0];
 return `<section class="panel weekly-report" aria-labelledby="weekly-title"><h2 id="weekly-title">7 ngày gần đây, con đang học thế nào?</h2>
 <p class="muted">${report.from} → ${report.to} · Sổ học bắt đầu ${report.startedOn}. ${report.startedOn>report.from?'Đây là báo cáo một phần tuần.':''}</p>
 <p><b>Điểm mạnh:</b> ${report.strong?`${title(report.strong)} — ${evidence(report.strong)}. Con có thể thử dùng cách giải này trong bài mới.`:report.eligible?'Con đang luyện thêm; chưa có kỹ năng đạt mức tự đúng 80% trong tuần.':'Chưa đủ dữ liệu để kết luận. Mỗi kỹ năng cần ít nhất 5 lần tự thử ở 2 ngày khác nhau.'}</p>
 <p><b>Nên ôn:</b> ${report.review?`${title(report.review)} — ${evidence(report.review)}. Cùng xem lại ví dụ rồi thử một chuyến ngắn nhé.`:'Chưa có đủ bằng chứng để chọn một kỹ năng cần ôn. Điều này không có nghĩa con đã vững mọi phần.'}</p>
 ${next?`<p><b>Việc tiếp theo:</b> ${report.review?'Ôn lại':'Khám phá'} ${esc(next.title)} qua 6 câu vừa sức.</p><button class="btn" data-weekly-drill="${next.skill}">${report.review?'Luyện phần cần ôn':'Bắt đầu chuyến tiếp theo'} →</button>`:''}
 <p class="muted">Đã ghi ${report.items} câu khác nhau theo ngày; ${report.assisted} câu có hỗ trợ. ${report.items===0?'Hãy cho con bắt đầu một chuyến học; sổ này không suy đoán từ điểm cũ.':''}</p>
 <details><summary>Bằng chứng và cách nhận xét</summary><p>Chỉ tính lần trả lời đầu tiên chưa dùng gợi ý. Câu làm lại, câu sửa sai tương tự, bài ghép đôi và phần gia đình không dùng để kết luận. Cùng một câu chỉ tính một lần mỗi ngày; đổi thứ tự đáp án không tạo bằng chứng mới.</p><p>Điểm mạnh: tự đúng từ 80%. Cần ôn: dưới 60%, ưu tiên tỉ lệ thấp nhất, rồi phần có nhiều bằng chứng hơn. Mỗi kết luận cần ít nhất 5 lần tự thử ở 2 ngày. Đây là nhận xét theo quy tắc từ bài đã làm, không thay thế đánh giá của giáo viên.</p>
 ${report.rows.length?`<div class="math-scroll"><table class="table"><thead><tr><th>Kỹ năng</th><th>Tự đúng / tự thử</th><th>Ngày</th><th>Có hỗ trợ</th><th>Sửa đúng sau sai</th></tr></thead><tbody>${report.rows.map(row=>`<tr><td>${title(row)}</td><td>${row.correct}/${row.independent}</td><td>${row.days}</td><td>${row.assisted}</td><td>${row.corrected}</td></tr>`).join('')}</tbody></table></div>`:'<p>Chưa có câu phù hợp trong khoảng ngày này.</p>'}</details></section>`;
}
