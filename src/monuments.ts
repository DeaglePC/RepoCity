import * as T from 'three'
import type { Building } from './layout'
import type { Monument } from './landmarks'

type Point=[number,number,number]
type Finish={paint:string;light?:number;windows?:number}
const stone:Finish={paint:'#f1e2c6'}
const ivory:Finish={paint:'#fff3d5',light:.14}
const steel:Finish={paint:'#b6ced4',light:.12}
const dark:Finish={paint:'#234856'}
const glass:Finish={paint:'#428aa1',windows:1}
const gilt:Finish={paint:'#d89945',light:.47}
const lamp:Finish={paint:'#fff0b9',light:1.2}
const beacon:Finish={paint:'#df452e',light:1.1}
const tau=Math.PI*2

// Author models in units of one plaza width, with vertical positions given
// as fractions of the roof height. Round features keep their proportions.
class Structure {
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
    const shape=new T.CylinderGeometry(top,bottom,1,sides,1,false,sides===4?Math.PI/4:0)
    this.part(shape,this.world(center),new T.Vector3(1,h*this.aspect,1),new T.Quaternion(),finish)
    shape.dispose()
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

  finish() {this.ranges.push(this.indices.length/3)}

  geometry() {
    const mesh=new T.BufferGeometry()
    mesh.setIndex(this.indices)
    mesh.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    mesh.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    mesh.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    mesh.setAttribute('finish',new T.Float32BufferAttribute(this.finishes,2))
    mesh.setAttribute('anchor',new T.Float32BufferAttribute(this.anchors,4))
    this.boxShape.dispose()
    this.pole.dispose()
    this.ball.dispose()
    this.wheel.dispose()
    return mesh
  }
}

function radial(angle:number,radius:number,y:number):Point {
  return [Math.sin(angle)*radius,y,Math.cos(angle)*radius]
}

function eiffel(s:Structure) {
  const bronze={paint:'#8f5436',light:.24},copper={paint:'#c7874c',light:.49}
  const lattice={paint:'#633c2d',light:.30}
  const stages=[[.025,.415],[.18,.292],[.355,.168],[.474,.112],[.66,.072],[.855,.049]]
  for(let side=0;side<4;side++){
    const theta=side*tau/4
    const at=(half:number,y:number,offset:number):Point=>[
      Math.sin(theta)*half+Math.cos(theta)*offset,y,
      Math.cos(theta)*half-Math.sin(theta)*offset,
    ]
    s.box(at(.412,.032,.412),[.14,.034,.14],stone)
    for(let k=1;k<stages.length;k++){
      const [bottom,start]=stages[k-1],[top,end]=stages[k]
      const thickness=.011+start*.053
      s.beam(at(start,bottom,start),at(end,top,end),thickness,bronze)
      if(k<=2){
        s.beam(at(start,bottom,start*.80),at(end,top,end*.80),thickness*.64,copper)
        for(let j=0;j<4;j++){
          const t=j/4,u=(j+1)/4
          const r=T.MathUtils.lerp(start,end,t),r2=T.MathUtils.lerp(start,end,u)
          const y=T.MathUtils.lerp(bottom,top,t),y2=T.MathUtils.lerp(bottom,top,u)
          for(const sign of [-1,1]){
            s.beam(at(r,y,sign*r),at(r2,y2,sign*r2*.80),.006,lattice)
            s.beam(at(r,y,sign*r*.80),at(r2,y2,sign*r2),.006,lattice)
          }
        }
      }
      if(k===1)continue
      const n=k===2?2:k===3?3:5
      for(let j=0;j<n;j++){
        const t=j/n,u=(j+1)/n
        const r=T.MathUtils.lerp(start,end,t),r2=T.MathUtils.lerp(start,end,u)
        const y=T.MathUtils.lerp(bottom,top,t),y2=T.MathUtils.lerp(bottom,top,u)
        s.beam(at(r,y,r),at(r2,y2,-r2),.0055,lattice)
        s.beam(at(r,y,-r),at(r2,y2,r2),.0055,lattice)
        if(k>2)s.beam(at(r,y,r),at(r,y,-r),.005,copper)
      }
    }
    const arch=(t:number)=>at(.35-.047*Math.sin(t*Math.PI),.054+.11*Math.sin(t*Math.PI),.351*Math.cos(t*Math.PI))
    for(let j=0;j<16;j++){
      s.beam(arch(j/16),arch((j+1)/16),.014,copper)
      if(j%2===0)s.beam(arch(j/16),at(.294,.174,.317*Math.cos(j*Math.PI/16)),.006,lattice)
    }
  }
  for(const [y,w] of [[.18,.704],[.355,.425],[.857,.177]]){
    s.box([0,y,0],[w,.022,w],bronze)
    s.box([0,y+.012,0],[w*1.025,.005,w*1.025],gilt)
    s.box([0,y+.022,0],[w*.94,.014,w*.94],dark)
    s.box([0,y+.03,0],[w*.99,.004,w*.99],copper)
  }
  s.column([0,.908,0],.067,.026,.074,copper,8)
  s.beam([0,.936,0],[0,.996,0],.009,bronze)
  s.ballAt([0,.995,0],.012,lamp)
}

