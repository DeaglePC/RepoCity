import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const url=new URL(process.env.REPOCITY_URL??'http://127.0.0.1:4173/')
url.searchParams.set('verify','1')
const browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
const expected=['eiffel','pearl','petronas','clock','opera','khalifa','pisa','empire','taipei','taj','needle','giza']
const errors=[]
try{
  await mkdir('screenshots',{recursive:true})
  await mkdir('output',{recursive:true})
  const page=await browser.newPage({viewport:{width:1560,height:900},reducedMotion:'reduce'})
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(url.href)
  await page.waitForFunction(()=>window.repoCity?.city.calls>0)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('#labels').click()
  const captures=new Map()
  for(let round=0;round<12&&captures.size<expected.length;round++){
    if(round){
      await page.locator('#browse-landmarks').click()
      await page.locator('#shuffle-landmarks').click()
    }
    const list=await page.evaluate(()=>window.repoCity.city.monuments.files.map(b=>({...b.monument,path:b.path})))
    console.log('Set',round+1,list.map(m=>m.id).join(', '))
    for(const entry of list){
      if(captures.has(entry.id))continue
      await page.locator('#browse-landmarks').click()
      await page.locator('[data-monument="'+entry.id+'"]').click()
      await page.waitForFunction(()=>!window.repoCity.city.path)
      assert.equal(await page.locator('#monument-name').textContent(),entry.name)
      assert.equal(await page.locator('#monument-city').textContent(),entry.city)
      assert.equal(await page.locator('#file-path').textContent(),entry.path)
      // Hit a projected triangle from each model, including the open truss.
      // Inspecting by name alone would miss a broken face-to-file lookup.
      const picked=await page.evaluate(id=>{
        const {city}=window.repoCity
        const {mesh,files,ranges}=city.monuments
        const index=files.findIndex(b=>b.monument.id===id)
        const start=index?ranges[index-1]:0
        const shape=mesh.geometry
        const tip=city.camera.position.clone()
        const vertex=tip.clone()
        for(let i=start;i<ranges[index];i+=13){
          tip.set(0,0,0)
          for(let k=0;k<3;k++){
            const at=shape.index.getX(3*i+k)
            tip.add(vertex.fromBufferAttribute(shape.attributes.position,at))
          }
          tip.multiplyScalar(1/3)
          if(tip.y<files[index].h*.35)continue
          tip.project(city.camera)
          const hit=city.pick({clientX:(tip.x+1)*innerWidth*.5,clientY:(1-tip.y)*innerHeight*.5})
          if(hit===files[index])return hit.path
        }
      },entry.id)
      assert.equal(picked,entry.path,entry.name+' must be pickable')
      const image=await page.evaluate(async()=>{
        const blob=await window.repoCity.snap(1000,752,false)
        const reader=new FileReader()
        return await new Promise(resolve=>{
          reader.onload=()=>resolve(reader.result)
          reader.readAsDataURL(blob)
        })
      })
      captures.set(entry.id,{image,name:entry.name,city:entry.city})
    }
  }
  assert.deepEqual([...captures.keys()].sort(),[...expected].sort())
  const sheet=await page.evaluate(async items=>{
    const canvas=document.createElement('canvas')
    const w=500,h=436,gap=18,padding=36
    canvas.width=3*w+2*padding+2*gap
    canvas.height=4*h+2*padding+3*gap+86
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#eff3ee'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='#143a34'
    ctx.font='750 40px "DM Sans Variable"'
    ctx.fillText('RepoCity',padding,65)
    ctx.font='510 29px "DM Sans Variable"'
    ctx.fillText('World landmarks',padding+201,64)
    ctx.fillStyle='#40655f'
    ctx.font='500 20px "IBM Plex Mono"'
    ctx.textAlign='right'
    ctx.fillText('shadcn-ui/ui',canvas.width-padding,62)
    ctx.imageSmoothingQuality='high'
    for(const [i,item] of items.entries()){
      const image=new Image()
      image.src=item.image
      await image.decode()
      const x=padding+(i%3)*(w+gap),y=padding+86+Math.floor(i/3)*(h+gap)
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x,y,w,h,15)
      ctx.clip()
      ctx.fillStyle='#fff'
      ctx.fillRect(x,y,w,h)
      ctx.drawImage(image,x,y,w,h-60)
      ctx.restore()
      ctx.fillStyle='#1d3736'
      ctx.font='700 22px "DM Sans Variable"'
      ctx.textAlign='left'
      ctx.fillText(item.name,x+16,y+h-23)
      ctx.fillStyle='#50716c'
      ctx.font='520 18px "DM Sans Variable"'
      ctx.textAlign='right'
      ctx.fillText(item.city,x+w-16,y+h-23)
    }
    return canvas.toDataURL().split(',')[1]
  },expected.map(id=>captures.get(id)))
  await writeFile('screenshots/landmarks.png',Buffer.from(sheet,'base64'))
  assert.deepEqual(errors,[])
  console.log('All twelve designs were selected through the gallery and rendered in WebGL.')
}finally{await browser.close()}
