import * as T from 'three'
import {group,disc,pipe,lathe,batch,tau,smooth,lerp,type Parent,type Vec,type Mat} from './parts'
import {finish,metal as M} from './surfaces'
import {envelope,study} from './model'

const graphite=finish(0x262527,.625,.177,1.247)
const filaments=[finish(0x33363a,.456,.281,1.213),finish(0x282b2f,.413,.322,1.146)]
const solder=[finish(0xaab7bd,.29,.815,1.322),finish(0xcbd5d7,.218,.91,.968)]
const copper=[finish(0xf78c45,.224,.916,1.358),finish(0xee9763,.271,.873,.592)]
const ends=finish(0xffb47b,.353,.84,1.947)
const foil=finish(0x427880,.219,.881,1.051)
const sleeve=finish(0x18191c,.508,.286,.874)
const coatings=[0xcbb998,0x1e4545,0x244b6b,0xd3d7d1,0x87585a,0xc69861,0xa44933,0x272127].map(c=>finish(c,.417,.211,.825))

export function braid(metal=false){
  const g=group()
  const count=metal?12:8,parallel=metal?3:4
  const length=metal?7.422:5.942,r=metal?1.674:1.031
  const wire=metal?.083:.061
  const pitch=metal?10.43:6.344
  const phase=metal?.112:.083
  const n=metal?180:148
  const step=wire*2.111*Math.sqrt(1+(r*tau/pitch)**2)/r
  // Each carrier consists of several fine filaments travelling side by side.
  // At every crossing the two opposed helices trade the outer radius.
  for(const d of [-1,1])for(let i=0;i<count;i++)for(let j=0;j<parallel;j++){
    const path:Vec[]=[]
    const c=i*tau/count+(j-(parallel-1)*.5)*step
    const mat=(metal?solder:filaments)[(i+(d>0?1:0))%2]
    for(let k=0;k<=n;k++){
      const u=k/n,z=(u-.5)*length
      const angle=d*tau*z/pitch+c
      const wave=count*(angle-c)
      const radius=r+phase*d*Math.tanh(2.876*Math.cos(wave))
      path.push([radius*Math.cos(angle),radius*Math.sin(angle),z])
    }
    pipe(g,mat,path,wire,n,7)
    for(const k of [0,n]){
      const [x,y,z]=path[k]
      disc(g,mat,wire,.031,x,y,z,8)
    }
  }
  return batch(g)
}
function insulator(r:number,a:number,length:number,m:Mat){
  const g=group(),b=length*.5,h=Math.min(.036,(r-a)*.179)
  lathe(g,m,[[a,-b+h],[a+h,-b],[r-h,-b],[r,-b+h],[r,b-h],[r-h,b],[a+h,b],[a,b-h],[a,-b+h]],0,0,0,136)
  return batch(g)
}

// Circular strands are swept about each instantaneous tangent. Moving the
// circles in planes perpendicular to the cable would flatten their cut ends.
function strands(p:Parent){
  const n=101,k=12
  const count=19
  const v=new T.BufferAttribute(new Float32Array((n+1)*(k+1)*count*3),3).setUsage(T.DynamicDrawUsage)
  const norm=new T.BufferAttribute(new Float32Array(v.array.length),3).setUsage(T.DynamicDrawUsage)
  const tris:number[]=[],uv:number[]=[]
  const faces:T.Mesh[]=[]
  const g=new T.BufferGeometry()
  for(let j=0;j<count;j++){
    const begin=tris.length
    for(let i=0;i<=n;i++)for(let l=0;l<=k;l++){
      const s=(j*(n+1)+i)*(k+1)+l
      if(i<n&&l<k)tris.push(s,s+1,s+k+1,s+1,s+k+2,s+k+1)
      uv.push(i/n,l/k)
    }
    g.addGroup(begin,tris.length-begin,j%2)
    for(let h=0;h<2;h++)faces.push(disc(p,ends,.092,.037,0,0,0,12))
  }
  g.setAttribute('position',v);g.setAttribute('normal',norm);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tris)
  const mesh=new T.Mesh(g,copper)
  mesh.castShadow=mesh.receiveShadow=true
  p.add(mesh)
  const points=Array.from({length:n+1},()=>new T.Vector3())
  const tangent=new T.Vector3(),normal=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),zAxis=new T.Vector3(0,0,1)
  let previous=-1
  return (open:number)=>{
    if(open===previous)return
    previous=open
    for(let j=0;j<count;j++){
      const band=j===0?0:j<=6?1:2
      const a=j===0?0:band===1?(j-1)*tau/6:(j-7)*tau/12+tau/24
      for(let i=0;i<=n;i++){
        const u=i/n
        const bend=smooth(.017,1,u)*open
        const angle=a+u*3.731*(1-.726*bend)
        const radius=band*(.207+.941*bend+.184*bend*Math.sin(a*3+.1))
        const z=lerp(-2.977,2.977,u)-bend*band*(.221+.183*Math.cos(a*4))
        points[i].set(radius*Math.cos(angle),radius*Math.sin(angle),z)
      }
      for(let i=0;i<=n;i++){
        tangent.subVectors(points[Math.min(n,i+1)],points[Math.max(0,i-1)]).normalize()
        y.set(0,1,0)
        x.crossVectors(y,tangent).normalize()
        y.crossVectors(tangent,x).normalize()
        if(i===0||i===n){
          const f=faces[2*j+(i===0?0:1)]
          f.position.copy(points[i])
          f.quaternion.setFromUnitVectors(zAxis,tangent)
        }
        for(let l=0;l<=k;l++){
          normal.copy(x).multiplyScalar(Math.cos(tau*l/k)).addScaledVector(y,Math.sin(tau*l/k))
          const a=(j*(n+1)+i)*(k+1)+l
          norm.setXYZ(a,normal.x,normal.y,normal.z)
          const q=points[i]
          v.setXYZ(a,q.x+.092*normal.x,q.y+.092*normal.y,q.z+.092*normal.z)
        }
      }
    }
    v.needsUpdate=norm.needsUpdate=true
    g.computeBoundingSphere()
    if(g.boundingBox)g.computeBoundingBox()
  }
}
export function conductor(){
  const node=study('strand','绞合铜线')
  node.lens=true
  const cloth=braid(),rubber=insulator(.878,.529,5.939,graphite)
  const strand=group(node.body)
  const tips=group(strand,0,0,2.433)
  const pose=strands(strand)
  node.body.add(cloth,rubber)
  node.bounds=[envelope(cloth,[2.371,2.371,6.035],[0,0,0],true),envelope(rubber,[1.791,1.791,5.997],[0,0,0],true),
    envelope(strand,[1.073,1.073,6.104],[0,0,0],true),envelope(tips,[1.011,1.011,1.063],[0,0,0],true)]
  node.frame=(t,portrait)=>{
    const a=smooth(.01,.651,t),b=smooth(.191,.821,t),c=smooth(.463,1,t)
    cloth.position.z=-6.927*a+2.437*c
    cloth.rotation.z=-.852*a
    rubber.position.z=1.751*b
    strand.position.z=7.921*b
    strand.rotation.z=-1.239*c
    tips.scale.set(1+4.868*c,1+4.868*c,1)
    pose(c)
    return {az:-47-13*a+17*c+41*portrait,el:16+11*b+19*portrait+28*portrait*b,
      bank:-13+2*b+18*portrait,fill:.836+.081*c,exposure:1.397-.308*b,diffuse:.597,bounce:.471,
      tint:[.264,.087,.039]}
  }
  node.frame(0,0)
  return node
}

