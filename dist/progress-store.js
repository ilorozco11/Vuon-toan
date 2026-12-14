import {validSession} from './session-validation.js';
import {KEY,CURRENT_VERSION,inspectStoredVersion} from './state.js';
import {prepareStorageCommit} from './storage-state.js';

const conflicts=new Set(['newer_version','corrupt','stale_tab','other_writer','unsupported_lock']);
const rejected=reason=>({ok:false,status:conflicts.has(reason)?'conflict':'error',reason});

// The only durable writer. Callers supply isolated candidates and publish UI changes
// only on "saved". Keep the exact last observed bytes, not merely their revision.
export class ProgressStore {
 #writer; #read; #write; #lastRaw=null; #loaded=false;
 constructor({writer,read=()=>localStorage.getItem(KEY),write=raw=>localStorage.setItem(KEY,raw)}){
  this.#writer=writer;this.#read=read;this.#write=write;
 }
 open(){
  if(this.#loaded)throw Error('ProgressStore already opened');
  const raw=this.#read();
  this.#lastRaw=raw;
  this.#loaded=true;
  return {raw,inspected:inspectStoredVersion(raw)};
 }
 matches(raw){return this.#loaded&&raw===this.#lastRaw}
 // Sharing must use the exact snapshot that survived a write, including
 // when another context changed storage before its storage event arrived.
 isCurrent(){
  if(!this.#loaded||this.#lastRaw===null||!this.#writer.owned)return false;
  try{return this.matches(this.#read())}catch{return false}
 }
 commit(candidate,{locked=false,reason='stale_tab',retry=false}={}){
  if(!this.#loaded)return rejected('read_error');
  if(!this.#writer.owned)return rejected(this.#writer.reason||'other_writer');
  let raw;
  try{raw=this.#read()}catch{return rejected('read_error')}
  // Only the original bytes unlock a retry. Reset/import never bypass this check.
  const resume=retry&&reason==='stale_tab'&&this.matches(raw);
  let prepared;
  try{
   if(candidate?.version!==CURRENT_VERSION)return rejected('invalid');
   prepared=prepareStorageCommit(candidate,raw,{
    writerOwned:true,lastRaw:this.#lastRaw,locked:locked&&!resume,reason
   });
   if(!prepared.ok)return {...rejected(prepared.reason),raw};
   // Validate the bytes that would actually be read on next boot. In particular
   // JSON drops undefined keys, and unsafe counters must never reach disk.
   const check=inspectStoredVersion(prepared.serialized);
   if(check.status!=='known'||!validSession(check.parsed.session,check.parsed))return rejected('invalid');
  }catch{return rejected('invalid')}
  try{this.#write(prepared.serialized)}catch{return rejected('quota')}
  this.#lastRaw=prepared.serialized;
  return {ok:true,status:'saved',reason:null,state:prepared.prepared};
 }
}

// The editor retains a stable object for its view/undo stacks, never a reference
// to committed state. Only editor-owned fields survive a rejected build. Math
// rewards earned elsewhere remain authoritative even while a draft is pending.
export class IslandDraft {
 #editor=null; #dirty=false;
 get dirty(){return this.#dirty}
 open(island){
  const copy=structuredClone(this.snapshot(island));
  if(this.#editor)Object.assign(this.#editor,copy);
  else this.#editor=copy;
  return this.#editor;
 }
 pending(){this.#dirty=true}
 saved(){this.#dirty=false}
 discard(){this.#editor=null;this.#dirty=false}
 snapshot(island){
  if(!this.#dirty)return island;
  const {worlds,activeWorldId}=this.#editor;
  return {...island,worlds,activeWorldId};
 }
}
