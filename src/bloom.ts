import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export class CanalBloom {
  private target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:2,
  })
  private scale=new T.Vector2()
  private uniforms={
    source:{value:this.target.texture},
    depthMap:{value:this.target.depthTexture},
    pixel:{value:new T.Vector2()},
    lens:{value:new T.Vector4()},
    night:{value:0},
    cyber:{value:0},
  }
  private screen=new FullScreenQuad(new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:this.uniforms,
    vertexShader:`varying vec2 uvScreen;
      void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 uvScreen;
      uniform sampler2D source,depthMap;
      uniform vec2 pixel;
      uniform vec4 lens;
      uniform float night,cyber;
      void main(){
        vec3 direct=texture2D(source,uvScreen).rgb;
        float depth=texture2D(depthMap,uvScreen).r;
        float z=lens.x*lens.y/(lens.y-depth*(lens.y-lens.x));
        float defocus=step(.001,lens.z)*smoothstep(.24,.82,abs(z-lens.z)/lens.w);
        vec3 halo=vec3(0.),soft=vec3(0.);
        float radius=mix(1.25+night*.85,1.65,defocus);
        for(int i=0;i<8;i++){
          float angle=(float(i)+.5)*.78539816;
          vec2 offset=vec2(cos(angle),sin(angle))*pixel*radius;
          vec3 sampleColor=texture2D(source,uvScreen+offset).rgb;
          float peak=max(sampleColor.r,max(sampleColor.b,sampleColor.g));
          float bright=smoothstep(mix(.81,.31,night),mix(1.8,.76,night),peak);
          float blue=mix(1.,smoothstep(.012,.25,sampleColor.b-.68*sampleColor.r),cyber);
          halo+=min(sampleColor,vec3(2.5))*bright*blue;
          soft+=sampleColor;
        }
        vec3 color=mix(direct,soft*.125,.64*defocus);
        color+=halo*(.018+.026*night+.015*cyber);
        vec2 point=uvScreen-.5;
        float edge=smoothstep(.082,.51,dot(point,point));
        color*=1.-edge*.22;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))

  render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,focus:number,side:number,night:number,cyber:number) {
    if(!renderer.extensions.has('EXT_color_buffer_float')){
      renderer.render(scene,camera)
      return
    }
    const {x,y}=renderer.getDrawingBufferSize(this.scale)
    if(this.target.width!==x || this.target.height!==y) this.target.setSize(x,y)
    this.uniforms.pixel.value.set(1/x,1/y)
    this.uniforms.lens.value.set(camera.near,camera.far,focus,side)
    this.uniforms.night.value=night
    this.uniforms.cyber.value=cyber
    renderer.setRenderTarget(this.target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    this.screen.render(renderer)
  }
}
