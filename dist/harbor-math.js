import {shiftDay,validDay} from './learning-history.js';

export const shapeName = {circle:'Hình tròn',square:'Hình vuông',triangle:'Hình tam giác',rectangle:'Hình chữ nhật'};
export const initialAnswer = spec => {
  if (spec.kind==='bins') return spec.labels.map(()=>[]);
  if (spec.kind==='clock') return [12,0];
  return null;
};

export function validHarborAnswer(spec,answer) {
  switch (spec.kind) {
    case 'bins': {
      if (!Array.isArray(answer) || answer.length!==spec.labels.length || !answer.every(Array.isArray)) return false;
      const ids=answer.flat();
      return new Set(ids).size===ids.length && ids.every(i=>Number.isInteger(i)&&i>=0&&i<spec.values.length);
    }
    case 'clock':
      return Array.isArray(answer)&&answer.length===2&&answer.every(Number.isInteger)&&answer[0]>=1&&answer[0]<=12&&answer[1]>=0&&answer[1]<60&&answer[1]%5===0;
    case 'calendar': {
      if (answer===null) return true;
      if (!validDay(answer)) return false;
      const monthIndex=day=>Number(day.slice(0,4))*12+Number(day.slice(5,7));
      const offset=monthIndex(answer)-monthIndex(spec.start);
      return offset>=-1&&offset<=2;
    }
    case 'choice':
    case 'chart':
      return answer===null||spec.labels.includes(answer);
    case 'line':
    case 'ruler':
      return answer===null||Number.isInteger(answer)&&answer>=spec.start&&answer<spec.start+spec.step*spec.count&&(answer-spec.start)%spec.step===0;
    case 'amount':
      return answer===null||typeof answer==='string'&&/^\d{0,4}$/.test(answer);
    default:
      return false;
  }
}

export function checkHarborAnswer(spec,answer) {
  if (answer===null||!validHarborAnswer(spec,answer)) return false;
  switch (spec.kind) {
    case 'bins': {
      const placed=answer.flat();
      const groups=answer.map(group=>group.map(i=>spec.values[i]));
      if (spec.all&&placed.length!==spec.values.length) return false;
      if (spec.totals) return groups.every((group,i)=>group.reduce((sum,n)=>sum+n,0)===spec.totals[i]);
      if (spec.order) return groups[0].every((value,i,group)=>i===0||group[i-1]<value);
      if (spec.groupSizes) {
        const size=groups.find(group=>group.length)?.length;
        return spec.groupSizes.includes(size)&&groups.every(group=>!group.length||group.length===size);
      }
      if (spec.category) return groups.every((group,i)=>group.every(value=>Math.floor(value/spec.category)===i+1));
      if (spec.shapes) return placed.length===spec.shapes.length&&groups[0].every(shape=>spec.shapes.includes(shape));
      return false;
    }
    case 'clock':
      return answer[0]===spec.hour&&answer[1]===spec.minute;
    case 'calendar':
      return answer===shiftDay(spec.start,spec.days);
    case 'chart':
      return answer===spec.labels[spec.answer];
    case 'amount':
      return answer!==''&&Number(answer)===spec.answer;
    default:
      return answer===spec.answer;
  }
}

export function moveHarborPiece(answer,piece,target) {
  return answer.map((group,i)=>{
    if (i===target&&group.includes(piece)) return [...group];
    const retained=group.filter(id=>id!==piece);
    return i===target?[...retained,piece]:retained;
  });
}

export function harborHint(spec) {
  if (spec.theme==='pipe') return 'Cộng chiều dài từng đoạn trên mỗi tuyến. Nếu còn khe hở, nước dừng ở đầu ống cuối cùng.';
  if (spec.theme==='money') return 'Cộng giá trị các tờ tiền trong khay rồi so với số tiền cần trả.';
  if (spec.kind==='calendar') return 'Bắt đầu đếm từ ngày kế tiếp. Qua ô cuối tháng thì lật sang tháng mới và đếm tiếp.';
  if (spec.kind==='clock') return 'Kim ngắn chỉ giờ. Mỗi số trên mặt đồng hồ cách nhau 5 phút với kim dài.';
  if (spec.kind==='bins') return 'Chọn một món rồi chọn chỗ đặt. Kiểm tra từng nhóm trước khi bấm Xong.';
  if (spec.kind==='chart') return 'So số ô trên từng hàng của biểu đồ.';
  if (spec.kind==='line'||spec.kind==='ruler') return 'Đọc số dưới mỗi vạch và nhìn khoảng cách giữa hai vạch liền nhau.';
  return 'Đọc lại dữ kiện. Đếm hoặc tính từng phần rồi kiểm tra kết quả.';
}
