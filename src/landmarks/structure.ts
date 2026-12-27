import * as T from 'three'
import type { Building } from '../layout'

export type Point=[number,number,number]
export type Finish={paint:string;light?:number;windows?:number}
export const stone:Finish={paint:'#f1e2c6'}
export const ivory:Finish={paint:'#fff3d5',light:.14}
export const steel:Finish={paint:'#b6ced4',light:.12}
export const dark:Finish={paint:'#234856',light:.105}
export const glass:Finish={paint:'#428aa1',windows:1}
export const gilt:Finish={paint:'#d89945',light:.47}
export const lamp:Finish={paint:'#fff0b9',light:1.2}
export const beacon:Finish={paint:'#df452e',light:1.1}
export const tau=Math.PI*2

// Author models in units of one plaza width, with vertical positions given
// as fractions of the roof height. Round features keep their proportions.
export class Structure {
  private positions:number[]=[]
  private normals:number[]=[]
  private colors:number[]=[]
  private indices:number[]=[]
  private finishes:number[]=[]
  private anchors:number[]=[]
  private site!:Building
  private transform=new T.Matrix4()
  private aspect=1
  private previousColor=new T.Color()
  private point=new T.Vector3()
  private normal=new T.Vector3()
  private normalMatrix=new T.Matrix3()
  private up=new T.Vector3(0,1,0)
  private boxShape=new T.BoxGeometry()
  private pole=new T.CylinderGeometry(1,1,1,6)
  private ball=new T.SphereGeometry(1,24,16)
  private bead=new T.SphereGeometry(1,14,9)
  private cylinders=new Map<string,T.CylinderGeometry>()
  private wheel=new T.CylinderGeometry(1,1,1,32)
  readonly ranges:number[]=[]

  begin(b:Building) {
    this.site=b
    this.aspect=b.h/b.w
    this.transform.makeScale(b.w,b.w,b.w).setPosition(b.x,0,b.z)
    this.box([0,.006,0],[.996,.012,.996],stone)
    this.box([0,.015,0],[.959,.006,.959],{paint:'#a0a395'})
  }

  tilt(angle:number,offset:number) {
    this.transform.multiply(new T.Matrix4().makeTranslation(offset,0,0))
    this.transform.multiply(new T.Matrix4().makeRotationZ(angle))
  }

  faceQuay() {
    this.transform.multiply(new T.Matrix4().makeRotationY(Math.PI/2))
  }

  shell(points:Point[],triangles:number[],finish:Finish) {
    const surface=new T.BufferGeometry()
    surface.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    surface.setIndex(triangles)
    surface.computeVertexNormals()
    this.part(surface,new T.Vector3(),new T.Vector3(1,this.aspect,1),new T.Quaternion(),finish)
    surface.dispose()
  }

  private world([x,y,z]:Point) {
    return new T.Vector3(x,y*this.aspect,z)
  }

  private part(shape:T.BufferGeometry,center:T.Vector3,scale:T.Vector3,orientation:T.Quaternion,finish:Finish) {
    const matrix=new T.Matrix4().compose(center,orientation,scale).premultiply(this.transform)
    this.normalMatrix.getNormalMatrix(matrix)
    const start=this.positions.length/3
    const {position,normal}=shape.attributes
    const paint=this.previousColor.set(finish.paint)
    const index=shape.index!
    for(let i=0;i<position.count;i++){
      this.point.fromBufferAttribute(position,i).applyMatrix4(matrix)
      this.normal.fromBufferAttribute(normal,i).applyNormalMatrix(this.normalMatrix)
      this.positions.push(this.point.x,this.point.y,this.point.z)
      this.normals.push(this.normal.x,this.normal.y,this.normal.z)
      this.colors.push(paint.r,paint.g,paint.b)
      this.finishes.push(finish.light??0,finish.windows??0)
      this.anchors.push(this.site.x,this.site.z,this.site.w,this.site.h)
    }
    for(let i=0;i<index.count;i++)this.indices.push(start+index.getX(i))
  }

