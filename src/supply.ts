import {attach,envelope,study} from './model'
import {group,box,disc,batch,smooth,tau} from './parts'
import {finish,metal as M} from './surfaces'
import {circulator} from './circulator'
import {converter} from './converter'
import {canopy,tray,output,daughter,input,portLevel,portDepth} from './sfx-panel'

function modular(){
  const node=study('distributor','Type-5')
  const face=output(),pcb=daughter(),caps=group()
  const sleeve=finish(0x756568,.466,.627,1.6)
  for(let i=0;i<8;i++){
    const x=8.371+i*5.929
    disc(caps,M.pewter,2.674,6.581,x,-12.734,-4.274,30)
    disc(caps,M.solder,2.573,.42,x,-12.734,-7.42,30)
    box(caps,sleeve,.771,3.267,.337,x-1.338,-12.734,-7.569,.084)
    for(const d of [-1,1])box(caps,M.solder,.812,.839,3.271,x+d*1.193,-12.734,-1.027,.181)
  }
  batch(caps)
  node.body.add(face,pcb,caps)
  node.bounds=[envelope(face,[124.57,62.348,3.104]),envelope(pcb,[114.59,51.876,13.817],[0,0,4.633]),
    envelope(caps,[47.743,5.982,9.142],[29.371,-12.734,-3.322])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.779,t),b=smooth(.332,1,t)
    face.position.set(11.517*a,-10.734*a,66.128*a)
    face.rotation.y=-.29*a
    pcb.position.set(0,0,-portDepth-.879-24.475*b)
    caps.position.set(-13.132*b,4.921*b,pcb.position.z-33.629*b)
    return {az:-22-26*a+42*portrait*a,el:21+11*b+31*portrait*b,bank:174+12*a-12*portrait*a,
      fill:.846+.042*a,exposure:1.513,diffuse:.563,tint:[.106,.149,.181]}
  }
  node.frame(0,0)
  return node
}

export function supply(){
  const node=study('supply','SF750')
  const hood=canopy(),floor=tray(),wall=input()
  const fan=attach(node,circulator(false)),unit=attach(node,converter()),plugs=attach(node,modular())
  node.body.add(hood,floor,wall)
  node.bounds=[envelope(hood,[125,100,63.5],[0,0,-30.763]),envelope(floor,[125,100,5.486],[0,0,1.213]),
    envelope(fan,[120,120,14.186]),envelope(wall,[123.58,64,22.352],[0,0,-6.221]),
    envelope(unit,[118,79.46,42],[0,-4.824,16.868]),envelope(plugs,[124,64,21.618],[0,0,-8.716])]
  node.frame=(t,portrait)=>{
    const a=smooth(.003,.457,t),b=smooth(.192,.77,t),c=smooth(.374,.997,t)
    const pull=smooth(.118,.689,t),split=smooth(.211,.936,t)
    hood.position.set(133.146*pull,-44.723*pull,31.082+124.747*a-88.144*c)
    hood.rotation.set(-.323*c,-.391*c,.163*c)
    floor.position.set(-131.229*c,36.84*c,-31.058-64.437*b+51.292*c)
    floor.rotation.set(-.168*c,.131*c,-.061*c)
    wall.position.set(-147.748*c,-49.281-47.389*b+36.513*c,17.121*c)
    wall.rotation.set(tau/4-1.389*c,.163*c,-.081*c)
    plugs.position.set(-3.817*c,portLevel+49.581*split-48.71*c,-11.227*c)
    plugs.rotation.set(-tau/4+1.277*c,.143*c,-.061*c)
    fan.position.set(130.213*c,66.721*c,22.169+52.729*b-35.313*c)
    fan.rotation.set(.069*c,-.341*c,-.093*c)
    unit.position.set(-7.651*c,-41.224*c,-25.229+48.747*split)
    return {az:-38+17*a+12*c,el:-36+29*a+21*b,bank:26-21*b+portrait*(15+60*c),
      fill:.839+.041*a,exposure:1.354-.117*c,diffuse:.617,tint:[.105,.167,.214]}
  }
  node.frame(0,0)
  return node
}
