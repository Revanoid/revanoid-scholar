// Local fixture server for WebAssembly and module resolution, never shipped in the apps.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs');
const path=require('node:path'),assert=require('node:assert/strict');
const dir=process.env.SCHOLAR_WEB||path.resolve(__dirname,'../dist/web');
const samples=path.resolve(dir,'../fixtures');
const missing=[],external=[],errors=[];
const server=http.createServer((req,res)=>{
 const name=req.url.slice(1);
 if(!/^[\w.-]+$/.test(name)||!fs.existsSync(path.join(dir,name))){
   if(name!=='favicon.ico')missing.push(name);
   res.writeHead(404);res.end();return;
 }
 res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.html':'text/html','.wasm':'application/wasm'})[path.extname(name)]||'application/octet-stream');
 fs.createReadStream(path.join(dir,name)).pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
 const pg=await browser.newPage({viewport:{width:390,height:810},hasTouch:true,isMobile:true});
 pg.setDefaultTimeout(7000);
 pg.on('pageerror',e=>errors.push(e.message));pg.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
 pg.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url+'/'))external.push(r.url())});
 await pg.goto(url+'/index.html');
 await pg.waitForSelector('[data-a=setup]');
 const open=async name=>{
 const bytes=fs.readFileSync(path.join(samples,name)).toString('base64');
 await pg.evaluate(async file=>{
    const doc=await openDocument(file);doc.destroy?.();await viewFile(file);
 },{title:name,bytes});
 const txt=await pg.textContent('.r-count');
 assert(txt,await pg.textContent('.r-load'));
 const stats=await pg.evaluate(()=>{const c=document.querySelector('#reader canvas');const ctx=c.getContext('2d');const data=ctx.getImageData(0,0,c.width,c.height).data;let teal=0;
 for(let i=0;i<data.length;i+=64)if(data[i+1]>data[i]+30&&data[i+2]>data[i]+30)teal++;
 return [c.width,c.height,teal]});
 console.log(name,txt,stats);
 assert(stats[2]>20,'Embedded graphic was not rendered');
 if(process.env.SHOTS)await pg.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
 };
 const close=()=>pg.click('[aria-label="Close preview"]');
 const drag=async(dx,dy)=>{
 await pg.mouse.move(196,376);await pg.mouse.down();await pg.mouse.move(196+dx,376+dy,{steps:5});await pg.mouse.up();
 };
 for(const name of ['example.docx','example.pptx','example.pdf','example.png']){
 await open(name);
 if(!name.endsWith('.png')){
 assert.match(await pg.textContent('.r-count'),/1 \/ 2/);
 for(const [dx,dy,index] of [[-110,0,2],[110,0,1],[0,-100,2],[0,110,1]]){
 await drag(dx,dy);await pg.waitForFunction(n=>document.querySelector('.r-count').innerText.includes(n+' / 2'),index);
 }
 }
 const touch=await pg.context().newCDPSession(pg);
 const point=(x,id)=>({x,y:390,id});
 for(const [type,touchPoints] of [['touchStart',[point(160,1),point(215,2)]],['touchMove',[point(77,1),point(308,2)]],['touchEnd',[]]]){
 await touch.send('Input.dispatchTouchEvent',{type,touchPoints});
 }
 await pg.waitForFunction(()=>parseInt(document.querySelector('.r-fit').innerText)>140);
 await pg.click('.r-fit');await pg.click('[aria-label="Zoom in"]');assert.equal(await pg.textContent('.r-fit'),'125%');await close();
 }
 await pg.evaluate(()=>viewFile({title:'bad.docx',bytes:btoa('bad')}));assert.match(await pg.textContent('.r-load'),/unavailable/);await close();
 assert.deepEqual(missing,[]);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('PASS local document previews, embedded graphics, four directions, touch zoom and invalid input');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e,missing,errors);server.close();process.exitCode=1});
