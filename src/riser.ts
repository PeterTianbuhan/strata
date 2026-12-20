import * as T from 'three'
import {batch,box,circle,disc,group,pipe,plate,rectangle,smooth,tau,type Parent,type Vec} from './parts'
import {metal as M,finish} from './surfaces'
import {framePaint,powder,rubber} from './wood'
import {screw} from './fasteners'
import {envelope,study} from './model'

const mask=finish(0x141719,.462,.423,.815)
const black=finish(0x15161b,.472,.293,.777)
const flex=finish(0x28292b,.414,.3,.998)
const foil=finish(0xadaaaa,.312,.85,.821)
const centre=-77.132
export const busX=-83.111,busY=79.412
export function socketHardware(p:Parent,shielded=false){
  const m=shielded?foil:powder
  // The split is between contact eleven and twelve. Give the long side
  // a stronger wall and let the retention catch pivot beyond the end.
  for(const d of [-1,1]){
    box(p,m,88.932,2.659,10.36,0,d*2.35,5.948,.383)
    box(p,black,87.982,.828,10.586,0,d*1.393,6.386,.206)
    box(p,mask,89.112,.589,1.29,0,d*3.887,1.178,.118)
    for(const x of [-36.71,-21.93,3.51,26.129,39.649]){
      box(p,black,2.29,.612,9.578,x,d*3.264,5.382,.196)
    }
  }
  for(const x of [-44.33,-31.49,44.33])box(p,m,1.441,7.377,10.961,x,0,5.99,.31)
  box(p,black,88.71,6.828,2.677,0,0,1.54,.34)
  const lever=group(p,47.789,0,5.54)
  for(const d of [-1,1])box(lever,black,9.025,1.451,7.122,0,2.904*d,-1.546,.418)
  disc(lever,M.smoke,1.13,8.252,0,0,-.256,23).rotation.x=tau/4
  box(lever,M.graphite,12.456,4.134,3.871,1.776,0,2.02,.912,2).rotation.y=-.39
  box(lever,powder,6.332,8.822,2.278,7.376,0,4.927,.442).rotation.y=-.381
  for(let i=0;i<4;i++)box(lever,black,.492,7.661,.514,5.54+i*1.241,0,5.563+i*.487,.13)
}
export function socketContacts(p:Parent){
  for(let i=0;i<82;i++){
    const x=i+(i>=11?1.53:0)-42.45
    for(const d of [-1,1]){
      box(p,M.solder,.358,2.28,.348,x,d*3.649,.243,.062)
      box(p,M.gold,.376,.281,7.283,x,d*1.002,4.731,.068).rotation.x=d*.044
      box(p,M.gold,.37,.692,.475,x,d*1.017,8.354,.133)
    }
  }
}

function ribbon(start:number,offset:number,wires:number){
  const g=group()
  const y=busY,z=27.418
  for(let i=0;i<wires;i++){
    const x0=busX+start+i*1.313, x=centre+offset+i*1.313
    const path:Vec[]=[[x0,y,-7.812],[x0,y+6,-7.812],
      [x0,92.027,-6.858],[x0,98.722,-2.127],[x0,101.291,4.41],
      [x0,101.321,16.153],[x0,99.361,23.021],[x0,93.688,z],
      [x0,72.511,z],[(x0+x)*.5,8.466,z],[x,-36.714,z],[x,-48.417,z],
      [x,-57.044,z],[x,-62.86,z+1.929],[x,-65.927,z+4.331]]
    pipe(g,i===0||i===wires-1?rubber:flex,path,.673,73,9)
  }
  const w=wires*1.313
  for(const [x,y0,z0] of [[busX+start-.656+w*.5,85.024,-7.812],[centre+offset-.656+w*.5,-50.49,z]]){
    box(g,black,w+.541,7.138,1.924,x,y0,z0,.453)
    for(const u of [-1,1])box(g,M.graphite,w+.25,.331,2.17,x,y0+u*2.423,z0,.097)
  }
  return batch(g)
}

