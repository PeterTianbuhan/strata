import * as T from 'three'
import {batch,box,circle,disc,group,lathe,plate,rectangle,ring,smooth,tau,type Parent} from './parts'
import {metal as M,finish} from './surfaces'
import {envelope,study} from './model'
import {bevel,darkJade,jade,powder,rubber,timber} from './wood'
import {screw} from './fasteners'

const satin=finish(0xb3c9b3,.258,.692,.617)
const contact=finish(0xcca458,.294,.83,.289)
const socket=finish(0x19191d,.501,.309,.95)
const board=finish(0x121f1f,.438,.36,.634)
const index=-55.42,usbA=-35.902,usbC=-24.08,h=3.548

// The small flush inlay on the button and the two bevels on the side foot.
export function crest(p:Parent,x:number,y:number,z:number,size:number,mat:T.Material){
  const badge=group(p,x,y,z)
  for(const d of [-1,1]){
    const s=new T.Shape()
    s.moveTo(-3.07,1.39)
    s.lineTo(2.97,4.73);s.lineTo(2.97,2.11);s.lineTo(-1.57,-.408)
    s.quadraticCurveTo(-2.36,-.88,-2.71,-1.38)
    s.lineTo(-3.07,-.961)
    s.closePath()
    const q=plate(badge,mat,s,.217,0,d===1?0:-4.474,0,.039,6)
    if(d===-1)q.scale.x=.708
  }
  badge.scale.setScalar(size)
}

