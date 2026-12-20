import * as T from 'three'
import {batch,box,disc,group,lathe,orb,pipe,plate,random,smooth,tau,type Parent,type Vec} from './parts'
import {metal as M,finish} from './surfaces'
import {study,envelope,attach} from './model'
import {screw} from './fasteners'
import {thermalPrint} from './silicon'
import {chipX,memorySites,mounts} from './boardPaint'

const reclaimed=finish(0x935332,.475,.86,.63)
const oxidized=finish(0x613216,.654,.76,.72)
const copper=finish(0xe6955b,.223,.96,.81)
const carbon=finish(0x323539,.34,.77,.71)
const pad=finish(0x959794,.64,.095,.46)
const row=(i:number)=>[-32.5,-11.25,11.25,32.5][i]
const wickRadius=1.92
function coldShoe(){
  const g=group()
  box(g,M.bronze,76.28,74.16,1.58,chipX,1.05,6.23,.64,2)
  box(g,copper,43.3,43.3,1.53,chipX,0,4.827,.37,2)
  g.add(thermalPrint(true))
  for(const [x,y] of memorySites){
    const top=y>20
    box(g,pad,top?14:12.2,top?12.3:14,2.82,x,y,3.915,.25)
    box(g,M.steel,top?14:12.2,top?12.3:14,.33,x,y,5.35,.078)
  }
  for(const d of [-1,1]){
    box(g,M.smoke,d<0?29:17,71.4,1.49,chipX+d*(d<0?51.7:46.31),0,8.17,.58)
    box(g,pad,8.21,68.2,1.22,d<0?-87.4:-3.16,0,6.81,.28)
    for(const s of [-1,1]){
      box(g,M.nickel,21.2,4.36,1.16,chipX+d*39,s*33.31,8.42,.37)
      screw(g,chipX+d*45.41,s*33.32,9.14,.61,2.05)
    }
  }
  for(const [x,y] of mounts.slice(0,4)){
    disc(g,M.steel,3.09,3.73,x,y,5.19,32)
    screw(g,x,y,7.46,1.13,4.86)
  }
  return batch(g)
}
function sinter(p:Parent){
  // These grains are visible only in the last few centimetres of the tour.
  // Share one hull across the entire wick.
  const rnd=random(2521)
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),reclaimed,13000)
  mesh.castShadow=mesh.receiveShadow=true
  const o=new T.Object3D()
  for(let i=0;i<mesh.count;i++){
    const a=.05+rnd()*(tau-2.51),r=wickRadius+.024*rnd()
    const v=.042+.074*rnd()
    o.position.set(Math.sin(a)*r,-Math.cos(a)*r,(rnd()-.5)*23.2)
    o.rotation.set(rnd()*4,rnd()*5,rnd()*6)
    o.scale.set(v,v*.893,v*.875)
    o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix)
    mesh.setColorAt(i,new T.Color().setScalar(.56+rnd()*.62))
  }
  p.add(mesh)
  const drops=group(p)
  const water=new T.MeshPhysicalMaterial({color:0x485354,metalness:.59,roughness:.073,clearcoat:1,clearcoatRoughness:.044})
  for(let i=0;i<67;i++){
    const a=1.5+rnd()*1.54,r=wickRadius-.064
    const size=.038+Math.pow(rnd(),4)*.223
    const drop=orb(drops,water,size,Math.sin(a)*r,-Math.cos(a)*r,(rnd()-.5)*19.7,14)
    drop.rotation.z=a
    drop.scale.set(1,.76,1.14+rnd()*.26)
  }
  batch(drops)
}
function shellSection(p:Parent,angle:number) {
  const h=11.76
  lathe(p,copper,[[2.4,-h],[2.78,-h],[2.83,-h+.072],[2.83,h-.072],
    [2.78,h],[2.41,h],[2.4,h-.055],[2.4,-h]],0,0,0,106,angle)
  lathe(p,oxidized,[[1.92,-h],[2.44,-h],[2.44,h],[1.92,h],[1.92,-h]],0,0,0,106,angle)
  for(const phi of [0,angle]){
    const lip=group(p)
    lip.rotation.z=phi
    box(lip,M.copper,.038,.391,2*h,0,-2.613,0,.015)
    box(lip,reclaimed,.051,.52,2*h,0,-2.18,0,.023)
  }
}
// Both stamped jaws and the tube meshes are made from the same splines.
// The uppermost tube bends around the power receptacle before fanning out.
function route(i:number):Vec[]{
  const v=row(i),y=(i-1.5)*6.36,z=7.76
  const lead:Vec[]=[[-110,v,13.76],[-102,v,13.76],[-92,v*.914,13.76],
    [-83,y*1.24,12.32],[-71,y,9.71],[-60,y,9.71],[-31,y,9.71],
    [-17,y,9.91],[-8,y+(v-y)*.36,12.58]]
  if(i===3)lead.push([9,20.71,13.81],[21,20.34,12.4],[37,20.41,z],[47,21.8,z],[64,v,z],[85,v,z],[111,v,z])
  else lead.push([9,v,13.81],[21,v,12.4],[37,v,z],[47,v,z],[59.24,v,z])
  if(i===2)lead.pop()
  if(i<2)lead.push([85,v,z],[111,v,z])
  return lead
}
const curves=[0,1,2,3].map(i=>new T.CatmullRomCurve3(route(i).map(p=>new T.Vector3(...p))))
function profiles(x:number){
  return curves.map((curve,i)=>{
    if(i===2&&x>47)return {y:row(i),z:7.76,sy:0,sz:0}
    let l=0,r=1
    for(let k=0;k<17;k++){
      const u=(l+r)*.5
      if(curve.getPoint(u).x<x)l=u
      else r=u
    }
    const {y,z}=curve.getPoint(l),axis=curve.getTangent(l)
    return {y,z,sy:axis.y/axis.x,sz:axis.z/axis.x}
  })
}
function tubes(){
  const node=study('pipe','热管')
  const outside=group(node.body)
  const middle=group(node.body)
  const cut=group(middle,71,row(2),7.76)
  cut.rotation.y=tau/4
  const bed=group(cut),lid=group(cut)
  const length=tau-2.51
  const sweep=-.84
  bed.rotation.z=sweep
  lid.rotation.z=sweep+length
  shellSection(bed,length)
  shellSection(lid,2.51)
  batch(bed);batch(lid)
  for(const side of [1,-1]){
    const extension=group(cut)
    if(side<0)extension.rotation.y=Math.PI
    const len=side>0?40:24
    lathe(extension,copper,[[2.37,11.76],[2.72,11.76],[2.83,11.79],[2.83,len],[2.38,len],[2.37,11.76]])
    lathe(extension,oxidized,[[1.91,11.762],[2.41,11.762],[2.41,len],[1.91,len],[1.91,11.762]])
    disc(extension,M.black,2.44,.018,0,0,len-.056)
  }
  const pores=group(bed)
  sinter(pores)
  for(let i=0;i<4;i++){
    const g=i===2?middle:outside
    const v=row(i),z=7.76
    pipe(g,copper,route(i),2.83,162,32)
    for(const side of [-1,1]){
      const x=side===1?111:-110
      const tip=group(g,x,v,side===1?z:13.76)
      tip.rotation.y=side*tau/4
      disc(tip,reclaimed,.99,2.44,0,0,1.22,36,2.83)
      disc(tip,M.copper,1.03,1.21,0,0,2.61,36)
    }
  }
  batch(outside)
  const window=group(node.body)
  node.bounds=[envelope(window,[1,1,1])]
  node.frame=(t,portrait)=>{
    const s=smooth(.0,.84,t),a=smooth(.21,.966,t)
    const k=smooth(0,.35,t)
    // Keep the neighbouring pipes moving away through the far plane.
    // A fixed cut is visible when the viewer rotates behind the section.
    outside.position.z=-27*k-73*smooth(.36,.76,t)-436*smooth(.568,.998,t)
    outside.position.y=-34*smooth(.24,.93,t)
    const dz=11.3*a+35*smooth(.44,.87,t)
    lid.position.set(-.866*dz,.5*dz,0)
    pores.visible=t>.186
    window.position.set(71*s+3.1*s*(1-s),11.25*s,10.63-2.87*s)
    const rest=Math.exp(Math.log(222)*(1-s)+Math.log(20.65)*s)
    window.scale.set(rest,rest*.287+4,rest*.042+6.32)
    return {az:-20-13*s,el:36-9*s,bank:-2+6*s+portrait*(44+12*s),fill:.84+.13*s,
      tint:[.76*s,.08*s,-.35*s],exposure:.87-.203*s}
  }
  return node
}

