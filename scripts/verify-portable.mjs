import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const file=pathToFileURL(resolve('output/RepoCity.html')).href
const errors=[],extraRequests=[]
const browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},acceptDownloads:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('request',request=>{
    const url=request.url()
    if(!url.startsWith('data:')&&!url.startsWith('blob:')&&url!==file)extraRequests.push(url)
  })
  await page.goto(file)
  await page.locator('#viewport canvas').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'output/portable-preview.png'})
  const view=selector=>page.locator(selector)
  const choose=selector=>view(selector).click()
  const name=()=>view('#monument-name').textContent()
  const collection=()=>view('[data-monument]').evaluateAll(rows=>rows.map(r=>({id:r.dataset.monument,name:r.querySelector('strong').textContent})))
  await view('#landmark-pins button').first().waitFor()
  await choose('#browse-landmarks')
  const first=await collection()
  assert.equal(first.length,6)
  await page.reload()
  await view('#landmark-pins button').first().waitFor()
  await choose('#browse-landmarks')
  const next=await collection()
  assert.equal(next.filter(m=>!first.some(a=>m.id===a.id)).length,6)
  await choose('[data-monument='+next[0].id+']')
  assert.equal(await name(),next[0].name)
  await choose('#next-monument')
  assert.equal(await name(),next[1].name)
  await choose('#monument-gallery')
  await choose('#shuffle-landmarks')
  await choose('#browse-landmarks')
  assert((await collection()).every((m,i)=>m.id!==next[i].id))
  await choose('#reset-landmarks')
  await choose('#browse-landmarks')
  assert.deepEqual(await collection(),next)
  await choose('#world-catalog')
  assert.equal(await view('[data-catalog-id]').count(),62)
  const sprite=await view('.model-preview').first().evaluate(el=>getComputedStyle(el).backgroundImage.slice(0,32))
  assert(sprite.includes('data:image/webp'),'Portable thumbnails must be embedded')
  for(const [id,label] of [['heaven','Temple of Heaven'],['redeemer','Christ the Redeemer'],['boca','La Bombonera']]){
    await choose('[data-catalog-id="'+id+'"]')
    assert.equal(await name(),label)
    await choose('#monument-gallery')
    await choose('#world-catalog')
  }
  await choose('#close-search')
  for(const [index,repo] of ['shadcn-ui/ui','stablyai/orca','mrdoob/three.js','shadcn-ui/ui'].entries()){
    await view('[data-preset]').nth(index%3).click()
    await page.waitForFunction(repo=>document.getElementById('repo-name')?.textContent===repo,repo)
    await choose('#browse-landmarks')
    assert((await view('[data-monument]').count())>0)
    await choose('#close-search')
  }
  await choose('#worlds')
  await view('.worlds canvas').waitFor()
  await choose('#world-machine')
  await choose('#world-close')
  for(const index of [1,2,0]){
    const theme=view('[data-theme]').nth(index)
    await theme.click()
    assert.equal(await theme.getAttribute('aria-pressed'),'true')
  }
  const pending=page.waitForEvent('download')
  await choose('#snap')
  const image=await readFile(await (await pending).path())
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(image.readUInt32BE(16),1600)
  assert.equal(image.readUInt32BE(20),900)
  assert(image.length>150000)
  assert.deepEqual(errors,[])
  assert.deepEqual(extraRequests,[])
  console.log('The single file passed offline with the 62-model catalog, presets, themes, both experimental views, and a 1600 x 900 PNG.')
}finally{await browser.close()}
