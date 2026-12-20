import * as T from 'three'
import {batch,disc,group,lathe,orb,ring,smooth,tau} from './parts'
import {metal as M,finish} from './surfaces'
import {envelope,study} from './model'

const spring=finish(0x444546,.194,.943,.719)
const steel=finish(0xb4b5b0,.179,.977,.85)
const race=finish(0x77787a,.235,.942,1.11)
const brass=finish(0xdba057,.237,.922,.55)
const polish=finish(0xc1c1bd,.111,.993,.25)
const oxide=finish(0x483121,.401,.84,.61)
const count=12,track=3.844,radius=.741

function races(){
  const inner=group(),outer=group()
  // Radial grooves share a centre with the track of the balls. The
  // concave sections are swept into the inside and outside races.
  const a=[[2.161,-1.383],[2.801,-1.383],[3.075,-1.327],[3.217,-1.171],[3.217,-.473]]
  const b=[[5.496,1.176],[5.328,1.364],[4.789,1.364],[4.526,1.226],[4.45,1.058],[4.45,.498]]
  for(let i=0;i<=25;i++){
    const u=(i/25-.5)*1.241
    const r=(radius+.036)*Math.cos(u),z=(radius+.036)*Math.sin(u)
    a.push([track-r,z]);b.push([track+r,-z])
  }
  a.push([3.212,.557],[3.212,1.041],[3.082,1.255],[2.896,1.369],[2.152,1.369],
    [1.978,1.224],[1.978,-1.208],a[0])
  b.push([4.45,-1.029],[4.66,-1.299],[4.863,-1.378],[5.34,-1.378],
    [5.51,-1.212],[5.51,1.165],b[0])
  lathe(inner,steel,a,0,0,0,156)
  lathe(outer,race,b,0,0,0,180)
  for(const d of [-1,1]){
    for(const r of [2.21,2.91])ring(inner,r<2.5?M.steel:M.nickel,r,.032,0,0,d*1.366,124)
    for(const r of [4.894,5.261])ring(outer,r>5?M.steel:M.polish,r,.032,0,0,d*1.366,144)
    for(let j=0;j<6;j++){
      ring(outer,spring,4.965+j*.044,.008,0,0,d*1.374,132)
      ring(inner,race,2.346+j*.083,.013,0,0,d*1.372,112)
    }
    ring(outer,M.nickel,5.493,.037,0,0,d*.941,144)
  }
  return [batch(inner),batch(outer)]
}
function cageHalf(sign:number){
  const g=group()
  // Stamp a ribbon around the pockets. Each end of the ribbon falls to a
  // flat section midway between two balls, where the halves are riveted.
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[]
  const samples=count*48
  for(let i=0;i<=samples;i++){
    const a=tau*i/samples
    const dz=track*Math.sin(a-(Math.round(i/48)*tau/count))
    const arch=Math.sqrt(Math.max(.001,.798**2-dz**2))
    const y=.024+Math.max(.044,arch)
    for(const [w,z] of [[-.338,0],[.338,0],[.338,.093],[-.338,.093]]){
      positions.push((track+w)*Math.cos(a),(track+w)*Math.sin(a),sign*(y+z))
      normals.push(0,0,0);uv.push(i/samples,w)
    }
    if(i<samples)for(let j=0;j<4;j++){
      const k=4*i+j,l=i*4+(j+1)%4
      if(sign>0)indices.push(k,k+4,l,l,k+4,l+4)
      else indices.push(k,l,k+4,l,l+4,k+4)
    }
  }
  const skin=new T.BufferGeometry()
  skin.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  skin.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  skin.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  skin.setIndex(indices);skin.computeVertexNormals()
  const ribbon=new T.Mesh(skin,brass)
  ribbon.castShadow=ribbon.receiveShadow=true
  g.add(ribbon)
  for(let j=0;j<count;j++){
    const a=tau*(j+.5)/count,x=track*Math.cos(a),y=track*Math.sin(a)
    disc(g,brass,.249,.239,x,y,sign*.123,24)
    disc(g,oxide,.157,.13,x,y,sign*.21,22)
    const pin=orb(g,M.gold,.139,x,y,.269*sign,20)
    pin.scale.z=.382
  }
  return batch(g)
}
function shield(){
  const g=group()
  lathe(g,spring,[[3.138,1.012],[3.387,1.012],[3.496,1.081],[4.128,1.081],
    [4.219,1.021],[4.572,1.021],[4.685,1.162],[4.525,1.248],[4.28,1.243],[4.173,1.175],
    [3.519,1.175],[3.421,1.252],[3.136,1.258],[3.138,1.012]],0,0,0,160)
  ring(g,M.nickel,3.317,.042,0,0,1.238,136)
  ring(g,M.obsidian,4.421,.054,0,0,1.231,152)
  ring(g,race,3.845,.021,0,0,1.173,144)
  return batch(g)
}
export function bearing(id:string){
  const node=study(id,'滚珠轴承')
  const [inner,outer]=races()
  const balls=group()
  for(let i=0;i<count;i++){
    const a=i*tau/count
    orb(balls,polish,radius,track*Math.cos(a),track*Math.sin(a),0,52)
  }
  batch(balls)
  const retain=cageHalf(1),base=cageHalf(-1),cover=shield(),lower=shield()
  lower.rotation.x=Math.PI
  node.body.add(inner,outer,balls,retain,base,cover,lower)
  node.bounds=[envelope(inner,[6.44,6.44,2.82],[0,0,0],true),
    envelope(outer,[11.1,11.1,2.82],[0,0,0],true),
    envelope(balls,[9.214,9.214,1.56],[0,0,0],true),
    ...[retain,base].map(o=>envelope(o,[8.41,8.41,1.91],[0,0,0],true)),
    ...[cover,lower].map(o=>envelope(o,[9.43,9.43,.38],[0,0,1.131],true))]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.531,t),b=smooth(.138,.831,t),c=smooth(.35,.993,t)
    const expansion=1+.56*portrait
    for(const [i,g] of [lower,cover].entries()){
      const d=i?1:-1
      g.position.z=d*(4.31*a+3.81*b+5.03*c)*expansion
      g.rotation.y=d>0?-.205*c:.128*c
    }
    outer.position.z=-(6.701*b+1.33*c)*expansion
    inner.position.z=(5.913*b+2.09*c)*expansion
    inner.rotation.z=(a+b)*.917
    retain.rotation.z=base.rotation.z=balls.rotation.z=.398*(a+b)
    retain.position.z=c*3.61*expansion
    base.position.z=-c*3.54*expansion
    return {az:-29-33*b+48*portrait*b,el:16+11*a+39*portrait*b,bank:8-13*b+8*portrait*b,
      fill:.806+.029*b,exposure:.882,tint:[.095,.089,.12]}
  }
  return node
}
