import * as T from 'three'
import {batch,disc,group,lathe,part,ring,smooth} from './parts'
import {study,envelope} from './model'
import {metal as M,finish} from './surfaces'

const brass=finish(0xd5a65a,.241,.879,1.331)
const inside=finish(0xba6937,.312,.905,.871)
const phosphate=finish(0x434149,.194,.93,.723)
const oil=finish(0x18434a,.12,.51)
function sleeve(d:number){
  const g=group()
  const positions:number[]=[],uv:number[]=[],idx:number[]=[]
  const count=9,sub=12,rows=48
  const groove=[.0,.0,.011,.042,.089,.111,.112,.112,.111,.079,.034,.007]
  const n=sub*count
  // Cut opposed herringbone grooves into the inside of each half-shell.
  for(let i=0;i<=n;i++)for(let j=0;j<=rows;j++){
    const t=j/rows
    const shift=(1-Math.abs(2*t-1))*.338
    const gate=smooth(0,.104,t)*(1-smooth(.896,1,t))
    const r=1.983+groove[i%sub]*gate
    const a=i*Math.PI/n+shift*Math.sin(i/n*Math.PI)
    positions.push(r*Math.sin(a),-r*Math.cos(a),(t-.5)*6.546)
    uv.push(i/n,t)
    const k=i*(rows+1)+j,l=k+rows+1
    if(j<rows&&i<n)idx.push(k,k+1,l,l,k+1,l+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  part(g,geometry,inside)
  const s=Math.PI
  lathe(g,brass,[[1.982,-3.268],[2.011,-3.386],[2.161,-3.48],[2.772,-3.48],[2.923,-3.317],
    [2.923,3.311],[2.778,3.48],[2.13,3.48],[2.002,3.397],[1.982,3.268]],0,0,0,112,s)
  for(const z of [-3.156,3.156])lathe(g,inside,[[2.911,z-.054],[2.939,z-.043],[2.939,z+.051],[2.911,z+.051]],0,0,0,112,s)
  for(const f of [-1,1]){
    const shape=new T.Shape()
    shape.moveTo(f*1.984,-3.281)
    for(const [r,z] of [[2.108,-3.468],[2.762,-3.468],[2.921,-3.308],[2.921,3.308],
      [2.762,3.468],[2.108,3.468],[1.984,3.281]])shape.lineTo(f*r,z)
    shape.closePath()
    const face=new T.ExtrudeGeometry(shape,{depth:.002,bevelEnabled:false})
    part(g,face,brass).quaternion.set(.5,.5,.5,.5)
  }
  g.rotation.z=d>0?0:Math.PI
  return batch(g)
}
function washer(r:number,a:number,h:number,m:T.Material){
  const g=group()
  lathe(g,m,[[r,-h*.41],[r,h*.41],[r-.051,h*.5],[a+.051,h*.5],[a,h*.42],[a,-h*.42],
    [a+.051,-h*.5],[r-.051,-h*.5],[r,-h*.41]],0,0,0,112)
  ring(g,M.ice,a+.118,.027,0,0,h*.5,84)
  return batch(g)
}
export function journal(id:string,magnetic=false){
  const node=study(id,'液动轴承')
  const core=group(node.body),left=sleeve(-1),right=sleeve(1)
  lathe(core,M.polish,[[0,-4.153],[1.44,-4.153],[1.764,-4.056],[1.889,-3.743],[1.889,-3.54],
    [1.656,-3.47],[1.656,-3.138],[1.889,-3.06],[1.889,3.226],[1.833,3.287],[1.669,3.287],
    [1.669,3.711],[1.907,3.711],[1.907,4.092],[1.814,4.207],[0,4.207]],0,0,0,136)
  ring(core,M.nickel,1.793,.032,0,0,4.201,92)
  ring(core,M.steel,1.512,.027,0,0,4.201,92)
  disc(core,M.steel,.257,.063,0,0,4.193,52)
  batch(core)
  const lip=washer(2.952,1.92,.433,phosphate),seal=washer(3.416,1.916,.441,oil)
  const seat=group(node.body)
  disc(seat,phosphate,3.226,.609,0,0,-.161,92,3.052)
  disc(seat,magnetic?M.nickel:inside,2.444,.271,0,0,.168,92)
  for(let i=0;i<4;i++)ring(seat,magnetic?M.steel:brass,1.16+i*.347,.037,0,0,.303,76)
  batch(seat)
  node.body.add(left,right,lip,seal)
  node.bounds=[envelope(core,[3.92,3.92,8.51],[0,0,0],true),envelope(lip,[5.97,5.97,.551],[0,0,0],true),
    envelope(seal,[6.91,6.91,.543],[0,0,0],true),envelope(seat,[6.571,6.571,.974],[0,0,0],true),
    ...[left,right].map(o=>envelope(o,[2.981,5.969,7.032],[1.487,0,0]))]
  node.frame=(t,portrait)=>{
    const a=smooth(.016,.638,t),b=smooth(.191,.924,t),c=smooth(.462,1,t)
    seat.position.z=-4.496-6.4*b-2.842*portrait*c
    lip.position.z=3.721+10.673*a+4.796*portrait*c
    seal.position.z=4.266+14.16*a+7.741*portrait*c
    core.position.z=8.33*b
    left.position.set(-5.191*b,0,-1.716*b)
    right.position.set(5.191*b,0,-1.716*b)
    left.rotation.z=Math.PI+1.024*c;right.rotation.z=-1.024*c
    return {az:-28-16*a+41*b*portrait,el:52+9*b+12*portrait*b,
      bank:16+21*a-portrait*(32+23*b),fill:.819+.062*b,exposure:1.007,tint:[.31,.135,.051]}
  }
  node.frame(0,0)
  return node
}
