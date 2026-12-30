import {loadPDF,tidy,extract,chunks,readable,orientation,render,overlay,releaseOCR,scanPage} from './document.mjs';
const D=globalThis.DichNhanh;
const $=id=>document.getElementById(id);
const write=(id,value)=>$(id).textContent=value;
const show=(id,on=true)=>$(id).hidden=!on;
const lang=code=>D.names[code]||code||'Tự động';
let pdf=null,loading=null,docName='',pageNo=1,current=null,paint=null,job=null,drawn=false;
let entryOnScreen=null, pageText=false;
let zoom=0,toastTimer,resizeTimer,mode='local',font=17,activeKind='selection';
const results=new Map(),scans=new Map(),turns=new Map();
const cfg=await chrome.storage.local.get(D.defaults);
D.fill($('source'),true);D.fill($('target'),false);
$('source').value=cfg.source;$('target').value=cfg.target;$('reverse').checked=cfg.reverse;
font=Number(cfg.size)||17;
function resizeText(n){font=Math.max(13,Math.min(30,font+n));document.documentElement.style.setProperty('--size',font+'px');}
resizeText(0);
$('smaller').onclick=()=>resizeText(-2);$('bigger').onclick=()=>resizeText(2);
function toast(text,timeout=4100){
  clearTimeout(toastTimer);write('toast',text);show('toast');
  toastTimer=setTimeout(()=>show('toast',false),timeout);
}
function error(text=''){write('feedback',text);show('feedback',!!text);}
function controls(){
  $('prev').disabled=!pdf||pageNo<=1;
  $('next').disabled=!pdf||pageNo>=pdf.numPages;
  $('page').value=pageNo;
  for(const id of ['range','whole','retry','ocr','rotate','plus','minus','fit'])$(id).disabled=!drawn||!!job;
  $('retry').disabled||=!$('original').value.trim();
  $('save').disabled=!results.size&&!$('output').textContent;
  $('copy').disabled=!$('output').textContent;
  $('original').readOnly=!!job;
  write('saved',results.size?'Đã dịch '+results.size+' / '+pdf?.numPages+' trang':'Chưa dịch trang nào');
}
function updateLanguages(){
  const eligible=$('source').value==='auto' && ['vi','en'].includes($('target').value);
  show('reverseRow',eligible);
  write('private',mode==='local'?(typeof globalThis.Translator?.create==='function'?'Xử lý trên máy · Lần đầu có thể cần tải gói dịch.':'Máy chưa hỗ trợ bộ dịch. Chọn Google Dịch ở trên để dịch trực tuyến.'):'Google nhận phần chữ bạn bôi đen hoặc yêu cầu dịch.');
  $('engine').value=mode;
}
function config(){
  return {engine:mode,source:$('source').value,target:$('target').value,
    reverse:!$('reverseRow').hidden && $('reverse').checked};
}
updateLanguages();
function setPair(pair){
  $('source').value=pair.source;$('target').value=pair.target;
  updateLanguages();
}
for(const key of ['source','target']){
  $(key).onchange=()=>{
    stop();
    const other=key==='source'?'target':'source';
    if($(key).value===$(other).value)$(other).value=$(key).value==='vi'?'en':'vi';
    updateLanguages();
    if($('original').value)toast('Bấm Dịch đoạn này hoặc Dịch trang này để dịch lại.');
  };
}
$('swap').onclick=()=>{
  stop();
  const {source,target}=config();
  setPair({source:target,target:source==='auto'?(target==='vi'?'en':'vi'):source});
};
$('reverse').onchange=()=>stop();
$('engine').onchange=()=>{
  stop();
  if($('engine').value==='google'){
    $('engine').value=mode;$('consent').showModal();
  }else{mode='local';updateLanguages();D.flush();}
};
$('online').onclick=()=>{
  mode='google';$('consent').close();updateLanguages();D.flush();
  toast('Đã bật Google Dịch cho tệp này. Bôi đen lại hoặc bấm Dịch trang này.');
};
for(const button of document.querySelectorAll('[data-cancel]'))button.onclick=()=>button.closest('dialog').close();
function setOriginal(value,whole=false){
  pageText=whole;
  write('retry',whole?'Dịch văn bản trang':'Dịch đoạn này');
  $('original').value=value;write('length',value.length.toLocaleString('vi-VN')+' ký tự');
}
$('original').oninput=()=>{
  write('length',$('original').value.length.toLocaleString('vi-VN')+' ký tự');
  write('output','');show('placeholder',true);activeKind='edited';entryOnScreen=null;write('title','Bản dịch');error();controls();
};
function resetPane(){
  entryOnScreen=null;
  write('output','');write('placeholder','Bôi đen để xem bản dịch, hoặc chọn Dịch trang này để đọc cả trang.');write('title','Đoạn đã chọn');$('edit').open=false;
  show('placeholder',true);error();setOriginal('');activeKind='selection';controls();
}
function present(entry){
  activeKind=entry.kind;entryOnScreen=entry;
  write('title',(entry.kind==='page'?'Trang '+entry.n:'Đoạn chọn')+' · '+lang(entry.detected)+' → '+lang(entry.target));
  write('output',entry.value);$('output').lang=entry.target;
  setOriginal(entry.original,entry.kind==='page');show('placeholder',false);controls();
}
function progress(text,n){
  write('status',text);
  if(n==null)$('progress').removeAttribute('value');else $('progress').value=Math.min(100,Math.max(0,n));
}
function stop(note=false){
  if(!job)return;
  job.abort();job=null;show('task',false);controls();
  if(note)toast('Đã dừng. Các trang dịch xong vẫn có thể xuất.');
}
async function work(fn){
  stop();
  const ticket=new AbortController();job=ticket;const signal=ticket.signal;
  error();$('bodyText').scrollTop=0;show('task');progress('Đang chuẩn bị…');controls();
  try{await fn(signal);}
  catch(e){
    if(!signal.aborted){
      error(e.userMessage||e.message||'Chưa xử lý được tài liệu.');
      if($('original').value)$('edit').open=true;
    }
  }finally{if(job===ticket){job=null;show('task',false);controls();}}
}
$('stop').onclick=()=>stop(true);
function updatePageState(){
  if(!current)return;
  const scan=scans.get(pageNo);
  write('pageState',scan?'Đã quét chữ · Độ tin cậy '+scan.confidence+'%':
    readable(current.text)?'Có lớp chữ · '+current.text.length.toLocaleString('vi-VN')+' ký tự':'Trang ảnh · Chọn Quét chữ để bôi đen');
}
async function textLayer(){
  const frame=current;
  const scan=scans.get(pageNo);
  if(!frame)return;
  await overlay($('sheet'),frame.viewport,frame.content,scan,paint.signal);
  updatePageState();
}
async function pageData(n,signal){
  if(current?.n===n)return current;
  const page=await pdf.getPage(n);signal.throwIfAborted();
  const content=await page.getTextContent({includeMarkedContent:false});signal.throwIfAborted();
  return {n,page,content,text:extract(content)};
}
async function draw(n,preserve=false){
  if(!pdf)return;
  clearTimeout(selectTimer);
  n=Math.max(1,Math.min(pdf.numPages,Math.floor(n)||1));
  const prev=pageNo;
  const panel=$('viewport');
  const y=panel.scrollTop/Math.max(1,panel.scrollHeight),x=panel.scrollLeft/Math.max(1,panel.scrollWidth);
  stop();paint?.abort();paint=new AbortController();const signal=paint.signal;
  if(prev!==n)current?.page.cleanup();
  drawn=false;pageNo=n;
  controls();write('count','/ '+pdf.numPages);write('pageState','Đang dựng trang…');
  if(!preserve){resetPane();if(results.has(n))present(results.get(n));}
  const sheet=$('sheet');
  sheet.replaceChildren();
  try{
    const frame=await pageData(n,signal);signal.throwIfAborted();
    const {page}=frame;
    const rotation=orientation(page,turns.get(n)||0);
    const unit=page.getViewport({scale:1,rotation});
    const scale=zoom || Math.max(.03,(panel.clientWidth-38)/unit.width);
    const viewport=page.getViewport({scale,rotation});
    frame.viewport=viewport;current=frame;
    sheet.style.width=Math.ceil(viewport.width)+'px';sheet.style.height=Math.ceil(viewport.height)+'px';
    write('fit',zoom?Math.round(zoom*100)+'%':'Vừa rộng');
    const canvas=await render(page,viewport,Math.max(1.5,devicePixelRatio),signal);signal.throwIfAborted();
    sheet.append(canvas);
    try{await textLayer();}catch{signal.throwIfAborted();write('pageState','Chọn Quét chữ để lấy lại lớp chữ.');}
    signal.throwIfAborted();
    panel.scrollTop=preserve?y*panel.scrollHeight:0;panel.scrollLeft=preserve?x*panel.scrollWidth:0;
    if(!preserve && !results.has(n)){
      const original=scans.get(n)?.text||frame.text;
      if(readable(original))setOriginal(original,true);
      else write('placeholder','Trang này là ảnh. Chọn Quét chữ để bôi đen hoặc Dịch trang này để quét và dịch tự động.');
    }
    drawn=true;
  }catch(e){
    if(!signal.aborted){write('pageState','Lỗi đọc trang '+n);error('Không mở được trang này. Hãy thử chuyển trang hoặc chọn tệp PDF khác.');}
  }finally{if(!signal.aborted)controls();}
}
function openError(msg){show('workspace',false);show('home');show('save',false);write('filename','');toast(msg,8500);}
let opening=0;
async function openFile(name,input){
  const id=++opening;
  stop();paint?.abort();releaseOCR();D.flush();
  if(loading)loading.destroy().catch(()=>{});
  loading=null;pdf=null;current=null;zoom=0;drawn=false;pageNo=1;docName=name;
  results.clear();scans.clear();turns.clear();mode='local';updateLanguages();resetPane();
  write('filename',name);$('filename').title=name;show('home',false);show('workspace');show('save');
  $('sheet').replaceChildren();$('sheet').style.height='0px';write('pageState','Đang đọc PDF…');
  write('count','');document.title=name+' · Dịch Nhanh';
  let cancelled=false;
  try{
    const buffer=await input;
    if(id!==opening)return;
    const bytes=new Uint8Array(buffer);
    if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw Error('format');
    const task=loadPDF(bytes);loading=task;
    task.onPassword=(enter,reason)=>{
      if(id!==opening)return;
      write('pwNote',reason===2?'Mật khẩu chưa đúng. Hãy nhập lại.':'Nhập mật khẩu để đọc tệp này.');
      $('pw').value='';$('password').showModal();$('pw').focus();
      $('passwordForm').onsubmit=e=>{
        e.preventDefault();const key=$('pw').value;$('pw').value='';
        $('password').onclose=null;$('password').close();enter(key);
      };
      $('password').onclose=()=>{cancelled=true;$('pw').value='';enter(new Error('cancel'));};
    };
    const doc=await task.promise;
    if(id!==opening)return;
    if(!doc.numPages)throw Error('empty');
    pdf=doc;
    await draw(1);
  }catch(e){
    if(id===opening)openError(cancelled?'Đã hủy mở tài liệu.':e.userMessage||'Không đọc được PDF. Kiểm tra định dạng hoặc chọn lại tệp trên máy.');
  }
}
function chooseFile(file){
  if(!file)return;
  if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')return toast('Hãy chọn một tệp PDF.');
  openFile(file.name,file.arrayBuffer());
}
$('file').onchange=()=>{chooseFile($('file').files[0]);$('file').value='';};
$('open').onclick=$('choose').onclick=()=>$('file').click();
$('sample').onclick=()=>openFile('Bài đọc mẫu.pdf',fetch('./sample.pdf').then(r=>r.arrayBuffer()));
document.addEventListener('dragover',e=>{
  if(e.dataTransfer.types.includes('Files')){e.preventDefault();document.body.classList.add('drag');}
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag');});
document.addEventListener('drop',e=>{
  e.preventDefault();document.body.classList.remove('drag');
  if(!document.querySelector('dialog[open]'))chooseFile(e.dataTransfer.files[0]);
});
$('prev').onclick=()=>draw(pageNo-1);$('next').onclick=()=>draw(pageNo+1);
$('page').onchange=()=>draw(Number($('page').value)||pageNo);
$('page').onkeydown=e=>{if(e.key==='Enter')$('page').blur();};
function zoomBy(delta){
  zoom=delta?Math.min(5,Math.max(.2,(current?.viewport.scale||1)*delta)):0;
  draw(pageNo,true);
}
$('minus').onclick=()=>zoomBy(1/1.2);$('plus').onclick=()=>zoomBy(1.2);$('fit').onclick=()=>zoomBy(0);
$('rotate').onclick=()=>{
  turns.set(pageNo,((turns.get(pageNo)||0)+90)%360);scans.delete(pageNo);draw(pageNo,true);
};
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{if(pdf&&!job&&!zoom)draw(pageNo,true);},220);
});
async function scan(frame,signal,label){
  progress(label+' · Đang khởi động bộ quét…');
  const rec=await scanPage(frame.page,turns.get(frame.n)||0,signal,p=>progress(label+' · Quét chữ '+p+'%',p),$('source').value);
  signal.throwIfAborted();
  if(!readable(rec.text))return '';
  if(scans.size>=30)scans.delete(scans.keys().next().value);
  scans.set(frame.n,rec);
  if(frame.n===pageNo)await textLayer();
  return rec.text;
}
$('ocr').onclick=()=>work(async signal=>{
  const text=await scan(current,signal,'Trang '+pageNo);
  signal.throwIfAborted();
  if(!text)throw Error('Không nhận ra chữ. Hãy thử xoay trang hoặc chọn bản scan rõ hơn.');
  resetPane();setOriginal(text,true);$('edit').open=true;
  write('placeholder','Đã quét xong. Bôi đen trên trang hoặc kiểm tra chữ bên dưới trước khi dịch.');
  controls();
});
function describe(entry){
  return entry.kind==='page'?'Trang '+entry.n:'Đoạn chọn · Trang '+entry.n;
}
async function translateText(original,n,kind,signal,cfg,label){
  const segments=chunks(original);
  const parts=[];let opts={...cfg},detected='',target=cfg.target;
  for(const [i,text] of segments.entries()){
    signal.throwIfAborted();
    const status=msg=>{if(!signal.aborted)progress(label+' · '+(i+1)+'/'+segments.length+' · '+msg,100*i/segments.length);};
    status('Đang dịch…');
    const data=await D.translate({...opts,text},signal,status);
    signal.throwIfAborted();
    if(data.error)throw Error('Trang '+n+' · '+data.error.replace('Bạn có thể bật Google Dịch bên dưới.','Chọn Google Dịch ở đầu cột nếu muốn dịch trực tuyến.'));
    if(!i){
      detected=data.detected;target=data.target;
      if(D.isLang(detected))opts={...opts,source:detected,target,reverse:false};
    }
    parts.push(data.value);
  }
  return {kind,n,original,value:parts.join('\n\n'),detected,target,engine:cfg.engine};
}
function translatePicked(text,whole=false){
  if(!text||!readable(text))return toast('Hãy chọn đoạn có chữ để dịch.');
  work(async signal=>{
    resetPane();setOriginal(text,whole);show('placeholder',false);
    const entry=await translateText(text,pageNo,whole?'page':'selection',signal,config(),whole?'Trang '+pageNo:'Đoạn đã chọn');
    signal.throwIfAborted();
    if(whole)results.set(pageNo,entry);
    present(entry);
    if(entry.target===entry.detected)error('Văn bản đã là '+lang(entry.target)+'. Chọn ngôn ngữ đích khác rồi dịch lại.');
  });
}
$('retry').onclick=()=>translatePicked($('original').value.trim(),pageText);
let selectTimer,selecting=null;
const pick=()=>{
  const sel=getSelection();
  if(!sel.rangeCount||sel.isCollapsed||!drawn)return '';
  const range=sel.getRangeAt(0);
  const layer=$('sheet').querySelector('.textLayer');
  if(!layer?.contains(range.startContainer)||!layer.contains(range.endContainer))return '';
  const frag=range.cloneContents();
  for(const br of frag.querySelectorAll('br'))br.replaceWith('\n');
  return tidy(frag.textContent||sel.toString());
};
function queueSelection(){
  clearTimeout(selectTimer);
  const text=pick();
  if(!text)return;
  selectTimer=setTimeout(()=>{if(!document.hidden && text===pick())translatePicked(text);},cfg.delay??85);
}
document.addEventListener('pointerdown',e=>{
  clearTimeout(selectTimer);
  selecting=e.isTrusted&&!e.altKey&&e.button===0&&e.target.closest('#sheet .textLayer')?e.pointerId:null;
});
document.addEventListener('pointerup',e=>{
  if(e.pointerId===selecting && !e.altKey && e.isTrusted)queueSelection();
  selecting=null;
});
document.addEventListener('pointercancel',()=>{selecting=null;});
document.addEventListener('keyup',e=>{if(e.isTrusted && e.shiftKey && /^Arrow/.test(e.key))queueSelection();});
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!pdf||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
  if(e.key==='Escape')stop(true);
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.key==='PageUp' || e.key==='PageDown'){e.preventDefault();draw(pageNo+(e.key==='PageDown'?1:-1));}
});
function runRange(first,last,allowOCR){
  const settings=config();
  work(async signal=>{
    let done=0,empty=[];
    const initial=pageNo;
    for(let n=first;n<=last;n++){
      signal.throwIfAborted();
      const label='Trang '+n+' ('+(n-first+1)+'/'+(last-first+1)+')';
      progress(label+' · Đang đọc…');
      const frame=await pageData(n,signal);signal.throwIfAborted();
      let text=scans.get(n)?.text||frame.text;
      if(first===last && n===initial && activeKind==='edited' && pageText && $('original').value.trim())text=$('original').value.trim();
      if(!readable(text)&&allowOCR)text=await scan(frame,signal,label);
      if(frame.n!==initial)frame.page.cleanup();
      signal.throwIfAborted();
      if(!readable(text)){empty.push(n);continue;}
      if(n===initial){resetPane();setOriginal(text,true);show('placeholder',false);}
      const entry=await translateText(text,n,'page',signal,settings,label);
      signal.throwIfAborted();
      results.set(n,entry);done++;controls();
      if(n===initial)present(entry);
    }
    if(empty.length)error('Chưa nhận được chữ ở trang '+empty.slice(0,15).join(', ')+(empty.length>15?'…':'')+'. Có thể thử xoay trang và quét lại.');
    if(done && first!==last)toast('Đã dịch '+done+' trang. Chuyển trang để xem hoặc chọn Xuất bản dịch.');
    if(done && !empty.length && (initial<first||initial>last))setTimeout(()=>{if(pdf && results.has(first)&&pageNo===initial&&!job)draw(first);},0);
  });
}
$('whole').onclick=()=>runRange(pageNo,pageNo,true);
$('range').onclick=()=>{
  for(const key of ['from','to'])$(key).max=pdf.numPages;
  $('from').value=pageNo;$('to').value=pdf.numPages;
  write('batchHint','Tài liệu có '+pdf.numPages+' trang. Kết quả mới thay cho những trang đã dịch trong khoảng này.');
  write('batchWarn',mode==='google'?'Google sẽ nhận văn bản của các trang trong khoảng đã chọn. Dịch nhiều trang có thể bị giới hạn.':'Giữ tab này mở khi dịch. Chuyển trang hoặc bấm Dừng để kết thúc sớm.');
  $('batch').showModal();
};
$('all').onclick=()=>{$('from').value=1;$('to').value=pdf.numPages;};
$('begin').onclick=()=>{
  const a=Number($('from').value),b=Number($('to').value);
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<a||b>pdf.numPages){
    write('batchHint','Vui lòng nhập số trang từ 1 đến '+pdf.numPages+', theo thứ tự tăng dần.');return;
  }
  $('batch').close();runRange(a,b,$('scanBatch').checked);
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('output').textContent);toast('Đã sao chép bản dịch.',1600);}
  catch{getSelection().selectAllChildren($('output'));toast('Đã chọn bản dịch. Nhấn Ctrl+C để sao chép.');}
};
function entries(){
  const list=Array.from(results.values());
  if(activeKind==='selection'&&entryOnScreen)list.push(entryOnScreen);
  return list.sort((a,b)=>a.n-b.n);
}
$('save').onclick=()=>{
  write('saveText','Xuất '+results.size+' trang đã dịch'+(entries().length>results.size?' và đoạn đang xem':'')+'. Tệp gồm văn bản theo thứ tự trang, không giữ hình ảnh hoặc bố cục gốc.');
  $('saveDialog').showModal();
};
function sections(entry){
  const data=[['h2',describe(entry)+' · '+lang(entry.detected)+' → '+lang(entry.target)]];
  if($('both').checked)data.push(['h3','Văn bản gốc'],['div',entry.original]);
  data.push(['h3','Bản dịch'],['div',entry.value]);return data;
}
$('txt').onclick=()=>{
  const str=entries().map(e=>sections(e).map(s=>s[1]).join('\n\n')).join('\n\n──────────\n\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\ufeff'+docName+'\n\n'+str],{type:'text/plain;charset=utf-8'}));
  link.download=docName.replace(/\.pdf$/i,'')+'-ban-dich.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);$('saveDialog').close();
};
$('print').onclick=()=>{
  const area=$('printArea');area.replaceChildren();
  for(const entry of entries()){
    const article=document.createElement('article');
    for(const [tag,value] of sections(entry)){
      const el=document.createElement(tag);el.dir='auto';el.textContent=value;article.append(el);
    }
    area.append(article);
  }
  $('saveDialog').close();window.print();
};
window.addEventListener('afterprint',()=>$('printArea').replaceChildren());
window.addEventListener('pagehide',()=>{stop();releaseOCR();D.flush();});
const linkTab=Number(new URLSearchParams(location.hash.slice(1)).get('tab'));
if(linkTab){
  try{
    const tab=await chrome.tabs.get(linkTab);
    const address=new URL(tab.url);
    if(address.protocol!=='https:'||!address.pathname.toLowerCase().endsWith('.pdf')||address.username||address.password)throw Error();
    const request=fetch(address.href,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(35000)})
      .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();}).catch(()=>{throw {userMessage:'Không lấy được PDF từ tab này. Tải tệp về máy rồi kéo thả vào đây.'};});
    openFile(decodeURIComponent(address.pathname.split('/').pop()||'Document.pdf'),request);
  }catch{toast('Tải tệp PDF về máy rồi kéo thả vào đây.',7000);}
}
