import * as T from 'three'
import type { Building } from './layout'

// Each floor plate ends at a normalized elevation. Its own UVs keep the last
// row of windows clear of the next terrace, even for unusually narrow lots.
const STONE=0, PAINT=1, GLASS=2, CORNICE=3, PLANT=4, SPIRE=5, MIXED=6
type Level=[width:number,depth:number,top:number,finish:number,offset?:number,bevel?:number]
const profiles:Record<string,Level[]>={
  block:[
    [1,1,.11,STONE],[.89,.85,.80,PAINT],[.93,.89,.854,CORNICE],
    [.73,.62,.935,PAINT,-.05],[.34,.38,1,PLANT,-.15],
  ],
  terrace:[
    [1,1,.085,STONE],[.91,.88,.45,PAINT],[.95,.92,.472,CORNICE],
    [.74,.74,.74,PAINT,-.07],[.78,.78,.76,CORNICE,-.07],
    [.52,.58,.944,PAINT,-.16],[.31,.28,1,PLANT,-.215],
  ],
  tower:[
    [1,1,.06,STONE],[.91,.90,.225,PAINT],[.94,.93,.237,CORNICE],
    [.78,.77,.799,MIXED,.02,.082],[.817,.806,.816,CORNICE,.02,.085],
    [.61,.63,.927,GLASS,0,.075],[.38,.42,1,PLANT,0,.047],
  ],
  landmark:[
    [1,1,.080,STONE],[.89,.88,.253,PAINT],[.93,.92,.27,CORNICE],
    [.78,.78,.73,PAINT,0,.10],[.61,.63,.859,GLASS,0,.09],
    [.48,.46,.934,PAINT,0,.072],[.33,.32,1,PLANT,0,.049],[.047,.047,1.16,SPIRE],
  ],
}

export const profileNames=Object.keys(profiles)

export function profileFor(b:Building) {
  if(b.landmark)return 'landmark'
  const aspect=b.h/Math.sqrt(b.w*b.d)
  if(aspect<1.52)return 'block'
  if(aspect<3.32)return 'terrace'
  return 'tower'
}

