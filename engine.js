'use strict';
(() => {
  const D=globalThis.DichNhanh;
  // Private to a document. Do not persist selections, including translated PDF text.
  const cache = new Map();
  const pairKey = c => [c.engine,c.source,c.target,!!c.reverse,c.hint||''].join('/');
  D.flush = ()=>cache.clear();
  let serial=0;
  async function online(payload,signal) {
    if (D.google) { // Only in the dedicated PDF tab, after the user selects online mode.
      const cancel = AbortSignal.any([signal,AbortSignal.timeout(25000)]);
      try { return await D.google(payload,cancel); }
      catch(e){signal.throwIfAborted();return {error:D.googleMessage(cancel.aborted?'timeout':e.message)};}
    }
    const id=++serial;
    const stop=()=>chrome.runtime.sendMessage({op:'cancel',id}).catch(()=>{});
    signal.addEventListener('abort',stop,{once:true});
    try { return await chrome.runtime.sendMessage({op:'translate',id,...payload}); }
    finally {signal.removeEventListener('abort',stop);}
  }
  D.translate=async (cfg,signal,progress=()=>{})=>{
    signal.throwIfAborted();
    const text=cfg.text.trim().normalize('NFC');
    const key=pairKey(cfg)+'\n'+text;
    if(cache.has(key)){
      const hit=cache.get(key);
      if (Date.now()-hit.at < 600000) return {...hit.response};
      cache.delete(key);
    }
    let source=cfg.source,target=cfg.target;
    const direction=cfg.reverse && source==='auto' && ['en','vi'].includes(target);
    const opposite=lang=>lang==='en'?'vi':'en';
    let data;
    if(cfg.engine==='google'){
      data=await online({text,source,target},signal);
      signal.throwIfAborted();
      if (direction && data?.detected===target && !data.error) {
        source=target;target=opposite(target);
        data=await online({text,source,target},signal);
      }
    } else {
      if(source==='auto'){
        source=await D.detect(text,cfg.hint||'',signal);
        signal.throwIfAborted();
        if(direction && source===target) target=opposite(target);
      }
      data=await D.local({text,source,target},signal,progress);
    }
    signal.throwIfAborted();
    if(!data)throw Error('empty');
    const response={...data,target,detected:source==='auto'?data.detected:source};
    if(!response.error && response.value && text.length<=D.limit) {
      if (cache.size>=80) cache.delete(cache.keys().next().value);
      cache.set(key,{response,at:Date.now()});
    }
    return {...response};
  };
})();
