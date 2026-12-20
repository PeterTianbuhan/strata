import * as T from 'three'
import {batch,circle,group,disc,lathe,part,plate,ring,tau,type Parent} from './parts'
import {metal as M,finish} from './surfaces'

const phosphate=finish(0x3a3a3a,.306,.845,1.2)
const blackOxide=finish(0x1e2024,.331,.78,.71)
const tooling=finish(0x585452,.298,.92,.84)
const threadCache=new Map<number,T.BufferGeometry>()

// An actual continuous right-handed ridge. Taper the crests at both ends
// instead of stacking flat discs on a cylinder.
function thread(depth:number){
  if(threadCache.has(depth))return threadCache.get(depth)!
  const pitch=.465,length=depth-.37,count=Math.ceil(44*length/pitch)
  const pts:number[]=[],tris:number[]=[],uv:number[]=[]
  const profile=[[-.224,1.016],[-.19,1.04],[-.052,1.26],[-.027,1.281],
    [.027,1.281],[.052,1.26],[.184,1.042],[.224,1.016]]
  const stride=profile.length
  for(let i=0;i<=count;i++){
    const s=i/count,phase=tau*length*s/pitch
    for(const [delta,radius] of profile){
      const r=1.01+(radius-1.01)*Math.min(1,s*8,(1-s)*13)
      pts.push(r*Math.cos(phase),r*Math.sin(phase),-depth+.205+length*s+delta)
      uv.push(phase/tau,delta)
    }
    for(let k=0;k<stride-1&&i<count;k++){
      const j=i*stride+k
      tris.push(j,j+stride,j+1,j+1,j+stride,j+stride+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(tris);geo.computeVertexNormals()
  threadCache.set(depth,geo)
  return geo
}
const drives=new Map<string,T.Group>()
function drive(depth:number,detailed:boolean){
  const key=depth+'-'+detailed
  if(drives.has(key))return drives.get(key)!
  const g=group()
  if(detailed){
    const socket=new T.Shape()
    for(let i=0;i<120;i++){
      const a=tau*i/120,r=.936+Math.cos(6*a)*.152-.016*Math.cos(12*a)
      socket[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
    }
    socket.closePath()
    const top=circle(1.915)
    top.holes.push(socket)
    plate(g,phosphate,top,.66,0,0,.253,.056,44,3)
    lathe(g,blackOxide,[[1.07,-.26],[1.9,-.26],[2.074,-.168],[2.1,.044],
      [2.086,.23],[2.019,.413],[1.94,.538],[1.804,.538],[1.804,-.044],[1.03,-.044],[1.07,-.26]],0,0,0,92)
    disc(g,M.obsidian,1.23,.135,0,0,-.094,56)
    ring(g,tooling,1.864,.022,0,0,.577,96)
    ring(g,blackOxide,1.703,.018,0,0,.575)
  }else{
    disc(g,M.graphite,2.42,.19,0,0,-.135,28)
    disc(g,M.steel,1.82,.46,0,0,.01,32,2.08)
    ring(g,M.nickel,1.79,.066,0,0,.224,32)
    const s=new T.Shape()
    for(let i=0;i<60;i++){
      const a=tau*i/60, r=.846+Math.cos(6*a)*.156
      s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
    }
    plate(g,M.black,s,.037,0,0,.26)
  }
  if(depth>.37) {
    disc(g,detailed?phosphate:M.steel,1.039,depth-.096,0,0,-depth/2,32)
    disc(g,M.graphite,1.035,.128,0,0,-depth+.021,32,.908)
    part(g,thread(depth),detailed?tooling:M.nickel)
  }
  batch(g)
  drives.set(key,g)
  return g
}
export function screw(p:Parent,x:number,y:number,z:number,scale=1,depth=0,detailed=false) {
  const g=drive(depth,detailed).clone()
  g.position.set(x,y,z)
  g.scale.setScalar(scale)
  p.add(g)
  return g
}
