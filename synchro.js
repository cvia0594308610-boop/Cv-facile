(async()=>{
 const status=t=>$('#cloudStatus').textContent=t;
 const retry=$('#retryCloud'),server=$('#useServer'),mine=$('#useMine'),guest=$('#useGuest');
 try{
 const client=window.supabase.createClient('https://bkyvlishboxyofxxftih.supabase.co','sb_publishable_HUO_nC_Qtl4-fow0Hcd5dw_BKPEeqwd',{auth:{storage:sessionStorage,storageKey:'cvfacile-auth-v3',persistSession:true,detectSessionInUrl:false}});
 const {data:{session},error}=await client.auth.getSession();
 if(error)throw error;
 if(!session){sessionStorage.removeItem('cvfacile-auth-v3');location.replace('/compte.html');return}
 const uid=session.user.id,key='cv-pending-'+uid;
 const table=()=>client.from('cv_drafts');
 const read=async()=>{const {data,error}=await table().select('content,updated_at').eq('user_id',uid).maybeSingle();if(error)throw error;return data};
 let row=await read(),version=row?.updated_at||null,dirty=false,sending=false,conflict=false,timer,previous;
 const pending=JSON.parse(sessionStorage.getItem(key)||'null');
 const draft=()=>{const {photo,...content}=state;return content};
 function display(content){
   readDraft(content);
   for(const [k,v] of Object.entries(selectKeys))if(!Array.from($('#'+k).options).some(o=>o.value===state[k]))state[k]=v;
   previous=JSON.stringify(draft());bindFields();entries();update();renderSuggestions();
 }
 function keep(){sessionStorage.setItem(key,JSON.stringify({version,content:draft()}))}
 function warn(){conflict=true;server.hidden=mine.hidden=false;retry.hidden=true;status('Votre CV a changé ailleurs. Quelle version souhaitez-vous garder ?')}
 async function flush(){
   if(!dirty||sending||conflict)return;
   sending=true;retry.hidden=true;status('Enregistrement…');
   const content=draft(),snapshot=JSON.stringify(content);
   try{
     const updated_at=new Date(Math.max(Date.now(),(Date.parse(version)||0)+1)).toISOString();
     const q=version?table().update({content,updated_at}).eq('user_id',uid).eq('updated_at',version):table().insert({user_id:uid,content,updated_at});
     const {data,error}=await q.select('updated_at').maybeSingle();
     if(error&&error.code!=='23505')throw error;
     if(!data){warn();return}
     version=data.updated_at;
     if(snapshot===JSON.stringify(draft())){dirty=false;sessionStorage.removeItem(key);status('✓ CV enregistré en ligne')}
     else{keep();setTimeout(flush,0)}
   }catch{status('Enregistrement en attente. Gardez cet onglet ouvert.');retry.hidden=false}
   finally{sending=false}
 }
 function changed(){
   const now=JSON.stringify(draft());if(previous===now)return;
   previous=now;dirty=true;guest.hidden=true;
   try{keep()}catch{status('Stockage temporaire indisponible.')}
   if(conflict)return;
   status('Enregistrement…');clearTimeout(timer);timer=setTimeout(flush,550);
 }
 display(pending?.content||row?.content);
 scheduleCloud=changed;
 $('.layout').inert=false;$('#mobileMenu').inert=false;
 retry.onclick=flush;
 if(pending){dirty=true;if(pending.version!==version)warn();else flush()}
 else if(row)status('✓ Votre dernier CV est ouvert');
 else{
   status('Chaque modification sera enregistrée en ligne.');
   try{const local=JSON.parse(localStorage.getItem(KEY)||'null');
     if(local&&hasContent(local)){guest.hidden=false;guest.onclick=()=>{if(!confirm('Copier le brouillon de cet appareil dans ce compte, sans la photo ?'))return;display(local);previous='';changed()}}
   }catch{}
 }
 async function resolve(useMine){
   if(!confirm(useMine?'Remplacer la version en ligne par les modifications visibles ici ?':'Abandonner les modifications de cet onglet et ouvrir le dernier CV en ligne ?'))return;
   try{row=await read();version=row?.updated_at||null;server.hidden=mine.hidden=true;conflict=false;
     if(useMine){keep();flush()}else{dirty=false;sessionStorage.removeItem(key);display(row?.content);status('Version en ligne ouverte.')}
   }catch{warn()}
 }
 server.onclick=()=>resolve(false);mine.onclick=()=>resolve(true);
 addEventListener('online',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 window.addEventListener('beforeunload',e=>{if(dirty){flush();e.preventDefault();e.returnValue=''}});
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){status('Session expirée. Reconnectez-vous dans Mon compte.');$('.layout').inert=true;$('#mobileMenu').inert=true}});
 }catch{status('Ouverture impossible. Vérifiez votre connexion ou reconnectez-vous dans Mon compte.');retry.hidden=false}
})();
