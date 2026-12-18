'use strict';
function navigate(n){
 page=n;filter=phase=state='';matrix=false;modal.close();render();scrollTo(0,0);
}
function syncClock(){
 const clock=$('#clock');
 if(clock)clock.innerHTML=new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})+'<strong>'+new Date().toLocaleTimeString('en-US',{hour12:true})+'</strong>';
 if(today()!==clockDay){clockDay=today();if(p&&!modal.open)render()}
}
function render(){
 const a=prof(),names=a.name.split(/\s+/),initials=names.slice(0,2).map(x=>x[0]).join('').toUpperCase();
 const visible=n=>!a.hidden.includes(n),group=scholarMenu.find(([,ns])=>ns.includes(page))[0];
 const nav=scholarMenu.map(([label,ns])=>ns.some(visible)?'<h4>'+label+'</h4>'+ns.filter(visible).map(n=>go(n,schIcon(n)+'<span>'+esc(title(n))+'</span>',page===n?'selected':'')).join(''):'').join('');
 const photo=a.photo?'<img alt="" src="'+esc(a.photo)+'">':'<i>'+esc(initials)+'</i>';
 document.body.className=a.density==='Compact'?'compact':'';
 document.documentElement.style.setProperty('--accent',({Indigo:'#3945a2',Plum:'#893765',Forest:'#2b6746'})[a.accent]||'#086d68');
 root.innerHTML='<aside><div class="brand">'+brand+'</div><nav>'+nav+'</nav>'+credit+'</aside><div id="shade" data-a="menu"></div><div class="desk"><header>'+btn('☰','menu','','toggle')+'<div class="crumb">'+esc(group.split(' · ')[1])+' &nbsp; / &nbsp; <b>'+esc(title(page))+'</b></div>'+btn(photo+'<span>'+esc(a.name)+'<small>'+esc(a.reg||a.degree)+'</small></span>','profile','','person')+'<div class="actions">'+btn('<svg height="19" width="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-label="Search"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>','search','','search')+'<div id="clock"></div>'+btn('Lock','lock','','lock')+'</div></header><main id="view"></main></div><div id="tabs">'+[0,3,7,5].filter(visible).map(n=>go(n,schIcon(n)+esc(({0:'Home',3:'Week',7:'Files',5:'Evidence'})[n]),page===n?'selected':'')).join('')+btn('☰<span>More</span>','menu')+'</div>';
 const selected=$('nav .selected');if(selected)$('nav').scrollTop=Math.max(0,selected.offsetTop-$('nav').clientHeight*0.6);
 $('.toggle').setAttribute('aria-label','Toggle navigation');$('.search').setAttribute('aria-label','Search workspace');
 syncClock();document.title=scholarNames[page]+' · Revanoid Scholar';
 const s=schedule(tasks());
 if(page===0)$('#view').innerHTML=home(s);
 else if([9,10,11].includes(page))$('#view').innerHTML=workspace();
 else{
 const k=[1,2,3,6,24].includes(page)?2:page,schema=scSchema[k];
 const actions=(page===12?btn(matrix?'Cards':'Compare','matrix'):'')+(page===6||page===12?btn('CSV','csv'):'')+btn('+ '+(k===2?page===24?'Milestone':'Task':k===7?'Add files':'New '+schema[0]),'new',k,'primary');
 const text=({1:'Solid bars show planned windows. Hatched bars show a later dependency finish.',2:'Prerequisites appear first. Complete them to unlock dependent work.',3:'Open tasks that overlap this week, plus missed deadlines.',6:'Finish is based on dependency order and planned duration, or an actual completion date.',7:'Import local copies into your encrypted workspace. Up to 10 MiB each.',24:'Milestones are tasks. Change them here or in the checklist.'})[page]||schema?.[1];
 const statusesHere=k===2?statuses:schema?.[2];
 $('#view').innerHTML=viewTitle(title(page),text,actions)+'<div class="filters"><input type="search" id="find" aria-label="Filter" placeholder="Search this page…" value="'+esc(filter)+'">'+(k===2||k===7?'<select aria-label="Filter groups" id="phase">'+options([['',k===2?'All phases':'All folders'],...(k===2?phases():[...new Set(items(7).map(x=>x.folder))])],phase)+'</select>':'')+(statusesHere?'<select aria-label="Filter status" id="state">'+options([['','All statuses'],...statusesHere],state)+'</select>':'')+btn('Reset','reset')+'</div><div id="listing"></div>';
 $('#find').oninput=e=>{filter=e.target.value;list(s)};
 if($('#phase'))$('#phase').onchange=e=>{phase=e.target.value;list(s)};
 if($('#state'))$('#state').onchange=e=>{state=e.target.value;list(s)};
 list(s);
 }
}
const match=(r,f=filter)=>Object.entries(r).some(([k,v])=>k!=='bytes'&&typeof v==='string'&&v.toLowerCase().includes(f.toLowerCase()));
const total=(k,field)=>items(k).reduce((a,r)=>a+(Number(r[field])||0),0);
const meter=(x,y)=>'<progress max="'+(y||1)+'" value="'+x+'"></progress>';
const metric=(k,name,num,desc)=>go(k,'<span>'+schIcon(k)+esc(name)+'</span><strong>'+esc(num)+'</strong><small>'+esc(desc)+'</small>','metric');
const editLink=r=>btn(esc(r.title),'edit',r.id,'link name');
const badge=t=>tag(t.status,done(t)?'ok':t.status==='Blocked'?'bad':'');
const tools=r=>'<div class="actions">'+btn('Edit','edit',r.id)+btn('Remove','remove',r.id,'danger')+'</div>';
const table=(columns,rows)=>'<div class="scroll"><table><thead><tr>'+columns.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(col=>'<td>'+col+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function deadlines(rows){
 return rows.length?table(['Task','Phase','Deadline','Finish','Difference','Status'],rows.map(({t,end,gap})=>[editLink(t),esc(t.phase),dt(t.due)+'<small>'+(t.confirmed?'Confirmed':'Target')+'</small>',dt(end)+'<small>'+(done(t)?'Actual':'By dependency')+'</small>',tag(gap===0?'On date':Math.abs(gap)+' d '+(gap>0?'late':'early'),gap>0?'bad':'ok'),badge(t)])):blank('No matching deadlines.');
}
function home(s){
 const a=prof(),open=s.filter(x=>!done(x.t)),missed=open.filter(x=>x.t.due<today()),next=open.find(x=>!x.blocked&&x.t.status!=='Blocked'),words=items(20).reduce((n,r)=>n+countWords(r.draft),0);
 const planned=total(4,'planned'),spent=total(4,'spent'),left=days(today(),a.target);
 return '<article class="hero"><div class="eyebrow">PROJECT OVERVIEW</div><h1>'+esc(a.title)+'</h1><p>'+esc([a.degree,a.institution].filter(Boolean).join('  ·  ')||a.name)+'</p><div class="row"><span>'+dt(a.start)+' &nbsp; → &nbsp; '+dt(a.target)+'</span>'+btn('Edit project','profile')+'</div></article>'+
 '<div class="metrics">'+metric(2,'Tasks',s.length-open.length+' / '+s.length,missed.length+' past due')+metric(24,'Target',Math.abs(left)+' days',left<0?'Past project target':'Until project target')+metric(12,'Library',items(12).length,items(5).length+' evidence records')+metric(20,'Writing',words.toLocaleString(),a.words?'Target '+a.words+' words':'Words drafted')+'</div>'+
 '<div class="columns">'+panel('What to do next',next?'<h3>'+editLink(next.t)+'</h3><p>'+esc(next.t.notes||next.t.phase)+'</p>'+tag(dt(next.t.due),next.t.due<today()?'bad':'')+finish(next):blank(open.length?'Review blocked tasks and prerequisites.':'Add a task to plan your next step.'),btn('+ Task','new',2,'primary'))+
 panel('Phase timeline',phases().map(name=>{const rows=tasks().filter(t=>t.phase===name);return rows.length?'<div class="row"><b>'+esc(name)+'</b><small>'+dt(rows.map(t=>t.due).sort().pop())+'</small></div>'+meter(rows.filter(done).length,rows.length):''}).join('')||blank('Your task phases appear here.'),go(1,'View Gantt →'))+'</div>'+
 panel('Key deadlines',deadlines(open.sort((a,b)=>a.t.due.localeCompare(b.t.due)).sort((a,b)=>Number(b.t.milestone)-Number(a.t.milestone)).slice(0,6)),go(6,'All deadlines →'))+
 '<div class="columns">'+panel('Research decisions',items(8).filter(r=>r.decision).sort(recent).slice(0,3).map(r=>'<p>'+editLink(r)+'<br>'+esc(r.decision)+'</p>').join('')||blank('Record decisions in a committee review.'),go(8,'Review →'))+
 panel('Project budget','<h2>'+esc(money(spent))+'</h2><p>Spent of '+esc(money(planned))+' allocated</p>'+meter(spent,planned)+tag(money(planned-spent)+' remaining',spent>planned?'bad':'ok'),go(4,'Budget →'))+'</div>';
}
function finish({t,blocked}){
 return done(t)?'':blocked?tag('Waiting on prerequisite'):btn('✓ Finish','finish',t.id,'finish');
}
function taskCards(rows){
 return rows.map(x=>{const t=x.t;
 return '<section class="task"><div class="row"><div>'+tag(t.phase)+(t.milestone?tag('Milestone','ok'):'')+badge(t)+'</div>'+finish(x)+'</div><h3>'+editLink(t)+'</h3><div class="meta">'+esc(t.owner)+' · '+dt(t.start)+' → '+dt(t.due)+(t.due<today()&&!done(t)?tag('Overdue','bad'):'')+(x.gap>0?tag(x.gap+' d late','bad'):'')+'</div><p>'+esc(t.blocker||t.notes)+'</p><div class="row"><div>'+(t.dep.length?'After '+t.dep.map(id=>editLink(byId(id))).join(', '):'')+'</div>'+tools(t)+'</div></section>'}).join('')||blank('No matching tasks.');
}
function gantt(rows){
 if(!rows.length)return blank('Add a task to begin the timeline.');
 const from=rows.map(x=>x.t.start).sort()[0],to=rows.flatMap(x=>[x.end,x.t.due]).sort().pop(),span=days(from,to)+1;
 const bar=(a,b,cls)=>'<i class="'+cls+'" style="left:'+days(from,a)*100/span+'%;width:'+(days(a,b)+1)*100/span+'%"></i>';
 return '<section class="scroll"><div class="timeline"><div class="line"><b>Task</b><div class="row">'+Array.from({length:Math.min(5,span)},(_,i)=>'<small>'+dt(add(from,Math.round((span-1)*i/Math.min(4,span-1||1))))+'</small>').join('')+'</div></div>'+rows.map(({t,end,start,gap})=>'<div class="line"><div>'+editLink(t)+'<small>'+dt(t.due)+'</small></div><div class="track" title="'+dt(t.start)+' to '+dt(t.due)+'">'+bar(t.start,t.due,done(t)?'green':'blue')+(gap>0&&!done(t)?bar(start,end,'delay'):'')+'</div></div>').join('')+'</div></section>';
}
function week(rows){
 const d=today(),start=add(d,-((new Date(d+'T12:00').getDay()+(prof().week==='Monday'?6:0))%7)),end=add(start,6);
 const pending=rows.filter(x=>!done(x.t));
 const groups=[['Missed before this week',pending.filter(x=>x.t.due<start)],...Array.from({length:7},(_,i)=>[dt(add(start,i)),pending.filter(x=>x.t.due===add(start,i))]),['In progress beyond this week',pending.filter(x=>x.t.start<=end&&x.t.due>end)],['Finished this week',rows.filter(x=>done(x.t)&&x.t.actual>=start&&x.t.actual<=end)]];
 return '<h3>'+dt(start)+' – '+dt(end)+'</h3>'+groups.map(([name,x])=>'<details class="group" '+(x.length?'open':'')+'><summary>'+name+' · '+x.length+'</summary>'+taskCards(x)+'</details>').join('');
}
const recent=(a,b)=>b.modified.localeCompare(a.modified);
function plot(s){
 const pts=(s||'').split('\n').map(x=>x.split(',').map(Number)).filter(a=>a.length===2&&a.every(Number.isFinite)).slice(0,1000);
 if(pts.length<2)return '';
 const scale=i=>{const vals=pts.map(x=>x[i]),lo=Math.min(...vals),hi=Math.max(...vals);return v=>(v-lo)/(hi-lo||1)};
 const x=scale(0),y=scale(1);
 return '<svg viewBox="0 0 320 130" role="img" aria-label="Plot of recorded x and y values"><path d="M10 6V120H315" stroke="#889eb6" fill="none"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="'+pts.map(([a,b])=>(14+295*x(a))+','+(115-100*y(b))).join(' ')+'"/></svg>';
}
function recordCard(r){
 const fields=scSchema[r.kind][3];
 return '<details class="record"><summary>'+schIcon(r.kind)+'<span>'+esc(r.title)+'<small>'+esc([r.date||r.year,r.authors||r.category,r.kind===20?countWords(r.draft)+' words':''].filter(Boolean).join(' · '))+'</small></span>'+tag(r.status)+'</summary><div class="inside">'+tools(r)+(r.kind===17?plot(r.series):'')+
 [...fields,['task','Linked task',2],['file','File',7],['extra','Tags and custom fields']].map(([k,label,t])=>!r[k]?'':'<h4>'+esc(label)+'</h4>'+(t===7&&canView(byId(r[k]))?btn(esc(byId(r[k]).title),'view',r[k],'link'):typeof t==='number'?editLink(byId(r[k])):'<pre>'+esc(r[k])+'</pre>')).join('')+'</div></details>';
}
function list(s){
 let html='';
 if([1,2,3,6,24].includes(page)){
 const rows=s.filter(({t})=>match(t)&&(!phase||phase===t.phase)&&(!state||state===t.status)&&(page!==24||t.milestone));
 html=page===1?gantt(rows):page===3?week(rows):page===6?deadlines(rows.sort((a,b)=>a.t.due.localeCompare(b.t.due))):taskCards(rows);
 }else{
 const rows=items(page).filter(r=>match(r)&&(!state||r.status===state)&&(!phase||phase===r.folder)).sort(recent);
 html='<p>'+rows.length+' of '+items(page).length+' records</p>';
 if(page===7)html+=[...new Set(rows.map(r=>r.folder))].sort().map(folder=>'<details open class="group"><summary>'+schIcon(7)+esc(folder)+'</summary>'+rows.filter(r=>r.folder===folder).map(r=>'<section class="row"><div>'+(canView(r)?btn(esc(r.title),'view',r.id,'link name'):editLink(r))+'<small>'+Math.ceil(r.bytes.length*0.75/1024)+' KiB</small></div><div class="actions">'+(canView(r)?btn('View','view',r.id,'primary')+btn('Edit','edit',r.id):'')+btn('Save copy','exportFile',r.id)+(window.Scholar||navigator.canShare&&navigator.share?btn('Share','share',r.id):'')+btn('Remove','remove',r.id,'danger')+'</div></section>').join('')+'</details>').join('');
 else{
 if(page===4)html+=panel('Budget summary','Allocated '+esc(money(total(4,'planned')))+' · Spent '+esc(money(total(4,'spent')))+' · Task estimates '+esc(money(total(2,'cost'))));
 if(page===20)html+=panel('Writing progress',items(21).map(c=>{const words=rows.filter(r=>r.chapter===c.id).reduce((a,r)=>a+countWords(r.draft),0);return '<p>'+editLink(c)+' · '+words+' / '+esc(c.words||'—')+' words</p>'+meter(words,+c.words)}).join('')||go(21,'Set up chapters →'));
 html+=page===12&&matrix?table(['Paper','Study','Methods','Findings','Limitations','Relevance'],rows.map(r=>[editLink(r),...[r.study,r.methods,r.findings,r.limits,r.use].map(esc)])):'<div class="records">'+rows.map(recordCard).join('')+'</div>';
 }
 if(!rows.length)html+=blank('No records match this view. Use the add button above or reset filters.');
 }
 $('#listing').innerHTML=html;
}
function workspace(){
 if(page===10)return viewTitle(title(page),'Each project keeps its own scholar profile, files and schedule.',btn('+ Project','setup','','primary'))+vault.projects.map(x=>panel(x.profile.title,esc(x.profile.name)+' · '+dt(x.profile.target),x===p?tag('Current','ok'):btn('Open','switch',x.id))).join('');
 if(page===11)return viewTitle(title(page),'Manage the current project and this device.')+panel('Profile and project',esc(prof().name)+' · '+esc(prof().title),btn('Edit profile','profile'))+panel('Layout and planning','Rename pages, choose an accent, change phases and hide unused sections.',btn('Personalise','prefs'))+panel('Workspace security','Your passphrase protects all projects on this device. Old backups retain their original passphrase.',btn('Change passphrase','password'))+panel('Revanoid Scholar · 1.2.0',credit+'<p>Open source under Apache License 2.0.</p>','<div class="actions">'+btn('Terms','terms')+btn('Privacy','privacy')+btn('Licences','license')+'</div>');
 return viewTitle(title(page),'Move a project between devices without a cloud account.')+panel('1. Export this project','<p>The encrypted snapshot includes the profile, records, tasks and imported files. Save it to a USB drive or send the file privately to your other device. Share its passphrase separately.</p>',btn('Export encrypted copy','export','','primary'))+panel('2. Review another copy','<p>Choose a .scholar file. Preview incoming edits and pick which version to keep for each conflict. Unrelated projects open separately.</p>',btn('Import or compare','restore'))+panel('3. Sync back','Back up both copies first. After applying changes, send an encrypted return copy to the first device and review it there. No background transfers.');
}
