/* Installation PWA. La boîte d'installation est déclenchée uniquement par un clic. */
(() => {
 'use strict';
 let promptEvent=null, button=null, message=null;
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 function refresh(){if(button)button.hidden=standalone()}
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;refresh()});
 window.addEventListener('appinstalled',()=>{promptEvent=null;if(message)message.textContent='CV Facile a été installé.';if(button)button.hidden=true});
 async function install(){
  if(standalone())return;
  if(promptEvent){const event=promptEvent;promptEvent=null;try{await event.prompt();const choice=await event.userChoice;if(message)message.textContent=choice.outcome==='accepted'?'Installation acceptée sur votre appareil.':'Vous pourrez installer CV Facile plus tard.'}catch{if(message)message.textContent='Ouvrez le menu du navigateur et choisissez Installer l’application.'};return}
  if(message)message.textContent=/iPhone|iPad|iPod/i.test(navigator.userAgent)?'Dans Safari, appuyez sur Partager puis Sur l’écran d’accueil.':'Dans Chrome, ouvrez le menu ⋮ puis Installer l’application ou Ajouter à l’écran d’accueil. Si cette option est absente, ouvrez le site dans Chrome et réessayez.';
 }
 function init(){
  button=document.querySelector('[data-pwa-install]');message=document.querySelector('[data-pwa-message]');
  if(button){button.addEventListener('click',install);refresh()}
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