function bigBen(s:Structure) {
  const sandstone={paint:'#daac69'},copper={paint:'#376968',light:.048}
  s.box([0,.05,0],[.92,.064,.92],sandstone)
  s.box([0,.305,0],[.74,.49,.74],{paint:'#bc8c53',windows:.65})
  s.box([0,.62,0],[.83,.185,.83],sandstone)
  for(const y of [.075,.25,.40,.50,.53,.719,.741])s.box([0,y,0],[.887,.012,.887],ivory)
  for(let side=0;side<4;side++){
    const theta=side*tau/4,sin=Math.sin(theta),cos=Math.cos(theta)
    const at=(depth:number,x:number,y:number):Point=>[sin*depth+cos*x,y,cos*depth-sin*x]
    for(let k=-3;k<=3;k++)s.box(at(.376,k*.108,.303),[.033,.439,.043],sandstone,theta)
    s.box(at(.369,.369,.395),[.094,.69,.094],stone)
    s.column(at(.37,.37,.773),.078,.006,.103,copper,4)
    const axis:Point=[sin,0,cos]
    s.dial(at(.42,0,.622),.358,axis,gilt)
    s.dial(at(.436,0,.622),.329,axis,dark)
    s.dial(at(.45,0,.622),.298,axis,{paint:'#fff3ce',light:.89})
    for(let j=0;j<12;j++){
      const a=j*tau/12
      s.beam(at(.464,.235*Math.sin(a),.622+.056*Math.cos(a)),at(.464,.282*Math.sin(a),.622+.067*Math.cos(a)),.013,dark)
    }
    s.beam(at(.468,0,.622),at(.468,-.152,.648),.022,dark)
    s.beam(at(.470,0,.622),at(.470,.206,.657),.017,dark)
    s.dial(at(.479,0,.622),.026,axis,gilt)
  }
  s.column([0,.807,0],.57,.189,.124,copper,4)
  s.box([0,.867,0],[.315,.024,.315],gilt)
  s.box([0,.892,0],[.22,.04,.22],dark)
  s.column([0,.946,0],.2,.013,.074,copper,4)
  s.beam([0,.98,0],[0,1,0],.018,gilt)
}

function pearl(s:Structure) {
  const pink={paint:'#cb3d68',light:.25}, ruby={paint:'#811338',light:.14}
  s.ring(.032,.49,.028,stone)
  for(let i=0;i<3;i++){
    const a=i*tau/3
    s.beam(radial(a,.446,.042),radial(a,.105,.269),.047,steel)
    s.beam(radial(a,.121,.04),radial(a,.121,.706),.044,ivory)
  }
  s.column([0,.465,0],.085,.072,.72,steel)
  for(const [y,r] of [[.252,.311],[.685,.251],[.858,.107]]){
    s.ballAt([0,y,0],r,pink)
    for(const q of [-.39,0,.39]){
      const radius=r*Math.sqrt(1-q*q)
      s.ring(y+q*r/4.18,radius+.003,r*.051,dark)
      s.ring(y+q*r/4.18+.004,radius+.007,.004,ivory)
    }
    for(let j=0;j<12;j++){
      const a=j*tau/12
      s.beam(radial(a,r*.9,y-r*.44/4.18),radial(a,r*1.01,y),.004,ruby)
      s.beam(radial(a,r*1.01,y),radial(a,r*.9,y+r*.44/4.18),.004,ruby)
    }
  }
  for(let i=0;i<5;i++)s.ballAt(radial(.5,.125,.374+i*.051),.051,pink)
  for(let j=0;j<8;j++)s.ring(.89+j*.014,.028-j*.002,.014,j%2?ivory:pink)
  s.ballAt([0,.996,0],.014,beacon)
}

