import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,circle,disc,group,lathe,pipe,plate,rectangle,smooth,tau,type Vec} from './parts'
import {metal as M,finish} from './surfaces'
import {screw} from './fasteners'
import {radiator,bladeX,bladeZ} from './radiator'
import {circulator} from './circulator'
import {cpuFan} from './connector'
import {cpuX,cpuY,seat,lidTop} from './am5'

export const datum=seat+lidTop+.047
const nickel=finish(0xb6b6b1,.289,.941,.821)
const rubber=finish(0x5c5b59,.643,.069,.673)
const shroud=finish(0x171619,.581,.192,.685)
function saddle(d:number){
  const g=group()
  const s=new T.Shape()
  s.moveTo(-49.061,25.34);s.lineTo(-46.681,22.724);s.lineTo(-40.241,22.724)
  s.lineTo(-28.356,29.713);s.lineTo(28.356,29.713)
  s.lineTo(40.241,22.724);s.lineTo(46.681,22.724);s.lineTo(49.061,25.34)
  s.lineTo(49.061,31.337);s.lineTo(32.334,41.946);s.lineTo(5.761,42.223)
  s.lineTo(3.764,44.283);s.lineTo(-3.764,44.283);s.lineTo(-5.761,42.223)
  s.lineTo(-32.334,41.946);s.lineTo(-49.061,31.337);s.closePath()
  for(const x of [-45,45])s.holes.push(circle(2.257,x,27))
  for(const x of [-19.811,19.811])s.holes.push(rectangle(21.267,5.198,2.597,x,35.311))
  s.holes.push(circle(2.122,0,39.041))
  plate(g,M.pewter,s,1.638,0,0,.666,.141,8)
  lathe(g,nickel,[[1.849,-.417],[2.172,-.417],[2.172,1.821],[3.198,1.821],[3.198,5.192],
    [2.942,5.334],[1.849,5.334],[1.849,-.417]],0,39.041,0,44)
  for(const x of [-45,45]){
    disc(g,rubber,3.423,8.791,x,27,-4.442,38)
    disc(g,M.steel,1.79,11.622,x,27,-3.297,24)
    disc(g,nickel,3.496,.618,x,27,1.647,34)
    screw(g,x,27,2.352,1.193)
  }
  batch(g)
  g.rotation.z=d===1?0:tau/2
  return g
}

function clip(d:number){
  const g=group()
  const a=bladeX
  const points:Vec[]=[
    [-52.478,52.49,4.661],[-52.478,52.49,-7.391],[-52.65,53.031,-8.671],[-52.625,60.327,-8.518],
    [-51.971,61.623,-7.943],[-51.698,62.114,-4.937],[-50.194,63.018,-3.671],
    [-30.271,64.626,5.451],[-28.377,64.72,7.877],[-28.041,64.824,11.738],
    [-26.814,64.836,12.876],[-16.763,64.83,13.89],[-15.614,64.544,15.297],
    [-14.487,63.228,24.823],[-13.552,62.312,25.873],[-6.769,62.268,26.387],
    [-5.278,62.317,28.211],[-4.144,64.726,31.97],[-2.971,64.742,32.678]
  ]
  const full=[...points,...[...points].reverse().map(([x,y,z])=>[-x,y,z] as Vec)]
  pipe(g,M.polish,full.map(([x,y,z])=>[a+x,d*y,z+bladeZ]),.638,222,11)
  return batch(g)
}
function lead(){
  const g=group()
  const x=cpuFan[0]-cpuX,y=cpuFan[1]-cpuY,z=cpuFan[2]-datum
  const path:Vec[]=[[62.412,49.738,48.836],[64.42,51.253,47.471],
    [66.751,55.513,38.071],[67.144,62.491,33.231],[59.179,70.793,32.674],
    [38.764,71.436,32.417],[21.741,70.137,31.774],[15.254,69.312,27.517],[x,y,18.217]]
  pipe(g,shroud,path,1.713,64,13)
  for(const d of [-1,1]){
    for(let i=0;i<2;i++){
      const u=x+(i?3.777:1.283)*d
      pipe(g,shroud,[[x+d*.75,y+.47-i*.916,18.949],[x+d*.75,y+.74-i*1.422,16.817],
        [u,y+.22,12.583],[u,y,7.673]],.618,22,9)
      box(g,M.carbon,2.194,3.113,4.434,u,y,7.452,.322)
    }
  }
  box(g,M.soft,10.699,4.114,10.169,x,y,z+7.824,.477)
  for(const d of [-1,1])box(g,M.graphite,1.671,1.673,6.241,x+d*4.277,y+2.4,z+7.245,.331)
  return batch(g)
}

export function air(){
  const node=study('air','NH-L12Sx77')
  const sink=attach(node,radiator()),fan=attach(node,circulator())
  const brackets=[saddle(-1),saddle(1)],clips=[clip(-1),clip(1)]
  const cable=lead()
  node.body.add(...brackets,...clips,cable)
  node.bounds=[envelope(sink,[131.831,127.611,26.23],[4.832,0,64.012]),
    envelope(sink,[113.922,97.435,52.742],[-5.11,0,26.371]),
    envelope(fan,[120,120,15.821]),envelope(cable,[60.234,27.417,56.887],[38.121,61.721,21.841]),
    ...brackets.map(o=>envelope(o,[98.36,22.2,14.422],[0,33.61,-1.698])),
    ...clips.map((o,i)=>envelope(o,[107.14,14.73,43],[bladeX,(i?1:-1)*58.576,54.681]))]
  const tilt=new T.Quaternion()
  const start=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),tau/2)
  const rest=new T.Quaternion().setFromEuler(new T.Euler(-.453,.244,-.041))
  const moveFan=new T.Vector3(),plug=new T.Vector3(bladeX,0,bladeZ)
  node.frame=(t,portrait)=>{
    const a=smooth(.015,.44,t),b=smooth(.159,.772,t),c=smooth(.388,.994,t)
    const pull=smooth(.222,.79,t)
    sink.position.set(-62*b,-7*c,19.12*b)
    for(const [i,o] of clips.entries()){
      const d=i?1:-1
      const release=smooth(.009,.218,t)
      o.position.set(-68*b,(d<0?73.39:48.39)*d*a+3*c,-16.92*release-4.611*b)
      o.rotation.x=.202*d*a
    }
    brackets.forEach((o,i)=>{
      const d=i?1:-1
      o.position.set(16.173*b+42*d*c,3.661*d*c+33.716*b,-36.83*b-12.711*c)
      o.rotation.x=-.313*c
    })
    moveFan.set(bladeX+118.231*pull,-17.517*c,bladeZ-11.416*b)
    tilt.copy(start).slerp(rest,smooth(.682,1,t))
    fan.position.copy(moveFan);fan.quaternion.copy(tilt)
    cable.quaternion.copy(tilt).multiply(start.clone().invert())
    cable.position.copy(plug).multiplyScalar(-1).applyQuaternion(cable.quaternion).add(moveFan)
    return {az:41-14*a-9*b,el:41+13*a-25*c,bank:-4+12*b+portrait*(32+40*c),
      fill:.875+.02*a,exposure:1.019,diffuse:.36,tint:[.21,.13,.061]}
  }
  node.frame(0,0)
  return node
}
