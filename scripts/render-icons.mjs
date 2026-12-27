// Build the catalog's local thumbnail sprite directly from the production meshes.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server=await createServer({
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error',
  plugins:[{name:'thumbnail-stage',configureServer(vite){
    vite.middlewares.use((req,res,next)=>{
      if(req.url!=='/stage')return next()
      res.setHeader('Content-Type','text/html')
      res.end('<html lang="en"><head><link rel="icon" href="data:,"><title>Catalog renderer</title></head><body></body></html>')
    })
  }}],
})
await server.listen()
let browser
try{
  browser=await chromium.launch({channel:process.env.REPOCITY_BROWSER,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'stage')
  const data=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {landmarks,viewAngle}=await import('/src/landmarks/catalog.ts')
    const {monumentGeometry,monumentMaterial}=await import('/src/monuments.ts')
    const scene=new T.Scene()
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
    renderer.setSize(384,384)
    const sun=new T.DirectionalLight(0xfff2e3,3.16)
    sun.position.set(-.43,1,.68)
    scene.add(sun,new T.HemisphereLight(0xe0f2ff,0xf3ccac,1.72))
    const material=monumentMaterial({cityNight:{value:0},cityCyber:{value:0},selectedLot:{value:new T.Vector2(-9,-9)},
      districtBounds:{value:new T.Vector4()},districtTint:{value:0}})
    const camera=new T.PerspectiveCamera(27,1,.01,100)
    const size=144
    const sheet=document.createElement('canvas')
    sheet.width=sheet.height=size*8
    const ctx=sheet.getContext('2d')
    ctx.imageSmoothingQuality='high'
    for(const [i,m] of landmarks.entries()){
      const {geometry}=monumentGeometry([{monument:m,x:0,z:0,w:1,d:1,h:m.aspect}])
      const mesh=new T.Mesh(geometry,material)
      scene.add(mesh)
      const {yaw,pitch}=viewAngle(m)
      const center=new T.Vector3(0,.45*m.aspect,0)
      const dir=new T.Vector3(Math.sin(yaw),pitch+.07,Math.cos(yaw)).normalize()
      const across=new T.Vector3(dir.z,0,-dir.x).normalize(),up=new T.Vector3().crossVectors(dir,across)
      const v=new T.Vector3()
      let dist=0
      for(let j=0;j<geometry.attributes.position.count;j++){
        v.fromBufferAttribute(geometry.attributes.position,j).sub(center)
        dist=Math.max(dist,dir.dot(v)+Math.max(Math.abs(across.dot(v)),Math.abs(up.dot(v)))/(.95*Math.tan(Math.PI*27/360)))
      }
      camera.position.copy(center).addScaledVector(dir,dist)
      camera.lookAt(center)
      renderer.render(scene,camera)
      ctx.drawImage(renderer.domElement,(i%8)*size,Math.floor(i/8)*size,size,size)
      scene.remove(mesh)
      geometry.dispose()
    }
    material.dispose()
    renderer.dispose()
    return sheet.toDataURL('image/webp',.94).split(',')[1]
  })
  assert.deepEqual(errors,[])
  const webp=Buffer.from(data,'base64')
  assert.equal(webp.subarray(8,12).toString(),'WEBP')
  await writeFile('src/landmarks/previews.webp',webp)
  console.log('Rendered the WebGL landmark sprite ('+webp.length+' bytes)')
}finally{
  await browser?.close()
  await server.close()
}
