// DOM unit tests model one tab. Real contention is covered in storage-browser.py.
// An unresolved promise does not keep Node alive; no global timers are installed.
Object.defineProperty(globalThis.navigator,'locks',{configurable:true,value:{request:async(name,options,callback)=>callback({name,mode:'exclusive'})}});