function needle(s:Structure){
  const orange={paint:'#e3642d',light:.23}
  s.ring(.035,.36,.035,stone)
  s.column([0,.391,0],.087,.069,.70,dark)
  for(let i=0;i<3;i++){
    const a=i*tau/3
    for(const sign of [-1,1]){
      s.beam(radial(a+sign*.32,.28,.04),radial(a+sign*.14,.109,.348),.027,ivory)
      s.beam(radial(a+sign*.14,.109,.348),radial(a+sign*.36,.273,.738),.022,ivory)
    }
  }
  s.ring(.181,.276,.017,steel)
  s.column([0,.727,0],.23,.43,.053,ivory)
  s.ring(.757,.471,.014,steel)
  s.column([0,.775,0],.36,.327,.037,glass)
  s.ring(.801,.482,.011,ivory)
  s.column([0,.824,0],.465,.133,.042,orange)
  s.ring(.858,.126,.032,stone)
  s.column([0,.926,0],.057,.012,.143,ivory)
  s.ballAt([0,.995,0],.015,beacon)
}

function taipei(s:Structure) {
  const jade={paint:'#188a83',windows:1}, bronze={paint:'#c99d59',light:.21}
  s.column([0,.112,0],.67,.421,.186,jade,4)
  s.box([0,.205,0],[.78,.02,.78],bronze)
  for(let k=0;k<8;k++){
    const y=.213+k*.08
    s.column([0,y+.038,0],.39,.506,.077,jade,4)
    s.box([0,y+.077,0],[.737,.007,.737],steel)
    for(const sign of [-1,1])for(const front of [-1,1]){
      s.beam([sign*.276,y,front*.276],[sign*.365,y+.083,front*.365],.015,ivory)
    }
  }
  for(let i=0;i<4;i++){
    const a=i*tau/4
    s.dial(radial(a,.385,.202),.104,radial(a,1,0),gilt)
    s.dial(radial(a,.402,.202),.062,radial(a,1,0),dark)
  }
  s.column([0,.878,0],.355,.27,.051,jade,4)
  s.ring(.904,.209,.01,bronze)
  s.column([0,.932,0],.103,.037,.052,steel,8)
  s.beam([0,.956,0],[0,.997,0],.013,ivory)
}

function twins(s:Structure) {
  s.box([0,.048,0],[.995,.06,.63],stone)
  for(const sign of [-1,1]){
    const x=sign*.266
    let y=.074
    for(const [top,radius] of [[.295,.222],[.56,.197],[.679,.178],[.756,.154],[.809,.126],[.854,.104],[.883,.087]]){
      s.column([x,(y+top)*.5,0],radius,radius,top-y,glass,16)
      const rings=Math.ceil((top-y)/.029)
      for(let i=0;i<=rings;i++)s.ring(y+(top-y)*i/rings,radius+.009,.004,steel,x)
      for(let k=0;k<8;k++){
        const a=k*tau/8
        const px=x+Math.sin(a)*radius,pz=Math.cos(a)*radius
        s.beam([px,y,pz],[px,top,pz],.009,steel)
      }
      y=top
    }
    s.column([x,.906,0],.083,.032,.047,ivory)
    s.column([x,.961,0],.028,.004,.073,steel,12)
    s.ballAt([x,.996,0],.009,lamp)
  }
  s.box([0,.428,0],[.415,.037,.096],dark)
  for(const y of [.41,.449])s.box([0,y,0],[.415,.005,.111],ivory)
  for(const sign of [-1,1])s.beam([0,.41,0],[sign*.174,.335,0],.012,steel)
}

