import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A closed course outside the buildable treemap, with an extra berth at every corner.
const departures=[.148,.35,.526,.646,.75,.910]
export const ferryCount=departures.length
const course=new T.CatmullRomCurve3([
  [-.48,.49],[-.28,.48],[0,.465],[.36,.495],[.53,.47],
  [.587,.34],[.58,0],[.575,-.36],[.5,-.474],[.17,-.477],
  [-.21,-.46],[-.52,-.478],[-.58,-.34],[-.57,0],[-.573,.37],
].map(([x,z])=>new T.Vector3(x,0,z)),true)

function ferryHull() {
  const pieces:T.BufferGeometry[]=[]
  const hull=new T.Shape()
  hull.moveTo(-.48,-.115)
  hull.lineTo(.32,-.12)
  hull.lineTo(.49,-.048)
  hull.lineTo(.52,0)
  hull.lineTo(.49,.048)
  hull.lineTo(.32,.12)
  hull.lineTo(-.48,.115)
  hull.closePath()
  function piece(geometry:T.BufferGeometry,paint:string,accent=0,light=0) {
    const color=new T.Color(paint)
    const count=geometry.getAttribute('position').count
    const colors=new Float32Array(count*3)
    for(let i=0;i<count;i++)color.toArray(colors,i*3)
    geometry.setAttribute('paint',new T.BufferAttribute(colors,3))
    geometry.setAttribute('stripe',new T.BufferAttribute(new Float32Array(count).fill(accent),1))
    geometry.setAttribute('beacon',new T.BufferAttribute(new Float32Array(count).fill(light),1))
    pieces.push(geometry)
  }
  function layer(y:number,h:number,scale:number,color:string,accent=0){
    const shape=new T.ExtrudeGeometry(hull,{depth:h,bevelEnabled:false})
    piece(shape.rotateX(-Math.PI/2).scale(scale,1,scale).translate(0,y,0),color,accent)
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,tint:string,accent=0,light=0) {
    piece(new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z),tint,accent,light)
  }
  const cream='#fff7de', ink='#193c4b'
  layer(-.058,.126,.985,ink)
  layer(.060,.031,1,cream,1)
  layer(.089,.025,1.01,cream)
  block(-.05,.14,0,.67,.064,.19,cream)
  block(-.05,.197,0,.66,.058,.184,ink,0,.48)
  for(let i=0;i<10;i++)block(-.36+i*.069,.197,0,.014,.060,.19,cream)
  block(-.05,.24,0,.73,.032,.23,cream)
  block(.125,.284,0,.20,.065,.174,ink,0,.62)
  block(.125,.322,0,.23,.021,.20,cream)
  block(-.19,.306,0,.10,.10,.12,cream,1)
  block(-.19,.366,0,.113,.028,.135,ink)
  block(.10,.397,0,.016,.14,.013,cream)
  block(.095,.468,0,.029,.027,.025,'#f6c16d',0,1)
  block(-.377,.308,0,.010,.14,.013,cream)
  block(-.423,.356,0,.09,.047,.014,cream,1)
  const geometry=mergeGeometries(pieces)
  for(const piece of pieces)piece.dispose()
  return geometry
}

export class Ferries {
  readonly wakes=Array.from({length:ferryCount},()=>new T.Vector4())
  readonly mesh:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>
  private transform=new T.Object3D()
  private tangent=new T.Vector3()
  private lengths=[1.14,.89,1.03,.86,1.09,.83]

  constructor(night:{value:number}) {
    const material=new T.MeshStandardMaterial({roughness:.56,metalness:.08})
    material.onBeforeCompile=shader=>{
      shader.uniforms.night=night
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        attribute vec3 paint;
        attribute float stripe,beacon;
        varying vec3 vPaint;
        varying float vBeacon;`).replace('#include <begin_vertex>',`#include <begin_vertex>
        vPaint=mix(paint,instanceColor,stripe);
        vBeacon=beacon;`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform float night;
        varying vec3 vPaint;
        varying float vBeacon;`).replace('#include <color_fragment>',`
        diffuseColor.rgb=vPaint*mix(vec3(1.),vec3(.34,.43,.60),night);`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.4,.76,.25)*vBeacon*night;`)
    }
    this.mesh=new T.InstancedMesh(ferryHull(),material,ferryCount)
    this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const paint=['#df492d','#d88429','#245c7d','#e6a748','#28827d','#bb4536']
    paint.forEach((tint,index)=>this.mesh.setColorAt(index,new T.Color(tint)))
  }

  update(time:number,side:number) {
    const boat=this.transform
    for(let i=0;i<ferryCount;i++){
      const t=(departures[i]+time*.0043)%1
      const size=side*.028*this.lengths[i]
      course.getPointAt(t,boat.position).multiplyScalar(side)
      course.getTangentAt(t,this.tangent)
      boat.rotation.set(Math.sin(time*1.81+i)*.032,-Math.atan2(this.tangent.z,this.tangent.x),.018*Math.sin(time*1.17+i),'YXZ')
      boat.position.y=-.48+size*.009*Math.sin(time*1.56+i*1.3)
      boat.scale.setScalar(size)
      boat.updateMatrix()
      this.mesh.setMatrixAt(i,boat.matrix)
      this.wakes[i].set(boat.position.x,boat.position.z,this.tangent.x/size,this.tangent.z/size)
    }
    this.mesh.instanceMatrix.needsUpdate=true
  }
}
