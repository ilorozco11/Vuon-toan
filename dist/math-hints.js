export function specificRegroupHint(a,b,isSubtract,wrongVal){
  if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(wrongVal))return null;
  if(!isSubtract){const expected=a+b,carryOnes=a%10+b%10>=10,carryTens=Math.floor(a/10)%10+Math.floor(b/10)%10+(carryOnes?1:0)>=10;if(carryOnes&&wrongVal===expected-10)return 'Hàng đơn vị đã đủ 10. Bé kiểm tra xem mình đã nhớ thêm 1 chục chưa nhé!';if(carryTens&&wrongVal===expected-100)return 'Hàng chục đã đủ 10 chục. Bé kiểm tra xem mình đã nhớ thêm 1 trăm chưa nhé!';return null}
  const expected=a-b,borrowTens=a%10<b%10,borrowHundreds=Math.floor(a/10)%10-(borrowTens?1:0)<Math.floor(b/10)%10;if(borrowTens&&wrongVal===expected+10)return 'Hàng đơn vị đã mượn 1 chục. Bé nhớ giảm hàng chục đi 1 trước khi trừ tiếp nhé!';if(borrowHundreds&&wrongVal===expected+100)return 'Hàng chục đã mượn 1 trăm. Bé nhớ giảm hàng trăm đi 1 trước khi trừ tiếp nhé!';return null;
}

export function regroupHintFor(question,selected){const model=question?.model||question?.data;if(!model||!['add','sub'].includes(model.op))return null;return specificRegroupHint(Number(model.a),Number(model.b),model.op==='sub',Number(selected))}

// Match the exact v16 stems, including resumed questions created before this change.
// Never turn an unrelated “number” exercise into a place-value exercise.
function placeValueSteps(question) {
  if (question?.skill !== 'number' || question.hints) return null;
  const parts = /^([1-9]) chục và (\d) đơn vị tạo thành số nào\?$/.exec(question.prompt);
  if (parts) {
    const [, tens, ones] = parts;
    return [
      `Hình dung ${tens} bó que, mỗi bó 10 que, và ${ones} que rời. Đếm các bó trước nhé.`,
      `${tens} chục là ${tens}0. Thêm ${ones} đơn vị: ${tens}0 + ${ones} = ?`,
      `Viết ${tens} ở hàng chục, rồi viết ${ones} ở hàng đơn vị bên phải. Bé ghép được số nào?`
    ];
  }
  const digit = /^Số ([1-9])(\d) có chữ số hàng (chục|đơn vị) là mấy\?$/.exec(question.prompt);
  if (!digit) return null;
  const [, tens, ones, place] = digit;
  const side = place === 'chục' ? 'bên trái' : 'bên phải';
  return [
    `Trong số có hai chữ số, chữ số hàng ${place} đứng ${side}.`,
    `Tách ${tens}${ones} thành ${tens}0 + ${ones}. Chỉ vào chữ số ${side} của ${tens}${ones} nhé.`
  ];
}

export function placeValueHint(question, level = 1) {
  return placeValueSteps(question)?.[Math.max(0, level-1)] ?? null;
}

// Both the hint button and the first retry consume the same sequence. Older
// v16 sessions may have counted repeated taps beyond the last available step.
export function nextPlaceValueStep(question, shown = 0) {
  const steps = placeValueSteps(question);
  if (!steps) return null;
  const current = Number.isSafeInteger(shown) && shown > 0 ? shown : 0;
  return {level:Math.min(current+1, steps.length), exhausted:current >= steps.length};
}
