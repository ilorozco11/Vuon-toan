// One answer policy for lessons, games, repairs and saved sessions.
export const QUESTION_POLICY=1;
const shuffled=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export function choiceQuestion(q,level=q.level||1){
 const count=level===1||q.model?.op==='term'?3:4,answer=String(q.answer);
 let others=[...new Set((q.choices||[]).map(String))].filter(a=>a!==answer);
 if(/^\d+$/.test(answer)&&others.length<count-1){for(const d of shuffled([-10,-2,-1,1,2,10])){const n=Number(answer)+d;if(n>=0&&!others.includes(String(n)))others.push(String(n))}}
 // Retain the common forgotten carry/borrow mistake as a *real* option:
 // selecting it can now trigger the focused explanation, not a generic retry.
 const model=q.model||q.data,sub=model?.op==='sub',add=model?.op==='add';
 const regroup=add&&model.a%10+model.b%10>=10?-10:sub&&model.a%10<model.b%10?10:0;
 const slip=String(Number(answer)+regroup);
 const distractors=shuffled(others);
 if(regroup&&Number(slip)>=0&&Number(slip)<=1000&&/^((add|sub)(1|2|1000))$/.test(q.skill)){
  const existing=distractors.indexOf(slip);if(existing!==-1)distractors.splice(existing,1);
  distractors.unshift(slip);
 }
 const choices=shuffled([answer,...distractors.slice(0,count-1)]);
 return {...q,type:q.type==='input'?'choice':q.type,answer,choices,level,policyVersion:QUESTION_POLICY};
}
export function minimumLevel(q){
 if(q.minLevel)return q.minLevel;
 if(q.model&&['missingAdd','sequence','sum3','addSubtract'].includes(q.model.op))return 3;
 if(q.family==='ten'&&[2,3,5].includes(q.data?.mode))return 3;
 if(q.family==='shape'&&(q.data?.mode===2||q.data?.start>0))return 3;
 if(q.family==='time'&&q.data?.startHour)return 3;
 if(/□|Ô bí mật|ô vuông|quy luật|rồi lùi|rồi lấy|Sau 30 phút|Hai đầu đoạn.*vạch [1-9]|3 đoạn|Ba đoạn|kết thúc lúc|Bé học từ|Sau .*giờ/.test(q.prompt||''))return 3;
 if(q.family==='time'&&(q.data?.m===30||q.data?.mode>3))return 2;
 if(q.family==='shop'&&q.data?.mode>=2)return 2;
 if(q.family==='ten'&&q.data?.mode===1)return 2;
 return 1;
}
