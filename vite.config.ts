import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'

export default defineConfig({
  base:'./',
  plugins:[{
    name:'repocity-pages',
    transformIndexHtml(html) {
      const url=process.env.PAGES_BASE_URL
      const image=url?new URL('og-cover.png',url.endsWith('/')?url:url+'/').href:'./og-cover.png'
      return html.replaceAll('__OG_IMAGE__',image.replaceAll('&','&amp;').replaceAll('"','&quot;'))
    },
    generateBundle(_options,bundle) {
      const files=Object.keys(bundle).map(name=>'./'+name)
      const cover='./public/og-cover.png'
      const fingerprint=createHash('sha256').update(files.join('|'))
      if(existsSync(cover))fingerprint.update(readFileSync(cover))
      const revision=fingerprint.digest('hex').slice(0,16)
      this.emitFile({type:'asset',fileName:'sw.js',source:`
const prefix='repocity-'+self.registration.scope+'-';
const name=prefix+'${revision}';
const assets=${JSON.stringify([...new Set(['./','./index.html','./mark.svg','./og-cover.png',...files])])};
const cached=async asset=>(await caches.open(name)).match(asset,{ignoreVary:true});
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(cache=>cache.addAll(assets.map(asset=>new Request(asset,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim().then(()=>caches.keys()).then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==name).map(key=>caches.delete(key))))));
self.addEventListener('message',event=>{
  if(event.data==='repocity-build')event.ports[0]?.postMessage(name);
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
  const navigation=event.request.mode==='navigate'||event.request.destination==='document';
  if(navigation||url.pathname.endsWith('/og-cover.png')){
    const fallback=navigation?'./index.html':'./og-cover.png';
    event.respondWith(fetch(url.href,{cache:'no-store',credentials:'same-origin'}).catch(()=>cached(fallback)));
  }else{
    event.respondWith(caches.open(name).then(cache=>cache.match(event.request,{ignoreVary:true})).then(hit=>hit||fetch(event.request)));
  }
});
      `})
    },
  }],
  build:{chunkSizeWarningLimit:3300},
})
