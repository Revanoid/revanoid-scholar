'use strict';
// All parsers receive in-memory bytes. Documents never become executable DOM.
const fileType=r=>(r?.title||'').split('.').pop().toLowerCase();
const canView=r=>/^(docx?|pptx?|pdf|png|webp|jpe?g|gif|txt|md|csv)$/.test(fileType(r));
const closeViewer=()=>{const dialog=document.querySelector('#reader');if(dialog)dialog.close();return !!dialog};
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
const rasterWidth=(ratio)=>{
 assert(Number.isFinite(ratio)&&ratio>=0.04&&ratio<=25,'Page dimensions are outside the supported range.');
 return Math.max(100,Math.floor(Math.min(2200,3800/ratio,Math.sqrt(5400000/ratio))));
};
async function openDocument(file){
 const type=fileType(file),data=un64(file.bytes);
 const config={mode:'main',resourceLimits:{maxArchiveEntryBytes:33554432,maxTotalInflatedBytes:100663296,maxArchiveEntries:6000}};
 if(/^docx?$/.test(type)||/^pptx?$/.test(type)){
  const slides=type.startsWith('ppt');
  if(type==='ppt')config.legacyPpt=(await import('./ppt.mjs')).legacyPpt;
  if(type==='doc')config.legacyDoc=(await import('./doc.mjs')).legacyDoc;
  const engine=slides?(await import('./pptx.mjs')).PptxPresentation:(await import('./docx.mjs')).DocxDocument;
  const doc=await engine.load(data.buffer,config);
  try{
   await doc.waitUntilLayoutComplete();
   return {
    count:slides?doc.slideCount:doc.pageCount,label:slides?'Slide':'Page',
    async paint(canvas,index){
     const size=slides?{widthPt:doc.slideWidth,heightPt:doc.slideHeight}:doc.pageSize(index);
     const width=rasterWidth(size.heightPt/size.widthPt);
     if(slides)await doc.renderSlide(canvas,index,{width,dpr:1,skipMediaControls:true});
     else await doc.renderPage(canvas,index,{width,dpr:1});
    },
    warning:()=>doc.partFailures?.length?'Some content could not be rendered.':type.length===3?'Legacy Office preview · some elements may differ.':'Office preview · fonts and pagination may vary.',
    destroy:()=>doc.destroy()
   };
  }catch(error){doc.destroy();throw error}
 }
 if(type==='pdf'){
  const pdf=await import('./pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',location.href).href;
  const task=pdf.getDocument({data,isEvalSupported:false,useWasm:false,maxImageSize:16777216,useSystemFonts:true,enableXfa:false});
  try{
   const doc=await task.promise;
   return {count:doc.numPages,label:'Page',async paint(canvas,index){
    const page=await doc.getPage(index+1),size=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:rasterWidth(size.height/size.width)/size.width});
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;page.cleanup();
   },destroy:()=>task.destroy()};
  }catch(e){await task.destroy();throw e}
 }
 if(['txt','md','csv'].includes(type)){
  assert(data.length<=1024*1024,'Text preview supports up to 1 MiB.');
  const lines=dec.decode(data).replace(/\r/g,'').split('\n').flatMap(x=>x.match(/.{1,78}/gu)||['']);
  return {count:Math.max(1,Math.ceil(lines.length/45)),label:'Page',paint(c,i){
   c.width=1550;c.height=2020;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.font='30px monospace';ctx.fillStyle='#10243b';
   lines.slice(i*45,i*45+45).forEach((x,n)=>ctx.fillText(x,64,90+n*42,1420));
  }};
 }
 const bitmap=await createImageBitmap(new Blob([data]));
 return {count:1,label:'Image',paint(c){
  const ratio=bitmap.height/bitmap.width;
  c.width=Math.min(bitmap.width,rasterWidth(ratio));c.height=Math.max(1,Math.round(c.width*ratio));
  c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);
 },destroy:()=>bitmap.close()};
}
async function viewFile(file){
 if(!file||!canView(file)||document.querySelector('#reader'))return;
 const dialog=document.createElement('dialog');
 dialog.id='reader';dialog.setAttribute('aria-label','File preview');
 dialog.innerHTML='<div class="r-head"><b></b><button type="button" aria-label="Close preview">Close ×</button></div>'+
 '<div class="r-stage" tabindex="0" aria-label="Swipe in any direction to turn pages. Pinch to zoom and drag to pan."><span class="r-load" role="status">Opening locally…</span></div>'+
 '<div class="r-tools"><button aria-label="Previous page" data-turn="-1">‹</button><span aria-live="polite" class="r-count"></span><button aria-label="Next page" data-turn="1">›</button><button aria-label="Zoom out" data-zoom="0.8">−</button><button aria-label="Fit page" class="r-fit">Fit</button><button aria-label="Zoom in" data-zoom="1.25">+</button></div><div class="r-tip"></div>';
 document.body.appendChild(dialog);
 const get=key=>dialog.querySelector(key),stage=get('.r-stage'),msg=get('.r-load'),tip=get('.r-tip');
 get('b').textContent=file.title;
 const points=new Map();
 let doc,index=0,zoom=1,px=0,py=0,fit=1,canvas,busy=false,closed=false,first=null,pinch=null,lastTap=0;
 const update=()=>{
  if(!canvas||closed)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  fit=Math.min((w-16)/canvas.width,(h-16)/canvas.height);
  const scale=fit*zoom,dx=Math.max(0,(canvas.width*scale-w)/2),dy=Math.max(0,(canvas.height*scale-h)/2);
  px=limit(px,-dx,dx);py=limit(py,-dy,dy);
  canvas.style.transform='translate(-50%,-50%) translate('+px+'px,'+py+'px) scale('+scale+')';
  get('.r-fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';
 };
 const zoomAt=(z,x=0,y=0)=>{
  const next=limit(z,1,6),factor=next/zoom;
  px=x-(x-px)*factor;py=y-(y-py)*factor;zoom=next;update();
 };
 const observer=new ResizeObserver(update);observer.observe(stage);
 const dispose=()=>{if(doc&&!busy){doc.destroy?.();doc=null}};
 dialog.onclose=()=>{closed=true;observer.disconnect();dispose();dialog.remove();document.body.classList.remove('viewing')};
 get('.r-head button').onclick=()=>dialog.close();
 const paint=async i=>{
  if(!doc||busy||i<0||i>=doc.count)return;
  busy=true;msg.textContent='Rendering…';msg.hidden=false;
  try{
   const next=document.createElement('canvas');
   await doc.paint(next,i);
   if(closed)return;
   next.removeAttribute('style');canvas?.remove();canvas=next;
   stage.prepend(next);index=i;px=py=0;zoom=1;update();
   get('.r-count').textContent=doc.label+' '+(index+1)+' / '+doc.count;
   get('[data-turn="-1"]').disabled=!index;get('[data-turn="1"]').disabled=index===doc.count-1;
   tip.textContent=doc.warning?.()||'Swipe to turn pages · Pinch to zoom · Drag to pan';
   msg.hidden=true;
  }catch(e){msg.textContent='Unable to render this page. Try a PDF export.'}
  finally{busy=false;if(closed)dispose()}
 };
 const turn=delta=>paint(index+delta);
 dialog.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>turn(+b.dataset.turn));
 dialog.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>zoomAt(zoom*Number(b.dataset.zoom)));
 get('.r-fit').onclick=()=>zoomAt(1);
 dialog.onkeydown=e=>{
  if(['ArrowRight','ArrowDown','PageDown'].includes(e.key))turn(1);
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))turn(-1);
  else if(e.key==='+'||e.key==='=')zoomAt(zoom*1.25);
  else if(e.key==='-')zoomAt(zoom/1.25);
  else if(e.key==='0')zoomAt(1);else return;
  e.preventDefault();
 };
 const local=e=>{const r=stage.getBoundingClientRect();return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}};
 const pair=()=>{const [a,b]=[...points.values()];return {d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 stage.onpointerdown=e=>{
  if(e.button!==0||!canvas||points.size>=2)return;
  stage.setPointerCapture(e.pointerId);const pt=local(e);points.set(e.pointerId,pt);
  if(points.size===1)first={...pt,x0:px,y0:py,z:zoom};
  else{pinch=pair();first=null;lastTap=0}
 };
 stage.onpointermove=e=>{
  if(!points.has(e.pointerId))return;points.set(e.pointerId,local(e));
  if(points.size===2&&pinch){
   const now=pair();px+=now.x-pinch.x;py+=now.y-pinch.y;
   zoomAt(zoom*now.d/pinch.d,now.x,now.y);pinch=now;
  }else if(first&&zoom>1){
   const pt=local(e);px=first.x0+pt.x-first.x;py=first.y0+pt.y-first.y;update();
  }
 };
 stage.onpointerup=e=>{
  if(!points.delete(e.pointerId))return;
  if(!points.size&&first){
   const pt=local(e),dx=pt.x-first.x,dy=pt.y-first.y,d=Math.abs(dx)>Math.abs(dy)?dx:dy;
   if(first.z===1&&Math.abs(d)>40)turn(d<0?1:-1);
   else if(Math.abs(d)<8){
    const now=Date.now();if(now-lastTap<300){zoomAt(zoom>1?1:2,pt.x,pt.y);lastTap=0}else lastTap=now;
   }
  }
  first=pinch=null;
 };
 stage.onpointercancel=()=>{first=pinch=null;points.clear()};
 stage.onwheel=e=>{e.preventDefault();const pt=local(e);zoomAt(zoom*Math.exp(-e.deltaY*.002),pt.x,pt.y)};
 document.body.classList.add('viewing');dialog.showModal();stage.focus();
 try{
  doc=await openDocument(file);
  if(closed){dispose();return}
  assert(doc.count,'No pages in this file.');await paint(0);
 }catch(e){
  msg.textContent='Preview unavailable. Check the file, password protection and system WebView. For exact pagination use a PDF exported by the author.';
  tip.textContent='The original file is unchanged.';
 }
}
