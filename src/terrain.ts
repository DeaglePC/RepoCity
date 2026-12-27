import * as T from 'three'
import { createNoise2D } from 'simplex-noise'
import { fileSignature } from './architecture'

export type Region={path:string;name:string;count:number;size:number;folder:boolean}

const grid=320
const extent=15
const stride=grid+1
const {clamp}=T.MathUtils
const smoothstep=(low:number,high:number,value:number)=>T.MathUtils.smoothstep(value,low,high)

function randomFor(seed:string) {
  let state=Math.floor(fileSignature(seed)*4294967296)
  return ()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
}

function watersheds(items:Region[],random:()=>number) {
  const peakCount=Math.max(1,...items.map(item=>item.count))
  const peakSize=Math.max(1,...items.map(item=>item.size))
  const sites:{x:number,z:number,strength:number}[]=[]
  // Favor two separate watersheds for the largest ranges. Subsequent sites use
  // best-candidate sampling so even small files retain a navigable patch of land.
  for(const item of items){
    const strength=item.folder
      ? Math.log1p(item.count)/Math.log1p(peakCount)
      : Math.log1p(item.size)/Math.log1p(peakSize)*(peakCount>1?.21:.89)
    let best=-1,x=0,z=0
    for(let test=0;test<96;test++){
      const theta=random()*Math.PI*2
      const radius=Math.sqrt(random())*(sites.length<2?.53:.725)
      const px=Math.cos(theta)*radius,pz=Math.sin(theta)*radius
      const river=Math.abs(px-channel(pz))
      if(river<.115)continue
      let distance=1
      for(const site of sites){
        const separation=(site.x-px)**2+(site.z-pz)**2
        distance=Math.min(distance,separation/(.76+site.strength*.42))
      }
      if(!sites.length)distance=1-(px+.31)**2-(pz+.22)**2
      if(sites.length===1)distance=1-(px-.33)**2-(pz+.14)**2
      if(distance>best){best=distance;x=px;z=pz}
    }
    sites.push({x,z,strength})
  }
  return sites
}

function channel(z:number) {
  return Math.sin(z*6.3+.32)*.083+Math.sin(z*15.1-.7)*.023+z*.12
}

function landform(items:Region[],seed:string) {
  const random=randomFor(seed)
  const noise=createNoise2D(random)
  const sites=watersheds(items,random)
  const summits=sites.map(()=>new T.Vector3(0,-Infinity,0))
  const geometry=new T.PlaneGeometry(extent*2,extent*2,grid,grid).rotateX(-Math.PI/2)
  const vertices=geometry.attributes.position
  const zone=new Float32Array(vertices.count)
  const depth=new Uint8Array(vertices.count)
  const colors=new Float32Array(vertices.count*3)
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i)/12.65,z=vertices.getZ(i)/10.7
    const broad=noise(1.7*x,1.7*z)
    const erosion=noise(x*5+2,z*5-3)
    const grain=noise(x*21,z*21)
    const u=x+.074*noise(x*2.8-8,z*2.8)+erosion*.022
    const v=z+.078*noise(x*2.7+7,z*2.7)+grain*.006
    const coastline=1-Math.hypot(x,z)+broad*.123+erosion*.072+grain*.024
    const channelDistance=Math.abs(x-channel(z)+.014*noise(11*x,11*z))
    const bank=channelDistance-.022-.066*smoothstep(-.2,.87,z)
    const shore=Math.min(coastline,bank*1.7)
    let nearest=Infinity,region=0,relief=0
    for(let index=0;index<sites.length;index++){
      const site=sites[index]
      const dx=u-site.x,dz=v-site.z
      const distance=(dx*dx+dz*dz)/(1+site.strength*.70)
      if(distance<nearest){nearest=distance;region=index}
      const along=dx*.82+dz*.57,across=-dx*.57+dz*.82
      const range=(along*along+across*across*2.4)/(.034+site.strength*.22)
      relief=Math.max(relief,site.strength**1.28*Math.max(0,1-Math.sqrt(range))**1.16)
    }
    zone[i]=region
    let alpine=0,amplitude=.56,frequency=2.6
    for(let octave=0;octave<6;octave++){
      const crease=1-Math.abs(noise(u*frequency+8,v*frequency))
      alpine+=crease*crease*amplitude
      frequency*=2.08
      amplitude*=.51
    }
    const meadow=.25+.18*broad+.16*erosion+.064*grain+.62*alpine
    const ridge=(2.16+alpine*4.68)*relief
    const y=shore>0
      ? .035+smoothstep(0,.132,shore)*(meadow+ridge)+Math.min(shore,.14)*1.18
      : Math.max(-2,shore*5-.026)
    vertices.setY(i,y)
    depth[i]=Math.round(clamp(.09-y*.82,0,1)*255)
  }
  const field=vertices.array.slice()
  for(let i=0;i<vertices.count;i++){
    const region=zone[i]
    const y=field[i*3+1]
    if(y<.04)continue
    const edge=i<stride||i>=vertices.count-stride||i%stride===0||i%stride===grid
    const average=edge?y:(field[(i-stride)*3+1]+field[(i+stride)*3+1]+field[i*3-2]+field[i*3+4])*.25
    const elevation=T.MathUtils.lerp(y,average,.55*smoothstep(.13,.65,y))
    vertices.setY(i,elevation)
    if(elevation>summits[region].y)summits[region].set(vertices.getX(i),elevation,vertices.getZ(i))
  }
  geometry.computeVertexNormals()
  const surface=geometry.getAttribute('normal')
  const beaches=new T.Color('#e1cf9a'),meadow=new T.Color('#88a35f'),pine=new T.Color('#1f563d')
  const shale=new T.Color('#716f69'),snow=new T.Color('#f0f9ff'),lichen=new T.Color('#acac74')
  const tint=new T.Color()
  const forest:{x:number;y:number;z:number;size:number;shade:number}[]=[]
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
    const incline=1-surface.getY(i)
    const grove=noise(x*.46,z*.46)*.46+noise(x*1.7,z*1.7)*.16
    const grit=noise(x*5.55,z*5.55)
    const snowLine=y-grit*.24-incline*1.67+grove*.43
    tint.copy(meadow).lerp(pine,smoothstep(-.38,.43,grove))
    tint.lerp(lichen,smoothstep(1.2,2.38,y)*.71)
    tint.lerp(shale,smoothstep(.19,.61,incline+.15*y+grit*.13))
    tint.lerp(snow,smoothstep(2.08,2.88,snowLine))
    tint.lerp(beaches,1-smoothstep(.09,.30,y+grove*.043))
    const occlusion=Math.max(0,y-vertices.getY(Math.max(0,i-1)))
    tint.multiplyScalar((.88+grit*.11+random()*.09)*(1-.24*smoothstep(.035,.45,occlusion)))
    tint.toArray(colors,i*3)
    if(y>.27&&y<1.69&&incline<.24&&grove>-.07&&random()<.46+grove*.58){
      forest.push({x,y,z,size:.11+random()*.26,shade:random()})
    }
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  geometry.setAttribute('region',new T.BufferAttribute(zone,1))
  const texture=new T.DataTexture(depth,stride,stride,T.RedFormat)
  texture.minFilter=T.LinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  const selection={value:-1}
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  material.onBeforeCompile=shader=>{
    shader.uniforms.activeRegion=selection
    shader.vertexShader='attribute float region;uniform float activeRegion;varying float vActive; varying vec3 vTerrain;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vActive=1.-step(.1,abs(region-activeRegion));
        vTerrain=position;`)
    shader.fragmentShader='varying float vActive; varying vec3 vTerrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 grain=fract(vTerrain*vec3(23.5,65.,35.4));
      grain+=dot(grain,grain.yzx+33.31);
      float speckle=fract((grain.x+grain.y)*grain.z);
      diffuseColor.rgb*=mix(.90,1.09,speckle);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.51,.09),vActive*.52);`)
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=true
  mesh.receiveShadow=true
  const findRegion=(point:T.Vector3)=>{
    const col=Math.round((.5+point.x/(2*extent))*grid)
    const row=Math.round((.5+point.z/(2*extent))*grid)
    return point.y>0?zone[row*stride+col]:-1
  }
  return {mesh,forest,texture,summits,findRegion,selection}
}

