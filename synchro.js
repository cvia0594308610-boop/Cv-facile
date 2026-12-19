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
 let row=await read(),version=row?.updated_at||null,dirty=false,sending=false,conflict=false,timer,retryTimer,previous,attempts=0,expired=false;
 const pending=JSON.parse(sessionStorage.getItem(key)||'null');
 const draft=()=>{const {photo,...content}=state;return content};
 const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
 const matches=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 function display(content){
   readDraft(content);
   for(const [k,v] of Object.entries(selectKeys))if(!Array.from($('#'+k).options).some(o=>o.value===state[k]))state[k]=v;
   previous=JSON.stringify(draft());bindFields();entries();update();renderSuggestions();
 }
 function keep(){sessionStorage.setItem(key,JSON.stringify({version,content:draft()}))}
 function warn(){conflict=true;server.hidden=mine.hidden=false;retry.hidden=true;status('Votre CV a changé ailleurs. Quelle version souhaitez-vous garder ?')}
 async function flush(){
   if(!dirty||sending||conflict||expired)return;
   clearTimeout(retryTimer);
   sending=true;retry.hidden=true;status('Enregistrement…');
   const content=draft(),snapshot=JSON.stringify(content);
   // La base limite chaque brouillon JSON à 256 Kio ; conserver la saisie et rester explicite en cas de dépassement.
   if(new TextEncoder().encode(snapshot).length>250000){sending=false;status('CV trop volumineux pour la sauvegarde en ligne. Réduisez le texte ou téléchargez le PDF.');return}
   try{
     const updated_at=new Date(Math.max(Date.now(),(Date.parse(version)||0)+1)).toISOString();
     const q=version?table().update({content,updated_at}).eq('user_id',uid).eq('updated_at',version):table().insert({user_id:uid,content,updated_at});
     const {data,error}=await q.select('updated_at').maybeSingle();
     if(error&&error.code!=='23505')throw error;
     if(!data){warn();return}
     version=data.updated_at;attempts=0;
     if(snapshot===JSON.stringify(draft())){dirty=false;sessionStorage.removeItem(key);status('✓ CV enregistré en ligne')}
     else{try{keep()}catch{status('Stockage temporaire indisponible. Gardez cet onglet ouvert.')}setTimeout(flush,0)}
   }catch(error){
     if(error?.code==='23514'){status('CV trop volumineux pour la sauvegarde en ligne. Réduisez le texte ou téléchargez le PDF.');return}
     status('Enregistrement en attente. Vos modifications restent dans cet onglet.');retry.hidden=false;
     // Les erreurs persistantes restent visibles et peuvent être relancées manuellement.
     if(!expired&&!conflict&&attempts<4)retryTimer=setTimeout(flush,1500*Math.pow(2,attempts++));
   }
   finally{sending=false}
 }
 function changed(){
   const now=JSON.stringify(draft());if(previous===now)return;
   previous=now;dirty=true;attempts=0;guest.hidden=true;clearTimeout(retryTimer);
   try{keep()}catch{status('Stockage temporaire indisponible.')}
   if(conflict)return;
   status('Enregistrement…');clearTimeout(timer);timer=setTimeout(flush,550);
 }
 display(pending?.content||row?.content);
 scheduleCloud=changed;
 $('.layout').inert=false;$('#mobileMenu').inert=false;
 retry.onclick=()=>{attempts=0;flush()};
 if(pending){
   // Une requête a pu réussir juste avant la fermeture de la page : ne pas demander une résolution inutile.
   if(row&&matches(row.content,pending.content)){sessionStorage.removeItem(key);status('✓ Votre dernier CV est ouvert')}
   else{dirty=true;if(pending.version!==version)warn();else flush()}
 }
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
     if(useMine){dirty=true;attempts=0;keep();await flush()}else{clearTimeout(timer);clearTimeout(retryTimer);dirty=false;sessionStorage.removeItem(key);display(row?.content);status('Version en ligne ouverte.')}
   }catch{warn()}
 }
 server.onclick=()=>resolve(false);mine.onclick=()=>resolve(true);
 addEventListener('online',()=>{attempts=0;flush()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 window.addEventListener('beforeunload',e=>{if(dirty){flush();e.preventDefault();e.returnValue=''}});
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){expired=true;clearTimeout(timer);clearTimeout(retryTimer);status('Session expirée. Reconnectez-vous dans Mon compte, dans cet onglet, pour retrouver vos modifications en attente.');retry.hidden=true;$('.layout').inert=true;$('#mobileMenu').inert=true}});
 }catch{status('Ouverture impossible. Vérifiez votre connexion ou reconnectez-vous dans Mon compte.');retry.hidden=false}
})();
