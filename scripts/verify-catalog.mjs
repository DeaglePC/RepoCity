// External verification uses only the visible UI. The same check runs on
// localhost and the deployed Pages site without the local renderer hooks.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'

const base=new URL(process.env.REPOCITY_URL??'http://127.0.0.1:4173/')
const browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
const local=['localhost','127.0.0.1'].includes(base.hostname)
const prefix=local?'output/local-':'output/pages-'
const errors=[],report={errors,pins:[],inspected:[],mobile:false}
const original=new Set(['eiffel','petronas','pearl','clock','taipei','needle','khalifa','empire','pisa','opera','taj','giza'])
try{
  await mkdir('output',{recursive:true})
  const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'})
  page.setDefaultTimeout(20000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',event=>{if(event.type()==='error')errors.push(event.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const loc=s=>page.locator(s)
  const click=s=>loc(s).click()
  const waitName=async(name)=>{
    await page.waitForFunction(name=>document.querySelector('#monument-name').textContent===name&&
      document.querySelector('#inspector').dataset.pinned==='true'&&!document.querySelector('#inspector').hidden,name)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  }
  const open=async()=>{
    await click(await loc('#monument-gallery').isVisible()?'#monument-gallery':'#browse-landmarks')
    await click('#world-catalog')
  }
  // A returning visitor can arrive with six IDs from the 12-model release.
  if(local)await page.addInitScript(()=>{
    const key='repocity-landmarks-0.33643323881551623'
    if(!sessionStorage.getItem(key))sessionStorage.setItem(key,'pisa,clock,giza,khalifa,petronas,pearl')
  })
  await page.goto(base.href)
  await loc('#landmark-pins button').first().waitFor()
  assert.equal(await page.evaluate(()=>typeof window.repoCity),'undefined')
  await open()
  const catalog=await loc('[data-catalog-id]').evaluateAll(rows=>rows.map(b=>({id:b.dataset.catalogId,name:b.querySelector('strong').textContent,
    location:b.querySelector('span').textContent,present:b.querySelector('small').className==='in-city'})))
  assert.equal(catalog.length,62)
  for(const key of ['id','name'])assert.equal(new Set(catalog.map(m=>m[key])).size,62)
  assert.equal(catalog.filter(m=>!original.has(m.id)).length,50)
  assert.equal(catalog.filter(m=>m.present).length,6)
  const sprite=await loc('.model-preview').first().evaluate(async el=>{
    const texture=new Image()
    texture.src=getComputedStyle(el).backgroundImage.slice(5,-2)
    await texture.decode()
    return [texture.naturalWidth,texture.naturalHeight]
  })
  assert.deepEqual(sprite,[1152,1152])
  report.catalog=catalog.length
  report.entry=await loc('script[type=module]').first().getAttribute('src')
  await click('#close-search')
  // Exercise actual nameplates, rather than opening the inspector with an API.
  for(let draw=0;draw<9&&report.pins.length<3;draw++){
    if(draw)await click('[data-preset="0"]')
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await loc('#landmark-pins button').first().waitFor()
    const pins=await loc('#landmark-pins button').allTextContents()
    assert(pins.length>0&&pins.length<=2)
    const entry=catalog.find(m=>pins.includes(m.name)&&!original.has(m.id)&&!report.pins.includes(m.id))
    if(!entry)continue
    await loc('#landmark-pins button').filter({hasText:entry.name}).first().click()
    await waitName(entry.name)
    const path=await loc('#file-path').textContent()
    assert(path.length)
    assert((await loc('#file-link').getAttribute('href')).includes('/blob/'))
    report.pins.push(entry.id)
    await click('#home')
  }
  assert(report.pins.length>=3,'Three distinct new skyline labels must be clickable')
  console.log('Clicked new skyline labels:',report.pins)
  const searches={wall:'Great Wall of China',heaven:'Tiantan',sagrada:'Sagrada Familia',gherkin:'30 St Mary Axe',simbel:'Ramesses II',boca:'Boca Juniors Stadium',lalibela:'Bete Giyorgis',hallgrim:'Reykjavik',harbour:'Sydney Harbor Bridge'}
  for(const model of catalog){
    await open()
    await loc('#query').fill(searches[model.id]??model.name)
    const chosen=loc('[data-catalog-id="'+model.id+'"]')
    assert.equal(await chosen.count(),1,model.name+' must have exactly one catalog result')
    await chosen.click()
    await waitName(model.name)
    const place=await loc('#monument-city').textContent()
    assert(model.location.startsWith(place+' · '),model.name)
    assert.match(await loc('#file-link').getAttribute('href'),/^https:\/\/github\.com\/shadcn-ui\/ui\/blob\//)
    const path=await loc('#file-path').textContent()
    assert((await loc('#file-link').getAttribute('href')).endsWith(path.split('/').map(encodeURIComponent).join('/')))
    assert.equal(await loc('#file-count').textContent(),'6,580')
    if(['canton','heaven','sagrada','harbour','boca','liberty','wall','lalibela','simbel','lotus','golden','bridge','himeji'].includes(model.id)){
      await page.mouse.move(5,150)
      await page.screenshot({path:prefix+model.id+'.png'})
    }
    report.inspected.push({id:model.id,path})
  }
  await click('#monument-gallery')
  await click('#reset-landmarks')
  await click('#browse-landmarks')
  const restored=await loc('[data-monument]').evaluateAll(rows=>rows.map(r=>r.dataset.monument))
  assert.equal(new Set(restored).size,6)
  await click('#close-search')
  await page.setViewportSize({width:390,height:844})
  await open()
  await loc('#query').fill('China')
  assert(await loc('[data-catalog-id]').count()>=7)
  await click('[data-catalog-id=heaven]')
  await waitName('Temple of Heaven')
  await page.screenshot({path:prefix+'china-mobile.png'})
  const bounds=await loc('#inspector').boundingBox()
  assert(bounds.x>=0&&bounds.x+bounds.width<=391&&bounds.y+bounds.height<844)
  report.mobile=true
  await click('#home')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  await open()
  assert.equal(await loc('[data-catalog-id]').count(),62)
  await click('[data-catalog-id=golden]')
  await waitName('Golden Gate Bridge')
  report.offline=true
  assert.deepEqual(errors,[])
  console.log('Verified 62 unique catalog models in the real city, aliases, links, phone and offline.')
}finally{
  await writeFile(prefix+'catalog-verification.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
