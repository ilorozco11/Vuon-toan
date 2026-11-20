import {CURRENT_VERSION,inspectStoredVersion} from './state.js';
// Pure prepare phase. The caller owns the writer lease and commits serialized exactly once.
export function prepareStorageCommit(candidate,raw,{writerOwned,lastRaw,locked=false,reason='stale_tab',allowReplace=false,allowClearCorrupt=false}={}){
 if(!writerOwned)return {ok:false,reason:'other_writer'};
 if(locked&&!allowReplace)return {ok:false,reason};
 const inspected=inspectStoredVersion(raw);
 if(inspected.status==='newer')return {ok:false,reason:'newer_version'};
 if(inspected.status==='corrupt'&&!allowClearCorrupt)return {ok:false,reason:'corrupt'};
 if(!allowReplace&&raw!==lastRaw)return {ok:false,reason:'stale_tab'};
 const diskRevision=inspected.status==='known'?inspected.parsed.storageRevision||0:0;
 const prepared={...candidate,version:CURRENT_VERSION,storageRevision:Math.max(candidate.storageRevision||0,diskRevision)+1};
 return {ok:true,prepared,serialized:JSON.stringify(prepared)};
}