function cardSocket(){
  const g=group()
  const shape=rectangle(126.248,17.142,1.627)
  for(const x of [-58.479,58.479])shape.holes.push(circle(1.908,x,0))
  plate(g,mask,shape,1.363,0,0,-.776,.093)
  for(const x of [-58.479,58.479]){
    disc(g,M.pewter,3.251,2.182,x,0,-1.177,32)
    screw(g,x,0,.213,1.092)
  }
  for(const y of [-1,1]){
    for(let i=0;i<42;i++){
      const x=(i-20.5)*2.141
      box(g,i%5===0?black:framePaint,1.88,2.628,.629,x,y*4.716,-1.68,.067)
      disc(g,M.gold,.215,.155,x,y*6.46,-1.451,10)
    }
  }
  return batch(g)
}
function plug(){
  const g=group()
  const shape=new T.Shape()
  shape.moveTo(-44.631,0)
  for(const [x,y] of [[-44.631,-18.461],[-43.153,-19.836],[-32.416,-19.836],
    [-32.416,-11.7],[-30.561,-11.7],[-30.561,-19.836],[43.388,-19.836],
    [44.69,-18.34],[44.69,-9.672],[50.127,-9.672],[50.127,-2.64],[47.65,0]])shape.lineTo(x,y)
  shape.closePath()
  plate(g,mask,shape,1.494,0,0,0,.104,4)
  for(const d of [-1,1]){
    box(g,rubber,90.457,5.993,1.733,.216,-4.016,d*1.414,.329)
    for(let i=0;i<82;i++){
      const x=i+(i>=11?1.53:0)-42.45,h=i===12||i===80?6.563:7.822
      box(g,M.gold,.67,h,.112,x,-15.344,.783*d,.042)
      box(g,M.bronze,.153,2.82,.109,x,-10.115,.788*d,.038)
      box(g,M.solder,.497,.865,.118,x,-9.127,.792*d,.042)
    }
  }
  const connector=batch(g)
  connector.rotation.x=-tau/4
  return connector
}

export function riser(){
  const node=study('riser','PCIe 转接线')
  const ribbons=[ribbon(-40.23,-40.49,15),ribbon(-10.601,-10.721,15),ribbon(23.226,22.881,10)]
  const board=cardSocket(),male=plug(),frame=group(),contacts=group()
  socketHardware(frame);socketContacts(contacts)
  batch(frame);batch(contacts)
  node.body.add(...ribbons,board,male,frame,contacts)
  for(const o of [frame,contacts,board])o.rotation.x=-tau/4
  node.bounds=[envelope(board,[127,18,2]),envelope(male,[99,21,6],[0,-10,0]),
    ...[frame,contacts].map(o=>envelope(o,[103,12,12],[4.8,0,6])),
    ...ribbons.map((r,i)=>envelope(r,[22,174,41],[-112.284+i*30.381,17.292,10]))]
  node.frame=(t,portrait)=>{
    const a=smooth(.025,.794,t),b=smooth(.121,1,t)
    for(const [i,g] of ribbons.entries()){
      g.position.set((i-1)*(19-8*portrait)*b,0,0)
    }
    male.position.set(busX,busY+18.38*a,-9.21-68.451*a)
    male.rotation.x=-tau/4+.568*b
    board.position.set(centre,-68.168-17.37*a,34.182+19.47*a)
    frame.position.set(centre,-68.168+19.323*b,34.182+88.8*a)
    contacts.position.set(centre,-68.168+6.388*b,34.182+53.67*a)
    frame.rotation.x=contacts.rotation.x=-tau/4+.508*b
    return {az:27+9*a,el:16+23*b,bank:52-17*b+portrait*(-42+8*b),
      fill:.864+.023*b,exposure:1.513,tint:[.127,.079,.035]}
  }
  node.frame(0,0)
  return node
}