function khalifa(s:Structure){
  const ice={paint:'#6092ae',windows:1}
  s.column([0,.402,0],.155,.109,.77,ice)
  for(let i=0;i<3;i++){
    const a=(i+.2)*tau/3
    for(let step=0;step<5;step++){
      const top=.221+step*.112+i*.035
      const [x,,z]=radial(a,.377-step*.064,0)
      const radius=.103-step*.008
      s.column([x,(top+.021)/2,z],radius,radius*.87,top-.021,ice,12)
      s.ring(top,radius*.9,.005,ivory,x,z)
      s.beam([x,.022,z+radius],[x,top,z+radius*.87],.008,steel)
    }
  }
  for(let i=0;i<5;i++){
    const radius=.11-.017*i
    s.ring(.794+i*.032,radius,.035,ice)
    s.ring(.811+i*.032,radius+.003,.003,steel)
  }
  s.column([0,.967,0],.026,.003,.066,ivory,12)
}

function empire(s:Structure) {
  const masonry={paint:'#c9a986',windows:1}
  let base=.019
  for(const [top,width] of [[.104,.966],[.217,.835],[.273,.71],[.699,.56],[.759,.43],[.802,.32],[.839,.241]]){
    const h=top-base
    s.box([0,base+h/2,0],[width,h,width*.82],masonry)
    s.box([0,top,0],[width+.017,.006,width*.82+.017],ivory)
    for(let i=-2;i<=2;i++)for(const sign of [-1,1]){
      s.box([i*width*.213,base+h/2,sign*width*.41],[.023,h,.018],stone)
      s.box([sign*width*.5,base+h/2,i*width*.175],[.018,h,.023],stone)
    }
    base=top
  }
  s.column([0,.874,0],.087,.062,.07,gilt,12)
  s.ring(.913,.096,.015,steel)
  s.column([0,.948,0],.051,.021,.069,ivory,12)
  s.beam([0,.976,0],[0,1,0],.007,beacon)
}

function pisa(s:Structure){
  s.ring(.032,.46,.028,stone)
  s.tilt(-.066,-.082)
  s.ring(.105,.34,.14,stone)
  for(let floor=0;floor<7;floor++){
    const base=.166+.098*floor
    s.ring(base+.045,.257,.096,{paint:'#755c44',light:.055})
    s.ring(base,.353,.016,ivory)
    for(let i=0;i<18;i++){
      const a=tau*i/18
      s.beam(radial(a,.318,base),radial(a,.318,base+.088),.016,ivory)
      const [x,,z]=radial(a,.318,0)
      s.box([x,base+.085,z],[.064,.013,.047],stone,a)
    }
  }
  s.ring(.855,.354,.023,stone)
  s.ring(.909,.208,.102,dark)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    s.beam(radial(a,.224,.857),radial(a,.224,.963),.024,ivory)
  }
  s.ring(.97,.26,.023,ivory)
}

