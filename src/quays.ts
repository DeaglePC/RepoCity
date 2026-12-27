import * as T from 'three'
import { fileSignature } from './architecture'
import { promenade, type CityPlan, type Rect } from './layout'

type Light = {value:number}
type Bridge = {start:number, end:number, center:number, width:number, alongX:boolean}

function crossingBounds({start,end,center,width,alongX}:Bridge):Rect {
  const edge=center-width*.52
  return alongX
    ? {x:start,z:edge,w:end-start,d:width*1.04}
    : {x:edge,z:start,w:width*1.04,d:end-start}
}

function intersects(a:Rect,b:Rect) {
  const epsilon=.002
  return a.x+a.w>b.x+epsilon && a.z+a.d>b.z+epsilon &&
    a.x<b.x+b.w-epsilon && a.z<b.z+b.d-epsilon
}

// Only span uninterrupted water. Leave space for landings and keep decks from crossing.
export function crossings({islands,side}:CityPlan) {
  const candidates=[...islands].filter(tile=>Math.min(tile.w,tile.d)>2.1)
    .sort((a,b)=>b.count-a.count).slice(0,145)
  const spans:Array<Bridge & {a:Rect,b:Rect}>=[]
  for(const alongX of [true,false]){
    const low=(r:Rect)=>alongX?r.x:r.z
    const length=(r:Rect)=>alongX?r.w:r.d
    const across=(r:Rect)=>alongX?r.z:r.x
    const breadth=(r:Rect)=>alongX?r.d:r.w
    candidates.sort((a,b)=>low(a)-low(b))
    for(let i=0;i<candidates.length;i++){
      const a=candidates[i]
      for(let j=i+1;j<candidates.length;j++){
        const b=candidates[j]
        const start=low(a)+length(a),end=low(b)
        const from=Math.max(across(a),across(b))
        const to=Math.min(across(a)+breadth(a),across(b)+breadth(b))
        if(end-start>side*.155)break
        if(to-from<3||end-start<1)continue
        const width=Math.min(3.7,Math.max(.84,(end-start)*.19),(to-from)*.36)
        spans.push({start,end,center:(from+to)/2,width,alongX,a,b})
      }
    }
  }
  // A spanning forest prevents a cluster of tiny crossings from consuming all
  // the bridge budget before the main shipping channel is reached.
  const parent=new Map<Rect,Rect>()
  function root(tile:Rect) {
    while(parent.has(tile))tile=parent.get(tile)!
    return tile
  }
  const bridges:Bridge[]=[]
  const blocked:Rect[]=[]
  const priority=(bridge:Bridge)=>(bridge.end-bridge.start)/bridge.width**.8
  for(const {a,b,...bridge} of spans.sort((left,right)=>priority(left)-priority(right))){
    const first=root(a),second=root(b)
    if(first===second)continue
    const rect=crossingBounds(bridge)
    if(blocked.some(other=>intersects(rect,other))||islands.some(other=>intersects(rect,other)))continue
    parent.set(first,second)
    bridges.push(bridge)
    blocked.push(rect)
  }
  return bridges
}

type Part={x:number,y:number,z:number,w:number,h:number,d:number,tint:string,roll:number,pitch:number,light:number}
type Tree={x:number,z:number,radius:number,tint:string}