function estuary(depth:T.Texture) {
  const water=new T.ShaderMaterial({
    uniforms:{depth:{value:depth},time:{value:0}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D depth;
      uniform float time;
      varying vec3 world;
      float noise(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+31.32);
        return fract((q.x+q.y)*q.z);
      }
      float ripple(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(noise(i),noise(i+vec2(1,0)),f.x),
                   mix(noise(i+vec2(0,1)),noise(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        float coast=texture2D(depth,p/${(extent*2).toFixed(1)}+.5).r;
        float current=ripple(p*vec2(2.2,6.8)+time*vec2(-.28,.42));
        float glints=ripple(p*vec2(7.3,17.3)+time*vec2(.72,.56));
        float bed=.71*coast+.22*ripple(p*.75)+.07*current;
        vec3 color=mix(vec3(.064,.50,.41),vec3(.014,.137,.175),smoothstep(.08,1.,bed));
        color+=vec3(.65,.85,.77)*(1.-smoothstep(.06,.161,coast))*(.39+.45*current);
        color*=.87+.19*current+.12*glints;
        color+=smoothstep(.78,.97,glints*.62+current*.38)*vec3(.078,.14,.135);
        float fog=smoothstep(28.,84.,length(world-cameraPosition));
        gl_FragColor=vec4(mix(color,vec3(.62,.78,.81),fog*.88),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return new T.Mesh(new T.PlaneGeometry(320,320).rotateX(-Math.PI/2),water)
}

export function createTerrain(items:Region[],seed:string) {
  const field=landform(items,seed)
  const bay=estuary(field.texture)
  const shape=new T.ConeGeometry(.265,1,6)
  const material=new T.MeshStandardMaterial({roughness:1,flatShading:true})
  const forest=new T.InstancedMesh(shape,material,field.forest.length)
  const tree=new T.Object3D(),shade=new T.Color(),spruce=new T.Color('#124636'),fir=new T.Color('#689146')
  field.forest.forEach(({x,y,z,size,shade:value},i)=>{
    tree.position.set(x,y+size*.35,z)
    tree.scale.setScalar(size)
    tree.rotation.y=value*6.28
    tree.updateMatrix()
    forest.setMatrixAt(i,tree.matrix)
    forest.setColorAt(i,shade.copy(spruce).lerp(fir,value*.71))
  })
  forest.castShadow=true
  forest.receiveShadow=true
  return {
    land:field.mesh,water:bay,forest,depth:field.texture,summits:field.summits,
    at:field.findRegion,selection:field.selection,
  }
}
