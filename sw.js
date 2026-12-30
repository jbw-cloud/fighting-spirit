/* Fighting Spirit : les fichiers du jeu sont chiffres sur le serveur ; ils sont ouverts ici, sur l'appareil, avec la cle de la famille. */
const BASE=self.registration.scope,JEU=BASE+'jeu/',C='fs-fichiers',PAGE=['','index.html','icone-b-180.png','icone-b-512.png','fond.jpg','titre.woff2','texte.woff2','app.webmanifest'];
let K=null,L=null;const mem=new Map();
const cle=async()=>{if(K)return K;const r=await(await caches.open('fs-cle')).match(BASE+'cle');if(!r)return null;return K=await crypto.subtle.importKey('raw',await r.arrayBuffer(),'AES-GCM',false,['decrypt'])};
const brut=async(n,frais)=>{const c=await caches.open(C),u=BASE+n;let r=frais?null:await c.match(u);if(!r){try{r=await fetch(u,{cache:frais?'no-cache':'default'});if(!r.ok)throw Error(r.status);await c.put(u,r.clone())}catch(e){r=await c.match(u);if(!r)throw e}}return r.arrayBuffer()};
const ouvre=async(n,frais)=>{const b=await brut(n,frais),k=await cle();return crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b,0,12)},k,new Uint8Array(b,12))};
const liste=frais=>{if(!L||frais)L=ouvre('d/liste',true).then(b=>JSON.parse(new TextDecoder().decode(b))).catch(e=>{L=null;throw e});return L};
const menage=async()=>{const l=await liste(),ok=new Set(Object.values(l).map(f=>BASE+f[0]).concat(BASE+'d/liste',PAGE.map(p=>BASE+p))),c=await caches.open(C);for(const q of await c.keys())if(!ok.has(q.url))await c.delete(q)};
const contenu=n=>{if(!mem.has(n)){if(mem.size>5)mem.delete(mem.keys().next().value);mem.set(n,ouvre(n).catch(e=>{mem.delete(n);throw e}))}return mem.get(n)};
/* une adresse du jeu, a la racine (iPhone, iPad : une seule adresse, donc pas de barre) ou sous jeu/ */
const rel=u=>decodeURIComponent(u.slice((u.startsWith(JEU)?JEU:BASE).length).split(/[?#]/)[0]);
const sert=async(q,url)=>{if(!await cle())return Response.redirect(BASE,302);let p=rel(url)||'index.html';if(p!=='index.html'&&PAGE.includes(p))return porte(q,BASE+p);
 if(p==='_tout')return new Response(JSON.stringify(Object.keys(await liste())),{headers:{'content-type':'application/json'}});
 const garde=p.startsWith('_garde/');if(garde)p=p.slice(7);const f=(await liste(p==='index.html'&&q.mode==='navigate'))[p];if(!f)return new Response('absent',{status:404});
 if(garde){await brut(f[0]);return new Response(null,{status:204})}
 const b=await contenu(f[0]),n=b.byteLength,h={'content-type':f[1],'accept-ranges':'bytes','cache-control':'no-store'},m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range')||'');
 if(m&&(m[1]||m[2])){const a=m[1]?+m[1]:Math.max(0,n-+m[2]),z=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;if(a>z)return new Response(null,{status:416,headers:{'content-range':`bytes */${n}`}});return new Response(b.slice(a,z+1),{status:206,headers:{...h,'content-range':`bytes ${a}-${z}/${n}`,'content-length':String(z-a+1)}})}
 return new Response(b,{headers:{...h,'content-length':String(n)}})};
const porte=async(q,u)=>{const n=u.split(/[?#]/)[0];try{const r=await fetch(q.mode==='navigate'?q:n);if(r.ok){const c=r.clone();caches.open(C).then(k=>k.put(n,c)).catch(()=>{})}return r}catch(e){const r=await caches.match(n);if(!r)throw e;return r}};
const racine=async(q,u)=>{try{if(await cle()&&await(await caches.open('fs-cle')).match(BASE+'direct')){const r=await sert(q,BASE);if(r.ok)return r}}catch{}return porte(q,u)};
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(PAGE.map(p=>BASE+p))).catch(()=>{}))});
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('message',e=>{if(e.data==='cle'){K=L=null;mem.clear();e.waitUntil(cle().then(()=>e.ports[0]?.postMessage('ok')))}else if(e.data==='menage')e.waitUntil(menage().catch(()=>{}))});
addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET')return;if(u.startsWith(JEU))e.respondWith(sert(e.request,u).catch(()=>new Response('hors connexion',{status:503})));
 else if(u.startsWith(BASE)&&!u.startsWith(BASE+'d/')&&!u.endsWith('sw.js')){const p=rel(u);if(!PAGE.includes(p))e.respondWith(sert(e.request,u).catch(()=>new Response('hors connexion',{status:503})));
  else if((p===''||p==='index.html')&&e.request.mode==='navigate')e.respondWith(racine(e.request,u));else e.respondWith(porte(e.request,u))}});
