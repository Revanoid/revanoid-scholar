'use strict';
// The data model is shared by both native shells. Dates are local civil days.
const statuses=['Planned','In progress','Blocked','Complete','Verified'];
const today=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const add=(a,d)=>new Date(Date.parse(a)+d*86400000).toISOString().slice(0,10);
const done=t=>statuses.indexOf(t.status)>2;
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const stamp=()=>new Date().toISOString();
const clone=x=>JSON.parse(JSON.stringify(x));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const validDate=d=>typeof d==='string' && /^[12]\d{3}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&add(d,0)===d;
const revision=(obj,old)=>({...obj,id:old?.id||uid(),rev:uid(),parents:old?[old.rev,...old.parents].slice(0,100):[],modified:stamp()});
function active(p,k){return p.items.filter(r=>!r.removed&&(k===undefined||r.kind===k))}
function schedule(tasks){
 const lookup=new Map(tasks.map(t=>[t.id,t])),busy=new Set(),plan=new Map();
 function visit(t){
   assert(t,'A prerequisite is missing.');if(plan.has(t.id))return plan.get(t.id);
   assert(!busy.has(t.id),'Circular dependency. Change the prerequisites.');
   busy.add(t.id);
   assert(validDate(t.start)&&validDate(t.due)&&t.due>=t.start&&statuses.includes(t.status),'Check the start, deadline and status.');
   const prev=t.dep.map(id=>visit(lookup.get(id))),blocked=prev.some(x=>!done(x.t));
   assert(!done(t)||!blocked,'Finish prerequisites first. Reopen dependent tasks before reopening a prerequisite.');
   const start=prev.reduce((s,x)=>x.end>=s?add(x.end,1):s,t.start);
   const end=done(t)?t.actual:add(start,days(t.start,t.due));
   assert(validDate(end),'A finish date is missing or outside the supported date range.');
   const row={t,start,end,gap:days(t.due,end),blocked};
   busy.delete(t.id);plan.set(t.id,row);return row;
 }
 [...tasks].sort((a,b)=>a.due.localeCompare(b.due)||a.start.localeCompare(b.start)).forEach(visit);
 return [...plan.values()];
}
function fresh(info,starter){
 const p={id:uid(),profile:revision(info),items:[]};
 if(starter){
 const tasks=['Define a research question','Map the literature','Agree on the study design','Check permissions and access','Collect and document evidence','Analyse findings','Review the draft','Submit the thesis','Prepare for the defence'];
 const width=Math.max(1,Math.floor(days(info.start,info.target)/tasks.length));
 tasks.forEach((title,i)=>p.items.push(revision({kind:2,title,phase:info.phases.split('\n')[Math.floor(i*5/tasks.length)],start:add(info.start,i*width),due:add(info.start,(i+1)*width-1),status:statuses[0],milestone:[2,3,6,7,8].includes(i),dep:i?[p.items[i-1].id]:[],owner:info.name})));
 }return p;
}
function validate(p){
 const key=x=>typeof x==='string'&&/^[0-9a-f]{24}$/.test(x);
 const prof=p.profile;
 assert(key(p.id)&&prof&&typeof prof.title==='string'&&prof.title.trim()&&typeof prof.name==='string'&&prof.name.trim()&&typeof prof.phases==='string'&&prof.phases.trim()&&validDate(prof.start)&&validDate(prof.target)&&prof.start<=prof.target&&Array.isArray(p.items),'Invalid project details.');
 assert(!prof.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(prof.photo),'Invalid portrait.');
 assert(Array.isArray(prof.hidden)&&prof.hidden.every(Number.isInteger)&&typeof prof.currency==='string'&&/^[A-Z]{3}$/.test(prof.currency),'Check the currency or menu.');
 const seen=new Set(),live=new Map(active(p).map(r=>[r.id,r]));
 for(const r of [prof,...p.items]){
   assert(key(r.id)&&key(r.rev)&&!seen.has(r.id)&&Array.isArray(r.parents)&&r.parents.every(key)&&typeof r.modified==='string','Invalid record identity.');
   seen.add(r.id);
   if(r===prof||r.removed)continue;
   assert(typeof r.title==='string'&&r.title.trim()&&Number.isInteger(r.kind)&&([2,7].includes(r.kind)||Object.hasOwn(scSchema,r.kind)),'Check the record title and type.');
   if(r.kind===7)assert(typeof r.bytes==='string'&&/^[A-Za-z0-9+/]*={0,2}$/.test(r.bytes)&&r.bytes.length<=15000000,'Invalid attachment.');
   if(r.kind===2)assert(Array.isArray(r.dep)&&r.dep.every(key)&&typeof r.phase==='string'&&r.phase.trim(),'Select a phase and valid dependencies.');
   for(const [name,kind] of [['task',2],['file',7],...(scSchema[r.kind]?.[3]||[]).map(([a,,k])=>[a,k])]){
     if(typeof kind==='number'&&r[name])assert(live.get(r[name])?.kind===kind,'“'+r.title+'” still links to this record. Unlink it before removing it.');
   }
 }
 schedule(active(p,2));
 return p;
}
// Compare lineage instead of trusting the clocks of different machines.
function compare(a,b){
 assert(a.id===b.id,'This is a different project.');
 const edits=[], conflicts=[];
 for(const incoming of [b.profile,...b.items]){
   const current=incoming===b.profile?a.profile:a.items.find(r=>r.id===incoming.id);
   if(current&&(current.rev===incoming.rev||current.parents.includes(incoming.rev)))continue;
   if(!current||incoming.parents.includes(current.rev))edits.push(incoming);
   else conflicts.push({current,incoming});
 }
 return {edits,conflicts};
}
function merge(a,b,choices){
 const {edits,conflicts}=compare(a,b);
 for(const {current,incoming} of conflicts){
  const c=choices[current.id];
  assert(c==='here'||c==='there','Decide every conflicting change.');
  const resolved=revision(c==='here'?current:incoming,current);
  resolved.parents=[...new Set([incoming.rev,...resolved.parents,...incoming.parents])].slice(0,100);
  edits.push(resolved);
 }
 const out=clone(a);
 for(const r of edits){if(r.id===a.profile.id)out.profile=r;
 else {const i=out.items.findIndex(x=>x.id===r.id);if(i<0)out.items.push(r);else out.items[i]=r}}
 return validate(out);
}
const enc=new TextEncoder(),dec=new TextDecoder();
function b64(bytes){let t='';for(let i=0;i<bytes.length;i+=24576)t+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));return t}
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
async function derive(pass,salt){
 const raw=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un64(salt),iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 return {key,salt};
}
async function seal(data,secret){
 const iv=random(12),payload=enc.encode(JSON.stringify(data));
 assert(payload.length<=80*1024*1024,'Workspace limit reached. Keep large datasets externally and record paths.');
 return {format:'Revanoid-1',salt:secret.salt,iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},secret.key,payload)))};
}
async function openBox(box,pass){
 try{
   assert(box.format==='Revanoid-1'&&un64(box.salt).length===16&&un64(box.iv).length===12,'Invalid file');
   const secret=await derive(pass,box.salt);
   const value=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(box.iv)},secret.key,un64(box.data))));
   return {value,secret};
 }catch{throw Error('Incorrect passphrase or damaged backup. No changes made.')}
}
let db,token;
async function connect(){
 db=await new Promise((ok,fail)=>{
 const req=indexedDB.open('revanoid-scholar',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('encrypted');
 req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
 });
 const row=await new Promise((ok,fail)=>{const r=db.transaction('encrypted').objectStore('encrypted').get('current');r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
 token=row?.token;return row?.box;
}
async function persist(value,secret){
 const box=await seal(value,secret),next=uid();
 return new Promise((ok,fail)=>{
 const tx=db.transaction('encrypted','readwrite'),store=tx.objectStore('encrypted'),read=store.get('current');
 let conflict=false;
 read.onsuccess=()=>{if(read.result?.token!==token){conflict=true;tx.abort();return}
 store.put({box,token:next},'current')};
 tx.oncomplete=()=>{token=next;ok(box)};
 tx.onabort=()=>fail(Error(conflict?'Workspace changed elsewhere. Reopen the app before editing.':'Save failed. Check free space and storage permissions.'));
 });
}
