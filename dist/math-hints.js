export function specificRegroupHint(a,b,isSubtract,wrongVal){
  if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(wrongVal))return null;
  if(!isSubtract){const expected=a+b,carryOnes=a%10+b%10>=10,carryTens=Math.floor(a/10)%10+Math.floor(b/10)%10+(carryOnes?1:0)>=10;if(carryOnes&&wrongVal===expected-10)return 'Hàng đơn vị đã đủ 10. Bé kiểm tra xem mình đã nhớ thêm 1 chục chưa nhé!';if(carryTens&&wrongVal===expected-100)return 'Hàng chục đã đủ 10 chục. Bé kiểm tra xem mình đã nhớ thêm 1 trăm chưa nhé!';return null}
  const expected=a-b,borrowTens=a%10<b%10,borrowHundreds=Math.floor(a/10)%10-(borrowTens?1:0)<Math.floor(b/10)%10;if(borrowTens&&wrongVal===expected+10)return 'Hàng đơn vị đã mượn 1 chục. Bé nhớ giảm hàng chục đi 1 trước khi trừ tiếp nhé!';if(borrowHundreds&&wrongVal===expected+100)return 'Hàng chục đã mượn 1 trăm. Bé nhớ giảm hàng trăm đi 1 trước khi trừ tiếp nhé!';return null;
}

export function regroupHintFor(question,selected){const model=question?.model||question?.data;if(!model||!['add','sub'].includes(model.op))return null;return specificRegroupHint(Number(model.a),Number(model.b),model.op==='sub',Number(selected))}
