// Run with Node.js and Playwright. Uses temporary profiles and synthetic inputs only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
 const errors=[];
 const start=async w=>{
 const pg=await browser.newPage({viewport:{width:w,height:900},acceptDownloads:true});
 pg.setDefaultTimeout(4500);pg.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 pg.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,260))});
 await pg.goto(url.pathToFileURL(path.join(process.env.SCHOLAR_WEB||path.join(__dirname,'../dist/web'),'index.html')).href);await pg.waitForSelector('[data-a=setup]');
 return pg;
 };
 const pg=await start(1440);
 const a=s=>pg.locator(s).first(),fill=(k,v)=>a('[name='+k+']').fill(v),submit=async()=>{await a('footer button').click();await pg.waitForSelector('dialog[open]',{state:'hidden'})};
 const click=x=>a('[data-a='+x+']').click(),pw='Synthetic example only';
 await click('setup');
 await fill('name','Alex Morgan');await fill('title','Mapping the changing life of urban green spaces');
 await fill('degree','Urban ecology');await fill('reg','Demo workspace');
 await a('[name=starter]').selectOption('yes');await fill('pass',pw);await fill('again',pw);
 await submit();await pg.waitForSelector('.hero');
 console.log('Created workspace');
 const shot=async name=>{if(process.env.SHOTS)await pg.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
 await pg.evaluate(()=>document.querySelector('#notice').textContent='');await shot('desktop');
 for(const width of [1440,390,320]){
 await pg.setViewportSize({width,height:844});
 for(let n=0;n<26;n++){
 const extra=await pg.evaluate(n=>{navigate(n);return document.documentElement.scrollWidth-innerWidth},n);
 assert(extra<=1,'Overflow by '+extra+' on '+n+' at '+width);
 if(n===0&&width===390)await shot('phone');
 }
 }
 console.log('26 pages at three widths');
 await pg.setViewportSize({width:1280,height:820});
 const go=n=>pg.evaluate(n=>navigate(n),n);
 await go(2);await click('finish');await submit();
 assert(await pg.evaluate(()=>done(tasks()[0])));
 await click('remove');assert.match(await pg.textContent('#notice'),/Required/);
 for(const n of [4,5,8,12,13,14,15,16,17,18,19,21,20,22,23,25]){
 await go(n);await click('new');await fill('title','Synthetic record '+n+' <img src=x onerror=throw>');
 if(n===20)await fill('draft','A sample paragraph.');
 if(n===12)await fill('doi','10.0000/DEMO');
 if(n===5)await a('[name=task]').selectOption({index:1});
 await submit();assert.equal(await pg.locator('.record').count(),1);
 }
 console.log('16 record editors');
 await go(7);await click('new');await a('[name=files]').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('Sample')});await submit();
 await go(11);await click('prefs');await fill('label8','Review board');await submit();
 await pg.keyboard.press('Control+k');await pg.waitForSelector('#global');await pg.keyboard.press('Escape');
 await pg.reload();await fill('pass',pw);await a('#unlock button').click();await pg.waitForSelector('.hero');
 assert.deepEqual(await pg.evaluate(()=>[title(8),tasks().length,items(7)[0].bytes]),['Review board',9,'U2FtcGxl']);
 await go(9);await click('export');await fill('pass',pw);await fill('again',pw);
 const dl=pg.waitForEvent('download');await submit();const filePath=await (await dl).path();
 const bytes=fs.readFileSync(filePath);
 assert(!bytes.includes('Alex Morgan'));
 const phone=await start(390);
 await phone.click('[data-a=restore]');await phone.setInputFiles('[name=file]',filePath);await phone.fill('[name=pass]',pw);await phone.click('footer button');await phone.getByText('Import project',{exact:true}).last().click();await phone.waitForSelector('.hero');
 assert(await phone.evaluate(()=>items().length===26));
 console.log('Backup restored in isolated phone profile');
 const stats=await pg.evaluate(async()=>{
 const expect=fn=>{try{fn();return false}catch{return true}};
 const l=clone(p),r=clone(p);
 l.items[0]=revision({...l.items[0],title:'local'},l.items[0]);r.items[0]=revision({...r.items[0],title:'incoming'},r.items[0]);
 r.items[1]=revision({...r.items[1],title:'newer'},r.items[1]);
 const combined=merge(l,r,{[l.items[0].id]:'here'});
 const t=clone(tasks());t[0].dep=[t[1].id];
 let bad=false;try{await openBox(box,'wrong')}catch{bad=true}
 const t2=clone(tasks());t2[2].due=t2[2].start=t2[1].due;
 return [compare(l,r).conflicts.length,combined.items[0].title,combined.items[1].title,compare(combined,r).conflicts.length,expect(()=>schedule(t)),bad,schedule(t2)[2].gap,expect(()=>validate({...p,items:p.items.slice(1)}))];
 });
 assert.deepEqual(stats,[1,'local','newer',0,true,true,1,true]);assert.deepEqual(errors,[]);
 console.log('PASS dependency, conflict, encryption, persisted edits, linked files and restore');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