function slab(){
  const g=group()
  const s=rectangle(151.981,51.93,2.94)
  s.holes.push(circle(10.266,index,h),rectangle(6.726,14.71,.63,usbA,h),rectangle(4.36,9.97,2.17,usbC,h))
  plate(g,timber,s,8.041,0,0,0,.361,22,4)
  const stop=rectangle(150.06,49.74,2.06)
  stop.holes.push(rectangle(54,29,2,-41.1,h))
  plate(g,darkJade,stop,1.05,0,0,-4.655,.324)
  for(const x of [-68.71,2.78,67.64]){
    for(const y of [-17.93,18.29]){
      const anchor=group(g,x,y,-5.244)
      anchor.rotation.y=Math.PI
      lathe(anchor,M.bronze,[[1.28,-.48],[2.67,-.48],[2.67,.721],[2.456,.968],[1.36,.968],[1.28,-.48]],0,0,0,28)
      screw(anchor,0,0,1.1,.822)
    }
  }
  return batch(g)
}
function power(){
  const g=group()
  lathe(g,jade,[[0,-2.93],[8.897,-2.93],[9.29,-2.64],[9.511,-2.32],[9.511,3.379],
    [9.47,3.48],[9.151,3.842],[9.08,3.872],[0,3.872]],0,0,0,136)
  ring(g,bevel,9.332,.094,0,0,3.642,116)
  crest(g,0,.307,3.89,.78,satin)
  disc(g,rubber,10.536,1.248,0,0,-4.874,108)
  disc(g,M.steel,6.882,1.698,0,0,-5.3,88)
  disc(g,M.smoke,3.719,.642,0,0,-6.131,64)
  for(let j=0;j<27;j++){
    const x=group(g)
    x.rotation.z=j*tau/27
    box(x,darkJade,.611,.176,1.322,8.48,0,-3.516,.072)
  }
  return batch(g)
}
function socketBody(typeA:boolean){
  const g=group(),width=typeA?5.886:3.439,height=typeA?13.925:9.107
  const r=typeA?.46:width/2-.093,thickness=typeA?.363:.297
  const z=typeA?2.977:3.224,depth=typeA?13.71:10.29
  const side=rectangle(width,height,r)
  side.holes.push(rectangle(width-2*thickness,height-2*thickness,r-thickness))
  plate(g,M.nickel,side,depth,0,0,z-depth*.5,.082,12)
  const insulator=rectangle(width-.61,height-.61,r-.295)
  insulator.holes.push(rectangle(width-1.02,height-1.036,Math.max(.16,r-.506)))
  plate(g,socket,insulator,depth-.2,0,0,z-depth*.5-.047,.048,10)
  box(g,powder,width-.34,height-.34,1.73,0,0,z-depth+.17,.35)
  const tongue=typeA?.786:.0,n=typeA?9:12
  box(g,typeA?M.obsidian:M.soft,typeA?1.41:.705,typeA?10.53:6.728,typeA?10.382:7.412,
    tongue,0,typeA?-3.718:-1.766,.162,2)
  for(let i=0;i<n;i++){
    const step=typeA?1.094:.485,y=(i-(n-1)*.5)*step
    for(const d of typeA?[-1]:[-1,1]){
      box(g,contact,.078,typeA?.692:.224,typeA?4.96:3.23,
        tongue+(typeA?.707:.353)*d,y,typeA?-.868-(i%2)*3.18:.079,.031)
    }
    const tail=group(g,0,y,-10.94)
    box(tail,contact,.412,typeA?.436:.242,2.535,.842,0,.12,.066)
    box(tail,M.solder,1.011,typeA?.534:.286,.457,.806,0,-.732,.048)
  }
  for(const d of [-1,1])for(const b of [-1,1]){
    box(g,M.pewter,.128,1.361,4.743,d*(width-.03)*.5,b*height*.267,-2.807,.062)
    box(g,powder,.102,.878,3.189,d*(width+.061)*.5,b*height*.267,-2.807,.045)
  }
  return batch(g)
}
function daughter(){
  const g=group(),s=rectangle(52.677,26.927,1.793)
  const posts=[[21.758,9.983],[-21.758,9.983],[21.758,-9.983],[-21.758,-9.983]]
  for(const [x,y] of posts){
    s.holes.push(circle(1.286,x,y))
    lathe(g,M.gold,[[1.14,-.925],[2.359,-.925],[2.359,.987],[1.14,.987],[1.14,-.925]],x,y,0,32)
    screw(g,x,y,-1.097,.78).rotation.y=Math.PI
  }
  plate(g,board,s,1.655,0,0,0,.064,8)
  const key=group(g,index+42,0,1.21)
  box(key,M.steel,8.648,8.712,1.363,0,0,.487,.331)
  box(key,rubber,7.536,7.517,1.593,0,0,.852,.74)
  disc(key,M.graphite,3.148,.61,0,0,1.94,52)
  disc(key,bevel,2.327,2.316,0,0,3.32,48)
  for(const x of [-12,-4,11]){
    box(g,socket,6.111,12.706,4.352,x-.26,0,-2.844,.427)
    for(let i=0;i<7;i++)for(const d of [-1,1]){
      box(g,M.nickel,2.23,.681,.294,x+d*2.949,(i-3)*1.558,-1.01,.062)
    }
  }
  for(let j=0;j<15;j++){
    const x=(j-7)*2.116
    for(const y of [-9.6,9.6]){
      box(g,M.solder,1.143,2.076,.658,x,y,.987,.117)
      box(g,j%3?M.ceramic:M.bronze,1.195,1.327,.722,x,y,1.041,.057)
      box(g,M.gold,1.174,.446,.077,x,y,-.832)
    }
  }
  return batch(g)
}
export function fascia(){
  const node=study('fascia','胡桃木面板')
  const plank=slab(),push=power(),typeA=socketBody(true),typeC=socketBody(false),pcb=daughter()
  node.body.add(plank,push,typeA,typeC,pcb)
  node.bounds=[envelope(plank,[153,53,11],[0,0,-1]),
    envelope(push,[21,21,10],[0,0,-1],true),envelope(typeA,[6,14,16],[0,0,-4]),
    envelope(typeC,[4,10,15],[0,0,-4]),envelope(pcb,[53,27,11])]
  node.frame=(t,portrait)=>{
    const a=smooth(.009,.88,t),b=smooth(.181,1,t),c=smooth(.492,.98,t)
    pcb.position.set(-42+35*b,h+7.13*b,-11.908-b*(56+67*portrait))
    push.position.set(index+11.11*c,h,49*a+(11+76*portrait)*b)
    push.rotation.x=-.458*c
    push.rotation.y=-.287*c
    typeA.position.set(usbA+24*c,h,b*(44.11+68*portrait))
    typeA.rotation.y=-.47*c
    typeA.rotation.x=-.44*c
    typeC.position.set(usbC+45*c,h,b*(61.1+74*portrait))
    typeC.rotation.y=-.478*c
    typeC.rotation.x=-.58*c
    return {az:-31-6*a+33*portrait*a,el:13+33*a+19*portrait*b,bank:2-22*b+portrait*(62-48*b),
      fill:.833+.037*b,exposure:1.053,diffuse:1,tint:[.58,.17,-.04]}
  }
  node.frame(0,0)
  return node
}
