// Hold one exclusive origin-wide writer lease for this page's lifetime.
// No lock API means read-only: revision checks alone are not atomic across tabs.
export async function acquireWriter(locks=globalThis.navigator?.locks){
 let release=()=>{},owned=false;
 if(!locks?.request)return {get owned(){return false},reason:'unsupported_lock',release};
 let ready;const acquired=new Promise(resolve=>ready=resolve);
 locks.request('vuontoan-v1-writer',{mode:'exclusive',ifAvailable:true},lock=>{
  if(!lock){ready(false);return}
  owned=true;ready(true);
  return new Promise(resolve=>{release=()=>{owned=false;resolve()}});
 }).catch(()=>ready(false));
 const ok=await acquired;
 return {get owned(){return owned},reason:ok?null:'other_writer',release:()=>release()};
}