function opera(s:Structure){
  s.faceQuay()
  const glazing={paint:'#317288',light:.17}
  const tile={paint:'#fff7e1',light:.19}
  s.box([0,.06,0],[.97,.08,.865],{paint:'#b68b61'})
  s.box([0,.12,0],[.91,.055,.825],stone)
  // Shaded waterfront foyer and the shallow, broad entrance steps.
  s.box([0,.063,.434],[.69,.062,.009],glazing)
  for(let i=-8;i<=8;i++)s.box([i*.042,.062,.439],[.005,.064,.009],gilt)
  for(let i=0;i<4;i++)s.box([.455+.009*i,.081-.015*i,0],[.016,.036,.62],stone)
  for(const [x,z,length,radius,rise,sign] of [
    [-.445,-.16,.39,.19,.67,1],[-.244,-.16,.39,.19,.85,1],
    [.423,-.16,.34,.19,.53,-1],[-.418,.171,.36,.14,.53,1],
    [-.197,.171,.34,.15,.69,1],[.392,.171,.29,.146,.46,-1],
  ]){
    // Fan the ribs out from a shared springing point and close the open
    // arch at the front with a recessed blue-glass curtain wall.
    const shell=(t:number,a:number):Point=>[
      x+sign*length*t*(.60+.4*Math.cos(a)),.15+rise*Math.cos(a)*(.37*t+.63*Math.sin(t*Math.PI/2)),
      z+radius*Math.sin(a)*Math.sqrt(t),
    ]
    const points:Point[]=[],faces:number[]=[]
    const steps=12
    for(let row=0;row<=steps;row++){
      for(let col=0;col<=steps;col++){
        points.push(shell(row/steps,(col/steps-.5)*Math.PI))
        if(!row||!col)continue
        const i=row*(steps+1)+col,j=i-steps-1
        faces.push(j-1,j,i,i,i-1,j-1)
      }
    }
    if(sign<0)faces.reverse()
    s.shell(points,faces,tile)
    for(let i=0;i<=steps;i++){
      const a=(i/steps-.5)*Math.PI
      const end=shell(1,a)
      if(i<steps){
        const next=shell(1,a+Math.PI/steps)
        s.shell([[x+sign*length*.54,.15,z],end,next],sign>0?[0,1,2]:[0,2,1],glazing)
        s.beam(end,next,.006,stone)
      }
      if(i%2===0){
        for(let j=0;j<6;j++)s.beam(shell(j/6,a),shell((j+1)/6,a),.0034,stone)
        s.beam([x+sign*length*.54,.15,z],end,.003,steel)
      }
    }
  }
}

function taj(s:Structure){
  const marble={paint:'#fff5df',light:.13}
  const inset={paint:'#46747a',light:.07}
  const filigree={paint:'#cb9c65',light:.23}
  s.box([0,.048,0],[.95,.055,.95],marble)
  s.box([0,.224,0],[.62,.31,.62],stone)
  s.box([0,.392,0],[.655,.025,.655],marble)
  for(let i=0;i<4;i++){
    const a=tau*i/4
    const [x,,z]=radial(a+Math.PI/4,.566,0)
    s.column([x,.38,z],.046,.028,.61,marble,12)
    for(const y of [.25,.462,.641])s.ring(y,.049,.014,gilt,x,z)
    s.ring(.681,.03,.069,dark,x,z)
    s.ballAt([x,.723,z],.041,marble)
    s.beam([x,.731,z],[x,.81,z],.006,gilt)
    const [cx,,cz]=radial(a+Math.PI/4,.327,0)
    s.ring(.46,.068,.113,marble,cx,cz)
    s.ballAt([cx,.535,cz],.076,ivory)
    s.beam([cx,.57,cz],[cx,.66,cz],.008,gilt)
    s.box(radial(a,.317,.26),[.258,.37,.048],marble,a)
    s.box(radial(a,.345,.158),[.178,.168,.012],filigree,a)
    s.dial(radial(a,.345,.242),.089,radial(a,1,0),filigree)
    s.box(radial(a,.354,.158),[.153,.169,.012],inset,a)
    s.dial(radial(a,.354,.242),.076,radial(a,1,0),inset)
    s.box(radial(a,.364,.131),[.087,.11,.01],dark,a)
    s.dial(radial(a,.364,.184),.043,radial(a,1,0),dark)
    s.dial(radial(a,.362,.274),.021,radial(a,1,0),filigree)
    s.box(radial(a,.341,.391),[.265,.01,.021],filigree,a)
    for(const side of [-1,1]){
      const angle=a+side*.579
      for(const y of [.14,.285]){
        s.box(radial(angle,.375,y),[.061,.078,.025],inset,a)
        s.dial(radial(angle,.38,y+.037),.03,radial(a,1,0),inset)
        s.box(radial(angle,.38,y-.04),[.08,.009,.029],ivory,a)
      }
    }
  }
  s.ring(.458,.173,.154,marble)
  s.ballAt([0,.645,0],.222,marble)
  s.column([0,.828,0],.162,.032,.097,marble)
  s.ring(.889,.045,.035,gilt)
  s.beam([0,.90,0],[0,.986,0],.008,gilt)
  s.ballAt([0,.985,0],.015,gilt)
}

