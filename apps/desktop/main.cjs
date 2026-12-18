'use strict';
const {app,BrowserWindow,Menu,protocol,session,shell}=require('electron');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');

const smoke=process.argv.includes('--self-test');
const base='scholar://workspace/';
const home=base+'index.html';
const dir=path.join(__dirname,'client');
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.wasm':'application/wasm'};
let win;
app.setName('Revanoid Scholar');
if(smoke){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'revanoid-check-'));
 app.setPath('userData',profile);
 app.setPath('sessionData',profile);
 app.disableHardwareAcceleration();
}
app.enableSandbox();
protocol.registerSchemesAsPrivileged([{scheme:'scholar',privileges:{
 standard:true,secure:true,supportFetchAPI:true,corsEnabled:true
}}]);

async function asset(request){
 if(!request.url.startsWith(base)||request.method!=='GET')return new Response(null,{status:403});
 const name=request.url.slice(base.length);
 const type=types[path.extname(name)];
 if(!type||!/^[A-Za-z0-9][\w.-]*$/.test(name))return new Response(null,{status:404});
 try{
  return new Response(await readFile(path.join(dir,name)),{headers:{
    'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'
  }});
 }catch{return new Response(null,{status:404})}
}
async function check(window){
 const evaluate=fn=>window.webContents.executeJavaScript('('+fn.toString()+')()');
 await evaluate(async()=>{
   for(let i=0;i<100&&!document.querySelector('[data-a=setup]');i++)await new Promise(r=>setTimeout(r,100));
   if(!db||!crypto.subtle||!document.querySelector('[data-a=setup]'))throw Error('Storage unavailable');
   const project=fresh({name:'Sample',title:'Desktop verification',currency:'EUR',start:today(),target:add(today(),90),phases:'A\nB\nC\nD\nE',week:'Monday',hidden:[]},true);
   const key=await derive('sample data 123',b64(random(16)));
   const other=clone(project);
   other.items[0]=revision({...other.items[0],title:'Updated'},other.items[0]);
   const merged=merge(project,(await openBox(await seal(other,key),'sample data 123')).value,{});
   await commit({current:merged.id,projects:[merged]},key);
   if(tasks()[0].title!=='Updated')throw Error('Merge failed');
   for(let n=0;n<26;n++){navigate(n);if(!document.querySelector('#view').innerText)throw Error('Missing page '+n)}
   await Promise.all([import('./docx.mjs'),import('./pptx.mjs'),import('./pdf.min.mjs'),
       ...['pptx','docx'].map(n=>WebAssembly.compileStreaming(fetch(n+'_parser_bg.wasm')))]);
   return true;
 });
 await window.loadURL(home);
 await evaluate(async()=>{
   for(let i=0;i<100&&!document.querySelector('#unlock');i++)await new Promise(r=>setTimeout(r,100));
   if(!box||(await openBox(box,'sample data 123')).value.projects[0].items.length!==9)throw Error('Persistence failed');
   return true;
 });
 console.log('PASS packaged Scholar, all pages, encrypted storage, transfer, merge and reader modules');
 app.exit(0);
}
async function launch(){
 win=new BrowserWindow({
  title:'Revanoid Scholar',width:1320,height:860,minWidth:380,minHeight:520,show:false,
  backgroundColor:'#f3f6fa',icon:path.join(dir,'primary-logo-background.png'),
  webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,webSecurity:true,
   webviewTag:false,devTools:false,spellcheck:false,allowRunningInsecureContent:false}
 });
 if(process.platform==='darwin')win.setContentProtection(true);
 win.webContents.setWindowOpenHandler(({url})=>{
  if(url==='https://revanoid.com/')shell.openExternal(url).catch(()=>{});
  return {action:'deny'};
 });
 win.webContents.on('will-navigate',(e,url)=>{if(url!==home)e.preventDefault()});
 win.webContents.on('will-attach-webview',e=>e.preventDefault());
 win.on('closed',()=>{win=null});
 await win.loadURL(home);
 if(smoke)return check(win);
 win.show();
}
function fail(error){console.error('Scholar startup failed',error.message);app.exit(1)}
if(!smoke&&!app.requestSingleInstanceLock())app.quit();
else {
 if(smoke)setTimeout(()=>app.exit(2),70000).unref();
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus()}});
 app.whenReady().then(async()=>{
  protocol.handle('scholar',asset);
  const s=session.defaultSession;
  s.setPermissionCheckHandler(()=>false);
  s.setPermissionRequestHandler((_web,_permission,respond)=>respond(false));
  s.webRequest.onBeforeRequest((details,respond)=>respond({cancel:!details.url.startsWith(base)&&!details.url.startsWith('data:')&&!details.url.startsWith('blob:')}));
  s.on('will-download',(e,item,source)=>{
   if(!win||source!==win.webContents||source.getURL()!==home||!item.getURL().startsWith('blob:')){e.preventDefault();return}
   const file=path.basename(item.getFilename()).replace(/[\x00-\x1f\\/]/g,'_');
   item.setSaveDialogOptions({title:'Save a copy',defaultPath:path.join(app.getPath('downloads'),file)});
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform==='darwin'?[{role:'appMenu'}]:[]),
    {role:'editMenu'},{label:'View',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]},
    {role:'windowMenu'}
  ]));
  await launch();
  app.on('activate',()=>{if(!win)launch().catch(fail)});
 }).catch(fail);
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
}
