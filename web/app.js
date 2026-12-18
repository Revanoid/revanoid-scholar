'use strict';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal');
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const brand='<img class="wordmark" src="horizontal-logo-background.png" alt="Revanoid"><small>Scholar</small>';
const credit='<div class="credit">Revanoid Scholar<br><button data-a="website">revanoid.com ↗</button></div>';
let vault,secret,p,page=0,box,filter='',phase='',state='',matrix=false,working=false,hideTimer,clockDay=today();
const items=k=>active(p,k),tasks=()=>items(2),byId=id=>items().find(r=>r.id===id);
const prof=()=>p.profile,phases=()=>[...new Set([...prof().phases.split('\n'),...tasks().map(t=>t.phase)].filter(Boolean))];
const title=n=>prof().labels?.[n]||scholarNames[n];
const dt=s=>s?new Date(s+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Unscheduled';
const money=x=>new Intl.NumberFormat(undefined,{style:'currency',currency:prof().currency,maximumFractionDigits:2}).format(x);
const btn=(text,action,id='',cls='')=>'<button type="button" class="'+cls+'" data-a="'+action+'" data-id="'+esc(id)+'">'+text+'</button>';
const go=(n,text=esc(title(n)),cls='link')=>btn(text,'go',n,cls);
const tag=(txt,cls='')=>'<span class="tag '+cls+'">'+esc(txt)+'</span>';
const options=(values,v)=>values.map(z=>{const [k,label]=Array.isArray(z)?z:[z,z];return '<option value="'+esc(k)+'" '+(String(v)===String(k)?'selected':'')+'>'+esc(label)+'</option>'}).join('');
const choices=(k,empty='None')=>[['',empty],...items(k).map(r=>[r.id,r.title])];
function field(label,k,v='',type='text',attr=''){
 let wide=false,input;
 if(typeof type==='number')type=choices(type);
 if(Array.isArray(type))input='<select name="'+k+'" '+attr+'>'+options(type,v)+'</select>';
 else if(type==='area'||type==='draft'){wide=true;input='<textarea name="'+k+'" rows="'+(type==='draft'?11:3)+'" '+attr+'>'+esc(v)+'</textarea>'}
 else if(type==='check')return '<label class="check"><input type="checkbox" name="'+k+'" '+(v?'checked':'')+' '+attr+'>'+esc(label)+'</label>';
 else input='<input type="'+(type==='year'?'number':type)+'" name="'+k+'" '+(type==='number'?'min="0" step="any" ':'')+attr+' value="'+esc(v)+'">';
 return '<label class="'+(wide?'wide':'')+'">'+esc(label)+input+'</label>';
}
const passFields=()=>field('Passphrase · 10+ characters','pass','','password','required minlength="10" autocomplete="new-password"')+field('Confirm passphrase','again','','password','required autocomplete="new-password"');
const viewTitle=(title,description='',actions='')=>'<div class="top"><div><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div><div class="actions">'+actions+'</div></div>';
const panel=(name,html,right='')=>'<section><div class="row"><h2>'+esc(name)+'</h2>'+right+'</div>'+html+'</section>';
const blank=s=>'<p class="blank">'+esc(s)+'</p>';
function flash(s){const t=$('#notice');t.textContent=s;clearTimeout(hideTimer);hideTimer=setTimeout(()=>t.textContent='',4800)}
function warn(e){const msg=e.message||String(e);const err=modal.open?$('#err'):$('#error');if(err)err.textContent=msg;else flash(msg)}
function form(label,html,save,callback){
 modal.innerHTML='<form autocomplete="off"><div class="row"><h2 id="dialog-title">'+esc(label)+'</h2>'+btn('Close','close')+'</div><div class="fields">'+html+'</div><footer><span role="alert" id="err"></span><button class="primary">'+esc(save)+'</button></footer></form>';
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 modal.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(working)return;
  working=true;const f=e.target,button=f.querySelector('footer button');button.disabled=true;$('#err').textContent='Saving…';
  try{const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'&&k!=='pass'&&k!=='again'&&k!=='draft'?v.trim():v]));
   await callback(data,f);if(modal.contains(f)){modal.close();if(page===0)requestAnimationFrame(()=>scrollTo(0,0))}
  }catch(e){warn(e)}finally{button.disabled=false;working=false}
 };
}
modal.oncancel=e=>{if(working)e.preventDefault()};
modal.onclose=()=>{if(!modal.open)modal.innerHTML=''};
async function commit(next,sec=secret){
 for(const project of next.projects)validate(project);
 box=await persist(next,sec);vault=next;secret=sec;p=vault.projects.find(x=>x.id===vault.current);
 if(!p)throw Error('Project not found.');
 if(prof().hidden.includes(page))page=0;
 render();if(page===0)scrollTo(0,0);flash('Saved on this device');
}
const saveProject=project=>commit({...vault,projects:vault.projects.map(x=>x===p?project:x)});
async function saveItem(r){
 const project=clone(p),old=byId(r.id);
 if(old)project.items[project.items.findIndex(x=>x.id===r.id)]=revision(r,old);
 else project.items.push(revision(r));
 await saveProject(project);
}
async function portrait(file){
 assert(file.size<=8000000&&/^image\/(jpeg|png|webp)$/.test(file.type),'Choose a JPEG, PNG or WebP under 8 MB.');
 const img=await createImageBitmap(file),canvas=document.createElement('canvas'),s=Math.min(img.width,img.height);
 canvas.width=canvas.height=200;
 canvas.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,200,200);img.close();
 return canvas.toDataURL('image/jpeg',0.87);
}
function startScreen(){
 root.innerHTML='<main class="welcome"><div class="intro"><div class="brand">'+brand+'</div><div><span class="eyebrow">RESEARCH WORKSPACE</span><h1>From first idea<br>to final defence.</h1><p>Keep your reading, research and writing together. Work offline on your own devices.</p></div>'+credit+'</div><section><h2>'+(box?'Welcome back':'Start your research workspace')+'</h2>'+(box?'<form id="unlock"><label>Workspace passphrase<input name="pass" type="password" required autofocus autocomplete="off"></label><button class="primary">Unlock workspace</button></form>':'<p>Begin with a blank project or adapt a nine-step schedule to your programme.</p>'+btn('Create a project  →','setup','','primary')+btn('Restore encrypted project','restore'))+'<div class="actions">'+btn('Terms of use','terms','','link')+btn('Privacy policy','privacy','','link')+'</div><p id="error" role="alert"></p><small>Your data stays on this device until you export or transfer it. Keep your passphrase and an encrypted backup in separate safe places.</small></section></main>';
 if(box)$('#unlock').onsubmit=async e=>{
  e.preventDefault();if(working)return;working=true;
  try{const res=await openBox(box,e.target.pass.value);res.value.projects.forEach(validate);vault=res.value;secret=res.secret;p=vault.projects.find(x=>x.id===vault.current);navigate(0)}catch(e){warn(e)}finally{working=false}
 };
}
function setup(edit=false){
 const a=edit?prof():{},first=!vault;
 form(edit?'Edit profile and project':'Create a project',
 '<h3>Scholar profile</h3>'+field('Display name','name',a.name,'text','required maxlength="100"')+field('Registration number','reg',a.reg)+field('Institution','institution',a.institution)+field('Programme or department','degree',a.degree)+field('Supervisor','supervisor',a.supervisor)+field('Photo · optional','image','','file','accept="image/png,image/jpeg,image/webp"')+(a.photo?field('Remove existing photo','remove',false,'check'):'')+
 '<h3>Project details</h3>'+field('Project or thesis title','title',a.title,'text','required maxlength="500"')+field('Currency code','currency',a.currency||'USD','text','required pattern="[A-Za-z]{3}"')+field('Start date','start',a.start||today(),'date','required')+field('Target date','target',a.target||add(today(),1095),'date','required')+field('Research question or summary','summary',a.summary,'area')+
 (edit?'':field('Schedule','starter','blank',[['blank','Start empty'],['yes','Use nine adaptable tasks']]))+
 (first?'<h3>Protect the workspace</h3><p class="wide">Use a unique passphrase. There is no reset or recovery service.</p>'+passFields():''),
 edit?'Save profile':'Create project',async d=>{
 const {image,remove,pass,again,starter,...values}=d;
 values.currency=values.currency.toUpperCase();
 values.photo=image?.size?await portrait(image):remove?'':a.photo||'';
 assert(values.title&&values.name,'Enter a name and project title.');
 assert(validDate(values.start)&&validDate(values.target)&&values.start<=values.target,'Check project dates.');
 if(edit)return saveProject({...p,profile:revision({...a,...values},a)});
 if(first)assert(pass===again,'The passphrases differ.');
 if(starter==='yes')assert(days(values.start,values.target)>=9,'Allow at least nine days for the template.');
 const project=fresh({...values,week:'Monday',words:'',accent:'Teal',hidden:[],labels:{},phases:'Definition\nReview\nInvestigation\nWriting\nSubmission'},starter==='yes');
 const sec=first?await derive(pass,b64(random(16))):secret;
 page=0;await commit({current:project.id,projects:[...(vault?.projects||[]),project]},sec);
 });
}
function preferences(){
 const a=prof();
 form('Personalise the planner',field('Week begins','week',a.week,['Monday','Sunday'])+field('Thesis word target','words',a.words,'number')+field('Colour accent','accent',a.accent,['Teal','Indigo','Plum','Forest'])+field('Default view','density',a.density,['Comfortable','Compact'])+
 field('Phases · one per line','phases',a.phases,'area','required')+'<p class="wide">Phases used by existing tasks remain available until reassigned. Hiding a page keeps its records.</p><h3>Menu labels and visibility</h3>'+
 scholarMenu.flatMap(([,ns])=>ns.map(n=>field(scholarNames[n],'label'+n,title(n),'text','maxlength="45"')+([0,11].includes(n)?'<span></span>':field('Show in menu','show'+n,!a.hidden.includes(n),'check')))).join(''),'Apply settings',async d=>{
 const labels={},hidden=[];scholarNames.forEach((_,n)=>{labels[n]=d['label'+n]||scholarNames[n];if(![0,11].includes(n)&&!d['show'+n])hidden.push(n)});
 const list=[...new Set(d.phases.split('\n').map(x=>x.trim()).filter(Boolean))];assert(list.length,'Enter a phase.');
 await saveProject({...p,profile:revision({...a,phases:list.join('\n'),labels,hidden,week:d.week,words:d.words,accent:d.accent,density:d.density},a)});
 });
}
function editTask(id,milestone=false){
 const r=byId(id)||{},s=r.start||today();
 form(id?'Edit task':milestone?'New milestone':'New task',field('Title','title',r.title,'text','required')+field('Phase','phase',r.phase||phase,phases())+field('Start','start',s,'date','required')+field('Deadline','due',r.due||s,'date','required')+field('Owner','owner',r.owner||prof().name)+field('Status','status',r.status,statuses)+field('Milestone','milestone',r.milestone||milestone,'check')+field('Date confirmed','confirmed',r.confirmed,'check')+field('Actual finish · for completed work','actual',r.actual,'date','max="'+today()+'"')+field('Budget estimate','cost',r.cost,'number')+field('Action and acceptance criteria','notes',r.notes,'area')+field('Blocker or next step','blocker',r.blocker,'area')+field('Completion or verification record','proof',r.proof,'area')+
 '<details class="wide"><summary>Prerequisites · '+(r.dep?.length||0)+'</summary>'+tasks().filter(x=>x.id!==id).map(x=>field(x.title,'dep',r.dep?.includes(x.id),'check','value="'+x.id+'"')).join('')+'</details>','Save task',async(d,f)=>{
 d.dep=new FormData(f).getAll('dep');d.actual=done(d)?d.actual||today():'';
 assert(d.status!=='Verified'||d.proof,'Add the verification record.');
 await saveItem({...r,...d,kind:2,confirmed:!!d.confirmed,milestone:!!d.milestone});
 });
}
const countWords=s=>(s||'').trim().split(/\s+/u).filter(Boolean).length;
function editRecord(k,id){
 const r=byId(id)||{},[noun,,states,fields]=scSchema[k];
 form((id?'Edit ':'New ')+noun,field('Title','title',r.title,'text','required')+field('Status','status',r.status,states)+fields.map(([key,label,type])=>field(label,key,r[key],type)+(type==='draft'?'<div class="wide row"><span id="wordcount"></span><select aria-label="Insert citation" id="citation">'+options([['','Insert citation'],...items(13).map(x=>[x.id,x.citekey||x.title])])+'</select></div>':'')).join('')+field('Linked task','task',r.task,2)+field('File in guide','file',r.file,7)+field('Tags or custom fields','extra',r.extra,'area')+(k===20&&r.history?.length?'<details class="wide"><summary>Earlier drafts</summary>'+r.history.map(x=>'<details><summary>'+esc(x.date)+'</summary><pre>'+esc(x.text)+'</pre></details>').join('')+'</details>':''),'Save record',async d=>{
 if(k===12&&d.doi)assert(!items(12).some(x=>x.id!==id&&norm(x.doi)===norm(d.doi)),'This DOI is already in your library.');
 if(k===20&&r.draft&&r.draft!==d.draft)d.history=[{date:r.modified,text:r.draft},...(r.history||[])];
 await saveItem({...r,...d,kind:k});
 });
 if(k===20){const area=$('[name=draft]');area.oninput=()=>$('#wordcount').textContent=countWords(area.value)+' words';area.oninput();
 $('#citation').onchange=e=>{const ref=byId(e.target.value);if(ref){area.setRangeText('[@'+(ref.citekey||ref.title)+']',area.selectionStart,area.selectionEnd,'end');area.oninput();area.focus();e.target.value=''}}}
}
const norm=s=>(s||'').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').trim();
function removeItem(id){
 const r=byId(id),dependents=tasks().filter(t=>t.dep.includes(id));
 assert(!dependents.length,'Required by '+dependents.map(x=>x.title).join(', ')+'. Remove those links first.');
 form('Remove record?','<p class="wide">Remove “'+esc(r.title)+'” from this project? The change will appear in future sync previews. Keep a backup if you may need it later.</p>','Remove',()=>saveItem({id,kind:r.kind,removed:true,title:'Removed record'}));
}
