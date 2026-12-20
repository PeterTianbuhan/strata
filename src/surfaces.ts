import * as T from 'three'
import { random, sheet, tau, type Parent } from './parts'

// A tile of sub-millimetre tool marks. Sampling in part space keeps them fixed
// on the metal even as a component turns over or the camera crosses a joint.
function grainTile() {
  const size=512, a = new Uint8Array(size*size*4), rnd=random(841)
  for (let y=0;y<size;y++) {
    const line=rnd()
    for(let x=0;x<size;x++){
      const i=4*(y*size+x)
      a[i]=rnd()*255
      a[i+1]=line*255
      a[i+2]=rnd()*255
      a[i+3]=255
    }
  }
  const tex=new T.DataTexture(a,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
const grain=grainTile()
export function finish(color:number,roughness:number,metalness:number,tool=0) {
  const m=new T.MeshStandardMaterial({color,roughness,metalness})
  if(tool) {
    m.customProgramCacheKey=()=>'satin'
    m.onBeforeCompile=shader=>{
      shader.uniforms.toolGrain={value:grain}
      shader.uniforms.strength={value:tool}
      shader.vertexShader='varying vec3 partPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        partPos=position;
        #ifdef USE_INSTANCING
          partPos=(instanceMatrix*vec4(partPos,1.)).xyz;
        #endif
        #include <project_vertex>
      `)
      shader.fragmentShader='varying vec3 partPos; uniform sampler2D toolGrain; uniform float strength;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 xy=partPos.xy + vec2(.413,.744)*partPos.z;
        float grain=texture2D(toolGrain,xy*.081).r-.5;
        float line=texture2D(toolGrain,vec2(xy.x*.001,xy.y*.036+xy.x*.00008)).g-.5;
        float variation = (grain*.58+line*.42)*strength;
        roughnessFactor=clamp(roughnessFactor+.14*variation,.065,.96);
        diffuseColor.rgb*=1.+.27*variation;
      `)
    }
  }
  return m
}
export const metal={
  ice:finish(0xd4d6d5,.32,.82,1.15),
  nickel:finish(0xb4b4ae,.245,.94,1.3),
  pewter:finish(0x81888d,.31,.85,.8),
  polish:finish(0xe2e2df,.145,.96),
  steel:finish(0x777c80,.205,.91,.5),
  graphite:finish(0x282b30,.305,.75,.95),
  smoke:finish(0x494f55,.28,.8,.9),
  obsidian:finish(0x0b0e10,.3,.63),
  carbon:finish(0x171b21,.365,.54,.6),
  soft:finish(0x101316,.59,.24),
  copper:finish(0xf29154,.242,.94,.55),
  bronze:finish(0xaf5834,.38,.87,.78),
  gold:finish(0xf7bf64,.255,.88,.42),
  amber:finish(0xff5106,.315,.34),
  black:finish(0x040506,.9,0),
  resin:finish(0x13211f,.36,.28),
  ceramic:finish(0x333436,.43,.25,.38),
  solder:finish(0xb9bcbc,.275,.86),
  cream:finish(0xe1dacc,.35,.25)
}
export function etching(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  const ctx=canvas.getContext('2d')!
  draw(ctx)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
export function decal(map:T.Texture,brightness=.08) {
  return new T.MeshStandardMaterial({color:0xffffff,metalness:.37,roughness:.45,map,
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:brightness,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    polygonOffsetUnits:-1})
}
const labels=new Map<string,T.Material>()
export function mark(p:Parent,text:string,w:number,h:number,x:number,y:number,z:number,color='#cfcfc9',weight=500,mono=false) {
  const key=[text,color,weight,mono].join()
  if(!labels.has(key)) {
    const tw=Math.min(2048,96*text.length)
    const tex=etching(tw,128,c=>{
      c.fillStyle=color
      c.textBaseline='middle'
      c.font=weight+' 120px '+(mono?'Menlo,monospace':'Helvetica Neue,Arial,sans-serif')
      c.scale((tw-4)/c.measureText(text).width,1)
      c.fillText(text,1,68)
    })
    labels.set(key,decal(tex))
  }
  return sheet(p,labels.get(key)!,w,h,x,y,z)
}
export function symbol(c:CanvasRenderingContext2D,x:number,y:number,s:number,color:string){
  c.fillStyle=color
  for(let i=0;i<3;i++){
    c.beginPath()
    const u=x+s*(-.49+i*.27), v=y+.30*s
    c.moveTo(u,v)
    c.lineTo(u+s*.215,v)
    c.lineTo(u+s*.476,v-.6*s)
    c.lineTo(u+s*.261,v-.6*s)
    c.closePath()
    c.fill()
  }
}
export function stripeCap(){
  return etching(768,768,c=>{
    const rnd=random(147)
    for(let i=381;i>0;i-=.85){
      c.fillStyle='hsl(205,4%,'+(68+13*rnd())+'%)'
      c.beginPath(); c.arc(384,384,i,0,tau); c.fill()
    }
    symbol(c,384,384,296,'#15181a')
  })
}
