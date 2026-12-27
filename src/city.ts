import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Building, type District, type CityPlan } from './layout'
import { language } from './data'
import { CanalBloom } from './bloom'
import { facadePaint } from './architecture'
import { createHarbor, shoreDistances } from './water'
import { Ferries } from './ferries'
import { quays } from './quays'
import { horizon } from './horizon'
import { profileFor, profileNames, buildingGeometry, facadeMaterial } from './buildings'
import { buildingTop,bySkyline } from './landmarks'
import { viewAngle } from './landmarks/catalog'
import { monumentGeometry, monumentMaterial } from './monuments'

export const themes = [
  { name:'Architectural White', sky:'#91c4d5', haze:'#bfd1db', water:'#164c55', ground:'#f3dfc4', building:'#ffefdb', light:'#ffd09a', night:0, aurora:0, cyber:0 },
  { name:'Winter Aurora', sky:'#05091d', haze:'#183148', water:'#122e43', ground:'#405869', building:'#81939e', light:'#bdd9ff', night:1, aurora:1, cyber:0 },
  { name:'Cyber Midnight', sky:'#10182a', haze:'#34364f', water:'#182745', ground:'#4d526a', building:'#75859e', light:'#acccff', night:1, aurora:0, cyber:1 },
]
const dummy = new T.Object3D()
const color = new T.Color()
const glslNoise = `
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
const u = (value:number) => ({value})

export class City {
  renderer: T.WebGLRenderer
  paused=false
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(37,1,.15,8000)
  orbit: OrbitControls
  sun = new T.DirectionalLight(themes[0].light,3.65)
  fill = new T.HemisphereLight('#cce8ff','#66889e',1.12)
  bounce = new T.DirectionalLight('#ffe5c4',1.83)
  stage = new T.Group()
  sky: T.Mesh
  snow: T.Mesh
  water: ReturnType<typeof createHarbor>
  selection: T.Mesh
  selectedLot={value:new T.Vector2(1e7,1e7)}
  private districtBounds={value:new T.Vector4()}
  private districtTint=u(0)
  private focusedDistrict?:District
  private selectedBuilding?:Building
  overhead=false
  recording=false
  onViewChange?: (bearing:number,overhead:boolean)=>void
  onMapReady?:()=>void
  labels: T.Mesh | null = null
  labelVisible = true
  plan?: CityPlan
  batches = new Map<T.InstancedMesh,Building[]>()
  monuments?:{mesh:T.Mesh,files:Building[],ranges:number[]}
  raycaster = new T.Raycaster()
  keys = new Set<string>()
  drone = false
  time = 0
  last = 0
  calls = 0
  frames: number[] = []
  theme = 0
  bloom = new CanalBloom()
  night = u(0)
  private ferries=new Ferries(this.night)
  aurora = u(0)
  cyber = u(0)
  clock = u(0)
  span = u(100)
  viewScale = u(1)
  base = {value:new T.Color(themes[0].building)}
  waterTint = {value:new T.Color(themes[0].water)}
  private shore={value:shoreDistances([],100)}
  skyTop = {value:new T.Color(themes[0].sky)}
  skyLow = {value:new T.Color(themes[0].haze)}
  private groundTint={value:new T.Color(themes[0].ground)}
  facade: T.MeshStandardMaterial
  private monumentFinish:T.MeshStandardMaterial
  path?: {start:number,duration:number,update:(p:number)=>void,done:()=>void}
  hover?: (building:Building|undefined,x:number,y:number)=>void
  click?: (building:Building|undefined,x:number,y:number)=>void
  private mirrorTick = 0
  private dragOrigin = [0,0]
  private lastTouch = new T.Vector2()
  private pendingPointer?: PointerEvent
  private dirty = true
  private reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')

  constructor(host: HTMLElement) {
    this.renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:false, powerPreference:'high-performance'})
    this.renderer.setClearColor('#a6aeaa')
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFSoftShadowMap
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.info.autoReset = false
    this.renderer.outputColorSpace = T.SRGBColorSpace
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    host.append(this.renderer.domElement)
    this.scene.fog = new T.Fog(themes[0].haze,100,430)
    this.bounce.position.set(-.42,.27,1)
    this.scene.add(this.stage,this.fill,this.sun,this.sun.target,this.bounce)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048,2048)
    this.sun.shadow.normalBias = .22
    this.sun.shadow.bias = -.0001
    this.orbit = new OrbitControls(this.camera,this.renderer.domElement)
    this.orbit.enableDamping = true
    this.orbit.zoomToCursor=true
    this.orbit.screenSpacePanning=false
    this.orbit.maxPolarAngle = Math.PI*.475
    this.orbit.minDistance = 3
    this.orbit.addEventListener('change',()=>{
      this.dirty=true
      this.onViewChange?.(this.orbit.getAzimuthalAngle(),this.overhead)
    })
    this.orbit.addEventListener('start',()=>{
      this.cancelPath()
      this.overview=false
      this.pendingPointer=undefined
      this.hover?.(undefined,0,0)
    })
    const lighting={
      cityBase:this.base,cityNight:this.night,cityCyber:this.cyber,cityTime:this.clock,
      selectedLot:this.selectedLot,districtBounds:this.districtBounds,districtTint:this.districtTint,
    }
    this.facade=facadeMaterial(lighting)
    this.monumentFinish=monumentMaterial(lighting)
    this.sky = this.createSky()
    this.water = this.createWater()
    this.snow = this.createSnow()
    const marker=new T.MeshBasicMaterial({color:'#83efcf',transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide})
    marker.forceSinglePass=true
    this.selection = new T.Mesh(new T.CylinderGeometry(.025,.48,1,12,1,true),marker)
    this.selection.visible = false
    this.scene.add(this.sky,this.water,this.snow,this.selection,this.ferries.mesh)
    // The presentation layer is only visible to the main camera. The water
    // mirror keeps the physical city, sky, piers and passing ferries.
    this.camera.layers.enable(1)
    this.selection.layers.set(1)
    this.snow.layers.set(1)
    new ResizeObserver(()=>this.resize()).observe(host)
    this.resize()
    const canvas = this.renderer.domElement
    canvas.addEventListener('pointermove',e=>{
      if (this.drone && (document.pointerLockElement === canvas || e.buttons===1)) {
        const touch=e.pointerType==='touch'
        const dx=touch?e.clientX-this.lastTouch.x:e.movementX
        const dy=touch?e.clientY-this.lastTouch.y:e.movementY
        if(touch)this.lastTouch.set(e.clientX,e.clientY)
        const angles = new T.Euler().setFromQuaternion(this.camera.quaternion,'YXZ')
        const sensitivity=touch?.005:.002
        angles.y-=dx*sensitivity
        angles.x=T.MathUtils.clamp(angles.x-dy*sensitivity,-1.5,1.5)
        this.camera.quaternion.setFromEuler(angles)
        this.onViewChange?.(angles.y,false)
        this.dirty=true
      } else if (!e.buttons&&!this.drone&&!this.path&&!this.recording) this.pendingPointer=e
    })
    canvas.addEventListener('pointerleave',()=>{this.pendingPointer=undefined;this.hover?.(undefined,0,0)})
    canvas.addEventListener('pointerdown',e=>{
      this.dragOrigin=[e.clientX,e.clientY]
      if(this.drone&&e.pointerType==='touch'){
        this.lastTouch.set(e.clientX,e.clientY)
        canvas.setPointerCapture(e.pointerId)
      }
      if(this.drone&&e.pointerType==='mouse'&&!document.pointerLockElement&&canvas.requestPointerLock){
        void canvas.requestPointerLock()?.catch(()=>{})
      }
    })
    canvas.addEventListener('pointerup',e=>{
      if (!this.drone&&!this.recording&&Math.hypot(e.clientX-this.dragOrigin[0],e.clientY-this.dragOrigin[1])<5) this.click?.(this.pick(e),e.clientX,e.clientY)
    })
    window.addEventListener('keydown',e=>{
      if (this.drone && !(e.target instanceof HTMLInputElement) && /^(Key[WASDQE]|Arrow\w+|Space|ShiftLeft)$/.test(e.code)) {
        e.preventDefault();this.keys.add(e.code)
      }
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.keys.clear())
    requestAnimationFrame(this.tick)
  }


  createSky() {
    const material = new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,fog:false,
      uniforms:{low:this.skyLow,top:this.skyTop,aurora:this.aurora,night:this.night,time:this.clock,span:this.span},
      vertexShader:`varying vec3 worldSky;
       void main(){vec4 p=vec4(position,1.);worldSky=(modelMatrix*p).xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader:`
       varying vec3 worldSky; uniform vec3 low,top; uniform float aurora,night,time,span;
       ${glslNoise}
       ${horizon}
       void main(){
        vec3 ray=normalize(worldSky-cameraPosition); float altitude=max(ray.y,0.);
        vec3 bg=horizonLight(ray,low,top,night,aurora,span,time);
        vec2 pp=vec2(atan(ray.z,ray.x)*1.35,altitude);
        vec2 pix=pp*vec2(650.,450.);
        float stars=step(.996,hash(floor(pix)))*(1.-smoothstep(.04,.34,length(fract(pix)-.5)))*smoothstep(.012,.24,altitude);
        bg+=stars*night*.25*step(0.,cameraPosition.y);
        if(aurora>.002){
         for(int i=0;i<2;i++){
          float fi=float(i), x=pp.x+fi*.24;
          float wave=sin(x*3.5+time*.095)*.014+sin(x*7.3+time*.063)*.009;
          float seam=.013+fi*.016+wave+noise(vec2(x*4.5,fi))*.014;
          float column=altitude-seam;
          float drift=column*(.55+.42*sin(x*3.));
          float grain=mix(noise(vec2((x+drift)*54.,fi+time*.07)),noise(vec2((x+drift)*138.+sin(x*11.)*3.,fi+time*.07)),.53);
          float strand=pow(grain,1.8);
          float folds=.16+.84*strand;
          float taper=exp(-max(column,0.)*mix(39.,11.,strand));
          float skirt=smoothstep(-.017,.008,column)*taper*folds;
          float envelope=smoothstep(.12,.78,noise(vec2(x*3.4+time*.045,fi+3.)));
          vec3 green=mix(vec3(.023,.42,.25),vec3(.074,.81,.63),grain);
          vec3 ribbons=mix(green,vec3(.42,.18,.65),smoothstep(.012,.095,column));
          bg+=ribbons*skirt*envelope*aurora*(i==0?.77:.34)*smoothstep(.003,.026,ray.y);
         }
        }
        gl_FragColor=vec4(bg,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       }`,
    })
    const sky = new T.Mesh(new T.SphereGeometry(2500,32,16),material)
    sky.renderOrder=-20
    sky.frustumCulled=false
    return sky
  }

  createWater() {
    const reflector=createHarbor({
      tint:this.waterTint,low:this.skyLow,time:this.clock,night:this.night,cyber:this.cyber,
      span:this.span,viewScale:this.viewScale,shore:this.shore,wakes:{value:this.ferries.wakes},top:this.skyTop,
    })
    const render=reflector.onBeforeRender.bind(reflector)
    reflector.onBeforeRender=(...args)=>{
      if(this.mirrorTick++%2===0||this.dirty)render(...args)
    }
    return reflector
  }

  createSnow() {
    const plane=new T.PlaneGeometry(1,1)
    const geo=new T.InstancedBufferGeometry()
    geo.index=plane.index
    geo.attributes=plane.attributes
    geo.instanceCount=1100
    const seeds=new Float32Array(geo.instanceCount*3)
    let random=0x672ea193
    for(let i=0;i<seeds.length;i++){
      random^=random<<13
      random^=random>>>17
      random^=random<<5
      seeds[i]=(random>>>0)/4294967296
    }
    geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3))
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:this.clock,amount:this.aurora,span:this.span},
      vertexShader:`uniform float time,amount,span; attribute vec3 seed; varying float opacity; varying vec2 vFlake;
       void main(){
        vec3 p=vec3((seed.x-.5)*1.7*span,fract(seed.y-time*(.033+seed.x*.014))*span*.66,(seed.z-.5)*1.5*span);
        p.x+=sin(time*.7+seed.y*31.)*1.2;
        vec4 view=modelViewMatrix*vec4(p,1.);
        view.xy+=position.xy*(.13+seed.z*.43);
        gl_Position=projectionMatrix*view;
        vFlake=uv;
        opacity=amount*(.25+seed.z*.45)*smoothstep(0.,10.,p.y);
       }`,
      fragmentShader:`varying float opacity;varying vec2 vFlake;void main(){gl_FragColor=vec4(.78,.91,1.,opacity*(1.-smoothstep(.05,.5,length(vFlake-.5))));}`,
    })
    const snow=new T.Mesh(geo,material)
    snow.frustumCulled=false
    return snow
  }

  load(plan: CityPlan) {
    this.cancelPath()
    this.setDrone(false)
    this.plan=plan
    this.batches.clear()
    this.monuments=undefined
    this.mark()
    for (const child of [...this.stage.children]) {
      this.stage.remove(child)
      if (child instanceof T.Mesh) {
        child.geometry.dispose()
        if (child.material !== this.facade&&child.material!==this.monumentFinish) {
          child.material.map?.dispose()
          child.material.dispose()
        }
        if (child instanceof T.InstancedMesh) child.dispose()
      }
    }
    const side=plan.side
    this.span.value=side
    this.sun.shadow.normalBias=Math.min(.22,side*.0018)
    this.sun.position.set(-side*.447214,side*.52,-side*.894427)
    const shadow=this.sun.shadow.camera
    shadow.left=-side*.76;shadow.right=side*.76;shadow.top=side*.76;shadow.bottom=-side*.76;shadow.far=side*3
    shadow.updateProjectionMatrix()
    const islands=plan.islands
    this.shore.value.dispose()
    this.shore.value=shoreDistances(islands,side)
    const {deck,canopy}=quays(plan,this.night,this.cyber,this.groundTint)
    this.stage.add(deck,canopy)
    this.framingPoints=islands.flatMap(r=>[
      new T.Vector3(r.x,0,r.z),new T.Vector3(r.x+r.w,0,r.z),
      new T.Vector3(r.x,0,r.z+r.d),new T.Vector3(r.x+r.w,0,r.z+r.d),
    ])
    for(const b of plan.buildings){
      if(b.h<side*.048)continue
      for(const x of [b.x-b.w/2,b.x+b.w/2]) for(const z of [b.z-b.d/2,b.z+b.d/2]){
        this.framingPoints.push(new T.Vector3(x,buildingTop(b),z))
      }
    }
    const badgeColor=new T.Color()
    const special=plan.buildings.filter(b=>b.monument).sort(bySkyline)
    if(special.length){
      const {geometry,ranges}=monumentGeometry(special)
      const mesh=new T.Mesh(geometry,this.monumentFinish)
      mesh.castShadow=true
      mesh.receiveShadow=true
      this.monuments={mesh,files:special,ranges}
      this.stage.add(mesh)
    }
    for (const profile of profileNames) {
      const files=plan.buildings.filter(b=>!b.monument&&profileFor(b)===profile)
      if (!files.length) continue
      const geo=buildingGeometry(profile)
      const mesh=new T.InstancedMesh(geo,this.facade,files.length)
      const lot=new Float32Array(files.length*4), accent=new Float32Array(files.length*3)
      files.forEach((b,i)=>{
        dummy.position.set(b.x,0,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.rotation.set(0,b.signature>.5?Math.PI:0,0);dummy.updateMatrix()
        mesh.setMatrixAt(i,dummy.matrix)
        lot.set([b.w,b.h,b.d,.18+b.signature*.52],i*4)
        color.set(facadePaint(b.path,b.district,b.signature,b.landmark))
          .lerp(badgeColor.set(language(b.path)[1]),.15)
          .multiplyScalar(.89+b.signature*.22)
          .toArray(accent,i*3)
      })
      geo.setAttribute('lot',new T.InstancedBufferAttribute(lot,4))
      geo.setAttribute('accent',new T.InstancedBufferAttribute(accent,3))
      mesh.castShadow=true
      mesh.receiveShadow=true
      this.batches.set(mesh,files)
      this.stage.add(mesh)
    }
    this.orbit.maxDistance=side*Math.max(7,2/this.camera.aspect)
    this.homeYaw=this.chooseSkyline(plan)
    this.home()
    this.buildLabels(islands)
    this.renderer.shadowMap.needsUpdate=true
    this.dirty=true
  }


  private buildLabels(islands:District[]) {
    this.labels=null
    const atlas=document.createElement('canvas')
    atlas.width=1024;atlas.height=7*64
    const ctx=atlas.getContext('2d')!
    ctx.font='600 31px "Segoe UI", sans-serif'
    ctx.textBaseline='middle'
    const reserved:T.Vector2[]=[]
    const names=new Set<string>()
    const ray=new T.Ray(this.camera.position)
    const bounds=new T.Box3()
    const hit=new T.Vector3()
    const bands=this.plan!.buildings.filter(b=>b.h>.7)
    const quads:T.PlaneGeometry[]=[]
    const candidates=[...islands].filter(r=>r.w>this.span.value*.03&&r.d>4&&r.count>=8).sort((a,b)=>b.count-a.count)
    for(const r of candidates){
      if(quads.length===5)break
      if(names.has(r.path))continue
      const label=r.path.split('/').at(-1)!.replace(/^\./,'').replace(/[-_]/g,' ').toUpperCase().slice(0,21)
      const width=Math.ceil(ctx.measureText(label).width)+36
      const worldWidth=Math.min(r.w*.73,width*this.span.value/4300)
      const height=worldWidth*64/width
      const location=new T.Vector3(r.x+r.w*.54,.23+height*.33,r.z+r.d+.16)
      const projected=location.clone().project(this.camera)
      const screen=new T.Vector2(projected.x,projected.y)
      if(reserved.some(other=>Math.abs(other.x-screen.x)<.22&&Math.abs(other.y-screen.y)<.09))continue
      const probes=[-.48,-.24,0,.24,.48].flatMap(x=>[-.30,0,.30].map(y=>[x,y]))
      const obscured=probes.some(([offset,vertical])=>{
        const probe=location.clone()
        probe.x+=offset*worldWidth
        probe.y+=vertical*height
        ray.direction.subVectors(probe,this.camera.position).normalize()
        const limit=probe.distanceToSquared(this.camera.position)-1
        return bands.some(b=>{
          bounds.min.set(b.x-b.w*.50,0,b.z-b.d*.50)
          bounds.max.set(b.x+b.w*.50,buildingTop(b),b.z+b.d*.50)
          return ray.intersectBox(bounds,hit)!==null&&this.camera.position.distanceToSquared(hit)<limit
        })
      })
      if(obscured)continue
      reserved.push(screen)
      names.add(r.path)
      const i=quads.length
      ctx.fillStyle='#ece8d9';ctx.fillRect(0,i*64+12,width,40)
      ctx.fillStyle='#678f80';ctx.fillRect(0,i*64+12,5,40)
      ctx.fillStyle='#223635';ctx.fillText(label,16,i*64+31)
      const quad=new T.PlaneGeometry(worldWidth,height).translate(location.x,location.y,location.z)
      const uv=quad.attributes.uv
      const signBounds=new T.BufferAttribute(new Float32Array(uv.count*4),4)
      for(let k=0;k<uv.count;k++)signBounds.setXYZW(k,location.x,location.y,location.z,worldWidth)
      quad.setAttribute('signBounds',signBounds)
      for(let k=0;k<uv.count;k++) uv.setXY(k,uv.getX(k)*width/1024,1-(i+1-uv.getY(k))/7)
      quads.push(quad)
    }
    if(!quads.length)return
    const texture=new T.CanvasTexture(atlas)
    texture.colorSpace=T.SRGBColorSpace
    texture.anisotropy=4
    const material=new T.MeshBasicMaterial({map:texture,alphaTest:.4,toneMapped:false})
    material.onBeforeCompile=shader=>{
      shader.uniforms.cityNight=this.night
      // Evaluate the entire sign at its center so a near-camera sign or a
      // cropped word leaves the view as one unit, including in exported shots.
      shader.vertexShader='attribute vec4 signBounds;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 centerClip=projectionMatrix*modelViewMatrix*vec4(signBounds.xyz,1.);
        vec2 margin=signBounds.w*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*.56;
        vec2 border=abs(centerClip.xy)+margin;
        if(max(border.x,border.y)>centerClip.w*.985||margin.x>centerClip.w*.21)
          gl_Position=vec4(2.,2.,2.,1.);
      `)
      shader.fragmentShader='uniform float cityNight;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(1.,.50,cityNight);')
    }
    this.labels=new T.Mesh(mergeGeometries(quads),material)
    this.labels.layers.set(1)
    quads.forEach(g=>g.dispose())
    this.labels.visible=this.labelVisible
    this.stage.add(this.labels)
  }

  resize() {
    const host=this.renderer.domElement.parentElement!
    const width=host.clientWidth,height=Math.max(1,host.clientHeight)
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    this.renderer.setSize(width,height,false)
    this.setAspect(width/height)
    if(this.overview&&this.plan)this.home()
    else if(this.overhead&&this.plan)this.mapView(true)
    this.dirty=true
  }

  setAspect(aspect:number) {
    this.camera.aspect=aspect
    this.camera.updateProjectionMatrix()
    this.viewScale.value=Math.max(1,1.14/aspect)
    this.dirty=true
  }

  private framedDistance(target:T.Vector3,direction:T.Vector3,aspect:number,points=this.framingPoints,verticalLimit=.78,padding=2) {
    const across=new T.Vector3(direction.z,0,-direction.x).normalize()
    const up=new T.Vector3().crossVectors(direction,across)
    const vfov=Math.tan(T.MathUtils.degToRad(this.camera.fov/2))
    let distance=0
    const include=(x:number,y:number,z:number)=>{
      x-=target.x;y-=target.y;z-=target.z
      const projectedDepth=x*direction.x+y*direction.y+z*direction.z
      const horizontal=Math.abs(x*across.x+z*across.z)/(vfov*aspect*.88)
      const vertical=Math.abs(x*up.x+y*up.y+z*up.z)/(vfov*verticalLimit)
      distance=Math.max(distance,projectedDepth+Math.max(horizontal,vertical))
    }
    for(const {x,y,z} of points) include(x,y,z)
    return distance+padding
  }

  private framingPoints:T.Vector3[]=[]
  private homeYaw=.5
  overview=true

  // If another high-rise sits directly behind a landmark, their crowns
  // merge into one silhouette. Compare nearby bearings once per repository
  // and keep the same result when resizing or exporting the overview.
  private chooseSkyline(plan:CityPlan) {
    const peaks=plan.buildings.filter(b=>b.monument||buildingTop(b)>plan.side*.083)
    if(peaks.length<2||!this.monuments)return .5
    const camera=new T.PerspectiveCamera(this.camera.fov,16/9)
    const target=new T.Vector3(0,-.034*plan.side,0)
    let best=.5,least=Infinity
    for(const angle of [.5,.46,.54,.42,.58,.38,.64,.69]){
      const direction=new T.Vector3(Math.sin(angle),.254,Math.cos(angle)).normalize()
      camera.position.copy(target).addScaledVector(direction,this.framedDistance(target,direction,camera.aspect))
      camera.lookAt(target)
      camera.updateMatrixWorld()
      const skyline=peaks.map(b=>{
        const top=new T.Vector3(b.x,buildingTop(b),b.z).project(camera)
        const low=new T.Vector3(b.x,b.h*.45,b.z).project(camera)
        const width=low.distanceTo(top)*Math.max(b.w,b.d)/b.h
        return {top,low,width,special:b.monument}
      })
      let cost=Math.abs(angle-.5)*1.7
      for(const mark of skyline){
        if(!mark.special)continue
        let overlap=0
        for(const other of skyline){
          if(other===mark)continue
          const gap=Math.abs(mark.top.x-other.top.x)
          // Reserve horizontal space between the landmarks themselves,
          // even when a low waterfront building sits below a tall one.
          if(other.special)overlap=Math.max(overlap,1-gap/.108)
          if(other.top.y<mark.low.y||other.low.y>mark.top.y)continue
          const separation=(mark.width+other.width)*.45+.014
          overlap=Math.max(overlap,1-gap/separation)
        }
        cost+=overlap
      }
      if(cost<least){least=cost;best=angle}
      if(least===0)break
    }
    return best
  }

  home() {
    if (!this.plan) return
    this.cancelPath()
    this.overhead=false
    const side=this.plan.side
    this.overview=true
    const portrait=T.MathUtils.smoothstep(1.42-this.camera.aspect,0,.96)
    const tallest=this.monuments?.files.reduce((h,b)=>Math.max(h,b.h),0)??0
    const lift=Math.max(0,tallest-side*.23)*.62
    this.orbit.target.set(0,side*T.MathUtils.lerp(-.034,.028,portrait)+lift,0)
    const direction=new T.Vector3(Math.sin(this.homeYaw),.254,Math.cos(this.homeYaw))
      .lerp(new T.Vector3(.92,.875,.208),portrait).normalize()
    this.camera.position.copy(this.orbit.target).addScaledVector(direction,this.framedDistance(this.orbit.target,direction,this.camera.aspect))
    this.orbit.update()
    this.onViewChange?.(this.orbit.getAzimuthalAngle(),this.overhead)
  }

  mapView(resize=false) {
    if(!this.plan)return
    this.setDrone(false)
    if(this.overhead&&!resize){this.home();return}
    this.overview=false
    this.overhead=true
    this.mark()
    const north=new T.Vector3(0,1,.0001).normalize()
    const center=new T.Vector3()
    const distance=this.framedDistance(center,north,this.camera.aspect)
    const origin=this.camera.position.clone()
    const start=this.orbit.target.clone()
    void this.animate(resize||this.reduceMotion.matches?1:810,p=>{
      const ease=T.MathUtils.smootherstep(p,0,1)
      this.orbit.target.lerpVectors(start,center,ease)
      this.camera.position.copy(origin).multiplyScalar(1-ease).addScaledVector(north,distance*ease)
      if(p>=1)requestAnimationFrame(()=>this.onMapReady?.())
    })
  }

  landmarkAnchors() {
    if(!this.overview||!this.monuments||!this.labelVisible)return []
    this.camera.updateMatrixWorld()
    const {clientWidth:w,clientHeight:h}=this.renderer.domElement
    const point=new T.Vector3()
    return this.monuments.files.map(building=>{
      const {x,z}=building
      const bottom=point.set(x,0,z).project(this.camera).y
      point.set(x,building.h,z).project(this.camera)
      return {building,x:(point.x+1)*w/2,y:(1-point.y)*h/2,height:(point.y-bottom)*h/2}
    }).sort((a,b)=>(a.y-a.height*.32)-(b.y-b.height*.32))
  }

  mapAnchors() {
    if(!this.overhead||!this.plan||!this.labelVisible)return []
    const canvas=this.renderer.domElement
    const width=canvas.clientWidth,height=canvas.clientHeight
    const mobile=width<650
    const candidates=this.plan.districts.filter(d=>d.depth===0||d.count>=12)
    candidates.sort((a,b)=>Number(a.depth>0)-Number(b.depth>0)||b.count-a.count)
    const chosen:{district:District,x:number,y:number,halfWidth:number}[]=[]
    const points=new T.Vector3()
    for(const district of candidates){
      const {x,z,w,d}=district
      points.set(x+w*.5,.2,z+d*.5).project(this.camera)
      const px=(points.x+1)*width/2,py=(1-points.y)*height/2
      const halfWidth=mobile?43:67
      if(px<halfWidth+8||px>width-halfWidth-8||py<115||py>height-97)continue
      if(chosen.some(pin=>Math.abs(pin.x-px)<halfWidth*2+6&&Math.abs(pin.y-py)<45))continue
      chosen.push({district,x:px,y:py,halfWidth})
      if(chosen.length>=(mobile?6:12))break
    }
    return chosen
  }

  pick(event: PointerEvent) {
    const rect=this.renderer.domElement.getBoundingClientRect()
    this.raycaster.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),this.camera)
    const meshes:T.Mesh[]=[...this.batches.keys()]
    if(this.monuments)meshes.push(this.monuments.mesh)
    const hit=this.raycaster.intersectObjects(meshes,false)[0]
    // Each landmark occupies a contiguous run of triangles in one shared mesh.
    // Only an actual surface hit counts; the gaps under arches remain open.
    if(this.monuments&&hit?.object===this.monuments.mesh&&hit.faceIndex!=null){
      const face=hit.faceIndex
      return this.monuments.files[this.monuments.ranges.findIndex(end=>face<end)]
    }
    return hit && hit.instanceId!==undefined ? this.batches.get(hit.object as T.InstancedMesh)?.[hit.instanceId] : undefined
  }

  setDrone(enabled:boolean) {
    this.cancelPath()
    if(this.drone===enabled)return
    if(enabled){
      this.overview=false
      this.overhead=false
    }
    this.drone=enabled
    this.orbit.enabled=!enabled&&!this.recording
    this.keys.clear()
    if(!enabled){
      if(document.pointerLockElement===this.renderer.domElement) document.exitPointerLock()
      const forward=this.camera.getWorldDirection(new T.Vector3())
      this.orbit.target.copy(this.camera.position).addScaledVector(forward,Math.max(5,this.camera.position.y))
      this.orbit.update()
    }
  }

  focus(item:Building|District) {
    this.setDrone(false)
    this.overhead=false
    this.overview=false
    const isBuilding='h' in item
    const x=item.x+(isBuilding?0:item.w/2),z=item.z+(isBuilding?0:item.d/2)
    const size=isBuilding?Math.max(2,item.h*(item.monument?1.68:1.56),item.w*1.9,item.d*1.9):Math.max(8,item.w,item.d)
    const model=isBuilding&&item.monument
    const center=model ? Math.min(.49,.306+model.aspect*.077) : .52
    const targetHeight=this.camera.aspect>=.82 ? center : model ? .18 : .38
    const target=new T.Vector3(x,isBuilding?item.h*targetHeight:1,z)
    const destination=isBuilding
      ? this.focusPosition(item,target,size)
      : this.districtPosition(item,target)
    if(isBuilding)this.mark(item)
    else {
      this.selectedBuilding=undefined
      this.focusedDistrict=item
      this.districtBounds.value.set(x,z,item.w/2,item.d/2)
      this.selection.visible=true
      this.selection.position.set(x,Math.max(3,size*.075),z)
      this.selection.scale.set(.9,Math.max(6,size*.15),.9)
    }
    const from=this.camera.position.clone(), start=this.orbit.target.clone()
    const lift=Math.min(this.span.value*.19,from.distanceTo(destination)*.16)
    void this.animate(this.reduceMotion.matches?1:950,p=>{
      const ease=p*p*(3-2*p)
      this.camera.position.lerpVectors(from,destination,ease)
      this.camera.position.y+=Math.sin(Math.PI*p)*lift
      this.orbit.target.lerpVectors(start,target,ease)
    })
  }

  private districtPosition(item:District,target:T.Vector3) {
    const {x,z,w,d}=item
    const points=[
      new T.Vector3(x,0,z),new T.Vector3(x+w,0,z),
      new T.Vector3(x,0,z+d),new T.Vector3(x+w,0,z+d),
    ]
    let tallest=0
    for(const b of this.plan!.buildings){
      if(b.x<x||b.x>x+w||b.z<z||b.z>z+d)continue
      const h=buildingTop(b)
      tallest=Math.max(h,tallest)
      points.push(new T.Vector3(b.x-b.w/2,h,b.z-b.d/2),new T.Vector3(b.x+b.w/2,h,b.z+b.d/2))
    }
    target.y=tallest*.24
    const direction=new T.Vector3(.21,.84,.50).normalize()
    const verticalLimit=this.camera.aspect<.8?.51:.65
    const distance=this.framedDistance(target,direction,this.camera.aspect,points,verticalLimit)
    return target.clone().addScaledVector(direction,distance)
  }

  private focusPosition(building:Building,target:T.Vector3,size:number) {
    // Prefer a lower angle with a clear sightline. A small file in a dense
    // block can require a steeper approach to clear the neighboring roofs.
    const center=target.clone()
    const broad=building.monument&&building.h<building.w*2
    center.y=building.h*(broad ? .12 : building.monument ? .18 : .75)
    const ray=new T.Ray()
    const bounds=new T.Box3()
    const hit=new T.Vector3()
    const distance=size*Math.max(1,(building.monument ? .86 : .78)/this.camera.aspect)*1.35
    const nearby=this.plan!.buildings.filter(b=>b!==building&&buildingTop(b)>center.y&&
      Math.abs(b.x-center.x)<distance+b.w&&Math.abs(b.z-center.z)<distance+b.d)
    // Probe the whole plaza for low, wide monuments. The sightline to the
    // dome alone can be clear while a nearby roof hides an entire minaret.
    const steps=[0,-.4,.4]
    const probes=broad ? steps.flatMap(x=>steps.map(z=>[x,z])) : building.monument ? [[0,0],[-.35,0],[.35,0]] : [[0,0]]
    const {yaw:preferredYaw,pitch:preferredPitch}=building.monument?viewAngle(building.monument):{yaw:.6,pitch:.61}
    const pitches=building.monument ? [preferredPitch,...[.51,.73,1.07].filter(p=>p>preferredPitch)] : [.61,1.07,1.64,2.9]
    const offsets=broad?[0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,8]:[0,1,-1,2,-2,3,-3,4]
    // Corners of a wide plaza can project well below its entrance. Protect
    // the nearest edge as well as the crown on diagonal and elevated views.
    const envelope:T.Vector3[]=[]
    if(building.monument){
      for(const dx of [-.5,.5])for(const dz of [-.5,.5]){
        envelope.push(new T.Vector3(building.x+dx*building.w,0,building.z+dz*building.d))
        envelope.push(new T.Vector3(building.x+dx*building.w*.85,building.h*.86,building.z+dz*building.d*.85))
      }
      envelope.push(new T.Vector3(building.x,building.h*1.035,building.z))
    }
    let alternative:T.Vector3|undefined
    let penalty=Infinity
    for(const pitch of pitches){
      for(const offset of offsets){
        const yaw=preferredYaw+offset*Math.PI/(broad?8:4)
        const direction=new T.Vector3(Math.sin(yaw),pitch,Math.cos(yaw)).normalize()
        const fit=envelope.length?this.framedDistance(target,direction,this.camera.aspect,envelope,.844,0):0
        const camera=target.clone().addScaledVector(direction,Math.max(fit,distance))
        let blocked=0
        for(const [x,z] of probes){
          center.x=building.x+building.w*(broad?x:x*Math.cos(yaw))
          center.z=building.z+building.d*(broad?z:-x*Math.sin(yaw))
          ray.origin.copy(center)
          ray.direction.subVectors(camera,center).normalize()
          const limit=camera.distanceToSquared(center)
          if(nearby.some(b=>{
            bounds.min.set(b.x-b.w/2,0,b.z-b.d/2)
            bounds.max.set(b.x+b.w/2,buildingTop(b),b.z+b.d/2)
            return ray.intersectBox(bounds,hit)&&hit.distanceToSquared(center)<limit
          }))blocked+=x===0&&z===0?10:1
          if(blocked>=penalty)break
        }
        if(!blocked)return camera
        if(blocked<penalty&&building.monument){
          alternative=camera
          penalty=blocked
        }
      }
    }
    return alternative??target.clone().add(new T.Vector3(0,distance,.01))
  }

  mark(building?:Building) {
    this.focusedDistrict=undefined
    this.selectedBuilding=building
    this.selection.visible=Boolean(building)
    if(!building)return
    const top=buildingTop(building)
    const height=building.monument?building.h*.045:Math.max(1.2,building.h*.12)
    const width=building.monument?building.w*.078:Math.max(1,Math.min(3.4,building.w*.59))
    this.selection.position.set(building.x,top+height*.57,building.z)
    this.selection.scale.set(width,height,width)
  }

  cancelPath() {
    const path=this.path
    this.path=undefined
    path?.done()
  }

  animate(duration:number, update:(p:number)=>void) {
    this.cancelPath()
    return new Promise<void>(done=>{this.path={start:performance.now(),duration,update,done}})
  }

  tour(duration=8000) {
    this.setDrone(false)
    if (!this.plan) return Promise.resolve()
    this.overview=false
    this.overhead=false
    const side=this.plan.side
    const origin=this.camera.position.clone(), focus=this.orbit.target.clone()
    const center=new T.Vector3(0,side*.068,0)
    const points=Array.from({length:9},(_,i)=>{
      const phase=.55+i/8*Math.PI*2
      const direction=new T.Vector3(Math.sin(phase),.19+.075*Math.sin(phase+.37),Math.cos(phase)).normalize()
      return center.clone().addScaledVector(direction,this.framedDistance(center,direction,this.camera.aspect)*1.07)
    })
    const spline=new T.CatmullRomCurve3(points)
    return this.animate(duration,p=>{
      const blend=T.MathUtils.smoothstep(p,0,.17)
      this.camera.position.lerpVectors(origin,spline.getPoint(p),blend)
      this.orbit.target.lerpVectors(focus,center,blend)
    })
  }

  render() {
    const fog=this.scene.fog as T.Fog
    const side=this.span.value
    const distance=this.drone?0:this.orbit.getDistance()
    fog.near=Math.max(side*.26,distance-side*.12)
    fog.far=fog.near+side*(2.07+this.night.value*.65)
    this.ferries.update(this.clock.value,this.span.value)
    const selected=this.selection.visible?this.selectedBuilding:undefined
    this.districtTint.value=this.selection.visible&&this.focusedDistrict?1:0
    this.selectedLot.value.set(selected?.x??1e7,selected?.z??1e7)
    this.renderer.info.reset()
    const focus=this.overhead||this.drone?0:distance
    this.bloom.render(this.renderer,this.scene,this.camera,focus,side,this.night.value,this.cyber.value)
    this.calls=this.renderer.info.render.calls
  }

  private tick = (now:number) => {
    requestAnimationFrame(this.tick)
    if(this.paused){this.last=now;return}
    const elapsed=this.last?now-this.last:16.7
    const dt=Math.min(.08,elapsed/1000)
    this.last=now
    this.time+=dt
    this.clock.value=this.reduceMotion.matches?0:this.time
    this.frames.push(elapsed)
    if(this.frames.length>240)this.frames.shift()
    const theme=themes[this.theme]
    const lambda=this.reduceMotion.matches?1:1-Math.exp(-dt*6)
    this.night.value=T.MathUtils.lerp(this.night.value,theme.night,lambda)
    this.aurora.value=T.MathUtils.lerp(this.aurora.value,theme.aurora,lambda)
    this.cyber.value=T.MathUtils.lerp(this.cyber.value,theme.cyber,lambda)
    this.base.value.lerp(color.set(theme.building),lambda)
    this.groundTint.value.lerp(color.set(theme.ground),lambda)
    this.waterTint.value.lerp(color.set(theme.water),lambda)
    this.skyTop.value.lerp(color.set(theme.sky),lambda)
    this.skyLow.value.lerp(color.set(theme.haze),lambda)
    ;(this.scene.fog as T.Fog).color.copy(this.skyLow.value)
    this.sun.color.lerp(color.set(theme.light),lambda)
    this.sun.intensity=3.65-this.night.value*2.70
    this.bounce.intensity=1.83-this.night.value*1.50
    this.fill.intensity=1.12-this.night.value*.36
    this.snow.visible=this.aurora.value>.015
    if(this.path){
      const path=this.path
      const p=Math.min((now-path.start)/path.duration,1)
      path.update(Math.max(0,p))
      if(p>=1){this.path=undefined;path.done()}
    }
    if(this.drone){
      const distance=dt*Math.max(9,(this.plan?.side??100)*.14)*(this.keys.has('ShiftLeft')?2.3:1)
      const has=(...keys:string[])=>keys.some(k=>this.keys.has(k))
      this.camera.translateZ(distance*(Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp'))))
      this.camera.translateX(distance*(Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))))
      this.camera.position.y+=distance*(Number(has('Space','KeyE'))-Number(has('KeyQ')))
      this.camera.position.y=Math.max(1.5,this.camera.position.y)
      this.dirty ||= this.keys.size>0
    } else {
      this.orbit.update()
      if(this.camera.position.y<.8){
        this.orbit.target.y+=.8-this.camera.position.y
        this.camera.position.y=.8
        this.dirty=true
      }
      if(this.overhead&&!this.path&&this.dirty){
        this.overhead=this.orbit.getPolarAngle()<.12
        this.onViewChange?.(this.orbit.getAzimuthalAngle(),this.overhead)
        this.onMapReady?.()
      }
    }
    if(this.pendingPointer){
      const e=this.pendingPointer
      this.pendingPointer=undefined
      this.hover?.(this.pick(e),e.clientX,e.clientY)
    }
    if(this.selection.visible) (this.selection.material as T.MeshBasicMaterial).opacity=.32+Math.sin(this.clock.value*3)*.075
    this.render()
    this.dirty=false
  }
}
