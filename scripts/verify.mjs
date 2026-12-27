import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { auditSnapshots } from './audit.mjs'

const base=new URL(process.env.REPOCITY_URL ?? 'http://127.0.0.1:4173/')
base.searchParams.set('verify','1')
const browser=await chromium.launch({
  channel:process.env.REPOCITY_BROWSER,
  args:['--enable-unsafe-swiftshader'],
})
const folder='screenshots'
const errors=[]
const report={}
const watch=page=>{
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('pageerror',error=>errors.push(error.message))
}
const shown=async (page,selector)=>page.locator(selector).waitFor({state:'visible'})
const text=async (page,selector,value)=>page.waitForFunction(([selector,value])=>document.querySelector(selector)?.textContent===value,[selector,value])
const sites=page=>page.evaluate(()=>window.repoCity.city.monuments.files.map(b=>[b.path,b.monument.id,b.x,b.z]))
function assertFresh(before,after) {
  assert.equal(after.length,6)
  assert.equal(new Set(after.map(site=>site[1])).size,6)
  const positions=rows=>rows.map(([path,,x,z])=>[path,x,z])
  assert.deepEqual(positions(after),positions(before))
  const seen=new Set(before.map(site=>site[1]))
  assert(after.every(site=>!seen.has(site[1])),'All six slots should avoid the previous draw')
}
async function checkPins(page){
  await shown(page,'#landmark-pins button:first-child')
  const pins=await page.locator('#landmark-pins button').evaluateAll(nodes=>nodes.map(el=>{
    const r=el.getBoundingClientRect()
    const b=window.repoCity.city.monuments.files.find(f=>f.monument.name===el.textContent)
    const tip=window.repoCity.city.camera.position.clone().set(b.x,b.h,b.z).project(window.repoCity.city.camera)
    const stem=r.left+r.width/2+parseFloat(getComputedStyle(el).getPropertyValue('--stem-x'))
    return {name:el.textContent,path:b.path,visible:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<innerHeight,
      aligned:Math.abs(stem-(1+tip.x)*innerWidth/2)<1.2&&Math.abs(r.bottom+27-(1-tip.y)*innerHeight/2)<1.2}
  }))
  assert(pins.length&&pins.every(pin=>pin.visible&&pin.aligned),JSON.stringify(pins))
  return pins
}
function pngSize(buffer) {
  assert.equal(buffer.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  return [buffer.readUInt32BE(16),buffer.readUInt32BE(20)]
}
async function exportImage(page,width,height,caption) {
  const base64=await page.evaluate(async ([width,height,caption])=>{
    const blob=await window.repoCity.snap(width,height,caption)
    return new Promise(resolve=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(blob)
    })
  },[width,height,caption])
  return Buffer.from(base64,'base64')
}
async function framing(page) {
  return page.evaluate(()=>{
    const {city}=window.repoCity
    const {camera,framingPoints,plan}=city
    let horizontal=0,vertical=0
    for(const point of framingPoints){
      const projected=point.clone().project(camera)
      horizontal=Math.max(horizontal,Math.abs(projected.x))
      vertical=Math.max(vertical,Math.abs(projected.y))
    }
    const Vector=camera.position.constructor
    const highest=plan.buildings.reduce((a,b)=>a.h>b.h?a:b)
    const top=new Vector(highest.x,highest.h,highest.z).project(camera)
    const bottom=new Vector(highest.x,0,highest.z).project(camera)
    return {horizontal,vertical,highestPixels:Math.abs(top.y-bottom.y)*innerHeight/2,islands:plan.islands.length}
  })
}
async function harborMotion(page) {
  return page.evaluate(async()=>{
    const {city}=window.repoCity
    const source=city.renderer.domElement
    const strip=document.createElement('canvas')
    strip.width=1080;strip.height=204
    const ctx=strip.getContext('2d')
    const crop={x:source.width*.105,y:source.height*.705,w:source.width*.265,h:source.height*.264}
    const camera=city.camera.position.clone()
    const orientation=city.camera.quaternion.clone()
    const samples=[]
    for(let i=0;i<3;i++){
      if(i)await new Promise(resolve=>setTimeout(resolve,480))
      city.render()
      ctx.drawImage(source,crop.x,crop.y,crop.w,crop.h,i*360,0,360,204)
      samples.push(ctx.getImageData(i*360,0,360,204).data)
    }
    let total=0,changed=0
    for(let i=0;i<samples[0].length;i+=4){
      const delta=(Math.abs(samples[0][i]-samples[2][i])+Math.abs(samples[0][i+1]-samples[2][i+1])+Math.abs(samples[0][i+2]-samples[2][i+2]))/3
      total+=delta
      if(delta>2)changed++
    }
    return {
      fixedCamera:camera.distanceToSquared(city.camera.position)<1e-12&&Math.abs(orientation.dot(city.camera.quaternion))>1-1e-12,
      averageChannelDifference:total/(360*204),
      changedPixelFraction:changed/(360*204),
      contactSheet:strip.toDataURL().split(',')[1],
    }
  })
}
try {
  await mkdir(folder,{recursive:true})
  await mkdir('output',{recursive:true})
  const context=await browser.newContext({viewport:{width:1600,height:900},acceptDownloads:true})
  const page=await context.newPage()
  watch(page)
  await page.goto(base.href)
  await page.waitForFunction(()=>window.repoCity?.city.calls>1)
  report.initial=await page.evaluate(()=>{
    const {city}=window.repoCity
    const gl=city.renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const first=performance.getEntriesByName('repocity-first-render')[0].startTime
    return {firstRenderMs:first,webgl2:gl instanceof WebGL2RenderingContext,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Unavailable'}
  })
  assert(report.initial.webgl2)
  assert(report.initial.firstRenderMs<3000)
  assert.equal(await page.locator('#file-count').textContent(),'6,580')
  report.overview=await framing(page)
  assert(report.overview.horizontal<.91&&report.overview.vertical<.84)
  assert(report.overview.islands>30)
  assert(report.overview.highestPixels>120)
  const initialSites=await sites(page)
  const initialPins=await checkPins(page)
  assert.equal(await page.locator('#search-dialog').isVisible(),false)
  const sample=await exportImage(page,1600,900,false)
  assert(sample.length>150_000,'Rendered city must contain substantial image data')

  for(const [i,name] of ['architectural-white','winter-aurora','cyber-midnight'].entries()){
    await page.locator('[data-theme="'+i+'"]').click()
    await page.waitForTimeout(1250)
    assert.equal(await page.locator('[data-theme="'+i+'"]').getAttribute('aria-pressed'),'true')
    await page.screenshot({path:folder+'/'+name+'.png'})
  }
  await page.locator('[data-theme="0"]').click()
  await page.waitForTimeout(1200)
  const og=await exportImage(page,1200,630,true)
  assert.deepEqual(pngSize(og),[1200,630])
  await writeFile('public/og-cover.png',og)
  assert.deepEqual(await sites(page),initialSites,'Themes and exports must keep the same draw')
  await page.reload()
  await page.waitForFunction(()=>window.repoCity?.city.calls>1)
  const onRefresh=await sites(page)
  assertFresh(initialSites,onRefresh)
  await checkPins(page)
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(250)
  await page.screenshot({path:folder+'/after-refresh.png'})
  await page.locator('#labels').click()
  assert(await page.locator('#landmark-pins').isHidden())
  await page.locator('#labels').click()
  const [pin]=await checkPins(page)
  await page.locator('#landmark-pins button').first().click()
  await text(page,'#file-path',pin.path)
  await page.waitForFunction(()=>!window.repoCity.city.path)
  assert(await page.locator('#landmark-pins').isHidden())
  await page.locator('#home').click()
  assert.deepEqual(await sites(page),onRefresh)

  console.log('Checking presets, picking, and camera controls')
  report.presets={'shadcn-ui/ui':report.overview}
  await page.locator('[data-preset="1"]').click()
  await text(page,'#repo-name','stablyai/orca')
  await page.waitForTimeout(300)
  assert.equal(await page.locator('#file-count').textContent(),'48,934')
  assert.equal(await page.evaluate(()=>window.repoCity.city.plan.buildings.length),12000)
  report.presets['stablyai/orca']=await framing(page)
  await page.screenshot({path:'output/orca-overview.png'})
  await page.locator('[data-preset="2"]').click()
  await text(page,'#repo-name','mrdoob/three.js')
  await page.waitForTimeout(300)
  assert.equal(await page.locator('#file-count').textContent(),'6,065')
  report.presets['mrdoob/three.js']=await framing(page)
  await page.screenshot({path:'output/three-overview.png'})
  await page.locator('[data-preset="0"]').click()
  await text(page,'#repo-name','shadcn-ui/ui')

  const originalSites=await sites(page)
  assertFresh(onRefresh,originalSites)
  await checkPins(page)
  const landmark=await page.evaluate(()=>{
    const {city}=window.repoCity
    const {mesh,ranges,files}=city.monuments
    const index=files.findIndex(b=>b.monument.name===document.querySelector('#landmark-pins button')?.textContent)
    if(index<0)return
    const start=index===0?0:ranges[index-1]
    const pos=mesh.geometry.attributes.position, triangles=mesh.geometry.index
    const point=city.camera.position.clone()
    for(let face=ranges[index]-1;face>=start;face-=29){
      point.fromBufferAttribute(pos,triangles.getX(face*3))
      if(point.y<files[index].h*.35)continue
      point.project(city.camera)
      const x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2
      const hit=city.pick({clientX:Math.floor(x),clientY:Math.floor(y)})
      if(hit===files[index])return {x:Math.floor(x),y:Math.floor(y),path:hit.path,id:hit.monument.id,name:hit.monument.name,city:hit.monument.city}
    }
  })
  assert(landmark,'The featured landmark must be pickable by its visible geometry')
  await page.mouse.move(landmark.x,landmark.y)
  await text(page,'#monument-name',landmark.name)
  await page.mouse.click(landmark.x,landmark.y)
  await text(page,'#file-path',landmark.path)
  assert.equal(await page.locator('#inspector').getAttribute('data-pinned'),'true')
  assert((await page.locator('#file-link').getAttribute('href')).endsWith(landmark.path))
  await page.locator('#focus-file').click()
  await page.waitForFunction(()=>!window.repoCity.city.path)
  await page.mouse.move(5,160)
  await page.screenshot({path:folder+'/landmark.png'})
  await page.locator('#next-monument').click()
  await page.waitForFunction(()=>!window.repoCity.city.path)
  assert.notEqual(await page.locator('#file-path').textContent(),landmark.path)
  await page.locator('#previous-monument').click()
  await text(page,'#file-path',landmark.path)
  await page.locator('#home').click()
  await page.keyboard.press('l')
  await shown(page,'#landmark-actions')
  assert.equal(await page.locator('#query').inputValue(),'')
  assert.equal(await page.locator('[data-monument]').count(),originalSites.length)
  await page.screenshot({path:'output/landmark-list.png'})
  await page.locator('#query').fill(landmark.city)
  await page.locator('[data-monument="'+landmark.id+'"]').click()
  await text(page,'#monument-name',landmark.name)
  await page.waitForFunction(()=>!window.repoCity.city.path)
  await page.locator('#browse-landmarks').click()
  await page.locator('#shuffle-landmarks').click()
  const reshuffled=await sites(page)
  assert.deepEqual(reshuffled.map(s=>s[0]),originalSites.map(s=>s[0]))
  assert(reshuffled.every((site,i)=>site[1]!==originalSites[i][1]))
  await page.locator('#browse-landmarks').click()
  await page.locator('#reset-landmarks').click()
  assert.deepEqual(await sites(page),originalSites)
  report.landmarks={opening:initialSites.map(s=>s[1]),nameplates:initialPins.map(p=>p.name),
    onRefresh:onRefresh.map(s=>s[1]),onReturn:originalSites.map(s=>s[1]),
    automatic:true,filePositionsStable:true,filePicking:true,citySearch:true,shuffleAndReset:true}

  const file=await page.evaluate(()=>{
    const {city}=window.repoCity
    const geometry=city.camera.position.constructor
    const canvas=city.renderer.domElement
    for(const building of city.plan.buildings){
      if(building.monument)continue
      if(Math.abs(building.x)>city.plan.side*.3 || Math.abs(building.z)>city.plan.side*.3)continue
      const v=new geometry(building.x,building.h*.96,building.z).project(city.camera)
      const x=(v.x+1)/2*canvas.clientWidth, y=(1-v.y)/2*canvas.clientHeight
      if(x<350 || x>1250 || y<170 || y>720)continue
      if(city.pick({clientX:x,clientY:y})?.path===building.path)return {x,y,path:building.path}
    }
  })
  assert(file,'An exact building instance must be pickable')
  await page.mouse.move(file.x,file.y)
  await shown(page,'#inspector')
  assert.equal(await page.locator('#file-path').textContent(),file.path)
  await page.mouse.click(file.x,file.y)
  assert.equal(await page.locator('#inspector').getAttribute('data-pinned'),'true')
  assert.match(await page.locator('#file-link').getAttribute('href'),/^https:\/\/github\.com\/shadcn-ui\/ui\/blob\//)
  await page.locator('#focus-file').click()
  await page.waitForFunction(()=>!window.repoCity.city.path)
  assert.equal(await page.evaluate(()=>window.repoCity.city.overview),false)
  await page.locator('#close-inspector').click()
  await page.locator('#home').click()
  await page.keyboard.press('m')
  await shown(page,'#map-pins button:first-child')
  assert(await page.locator('#map-pins button').count()>=3)
  const stayedOnMap=await page.evaluate(async()=>{
    const {city,snap}=window.repoCity
    const position=city.camera.position.clone(), orientation=city.camera.quaternion.clone()
    const aspect=city.camera.aspect
    await snap(1200,630,false)
    return city.overhead&&city.camera.aspect===aspect&&position.distanceTo(city.camera.position)<.0001&&
      orientation.angleTo(city.camera.quaternion)<.0001
  })
  assert(stayedOnMap,'A share card export must retain the overhead framing')
  await page.screenshot({path:folder+'/district-map.png'})
  await page.locator('#map-pins button[title=apps]').click()
  await page.waitForFunction(()=>!window.repoCity.city.path)
  await text(page,'#district-path','apps')
  await page.locator('#in-district').click()
  await text(page,'#scope','apps')
  await page.locator('#query').fill('index.ts')
  assert(await page.locator('#results button span').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>node.textContent.startsWith('apps/'))))
  await page.keyboard.press('Escape')
  await page.locator('#leave-district').click()
  assert.equal(await page.evaluate(()=>window.repoCity.city.overview),true)
  await page.locator('#browse-districts').click()
  assert.equal(await page.locator('[data-filter=folders]').getAttribute('aria-pressed'),'true')
  await page.keyboard.press('Escape')
  await page.locator('#browse-files').click()
  assert.equal(await page.locator('[data-filter=files]').getAttribute('aria-pressed'),'true')
  await page.keyboard.press('Escape')

  await page.keyboard.press('Control+k')
  await shown(page,'#search-dialog')
  await page.locator('#query').fill(file.path)
  const beforeFocus=await page.evaluate(()=>window.repoCity.city.camera.position.toArray())
  await page.locator('#query').press('Enter')
  await page.waitForFunction(()=>window.repoCity.city.selection.visible&&!window.repoCity.city.path)
  assert.notDeepEqual(await page.evaluate(()=>window.repoCity.city.camera.position.toArray()),beforeFocus)
  assert.equal(await page.locator('#file-path').textContent(),file.path)

  const closeup=await page.evaluate(()=>{
    const {city}=window.repoCity
    const side=city.plan.side
    return city.plan.buildings.filter(b=>!b.monument&&b.h>17&&b.h<42&&b.w>3&&b.z>side*.07)
      .sort((a,b)=>Math.abs(a.z-side*.31)+Math.abs(a.x-side*.05)-Math.abs(b.z-side*.31)-Math.abs(b.x-side*.05))[0]?.path
  })
  assert(closeup,'A waterfront midrise must be available for the detail capture')
  await page.keyboard.press('Control+k')
  await page.locator('#query').fill(closeup)
  await page.locator('#query').press('Enter')
  await page.waitForFunction(()=>!window.repoCity.city.path)
  assert.equal(await page.locator('#file-path').textContent(),closeup)
  await page.mouse.move(36,169)
  await page.screenshot({path:folder+'/detail.png'})

  await page.keyboard.press('Control+k')
  await page.locator('#query').fill('apps/v4')
  await page.locator('#results').getByText('apps/v4',{exact:true}).click()
  await page.waitForFunction(()=>window.repoCity.city.selection.visible&&!window.repoCity.city.path)
  assert.equal(await page.locator('#inspector').isVisible(),false)

  await page.keyboard.press('h')
  assert.equal(await page.locator('#repo-input').isVisible(),false)
  await page.locator('#restore').click()
  await shown(page,'#repo-input')
  await page.locator('#labels').click()
  assert.equal(await page.evaluate(()=>window.repoCity.city.labels.visible),false)
  await page.locator('#labels').click()
  assert.equal(await page.evaluate(()=>window.repoCity.city.labels.visible),true)
  await page.locator('#drone').click()
  const beforeDrone=await page.evaluate(()=>window.repoCity.city.camera.position.toArray())
  await page.keyboard.down('w')
  await page.waitForTimeout(260)
  await page.keyboard.up('w')
  assert.notDeepEqual(await page.evaluate(()=>window.repoCity.city.camera.position.toArray()),beforeDrone)
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>window.repoCity.city.drone),false)
  await page.locator('#home').click()
  await page.locator('#tour').click()
  await page.waitForFunction(()=>Boolean(window.repoCity.city.path))
  await page.locator('#home').click()
  await page.waitForFunction(()=>!window.repoCity.city.path)
  await page.mouse.move(800,450)
  const zoomStart=await page.evaluate(()=>window.repoCity.city.orbit.getDistance())
  await page.mouse.wheel(0,-8200)
  await page.waitForFunction(start=>window.repoCity.city.orbit.getDistance()<start,zoomStart)
  await page.waitForTimeout(250)
  assert(await page.evaluate(()=>window.repoCity.city.camera.position.y>=.79))
  await page.locator('#home').click()
  await page.waitForTimeout(200)

  console.log('Checking harbor motion, reduced motion, and waterfront views')
  const {contactSheet,...motion}=await harborMotion(page)
  assert(motion.fixedCamera&&motion.averageChannelDifference>1&&motion.changedPixelFraction>.19,JSON.stringify(motion))
  await writeFile('output/water-motion.png',Buffer.from(contactSheet,'base64'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>window.repoCity.city.clock.value===0)
  await page.waitForTimeout(200)
  const reduced=await harborMotion(page)
  assert(reduced.fixedCamera&&reduced.averageChannelDifference<.20,JSON.stringify({...reduced,contactSheet:undefined}))
  report.harbor={...motion,reducedMotionAverageChannelDifference:reduced.averageChannelDifference}
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.evaluate(()=>{
    const {city}=window.repoCity
    const side=city.plan.side
    city.overview=false
    city.mark()
    city.orbit.target.set(side*.252,side*.047,side*.27)
    city.camera.position.set(side*.50,side*.188,side*.65)
    city.orbit.update()
  })
  await page.waitForTimeout(400)
  await page.screenshot({path:folder+'/waterfront.png'})
  for(const [index,name] of [[1,'winter'],[2,'cyber']]){
    await page.locator('[data-theme="'+index+'"]').click()
    await page.waitForTimeout(1100)
    await page.screenshot({path:'output/waterfront-'+name+'.png'})
  }
  await page.locator('[data-theme="0"]').click()
  await page.locator('#home').click()
  await page.waitForTimeout(1050)

  console.log('Checking PNG and WebM exports')
  const snapPromise=page.waitForEvent('download')
  await page.locator('#snap').click()
  const snap=await snapPromise
  assert.equal(snap.suggestedFilename(),'shadcn-ui-ui-repocity.png')
  const card=await readFile(await snap.path())
  assert.deepEqual(pngSize(card),[1600,900])
  await writeFile('output/share-card.png',card)

  const recordPromise=page.waitForEvent('download',{timeout:25000})
  await page.locator('#record').click()
  assert.equal(await page.locator('#repo-input').isVisible(),false)
  const webm=await recordPromise
  assert.equal(webm.suggestedFilename(),'shadcn-ui-ui-3d-flythrough.webm')
  const movie=await readFile(await webm.path())
  assert(movie.length>100_000)
  await writeFile('output/repocity-flythrough.webm',movie)
  const videoEvidence=await page.evaluate(async data=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    const url=URL.createObjectURL(new Blob([bytes],{type:'video/webm'}))
    try{
      const video=document.createElement('video')
      video.preload='metadata'
      const duration=await new Promise((resolve,reject)=>{
        video.onloadedmetadata=()=>resolve(video.duration)
        video.onerror=()=>reject(new Error('WebM metadata could not be read'))
        video.src=url
      })
      const strip=document.createElement('canvas')
      strip.width=1200;strip.height=225
      const ctx=strip.getContext('2d')
      for(const [i,stamp] of [.6,3.7,7.45].entries()){
        await new Promise(resolve=>{video.onseeked=resolve;video.currentTime=stamp})
        ctx.drawImage(video,i*400,0,400,225)
      }
      return {duration,strip:strip.toDataURL().split(',')[1]}
    } finally {URL.revokeObjectURL(url)}
  },movie.toString('base64'))
  const {duration}=videoEvidence
  await writeFile('output/flythrough-frames.png',Buffer.from(videoEvidence.strip,'base64'))
  assert(duration>=7.8&&duration<=8.5,'Unexpected recording duration: '+duration)
  report.exports={png:[1600,900],webmSeconds:duration,webmBytes:movie.length}

  console.log('Measuring 10,000 buildings across three moving-camera runs')
  report.stress=[]
  for(let theme=0;theme<3;theme++) {
    const stats=await page.evaluate(async theme=>{
      const app=window.repoCity
      const {city}=app
      if(theme===0){
        const files=Array.from({length:10000},(_,i)=>({path:'district-'+(i%12)+'/block-'+(Math.floor(i/12)%13)+'/'+(i%41===0?'index.':'file.')+i+'.'+['js','ts','css','html','md'][i%5],size:64+(i*3727)%900000}))
        const start=performance.now()
        app.selectRepo({repo:'repocity/stress',ref:'main',files},-2)
        city.render()
        window.stressLoadMs=performance.now()-start
        app.draw(['canton','shanghai','gherkin','skytree','lotte','torso','sagrada','lotus','hagia'])
        city.render()
      }
      app.theme(theme)
      await new Promise(done=>setTimeout(done,1050))
      city.renderer.shadowMap.needsUpdate=true
      city.dirty=true
      city.render()
      const refreshCalls=city.calls
      const submittedTriangles=city.renderer.info.render.triangles
      const monumentTriangles=city.monuments?.mesh.geometry.index.count/3||0
      const mainBuildingTriangles=[...city.batches.keys()].reduce((sum,mesh)=>sum+mesh.geometry.index.count/3*mesh.count,monumentTriangles)
      const calls=[],intervals=[]
      const position=city.camera.position.clone()
      let travel=0
      const original=city.render.bind(city)
      city.render=()=>{
        original()
        calls.push(city.calls)
        intervals.push(city.frames.at(-1))
        travel=Math.max(travel,position.distanceTo(city.camera.position))
      }
      try {await city.tour(2800)}
      finally {city.render=original}
      const sorted=[...intervals].sort((a,b)=>a-b)
      const percentile=p=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]
      const instances=[...city.batches.keys()].reduce((sum,mesh)=>sum+mesh.count,0)
      const monuments=city.monuments?.files??[]
      const shown=[...city.batches.values()].flat().concat(monuments)
      const distinctFiles=new Set(shown.map(b=>b.path)).size
      return {theme,loadMs:window.stressLoadMs,files:city.plan.buildings.length,instances,distinctFiles,
        monuments:monuments.length,models:monuments.map(b=>b.monument.id),monumentTriangles,moving:travel>1,
        drawCalls:{min:Math.min(...calls),max:Math.max(...calls),refreshCalls},
        submittedTriangles,mainBuildingTriangles,frames:intervals.length,medianMs:percentile(.5),
        p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:Math.max(...intervals),over16_7Ms:intervals.filter(ms=>ms>16.7).length}
    },theme)
    assert.equal(stats.instances+stats.monuments,10000)
    assert.equal(stats.distinctFiles,10000)
    assert(stats.monumentTriangles>100000,'High-detail landmark geometry must be submitted')
    assert(stats.models.includes('canton')&&stats.models.includes('sagrada')&&stats.models.includes('lotus'))
    assert(stats.moving)
    assert(stats.drawCalls.max<30)
    assert(stats.drawCalls.refreshCalls<30)
    assert(stats.submittedTriangles>=stats.mainBuildingTriangles*3)
    assert(stats.frames>30)
    report.stress.push(stats)
  }

  console.log('Checking the rate-limit response and session token')
  const rateContext=await browser.newContext({serviceWorkers:'block'})
  const ratePage=await rateContext.newPage()
  watch(ratePage)
  const outbound=[]
  let redirectReached=false
  await ratePage.route('https://repocity-redirect.invalid/**',async route=>{
    redirectReached=true
    await route.abort()
  })
  ratePage.on('request',request=>{if(request.headers().authorization)outbound.push(new URL(request.url()).hostname)})
  await ratePage.route('https://api.github.com/**',async route=>{
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'authorization, accept','access-control-expose-headers':'x-ratelimit-remaining'}
    if(route.request().method()==='OPTIONS'){
      await route.fulfill({status:204,headers})
      return
    }
    const path=new URL(route.request().url()).pathname
    const token=route.request().headers().authorization
    if(!token){
      await route.fulfill({status:403,headers:{...headers,'x-ratelimit-remaining':'0'},json:{message:'API rate limit exceeded'}})
      return
    }
    assert.equal(token,'Bearer repocity-test-token')
    if(path.endsWith('/moved')){
      await route.fulfill({status:302,headers:{...headers,location:'https://repocity-redirect.invalid/token-check'}})
      return
    }
    await route.fulfill({headers,json:path.endsWith('/demo')?{full_name:'example/demo',default_branch:'main',private:false}:{sha:'root',truncated:false,tree:[{type:'blob',path:'src/index.ts',size:3300}]}})
  })
  await ratePage.goto(base.href)
  await shown(ratePage,'#repo-input')
  await ratePage.locator('#repo-input').fill('example/demo')
  await ratePage.locator('#repo-input').press('Enter')
  await ratePage.waitForFunction(()=>document.querySelector('#status').textContent.includes('GitHub rate limit'))
  await ratePage.locator('#token').click()
  await ratePage.locator('#pat').fill('repocity-test-token')
  await ratePage.locator('#token-form button[type=submit]').click()
  await ratePage.locator('#repo-input').press('Enter')
  await text(ratePage,'#repo-name','example/demo')
  assert.deepEqual(outbound,['api.github.com','api.github.com'])
  assert.equal(await ratePage.evaluate(()=>localStorage.getItem('repocity-token')),null)
  assert.equal(await ratePage.evaluate(()=>sessionStorage.getItem('repocity-token')),'repocity-test-token')
  assert.equal(await ratePage.locator('#pat').inputValue(),'')
  assert.equal(await ratePage.evaluate(async()=>JSON.stringify({
    local:{...localStorage}, cookies:document.cookie, caches:await caches.keys(), databases:await indexedDB.databases(),
  })).then(data=>data.includes('repocity-test-token')),false)
  const redirectErrors=errors.length
  await ratePage.locator('#repo-input').fill('example/moved')
  await ratePage.locator('#repo-input').press('Enter')
  await ratePage.waitForFunction(()=>document.querySelector('#status').textContent.includes('GitHub could not be reached'))
  assert.equal(redirectReached,false)
  assert.deepEqual(outbound,['api.github.com','api.github.com','api.github.com'])
  assert.equal(await ratePage.locator('#repo-name').textContent(),'example/demo')
  const expectedRedirect=errors.splice(redirectErrors)
  assert(expectedRedirect.every(message=>/ERR_FAILED|redirect/i.test(message)),expectedRedirect.join('\n'))
  await rateContext.close()
  // Chromium reports intentionally injected API 403 responses as resource errors.
  const expectedRateError=errors.findIndex(message=>/403/.test(message))
  if(expectedRateError!==-1)errors.splice(expectedRateError,1)
  report.token={storage:'sessionStorage',requestHosts:[...new Set(outbound)],blockedRedirect:true}

  if(process.env.REPOCITY_LIVE_REPO){
    const live=process.env.REPOCITY_LIVE_REPO
    await page.locator('#repo-input').fill(live)
    await page.locator('#repo-input').press('Enter')
    await text(page,'#repo-name',live)
    report.liveGithub={repo:live,files:await page.locator('#file-count').textContent()}
    if(report.liveGithub.files==='1'){
      const single=await framing(page)
      assert(single.highestPixels>160&&single.vertical<.84)
      await text(page,'#landmark-count','1 landmark')
      const [[file,model]]=await sites(page)
      await page.locator('#repo-input').press('Enter')
      await page.waitForFunction(model=>window.repoCity.city.monuments.files[0].monument.id!==model,model)
      const [[nextFile,nextModel]]=await sites(page)
      assert.equal(file,nextFile)
      report.liveGithub.autoRedraw=[model,nextModel]
      await page.waitForTimeout(250)
      await page.screenshot({path:'output/single-file.png'})
      await page.locator('#browse-landmarks').click()
      await page.locator('[data-monument]').click()
      assert(await page.locator('#previous-monument').isHidden())
      assert(await page.locator('#next-monument').isHidden())
      await page.locator('#monument-gallery').click()
      await page.locator('#shuffle-landmarks').click()
      assert.equal(await page.locator('#file-count').textContent(),'1')
      report.liveGithub.singleLandmark=single
    }
  }

  console.log('Checking the offline cache and phone layout')
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:15000})
  await context.setOffline(true)
  await page.reload()
  await text(page,'#repo-name','shadcn-ui/ui')
  assertFresh(originalSites,await sites(page))
  report.landmarks.offlineRefresh=true
  await page.locator('#browse-landmarks').click()
  await page.locator('#world-catalog').click()
  assert.equal(await page.locator('[data-catalog-id]').count(),62)
  await page.locator('[data-catalog-id=wall]').click()
  await text(page,'#monument-name','Great Wall at Badaling')
  await page.locator('[data-preset="1"]').click()
  await text(page,'#repo-name','stablyai/orca')
  await context.setOffline(false)
  await context.close()

  const restricted=await browser.newPage({serviceWorkers:'block'})
  watch(restricted)
  await restricted.addInitScript(()=>{
    Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Storage disabled','SecurityError')}})
  })
  await restricted.goto(base.href)
  await checkPins(restricted)
  const blockedStart=await sites(restricted)
  await restricted.locator('[data-preset="0"]').click()
  await restricted.waitForFunction(first=>window.repoCity.city.monuments.files.some((b,i)=>b.monument.id!==first[i][1]),blockedStart)
  assertFresh(blockedStart,await sites(restricted))
  await restricted.locator('#token').click()
  await text(restricted,'#status','Enable session storage to use a GitHub token.')
  assert(await restricted.locator('#token-dialog').isHidden())
  report.landmarks.storageRestricted=true
  await restricted.close()

  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  watch(mobile)
  await mobile.goto(base.href)
  await mobile.waitForFunction(()=>window.repoCity?.city.calls>1)
  await mobile.waitForTimeout(350)
  const layout=await mobile.evaluate(()=>{
    const box=id=>document.getElementById(id).getBoundingClientRect()
    const toolbar=box('snap'),preset=box('repo-input')
    return {horizontalOverflow:document.documentElement.scrollWidth>innerWidth,toolbarVisible:toolbar.right<innerWidth&&toolbar.bottom<innerHeight,inputVisible:preset.right<innerWidth}
  })
  assert.deepEqual(layout,{horizontalOverflow:false,toolbarVisible:true,inputVisible:true})
  report.mobile=await framing(mobile)
  assert(report.mobile.horizontal<.91&&report.mobile.vertical<.84)
  await mobile.screenshot({path:folder+'/mobile.png'})
  const [mobilePin]=await checkPins(mobile)
  await mobile.locator('#landmark-pins button').first().tap()
  await mobile.waitForFunction(()=>!window.repoCity.city.path)
  await text(mobile,'#monument-name',mobilePin.name)
  await mobile.screenshot({path:'output/mobile-landmark.png'})
  await mobile.locator('#next-monument').tap()
  await mobile.locator('#previous-monument').tap()
  await text(mobile,'#monument-name',mobilePin.name)
  await mobile.locator('#monument-gallery').tap()
  await shown(mobile,'#landmark-actions')
  await mobile.locator('#world-catalog').tap()
  assert.equal(await mobile.locator('[data-catalog-id]').count(),62)
  await mobile.screenshot({path:'output/world-catalog-mobile.png'})
  await mobile.locator('#query').fill('Sagrada Familia')
  await mobile.locator('[data-catalog-id=sagrada]').tap()
  await text(mobile,'#monument-name','Sagrada Família')
  await mobile.waitForFunction(()=>!window.repoCity.city.path)
  await mobile.screenshot({path:'output/world-catalog-mobile-detail.png'})
  await mobile.locator('#monument-gallery').tap()
  const low=await mobile.evaluate(()=>window.repoCity.city.monuments.files.find(b=>b.monument.aspect<2).monument)
  await mobile.locator('[data-monument='+low.id+']').tap()
  await mobile.waitForFunction(()=>!window.repoCity.city.path)
  await text(mobile,'#monument-name',low.name)
  await mobile.locator('#close-inspector').tap()
  await mobile.locator('#home').tap()
  await mobile.locator('#north').tap()
  await shown(mobile,'#map-pins button:first-child')
  await mobile.locator('#map-pins button[title=apps]').tap()
  await shown(mobile,'#district-focus')
  await mobile.locator('#leave-district').tap()
  await mobile.locator('#find').tap()
  await mobile.locator('#query').fill('theme-customizer.tsx')
  await mobile.locator('#results button').first().tap()
  await shown(mobile,'#file-link')
  await mobile.waitForFunction(()=>!window.repoCity.city.path)
  await mobile.screenshot({path:'output/mobile-inspector.png'})
  await mobile.locator('#close-inspector').tap()
  await mobile.locator('#home').tap()
  await mobile.locator('#drone').tap()
  const startY=await mobile.evaluate(()=>window.repoCity.city.camera.position.y)
  const ascend=await mobile.locator('[data-move=KeyE]').boundingBox()
  assert(ascend)
  await mobile.mouse.move(ascend.x+ascend.width/2,ascend.y+ascend.height/2)
  await mobile.mouse.down()
  await mobile.waitForFunction(y=>window.repoCity.city.camera.position.y>y+.20,startY)
  await mobile.mouse.up()
  await mobile.waitForFunction(()=>window.repoCity.city.keys.size===0)
  const direction=await mobile.evaluate(()=>window.repoCity.city.camera.quaternion.toArray())
  const gestures=await mobile.context().newCDPSession(mobile)
  await gestures.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:144,y:365}]})
  await gestures.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:225,y:465}]})
  await gestures.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await gestures.detach()
  assert.notDeepEqual(await mobile.evaluate(()=>window.repoCity.city.camera.quaternion.toArray()),direction)
  await mobile.locator('#drone').tap()
  report.navigation={mapPins:true,focusFile:true,scopedSearch:true,phoneTap:true,touchFlight:true,zoomAboveWater:true}
  await mobile.close()

  assert.deepEqual(errors,[])
  report.audit=await auditSnapshots(process.env.REPOCITY_VERIFY_SNAPSHOTS==='1')
  report.consoleErrors=errors
  await writeFile(folder+'/verification.json',JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report,null,2))
} finally {await browser.close()}
