import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const prior=process.env.REPOCITY_PRIOR_DIST
assert(prior,'Set REPOCITY_PRIOR_DIST to a previous production build')
let root=resolve(prior)
const current=resolve('dist')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
const server=createServer(async(request,response)=>{
  try{
    const pathname=new URL(request.url,'http://127.0.0.1').pathname
    const path=resolve(root,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname))
    if(!path.startsWith(root+sep))throw Error('Outside preview root')
    const body=await readFile(path)
    response.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream','Cache-Control':'no-cache'})
    response.end(body)
  }catch{
    response.writeHead(404)
    response.end()
  }
})

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try{
  browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
  const context=await browser.newContext()
  const page=await context.newPage()
  const errors=[]
  const failed=[]
  const documents=[]
  page.on('response',response=>{
    if(response.request().resourceType()==='document')documents.push([response.url(),response.status(),response.fromServiceWorker()])
  })
  page.on('requestfailed',request=>failed.push(request.url()+' '+request.failure()?.errorText))
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  const url='http://127.0.0.1:'+server.address().port+'/?verify=1'
  const modulePath=()=>page.locator('script[type=module]').first().getAttribute('src')
  const cachesForApp=()=>page.evaluate(async()=> (await caches.keys()).filter(name=>name.startsWith('repocity-')))
  await page.goto(url)
  await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.repoCity?.city.calls>1)
  const old=await modulePath()
  const readModels=()=>page.evaluate(()=>window.repoCity.city.monuments?.files.map(b=>b.monument.id)??[])
  const previousModels=await readModels()
  const before=await cachesForApp()
  assert.equal(before.length,1)

  root=current
  await page.reload()
  await page.waitForFunction(()=>window.repoCity?.city.calls>1)
  const next=await modulePath()
  const newModels=await readModels()
  assert.equal(newModels.length,6)
  assert(newModels.every(id=>!previousModels.includes(id)),'The previous landmark IDs must be respected after an upgrade')
  assert.notEqual(next,old,'An ordinary refresh must load the new entrypoint')
  const activated=await page.evaluate(async before=>{
    for(let i=0;i<80;i++){
      const names=await caches.keys()
      const controller=navigator.serviceWorker.controller
      if(controller?.state==='activated'&&names.length===1&&names[0]!==before[0]){
        const result=await new Promise(resolve=>{
          const channel=new MessageChannel()
          const timeout=setTimeout(()=>{channel.port1.close();resolve(null)},150)
          channel.port1.onmessage=event=>{clearTimeout(timeout);channel.port1.close();resolve(event.data)}
          controller.postMessage('repocity-build',[channel.port2])
        })
        if(result===names[0])return true
      }
      await new Promise(resolve=>setTimeout(resolve,200))
    }
    return false
  },before)
  assert(activated,'The updated service worker must be active and controlling the page')
  const after=await cachesForApp()
  assert(!after.includes(before[0]),'The old release cache should be removed')

  await context.setOffline(true)
  await page.reload()
  try{
    await page.waitForFunction(()=>window.repoCity?.city.calls>1,null,{timeout:12000})
  }catch(error){
    const cached=await page.evaluate(async()=>{
      const names=await caches.keys()
      return Promise.all(names.map(async name=>{
        const cache=await caches.open(name)
        const entry=(await (await cache.match('./index.html')).text()).match(/assets\/index-[^"]+\.js/)?.[0]
        return [name,entry,(await cache.keys()).map(request=>request.url)]
      }))
    })
    throw new Error('Updated build failed offline: '+JSON.stringify({errors,failed,cached,documents,entrypoint:await modulePath()}),{cause:error})
  }
  assert.equal(await modulePath(),next)
  await page.locator('#browse-landmarks').click()
  await page.locator('#world-catalog').click()
  const catalogSize=await page.locator('[data-catalog-id]').count()
  assert.equal(catalogSize,62)
  await page.locator('[data-catalog-id=canton]').click()
  assert.equal(await page.locator('#monument-name').textContent(),'Canton Tower')
  await page.locator('[data-preset="1"]').click()
  await page.waitForFunction(()=>document.getElementById('repo-name')?.textContent==='stablyai/orca')
  assert.deepEqual(errors,[])
  const result={ordinaryRefreshLoadedNewBuild:true,previousEntrypoint:old,newEntrypoint:next,previousModels,newModels,
    staleCacheRemoved:!after.includes(before[0]),updatedPresetWorksOffline:true,offlineCatalogSize:catalogSize}
  const path='screenshots/verification.json'
  const report=JSON.parse(await readFile(path,'utf8'))
  report.returningVisitor=result
  await writeFile(path,JSON.stringify(report,null,2)+'\n')
  console.log(result)
  await context.close()
}finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
