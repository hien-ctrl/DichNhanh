import * as pdfjs from './lib/pdf/pdf.min.mjs';
const url=path=>new URL(path,import.meta.url).href;
pdfjs.GlobalWorkerOptions.workerSrc=url('lib/pdf/pdf.worker.min.mjs');
export function loadPDF(data) {
  return pdfjs.getDocument({data, cMapUrl:url('lib/pdf/cmaps/'), cMapPacked:true, wasmUrl:url('lib/pdf/wasm/'),
    iccUrl:url('lib/pdf/iccs/'),standardFontDataUrl:url('lib/pdf/standard_fonts/'),enableXfa:false,
    disableWorkerRendering:true, isEvalSupported:false, maxImageSize:70000000,canvasMaxAreaInBytes:67108864});
}
export function tidy(value){
  const lines=value.replace(/\u00ad/g,'').replace(/\r\n?/g,'\n').normalize('NFC').split('\n');
  let text='';
  for(const l of lines){
    const line=l.trim().replace(/[\t \u00a0]+/g,' ');
    if(!line){if(text && !text.endsWith('\n\n'))text+='\n\n';continue;}
    if(text && !text.endsWith('\n')){
      if(/\p{Ll}{2}-$/u.test(text) && /^\p{Ll}{2}/u.test(line)) text=text.slice(0,-1);
      else if(/[.!?。！？:;]$/u.test(text) || /^(?:[•●➤▪–—]|\d+[.)]\s|[-*]\s)/u.test(line)) text+='\n';
      else text+=' ';
    }
    text+=line;
  }
  return text.trim();
}
export function extract(content){
  const items=content.items.filter(it=>typeof it.str==='string');
  // Some generators write the footer before the body. Recover the visual
  // reading order for horizontal pages and keep the native order for rotated text.
  if(items.some(it=>it.dir==='ttb'||Math.abs(it.transform[1])>Math.abs(it.transform[0])*.25))
    return tidy(items.map(it=>it.str+(it.hasEOL?'\n':'')).join(''));
  const rows=[];
  let row;
  function push(){
    if(row?.s.trim())rows.push({...row,s:row.s.trim()});
    row=null;
  }
  for(const it of items){
    const x=it.transform[4],y=it.transform[5],h=Math.max(it.height,1);
    if(it.str.trim()){
      if(row && (Math.abs(row.y-y)>Math.max(h,row.h)*.57 || x-row.end>Math.max(h,row.h)*1.48 || x+it.width<row.x-h))push();
      if(!row)row={x,y,h,end:x,s:'',rtl:it.dir==='rtl'};
      if(row.s && !/\s$/.test(row.s) && !/^\s/.test(it.str) && x-row.end>h*.12)row.s+=' ';
      row.s+=it.str;row.h=Math.max(row.h,h);row.x=Math.min(row.x,x);row.end=Math.max(row.end,x+it.width);
    }else if(row && it.str)row.s+=' ';
    if(it.hasEOL)push();
  }
  push();
  if(!rows.length)return '';
  rows.sort((a,b)=>b.y-a.y || (a.rtl?b.x-a.x:a.x-b.x));
  const left=rows.reduce((x,r)=>Math.min(x,r.x),Infinity),right=rows.reduce((x,r)=>Math.max(x,r.end),0);
  const width=right-left;
  // Find a central gutter only when sustained full lines exist on both sides.
  let gutter=null,score=0;
  for(let pct=40;pct<=60;pct+=2){
    const x=left+width*pct/100;
    let l=0,r=0,cross=0;
    for(const line of rows){
      if(line.end-line.x<width*.15)continue;
      if(line.end<x)l++;
      else if(line.x>x)r++;
      else cross++;
    }
    const value=Math.min(l,r)-cross;
    if(Math.min(l,r)>=4&&value>score){gutter=x;score=value;}
  }
  const sorted=[];
  if(gutter){
    let a=[],b=[];
    const rtl=rows.filter(l=>l.rtl).length>rows.length/2;
    const flush=()=>{
      if(rtl)sorted.push(...b,...a);
      else sorted.push(...a,...b);
      a=[];b=[];
    };
    for(const r of rows){
      if(r.end<gutter)a.push(r);
      else if(r.x>gutter)b.push(r);
      else {flush();sorted.push(r);}
    }
    flush();
  }else sorted.push(...rows);
  let prev;
  const lines=[];
  for(const r of sorted){
    if(prev){
      const gap=prev.y-r.y, h=Math.max(prev.h,r.h);
      if(gap>h*2.05||gap< -h*.65||h>Math.min(prev.h,r.h)*1.21)lines.push('');
      else if(Math.abs(gap)<h*.35){lines[lines.length-1]+='   '+r.s;prev=r;continue;}
    }
    lines.push(r.s);prev=r;
  }
  return tidy(lines.join('\n'));
}
// Do not split a UTF-16 surrogate pair. Prefer paragraph and sentence boundaries.
export function chunks(text,limit=1750){
  const parts=[];
  let rest=text.trim();
  while(rest.length>limit){
    const end=rest.slice(0,limit);
    let n=end.lastIndexOf('\n');
    if(n<limit*.42) n=Math.max(...['. ','! ','? ','。','！','？'].map(c=>end.lastIndexOf(c)))+1;
    if(n<limit*.35) n=end.lastIndexOf(' ');
    if(n<limit*.25)n=limit;
    if(/[\ud800-\udbff]/.test(rest[n-1]))n--;
    parts.push(rest.slice(0,n).trim());rest=rest.slice(n).trimStart();
  }
  if(rest)parts.push(rest);
  return parts;
}
export const readable=text=>/\p{L}/u.test(text);
export function orientation(page,turn){return ((page.rotate||0)+turn)%360;}
export async function render(page,viewport,scale,signal) {
  const canvas=document.createElement('canvas');
  const ratio=Math.min(scale,Math.sqrt(10000000/(viewport.width*viewport.height)),8200/Math.max(viewport.width,viewport.height));
  canvas.width=Math.max(1,Math.ceil(viewport.width*ratio));canvas.height=Math.max(1,Math.ceil(viewport.height*ratio));
  const job=page.render({canvas,canvasContext:canvas.getContext('2d'),viewport,transform:[ratio,0,0,ratio,0,0],background:'#fff'});
  const stop=()=>job.cancel();
  signal.addEventListener('abort',stop,{once:true});
  try{await job.promise;signal.throwIfAborted();return canvas;}
  finally{signal.removeEventListener('abort',stop);}
}
export async function overlay(box,viewport,content,scan,signal){
  const layer=document.createElement('div');
  layer.className='textLayer';
  layer.style.setProperty('--total-scale-factor',String(viewport.scale*(viewport.userUnit||1)));
  box.querySelector('.textLayer')?.remove();
  box.append(layer);
  if(scan){
    const ctx=document.createElement('canvas').getContext('2d');
    for(const line of scan.lines){
      const {x0,y0,x1,y1}=line.bbox;
      if(x1<=x0||y1<=y0)continue;
      const span=document.createElement('span');
      span.textContent=line.text.trim();
      const px=Math.max(1,viewport.height*(y1-y0)/scan.height);
      span.style.padding='1px 2px';
      span.style.marginTop='-1px';
      ctx.font=px+'px sans-serif';
      const wide=ctx.measureText(span.textContent).width||1;
      span.style.marginLeft=(-2*viewport.width*(x1-x0)/scan.width/wide)+'px';
      Object.assign(span.style,{top:(100*y0/scan.height)+'%',left:(100*x0/scan.width)+'%',fontSize:px+'px',
        fontFamily:'sans-serif',transform:'scaleX('+(viewport.width*(x1-x0)/scan.width/wide)+')'});
      layer.append(span,document.createElement('br'));
    }
  }else{
    const textLayer = new pdfjs.TextLayer({textContentSource:content,container:layer,viewport});
    const stop=()=>textLayer.cancel();
    signal.addEventListener('abort',stop,{once:true});
    try{await textLayer.render();}finally{signal.removeEventListener('abort',stop);}
  }
}
let worker=null,loading=null,report=null,activeLang='';
async function ocrWorker(code){
  if(!globalThis.Tesseract) {
    const tag=document.createElement('script');
    tag.src=url('lib/ocr/tesseract.min.js');
    await new Promise((ok,no)=>{tag.onload=ok;tag.onerror=no;document.head.append(tag);});
  }
  return Tesseract.createWorker(code.split('+'),1,{
    workerPath:url('lib/ocr/worker.min.js'),workerBlobURL:false,
    corePath:url('lib/ocr/tesseract-core-simd-lstm.wasm.js'),
    langPath:url('lib/ocr/'),cacheMethod:'none',gzip:true,
    logger:m=>{if(m.status==='recognizing text')report?.(Math.floor(100*m.progress));}
  });
}
export function releaseOCR(){
  const prev=worker;worker=null;loading=null;report=null;
  prev?.terminate().catch(()=>{});
}
export async function scanPage(page,turn,signal,progress,source='auto'){
  const code=source==='vi'?'vie':source==='en'?'eng':'eng+vie';
  if(code!==activeLang){releaseOCR();activeLang=code;}
  const unit=page.getViewport({scale:1,rotation:orientation(page,turn)});
  const scale=Math.min(3000/Math.max(unit.width,unit.height),Math.sqrt(6800000/(unit.width*unit.height)));
  const canvas=await render(page,unit,scale,signal);
  signal.throwIfAborted();
  let abort;
  const stopped=new Promise((_,no)=>{
    abort=()=>{releaseOCR();no(signal.reason);};
    signal.addEventListener('abort',abort,{once:true});
  });
  report=progress;
  try{
    if(!worker){
      if(!loading){
        const pending=ocrWorker(code);
        loading=pending;
        pending.then(w=>{if(loading!==pending)w.terminate().catch(()=>{});},()=>{});
      }
      worker=await Promise.race([loading,stopped]);
    }
    signal.throwIfAborted();
    const {data}=await Promise.race([worker.recognize(canvas,{}, {text:true,blocks:true}),stopped]);
    const lines=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({text:l.text,bbox:l.bbox}))));
    return {text:tidy(data.text),lines,width:canvas.width,height:canvas.height,confidence:Math.round(data.confidence)};
  }catch(e){
    signal.throwIfAborted();releaseOCR();
    throw Error('Không quét được trang này. Hãy kiểm tra thư mục lib/ocr và thử lại trên Chrome mới.');
  }finally{
    canvas.width=canvas.height=0;
    signal.removeEventListener('abort',abort);report=null;
  }
}
