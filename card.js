'use strict';
(() => {
  const D = globalThis.DichNhanh;
  const css = `
    * {box-sizing:border-box; font:inherit; letter-spacing:normal; text-align:left}
    [hidden] {display:none!important}
    article {
      --paper:#fff; --ink:#18243d; --soft:#f2f5fa; --text:#586781; --line:#e1e7f0;
      --accent:#344fcd; --wash:#eef2ff; --muted:#76839b;
      color:var(--ink); background:var(--paper); border-radius:15px; border:1px solid var(--line);
      box-shadow:0 10px 36px #17285126,0 2px 6px #1728510d;
      font:14px/1.5 "Segoe UI",system-ui,sans-serif; width:min(396px, calc(100vw - 20px));
      max-height:calc(100vh - 20px); overflow:auto; overscroll-behavior:contain; color-scheme:light;
      direction:ltr; white-space:normal; word-break:normal; text-transform:none;
    }
    header,footer,.row,button,.actions {display:flex;align-items:center;gap:6px}
    header {padding:8px;gap:3px; border-bottom:1px solid var(--line)}
    select, button {background:transparent;color:inherit;border:0;cursor:pointer;padding:5px 7px;
      border-radius:8px;font-size:12px;font-weight:600;min-width:0;margin:0;line-height:1.5}
    select {flex:1;width:0; color:var(--text);padding:5px 1px;text-overflow:ellipsis}
    option {color:var(--ink);background:var(--paper)}
    select.target {color:var(--accent)}
    button {white-space:nowrap;color:var(--text);justify-content:center; min-height:30px}
    button:hover,select:hover {background:var(--soft);color:var(--accent)}
    button:focus-visible,select:focus-visible {outline:2px solid var(--accent)}
    button:active {transform:scale(.97)}
    svg {display:block;flex:none;width:16px;height:16px;stroke:currentColor;stroke-width:1.9;fill:none;
      stroke-linecap:round;stroke-linejoin:round;color:inherit}
    header>svg {color:var(--muted);width:14px}
    section {padding:14px 16px; max-height:min(290px,50vh); overflow:auto; overscroll-behavior:contain}
    .grip {cursor:grab; touch-action:none; user-select:none; padding:0 4px; color:var(--muted); font-size:17px}
    .grip:active {cursor:grabbing}
    .pin[aria-pressed=true] {color:var(--accent);background:var(--wash)}
    .result {font-size:17px; font-weight:500; line-height:1.49;white-space:pre-wrap;
      overflow-wrap:anywhere;text-align:start; user-select:text; cursor:text}
    .note,.status,.details {font-size:12.5px;color:var(--text);line-height:1.55}
    .note {margin-top:6px;color:var(--accent)}
    .status {font-size:14px}
    .loading:before {content:""; display:inline-block; width:11px; height:11px; border-radius:50%;
      border:2px solid var(--line); border-right-color:var(--accent); margin-right:9px;vertical-align:-2px;
      animation:turn 1s linear infinite}
    @keyframes turn {to {transform:rotate(360deg)}}
    @media (prefers-reduced-motion:reduce){.loading:before{animation:none}}
    footer {justify-content:space-between; padding:0 9px 9px;flex-wrap:wrap}
    .actions {gap:2px; margin-left:auto}
    .primary {background:var(--wash);color:var(--accent); padding:6px 10px}
    .primary:hover {background:var(--accent);color:var(--paper)}
    .engine {font-size:11.5px;font-weight:500}
    .details {padding:12px 15px;background:var(--soft);border-top:1px solid var(--line)}
    .details button {background:var(--paper);border:1px solid var(--line);color:var(--accent);margin-top:9px;padding:6px 10px}
    .row {flex-wrap:wrap}
    @media (prefers-color-scheme:dark) {
      article {--ink:#f0f4ff;--paper:#1a2131;--text:#c2cce0;--soft:#252f46;--line:#35425b;
        --accent:#a4baff;--wash:#28385d;--muted:#a5b1c9;color-scheme:dark}
    }
  `;
  const icons = {
    pin:'M8 4h8m-7 0v6l-4 5h14l-4-5V4m-3 11v6',
    arrow:'M4 12h16m-6-6 6 6-6 6', close:'M6 6l12 12M18 6 6 18',
    copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 2',
    sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    local:'M5 4h14v12H5zM2 20h20', tick:'M4 12l5 5L20 6',
    cloud:'M7 18a5 5 0 0 1-1-10 6 6 0 0 1 11.7 1A4.5 4.5 0 0 1 18 18z',
    reload:'M4 11a8 8 0 1 1 2 7M4 5v6h6'
  };
  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',icons[key]);
    svg.append(path);
    return svg;
  }
  function create(tag, parent, cls='', text='') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  function label(button,key,text) {
    button.replaceChildren(icon(key));
    if (text) button.append(document.createTextNode(text));
  }
  function btn(parent,key,text,title,fn,cls='') {
    const button = create('button',parent,cls);
    button.type = 'button';
    label(button,key,text);
    button.title = title;
    button.setAttribute('aria-label',title);
    button.addEventListener('click', event => {
      if (event.isTrusted) fn();
    });
    return button;
  }
  D.card = (anchor, hooks) => {
    const host = document.createElement('div');
    host.lang='vi'; host.translate=false;
    const force = (key,value) => host.style.setProperty(key,value,'important');
    force('all','initial');
    for (const [key,value] of Object.entries({
      position:'fixed',display:'block',margin:'0',padding:'0',inset:'auto',border:'none',
      width:'max-content',height:'max-content',overflow:'visible',background:'transparent',
      'z-index':'2147483647','pointer-events':'auto',visibility:'visible'
    })) force(key,value);
    const root = host.attachShadow({mode:'closed'});
    create('style',root,'',css);
    const box = create('article',root);
    box.setAttribute('aria-label','Dịch Nhanh');
    box.setAttribute('role','region');
    const head = create('header',box);
    let pinned=false,manual=null,drag=null;
    const grip=create('span',head,'grip','⠿');
    grip.title='Kéo để di chuyển và ghim';
    const source = create('select',head);
    source.setAttribute('aria-label','Ngôn ngữ gốc');
    source.title='Đổi ngôn ngữ gốc cho đoạn này';
    D.fill(source,true);
    head.append(icon('arrow'));
    const target = create('select',head,'target');
    target.setAttribute('aria-label','Ngôn ngữ đích');
    target.title='Đổi ngôn ngữ đích cho đoạn này';
    D.fill(target,false);
    for (const [name,select] of Object.entries({source,target})) {
      select.addEventListener('change',()=>hooks.change(name,select.value));
    }
    function toggle(value) {
      pinned=value;
      pin.setAttribute('aria-pressed',String(value));
      pin.title=value?'Bỏ ghim':'Ghim bản dịch khi cuộn';
    }
    const pin=btn(head,'pin','','Ghim bản dịch khi cuộn',()=>toggle(!pinned),'pin');
    toggle(false);
    grip.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      const r=box.getBoundingClientRect();
      drag=[e.clientX-r.left,e.clientY-r.top];
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove',e=>{
      if(!drag)return;
      manual=[e.clientX-drag[0],e.clientY-drag[1]];toggle(true);place();
    });
    grip.addEventListener('lostpointercapture',()=>{drag=null});
    btn(head,'close','','Đóng (Esc)',hooks.close);
    const main = create('section',box);
    main.setAttribute('aria-live','polite');
    const status = create('div',main,'status');
    const result = create('div',main,'result');
    result.dir='auto';
    const note = create('div',main,'note');
    const foot = create('footer',box);
    const engine = btn(foot,'local','Trên máy','Đổi cách dịch',()=>{
      details.hidden = !details.hidden;
      place();
    },'engine');
    const actions = create('div',foot,'actions');
    const listen = btn(actions,'sound','Nghe','Nghe văn bản gốc',()=>hooks.speak());
    const copy = btn(actions,'copy','Sao chép','Sao chép bản dịch',async()=>{
      const value = result.textContent;
      try {
        await navigator.clipboard.writeText(value);
        if (result.textContent === value) {
          label(copy,'tick','Đã chép');
          clearTimeout(timer);
          timer = setTimeout(()=>label(copy,'copy','Sao chép'),1700);
        }
      } catch { inform('Hãy bôi đen bản dịch và nhấn Ctrl+C để sao chép.'); }
    },'primary');
    const retry = btn(actions,'reload','Thử lại','Thử dịch lại',hooks.retry,'primary');
    const details = create('div',box,'details');
    const description = create('div',details);
    const rows = create('div',details,'row');
    const change = btn(rows,'cloud','Bật Google Dịch','Đổi cách dịch cho mọi trang',()=>hooks.switchEngine());
    let timer;
    function place() {
      if (!host.isConnected) return;
      const {width,height} = box.getBoundingClientRect();
      const vw = innerWidth, vh = innerHeight, gap = 10;
      const below = vh-anchor.bottom-gap*2, above = anchor.top-gap*2;
      let y = below >= height ? anchor.bottom+gap : above >= height ? anchor.top-height-gap :
         (below >= above ? vh-height-gap : gap);
      let x = anchor.left + Math.max(0,(anchor.right-anchor.left-width)/2);
      if (Math.max(above,below) < height) {
        if (anchor.right + width + gap*2 < vw) x = anchor.right + gap;
        else if (anchor.left >= width+gap*2) x = anchor.left-width-gap;
      }
      if(manual) [x,y]=manual;
      x = Math.max(gap, Math.min(x,vw-width-gap));
      y = Math.max(gap, Math.min(y,vh-height-gap));
      force('top',Math.round(y)+'px');
      force('left',Math.round(x)+'px');
    }
    function inform(text) {
      note.textContent=text; note.hidden=!text; place();
    }
    function resize(size){result.style.fontSize=(Number(size)||17)+'px';}
    function start(cfg) {
      resize(cfg.size);
      const local = cfg.engine === 'local';
      source.options[0].textContent='Tự nhận diện';
      source.title='Đổi ngôn ngữ gốc cho đoạn này';
      source.value=cfg.source; target.value=cfg.target;
      label(engine,local?'local':'cloud',local?'Trên máy':'Google Dịch');
      label(change,local?'cloud':'local',local?'Bật Google Dịch':'Dùng trên máy');
      description.textContent = local ?
        'Nếu bật Google Dịch, tiện ích sẽ gửi đoạn đang chọn và các đoạn bạn bôi đen sau này đến Google để dịch trên mọi trang được bật.' :
        'Dịch trên máy giữ văn bản trong trình duyệt. Lần đầu, trình duyệt có thể cần tải gói ngôn ngữ.';
      details.hidden=note.hidden=result.hidden=listen.hidden=copy.hidden=retry.hidden=true;
      result.textContent=''; status.hidden=false; status.className='status loading';
      status.textContent='Đang dịch…';
      clearTimeout(timer);
      label(copy,'copy','Sao chép');
      main.scrollTop=0;
      place();
    }
    function finish(data,cfg) {
      target.value=cfg.target;
      const name = D.names[data.detected];
      if (name && cfg.source === 'auto') {
        const detected = name.replace(/^Tiếng /u, '');
        source.options[0].textContent = detected.length <= 6 ? detected+' (tự động)' : name;
        source.title = 'Tự nhận diện · ' + name;
      }
      if (data.error) {
        status.className='status';
        status.textContent=data.error;
        retry.hidden=details.hidden=!!data.tooLong;
      } else {
        result.textContent=data.value; result.lang=cfg.target;
        status.hidden=true; result.hidden=copy.hidden=false;
        listen.hidden=!data.detected || data.detected === 'auto';
        if (data.detected === cfg.target) inform('Đoạn này đã là ' + D.names[cfg.target] + '. Bạn có thể đổi ngôn ngữ ở trên.');
      }
      main.scrollTop=0;
      place();
    }
    // Keep events inside the card from activating page keyboard shortcuts.
    for (const kind of ['keydown','keyup','pointerdown','pointerup','click','mouseup','mousedown','dblclick']) {
      root.addEventListener(kind, e=> e.stopPropagation());
    }
    document.documentElement.append(host);
    if (typeof host.showPopover === 'function') {
      try { host.popover='manual'; host.showPopover(); }
      catch { host.removeAttribute('popover'); }
    }
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return {
      host, place, start, finish, inform, resize, pinned:()=>pinned,
      loading(text) { status.textContent=text; },
      remove() { observer.disconnect(); clearTimeout(timer); host.remove(); }
    };
  };
})();
