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
