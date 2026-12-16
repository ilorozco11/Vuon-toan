const EMOJI=/[\p{Extended_Pictographic}\uFE0F]/gu;
const UNITS={mm:'mi-li-mét',cm:'xen-ti-mét',dm:'đề-xi-mét',km:'ki-lô-mét',kg:'ki-lô-gam',m:'mét',l:'lít'};

export function cleanMathSpeech(input,{context='auto'}={}){
  let text=String(input||'').replace(EMOJI,' ').replace(/\s+/g,' ').trim();
  if(context==='time'||context==='auto'&&(/(?:giờ|đồng hồ|kim)/i.test(text)||/^\d{1,2}:\d{2}$/.test(text)))text=text.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g,(_,h,m)=>Number(h)+' giờ '+m+' phút');
  text=text.replace(/(\d)\s*[−-]\s*(\d)/g,'$1 trừ $2')
    .replace(/(\d)\s*\+\s*(\d)/g,'$1 cộng $2')
    .replace(/(\d)\s*[×x]\s*(\d)/gi,'$1 nhân $2')
    .replace(/(\d)\s*:\s*(\d)/g,'$1 chia $2')
    .replace(/\s+\+\s+/g,' cộng ').replace(/\s+[−-]\s+/g,' trừ ').replace(/\s+[×x]\s+/gi,' nhân ').replace(/\s+:\s+/g,' chia ')
    .replace(/=/g,' bằng ').replace(/□/g,' ô trống ').replace(/\?/g,' ')
    .replace(/…/g,' ');
  text=text.replace(/(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|km|kg|m|l)\b/gi,(_,n,u)=>`${n} ${UNITS[u.toLowerCase()]}`);
  text=text.replace(/(\d{1,3}(?:\.\d{3})+)(?=\s*(?:đồng|đ(?![a-zà-ỹ])))/gi,n=>n.replaceAll('.','')).replace(/(\d)\s*đ(?![a-zà-ỹ])/gi,'$1 đồng');
  return text.replace(/\s+/g,' ').trim();
}

export function vietnameseVoice(synth=globalThis.speechSynthesis){
  return synth?.getVoices?.().find(v=>String(v.lang).toLowerCase().startsWith('vi'))||null;
}

export function canSpeakVietnamese(synth=globalThis.speechSynthesis){return !!vietnameseVoice(synth)}

const resetters=new Set();
export function stopSpeech(synth=globalThis.speechSynthesis){try{synth?.cancel?.()}catch{}for(const reset of resetters)reset()}

export function speakPrompt(text,{synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,onBoundary,onEnd,onError,context='auto'}={}){
  const voice=vietnameseVoice(synth);if(!voice||!Utterance)return false;
  stopSpeech(synth);const utterance=new Utterance(cleanMathSpeech(text,{context}));utterance.lang='vi-VN';utterance.voice=voice;
  if(typeof onBoundary==='function')utterance.onboundary=onBoundary;
  utterance.onend=onEnd;utterance.onerror=onError;
  try{synth.speak(utterance);return true}catch{onError?.();return false}
}

// Each mounted button subscribes to late-loaded voices; disposal removes its listener.
export function bindSpeechButton(button,text,{synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,context='auto'}={}){
 let speaking=false,disposed=false;
 const label=button.textContent;
 function update(){if(disposed)return;const available=!!Utterance&&canSpeakVietnamese(synth);button.disabled=!available;button.textContent=!available?'Chưa có giọng tiếng Việt trên thiết bị':speaking?'■ Dừng đọc':label;button.setAttribute('aria-pressed',String(speaking));}
 function reset(){speaking=false;update()}
 resetters.add(reset);synth?.addEventListener?.('voiceschanged',update);update();
 button.onclick=()=>{
  if(speaking){stopSpeech(synth);return}
  stopSpeech(synth);
  speaking=true;
  if(!speakPrompt(text,{synth,Utterance,context,onEnd:reset,onError:reset})){reset();return}
  // speakPrompt cancels any queued speech; restore this button's active state afterwards.
  speaking=true;update();
 };
 return ()=>{disposed=true;resetters.delete(reset);synth?.removeEventListener?.('voiceschanged',update);button.onclick=null};
}
