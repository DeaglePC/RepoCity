// Both sides of the waterline use the same angular landscape. It stays continuous
// when the camera pans or crosses the horizon, including in the reflection pass.
export const horizon = `
// Shared by the sky and the water so the broken highlights stay beneath
// the sun when the viewer turns away from the harbor.
const vec2 sunrise=vec2(-.447214,-.894427);
float ridgeSample(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+31.32);
  return fract((q.x+q.y)*q.z);
}
float hill(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(ridgeSample(i),ridgeSample(i+vec2(1,0)),f.x),
             mix(ridgeSample(i+vec2(0,1)),ridgeSample(i+1.),f.x),f.y);
}
float ridge(vec2 p) {
  return .56*hill(p)+.24*hill(p*2.7+.72)+.13*hill(p*5.8)+.05*hill(p*14.7)+.02*hill(p*42.);
}
vec3 horizonLight(vec3 ray,vec3 haze,vec3 zenith,float night,float winter,float span,float time){
  vec2 compass=ray.xz/max(.0001,length(ray.xz));
  float edge=clamp(abs(cameraPosition.y)/span*.28,.012,.138);
  float elevation=ray.y+edge;
  float day=1.-night;
  float bearing=length(compass-sunrise);
  float west=exp(-bearing*bearing*3.4);
  float nearSun=length(ray-vec3(sunrise.x,.020,sunrise.y));
  vec3 sunGlow=vec3(1.,.535,.21);
  vec3 color=mix(haze,zenith,smoothstep(-.04,.14,ray.y));
  if(day>.01){
    vec3 zenithBlue=mix(vec3(.075,.231,.369),zenith,.12);
    vec3 pale=mix(vec3(.5,.66,.84),vec3(1.31,.67,.29),west);
    vec3 sky=mix(pale,zenithBlue,smoothstep(-.032,.097,ray.y));
    vec2 cloudUV=ray.xz*vec2(5.,5.2)+vec2(ray.y*4.+time*.003,ray.y*17.);
    float mist=smoothstep(.44,.79,ridge(cloudUV));
    float cirrus=smoothstep(.49,.76,ridge(cloudUV*vec2(2.,6.)+time*.005));
    vec3 warmCloud=mix(vec3(.9,.96,1.),vec3(1.27,.85,.61),west);
    float cloudCover=(.47*mist+.18*cirrus)*(1.-.86*smoothstep(.08,.42,ray.y));
    sky=mix(sky,warmCloud,cloudCover);
    sky+=sunGlow*(1.17*exp(-nearSun*8.5)+1.8*exp(-nearSun*29.));
    float disc=1.-smoothstep(.0138,.0156,nearSun);
    sky+=vec3(8.,6.6,3.7)*disc;
    color=mix(color,sky,day);
  }
  if(elevation<.16){
    vec2 p=compass*4.3+cameraPosition.xz/span*.056;
    float ridge1=.023+ridge(p+21.)*.086;
    float ridge2=.008+ridge(p*1.58+1.2)*.077;
    float ridge3=pow(ridge(p*2.03+17.),1.43)*.073;
    float far=smoothstep(ridge1-.003,ridge1+.003,elevation);
    float middle=smoothstep(ridge2-.002,ridge2+.002,elevation);
    float near=smoothstep(ridge3-.0018,ridge3+.0018,elevation);
    vec3 high=mix(vec3(.20,.34,.51),vec3(.011,.036,.072),night);
    vec3 low=mix(vec3(.07,.19,.245),vec3(.004,.014,.034),night);
    high+=day*vec3(.54,.18,.065)*west;
    low+=day*vec3(.19,.058,.03)*west;
    high+=vec3(.065,.105,.14)*winter*smoothstep(.061,.088,elevation);
    color=mix(mix(high,haze,.22),color,far);
    color=mix(mix(high,low,.59),color,middle);
    color=mix(low,color,near);
    vec3 bank=mix(haze,mix(vec3(.39,.63,.74),vec3(1.21,.67,.37),west),day);
    color=mix(bank,color,smoothstep(-.022,.05,elevation)*.87+.13);
  }
  float scattered=.35*exp(-nearSun*10.)+.12*west;
  color+=day*sunGlow*scattered*(1.-smoothstep(.095,.23,elevation));
  return color;
}
`
