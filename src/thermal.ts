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
    const len=side>0?39.98:23
    lathe(extension,copper,[[2.81,11.746],[2.72,11.76],[2.37,11.76],[2.37,len],[2.81,len],[2.81,11.746]])
    lathe(extension,oxidized,[[2.41,11.772],[1.91,11.772],[1.91,len],[2.44,len],[2.41,11.772]])
    disc(extension,M.black,2.44,.018,0,0,len-.056)
  }
  const pores=group(bed)
  sinter(pores)
  for(let i=0;i<4;i++){
    const g=i===2?middle:outside
    const v=row(i),y=(i-1.5)*6.36,z=7.76
    const path:Vec[]=[[-110,v,13.76],[-102,v,13.76],[-92,v*.914,13.76],
      [-83,y*1.24,12.32],[-71,y,9.71],[-60,y,9.71],[-31,y,9.71],
      [-17,y,9.91],[-8,y+(v-y)*.36,12.58],[9,v,13.81],[21,v,12.4],
      [37,v,z],[47,v,z],[59.24,v,z]]
    if(i!==2) path.push([85,v,z],[111,v,z])
    pipe(g,copper,path,2.83,124,32)
    if(i===2)pipe(g,copper,[[82.76,v,z],[104,v,z],[111,v,z]],2.83,14,36)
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
    outside.position.z=-27*k-73*smooth(.36,.76,t)
    outside.position.y=-34*smooth(.24,.93,t)
    outside.visible=t<.85
    const dz=11.3*a+35*smooth(.44,.87,t)
    lid.position.set(-.48*dz,.916*dz,0)
    pores.visible=t>.23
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
  const front=group(),rear=group()
  const n=78
  for(let i=0;i<n;i++){
    const y=(i-(n-1)/2)*1.128
    const left=113.26-6*smooth(34,44,Math.abs(y)),right=-6.7+.19*Math.abs(y)
    box(front,M.carbon,left+right,.37,8.58,(right-left)/2,y,15.22,.124)
    box(front,carbon,left+right,.63,.25,(right-left)/2,y,19.38,.088)
  }
  // Folded lips continue behind the four exhaust apertures at the bracket.
  for(let i=0;i<59;i++){
    const y=(i-29)*1.228
    box(front,M.carbon,7.94,.392,16.21,-117.16,y,22.85,.087)
    box(front,carbon,.45,.456,16.5,-121.03,y,22.85,.067)
  }
  for(const side of [1,-1]){
    box(front,M.graphite,7.9,73.4,.538,-117.16,0,22.82+side*8.17,.136)
  }
  for(const y of [-41.65,41.65]){
    box(front,M.smoke,95,2.79,.64,-55,y,10.86,.22)
    for(let j=0;j<12;j++)box(front,M.steel,.81,3.24,.57,-99+j*8,y,10.87,.13)
  }
  // Profile the folded fin edges individually so the openings have real depth.
  for(let i=0;i<76;i++){
    const x=6.2+i*1.414
    const half=Math.min(43.73,21+x*.72)
    const outline=new T.Shape()
    outline.moveTo(-19.52,-half)
    outline.lineTo(-19.52,half)
    for(let j=0;j<=26;j++){
      const y=half-2*half*j/26
      const bowl=Math.exp(-((x-70)**2+y*y)/780)
      const z=x>41?(-2.67+7.65*bowl):Math.max(3.1,7.76-.06*x)
      outline.lineTo(-z,y)
    }
    outline.closePath()
    const panel=plate(rear,carbon,outline,.329,x,0,0,.047,2,1)
    panel.rotation.y=Math.PI/2
    box(rear,M.graphite,.55,half*2,.25,x,0,19.47,.075)
    const height=Math.min(44.69,1.071*Math.max(0,(x-2.5)),44.72-.158*Math.max(0,x-104.8)**2)
    if(height>1.54){
      const lower=x<42?4.75:3.84
      box(rear,M.carbon,.376,height*2,lower+4.18,x,0,(lower-4.18)*.5,.129)
      box(rear,carbon,.486,height*2,.52,x,0,-4.012,.194)
    }
  }
  return [batch(front),batch(rear)]
}
export function cooler(){
  const node=study('cooler','散热模组')
  const [left,right]=fins()
  const base=coldShoe()
  node.body.add(left,right,base)
  const pipes=attach(node,tubes())
  node.branches[0].hitArea=[left,right,base]
  node.bounds=[envelope(left,[114,91,10],[-59,0,15]),envelope(right,[114,91,23],[61,0,8]),
    envelope(base,[126,75,8],[-46,0,6]),envelope(pipes,[228,73,11],[0,0,10])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.87,t),b=smooth(.21,1,t)
    left.position.set(-8*a,0,(67+53*portrait)*a)
    right.position.set(8*b,0,69*a+(11+53*portrait)*b)
    base.position.set(19*b,11*b,(-58-46*portrait)*a)
    base.rotation.x=2.19*smooth(.36,.94,t)
    return {az:-30-3*a+26*a*portrait,el:22+26*a,bank:1-20*a+portrait*(44-33*a),
      fill:.81+.04*a,tint:[.28*a,.1*a,-.045*a],exposure:.898}
  }
  return node
}
