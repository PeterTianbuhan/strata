import * as T from 'three'
import { tau } from './parts'

// Position, roll, angular extent and radiance of the studio scrims. Evaluate
// once in HDR, then prefilter for the roughness of each alloy.
function lightTent(renderer:T.WebGLRenderer) {
  const w=1024,h=w/2
  const data=new Uint16Array(w*h*4)
  const lights=[
    [-1,.95,.72, -.1, 1.17,.5, .20, 5.5,6.2,7.2],
    [.2,1,-.64, .0, 1.70,.14,.035, 11,12.5,15],
    [.61,-.65,.69, -.41,.86,.23,.11, 2.4,2.35,2.2],
    [.65,-.45,.46, -.28,1.35,.022,.008, 6.4,6.6,7.5],
    [1,.33,.04, .08,.14,1.2,.045, 7.8,6.2,4.9],
    [.09,.33,-1, .57,1.24,.19,.135, 2.36,2.61,3.17],
    [-.78,-.53,-.7, -.21,.39,.27,.11, 2.75,3.1,3.43],
    [-.54,-.39,-.74, -.28,.52,.55,.23, 1.2,1.28,1.6],
    [-.95,-.24,.12, .28,.78,.029,.01, 7.2,7.8,8.3],
    [.03,.12,1, -.25,.52,.34,.29, .63,.7,.78],
    [-.47,-.85,.1, -.1,.53,.12,.045, .72,.77,.83],
    [.91,.18,-1, .27,.8,.32,.18, 1.8,1.8,1.9],
  ].map(([x,y,z,spin,sx,sy,soft,r,g,b])=>{
    const n=new T.Vector3(x,y,z).normalize()
    const u=new T.Vector3(0,1,0).cross(n).normalize().applyAxisAngle(n,spin)
    const v=n.clone().cross(u)
    return {n,u,v,sx,sy,soft,r,g,b}
  })
  const dir=new T.Vector3(), half=T.DataUtils.toHalfFloat
  for(let j=0;j<h;j++){
    const lat=((j+.5)/h-.5)*Math.PI
    for(let i=0;i<w;i++){
      const lng=((i+.5)/w-.5)*tau
      dir.set(Math.cos(lng)*Math.cos(lat),Math.sin(lat),Math.sin(lng)*Math.cos(lat))
      let red=.034,green=.039,blue=.045
      for(const l of lights){
        const nd=l.n.dot(dir)
        if(nd<.23)continue
        const x=Math.abs(l.u.dot(dir)/nd), y=Math.abs(l.v.dot(dir)/nd)
        const edge=Math.max(x-l.sx,y-l.sy)
        if(edge>l.soft)continue
        const gain=(1-T.MathUtils.smoothstep(edge,-l.soft,l.soft))*(.95-.20*x)
        red+=l.r*gain;green+=l.g*gain;blue+=l.b*gain
      }
      const offset=4*(j*w+i)
      data[offset]=half(red);data[offset+1]=half(green);data[offset+2]=half(blue);data[offset+3]=half(1)
    }
  }
  const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  t.mapping=T.EquirectangularReflectionMapping
  t.magFilter=t.minFilter=T.LinearFilter
  t.needsUpdate=true
  const probe=new T.PMREMGenerator(renderer)
  const env=probe.fromEquirectangular(t)
  probe.dispose()
  t.dispose()
  return env.texture
}
const fragment=`
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D zbuf;
uniform vec2 resolution;
uniform float nearZ, farZ, span;
uniform float exposure, opening, weight, phaseSeed, rack, diffusion, bounce;
uniform vec3 tint;
#include <tonemapping_pars_fragment>
float hash(vec2 p){
  return fract(52.982*.99979*fract(dot(p,vec2(.06711056,.00583715))));
}
float zAt(vec2 uv){
  float d=texture2D(zbuf,uv).r;
  return (nearZ*farZ)/max(.000001,farZ-d*(farZ-nearZ));
}
// Short, opposing taps suppress false occlusion on sloping surfaces.
// The depth and kernel radius refer to the current view's vertical span.
float contact(float z,vec2 uv){
  float total=0.;
  float phase=hash(gl_FragCoord.xy+phaseSeed*12.27)*3.14159; vec2 dir=vec2(cos(phase),sin(phase));
  float radius=span*.042;
  for (int i=0;i<10;i++){
    float r=.034+(float(i)+.44*hash(gl_FragCoord.xy))*.1;
    vec2 duv=dir*r*.036*resolution.y/resolution;
    float a=(z-zAt(uv+duv))/radius;
    float b=(z-zAt(uv-duv))/radius;
    float s=clamp(a/(.04+r),-1.,1.)*(1.-smoothstep(.4,1.5,abs(a)));
    float t=clamp(b/(.04+r),-1.,1.)*(1.-smoothstep(.4,1.5,abs(b)));
    total+=max(0.,s+t-.06)*(1.-.6*r);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return exp(-.28*total);
}
// A rack focus follows the surface sample. Reject nearer depths when
// gathering the out-of-focus background so copper edges stay clean.
vec4 defocus(vec4 col,vec2 uv,float depth,float amount){
  float coc=smoothstep(.06,.94,depth/span-3.16)*amount;
  if(coc<.001)return col;
  vec2 p=vec2(1.,0.);
  float angle=6.283185*hash(floor(gl_FragCoord.xy)+phaseSeed*.14);
  p=vec2(cos(angle),sin(angle));
  vec4 sum=col;
  float weightSum=1.;
  vec2 stepUV=.016*resolution.y/resolution*coc;
  for(int i=0;i<21;i++){
    vec2 at=uv+stepUV*p*sqrt((float(i)+.85)/21.);
    float dz=(depth-zAt(at))/span;
    float k=1.-smoothstep(.207,.348,dz);
    sum+=texture2D(image,at)*k;
    weightSum+=k;
    p=mat2(-.73737,.67549,-.67549,-.73737)*p;
  }
  vec4 blur=sum/weightSum;
  blur.rgb*=1.-.51*coc;
  return blur;
}
vec3 backdrop(vec2 uv){
  vec2 p=uv-.5;
  p.x*=min(2.,resolution.x/resolution.y);
  vec2 q=mat2(.89,-.456,.456,.89)*p;
  float glow=exp(-dot(q*q,vec2(1.35,6.85)));
  float sky=exp(-dot((p-vec2(-.40,.47))*(p-vec2(-.40,.47)),vec2(2.2,5.)));
  float bounce=exp(-dot((p-vec2(.48,-.05))*(p-vec2(.48,-.05)),vec2(6.,5.)));
  vec3 base=vec3(.006,.008,.013)+vec3(.105,.14,.181)*glow+
    vec3(.097,.13,.178)*sky+vec3(.117,.081,.058)*bounce;
  float softLight=exp(-dot((p-vec2(-.21,.034))*(p-vec2(-.21,.034)),vec2(5.2,15.)));
  base+=softLight*vec3(.033,.053,.072);
  base*=1.-.27*smoothstep(.135,.756,length(p));
  vec2 footprint=vec2((uv.y-.142)*15.,p.x*2.72);
  float shadow=exp(-dot(footprint,footprint));
  return (base+tint*glow*.09)*(1.-.48*shadow*(1.-opening));
}
void main(){
  vec2 uv=vUv;
  vec4 c=texture2D(image,uv);
  vec3 bg=backdrop(uv);
  vec3 color=bg;
  if(c.a>.001) {
    float z=zAt(uv);
    float ao=contact(z,uv);
    if(rack>.001)c=defocus(c,uv,z,rack);
    vec2 p=(uv-.5)*vec2(min(1.8,resolution.x/resolution.y),1.);
    float wall=p.x*.61+p.y*.89;
    float sheet=mix(.18,1.12,smoothstep(-.26,.041,abs(wall)-.164));
    sheet*=1.09-.263*smoothstep(.23,.67,length(p));
    float silk=.445+.394*smoothstep(-.39,.26,p.y+.16*p.x)+.286*exp(-pow(abs(.94*p.x+.63*p.y+.34)*3.47,2.))+.33*exp(-pow(abs(.844*p.x+.427*p.y-.16)*5.2,2.));
    sheet=mix(sheet,silk,diffusion);
    vec3 key=mix(vec3(1.09,1.015,.926),vec3(.88,.98,1.15),smoothstep(-.45,.22,p.y-p.x));
    key=mix(key,vec3(1.017,1.,.977),diffusion*.628);
    vec3 linear=c.rgb/max(.001,c.a)*ao*exposure*sheet*key;
    float floorBounce=smoothstep(-.035,.391,-p.y+.086*p.x);
    linear*=1.+bounce*floorBounce*(.84+.97*(1.-smoothstep(.05,.39,dot(linear,vec3(.24,.68,.08)))));
    vec3 lit=ACESFilmicToneMapping(linear);
    vec3 srgb=sRGBTransferOETF(vec4(lit,1.)).rgb;
    color=mix(bg,max(vec3(.009),srgb*1.025-.021),c.a*(1.-smoothstep(4.32,6.88,z/span)));
  }
  float noise=(hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+13.3)-1.);
  gl_FragColor=vec4(color+noise*mix(.015,.013,c.a),weight);
}
`
export class Studio {
  renderer:T.WebGLRenderer
  scene=new T.Scene()
  fill=new T.DirectionalLight(0xdeeaff,.32)
  camera=new T.PerspectiveCamera(18,1,10,3000)
  key=new T.DirectionalLight(0xfff6ea,1.67)
  size=new T.Vector2()
  target: T.WebGLRenderTarget
  accum: T.WebGLRenderTarget
  display:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private index=-1
  aperture=.012
  quad:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
  constructor(canvas: HTMLCanvasElement) {
    const gl=this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
    gl.setClearColor(0x000000,0)
    gl.shadowMap.enabled=true
    gl.shadowMap.type=T.PCFSoftShadowMap
    this.scene.environment=lightTent(gl)
    this.scene.environmentIntensity=.72
    this.key.castShadow=true
    this.key.shadow.mapSize.set(2048,2048)
    this.key.shadow.bias=-.000105
    this.key.shadow.radius=2
    this.scene.add(this.key,this.key.target)
    const rim=new T.DirectionalLight(0xd7e9ff,1.5)
    rim.position.set(1,2,-2)
    this.scene.add(rim,this.fill)
    const target = this.target=new T.WebGLRenderTarget(4,4,{
      samples:4,type:gl.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
    })
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:false,depthWrite:false,transparent:true,
      uniforms:{
        image:{value:target.texture},zbuf:{value:target.depthTexture},resolution:{value:this.size},
        diffusion:{value:0},bounce:{value:0},rack:{value:0},phaseSeed:{value:0},weight:{value:1},exposure:{value:.89},tint:{value:new T.Vector3()},opening:{value:0},nearZ:{value:1},farZ:{value:2000},span:{value:100}
      },
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:fragment
    }))
    this.quad.frustumCulled=false
    this.accum=new T.WebGLRenderTarget(4,4,{type:target.texture.type,depthBuffer:false})
    this.display=new T.Mesh(this.quad.geometry,new T.ShaderMaterial({
      uniforms:{still:{value:this.accum.texture}},
      vertexShader:this.quad.material.vertexShader,
      fragmentShader:'uniform sampler2D still; varying vec2 vUv; void main(){gl_FragColor=vec4(texture2D(still,vUv).rgb,1.);}',
      depthTest:false,depthWrite:false
    }))
    this.display.frustumCulled=false
  }
  resize(w:number,h:number) {
    this.size.set(w,h)
    this.camera.aspect=w/h
    this.target.samples=w*h>5400000?1:4
    this.target.setSize(w,h)
    this.accum.setSize(w,h)
    this.renderer.setSize(w,h,false)
  }
  sample(i:number,draw:()=>void){
    this.index=i
    try {draw()} finally {this.index=-1}
  }
  // Bound the outstanding work for very dense, full-size stills. Reading
  // one pixel waits for a batch to finish before another batch is queued.
  expose(count:number,draw:()=>void){
    const gl=this.renderer.getContext()
    const probe=new Uint8Array(4)
    for(let i=0;i<count;i++){
      this.sample(i,draw)
      if(i%3===2||i===count-1){
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe)
        if(gl.isContextLost()||!probe[3])throw Error('WebGL lost the print surface')
      }
    }
  }
  render(focus:T.Vector3,span:number,opening:number,reflector=0) {
    const {key,camera:cam,renderer:gl}=this
    const u=this.quad.material.uniforms
    key.position.set(-.73,.96,1.38).multiplyScalar(span*1.55).add(focus)
    const index=this.index,projection=cam.projectionMatrix.elements
    const shiftX=projection[8],shiftY=projection[9]
    u.weight.value=index<0?1:1/(index+1)
    u.phaseSeed.value=Math.max(0,index)
    // Accumulate a deterministic low-discrepancy sequence. An off-axis lens
    // keeps the focal plane fixed. Each sample also moves the large softbox.
    if(index>=0) {
      const a=index+1
      const r=Math.sqrt((a*.754877666)%1)*this.aperture*span
      const theta=a*2.39996323
      const x=r*Math.cos(theta),y=r*Math.sin(theta)
      cam.position.add(new T.Vector3(x,y,0).applyQuaternion(cam.quaternion))
      const e=cam.projectionMatrix.elements
      const focusDistance=.5*span/Math.tan(cam.fov*Math.PI/360)
      e[8]=shiftX-e[0]*x/focusDistance+((a*.56984029)%1-.5)*2/this.size.x
      e[9]=shiftY-e[5]*y/focusDistance+((a*.75487767)%1-.5)*2/this.size.y
      key.position.x+=Math.cos(3*theta)*span*.115
      key.position.y+=Math.sin(3*theta)*span*.115
    }
    const low=Math.min(1,reflector)
    this.fill.position.set(.63-.195*low,.82-.414*low,1.54).applyQuaternion(cam.quaternion)
    this.fill.intensity=.25+.34*u.bounce.value+reflector*2.31+1.2*T.MathUtils.smoothstep(-this.fill.position.z,-.82,.94)
    key.target.position.copy(focus)
    const sh=key.shadow.camera
    const w=span*Math.max(.88,cam.aspect*.64)
    sh.top=sh.right=w
    sh.left=sh.bottom=-w
    sh.near=span*.04;sh.far=span*5
    sh.updateProjectionMatrix()
    key.shadow.normalBias=.00049*span
    u.nearZ.value=cam.near;u.farZ.value=cam.far;u.span.value=span;u.opening.value=opening
    gl.setRenderTarget(this.target)
    gl.render(this.scene,cam)
    if(index<0){
      gl.setRenderTarget(null)
      gl.render(this.quad,this.screen)
    }else{
      gl.setRenderTarget(this.accum)
      gl.autoClear=index===0
      gl.render(this.quad,this.screen)
      gl.autoClear=true
      gl.setRenderTarget(null)
      gl.render(this.display,this.screen)
      projection[8]=shiftX;projection[9]=shiftY
      cam.position.set(0,0,.5*span/Math.tan(cam.fov*Math.PI/360)).applyQuaternion(cam.quaternion).add(focus)
      cam.updateMatrixWorld()
    }
  }
}