// The mesh shadow covers directional light. A soft, camera-independent
// footprint also darkens the diffuse light at the foot of each building.
export function groundContact(plan:CityPlan) {
  const size=768
  const field=new Uint8Array(size*size)
  const scale=size/plan.side
  for(const b of plan.buildings){
    const cx=b.x*scale+size*.5,cz=b.z*scale+size*.5
    const w=b.w*.5*scale,d=b.d*.5*scale
    const radius=Math.max(1,scale*Math.min(.58+.09*b.h,b.w*.68,b.d*.68,1.7))
    const left=Math.max(0,Math.floor(cx-w-radius)),right=Math.min(size,Math.ceil(cx+w+radius))
    const front=Math.max(0,Math.floor(cz-d-radius)),back=Math.min(size,Math.ceil(cz+d+radius))
    for(let z=front;z<back;z++){
      const dz=Math.max(0,Math.abs(z+.5-cz)-d)/radius
      for(let x=left;x<right;x++){
        const dx=Math.max(0,Math.abs(x+.5-cx)-w)/radius
        const falloff=Math.max(0,1-dx*dx-dz*dz)
        const i=z*size+x
        field[i]=Math.max(field[i],Math.round(255*falloff*falloff))
      }
    }
  }
  const texture=new T.DataTexture(field,size,size,T.RedFormat)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function quays(plan:CityPlan,night:Light,cyber:Light,groundTint:{value:T.Color}) {
  const parts:Part[]=[]
  const trees:Tree[]=[]
  const height=.015
  const ivory='#eee4cc', stone='#a79478', asphalt='#536161', metal='#526665'
  const green=['#477a53','#659455','#407653','#82a560','#628e51','#347660']
  const put=(x:number,y:number,z:number,w:number,h:number,d:number,tint:string,roll=0,pitch=0,light=0)=>{
    parts.push({x,y,z,w,h,d,tint,roll,pitch,light})
  }
  const bridges=crossings(plan)
  const landings=bridges.map(bridge=>{
    const rect=crossingBounds(bridge)
    return {x:rect.x-1.9,z:rect.z-1.9,w:rect.w+3.8,d:rect.d+3.8}
  })
  for(const {start,end,center,width,alongX} of bridges){
    const gap=end-start
    const major=gap>Math.max(8,plan.side*.041)&&width>1.32
    const segments=major?10:5
    const rise=Math.min(1.25,gap*.085)
    const profile=(t:number)=>.085+Math.sin(t*Math.PI)*rise
    const bar=(along:number,y:number,offset:number,length:number,h:number,w:number,tint:string,angle=0,light=0)=>{
      const across=center+offset
      if(alongX)put(along,y,across,length,h,w,tint,angle,0,light)
      else put(across,y,along,w,h,length,tint,0,-angle,light)
    }
    const link=(from:number,to:number,y0:number,y1:number,offset:number,h:number,w:number,tint:string,light=0)=>{
      const length=Math.hypot(to-from,y1-y0)+.01
      bar((from+to)/2,(y0+y1)/2,offset,length,h,w,tint,Math.atan2(y1-y0,to-from),light)
    }
    for(let k=0;k<segments;k++){
      const t0=k/segments,t1=(k+1)/segments
      const begin=start+gap*t0,finish=start+gap*t1
      const y0=profile(t0),y1=profile(t1)
      link(begin,finish,y0,y1,0,.24,width,ivory)
      link(begin,finish,y0+.127,y1+.127,0,.024,width*.75,asphalt)
      for(const sign of [-1,1]){
        const edge=width*.45*sign
        link(begin,finish,y0+.39,y1+.39,edge,.07,.073,metal,.5)
        bar(begin,y0+.24,edge,.065,.34,.067,metal)
        if(k===segments-1)bar(finish,y1+.24,edge,.065,.34,.067,metal)
        if(!major)continue
        const spanY=(t:number)=>.56+profile(t)+Math.sin(Math.PI*t)*gap*.185
        const arch=spanY(t0)
        link(begin,finish,arch,spanY(t1),edge,.20,.19,ivory,.35)
        bar(begin,(arch+y0+.39)/2,edge,.07,arch-y0-.39,.07,metal)
        if(k===2||k===segments-2){
          bar(begin,y0-.56,edge*.81,.31,1.62,.31,stone)
          bar(begin,arch+.10,edge,.18,.18,.18,'#f8d593',0,1)
        }
      }
      if(major)link(begin+.06,finish-.15,y0+.146,y1+.146,0,.01,.036,ivory)
    }
  }
  // Walkways, tree planters and beacons are batched with the bridges.
  for(const {x,z,w,d,alongX} of plan.avenues) {
    const short=alongX?d:w
    const y=alongX?.015:.029
    put(x+w/2,y,z+d/2,w,.025,d,asphalt)
    if(short>.7){
      const length=alongX?w:d
      for(let offset=.42;offset<length-.35;offset+=1.6){
        put(x+(alongX?offset:w/2),y+.016,z+(alongX?d/2:offset),alongX?.53:.036,.005,alongX?.036:.53,'#e2ce9c')
      }
    }
  }
  for(const island of plan.islands){
    const {x,z,w,d}=island
    // Negative light strength marks foundation stone in the shared box batch.
    const cx=x+w/2,cz=z+d/2
    put(cx,-.54,cz,w,.42,d,'#9aadaa',0,0,-1)
    put(cx,-.25,cz,w*.995,.19,d*.995,'#c0c1b4',0,0,-1)
    put(cx,-.087,cz,w*.985,.17,d*.985,'#f3eee5',0,0,-1)
    const margin=promenade(island)
    if(margin<.20)continue
    // A single-file repository has a central civic square instead of streets.
    // Keep four garden courts outside the occupied lot and leave clear axes.
    const only=plan.buildings.length===1?plan.buildings[0]:undefined
    if(only?.monument){
      const extentX=w*.5-margin-.16,extentZ=d*.5-margin-.16
      const pad=only.w*.5+.29
      const path=Math.min(.71,only.w*.25)
      for(const sign of [-1,1]){
        for(const along of [true,false]){
          const length=(along?extentZ:extentX)-pad
          if(length<.15)continue
          const delta=sign*(pad+length/2)
          put(cx+(along?0:delta),.012,cz+(along?delta:0),along?path*2:length,.026,along?length:path*2,'#e7ded2')
          for(const edge of [-1,1])put(cx+(along?edge*path:delta),.026,cz+(along?delta:edge*path),
            along?.048:length,.011,along?length:.048,'#b08e62',0,0,.12)
        }
      }
      const garden=(x:number,z:number,width:number,depth:number)=>{
        if(Math.min(depth,width)<.24)return
        put(x,.027,z,width,.07,depth,'#e2d1b9')
        put(x,.076,z,width-.14,.047,depth-.14,'#72965e')
        const radius=Math.min(.197,.21*Math.min(width,depth))
        for(const sign of [-1,1]){
          const tx=x+sign*width*.32,tz=z+sign*depth*.32
          put(tx,.78*radius,tz,radius*.23,radius*1.56,radius*.23,'#795a40')
          trees.push({x:tx,z:tz,radius,tint:sign>0?'#407557':'#5b8652'})
        }
      }
      for(const i of [-1,1])for(const k of [-1,1]){
        garden(cx+i*(pad+extentX)*.5,cz+k*(path+extentZ)*.5,extentX-pad-.25,extentZ-path-.32)
        garden(cx+i*(path+pad)*.5,cz+k*(pad+extentZ)*.5,pad-path-.32,extentZ-pad-.25)
      }
    }
    for(const alongX of [true,false]){
      const length=alongX?w:d
      const remaining=length-(alongX?0:margin*2)
      if(remaining<=0)continue
      for(const sign of [-1,1]){
        const center=alongX?x+w/2:z+d/2
        const edge=alongX?z+(sign>0?d:0):x+(sign>0?w:0)
        const line=(inset:number,y:number,breadth:number,h:number,tint:string,glow=0)=>{
          const lateral=edge-sign*inset
          put(alongX?center:lateral,y,alongX?lateral:center,alongX?remaining:breadth,h,alongX?breadth:remaining,tint,0,0,glow)
        }
        line(margin*.5,height,margin,.044,'#d5cdb8')
        line(margin*.065,.075,margin*.13,.09,ivory,.18)
        line(margin*.92,.046,margin*.11,.024,stone)
        if(margin<.51)continue
        const count=Math.floor((length-margin*2)/Math.max(1.7,margin*1.85))
        const seed=fileSignature(island.path+(alongX?'x':'z')+sign)
        for(let i=0;i<count;i++){
          const along=center+((i+.5)/count-.5)*(length-2*margin)
          const across=edge-sign*margin*.52
          const px=alongX?along:across,pz=alongX?across:along
          if(landings.some(r=>px>r.x&&px<r.x+r.w&&pz>r.z&&pz<r.z+r.d))continue
          const variation=(seed+i*.6180339887)%1
          if((i+Math.floor(seed*3))%5===1){
            const h=.86+margin*.37
            put(px,h/2,pz,.075,h,.075,metal)
            put(px,h,pz,.22,.26,.22,'#fce5ac',0,0,1)
            put(px,h+.15,pz,.25,.05,.25,metal)
          }else if(trees.length<3200){
            const radius=margin*(.35+.18*variation)*(only?.monument ? .80 : 1)
            put(px,.071,pz,radius*1.4,.08,radius*1.4,'#668258')
            put(px,radius*.70,pz,radius*.21,radius*1.42,radius*.21,'#674d36')
            trees.push({x:px,z:pz,radius,tint:green[Math.floor(variation*green.length)]})
          }
        }
      }
    }
  }
  const transform=new T.Object3D()
  const paint=new T.Color()
  const material=new T.MeshStandardMaterial({roughness:.79})
  const lights=new Float32Array(parts.length)
  const contact=groundContact(plan)
  material.addEventListener('dispose',()=>contact.dispose())
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{night,cyber,groundTint,contact:{value:contact},span:{value:plan.side}})
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vDeck;
      attribute float lightStrength;
      varying float vLight;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vDeck=(instanceMatrix*vec4(position,1.)).xyz;
      vLight=lightStrength;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vDeck;
      uniform sampler2D contact;
      uniform float night, cyber, span;
      uniform vec3 groundTint;
      varying float vLight;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      diffuseColor.rgb*=vLight<0.?groundTint:mix(vec3(1.),vec3(.18,.24,.32),night);
      float shade=texture2D(contact,vDeck.xz/span+.5).r;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.53,.58),shade*(1.-smoothstep(.05,.42,vDeck.y)));
      totalEmissiveRadiance+=mix(vec3(1.6,.85,.28),vec3(.18,.95,1.34),cyber)*max(vLight,0.)*night;`)
  }
  const deck=new T.InstancedMesh(new T.BoxGeometry(),material,parts.length)
  for(const [i,part] of parts.entries()){
    transform.position.set(part.x,part.y,part.z)
    transform.scale.set(part.w,part.h,part.d)
    transform.rotation.set(part.pitch,0,part.roll)
    transform.updateMatrix()
    deck.setMatrixAt(i,transform.matrix)
    deck.setColorAt(i,paint.set(part.tint))
    lights[i]=part.light
  }
  deck.geometry.setAttribute('lightStrength',new T.InstancedBufferAttribute(lights,1))
  deck.receiveShadow=true
  const leaves=new T.MeshStandardMaterial({flatShading:true,roughness:.96})
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.night=night
    shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=mix(vec3(1.),vec3(.26,.42,.56),night);`)
  }
  const canopy=new T.InstancedMesh(new T.DodecahedronGeometry(1),leaves,trees.length)
  for(const [i,{x,z,radius,tint}] of trees.entries()){
    const height=radius*(1.15+.55*((i*.61)%1))
    transform.position.set(x,radius+height,z)
    transform.scale.set(radius,height,radius*.96)
    transform.rotation.set(.12,i*.61,.045)
    transform.updateMatrix()
    canopy.setMatrixAt(i,transform.matrix)
    canopy.setColorAt(i,paint.set(tint))
  }
  canopy.receiveShadow=true
  canopy.castShadow=true
  return {deck,canopy}
}