  box(center:Point,[w,h,d]:Point,finish:Finish,yaw=0) {
    this.part(this.boxShape,this.world(center),new T.Vector3(w,h*this.aspect,d),
      new T.Quaternion().setFromAxisAngle(this.up,yaw),finish)
  }

  column(center:Point,bottom:number,top:number,h:number,finish:Finish,sides=24) {
    const scale=Math.max(top,bottom)
    if(!scale||!h)return
    const key=sides+':'+(top/scale).toFixed(6)+':'+(bottom/scale).toFixed(6)
    let shape=this.cylinders.get(key)
    if(!shape){
      shape=new T.CylinderGeometry(top/scale,bottom/scale,1,sides,1,false,sides===4?Math.PI/4:0)
      this.cylinders.set(key,shape)
    }
    this.part(shape,this.world(center),new T.Vector3(scale,h*this.aspect,scale),new T.Quaternion(),finish)
  }

  ring(y:number,radius:number,height:number,finish:Finish,x=0,z=0) {
    this.part(this.wheel,this.world([x,y,z]),new T.Vector3(radius,height*this.aspect,radius),new T.Quaternion(),finish)
  }

  ballAt(center:Point,radius:number,finish:Finish) {
    this.part(this.ball,this.world(center),new T.Vector3(radius,radius,radius),new T.Quaternion(),finish)
  }

  beam(from:Point,to:Point,radius:number,finish:Finish) {
    const a=this.world(from),b=this.world(to)
    const axis=b.clone().sub(a)
    const size=new T.Vector3(radius,axis.length()+radius*.34,radius)
    const orientation=new T.Quaternion().setFromUnitVectors(this.up,axis.normalize())
    this.part(this.pole,a.lerp(b,.5),size,orientation,finish)
  }

  dial(center:Point,radius:number,normal:Point,finish:Finish) {
    const orientation=new T.Quaternion().setFromUnitVectors(this.up,new T.Vector3(...normal))
    this.part(this.wheel,this.world(center),new T.Vector3(radius,.018,radius),orientation,finish)
  }

  // Nested frames keep length units consistent between towers and low buildings.
  at(center:Point,yaw:number,build:()=>void) {
    const frame=this.transform.clone()
    this.transform.multiply(new T.Matrix4().makeTranslation(...this.world(center).toArray()))
    if(yaw)this.transform.multiply(new T.Matrix4().makeRotationY(yaw))
    build()
    this.transform.copy(frame)
  }

  oval(center:Point,radii:Point,finish:Finish,yaw=0) {
    this.part(this.bead,this.world(center),this.world(radii),new T.Quaternion().setFromAxisAngle(this.up,yaw),finish)
  }

  // Convex flat polygons, optionally visible from inside an open canopy too.
  panel(points:Point[],finish:Finish,both=true) {
    const corners=points.map(p=>this.world(p).applyMatrix4(this.transform))
    const normal=new T.Vector3()
    const edge=new T.Vector3().subVectors(corners[1],corners[0])
    for(const corner of corners.slice(2)){
      normal.subVectors(corner,corners[0]).cross(edge).negate()
      if(normal.lengthSq()>1e-20)break
    }
    if(!normal.lengthSq())return
    normal.normalize()
    const paint=this.previousColor.set(finish.paint)
    for(let side=0;side<(both?2:1);side++){
      const start=this.positions.length/3
      for(const p of corners){
        this.positions.push(p.x,p.y,p.z)
        this.normals.push(normal.x,normal.y,normal.z)
        this.colors.push(paint.r,paint.g,paint.b)
        this.finishes.push(finish.light??0,finish.windows??0)
        this.anchors.push(this.site.x,this.site.z,this.site.w,this.site.h)
      }
      for(let i=2;i<corners.length;i++)this.indices.push(start,start+i-1,start+i)
      corners.reverse()
      normal.negate()
    }
  }

