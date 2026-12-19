'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const URL = 'https://bkyvlishboxyofxxftih.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_HUO_nC_Qtl4-fow0Hcd5dw_BKPEeqwd';
  const RETURN = 'https://cv-facile01.netlify.app/compte.html';
  const KEY = 'cv-facile-brouillon-v1', PREF = 'cv-facile-save-draft';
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
  function clean(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const out={};
    for(const k of ['first','last','job','email','phone','city','website','profile','skills','languages','interests','model','color','font','sector','cvLang','cvOrder','cvDensity'])if(typeof raw[k]==='string')out[k]=raw[k].slice(0,1800);
    for(const k of ['experience','education'])if(Array.isArray(raw[k]))out[k]=raw[k].slice(0,25).map(e=>Object.fromEntries(['title','place','date','description'].map(x=>[x,typeof e?.[x]==='string'?e[x].slice(0,1800):''])));
    return Object.keys(out).length?out:null;
  }
  function local(){try{return localStorage.getItem(PREF)==='off'?null:clean(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{return null;}}
  function refreshButtons(){
    const exists=!!local(); $('local-info').textContent=exists?'Un brouillon est disponible sur cet appareil.':'Aucun brouillon local disponible. Créez un CV et activez sa sauvegarde locale.';
    $('save').disabled=busy||!exists||!session; $('restore').disabled=busy||!remote||!session; $('delete').disabled=busy||!remote||!session; $('logout').disabled=busy;
  }
  function render(){
    $('auth').hidden=!!session||recovering; $('account').hidden=!session||recovering; $('recovery').hidden=!recovering;
    $('identity').textContent=session?.user?.email||''; refreshButtons();
  }
  function setMode(next){mode=next;const signup=next==='signup';$('form-title').textContent=signup?'Créer un compte test':'Se connecter';$('submit').textContent=signup?'Créer mon compte test':'Se connecter';$('password').autocomplete=signup?'new-password':'current-password';$('login-tab').classList.toggle('active',!signup);$('signup-tab').classList.toggle('active',signup);$('login-tab').setAttribute('aria-pressed',String(!signup));$('signup-tab').setAttribute('aria-pressed',String(signup));$('forgot').hidden=signup;status('');}
  async function action(fn){if(busy)return;busy=true;refreshButtons();$('submit').disabled=true;$('forgot').disabled=true;try{await fn();}catch(e){status(msg(e),true);}finally{busy=false;$('submit').disabled=false;$('forgot').disabled=false;refreshButtons();}}
  async function loadRemote(){
    if(!session)return; const uid=session.user.id;
    const {data,error}=await client.from('cv_drafts').select('content,updated_at').eq('user_id',uid).maybeSingle();
    if(error)throw error;
    if(session?.user?.id!==uid)return;
    remote=data||null;$('remote-info').textContent=remote?'Dernière sauvegarde : '+new Date(remote.updated_at).toLocaleString('fr-FR'):'Aucune copie en ligne pour le moment.';refreshButtons();
  }
  $('login-tab').onclick=()=>setMode('login'); $('signup-tab').onclick=()=>setMode('signup');
  $('auth-form').onsubmit=e=>{e.preventDefault();action(async()=>{
    const email=$('email').value.trim(),password=$('password').value;
    if(mode==='signup'){
      const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:RETURN}});if(error)throw error;
      status(data.session?'Compte créé.':'Si votre adresse est autorisée, vous recevrez un e-mail de confirmation.');
    }else{
      const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;status('Connexion réussie.');
    }
    $('password').value='';
  });};
  $('forgot').onclick=()=>action(async()=>{if(!$('email').checkValidity()){$('email').reportValidity();return;}const {error}=await client.auth.resetPasswordForEmail($('email').value.trim(),{redirectTo:RETURN});if(error)throw error;status('Si cette adresse est autorisée, un lien de réinitialisation vous sera envoyé.');});
  $('recovery-form').onsubmit=e=>{e.preventDefault();action(async()=>{const {error}=await client.auth.updateUser({password:$('new-password').value});if(error)throw error;$('new-password').value='';recovering=false;render();status('Mot de passe mis à jour.');await loadRemote();});};
  $('logout').onclick=()=>action(async()=>{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;session=null;remote=null;render();status('Vous êtes déconnecté.');});
  $('save').onclick=()=>action(async()=>{
    const content=local();if(!content||!session)return;
    if(!confirm('Envoyer une copie de votre CV (coordonnées et texte, sans photo) dans votre espace privé ? Cela remplace la copie en ligne précédente.'))return;
    const {error}=await client.from('cv_drafts').upsert({user_id:session.user.id,content,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;
    await loadRemote();status('Brouillon sauvegardé dans votre compte.');
  });
  $('restore').onclick=()=>action(async()=>{
    await loadRemote();const data=clean(remote?.content);if(!data)return;
    if(!confirm('Remplacer le brouillon présent sur cet appareil par la copie en ligne et activer sa conservation locale ?'))return;
    try{localStorage.setItem(KEY,JSON.stringify(data));localStorage.setItem(PREF,'on');}catch{status('Le stockage local est indisponible.',true);return;}status('Brouillon restauré. Ouvrez le générateur pour le modifier.');
  });
  $('delete').onclick=()=>action(async()=>{
    if(!session||!confirm('Supprimer définitivement la copie en ligne de ce CV ? Le brouillon local n’est pas supprimé.'))return;
    const {error}=await client.from('cv_drafts').delete().eq('user_id',session.user.id);if(error)throw error;await loadRemote();status('Copie en ligne supprimée.');
  });
  if(!window.supabase?.createClient){status('Le service de connexion n’a pas pu être chargé. Vous pouvez continuer sans compte.',true);return;}
  try{
    client=window.supabase.createClient(URL,PUBLIC_KEY,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
    client.auth.onAuthStateChange((event,next)=>{
      session=next; if(event==='PASSWORD_RECOVERY')recovering=true; if(event==='SIGNED_OUT'){recovering=false;remote=null;}
      render();
      if(next&&!recovering&&event!=='TOKEN_REFRESHED')setTimeout(()=>loadRemote().catch(e=>status(msg(e),true)),0);
      if(event==='INITIAL_SESSION')status(next?'Vous êtes connecté.':'');
    });
  }catch{status('Le service de connexion est momentanément indisponible.',true);}
})();
