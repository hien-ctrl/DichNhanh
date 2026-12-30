'use strict';
(async () => {
  const D=globalThis.DichNhanh;
  const get = id=>document.getElementById(id);
  const source=get('source'),target=get('target'),state=get('state'),ask=get('ask');
  const buttons=[...document.querySelectorAll('[data-engine]')];
  const cfg=await chrome.storage.local.get(D.defaults);
  let hostname='';
  D.fill(source,true); D.fill(target,false);
  function render() {
    const allowed=!cfg.blocked.includes(hostname);
    const on=cfg.enabled && allowed;
    get('enabled').checked=cfg.enabled;
    get('enabled').disabled=false;
    state.textContent=!cfg.enabled?'Đã tạm dừng':allowed?'Tự dịch khi bôi đen':'Đã tắt trên trang này';
    state.classList.toggle('paused',!on);
    source.value=cfg.source; target.value=cfg.target;
    get('swap').title=cfg.source==='auto'?'Đảo với '+D.names[cfg.target==='vi'?'en':'vi']:'Đảo chiều dịch';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.engine===cfg.engine)));
    get('privacy').textContent=cfg.engine==='local' ?
      'Văn bản được dịch trong trình duyệt. Lần đầu có thể cần tải gói ngôn ngữ. Nếu máy chưa hỗ trợ, hãy chọn Google Dịch.' :
      'Các đoạn bạn bôi đen trên trang được bật sẽ được gửi đến Google để dịch. Tiện ích không lưu lịch sử.';
    get('siteRow').hidden=!hostname;
    get('hostname').textContent=hostname;
    get('hostname').title=hostname;
    get('site').checked=allowed;
  }
  function notice(text) {
    get('notice').textContent=text; get('notice').hidden=!text;
  }
  async function save(patch) {
    ask.hidden=true;
    try {
      await chrome.storage.local.set(patch);
      Object.assign(cfg,patch);
    } catch { notice('Không lưu được cài đặt. Hãy mở lại tiện ích.'); }
    render();
  }
  for (const el of [source,target]) {
    el.addEventListener('change',()=>save(D.changePair(cfg,el.id,el.value)));
  }
  get('swap').addEventListener('click',()=>{
    const next=cfg.source==='auto'?(cfg.target==='vi'?'en':'vi'):cfg.source;
    save({source:cfg.target,target:next});
  });
  get('enabled').addEventListener('change',e=>save({enabled:e.target.checked}));
  get('site').addEventListener('change',e=>{
    if (!hostname) return;
    const kept=cfg.blocked.filter(h=>h!==hostname);
    save({blocked:e.target.checked?kept:[...kept,hostname]});
  });
  buttons.forEach(b=>b.addEventListener('click',()=>{
    if (b.dataset.engine==='google' && cfg.engine!=='google') ask.hidden=false;
    else save({engine:b.dataset.engine});
  }));
  get('agree').addEventListener('click',()=>save({engine:'google'}));
  get('cancel').addEventListener('click',()=>{ask.hidden=true;});
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area!=='local') return;
    for (const [key,change] of Object.entries(changes)) {
      if (Object.hasOwn(D.defaults,key)) cfg[key]=change.newValue??D.defaults[key];
    }
    render();
  });
  render();
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const answer=await chrome.tabs.sendMessage(tab.id,{op:'site'},{frameId:0});
    hostname=answer.site;
    render();
  } catch {
    notice('Hãy tải lại trang web sau khi cài. Trang nội bộ của trình duyệt và một số trình đọc PDF không hỗ trợ tiện ích.');
  }
})();
