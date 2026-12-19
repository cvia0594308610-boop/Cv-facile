/* CV Facile — mesure d'audience facultative, sans collecte avant accord. */
(() => {
 'use strict';
 const ID='G-HMQ2NVEYC0',KEY='cv-facile-audience-v1',MAX_AGE=180*24*60*60*1000;
 let started=false,choice=null,banner=null;
 const flag='ga-disable-'+ID;
 window[flag]=true;
 window.dataLayer=window.dataLayer||[];
 window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
 window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 function getChoice(){try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&['yes','no'].includes(saved.value)&&Date.now()-saved.date<MAX_AGE&&saved.date<=Date.now())return saved.value}catch{}return null}
 function storeChoice(value){choice=value;try{localStorage.setItem(KEY,JSON.stringify({value,date:Date.now()}))}catch{}}
 function cleanPage(url){try{const u=new URL(url,location.origin);return u.origin+u.pathname}catch{return ''}}
 function cleanReferrer(){try{return document.referrer?new URL(document.referrer).origin+'/':''}catch{return ''}}
 function start(){
  if(choice!=='yes'||started)return;
  started=true;window[flag]=false;
  window.gtag('consent','update',{analytics_storage:'granted'});
  window.gtag('js',new Date());
  const safeLocation=cleanPage(location.href);
  window.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:15552000,cookie_update:false,page_location:safeLocation,page_referrer:cleanReferrer()});
  window.gtag('event','page_view',{send_to:ID,page_location:safeLocation,page_referrer:cleanReferrer(),page_title:document.title});
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ID);document.head.append(script);
 }
 function deleteCookies(){try{for(const entry of document.cookie.split(';')){const name=entry.trim().split('=')[0];if(name==='_ga'||name.startsWith('_ga_')){document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax';document.cookie=name+'=; Max-Age=0; Path=/; Domain='+location.hostname+'; SameSite=Lax'}}}catch{}}
 function stop(){
  window[flag]=true;window.gtag('consent','update',{analytics_storage:'denied'});deleteCookies();
 }
 function choose(value){storeChoice(value);if(value==='yes'){if(started){window[flag]=false;window.gtag('consent','update',{analytics_storage:'granted'})}else start()}else stop();if(banner){banner.hidden=true}}
 function build(){
  const style=document.createElement('style');style.textContent='.cv-audience{position:fixed;bottom:12px;left:12px;right:12px;max-width:510px;margin:0 auto;background:#fff;color:#172b35;border:1px solid #cdd9d5;border-radius:14px;padding:14px 16px;box-shadow:0 6px 26px #172b3533;z-index:90;font:14px/1.45 system-ui,sans-serif}.cv-audience[hidden]{display:none!important}.cv-audience strong{font-size:15px}.cv-audience p{margin:5px 0 11px;color:#42545b;font-size:13px}.cv-audience-actions{display:flex;gap:8px}.cv-audience-actions button{flex:1;background:#176b59;border:1px solid #176b59;color:#fff;border-radius:8px;font:650 13px system-ui;min-height:44px;padding:8px;cursor:pointer}.cv-audience-manage{display:block;color:#176b59;margin:10px auto 110px;padding:9px 14px;border:1px solid #cdd9d5;border-radius:8px;background:#fff;font:650 12px system-ui;cursor:pointer}.cv-audience a{color:#176b59}.cv-audience button:focus-visible,.cv-audience-manage:focus-visible{outline:3px solid #8bcbbb;outline-offset:2px}@media print{.cv-audience,.cv-audience-manage{display:none!important}}';document.head.append(style);
  banner=document.createElement('section');banner.className='cv-audience';banner.setAttribute('role','region');banner.setAttribute('aria-label','Choix de la mesure d’audience');banner.hidden=choice!==null;
  const title=document.createElement('strong');title.textContent='Mesure d’audience facultative';
  const p=document.createElement('p');p.textContent='Acceptez-vous Google Analytics pour nous aider à comprendre les visites ? Vous pouvez refuser sans perdre aucune fonctionnalité. ';
  const a=document.createElement('a');a.href='/confidentialite.html';a.textContent='En savoir plus';p.append(a);
  const buttons=document.createElement('div');buttons.className='cv-audience-actions';
  const no=document.createElement('button');no.type='button';no.textContent='Refuser';no.onclick=()=>choose('no');
  const yes=document.createElement('button');yes.type='button';yes.textContent='Accepter';yes.onclick=()=>choose('yes');
  buttons.append(no,yes);banner.append(title,p,buttons);document.body.append(banner);
  const manage=document.createElement('button');manage.type='button';manage.className='cv-audience-manage';manage.textContent='Gérer mes choix de mesure d’audience';manage.onclick=()=>{banner.hidden=false;no.focus()};document.body.append(manage);
 }
 choice=getChoice();
 if(choice==='yes')start();else if(choice==='no')stop();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
})();
