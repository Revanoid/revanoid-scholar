'use strict';
// Test the actual static output under a project subpath with two isolated devices.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const folder=path.resolve(__dirname,'../dist/pwa'),prefix='/revanoid-scholar/';
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json','.wasm':'application/wasm'};
let offline=false;
const server=http.createServer((req,res)=>{
 if(offline){req.socket.destroy();return}
 const name=req.url.slice(prefix.length)||'index.html';
 if(!req.url.startsWith(prefix)||!/^[-\w.]+$/.test(name)||!types[path.extname(name)]||!fs.existsSync(path.join(folder,name))){
  res.writeHead(404);res.end();return;
 }
 res.setHeader('Content-Type',types[path.extname(name)]);
 fs.createReadStream(path.join(folder,name)).pipe(res);
});
const pw='Synthetic passphrase 42',errors=[],browsers=[];
const submit=pg=>pg.click('dialog[open] footer button');
async function openCopy(pg,file,pass=pw){
 await pg.evaluate(()=>{if(p)navigate(9)});
 await pg.click('[data-a=restore]');
 await pg.setInputFiles('input[name=file]',{name:'copy.scholar',mimeType:'application/octet-stream',buffer:Buffer.from(file)});
 await pg.fill('dialog [name=pass]',pass);
 await submit(pg);
}
async function receive(pg,button){
 const event=pg.waitForEvent('download');
 await button();
 const next=pg.locator('dialog[open] #dialog-title').getByText('Encrypted copy ready',{exact:true});
 await pg.waitForFunction(()=>!modal.open||document.querySelector('#dialog-title').innerText==='Encrypted copy ready');
 if(await next.isVisible()||await pg.locator('dialog[open]').count()){
  if(await pg.locator('select[name=destination]').count())await pg.selectOption('select[name=destination]','save');
  await submit(pg);
 }
 const download=await event;
 assert.match(download.suggestedFilename(),/\.scholar$/);
 return fs.readFileSync(await download.path(),'utf8');
}
async function device(engine,url,width){
 offline=false;
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROME||undefined}:{});
 browsers.push(browser);
 const pg=await browser.newPage({viewport:{width,height:844},acceptDownloads:true,isMobile:true,hasTouch:true});
 pg.setDefaultTimeout(20000);
 pg.on('pageerror',e=>errors.push(e.message));
 pg.on('request',r=>{if(!r.url().startsWith(url)&&/^https?:/.test(r.url())||r.method()!=='GET')errors.push('Unexpected request')});
 await pg.goto(url);
 await pg.waitForSelector('[data-a=setup]');
 await pg.waitForSelector('.offline-info [data-state=ready]',{timeout:90000});
 await pg.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cached=await pg.evaluate(async()=>{
  const name=(await caches.keys()).find(x=>x.startsWith('revanoid-scholar-shell-'));
  return (await (await caches.open(name)).keys()).length;
 });
 assert.equal(cached,fs.readdirSync(folder).length-1);
 if(!process.env.SCHOLAR_LIVE)offline=true;
 else if(engine===chromium)await pg.context().setOffline(true);
 await pg.goto(url+'index.html');
 await pg.waitForSelector('[data-a=setup]');
 console.log(engine.name(),browser.version(),cached,'assets cached. Reload passed.',offline?'Origin disconnected.':'Public site.');
 return pg;
}
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url=process.env.SCHOLAR_LIVE||'http://127.0.0.1:'+server.address().port+prefix;
 const a=await device(chromium,url,810);
 const b=await device(webkit,url,390);
 await a.evaluate(async pw=>{
  const sample=fresh({name:'Example',title:'Synthetic sample',currency:'EUR',start:today(),target:add(today(),120),phases:'Plan\nRead\nObserve\nWrite\nSubmit',week:'Monday',hidden:[]},true);
  sample.items.push(revision({kind:7,title:'test.txt',bytes:b64(enc.encode('Synthetic attachment')),folder:'Samples/Notes'}));
  await commit({current:sample.id,projects:[sample]},await derive(pw,b64(random(16))));
  navigate(9);
 },pw);
 await a.click('[data-a=export]');
 await a.fill('[name=pass]',pw);await a.fill('[name=again]',pw);
 const initial=await receive(a,()=>submit(a));
 assert(!initial.includes('Synthetic'));
 await openCopy(b,initial,'incorrect pass');
 await b.waitForSelector('#err:text("Incorrect")');
 assert(await b.evaluate(()=>!vault));await b.click('dialog [data-a=close]');
 await openCopy(b,initial);await b.waitForSelector('#dialog-title:text("Import project")');await submit(b);await b.waitForSelector('.hero');
 for(const width of [375,390,820]){
  await b.setViewportSize({width,height:844});
  await b.evaluate(()=>{
   for(let n=0;n<26;n++){
    navigate(n);
    if(!document.querySelector('#view').innerText||document.documentElement.scrollWidth>innerWidth+2)throw Error('Page layout '+n+' at '+innerWidth);
   }
  });
 }
 assert.equal(await b.evaluate(()=>dec.decode(un64(items(7)[0].bytes))),'Synthetic attachment');
 await b.evaluate(async()=>{await saveItem({...tasks()[0],title:'Edited on phone'});await saveItem({...tasks()[1],title:'Phone only'})});
 await a.evaluate(async()=>{await saveItem({...tasks()[0],title:'Edited on tablet'});await saveItem({...tasks()[2],title:'Tablet only'});navigate(9)});
 await a.click('[data-a=export]');await a.fill('[name=pass]',pw);await a.fill('[name=again]',pw);
 const changed=await receive(a,()=>submit(a));
 await openCopy(b,changed);
 await b.waitForSelector('#dialog-title:text("Review incoming changes")');
 assert.equal(await b.locator('dialog select').count(),1);
 await b.selectOption('dialog select','here');await b.check('[name=returnCopy]');
 const back=await receive(b,()=>submit(b));
 await openCopy(a,back);
 await a.waitForSelector('#dialog-title:text("Review incoming changes")');
 assert.equal(await a.locator('dialog select').count(),0);
 await submit(a);await a.waitForSelector('.hero');
 for(const pg of [a,b]){
  await pg.reload();await pg.waitForSelector('#unlock');
  await pg.fill('#unlock input',pw);await pg.click('#unlock button');await pg.waitForSelector('.hero');
  assert.deepEqual(await pg.evaluate(()=>tasks().slice(0,3).map(t=>t.title)),['Edited on phone','Phone only','Tablet only']);
  assert(await pg.evaluate(async()=>{
   const r=await new Promise(ok=>{const q=db.transaction('encrypted').objectStore('encrypted').get('current');q.onsuccess=()=>ok(q.result)});
   return r.box.format==='Revanoid-1'&&!JSON.stringify(r).includes('Edited on phone');
  }));
 }
 if(process.env.SCHOLAR_FIXTURES)for(const ext of ['pdf','docx','pptx','png']){
  const title='example.'+ext,bytes=fs.readFileSync(path.join(process.env.SCHOLAR_FIXTURES,title)).toString('base64');
  const count=await b.evaluate(async file=>{const doc=await openDocument(file);doc.destroy?.();await viewFile(file);const t=document.querySelector('.r-count').textContent;closeViewer();return t},{title,bytes});
  assert(count);console.log('WebKit offline',count);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS offline readings, 26 pages, encrypted import, bad passphrase, attachments, conflict review, return copy and persistence');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{for(const browser of browsers)await browser.close();server.close()});