// The I/O-side fins run along the card. At the far end the fins turn through
// ninety degrees, and the reverse edge is scooped toward the rotor axis.
function fins(){
  const front=group(),rear=group(),shoe=group()
  // At each section a tilted round tube makes an ellipse in the plane of the
  // fin. Its two halves fit the upper and lower openings of the stamped leaves.
  const radius=2.916
  function height(y:number,section:ReturnType<typeof profiles>){
    let lower=10.478
    for(const q of section){
      const dy=y-q.y,k=1+q.sy*q.sy,u=radius*radius-dy*dy/k
      if(u<0)continue
      lower=Math.max(lower,q.z+dy*q.sy*q.sz/k+Math.sqrt(u*(1+q.sz*q.sz/k)))
    }
    return lower
  }
  const track=Array.from({length:126},(_,i)=>{
    const x=-110.27+i*.882
    return {x,section:profiles(x)}
  })
  const n=78
  for(let i=0;i<n;i++){
    const y=(i-(n-1)/2)*1.128
    const exhaust=Math.abs(y)<36.5
    const left=exhaust?-121.24:-112.21+6*smooth(36,44,Math.abs(y)),right=-5.23+.106*Math.abs(y)
    const fin=new T.Shape()
    fin.moveTo(right,19.51)
    if(exhaust){
      fin.lineTo(-112.7,19.51)
      fin.lineTo(-113.46,20.23)
      fin.lineTo(-113.46,30.807)
      fin.lineTo(-114,31.188)
      fin.lineTo(left,31.188)
      fin.lineTo(left,14.53)
      fin.lineTo(-114.38,14.53)
      fin.lineTo(-113.78,13.81)
      fin.lineTo(-113.78,10.63)
      box(front,carbon,.45,.565,16.54,-121.171,y,22.846,.079)
      box(front,carbon,7.808,.566,.213,-117.371,y,31.139,.068)
    }else{
      fin.lineTo(left,19.51)
      fin.lineTo(left,10.59)
    }
    let h=10.54
    for(const {x,section} of track){
      if(x<Math.max(-113,left+.138)||x>=right-.078)continue
      h=height(y,section)
      fin.lineTo(x,h)
    }
    fin.lineTo(right,h);fin.closePath()
    plate(front,M.carbon,fin,.351,0,y,0,0,2).rotation.x=Math.PI/2
    const l=exhaust?-113.1:left
    box(front,carbon,right-l,.587,.247,(right+l)/2,y,19.451,.088)
  }
  for(const side of [1,-1]){
    box(front,M.graphite,7.9,73.4,.472,-117.16,0,22.846+side*8.39,.133)
  }
  for(const y of [-41.65,41.65]){
    box(front,M.smoke,95,2.79,.64,-55,y,10.57,.22)
    for(let j=0;j<12;j++)box(front,M.steel,.81,3.24,.57,-99+j*8,y,10.55,.13)
  }
  for(let i=0;i<76;i++){
    const x=6.2+i*1.414
    const lo=-Math.min(43.73,35+x*.61)
    const hi=43.73-19.06*smooth(7.5,16,x)*(1-smooth(45,58,x))
    const section=profiles(x)
    for(const sign of [1,-1]){
      const outline=new T.Shape()
      outline.moveTo(-(section[0].z+.117*sign),lo)
      for(const q of section){
        const k=1+q.sy*q.sy
        const yr=radius*Math.sqrt(k)
        for(let j=0;j<=15;j++){
          const a=Math.PI*j/15,dy=-yr*Math.cos(a)
          const z=q.z+dy*q.sy*q.sz/k+sign*(.117+Math.sin(a)*radius*Math.sqrt(1+q.sz*q.sz/k))
          outline.lineTo(-z,q.y+dy)
        }
      }
      outline.lineTo(-(section[3].z+.117*sign),hi)
      if(sign===1){
        outline.lineTo(-19.52,hi)
        outline.lineTo(-19.52,lo)
        box(rear,M.graphite,.573,hi-lo,.26,x,(lo+hi)*.5,19.47,.072)
      }else{
        const lip=Math.min(44.14,x-2.43,44.72-.167*Math.max(0,x-104.8)**2)
        const cap=Math.min(hi,lip),foot=Math.max(lo,-lip)
        if(cap<hi-.01){
          outline.lineTo(-4.43,hi)
          outline.lineTo(-4.43,cap+.02)
        }
        outline.lineTo(4.174,cap)
        outline.lineTo(4.174,foot)
        if(foot>lo+.01){
          outline.lineTo(-4.43,foot-.02)
          outline.lineTo(-4.43,lo)
        }
        box(shoe,carbon,.522,cap-foot,.325,x,(cap+foot)*.5,-4.044,.128)
      }
      outline.closePath()
      plate(sign===1?rear:shoe,carbon,outline,.347,x,0,0,0,2).rotation.y=Math.PI/2
    }
  }
  return [batch(front),batch(rear),batch(shoe)]
}
export function cooler(){
  const node=study('cooler','散热模组')
  const [left,right,lower]=fins()
  const base=coldShoe()
  node.body.add(left,right,base,lower)
  const pipes=attach(node,tubes())
  node.branches[0].hitArea=[left,right,base,lower]
  node.bounds=[envelope(left,[119,91,21],[-62,0,20]),envelope(right,[114,91,13],[61,0,13]),
    envelope(lower,[114,91,18],[61,0,4]),
    envelope(base,[126,75,8],[-46,0,6]),envelope(pipes,[228,73,11],[0,0,10])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.87,t),b=smooth(.21,1,t)
    const lift=smooth(.11,.96,t)
    left.position.set(-7*b,0,(64+104*portrait)*a)
    right.position.set(7*b,0,65*a+(4+104*portrait)*b)
    lower.position.set(6*b,0,-(63+112*portrait)*lift)
    base.position.set(-12*b,1.8*b,-(73+111*portrait)*a)
    base.rotation.x=2.19*smooth(.36,.94,t)
    return {az:-30-3*a+26*a*portrait,el:22+26*a,bank:1-20*a+portrait*(44-33*a),
      fill:.81+.04*a,tint:[.28*a,.1*a,-.045*a],exposure:.898}
  }
  return node
}
