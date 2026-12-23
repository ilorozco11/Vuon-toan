import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanMathSpeech,vietnameseVoice,speakPrompt,stopSpeech} from '../dist/speech.js';

test('math speech cleans operators, time, units, blanks and emoji',()=>{
 const cases=[
  ['42 − 7 = ?','42 trừ 7 bằng'],['42 - 7','42 trừ 7'],['9 + 8','9 cộng 8'],['2 × 5','2 nhân 5'],['2 x 5','2 nhân 5'],['20 : 5','20 chia 5'],['8:30','8 giờ 30 phút'],['12:00','12 giờ 00 phút'],['15 cm','15 xen-ti-mét'],['2 kg','2 ki-lô-gam'],['500 l','500 lít'],['3 dm','3 đề-xi-mét'],['4 km','4 ki-lô-mét'],['8 mm','8 mi-li-mét'],['7 m','7 mét'],['□ + 2','ô trống cộng 2'],['🌷 3 + 4 🥕','3 cộng 4'],['5 … 8','5 8']
 ];
 for(const [input,expected] of cases)assert.equal(cleanMathSpeech(input),expected,input);
 for(let n=1;n<=32;n++)assert.equal(cleanMathSpeech(`🌟 ${n} + ${n} = □`),`${n} cộng ${n} bằng ô trống`);
});

test('speech selects Vietnamese voice, cancels queue and stays unavailable safely',()=>{
 const vi={lang:'vi-VN'},en={lang:'en-US'},spoken=[];
 const synth={cancelled:0,getVoices:()=>[en,vi],cancel(){this.cancelled++},speak(x){spoken.push(x)}};
 class Utterance{constructor(text){this.text=text}}
 assert.equal(vietnameseVoice(synth),vi);
 assert.equal(speakPrompt('2 × 5',{synth,Utterance}),true);
 assert.equal(spoken[0].text,'2 nhân 5');assert.equal(spoken[0].voice,vi);assert.equal(synth.cancelled,1);
 stopSpeech(synth);assert.equal(synth.cancelled,2);
 assert.equal(speakPrompt('2 + 2',{synth:{getVoices:()=>[]},Utterance}),false);
});

test('division with two digits is not time; money and blanks read without a solution',()=>{
 assert.equal(cleanMathSpeech('20:10 = □'),'20 chia 10 bằng ô trống');
 assert.equal(cleanMathSpeech('12:30',{context:'division'}),'12 chia 30');
 assert.equal(cleanMathSpeech('Lúc 8:15, bé đọc sách.',{context:'time'}),'Lúc 8 giờ 15 phút, bé đọc sách.');
 assert.equal(cleanMathSpeech('1.000 đ + 2.000 đồng = □'),'1000 đồng cộng 2000 đồng bằng ô trống');
});
test('speech controls handle late voices, stop/end/error and unmount without autoplay',async()=>{
 const {bindSpeechButton}=await import('../dist/speech.js');const {parseHTML}=await import('linkedom');
 const {document}=parseHTML('<button>🔊 Nghe đề</button>'),button=document.querySelector('button');
 let voices=[],listener,spoken=[];const synth={getVoices:()=>voices,cancel(){},speak:u=>spoken.push(u),addEventListener:(name,f)=>listener=f,removeEventListener:(name,f)=>{assert.equal(f,listener);listener=null}};
 class Utterance{constructor(text){this.text=text}}
 const dispose=bindSpeechButton(button,'2 × 4 = □',{synth,Utterance});assert.equal(button.disabled,true);assert.equal(spoken.length,0);
 voices=[{lang:'vi-VN'}];listener();assert.equal(button.disabled,false);assert.equal(spoken.length,0);
 button.click();assert.equal(spoken.length,1);assert.equal(spoken[0].text,'2 nhân 4 bằng ô trống');assert.match(button.textContent,/Dừng/);
 button.click();assert.match(button.textContent,/Nghe/);button.click();spoken.at(-1).onend();assert.match(button.textContent,/Nghe/);
 button.click();spoken.at(-1).onerror();assert.match(button.textContent,/Nghe/);dispose();assert.equal(listener,null);assert.equal(button.onclick,null);
});

test('24-hour clock faces never read padded or evening times as division',()=>{
 const times='Đồng hồ 08:30, 15:15, 20:00 và 4:30.';
 assert.equal(cleanMathSpeech(times),'Đồng hồ 8 giờ 30 phút, 15 giờ 15 phút, 20 giờ 00 phút và 4 giờ 30 phút.');
 for(let h=0;h<24;h++)for(const m of ['00','15','30']){
   const t=String(h).padStart(2,'0')+':'+m;
   assert.equal(cleanMathSpeech(t,{context:'time'}),h+' giờ '+m+' phút');
 }
 assert.equal(cleanMathSpeech('10 : 2 = 5'),'10 chia 2 bằng 5');
 assert.equal(cleanMathSpeech('20:10 = 2'),'20 chia 10 bằng 2');
});

test('compact chains read every operator without changing explicit clock or division context',()=>{
 const cases=[
  ['2+3+4','2 cộng 3 cộng 4'],
  ['8−3−2','8 trừ 3 trừ 2'],
  ['9-3-1','9 trừ 3 trừ 1'],
  ['2×3×4','2 nhân 3 nhân 4'],
  ['4x2x3','4 nhân 2 nhân 3'],
  ['24:6:2','24 chia 6 chia 2','division'],
  ['2+2+2 = 2 × 3 = 6.','2 cộng 2 cộng 2 bằng 2 nhân 3 bằng 6.'],
  ['2+3−1×2:4 = □','2 cộng 3 trừ 1 nhân 2 chia 4 bằng ô trống'],
  ['13:15','13 giờ 15 phút'],
  ['00:30','0 giờ 30 phút'],
  ['12:30','12 chia 30','division'],
  ['Bé đọc sách lúc 13:15.','Bé đọc sách lúc 13 giờ 15 phút.','time'],
 ];
 for(const [input,expected,context] of cases)assert.equal(cleanMathSpeech(input,{context}),expected,input);
});
