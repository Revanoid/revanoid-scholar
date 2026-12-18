'use strict';
(()=>{
 const isolated=window.top!==window;
 if(isolated){document.body.hidden=true;return}
 const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const hint=installed?'Keep a separate encrypted backup. Removing this app can erase local data.':
 'On iPhone or iPad, open in Safari, choose Share → Add to Home Screen, then open Scholar from its icon before starting a project. The installed app may have separate storage.';
 let status='Preparing offline access…',state='pending';
 function show(){
  const container=document.querySelector('.welcome section')||([9,11].includes(page)&&document.querySelector('#view'));
  if(!container||container.querySelector('.offline-info'))return;
  const box=document.createElement('div');
  box.className='offline-info';
  const badge=document.createElement('strong');
  badge.setAttribute('role','status');
  badge.textContent=status;badge.dataset.state=state;
  const message=document.createElement('span');message.textContent=hint;
  box.append(badge,message);
  if(container.id==='view')container.querySelector('.top').after(box);
  else container.querySelector('h2').after(box);
 }
 function update(value,code){
  status=value;state=code;
  for(const badge of document.querySelectorAll('.offline-info strong')){
   badge.textContent=status;badge.dataset.state=state;
  }
 }
 new MutationObserver(show).observe(root,{childList:true,subtree:true});
 show();
 const failed=()=>update('Offline setup incomplete. Reopen online to retry.','error');
 async function enable(){
   if(!window.isSecureContext||!('serviceWorker' in navigator))return failed();
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   function watch(){
    const worker=reg.installing;
    if(!worker)return;
    worker.addEventListener('statechange',()=>{
     if(worker.state==='redundant'&&!reg.active)failed();
     if(worker.state==='installed'&&reg.active)update('Update ready. Close all Scholar windows and reopen.','ready');
    });
   }
   watch();reg.addEventListener('updatefound',watch);
   await navigator.serviceWorker.ready;
   update(reg.waiting?'Update ready. Close all Scholar windows and reopen.':'Ready offline','ready');
 }
 enable().catch(failed);
 document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('obscured',document.hidden));
})();
