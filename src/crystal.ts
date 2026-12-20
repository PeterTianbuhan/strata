import * as T from 'three'
import {random} from './parts'

// The same deposited film can look almost black along the axis of the
// microscope and teal, violet or amber in grazing light. Store neighbouring
// crystallites, grain boundaries and very fine noise in one tile.
function crystallites(){
  const s=512,n=32,arr=new Uint8Array(s*s*4),rnd=random(4053)
  const seed=new Float32Array(n*n*4).map(()=>rnd())
  for(let j=0;j<s;j++)for(let i=0;i<s;i++){
    const x=n*i/s,y=n*j/s
    let first=5,second=6,index=0
    for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++)for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++){
      const id=4*((u&31)+n*(v&31))
      const d=(x-u-seed[id])**2+(y-v-seed[id+1])**2
      if(d<first){second=first;first=d;index=id}
      else if(d<second) second=d
    }
    const offset=4*(i+j*s)
    arr[offset]=255*seed[index+2]
    arr[offset+1]=255*seed[index+3]
    arr[offset+2]=255*Math.min(1,Math.sqrt(second)-Math.sqrt(first))
    arr[offset+3]=255*rnd()
  }
  const map=new T.DataTexture(arr,s,s)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
const facetMap=crystallites()

export function deposited(color:number,roughness:number,metalness:number,scale:number,grain:number,film=0,phase=0){
  const material=new T.MeshStandardMaterial({color,metalness,roughness})
  material.customProgramCacheKey=()=>'deposited'
  material.onBeforeCompile=shader=>{
    shader.uniforms.facets={value:facetMap}
    shader.uniforms.layer={value:new T.Vector4(scale*1.85,grain*.536,film,phase)}
    shader.vertexShader='varying vec3 facetPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      facetPos=position;
      #ifdef USE_INSTANCING
        facetPos=(instanceMatrix*vec4(facetPos,1.)).xyz;
      #endif
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 facetPos; uniform vec4 layer; uniform sampler2D facets;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 p=(facetPos.xy+vec2(.683,-.744)*facetPos.z)*layer.x;
      vec4 cell=texture2D(facets,p);
      vec4 finer=texture2D(facets,mat2(1.73,1.,-1.,1.73)*p+.5);
      float cut=smoothstep(.008,.122,cell.b);
      float fleck=(cell.r-.5)*.70+(finer.g-.5)*.43+(cell.a-.5)*.67;
      float textureScale=layer.y;
      float etch=texture2D(facets,vec2(p.x*.13,p.y*.51)).r-.5;
      float grain=(fleck+.28*etch)*textureScale;
      roughnessFactor=clamp(roughnessFactor+.15*grain,.085,.94);
      diffuseColor.rgb*=max(.51,1.+(.47*grain-.119*(1.-cut)*textureScale));
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+.057*textureScale*(cell.rga-.5+.38*(finer.arg-.5)));
      float slope=abs(dot(normal,normalize(vViewPosition)));
      // Continuous change of interference hue with the angle of observation.
      float thickness=layer.w+1.26*slope+.021*facetPos.z+.011*facetPos.y+.029*grain;
      vec3 interference=.54+.43*cos(6.2831853*thickness+vec3(.36,2.08,4.3));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(.61+1.14*interference)+.026*interference,layer.z);
      totalEmissiveRadiance+=layer.z*interference*(.009+.052*(1.-slope));
    `)
  }
  return material
}
