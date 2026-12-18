'use strict';
const safeName=s=>s.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(-150)||'attachment.bin';
async function download(name,bytes,share=false){
 name=safeName(name);
 if(window.Scholar){
  Scholar.begin(name,share);
  for(let i=0;i<bytes.length;i+=98304)Scholar.chunk(b64(bytes.subarray(i,i+98304)));
  Scholar.finish();return;
 }
 if(share){
  const files=[new File([bytes],name,{type:'application/octet-stream'})];
  assert(navigator.canShare?.({files}),'This device cannot share this file type. Use Save copy instead.');
  await navigator.share({files});return;
 }
 const u=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
 const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function fileForm(r){
 form(r?'Edit file details':'Import files',(r?field('File name','title',r.title,'text','required'):field('Select files','files','','file','multiple required'))+field('Folder or subfolder','folder',r?.folder||phase||'Documents','text','required')+field('Description','notes',r?.notes,'area'),r?'Update':'Import copies',async (d,f)=>{
 if(r)return saveItem({...r,...d});
 const project=clone(p);
 for(const file of f.elements.files.files){
 assert(file.size<=10*1024*1024,'Each file must be 10 MiB or smaller.');
 const bytes=b64(new Uint8Array(await file.arrayBuffer()));
 assert(!project.items.some(x=>x.kind===7&&x.folder===d.folder&&x.title===file.name),'File name already used in this folder. Rename it or use another folder.');
 project.items.push(revision({title:file.name,kind:7,folder:d.folder,notes:d.notes,bytes}));
 }
 await saveProject(project);
 });
}
async function encryptedCopy(project,pass){
 const snapshot=await seal(project,await derive(pass,b64(random(16))));
 const name='Scholar-'+project.id.slice(0,6)+'-'+today()+'-'+uid().slice(-6)+'.scholar';
 const bytes=enc.encode(JSON.stringify(snapshot));
 if(!window.Scholar&&!(document.querySelector('link[rel=manifest]')&&navigator.share))return download(name,bytes);
 // A fresh gesture is needed to invoke the share sheet after key derivation.
 const share=window.Scholar||navigator.canShare?.({files:[new File([bytes],name,{type:'application/octet-stream'})]});
 form('Encrypted copy ready','<p class="wide">Save the .scholar file or transfer it privately. Send its passphrase separately.</p>'+
 (share?field('Destination','destination','share',[['share','Share or save to Files'],['save','Download a copy']]):''),'Continue',d=>download(name,bytes,d.destination==='share'));
}
async function restore(){
 form('Open encrypted copy',field('Project snapshot (.scholar)','file','','file','required')+field('Snapshot passphrase','pass','','password','required autocomplete="off"'),'Review copy',async d=>{
 assert(d.file.size<=115*1024*1024,'Snapshot exceeds size limit.');
 const {value,secret:incoming}=await openBox(JSON.parse(await d.file.text()),d.pass);
 const project=validate(value);
 const existing=vault?.projects.find(x=>x.id===project.id);
 const details='<p class="wide">'+esc(project.profile.title)+' · '+active(project).length+' records</p>';
 if(!existing){
 form('Import project',details+(vault?'':'<p class="wide">The backup passphrase will unlock this device. Change it later in Settings.</p>'),'Import project',async()=>{page=0;await commit({current:project.id,projects:[...(vault?.projects||[]),project]},secret||incoming)});
 return;
 }
 const {edits,conflicts}=compare(existing,project);
 const brief=r=>esc((r.removed?'Remove · ':'')+r.title+' · '+r.modified.slice(0,16).replace('T',' ')+' UTC');
 const describe=r=>'<pre>'+esc(Object.entries(r).filter(([k,v])=>!['bytes','photo','parents','rev','id'].includes(k)&&typeof v==='string').map(([k,v])=>k+' — '+v).join('\n'))+'</pre>';
 form('Review incoming changes',details+'<h3>'+edits.length+' changes · '+conflicts.length+' conflicts</h3>'+edits.map(r=>'<p class="wide">'+(r.removed?'Remove '+esc(existing.items.find(x=>x.id===r.id)?.title||'record'):brief(r))+'</p>').join('')+conflicts.map(({current,incoming})=>'<details class="wide"><summary>Here · '+brief(current)+'</summary>'+describe(current)+'</details><details class="wide"><summary>Incoming · '+brief(incoming)+'</summary>'+describe(incoming)+'</details>'+field(current.title,current.id,'',[['','Choose a version'],['here','Keep this device'],['there','Take incoming']],'required')).join('')+'<p class="wide">Newer local edits are retained. Keep backups before merging. The planner checks links before saving.</p>'+field('Prepare an encrypted return copy with the incoming passphrase','returnCopy','','check'),'Apply changes',async choices=>{
 const merged=merge(existing,project,choices);page=0;await commit({current:existing.id,projects:vault.projects.map(x=>x===existing?merged:x)});
 if(choices.returnCopy){
  try{await encryptedCopy(merged,d.pass)}catch{flash('Merge saved locally. Export again to send the return copy.')}
 }
 });
 });
}
function csv(){
 const rows=page===12?items(12):tasks(),keys=page===12?['title','status',...scSchema[12][3].map(x=>x[0])]:['id','title','phase','owner','start','due','actual','status','milestone','dep','notes','proof'];
 const quote=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 return download(page===12?'library.csv':'schedule.csv',enc.encode('\ufeff'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(quote).join(',')).join('\r\n')));
}
function exportData(csvMode){
 form(csvMode?'Export readable CSV':'Export encrypted project',csvMode?'<p class="wide">This file is unencrypted. Anyone who receives it can read your records.</p>':'<p class="wide">Use a separate backup passphrase. Keep it safe. Lost passwords cannot be recovered.</p>'+passFields(),'Export',async d=>{
 if(csvMode)return csv();assert(d.pass===d.again,'The passphrases differ.');
 await encryptedCopy(p,d.pass);
 });
}
function search(){
 form('Search workspace','<input class="wide" aria-label="Search workspace" id="global" autofocus placeholder="Pages, tasks or records"><div class="wide" id="matches"></div>','Done',()=>{});
 const update=()=>{const s=$('#global').value.toLowerCase();$('#matches').innerHTML=scholarNames.map((x,i)=>title(i).toLowerCase().includes(s)?go(i):'').join(' ')+items().filter(r=>match(r,s)).slice(0,30).map(r=>'<p>'+editLink(r)+' · '+esc(title(r.kind))+'</p>').join('')};
 $('#global').oninput=update;update();
}
async function act(a,id){
 if(working)return;
 switch(a){
 case 'menu':document.body.classList.toggle('menu');if($('nav .selected'))$('nav').scrollTop=Math.max(0,$('nav .selected').offsetTop-$('nav').clientHeight*0.6);break;
 case 'website':if(window.Scholar)Scholar.site();else if(window.chrome?.webview)window.chrome.webview.postMessage('website');else window.open('https://revanoid.com','_blank','noopener');break;
 case 'profile':setup(true);break;
 case 'prefs':preferences();break;
 case 'setup':setup();break;
 case 'password':form('Change passphrase',field('Current passphrase','current','','password','required')+passFields(),'Update',async d=>{await openBox(box,d.current);assert(d.pass===d.again,'The passphrases differ.');await commit(vault,await derive(d.pass,b64(random(16))))});break;
 case 'lock':location.reload();break;
 case 'switch':page=0;phase=state=filter='';await commit({...vault,current:id});break;
 case 'search':search();break;
 case 'matrix':matrix=!matrix;render();break;
 case 'close':modal.close();break;
 case 'reset':navigate(page);break;
 case 'go':navigate(+id);break;
 case 'view':await viewFile(byId(id));break;
 case 'edit':case 'new':{
 const r=a==='edit'?byId(id):null,k=r?r.kind:+id;
 if(k===2)editTask(r?.id,page===24);else if(k===7)fileForm(r);else editRecord(k,r?.id);break;
 }
 case 'remove':removeItem(id);break;
 case 'finish':{const r=byId(id);
 form('Finish task','<p class="wide">'+esc(r.title)+'</p>'+field('Completion date','actual',today(),'date','required max="'+today()+'"')+field('Completion note or evidence','proof',r.proof,'area'),'Mark complete',d=>saveItem({...r,...d,status:'Complete'}));break;}
 case 'restore':await restore();break;
 case 'export':case 'csv':exportData(a==='csv');break;
 case 'exportFile':case 'share':{
 const r=byId(id);form('Release unencrypted copy?','<p class="wide">'+esc(r.title)+' will leave the protected workspace. Only share with recipients and apps you trust.</p>',a==='share'?'Choose app':'Save copy',()=>download(r.title,un64(r.bytes),a==='share'));break;}
 case 'license':case 'terms':case 'privacy':{
 const key=a==='license'?'notices':a;
 form(({terms:'Terms of use',privacy:'Privacy policy',notices:'Open-source licences'})[key],'<pre class="wide legal">'+esc(policies[key])+'</pre>','Done',()=>{});break;}
 }
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)act(el.dataset.a,el.dataset.id).catch(warn)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menu');if(!document.querySelector('#reader')&&p&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();search()}});
window.scholarBack=()=>{if(closeViewer())return true;if(modal.open){if(!working)modal.close()}else if(document.body.classList.contains('menu'))document.body.classList.remove('menu');else if(page&&p)navigate(0);else return false;return true};
setInterval(syncClock,1000);
connect().then(result=>{box=result;startScreen()}).catch(e=>{root.textContent='Unable to open local storage. '+e.message});
