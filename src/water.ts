import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Rect } from './layout'
import { ferryCount } from './ferries'
import { horizon } from './horizon'

const RESOLUTION=320
const DOMAIN=1.34

export function shoreDistances(islands:Rect[],side:number) {
  const size=RESOLUTION
  const cells=new Float32Array(size*size).fill(size)
  const grid=(world:number)=>Math.max(0,Math.min(size,Math.round((world/(side*DOMAIN)+.5)*size)))
  for(const {x,z,w,d} of islands){
    const left=grid(x),right=grid(x+w)
    for(let row=grid(z);row<grid(z+d);row++)cells.fill(0,row*size+left,row*size+right)
  }
  // A two-direction distance transform keeps the coast field independent of view and animation.
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const i=z*size+x
    if(x)cells[i]=Math.min(cells[i],cells[i-1]+1)
    if(z){
      cells[i]=Math.min(cells[i],cells[i-size]+1)
      if(x)cells[i]=Math.min(cells[i],cells[i-size-1]+Math.SQRT2)
      if(x+1<size)cells[i]=Math.min(cells[i],cells[i-size+1]+Math.SQRT2)
    }
  }
  for(let z=size-1;z>=0;z--)for(let x=size-1;x>=0;x--){
    const i=z*size+x
    if(x+1<size)cells[i]=Math.min(cells[i],cells[i+1]+1)
    if(z+1<size){
      cells[i]=Math.min(cells[i],cells[i+size]+1)
      if(x)cells[i]=Math.min(cells[i],cells[i+size-1]+Math.SQRT2)
      if(x+1<size)cells[i]=Math.min(cells[i],cells[i+size+1]+Math.SQRT2)
    }
  }
  const packed=new Uint8Array(cells.length)
  for(let i=0;i<cells.length;i++)packed[i]=Math.min(255,Math.round(cells[i]*DOMAIN/size/.20*255))
  const texture=new T.DataTexture(packed,size,size,T.RedFormat)
  texture.minFilter=T.LinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

type WaterUniforms = {
  tint:{value:T.Color}, low:{value:T.Color}, top:{value:T.Color}, time:{value:number},
  night:{value:number}, cyber:{value:number}, span:{value:number},
  viewScale:{value:number}, shore:{value:T.DataTexture}
  wakes:{value:T.Vector4[]}
}

