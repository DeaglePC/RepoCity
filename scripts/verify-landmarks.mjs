import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const url=new URL(process.env.REPOCITY_URL??'http://127.0.0.1:4173/')
url.searchParams.set('verify','1')
const browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
const errors=[],records=[]
const names=['Modern skylines','Asian landmarks','European monuments','Africa and Oceania','The Americas']
try{
  await mkdir('screenshots',{recursive:true})
  await mkdir('output',{recursive:true})
  const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.setDefaultTimeout(12000)
  await page.goto(url.href)
  await page.waitForFunction(()=>window.repoCity?.city.calls>0)
  await page.evaluate(()=>document.fonts.ready)
  const catalog=await page.evaluate(()=>window.repoCity.landmarks)
  assert.equal(catalog.length,62)
  assert.equal(new Set(catalog.map(m=>m.id)).size,62)
  const open=async()=>{
    await page.locator('#browse-landmarks').click()
    await page.locator('#world-catalog').click()
  }
  await open()
  assert.equal(await page.locator('[data-catalog-id]').count(),62)
  await page.waitForTimeout(260)
  await page.screenshot({path:'output/world-catalog.png'})
  await page.locator('#query').fill('China')
  assert(await page.locator('[data-catalog-id]').count()>=7)
  await page.screenshot({path:'output/catalog-china.png'})
  await page.locator('#close-search').click()
  // The same one-file island for every portrait makes each frame comparable
  // and leaves the architectural silhouette unobstructed. The UI still assigns
  // a genuine file lot, frames it, and renders water, streets and sky normally.
  await page.evaluate(()=>{
    window.landmarkImages=new Map()
    window.repoCity.selectRepo({repo:'octocat/Hello-World',ref:'master',files:[{path:'README',size:13}]},-2)
  })
  await page.locator('#labels').click()
  const sheet=async(index,items,title)=>{
    const data=await page.evaluate(({index,items,title})=>{
      const small=index===0
      const w=small?294:522,h=2*w/3,caption=small?51:64,columns=small?6:2,gap=small?12:16,pad=small?24:28,top=small?86:112
      const canvas=document.createElement('canvas')
      canvas.width=(w+gap)*columns-gap+2*pad
      canvas.height=top+(h+caption+gap)*Math.ceil(items.length/columns)-gap+pad
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#eff3ef'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='#153d36'
      ctx.font='760 36px "DM Sans Variable"'
      ctx.fillText('RepoCity',pad,small?54:52)
      ctx.fillStyle='#3f685f'
      ctx.font=small?'540 28px "DM Sans Variable"':'540 25px "DM Sans Variable"'
      ctx.fillText(title,small?pad+181:pad,small?53:87)
      ctx.textAlign='right'
      ctx.font='500 16px "IBM Plex Mono"'
      ctx.fillText(small?'WORLD LANDMARKS   /   62':'NEW LANDMARKS   /   0'+index+' OF 05',canvas.width-pad,small?52:50)
      ctx.imageSmoothingQuality='high'
      for(const [i,m] of items.entries()){
        const x=pad+(i%columns)*(w+gap),y=top+Math.floor(i/columns)*(h+caption+gap)
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(x,y,w,h+caption,small?11:14)
        ctx.clip()
        ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h+caption)
        ctx.drawImage(window.landmarkImages.get(m.id),x,y,w,h)
        ctx.restore()
        ctx.textAlign='left'
        ctx.fillStyle='#153931'
        const size=small?16:21
        ctx.font='730 '+size+'px "DM Sans Variable"'
        if(ctx.measureText(m.name).width>w-27)ctx.font='730 '+(size-1)+'px "DM Sans Variable"'
        ctx.fillText(m.name,x+(small?12:16),y+h+(small?20:26),w-25)
        ctx.fillStyle='#4d6d67'
        ctx.font='510 '+(small?13:16)+'px "DM Sans Variable"'
        ctx.fillText(m.city+' · '+m.country,x+(small?12:16),y+h+(small?39:49),w-77)
        ctx.textAlign='right'
        ctx.font='500 '+(small?12:15)+'px "IBM Plex Mono"'
        ctx.fillStyle='#759087'
        ctx.fillText(String(index?(index-1)*10+i+1:i+1).padStart(2,'0'),x+w-15,y+h+(small?39:49))
      }
      if(small){
        const x=pad+2*(w+gap),y=canvas.height-pad-h-caption
        const width=canvas.width-x-pad
        ctx.fillStyle='#163b35'
        ctx.beginPath()
        ctx.roundRect(x,y,width,h+caption,12)
        ctx.fill()
        ctx.textAlign='left'
        ctx.fillStyle='#a7d9c7'
        ctx.font='500 15px "IBM Plex Mono"'
        ctx.fillText('GEOGRAPHIC INDEX',x+29,y+38)
        ctx.fillStyle='#ffffff'
        ctx.font='650 31px "DM Sans Variable"'
        ctx.fillText(new Set(items.map(m=>m.country)).size+' countries and regions',x+27,y+82)
        const places=[...new Set(items.map(m=>m.continent))].sort()
        for(const [i,place] of places.entries()){
          const dx=x+29+(i%3)*216,dy=y+126+Math.floor(i/3)*36
          ctx.fillStyle='#b1decc'
          ctx.font='500 19px "IBM Plex Mono"'
          ctx.fillText(String(items.filter(m=>m.continent===place).length).padStart(2,'0'),dx,dy)
          ctx.fillStyle='#eff3ef'
          ctx.font='520 18px "DM Sans Variable"'
          ctx.fillText(place,dx+36,dy)
        }
        ctx.fillStyle='#c2d6ce'
        ctx.font='510 16px "DM Sans Variable"'
        ctx.fillText('Press L and open World catalog to place a landmark in your city.',x+29,y+213)
        const origin=x+width-264,cy=y+124
        ctx.beginPath()
        ctx.ellipse(origin,cy,223,104,0,0,Math.PI*2)
        ctx.strokeStyle='#54766c'
        ctx.stroke()
        ctx.save()
        ctx.clip()
        for(let j=-6;j<=6;j++){
          ctx.beginPath()
          ctx.ellipse(origin,cy,Math.abs(j)*37+.1,104,0,0,Math.PI*2)
          ctx.moveTo(origin-230,cy+j*26);ctx.lineTo(origin+230,cy+j*26)
          ctx.strokeStyle='#345b52'
          ctx.stroke()
        }
        for(const {coordinates:[lat,lon]} of items){
          const angle=lat*Math.PI/180
          ctx.beginPath()
          ctx.arc(origin+lon/180*223*Math.cos(angle),cy-104*Math.sin(angle),3.55,0,2*Math.PI)
          ctx.fillStyle='#f2ce89'
          ctx.fill()
        }
        ctx.restore()
      }
      return canvas.toDataURL().split(',')[1]
    },{index,items,title})
    const filename='screenshots/landmarks'+(index?'-new-'+index:'')+'.png'
    const png=Buffer.from(data,'base64')
    await writeFile(filename,png)
    console.log(filename,png.length,'bytes')
  }
  for(const [i,entry] of catalog.entries()){
    await open()
    await page.locator('[data-catalog-id="'+entry.id+'"]').click()
    await page.waitForFunction(()=>!window.repoCity.city.path)
    assert.equal(await page.locator('#monument-name').textContent(),entry.name)
    assert.equal(await page.locator('#monument-city').textContent(),entry.city)
    assert.equal(await page.locator('#file-path').textContent(),'README')
    assert.equal(await page.locator('#file-link').getAttribute('href'),'https://github.com/octocat/Hello-World/blob/master/README')
    const stats=await page.evaluate(async id=>{
      const {city,snap}=window.repoCity
      const {mesh,files}=city.monuments
      const b=files[0],g=mesh.geometry
      const p=city.camera.position.clone(),q=p.clone(),v=p.clone()
      let left=1,right=-1,bottom=1,top=-1,pick=false
      for(let j=0;j<g.attributes.position.count;j++){
        v.fromBufferAttribute(g.attributes.position,j).project(city.camera)
        left=Math.min(left,v.x);right=Math.max(right,v.x);top=Math.max(top,v.y);bottom=Math.min(bottom,v.y)
      }
      for(let j=0;j<g.index.count;j+=3){
        p.set(0,0,0)
        for(let k=0;k<3;k++)p.add(q.fromBufferAttribute(g.attributes.position,g.index.getX(j+k)))
        p.multiplyScalar(1/3)
        if(p.y<b.h*.35)continue
        p.project(city.camera)
        const hit=city.pick({clientX:(p.x+1)*innerWidth/2,clientY:(1-p.y)*innerHeight/2})
        if(hit===b){pick=true;break}
      }
      const png=await snap(1044,696,false)
      const bitmap=await createImageBitmap(png)
      window.landmarkImages.set(id,bitmap)
      return {id:b.monument.id,path:b.path,pick,triangles:g.index.count/3,bytes:png.size,
        bounds:[left,right,bottom,top].map(n=>+n.toFixed(3)),maxNdc:Math.max(-left,right,-bottom,top)}
    },entry.id)
    assert.equal(stats.id,entry.id)
    assert(stats.pick,'No geometric hit on '+entry.name)
    assert(stats.bytes>60000,entry.name+' should render a complete image')
    if(stats.maxNdc>.965)console.log('Framing:',stats.id,stats.bounds)
    records.push(stats)
    if(i>=12&&(i-11)%10===0){
      const sheetIndex=(i-11)/10
      await sheet(sheetIndex,catalog.slice(i-9,i+1),names[sheetIndex-1])
    }
  }
  await sheet(0,catalog,'The complete collection')
  await writeFile('screenshots/landmark-verification.json',JSON.stringify({catalogSize:catalog.length,records,errors},null,2)+'\n')
  assert.deepEqual(errors,[])
  assert(records.every(r=>r.maxNdc<.99),'Every portrait must be fully within the frame')
  console.log('All 62 models selected via the real catalog, focused, picked and rendered.')
}finally{await browser.close()}
