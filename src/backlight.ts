import * as T from 'three'

// A stylised through-silicon inspection. Project the actual rigid structures
// nearest each cut into two depth bands before instancing them. The reflected
// film remains on the outer face. Only the buried pattern has parallax.
export function backlight(root:T.Object3D,slab:T.Mesh,split:number,spread:number){
  const dim=new T.Vector3(),bounds=new T.Box3()
  function measure(mesh:T.Mesh){
    const g=mesh.geometry as T.BufferGeometry
    if(!g.boundingBox)g.computeBoundingBox()
    mesh.updateMatrix()
    bounds.copy(g.boundingBox!).applyMatrix4(mesh.matrix)
    return bounds.getSize(dim)
  }
  const {x:w,y:h}=measure(slab)
  const depth=Math.abs(bounds.min.z)
  const texture=document.createElement('canvas')
  const scale=1152/w
  texture.width=1152
  texture.height=Math.ceil(h*scale)
  const c=texture.getContext('2d')!
  c.fillStyle='black';c.fillRect(0,0,texture.width,texture.height)
  c.translate(texture.width*.5,texture.height*.5)
  c.scale(scale,-texture.height/h)
  c.globalCompositeOperation='lighter'
  const center=new T.Vector3()
  for(const o of root.children){
    if(!(o instanceof T.Mesh)||o===slab)continue
    const {x,y,z}=measure(o)
    if(x>w*.923&&y>h*.923||Math.min(x,y)<.036||bounds.max.z<-.47)continue
    bounds.getCenter(center)
    const thin=Math.min(x,y)
    const strength=Math.round(Math.min(176,49+118*Math.sqrt(Math.min(1,z/Math.max(.08,split)))))
    c.fillStyle=center.z<split?'rgb('+strength+',0,0)':'rgb(0,'+strength+',0)'
    c.beginPath()
    if(o.geometry.type==='CylinderGeometry')c.ellipse(center.x,center.y,x*.5,y*.5,0,0,Math.PI*2)
    else c.roundRect(center.x-x*.5,center.y-y*.5,x,y,Math.min(.127,thin*.2))
    c.fill()
    c.lineWidth=Math.min(.067,.297*thin)
    c.strokeStyle='rgb(0,0,183)'
    c.stroke()
  }
  const mask=new T.CanvasTexture(texture)
  mask.anisotropy=4
  throughSilicon(slab,mask,w,h,depth,spread)
}

export function throughSilicon(slab:T.Mesh,mask:T.Texture,w:number,h:number,depth:number,spread:number,reversed=false){
  const base=slab.material as T.MeshStandardMaterial
  const film=base.clone()
  slab.material=film
  film.customProgramCacheKey=()=>base.customProgramCacheKey()+'-transmission'
  film.onBeforeCompile=function(shader,renderer){
    base.onBeforeCompile.call(this,shader,renderer)
    shader.uniforms.buriedLayer={value:mask}
    // For face-down chips, map the sample back through the 180° Y rotation.
    shader.uniforms.dieOrientation={value:reversed?-1:1}
    shader.uniforms.section={value:new T.Vector4(w,h,depth,spread)}
    shader.vertexShader=`uniform float dieOrientation;
      varying vec3 inspectRay;
      varying vec3 inspectPatch;
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 flip=vec3(dieOrientation,1.,dieOrientation);
      inspectPatch=vec3(position.xy, -normal.z)*flip;
      inspectRay=normalize(-mvPosition.xyz*mat3(modelViewMatrix))*flip;
    `)
    shader.fragmentShader=`varying vec3 inspectRay;
      varying vec3 inspectPatch;
      uniform sampler2D buriedLayer;
      uniform vec4 section;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Narrow polished wall of a diced wafer. A broad reflection and a
      // smaller strip run along the actual bevel as it turns edge-on.
      if(section.z<.08&&abs(inspectPatch.z)<.985){
        vec3 sideView=normalize(inspectRay);
        vec2 st=inspectPatch.xy/section.xy;
        float trace=dot(st,vec2(.87,-.633))+.203*(sideView.x+sideView.y);
        float lobe=.148+.721*exp(-15.*trace*trace);
        float line=exp(-143.*(trace-.46)*(trace-.46));
        vec3 tint=.68+.317*cos(trace*5.68+vec3(3.71,1.431,.313));
        float bevel=1.-smoothstep(.076,.985,abs(inspectPatch.z));
        outgoingLight+=bevel*(tint*lobe+line*vec3(.69,.421,.142));
      }
      if(inspectPatch.z>.12){
        vec3 ray=normalize(inspectRay);
        vec2 slope=-ray.xy*inversesqrt(11.91-dot(ray.xy,ray.xy));
        vec2 nearUv=.5+(inspectPatch.xy+slope*section.z)/section.xy;
        vec2 farUv=nearUv+slope*section.w/section.xy;
        vec3 lower=texture2D(buriedLayer,nearUv,-.62).rgb;
        vec3 upper=texture2D(buriedLayer,farUv,.274).rgb;
        float nearMask=1.-smoothstep(.469,.501,max(abs(nearUv.x-.5),abs(nearUv.y-.5)));
        float farMask=1.-smoothstep(.469,.501,max(abs(farUv.x-.5),abs(farUv.y-.5)));
        float a=nearMask*(lower.x*.714+.959*lower.z);
        float b=farMask*(upper.y*.82+.442*upper.z);
        vec2 st=inspectPatch.xy/section.xy;
        float slopeLight=dot(st,vec2(.578,-.871))+.21*ray.x-.14*ray.y;
        float field=.412+.56*exp(-9.*slopeLight*slopeLight);
        float light=field*smoothstep(.13,.842,-ray.z)*smoothstep(.371,.947,inspectPatch.z);
        vec3 reflection=.5+.5*cos(6.283185*(slopeLight*.763+ray.z*.51)+vec3(1.3,3.1,4.2));
        vec3 illumination=mix(vec3(.27,.68,1.32),vec3(1.36,.62,.32),reflection.r);
        vec3 transfer=illumination*a*.143+vec3(.35,.719,1.09)*b*.198;
        outgoingLight=outgoingLight*(1.-.44*light)+light*(transfer+.047*reflection);
      }
      #include <opaque_fragment>
    `)
  }
}
