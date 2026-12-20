import * as T from 'three'
import {group,part,smooth,tau,type Vec} from './parts'
import {finish} from './surfaces'

// An over-under sleeve in the local coordinate system of each conductor.
// Filter out the two finer pitches independently on the retreating arcs.
const cloth=finish(0x333336,.392,.378)
cloth.customProgramCacheKey=()=>'sleeved'
cloth.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 thread;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nthread=uv;')
  s.fragmentShader='varying vec2 thread;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 q=vec2(thread.x*1.831, thread.y*8.);
    float a=q.y+q.x, b=q.y-q.x;
    float gate=1.-smoothstep(.158,.69,max(fwidth(a),fwidth(b)));
    float hair=1.-smoothstep(.15,.61,max(fwidth(a),fwidth(b))*3.);
    float weave=mix(cos(a*6.283185),cos(b*6.283185),.5+.48*sin(a*3.141593)*sin(b*3.141593));
    float ridge=weave*gate+.194*hair*(cos(a*18.84956)+cos(b*18.84956));
    diffuseColor.rgb*=1.+.42*ridge;
    roughnessFactor-=.097*ridge;
  `)
}
const rubber=finish(0x15171b,.653,.216,.788)
const basisX=new T.Vector3(1,0,0),basisY=new T.Vector3(0,1,0),basisZ=new T.Vector3(0,0,1)
const heading=(a:T.Vector3)=>new T.Quaternion().setFromUnitVectors(basisZ,a)
const plus=new T.Quaternion(.5,.5,.5,.5),minus=new T.Quaternion(-.5,.5,.5,-.5)
type Anchor={socket:T.Group,home:T.Vector3,out:T.Quaternion,settled:T.Vector3,tilt:T.Quaternion,len:number}
type Line={a:Anchor,b:Anchor,start:T.Vector3,end:T.Vector3,path:T.Vector3[],target:T.Vector3[],radius:number,points:T.Vector3[]}
const lc=84,nc=10
const ct=Array.from({length:nc+1},(_,i)=>Math.cos(i*tau/nc))
const st=Array.from({length:nc+1},(_,i)=>Math.sin(i*tau/nc))
export function loom(braided=true){
  const body=group()
  const lines:Line[]=[],anchors:Anchor[]=[]
  const geometry=new T.BufferGeometry()
  const wire=part(body,geometry,braided?cloth:rubber)
  let verts:T.BufferAttribute,normals:T.BufferAttribute,uv:T.BufferAttribute
  function dock(socket:T.Group,pos:Vec,out:T.Quaternion|Vec,free:Vec,left:boolean,len:number){
    const home=new T.Vector3(...pos)
    const anchor={socket,home,out:out instanceof T.Quaternion?out:heading(new T.Vector3(...out)),
      settled:new T.Vector3(...free),tilt:left?plus:minus,len}
    anchors.push(anchor)
    body.add(socket)
    return anchor
  }
  function line(a:Anchor,b:Anchor,at:Vec,bt:Vec,radius:number,path:Vec[],target:Vec[]){
    if(path.length!==target.length)throw Error('Mismatched loom keyframes')
    lines.push({a,b,start:new T.Vector3(...at),end:new T.Vector3(...bt),radius,
      path:path.map(v=>new T.Vector3(...v)),target:target.map(v=>new T.Vector3(...v)),
      points:Array.from({length:path.length+4},()=>new T.Vector3())})
  }
  function finish(){
    const count=lines.length*(lc+1)*(nc+1)
    verts=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
    normals=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
    uv=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
    const index:number[]=[]
    for(let k=0;k<lines.length;k++)for(let i=0;i<lc;i++)for(let j=0;j<nc;j++){
      const a=(k*(lc+1)+i)*(nc+1)+j
      index.push(a,a+1,a+nc+1,a+1,a+nc+2,a+nc+1)
    }
    // Instantiating the attributes here makes the GPU buffers immutable in size.
    geometry.setAttribute('position',verts)
    geometry.setAttribute('normal',normals)
    geometry.setAttribute('uv',uv)
    geometry.setIndex(index)
  }
  const arc=new T.CatmullRomCurve3()
  const path=Array.from({length:lc+1},()=>new T.Vector3())
  const along=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(),n=new T.Vector3()
  let previous=''
  function place(unplug:number,offset:Vec,fold:number,spread=0){
    const stamp=fold===1?'out'+spread:[unplug,...offset,fold,spread].join()
    if(stamp===previous)return
    previous=stamp
    const delta=new T.Vector3(...offset)
    for(const {socket,home,out,settled,tilt} of anchors){
      socket.position.copy(basisZ).applyQuaternion(out).multiplyScalar(10.787*unplug)
        .add(home).add(delta).lerp(settled,fold)
      socket.quaternion.slerpQuaternions(out,tilt,fold)
    }
    let c=0
    for(const {a,b,start,end,points,path:guide,target,radius} of lines){
      const last=points.length-1
      points[0].copy(start).applyQuaternion(a.socket.quaternion).add(a.socket.position)
      points[last].copy(end).applyQuaternion(b.socket.quaternion).add(b.socket.position)
      points[1].copy(basisZ).applyQuaternion(a.socket.quaternion).multiplyScalar(a.len).add(points[0])
      points[last-1].copy(basisZ).applyQuaternion(b.socket.quaternion).multiplyScalar(b.len).add(points[last])
      for(let i=0;i<guide.length;i++){
        const p=points[i+2].copy(guide[i]).add(delta).lerp(target[i],fold)
        const f=(i+1)/(guide.length+1)
        p.y+=spread*start.x*1.393*Math.sin(f*Math.PI)
        p.z+=spread*start.y*4.387*Math.sin(f*Math.PI)
      }
      arc.points=points
      for(let i=0;i<=lc;i++)arc.getPoint(i/lc,path[i])
      // A rotation-minimising local frame avoids the arbitrary flips of a
      // Frenet frame at each flex in the harness.
      let len=0
      for(let i=0;i<=lc;i++){
        along.subVectors(path[Math.min(i+1,lc)],path[Math.max(0,i-1)]).normalize()
        if(!i)across.copy(basisX).applyQuaternion(a.socket.quaternion)
        if(Math.abs(across.dot(along))>.9999)across.copy(Math.abs(along.y)<.9?basisY:basisX)
        up.crossVectors(along,across).normalize();across.crossVectors(up,along).normalize()
        if(i)len+=path[i].distanceTo(path[i-1])
        const p=path[i]
        for(let j=0;j<=nc;j++){
          n.copy(across).multiplyScalar(ct[j]).addScaledVector(up,st[j])
          normals.setXYZ(c,n.x,n.y,n.z)
          verts.setXYZ(c,p.x+n.x*radius,p.y+n.y*radius,p.z+n.z*radius)
          uv.setXY(c,len,j/nc)
          c++
        }
      }
    }
    wire.frustumCulled=true
    verts.needsUpdate=normals.needsUpdate=uv.needsUpdate=true
    geometry.computeBoundingSphere()
    if(geometry.boundingBox)geometry.computeBoundingBox()
  }
  function inspect(sample:T.Group,wire:number){
    const site=new T.Vector3(),tmp=new T.Vector3()
    function point(i:number){
      const k=(wire*(lc+1)+i)*(nc+1)
      return site.fromBufferAttribute(verts,k).lerp(tmp.fromBufferAttribute(verts,k+nc/2),.5)
    }
    body.updateMatrix()
    const mid=point(lc/2).clone()
    const tangent=point(lc/2+1).sub(mid).normalize()
    sample.position.copy(mid).applyMatrix4(body.matrix)
    sample.quaternion.setFromUnitVectors(basisZ,tangent).premultiply(body.quaternion)
  }
  return {body,dock,line,finish,place,inspect}
}

export function dress(x:number,y:number,z:number,count:number,slack:number,roll=0){
  return Array.from({length:count},(_,i)=>{
    const u=(i+1)/(count+1),arch=Math.sin(u*Math.PI)
    const taper=.728+.272*Math.cos(2*Math.PI*u)**4
    const sweep=roll*Math.sin(2*Math.PI*u)*smooth(0,.16,u)*smooth(0,.16,1-u)
    return [(u-.5)*x,(y*taper+slack*arch)*Math.cos(sweep)-z*Math.sin(sweep),z*Math.cos(sweep)+y*Math.sin(sweep)+arch*slack*.671] as Vec
  })
}