export function buildingGeometry(profile:string) {
  const positions:number[]=[],uvs:number[]=[],panels:number[]=[],indices:number[]=[]
  let bottom=0
  for(const [width,depth,top,finish,offset=0,bevel=0] of profiles[profile]){
    const x=width/2,z=depth/2,c=bevel
    const outline=c
      ? [[c-x,-z],[x-c,-z],[x,c-z],[x,z-c],[x-c,z],[c-x,z],[-x,z-c],[-x,c-z]]
      : [[-x,-z],[x,-z],[x,z],[-x,z]]
    const n=outline.length
    for(let j=0;j<n;j++){
      const [ax,az]=outline[j], [bx,bz]=outline[(j+1)%n]
      const start=positions.length/3
      positions.push(ax+offset,bottom,az, ax+offset,top,az, bx+offset,top,bz, bx+offset,bottom,bz)
      uvs.push(0,0, 0,1, 1,1, 1,0)
      const dx=Math.abs(bx-ax),dz=Math.abs(bz-az)
      for(let i=0;i<4;i++)panels.push(dx,dz,top-bottom,finish)
      indices.push(start,start+1,start+2,start,start+2,start+3)
    }
    for(const y of [top,bottom]){
      const start=positions.length/3
      for(const [px,pz] of outline){
        positions.push(px+offset,y,pz)
        uvs.push(.5+px/width,.5+pz/depth)
        panels.push(width,depth,top-bottom,finish)
      }
      for(let i=1;i<n-1;i++){
        if(y===top)indices.push(start,start+i+1,start+i)
        else indices.push(start,start+i,start+i+1)
      }
    }
    bottom=top
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geometry.setAttribute('panel',new T.Float32BufferAttribute(panels,4))
  geometry.computeVertexNormals()
  return geometry
}

type Uniforms={
  cityBase:{value:T.Color}
  cityNight:{value:number}
  cityCyber:{value:number}
  selectedLot:{value:T.Vector2}
  districtBounds:{value:T.Vector4}
  districtTint:{value:number}
}

export function facadeMaterial(uniforms:Uniforms) {
  const material=new T.MeshStandardMaterial({color:'white',roughness:.68})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    const fields=`
      varying vec4 vLot;
      varying vec3 vAccent;
      varying vec2 vUV;
      varying vec2 vGrid;
      varying vec3 vFace;
      varying float vHeight;
      varying float vFinish;
      varying float vSelected;
      varying float vOutside;
    `
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      ${fields}
      attribute vec4 lot;
      attribute vec3 accent;
      attribute vec4 panel;
      uniform vec2 selectedLot;
      uniform vec4 districtBounds;
    `).replace('#include <begin_vertex>',`#include <begin_vertex>
      vLot=lot;
      vAccent=accent;
      vUV=uv;
      vHeight=position.y*lot.y;
      vFace=normalize(mat3(instanceMatrix)*normal);
      // Opaque and glazed towers share their structural mesh and shadow pass.
      vFinish=panel.w>5.5?(lot.w>.445?1.:2.):panel.w;
      float span=length(panel.xy*lot.xz);
      float floors=panel.z*lot.y*(.68+.49*exp(-lot.y*.082));
      vGrid=uv*max(vec2(1.),floor(vec2(span*1.42,floors)+.47));
      vec2 center=instanceMatrix[3].xz;
      vSelected=1.-step(.001,distance(center,selectedLot));
      vec2 beyond=abs(center-districtBounds.xy)-districtBounds.zw;
      vOutside=step(0.,max(beyond.x,beyond.y));
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${fields}
      uniform vec3 cityBase;
      uniform float cityNight,cityCyber,districtTint;
      float windowHash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+31.32);
        return fract((q.x+q.y)*q.z);
      }
    `).replace('#include <color_fragment>',`#include <color_fragment>
      float roof=max(0.,vFace.y);
      float vertical=1.-abs(vFace.y);
      float glass=1.-step(.25,abs(vFinish-2.));
      float stone=1.-step(.25,vFinish);
      float trim=1.-step(.25,abs(vFinish-3.));
      float core=1.-step(.25,abs(vFinish-4.));
      float spire=step(4.5,vFinish);
      float facade=vertical*step(.5,vFinish)*(1.-step(2.5,vFinish));
      float stripe=step(.50,vLot.w);
      vec2 aa=max(fwidth(vGrid),vec2(.001));
      float detail=1.-smoothstep(.36,1.06,max(aa.x,aa.y));
      vec2 cell=fract(vGrid);
      vec2 dist=abs(cell-vec2(.5,.50));
      vec2 extent=mix(vec2(.275+.055*stripe,.312),vec2(.445,.398),glass);
      vec2 windows=1.-smoothstep(extent-aa*.52,extent+aa*.52,dist);
      float panes=windows.x*windows.y*facade*detail;
      float sill=(1.-smoothstep(.025,.068+aa.y,abs(cell.y-.115)))*facade*detail;
      float frame=(1.-smoothstep(.022,.081+aa.x,min(cell.x,1.-cell.x)))*facade*detail;
      float rim=max(abs(vUV.x-.5),abs(vUV.y-.5));
      float cornice=smoothstep(.448,.486,rim)*roof;
      float lip=1.-smoothstep(.028,.077,min(vUV.y,1.-vUV.y));
      vec3 painted=vAccent*mix(vec3(1.),vec3(.88,.93,1.08),abs(vFace.x));
      vec3 wall=mix(cityBase,painted,.94-.09*cityNight);
      wall=mix(wall,cityBase,trim*.88+stone*.87+spire*.84);
      wall=mix(wall,cityBase*(.61+.17*vUV.y),core*.56);
      wall=mix(wall,cityBase,clamp(cornice*.76+lip*facade*.22+sill*.21+frame*(glass*.28+.09),0.,.90));
      float groundShade=mix(.46,1.,smoothstep(-.05,2.7,vHeight));
      wall*=groundShade*mix(.87,1.,smoothstep(0.,.17,vUV.y));
      wall=mix(wall,vec3(.098,.74,.53),vSelected*.54);
      float level=clamp(vHeight/max(.1,vLot.y),0.,1.);
      float tint=windowHash(floor(vGrid)+vLot.xz*3.72);
      vec3 coolGlass=mix(vec3(.012,.039,.067),vec3(.28,.45,.58),smoothstep(.05,.96,level));
      coolGlass*=.88+.24*tint;
      vec3 recess=mix(painted*.25,coolGlass,.42+.27*glass);
      recess*=1.-cityNight*.77;
      diffuseColor.rgb=mix(wall,recess,panes*(.72+.23*glass));
      float reflected=panes*glass*(.12+.20*vUV.y);
      float shadowEdge=(1.-smoothstep(.06,.22+aa.y,cell.y))*facade*detail;
      diffuseColor.rgb*=1.-shadowEdge*.12;
      float portal=stone*vertical*smoothstep(.10,.14,cell.x)*(1.-smoothstep(.85,.90,cell.x))*
        smoothstep(.06,.10,vUV.y)*(1.-smoothstep(.72,.77,vUV.y))*detail;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.087,.106),portal*.78);
      float louvres=core*vertical*(.5+.5*cos(vUV.y*26.))*detail;
      diffuseColor.rgb*=1.-louvres*.22;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.24,panes);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 group=floor(vGrid/vec2(3.,3.));
      float suite=windowHash(group+vLot.xz*7.7);
      float lit=smoothstep(.29,.81,suite*.57+windowHash(floor(vGrid)+vLot.xz*5.13)*.36+.12*vLot.w);
      vec3 paintGlow=normalize(vAccent+vec3(.035))*vec3(.49,.57,.63);
      vec3 glow=mix(vec3(1.,.50,.19),mix(vec3(.15,.60,1.),vec3(.44,.42,1.),suite*.67),cityCyber);
      glow=mix(glow,paintGlow,.16+cityCyber*.19);
      float integrated=(1.-detail)*facade*mix(.068,.17,vLot.w);
      float linearLight=trim*vertical*.13+spire*step(.87,vUV.y)*.95+portal*.18;
      float band=sill*(.11+.074*glass)*cityCyber;
      totalEmissiveRadiance+=glow*(panes*mix(.84,.64,cityCyber)*lit+integrated+band+linearLight)*cityNight;
      totalEmissiveRadiance+=wall*(.027+(1.-cityNight)*.057*smoothstep(.3,8.,vHeight)+cityNight*.068);
      totalEmissiveRadiance+=vec3(.065,.49,.30)*vSelected*(.19+roof*.25);
      totalEmissiveRadiance+=vec3(.18,.26,.29)*reflected*(1.-cityNight);
      vec3 viewDir=normalize(vViewPosition);
      float rimLight=pow(1.-clamp(dot(viewDir,normal),0.,1.),2.);
      float copper=clamp(-vFace.x*.79+vFace.z*.37,0.,1.);
      float dusk=smoothstep(.36,.98,level);
      vec3 gilded=vec3(1.,.49,.19)*(.34*rimLight+.54*copper);
      float sparkle=smoothstep(.48,.98,tint)*detail;
      totalEmissiveRadiance+=gilded*dusk*(.077+panes*(.38+.77*sparkle)+trim*.21)*(1.-cityNight);
      totalEmissiveRadiance+=vec3(.009,.021,.029)*(.32+.68*level)*vertical*(1.-cityNight);
      totalEmissiveRadiance+=painted*(.066+.16*level)*vertical*(1.-cityNight);
    `).replace('#include <opaque_fragment>',`
      float gray=dot(outgoingLight,vec3(.2126,.7152,.0722));
      outgoingLight=mix(outgoingLight,vec3(gray)*vec3(.61,.69,.74),districtTint*vOutside*.78);
      #include <opaque_fragment>
    `)
  }
  return material
}
