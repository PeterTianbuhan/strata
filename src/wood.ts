import * as T from 'three'
import {finish} from './surfaces'
import {random} from './parts'

export const jade=finish(0x80977e,.411,.72,.829)
export const bevel=finish(0x9bb399,.307,.737,.662)
export const darkJade=finish(0x586d59,.398,.625,.675)
export const framePaint=finish(0x242529,.461,.584,.831)
export const powder=finish(0x181a1e,.52,.42,.738)
export const rubber=finish(0x131317,.69,.144,.693)

// Use one continuous volume for face grain, end grain and socket walls.
// Undulating growth rings run through the workpiece along its long axis.
function walnut(){
  const rnd=random(7163),side=256
  const bytes=new Uint8Array(side*side*4)
  for(let i=0;i<bytes.length;i++)bytes[i]=rnd()*256
  const lut=new T.DataTexture(bytes,side,side,T.RGBAFormat)
  lut.wrapS=lut.wrapT=T.RepeatWrapping
  lut.magFilter=T.LinearFilter
  lut.minFilter=T.LinearMipmapLinearFilter
  lut.generateMipmaps=true
  lut.needsUpdate=true
  const m=new T.MeshStandardMaterial({roughness:.607,metalness:.076})
  m.onBeforeCompile=program=>{
    program.uniforms.randomWood={value:lut}
    program.vertexShader='varying vec3 walnutPos;\n'+program.vertexShader.replace('#include <project_vertex>',
      'walnutPos=position;\n#include <project_vertex>')
    program.fragmentShader=`
      varying vec3 walnutPos;
      uniform sampler2D randomWood;
      float fibre(vec2 p){
        vec2 f=fract(p),cell=floor(p);
        return texture2D(randomWood,(cell+f*f*(3.-2.*f)+.5)/256.).r-.5;
      }
    `+program.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 p=walnutPos;
      float x=p.x,y=p.y,z=p.z;
      float swell=fibre(vec2(x*.014,y*.054))*3.7+fibre(vec2(x*.041,y*.13))*.61;
      float depth=z*.88+23.11+4.4*fibre(vec2(x*.012,y*.036+12.7));
      float track=y*.911+.032*x+2.3*sin(x*.026+.037*y)+swell+7.74;
      track+=2.97*cos(x*.046-.73)*exp(-.011*track*track);
      // A taper and two local curls expose the cathedrals on the flat face.
      track+=.051*depth+1.39*sin(.043*x+.61*depth*.14+.071*track);
      float heart=length(vec2(track,depth+.031*x));
      float u=heart*.482+.162*fibre(vec2(x*.069,heart*.4))+.35*fibre(vec2(heart*.69,3.9));
      float gloss=.5+.5*sin(6.283185*u);
      float ring=.42*gloss+.47*smoothstep(.63,1.,gloss);
      vec2 warp=vec2(x*.057,track+depth*.27);
      float grain=fibre(warp*vec2(1.,2.1))+.63*fibre(warp*vec2(2.14,5.17))+.45*fibre(warp*vec2(1.71,11.55));
      float broad=fibre(warp*vec2(.21,.336))+.81*fibre(warp*vec2(.534,.65));
      float pore=texture2D(randomWood,vec2(.00136*x,.0263*track+.003*depth)).g;
      float ray=texture2D(randomWood,warp*vec2(.098,.034)).b;
      float value=.447+.384*broad+.277*grain-.131*ring+.12*(ray-.5)+.248*(pore-.5);
      value-=.197*smoothstep(.39,.47,.5-pore);
      vec3 heartwood=vec3(.039,.013,.007);
      vec3 sapwood=vec3(.204,.108,.061);
      vec3 colour=mix(heartwood,sapwood,smoothstep(-.42,1.26,value));
      diffuseColor.rgb=colour*vec3(.91,.95,1.1);
      roughnessFactor=clamp(.487+.128*grain+.112*ring,.36,.75);
    `)
  }
  return m
}
export const timber=walnut()
