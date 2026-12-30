'use strict';
(() => {
  const D = globalThis.DichNhanh;
  let site = location.hostname;
  try {
    const chain = location.ancestorOrigins;
    if (chain?.length) site = new URL(chain[chain.length-1]).hostname || site;
  } catch { /* An opaque top-level site has no hostname. */ }

  let settings, active = null, timer = 0, pointer = null;
  let utterance = null;
  const ready = chrome.storage.local.get(D.defaults).then(s=>{ settings=s; }).catch(()=>{});
  const enabled = () => settings?.enabled && !settings.blocked.includes(site) &&
    !settings.blocked.includes(location.hostname) && !!chrome.runtime?.id;
  function stopJob(item) {
    if (!item) return;
    item.controller?.abort();
  }
  function close() {
    clearTimeout(timer);
    if (!active) return;
    stopJob(active);
    active.ui.remove();
    active=null;
    if (utterance) {
      speechSynthesis.cancel();
      utterance=null;
    }
  }
  async function run(item) {
    if (active !== item || !enabled()) return;
    stopJob(item);
    const controller = new AbortController();
    const {signal} = controller;
    item.controller = controller;
    const cfg = {...item.lang,engine:settings.engine,reverse:!item.manual && settings.reverse,size:settings.size};
    const payload = {...cfg,text:item.text,hint:item.hint};
    item.ui.start(cfg);
    if (item.text.length > D.limit) {
      item.ui.finish({error:'Bạn hãy chọn tối đa 4.000 ký tự mỗi lần.', tooLong:true},cfg);
      return;
    }
    try {
      const data=await D.translate(payload,signal,text=>{ if(!signal.aborted) item.ui.loading(text); });
      if(signal.aborted || active!==item) return;
      item.detected=data.detected;
      item.effective=data.target||cfg.target;
      item.ui.finish(data,{...cfg,target:item.effective});
    } catch {
      if (!signal.aborted && active === item) {
        item.ui.finish({error:'Dịch Nhanh chưa phản hồi. Thử tải lại trang rồi bôi đen lần nữa.'},cfg);
      }
    }
  }

  function speak(item) {
    if (!('speechSynthesis' in window)) return item.ui.inform('Trình duyệt chưa hỗ trợ đọc văn bản.');
    const lang = item.detected;
    const available = speechSynthesis.getVoices().filter(v=>v.localService && D.normalize(v.lang)===lang);
    const voice = available.find(v=>v.default) || available[0];
    if (!voice) return item.ui.inform('Máy chưa có giọng đọc cục bộ cho ngôn ngữ gốc.');
    if (utterance) {
      speechSynthesis.cancel();
      utterance=null;
      item.ui.inform('');
      return;
    }
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      return item.ui.inform('Giọng đọc đang bận. Hãy thử lại sau.');
    }
    const phrase = new SpeechSynthesisUtterance(item.text);
    utterance=phrase;
    phrase.lang=voice.lang; phrase.voice=voice; phrase.rate=Number(settings.speed)||0.95;
    phrase.onend=phrase.onerror=evt=>{
      if (utterance!==phrase) return;
      utterance=null;
      item.ui.inform(evt.type==='error'?'Không phát được giọng đọc này.':'');
    };
    item.ui.inform('Đang đọc bản gốc. Bấm Nghe lần nữa để dừng.');
    speechSynthesis.speak(phrase);
  }

  const editable = el => el?.isContentEditable ||
    !!el?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="searchbox"], [role="combobox"], [data-dich-nhanh-ignore]');
  const elem = node => node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
  const inCard = e => active && e.composedPath().includes(active.ui.host);
  function readSelection() {
    if (document.designMode === 'on' || editable(document.activeElement)) return null;
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const first = elem(range.startContainer);
    const last = elem(range.endContainer);
    if (!first || !last || editable(first) || editable(last) ||
        first===active?.ui.host || last===active?.ui.host) return null;
    // Exclude selections that span an editor, even if neither endpoint is inside it.
    const parent = elem(range.commonAncestorContainer);
    if (parent && first !== last) {
      const inputs=parent.querySelectorAll('textarea,input,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[data-dich-nhanh-ignore]');
      for (const input of inputs) if (range.intersectsNode(input)) return null;
    }
    const text = selection.toString().trim();
    if (!text || !/\p{L}/u.test(text)) return null;
    const hint = D.normalize(first.closest('[lang]')?.getAttribute('lang'));
    const rects = Array.from(range.getClientRects()).filter(r=>
      r.width && r.height && r.right>0 && r.left<innerWidth && r.bottom>0 && r.top<innerHeight);
    if (!rects.length) return null;
    const backward=selection.focusNode===range.startContainer && selection.focusOffset===range.startOffset;
    const end=backward?rects[0]:rects[rects.length-1];
    const bounds=range.getBoundingClientRect();
    const anchor = {
      top: Math.max(0,bounds.top), bottom:Math.min(innerHeight,bounds.bottom),
      left:Math.max(0,end.left),right:Math.min(innerWidth,end.right)
    };
    if (anchor.bottom-anchor.top>innerHeight*0.6) {anchor.top=end.top; anchor.bottom=end.bottom;}
    return {text,hint,anchor};
  }
  async function show(expected) {
    await ready;
    if (!enabled() || document.hidden) return;
    const selected = readSelection();
    if (!selected || selected.text !== expected) return;
    close();
    const item = {...selected,lang:{source:settings.source,target:settings.target}};
    item.ui=D.card(selected.anchor,{
      close, retry:()=>run(item), speak:()=>speak(item),
      change:(field,value)=>{
        item.manual=true;
        item.lang=D.changePair({...item.lang,target:item.effective||item.lang.target},field,value);
        run(item);
      },
      switchEngine:()=>{
        const engine = settings.engine === 'local' ? 'google' : 'local';
        item.requestedOnline=engine==='google';
        chrome.storage.local.set({engine}).catch(()=>{
          item.requestedOnline=false;
          item.ui.inform('Không lưu được lựa chọn. Hãy tải lại trang.');
        });
      }
    });
    active=item;
    // Request local voices early, since some browsers populate them asynchronously.
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    run(item);
  }
  const schedule = (delay,explicit=false) => {
    clearTimeout(timer);
    // Pin the user's selection before waiting, so later script changes cannot replace it.
    if (settings && (!enabled() || (!explicit && settings.trigger==='manual'))) return;
    const sel=window.getSelection();
    if (!sel?.rangeCount || sel.isCollapsed) return;
    const expected=sel.toString().trim();
    if (expected) timer = setTimeout(async()=>{await ready;if (explicit||settings?.trigger!=='manual') show(expected);},delay);
  };
  window.addEventListener('pointerdown',e=>{
    if (!e.isTrusted || !e.isPrimary || inCard(e)) return;
    pointer=null;
    if (!active?.ui.pinned()) close();
    if (e.button!==0 || editable(e.composedPath()[0]) || e.altKey) return;
    pointer=e.pointerId;
  },true);
  window.addEventListener('pointerup',e=>{
    if (!e.isTrusted || e.pointerId!==pointer || inCard(e)) return;
    pointer=null;
    if (e.button===0 && !editable(e.composedPath()[0]) && !e.altKey) schedule(e.pointerType==='touch'?250:(settings?.delay??85));
  },true);
  window.addEventListener('pointercancel',()=>{pointer=null;},true);
  const selects = e => e.shiftKey && /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown)$/.test(e.key)
    || (e.ctrlKey || e.metaKey) && e.code==='KeyA';
  window.addEventListener('keydown',e=>{
    if (!e.isTrusted) return;
    if (e.key==='Escape') {close(); return;}
    if (inCard(e) || editable(e.composedPath()[0])) return;
    if (selects(e)) close();
    else if (active && /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(e.key)) close();
  },true);
  window.addEventListener('keyup',e=>{
    if (e.isTrusted && selects(e) && !inCard(e) && !editable(e.composedPath()[0])) schedule(145);
  },true);
  window.addEventListener('scroll',e=>{
    if (active && !active.ui.pinned() && !inCard(e)) close();
  },{passive:true,capture:true});
  window.addEventListener('resize',()=>active?.ui.place(),{passive:true});
  window.addEventListener('pagehide',close,true);
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area!=='local' || !settings) return;
    for (const [key,change] of Object.entries(changes)) {
      if (Object.hasOwn(D.defaults,key)) settings[key]=change.newValue??D.defaults[key];
    }
    if (!enabled() || document.hidden) {close(); D.flush();return;}
    if (!active) return;
    // A switch in another tab must never send text previously selected in this one.
    if (changes.engine && settings.engine === 'google' && !active.requestedOnline) {
      close();
      return;
    }
    active.requestedOnline=false;
    if (changes.source || changes.target || changes.reverse) {
      active.lang={source:settings.source,target:settings.target};active.manual=false;
    }
    if (changes.size) active.ui.resize(settings.size);
    if (changes.engine || changes.source || changes.target || changes.reverse) run(active);
  });
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if (msg?.op==='selected' && sender.id===chrome.runtime.id && document.hasFocus()) {
      schedule(0,true); reply({ok:true}); return;
    }
    if (msg?.op==='site' && sender.id===chrome.runtime.id) reply({site});
  });
})();
