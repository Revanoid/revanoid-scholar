// Disposable simulator only. Serve an instrumented entry point on loopback, never the live site.
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const dir=path.resolve('dist/pwa');
async function probe(){
 try{
  for(let i=0;i<100&&!document.querySelector('[data-a=setup]');i++)await new Promise(r=>setTimeout(r,100));
  if(!db||!crypto.subtle||!navigator.serviceWorker)throw Error('Missing storage, encryption or offline support');
  const project=fresh({name:'Sample',title:'Example',currency:'EUR',start:today(),target:add(today(),90),phases:'Plan\nReview\nStudy\nWrite\nSubmit',week:'Monday',hidden:[]},true);
  const key=await derive('Simulator sample',b64(random(16)));
  const copy=clone(project);
  copy.items[0]=revision({...copy.items[0],title:'Changed'},copy.items[0]);
  const updated=merge(project,(await openBox(await seal(copy,key),'Simulator sample')).value,{});
  await commit({current:updated.id,projects:[updated]},key);
  if(tasks()[0].title!=='Changed')throw Error('Merge failed');
  for(let n=0;n<26;n++){
   navigate(n);
   if(!document.querySelector('#view').innerText||document.documentElement.scrollWidth>innerWidth+2)throw Error('Layout '+n);
  }
  await navigator.serviceWorker.ready;
  const entry=await caches.match(new URL('./index.html',location.href));
  if(!entry||!entry.ok)throw Error('Offline cache missing');
  await fetch('pass',{method:'POST'});
 }catch(e){await fetch('fail',{method:'POST',body:String(e.message).slice(0,160)})}
}
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
 const name=req.url.slice(1);
 if(['pass','fail'].includes(name)&&req.method==='POST'){
  req.on('data',s=>console.log(s.toString().replace(/[^a-zA-Z0-9 .-]/g,'').slice(0,160)));
  req.on('end',()=>{res.end('Received');console.log(name==='pass'?'PASS iOS Safari simulator, 26 pages, offline cache, encrypted merge and storage':'Simulator check failed');server.close();process.exit(name==='pass'?0:1)});
  return;
 }
 if(name==='start.html'){
  console.log('Safari opened the loopback test');
  res.setHeader('Content-Type','text/html');
  return res.end(fs.readFileSync(path.join(dir,'index.html'),'utf8').replace('</head>','<script defer src="./probe.js"></script></head>'));
 }
 if(name==='probe.js'){res.setHeader('Content-Type','text/javascript');return res.end('('+probe.toString()+')()')}
 if(!/^[-\w.]+$/.test(name)||!types[path.extname(name)]||!fs.existsSync(path.join(dir,name))){
  res.writeHead(404);return res.end();
 }
 res.setHeader('Content-Type',types[path.extname(name)]);
 fs.createReadStream(path.join(dir,name)).pipe(res);
});
server.listen(8291,'127.0.0.1');
setTimeout(()=>{console.error('No result from Safari');process.exit(1)},115000);
