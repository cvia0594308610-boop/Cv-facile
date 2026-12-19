'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const URL = 'https://bkyvlishboxyofxxftih.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_HUO_nC_Qtl4-fow0Hcd5dw_BKPEeqwd';
  const RETURN = 'https://cv-facile01.netlify.app/compte.html';
  const storageKey='cvfacile-auth-v3';
  let client, session = null, remote = null, mode = 'login', recovering = false, busy = false;
  const status = (text,error=false) => { $('status').textContent=text; $('status').classList.toggle('error',error); };
  const msg = e => {
    const code=e?.code || '', m=String(e?.message||'');
    if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'||/rate limit/i.test(m))return 'Trop de tentatives. Réessayez un peu plus tard.';
    if(code==='email_not_confirmed')return 'Confirmez votre adresse avec le lien reçu par e-mail.';
    if(code==='invalid_credentials')return 'Adresse ou mot de passe incorrect.';
    if(/email address not authorized|email.*not.*authorized/i.test(m))return 'Les e-mails ne sont actuellement disponibles que pour les membres de l’équipe test.';
    if(code==='weak_password')return 'Choisissez un mot de passe plus robuste.';
    return 'Impossible de terminer cette action. Vérifiez votre connexion et réessayez.';
  };
  function refreshButtons(){
    $('delete').disabled=busy||!remote||!session; $('logout').disabled=busy; $('google-login').disabled=busy;
  }
  function render(){
    $('auth').hidden=!!session||recovering; $('account').hidden=!session||recovering; $('recovery').hidden=!recovering;
    $('identity').textContent=session?.user?.email||''; refreshButtons();
  }
  function setMode(next){mode=next;const signup=next==='signup';$('form-title').textContent=signup?'Créer un compte test':'Se connecter';$('submit').textContent=signup?'Créer mon compte test':'Se connecter';$('password').autocomplete=signup?'new-password':'current-password';$('login-tab').classList.toggle('active',!signup);$('signup-tab').classList.toggle('active',signup);$('login-tab').setAttribute('aria-pressed',String(!signup));$('signup-tab').setAttribute('aria-pressed',String(signup));$('forgot').hidden=signup;status('');}
  async function action(fn){if(busy)return;busy=true;refreshButtons();$('submit').disabled=true;$('forgot').disabled=true;try{await fn();}catch(e){status(msg(e),true);}finally{busy=false;$('submit').disabled=false;$('forgot').disabled=false;refreshButtons();}}
  async function loadRemote(){
    if(!session)return; const uid=session.user.id;
    const {data,error}=await client.from('cv_drafts').select('updated_at').eq('user_id',uid).maybeSingle();
    if(error)throw error;
    if(session?.user?.id!==uid)return;
    remote=data||null;$('remote-info').textContent=remote?'Dernière sauvegarde : '+new Date(remote.updated_at).toLocaleString('fr-FR'):'Aucune copie en ligne pour le moment.';refreshButtons();
  }
  $('login-tab').onclick=()=>setMode('login'); $('signup-tab').onclick=()=>setMode('signup');
  $('auth-form').onsubmit=e=>{e.preventDefault();action(async()=>{
    const email=$('email').value.trim(),password=$('password').value;
    if(mode==='signup'){
      const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:RETURN}});if(error)throw error;
      if(data.session)location.replace('/');status(data.session?'Compte créé.':'Si votre adresse est autorisée, vous recevrez un e-mail de confirmation.');
    }else{
      const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;location.replace('/');
    }
    $('password').value='';
  });};
  $('forgot').onclick=()=>action(async()=>{if(!$('email').checkValidity()){$('email').reportValidity();return;}const {error}=await client.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:RETURN});if(error)throw error;status('Si cette adresse est autorisée, un lien de réinitialisation vous sera envoyé.');});
  $('recovery-form').onsubmit=e=>{e.preventDefault();action(async()=>{const {error}=await client.auth.updateUser({password:$('new-password').value});if(error)throw error;$('new-password').value='';recovering=false;render();status('Mot de passe mis à jour.');await loadRemote();});};
  $('logout').onclick=()=>action(async()=>{const uid=session.user.id;if(sessionStorage.getItem('cv-pending-'+uid)&&!confirm('Des modifications ne sont pas encore synchronisées. Se déconnecter et les abandonner ?'))return;const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;sessionStorage.removeItem('cv-pending-'+uid);session=null;remote=null;render();status('Vous êtes déconnecté.');});
  $('delete').onclick=()=>action(async()=>{
    if(!session||!confirm('Supprimer définitivement la copie en ligne de ce CV ? Le brouillon local n’est pas supprimé.'))return;
    const {error}=await client.from('cv_drafts').delete().eq('user_id',session.user.id);if(error)throw error;sessionStorage.removeItem('cv-pending-'+session.user.id);await loadRemote();status('Copie en ligne supprimée.');
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  if(!window.supabase?.createClient){status('Le service de connexion n’a pas pu être chargé. Vous pouvez continuer sans compte.',true);return;}
  try{
    const params=new URLSearchParams(location.search);
    const startGoogle=params.get('login')==='google';
    const callback=params.has('code')&&sessionStorage.getItem('cv-google')==='pending';
    const denied=params.has('error')||new URLSearchParams(location.hash.slice(1)).has('error');
    client=window.supabase.createClient(URL,PUBLIC_KEY,{auth:{persistSession:true,storage:sessionStorage,storageKey,autoRefreshToken:true,detectSessionInUrl:!callback&&!startGoogle,flowType:(startGoogle||callback)?'pkce':'implicit'}});
    if(startGoogle||callback){
      history.replaceState(null,'','/compte.html');
      (async()=>{
        try{
          if(startGoogle){
            sessionStorage.setItem('cv-google','pending');
            const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:RETURN,queryParams:{prompt:'select_account'}}});
            if(error)throw error;
          }else{
            const {data,error}=await client.auth.exchangeCodeForSession(params.get('code'));
            if(error||!data.session)throw error||Error();
            sessionStorage.removeItem('cv-google');location.replace('/');
          }
        }catch{sessionStorage.removeItem('cv-google');location.replace('/compte.html?error=google');}
      })();
      return;
    }
    if(denied){sessionStorage.removeItem('cv-google');history.replaceState(null,'','/compte.html');}
    $('google-login').onclick=()=>location.assign('/compte.html?login=google');
    fetch(URL+'/auth/v1/settings',{headers:{apikey:PUBLIC_KEY},cache:'no-store'})
      .then(r=>r.ok?r.json():null).then(cfg=>{const enabled=cfg?.external?.google===true;$('google-option').hidden=!enabled;$('provider-note').textContent=enabled?'Microsoft, Apple et Facebook restent en préparation.':'Google et les autres connexions sont en cours de configuration.'}).catch(()=>{});
    client.auth.onAuthStateChange((event,next)=>{
      session=next; if(event==='PASSWORD_RECOVERY')recovering=true; if(event==='SIGNED_OUT'){recovering=false;remote=null;}
      render();
      if(next&&!recovering&&event!=='TOKEN_REFRESHED')setTimeout(()=>loadRemote().catch(e=>status(msg(e),true)),0);
      if(event==='INITIAL_SESSION')status(denied?'Connexion interrompue. Réessayez ou utilisez votre adresse e-mail.':next?'Vous êtes connecté.':'',denied);
    });
  }catch{status('Le service de connexion est momentanément indisponible.',true);}
})();