  // The front edge of a level runs from left to right along positive X.
  loft(levels:Point[][],finish:Finish,cap=true){
    const n=levels[0].length
    for(let row=1;row<levels.length;row++){
      const below=levels[row-1],above=levels[row]
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        this.panel([below[i],below[j],above[j],above[i]],finish,false)
      }
    }
    if(cap){
      this.panel(levels[0].slice().reverse(),finish,false)
      this.panel(levels.at(-1)!,finish,false)
    }
  }

  taper([x,y,z]:Point,w:number,d:number,topW:number,topD:number,h:number,finish:Finish,dx=0,dz=0){
    this.loft([rect(x,y-h/2,z,w,d),rect(x+dx,y+h/2,z+dz,topW,topD)],finish)
  }

  // Smooth revolved and freeform surfaces. Separate back vertices preserve
  // the correct lighting and picking when a shell is open.
  grid(cols:number,rows:number,point:(u:number,v:number)=>Point,finish:Finish,both=false){
    const points:Point[]=[],faces:number[]=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      points.push(point(i/cols,j/rows))
      if(!i||!j)continue
      const c=points.length-1,b=c-cols-1
      faces.push(b-1,b,c,c,c-1,b-1)
    }
    this.shell(points,faces,finish)
    if(both)this.shell(points,faces.reverse(),finish)
  }

  turn(x:number,z:number,profile:[number,number][],finish:Finish,n=24,ellipse=1){
    this.grid(n,profile.length-1,(u,v)=>{
      const [y,r]=profile[Math.round(v*(profile.length-1))]
      return [x+Math.sin(tau*u)*r,y,z+Math.cos(tau*u)*r*ellipse]
    },finish)
  }

  rail(points:Point[],radius:number,finish:Finish) {
    for(let i=1;i<points.length;i++)this.beam(points[i-1],points[i],radius,finish)
  }

  finish() {this.ranges.push(this.indices.length/3)}

  geometry() {
    const mesh=new T.BufferGeometry()
    // A revolved pole or a pitched ridge can collapse two corners to one
    // point. Remove those triangles at GPU precision and keep hit ranges exact.
    const vertices=new Float32Array(this.positions)
    let cursor=0,kept=0
    for(let part=0;part<this.ranges.length;part++){
      const end=this.ranges[part]*3
      while(cursor<end){
        const a=this.indices[cursor++]*3,b=this.indices[cursor++]*3,c=this.indices[cursor++]*3
        const ux=vertices[b]-vertices[a],uy=vertices[b+1]-vertices[a+1],uz=vertices[b+2]-vertices[a+2]
        const vx=vertices[c]-vertices[a],vy=vertices[c+1]-vertices[a+1],vz=vertices[c+2]-vertices[a+2]
        if(uy*vz===uz*vy&&uz*vx===ux*vz&&ux*vy===uy*vx)continue
        this.indices[kept++]=a/3
        this.indices[kept++]=b/3
        this.indices[kept++]=c/3
      }
      this.ranges[part]=kept/3
    }
    this.indices.length=kept
    mesh.setIndex(this.indices)
    mesh.setAttribute('position',new T.BufferAttribute(vertices,3))
    mesh.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    mesh.setAttribute('finish',new T.Float32BufferAttribute(this.finishes,2))
    mesh.setAttribute('anchor',new T.Float32BufferAttribute(this.anchors,4))
    this.boxShape.dispose()
    this.pole.dispose()
    this.ball.dispose()
    this.wheel.dispose()
    this.bead.dispose()
    for(const shape of this.cylinders.values())shape.dispose()
    return mesh
  }
}

export function radial(angle:number,radius:number,y:number):Point {
  return [Math.sin(angle)*radius,y,Math.cos(angle)*radius]
}

export function rect(x:number,y:number,z:number,w:number,d:number):Point[]{
  return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]]
}

export function range(n:number,point:(t:number)=>Point) {
  return Array.from({length:n+1},(_,i)=>point(i/n))
}

export function paint(color:string,light=0,windows=0):Finish{return {paint:color,light,windows}}
export const bronze=paint('#b78046',.10)
export const jade=paint('#348476',.08)
// A negative window factor marks a pool or the water inset beneath a bridge.
export const water=paint('#338899',0,-1)
export const grass=paint('#72a263')
export const slate=paint('#425769')
export const sand=paint('#d9a163')
export const terracotta=paint('#ac4e34')
export const pi=Math.PI
export const {cos,sin}=Math