function giza(s:Structure){
  const sand=[{paint:'#d2a66a'},{paint:'#deb37a'},{paint:'#d2a064'},{paint:'#cd965b'}]
  s.box([0,.035,0],[.985,.034,.985],sand[0])
  for(let level=0;level<42;level++){
    const width=.945*(1-level/42)
    s.box([0,.055+(level+.5)*.0225,0],[width,.0225,width],sand[(level*7)%4])
  }
  s.column([0,.978,0],.042,0,.044,gilt,4)
}

const models:Record<Monument['id'],(structure:Structure)=>void>={
  eiffel,petronas:twins,pearl,clock:bigBen,taipei,needle,khalifa,empire,pisa,opera,taj,giza,
}

export function monumentGeometry(files:Building[]) {
  const model=new Structure()
  for(const file of files){
    model.begin(file)
    models[file.monument!.id](model)
    model.finish()
  }
  return {geometry:model.geometry(),ranges:model.ranges}
}

type Lighting={
  cityNight:{value:number}
  cityCyber:{value:number}
  selectedLot:{value:T.Vector2}
  districtBounds:{value:T.Vector4}
  districtTint:{value:number}
}

export function monumentMaterial(uniforms:Lighting) {
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.12})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    const varying=`
      varying vec2 vFinish;
      varying vec3 vLocal;
      varying float vSelected,vOutside;
      varying vec3 vNormalCity;
    `
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      ${varying}
      attribute vec2 finish;
      attribute vec4 anchor;
      uniform vec2 selectedLot;
      uniform vec4 districtBounds;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vFinish=finish;
      vLocal=vec3((position.x-anchor.x)/anchor.z,position.y/anchor.w,(position.z-anchor.y)/anchor.z);
      vSelected=1.-step(.001,distance(anchor.xy,selectedLot));
      vec2 outside=abs(anchor.xy-districtBounds.xy)-districtBounds.zw;
      vOutside=step(0.,max(outside.x,outside.y));
      vNormalCity=normal;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${varying}
      uniform float cityNight, cityCyber, districtTint;
    `).replace('#include <color_fragment>',`#include <color_fragment>
      float along=abs(vNormalCity.x)>.65?vLocal.z:vLocal.x;
      vec2 grid=vec2(along*16.,vLocal.y*49.);
      vec2 aa=max(fwidth(grid),.001);
      vec2 distanceToEdge=abs(fract(grid)-.5);
      vec2 mask=1.-smoothstep(vec2(.36,.31)-aa*.45,vec2(.36,.31)+aa*.45,distanceToEdge);
      float facade=(1.-abs(vNormalCity.y))*vFinish.y;
      float detail=1.-smoothstep(.48,1.15,max(aa.x,aa.y));
      float pane=mask.x*mask.y*facade*detail;
      float level=smoothstep(.05,.94,vLocal.y);
      vec3 glass=mix(vec3(.013,.066,.082),vec3(.33,.55,.68),level);
      diffuseColor.rgb=mix(diffuseColor.rgb,glass,pane*.74);
      diffuseColor.rgb*=mix(.61,1.,smoothstep(.0,.10,vLocal.y));
      float foundation=1.-smoothstep(.016,.04,vLocal.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.71,.55),vSelected*foundation*.64);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float suite=fract(sin(dot(floor(grid),vec2(29.17,73.41)))*1432.19);
      vec3 lamp=mix(vec3(1.,.50,.166),vec3(.21,.78,1.),cityCyber);
      float energy=mix(.66,1.20,suite)*pane+(.19*(1.-detail)*facade);
      vec3 illuminated=mix(lamp,normalize(vColor.rgb+vec3(.001)),.29);
      totalEmissiveRadiance+=illuminated*cityNight*(energy+vFinish.x);
      totalEmissiveRadiance+=vColor.rgb*(.024+.105*level+.065*cityNight);
      totalEmissiveRadiance+=vec3(.078,.33,.204)*vSelected*foundation;
    `).replace('#include <opaque_fragment>',`
      float gray=dot(outgoingLight,vec3(.2126,.7152,.0722));
      outgoingLight=mix(outgoingLight,vec3(gray)*vec3(.61,.69,.74),vOutside*districtTint*.78);
      #include <opaque_fragment>
    `)
  }
  return material
}