function pair(index:number){
  const g=group()
  for(const d of [-1,1]){
    const path:Vec[]=[]
    for(let i=0;i<=96;i++){
      const a=i*tau/48+index*.863
      path.push([d*.243*Math.cos(a),d*.243*Math.sin(a),-3.713+i*7.426/96])
    }
    const cover=coatings[index*2+(d>0?0:1)]
    pipe(g,cover,path,.231,110,11)
    for(const k of [0,96]){
      const [x,y,z]=path[k]
      disc(g,cover,.223,.037,x,y,z,24)
      disc(g,M.copper,.118,.064,x,y,z,24)
    }
  }
  return batch(g)
}
function rail(i:number){
  const g=group()
  disc(g,coatings[6+i],.293,7.432,0,0,0,56)
  disc(g,ends,.182,7.463,0,0,0,52)
  for(let j=0;j<6;j++){
    disc(g,M.copper,.059,7.482,.117*Math.cos(j*tau/6),.117*Math.sin(j*tau/6),0,16)
  }
  return batch(g)
}
export function dataCable(){
  const node=study('usb-cable','USB 3')
  node.lens=true
  const wall=insulator(2.367,1.928,7.423,sleeve),shield=braid(true)
  const layer=insulator(1.467,1.407,7.421,M.pewter)
  const differential=[pair(0),pair(1),pair(2)],isolator=[insulator(.566,.497,7.419,foil),insulator(.566,.497,7.419,foil)]
  const power=[rail(0),rail(1)]
  const ground=group(node.body)
  disc(ground,M.nickel,.131,7.433,0,0,0,28)
  node.body.add(wall,shield,layer,...differential,...power,...isolator)
  node.bounds=[envelope(wall,[4.781,4.781,7.44],[0,0,0],true),envelope(shield,[3.846,3.846,7.516],[0,0,0],true),
    envelope(layer,[2.965,2.965,7.437],[0,0,0],true),envelope(ground,[.277,.277,7.467]),
    ...[...differential,...isolator].map(o=>envelope(o,[1.174,1.174,7.513],[0,0,0],true)),
    ...power.map(o=>envelope(o,[.598,.598,7.51],[0,0,0],true))]
  node.frame=(t,portrait)=>{
    const a=smooth(.012,.526,t),b=smooth(.118,.729,t),c=smooth(.231,.817,t),d=smooth(.511,1,t)
    wall.position.z=-11.276*a-3.431*b
    shield.position.z=-7.114*b
    shield.rotation.z=-1.117*b
    layer.position.z=.681*c
    for(let i=0;i<3;i++){
      const p=differential[i],s=i===0?-1:1
      const x=i===2?0:s*.632,y=i===2?.798:-.272
      const dx=i===2?-.321:s*1.419,dy=i===2?2.563:-1.231
      p.position.set(x+dx*c,y+dy*c,9.237*c+(i===2?2.373:7.816)*d)
      if(i!==2)isolator[i].position.set(x+dx*c,y+dy*c,9.237*c)
    }
    power.forEach((o,i)=>{
      const d=i?1:-1
      o.position.set(d*(.912+1.318*c),.714+.714*c,9.523*c)
    })
    ground.position.set(0,-.914-2.427*c,8.873*c)
    return {az:-44-9*b+11*d+38*portrait,el:27-3*c+portrait*(22+28*b),
      bank:5-7*c-7*portrait,fill:.826+.084*c,exposure:1.183-.198*b,diffuse:.568,bounce:.373,tint:[.047,.219,.244]}
  }
  node.frame(0,0)
  return node
}