export function createHarbor(uniforms:WaterUniforms) {
  const reflector=new Reflector(new T.PlaneGeometry(6100,6100),{
    textureWidth:1152,textureHeight:648,multisample:2,clipBias:.001,
    shader:{
      name:'Harbor',
      uniforms:{color:{value:new T.Color()},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()},...uniforms},
      vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 reflected; varying vec3 world;
        void main(){
          vec4 p=vec4(position,1.);
          world=(modelMatrix*p).xyz;
          reflected=textureMatrix*p;
          gl_Position=projectionMatrix*modelViewMatrix*p;
        }
      `,
      fragmentShader:`
        uniform sampler2D tDiffuse,shore;
        uniform vec3 tint,low,top;
        uniform vec4 wakes[${ferryCount}];
        uniform float time,night,cyber,span,viewScale;
        varying vec4 reflected; varying vec3 world;
        ${horizon}
        float hash(vec2 p){
          vec3 q=fract(vec3(p.xyx)*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        vec2 cornerSlope(vec2 tile,vec2 p){
          float h=hash(tile)*4.;
          vec2 g=normalize(abs(mod(h+vec2(0.,3.),4.)-2.)-1.);
          float w=max(.5-dot(p,p),0.);
          return w*w*w*(w*g-8.*p*dot(g,p));
        }
        // The derivative of a triangular gradient field is continuous across
        // cell borders. Even grazing highlights have no rectangular grid.
        vec2 slope(vec2 p){
          const float skew=.3660254038,unskew=.2113248654;
          vec2 cell=floor(p+(p.x+p.y)*skew);
          vec2 a=p-cell+(cell.x+cell.y)*unskew;
          vec2 stepTo=a.x>a.y?vec2(1.,0.):vec2(0.,1.);
          vec2 b=a-stepTo+unskew;
          vec2 c=a-1.+2.*unskew;
          return 13.5*(cornerSlope(cell,a)+cornerSlope(cell+stepTo,b)+cornerSlope(cell+1.,c));
        }
        vec2 flow(vec2 p,float frequency,mat2 axis,vec2 motion){
          float footprint=max(length(dFdx(p)),length(dFdy(p)))*frequency;
          float fade=1.-smoothstep(.35,.95,footprint);
          return transpose(axis)*slope(axis*p*frequency+time*motion)*fade;
        }
        void main(){
          vec2 p=world.xz;
          vec3 ray=cameraPosition-world;
          float distanceToEye=length(ray);
          vec3 eye=ray/distanceToEye;
          float coast=texture2D(shore,p/(span*1.34)+.5).r*span*.20;
          float shelter=exp(-coast*.19);
          mat2 a=mat2(.82,.57,-.57,.82),b=mat2(.60,-.80,.80,.60);
          vec2 swells=flow(p,.111,a,vec2(-.051,.066));
          vec2 chop=flow(p,.48,b,vec2(.17,.086));
          vec2 ripples=flow(p,1.22,a,vec2(.31,-.21));
          vec2 surface=(swells*.076+chop*.148+ripples*.084)*mix(1.,.59,shelter);
          vec3 normal=normalize(vec3(-surface.x*.59,1.,-surface.y*.59));
          float fresnel=.028+.972*pow(1.-clamp(dot(eye,normal),0.,1.),4.3);
          float graze=pow(1.-clamp(eye.y,0.,1.),2.);
          vec3 screenSlope=mat3(viewMatrix)*vec3(surface.x,0.,surface.y);
          float scatter=mix(1.,2.38,1.-shelter);
          vec2 drift=vec2(screenSlope.x,screenSlope.y+surface.y*.38)*(.009+.023*graze)*scatter;
          vec2 uv=reflected.xy/reflected.w+drift;
          vec2 spread=vec2(.0012,.00075)*scatter;
          spread*=.76+length(chop)*.44;
          vec3 reflectedColor=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb*.42;
          reflectedColor+=texture2D(tDiffuse,clamp(uv+spread*vec2(.92,.72),0.,1.)).rgb*.17;
          reflectedColor+=texture2D(tDiffuse,clamp(uv+spread*vec2(-.92,-.72),0.,1.)).rgb*.17;
          reflectedColor+=texture2D(tDiffuse,clamp(uv+spread*vec2(.18,-1.4),0.,1.)).rgb*.12;
          reflectedColor+=texture2D(tDiffuse,clamp(uv+spread*vec2(-.18,1.4),0.,1.)).rgb*.12;
          vec3 reflectance=mix(vec3(.48,.82,.89),vec3(.72,.87,1.),night);
          vec3 deep=tint*(.82+.20*swells.x+.10*chop.y);
          vec3 shallow=mix(vec3(.021,.278,.249),vec3(.017,.088,.099),night);
          shallow=mix(shallow,vec3(.037,.046,.118),cyber*.74);
          vec3 body=mix(deep,shallow,shelter*.63);
          float contact=exp(-coast*2.45);
          vec3 harbor=mix(body,reflectedColor*reflectance,clamp(fresnel*.74+mix(.15,.22,shelter)+night*.055,0.,.85));
          harbor*=1.-.36*contact;
          float foam=0.;
          for(int i=0;i<${ferryCount};i++){
            vec2 pos=p-wakes[i].xy;
            vec2 direction=wakes[i].zw;
            float trail=-dot(pos,direction);
            if(trail<-.42||trail>2.68)continue;
            float breadth=abs(dot(pos,vec2(-direction.y,direction.x)));
            float age=(trail+.42)/3.10;
            float ripple=breadth+surface.x*.16;
            float crest=1.-smoothstep(.007,.046+age*.056,abs(ripple-.066-age*.56));
            float wash=(1.-smoothstep(.09,.20+age*.20,ripple))*smoothstep(.20,.39,trail);
            foam+=mix(crest,.59*crest+.66*wash,1.-age)*smoothstep(0.,.17,age)*(1.-smoothstep(.22,.99,age));
          }
          vec3 froth=mix(vec3(.86,.98,.95),vec3(.12,.31,.41),night);
          harbor=mix(harbor,froth,clamp(foam*(.71+chop.y*.44),0.,.85));
          vec2 towardSun=-eye.xz/max(.0001,length(eye.xz));
          float delta=length(towardSun-sunrise);
          vec3 reflectedSky=reflect(-eye,normal);
          float reflectedSun=length(reflectedSky-vec3(sunrise.x,.020,sunrise.y));
          float shimmer=exp(-reflectedSun*26.)*.92;
          float specular=dot(surface,sunrise)+.040*swells.x;
          float glitter=smoothstep(.055,.16,specular)*exp(-delta*delta*134.);
          float path=exp(-delta*delta*39.)*exp(-eye.y*2.5);
          vec3 sparkle=vec3(1.,.62,.26)*(shimmer+1.05*glitter+.35*path);
          harbor+=sparkle*(1.-night)*(1.-.8*shelter)*(1.-smoothstep(.35,.81,eye.y));
          float distanceFog=smoothstep(span*1.64,span*3.64,distanceToEye/viewScale);
          float coastline=clamp(abs(cameraPosition.y)/span*.28,.012,.138);
          float horizonFog=1.-smoothstep(coastline,coastline+.039,eye.y);
          vec3 haze=low;
          if(horizonFog>.001)haze=horizonLight(-eye,low,top,night,night-cyber,span,time);
          else haze=mix(haze,mix(vec3(.39,.63,.74),vec3(1.21,.67,.37),exp(-delta*delta*3.4)),1.-night);
          gl_FragColor=vec4(mix(harbor,haze,max(distanceFog,horizonFog)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    },
  })
  reflector.rotation.x=-Math.PI/2
  reflector.position.y=-.48
  Object.assign((reflector.material as T.ShaderMaterial).uniforms,uniforms)
  return reflector
}
