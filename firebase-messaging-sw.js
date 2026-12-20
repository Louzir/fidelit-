// Service worker : réception des notifications push + installation sur l'écran d'accueil
// Chaque push affiche TOUJOURS une notification (obligatoire sur iPhone, sinon Apple supprime l'abonnement).
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
// Le manifeste Android est généré par la page (logo du dashboard) et stocké dans le cache ; sinon on sert le fichier manifest.json du site
self.addEventListener('fetch',e=>{
  if(new URL(e.request.url).pathname.endsWith('/manifest.json'))
    e.respondWith(caches.open('dyn').then(c=>c.match(e.request.url)).then(r=>r||fetch(e.request)));
});
// Logo de la boutique (Réglages), enregistré par la carte dans le cache ; sinon l'icône de la carte fidélité
const logoIcon=()=>caches.open('dyn').then(c=>c.match(new URL('logo-boutique',self.registration.scope).href)).then(async r=>{
  if(!r)return null;const t=r.headers.get('content-type')||'image/png',b=new Uint8Array(await r.arrayBuffer());let s='';
  for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return 'data:'+t+';base64,'+btoa(s)}).catch(()=>null);
self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch(x){}
  const d=p.data||{},n=p.notification||{};
  const title=d.title||n.title||'Notification',body=d.body||n.body||'';
  e.waitUntil(Promise.all([
    // icon = logo dans la notification ; badge = petite icône blanche de la barre d'état Android (iPhone utilise l'icône de l'app)
    logoIcon().then(logo=>self.registration.showNotification(title,{body,icon:logo||new URL('icons/icon-192.png',self.registration.scope).href,badge:new URL('icons/badge-96.png',self.registration.scope).href,
      data:{link:d.link||(p.fcmOptions&&p.fcmOptions.link)||''}})),
    // la carte ouverte se met à jour tout de suite (nouveaux tampons, cloche)
    clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage({t:'push',title,body}))).catch(()=>{})]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const u=new URL((e.notification.data&&e.notification.data.link)||self.registration.scope,self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if(c.url==u&&'focus' in c)return c.focus()}
    return clients.openWindow(u)}));
});
