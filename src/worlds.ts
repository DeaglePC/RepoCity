import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { fileUrl, language, type Repo } from './data'
import { createTerrain,type Region as Item } from './terrain'
import './worlds.css'

type Mode='terrain'|'machine'
const fmt=new Intl.NumberFormat('en')
const minerals=[0x698f70,0xd9ab69,0x6c9795,0xba8579,0x929ac2,0xa9aa70]
const byId=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E

export function openWorlds(repo:Repo,close:()=>void,initialMode:Mode='terrain') {
  const dialog=document.createElement('dialog')
  dialog.className='worlds'
  dialog.setAttribute('aria-labelledby','world-title')
  dialog.innerHTML=`
    <header><div><small>REPOCITY / EXPERIMENTAL VIEWS</small><h1 id="world-title"></h1></div>
    <nav aria-label="Visualization"><button id="world-terrain">Terrain</button><button id="world-machine">Mechanical Cutaway</button></nav>
    <button id="world-close" aria-label="Return to city">Back to city</button></header>
    <div class="world-main"><section class="world-stage" aria-label="Interactive repository model"><div id="world-labels"></div><div class="world-tools"><button id="world-top">Top view</button><span>Drag to orbit · Scroll to zoom</span></div></section>
    <aside><div id="world-path"></div><p id="world-key"></p><input id="world-search" placeholder="Find a file in this repository" aria-label="Find a file"><div id="world-selected" aria-live="polite"></div><div id="world-list"></div><footer id="world-pager"></footer></aside></div>`
  document.body.append(dialog)
  dialog.showModal()
  const host=dialog.querySelector<HTMLElement>('.world-stage')!
  let renderer:T.WebGLRenderer
  try {renderer=new T.WebGLRenderer({antialias:true})}
  catch(error){dialog.remove();close();throw error}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.23
  host.prepend(renderer.domElement)
  const scene=new T.Scene(), model=new T.Group()
  const camera=new T.PerspectiveCamera(38,1,.1,300)
  const orbit=new OrbitControls(camera,renderer.domElement)
  orbit.enableDamping=true
  orbit.minDistance=3
  orbit.maxDistance=130
  orbit.maxPolarAngle=1.43
  const sun=new T.DirectionalLight(0xffe8bb,2.8)
  sun.position.set(-8,14,6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:.2,far:46})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.035
  sun.shadow.bias=-.00018
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  scene.add(model,sun,new T.HemisphereLight(0xf0f8ff,0x728382,1.8))
  const ray=new T.Raycaster()
  const material=(color:T.ColorRepresentation)=>new T.MeshStandardMaterial({color,roughness:.8})
  let mode=initialMode, folder='', page=0, selected=''
  let terrain:ReturnType<typeof createTerrain>|undefined
  let preview=''
  let items:Item[]=[], sceneItems:{item:Item;group:T.Group;label:HTMLButtonElement}[]=[]
  let targetRadius=20, started=performance.now(), frame=0
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const PAGE=30
  function descendants() {
    const entries=new Map<string,Item>()
    const prefix=folder?folder+'/':''
    for(const file of repo.files) {
      if(!file.path.startsWith(prefix))continue
      const rest=file.path.slice(prefix.length), slash=rest.indexOf('/')
      const name=slash<0?rest:rest.slice(0,slash), path=prefix+name
      let item=entries.get(path)
      if(!item){item={path,name,count:0,size:0,folder:slash>=0};entries.set(path,item)}
      item.count++
      item.size+=file.size
    }
    return [...entries.values()].sort((a,b)=>Number(b.folder)-Number(a.folder)||(a.folder?b.count-a.count:0)||a.name.localeCompare(b.name))
  }
  function box(parent:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,color:T.ColorRepresentation) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material(color))
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  function machine(parent:T.Group,item:Item,index:number) {
    const color=new T.Color(item.folder?minerals[index%minerals.length]:language(item.name)[1])
    const lift=item.folder?.65+Math.min(.62,Math.log2(item.count+1)*.055):.32
    box(parent,2.59,.16,2.12,0,.04,0,0x45555c)
    for(const x of [-1,1])for(const z of [-.72,.72]){
      const pin=new T.Mesh(new T.CylinderGeometry(.072,.072,lift,8),material(0xc2a568))
      pin.position.set(x,lift/2,z)
      parent.add(pin)
    }
    box(parent,2.27,.14,1.79,0,.20,0,0x647279)
    box(parent,2.26,.18,1.72,0,lift,0,0xc9cbbe)
    box(parent,1.75,.28,1.18,-.11,lift+.17,-.11,color)
    const panel=box(parent,1.35,.075,.83,-.12,lift+.35,-.13,color.clone().multiplyScalar(.65))
    panel.material.metalness=.34
    for(let pin=0;pin<6;pin++)box(parent,.13,.065,.23,-.84+pin*.29,lift+.13,.68,0xdfac65)
    for(const side of [-1,1])box(parent,.082,.115,1.48,side*1.01,lift+.10,0,0xe7dfca)
    return lift+.43
  }
  function resetPosition(top=false) {
    byId('world-top').textContent=top?'Perspective':'Top view'
    orbit.target.set(0,terrain?.08:0,0)
    if(terrain){
      const scale=Math.max(1.15,1.53/camera.aspect)
      camera.position.set(top?0:7.5*scale,top?35.8*scale:18.2*scale,top?.001:22.6*scale)
    }else{
      const scale=targetRadius*Math.max(1,1.16/camera.aspect)
      camera.position.set(top?0:scale*.44,top?scale*1.28:scale*.78,top?.001:scale*.79)
    }
    orbit.update()
  }
  function pick(item:Item) {
    if(item.folder){folder=item.path;page=0;selected='';byId<HTMLInputElement>('world-search').value='';render();return}
    if(!sceneItems.some(entry=>entry.item.path===item.path)){
      folder=item.path.split('/').slice(0,-1).join('/')
      const index=descendants().findIndex(file=>file.path===item.path)
      page=Math.max(0,Math.floor(index/PAGE))
      byId<HTMLInputElement>('world-search').value=''
      render()
    }
    selected=item.path
    preview=''
    const info=byId('world-selected')
    info.replaceChildren()
    const name=document.createElement('strong'), path=document.createElement('div'), link=document.createElement('a')
    name.textContent=item.name
    path.textContent=item.path
    link.href=fileUrl(repo,item.path);link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open on GitHub'
    info.append(name,path,document.createTextNode(language(item.name)[0]+' · '+fmt.format(item.size)+' bytes'),link)
    for(const entry of sceneItems)entry.label.classList.toggle('selected',entry.item.path===selected)
  }
  function makeButton(title:string,action:()=>void) {
    const button=document.createElement('button')
    button.textContent=title;button.onclick=action
    return button
  }
  function rows() {
    const query=byId<HTMLInputElement>('world-search').value.trim().toLowerCase()
    const shown=query?repo.files.filter(f=>f.path.toLowerCase().includes(query)).slice(0,40).map(f=>({...f,name:f.path,count:1,folder:false})):items.slice(page*PAGE,(page+1)*PAGE)
    const list=byId('world-list');list.replaceChildren()
    list.scrollTop=0
    for(const item of shown){
      const button=makeButton('',()=>pick({...item,name:item.path.split('/').at(-1)!}))
      button.addEventListener('pointerenter',()=>{preview=item.path})
      button.addEventListener('pointerleave',()=>{preview=''})
      const text=document.createElement('span'), count=document.createElement('small')
      text.textContent=item.name
      count.textContent=item.folder?fmt.format(item.count)+(item.count===1?' file':' files'):fmt.format(item.size)+' B'
      button.append(text,count);list.append(button)
    }
    if(!shown.length)list.textContent='No matching files.'
  }
  function discard() {
    terrain?.depth.dispose()
    terrain=undefined
    model.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
      if(o instanceof T.InstancedMesh)o.dispose()
    })
    model.clear()
  }
  function render() {
    discard()
    preview=''
    selected=''
    byId<HTMLInputElement>('world-search').value=''
    items=descendants()
    const entries=items.slice(page*PAGE,(page+1)*PAGE)
    scene.background=new T.Color(mode==='terrain'?0xc0d7e1:0x18252c)
    renderer.shadowMap.enabled=mode==='terrain'
    renderer.shadowMap.needsUpdate=true
    dialog.dataset.mode=mode
    byId('world-title').textContent=mode==='terrain'?'Repository Terrain':'Mechanical Cutaway'
    byId('world-key').textContent=mode==='terrain'?'Larger folders shape higher ridges. Select a region to explore its files.':'Select a module to inspect its components.'
    for(const key of ['terrain','machine'])byId('world-'+key).setAttribute('aria-pressed',String(mode===key))
    byId('world-selected').replaceChildren()
    const path=byId('world-path');path.replaceChildren(makeButton(repo.repo,()=>{folder='';page=0;render()}))
    if(folder)folder.split('/').forEach((name,i,parts)=>path.append(makeButton(name,()=>{folder=parts.slice(0,i+1).join('/');page=0;render()})))
    const labels=byId('world-labels');labels.replaceChildren()
    sceneItems=[]
    const columns=Math.min(6,Math.max(1,Math.ceil(Math.sqrt(entries.length*1.32))))
    const numRows=Math.ceil(entries.length/columns)
    const spacing=3.25
    const planeWidth=columns*spacing+1, planeDepth=numRows*spacing+1
    if(mode==='terrain'){
      terrain=createTerrain(entries,repo.repo+'/'+folder+'#'+page)
      model.add(terrain.land,terrain.forest,terrain.water)
    }else{
      box(model,planeWidth,.31,planeDepth,0,-.22,0,0x374a52)
      for(let j=0;j<=numRows;j++)box(model,planeWidth-.49,.018,.038,0,-.055,(j-numRows/2)*spacing,0x8caab0)
      for(const edge of [-1,1]){
        box(model,.23,.24,planeDepth,edge*(planeWidth/2-.15),.08,0,0x9aa4a0)
        box(model,planeWidth-.40,.13,.28,0,.01,edge*(planeDepth/2-.17),0x829392)
      }
    }
    entries.forEach((item,i)=>{
      const group=new T.Group()
      if(terrain){
        const summit=terrain.summits[i]
        group.position.set(summit.x,0,summit.z)
        group.userData.height=Math.max(.1,summit.y)+.36
      }else{
        group.position.set(((i%columns)-(columns-1)/2)*spacing,0,(Math.floor(i/columns)-(numRows-1)/2)*spacing)
        group.userData.height=machine(group,item,i)
      }
      group.userData.item=item
      model.add(group)
      const label=makeButton('',()=>pick(item))
      const name=document.createElement('span')
      name.textContent=item.name
      label.append(name)
      label.addEventListener('pointerenter',()=>{preview=item.path})
      label.addEventListener('pointerleave',()=>{preview=''})
      label.title=item.folder?item.name+' · '+fmt.format(item.count)+(item.count===1?' file':' files'):item.name
      if(item.folder){const number=document.createElement('small');number.textContent=fmt.format(item.count);label.append(number)}
      labels.append(label)
      sceneItems.push({item,group,label})
    })
    targetRadius=Math.max(7,planeWidth*.97,planeDepth*1.58)
    resetPosition()
    started=performance.now()
    const pager=byId('world-pager');pager.replaceChildren()
    if(items.length>PAGE){
      const prev=makeButton('Previous',()=>{page--;render()}), next=makeButton('Next',()=>{page++;render()})
      prev.disabled=page===0;next.disabled=(page+1)*PAGE>=items.length
      pager.append(prev,document.createTextNode((page+1)+' / '+Math.ceil(items.length/PAGE)),next)
    }
    rows()
  }
  let pressed=[0,0]
  renderer.domElement.addEventListener('pointerdown',e=>{pressed=[e.clientX,e.clientY]})
  renderer.domElement.addEventListener('pointerup',e=>{
    if(Math.hypot(e.clientX-pressed[0],e.clientY-pressed[1])>5)return
    const rect=renderer.domElement.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera)
    if(terrain){
      const hit=ray.intersectObject(terrain.land,false)[0]
      if(hit){
        const index=terrain.at(hit.point)
        if(sceneItems[index])pick(sceneItems[index].item)
      }
      return
    }
    const hit=ray.intersectObjects(sceneItems.map(entry=>entry.group),true)[0]
    if(hit){let part=hit.object;while(!part.userData.item&&part.parent)part=part.parent;if(part.userData.item)pick(part.userData.item)}
  })
  byId('world-top').onclick=()=>{
    const top=orbit.getPolarAngle()>.05
    resetPosition(top)
  }
  byId('world-close').onclick=()=>dialog.close()
  byId('world-terrain').onclick=()=>{mode='terrain';render()}
  byId('world-machine').onclick=()=>{mode='machine';render()}
  byId<HTMLInputElement>('world-search').oninput=rows
  const observer=new ResizeObserver(()=>{
    renderer.setSize(host.clientWidth,host.clientHeight)
    camera.aspect=host.clientWidth/Math.max(1,host.clientHeight)
    camera.updateProjectionMatrix()
    resetPosition()
  })
  observer.observe(host)
  const projected=new T.Vector3()
  function tick(now:number){
    frame=requestAnimationFrame(tick)
    orbit.update()
    camera.updateMatrixWorld()
    const progress=motion.matches?1:Math.min(1,(now-started)/460)
    const active=preview||selected
    const width=host.clientWidth,height=host.clientHeight
    if(terrain){
      terrain.water.material.uniforms.time.value=motion.matches?0:now*.001
      terrain.selection.value=sceneItems.findIndex(entry=>entry.item.path===active)
    }
    const used:{x:number,y:number}[]=[]
    const limit=width<600?4:7
    const sorted=active?[...sceneItems].sort((a,b)=>Number(b.item.path===active)-Number(a.item.path===active)):sceneItems
    for(const {group,label,item} of sorted){
      group.position.y=mode==='machine'?(1-progress)**3*-.8:0
      projected.set(group.position.x,group.position.y+group.userData.height+.24,group.position.z).project(camera)
      label.style.transform='translate(-50%, -100%)'
      label.style.left=(projected.x+1)*50+'%'
      label.style.top=(1-projected.y)*50+'%'
      const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2
      const margin=width<600?46:70
      const outside=projected.z>1||x<margin||x>width-margin||y<34||y>height-18
      const secondary=terrain&&item.path!==active&&sceneItems.length>10&&used.length>=3&&(!item.folder||item.count<3)&&sceneItems[0].item.folder
      const crowded=terrain&&(used.length>=limit||used.some(p=>Math.abs(p.x-x)<margin*1.8&&Math.abs(p.y-y)<62))
      label.hidden=Boolean(outside||crowded||secondary)
      label.classList.toggle('selected',item.path===active)
      if(!label.hidden)used.push({x,y})
    }
    renderer.render(scene,camera)
  }
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(frame);observer.disconnect();orbit.dispose();discard();sun.shadow.dispose()
    renderer.dispose();renderer.forceContextLoss();dialog.remove();close()
  },{once:true})
  render()
  frame=requestAnimationFrame(tick)
}
