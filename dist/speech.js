const EMOJI=/[\p{Extended_Pictographic}\uFE0F]/gu;
const UNITS={mm:'mi-li-mét',cm:'xen-ti-mét',dm:'đề-xi-mét',km:'ki-lô-mét',kg:'ki-lô-gam',m:'mét',l:'lít'};

export function cleanMathSpeech(input){
  let text=String(input||'').replace(EMOJI,' ').replace(/\s+/g,' ').trim();
  text=text.replace(/(\d{1,2}):(\d{2})(?!\s*\d)/g,'$1 giờ $2 phút');
  text=text.replace(/(\d)\s*[−-]\s*(\d)/g,'$1 trừ $2')
    .replace(/(\d)\s*\+\s*(\d)/g,'$1 cộng $2')
    .replace(/(\d)\s*[×x]\s*(\d)/gi,'$1 nhân $2')
    .replace(/(\d)\s*:\s*(\d)/g,'$1 chia $2')
    .replace(/\s+\+\s+/g,' cộng ').replace(/\s+[−-]\s+/g,' trừ ').replace(/\s+[×x]\s+/gi,' nhân ').replace(/\s+:\s+/g,' chia ')
    .replace(/=/g,' bằng ').replace(/□/g,' ô trống ').replace(/\?/g,' ')
    .replace(/…/g,' ');
  text=text.replace(/(\d+(?:[.,]\d+)?)\s*(mm|cm|dm|km|kg|m|l)\b/gi,(_,n,u)=>`${n} ${UNITS[u.toLowerCase()]}`);
  return text.replace(/\s+/g,' ').trim();
}

export function vietnameseVoice(synth=globalThis.speechSynthesis){
  return synth?.getVoices?.().find(v=>String(v.lang).toLowerCase().startsWith('vi'))||null;
}

export function canSpeakVietnamese(synth=globalThis.speechSynthesis){return !!vietnameseVoice(synth)}

export function stopSpeech(synth=globalThis.speechSynthesis){try{synth?.cancel?.()}catch{}}

export function speakPrompt(text,{synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,onBoundary}={}){
  const voice=vietnameseVoice(synth);if(!voice||!Utterance)return false;
  stopSpeech(synth);const utterance=new Utterance(cleanMathSpeech(text));utterance.lang='vi-VN';utterance.voice=voice;
  if(typeof onBoundary==='function')utterance.onboundary=onBoundary;
  synth.speak(utterance);return true;
}
