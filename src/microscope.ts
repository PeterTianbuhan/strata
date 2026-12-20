import * as T from 'three'
import {batch,box,disc,group,plate,random,smooth,tau,type Parent} from './parts'
import {study,envelope,attach} from './model'
import {metal as M,finish} from './surfaces'

const silicon=finish(0x344155,.229,.76,.48)
const nitride=finish(0x193643,.325,.49,.52)
const bare=finish(0x566582,.214,.78,.53)
const tungsten=finish(0x9b9bab,.262,.92,.44)
const electroplate=finish(0xb97144,.218,.947,.58)
const sublayer=finish(0x764632,.206,.915,.411)
const liner=finish(0xe7b060,.264,.863,.46)
const gate=finish(0xad854d,.231,.878,.66)
const lowK=finish(0x35576b,.188,.728,.47)

function finProfile(p:Parent,mat:T.Material,length:number,w:number,height:number,r:number){
  // Extrude an inverted U. The channel is contacted on both flanks and on
  // its roof. Its lower face remains connected to the silicon substrate.
  const a=w/2,b=a+r
  const s=new T.Shape()
  s.moveTo(-b,0);s.lineTo(-b,height-.19);s.quadraticCurveTo(-b,height+r,-a+.21,height+r)
  s.lineTo(a-.21,height+r);s.quadraticCurveTo(b,height+r,b,height-.19)
  s.lineTo(b,0);s.lineTo(a,0);s.lineTo(a,height)
  s.lineTo(-a,height);s.lineTo(-a,0);s.closePath()
  const u=plate(p,mat,s,length,0,0,0,.028,10,2)
  u.rotation.set(tau/4,0,tau/4,'ZXY')
  return u
}
function transistor() {
  const node=study('fin','鳍式晶体管')
  const bulk=group(node.body),dielectric=group(node.body),contact=group(node.body)
  const cap=group(node.body),posts=group(node.body)
  box(bulk,silicon,27.7,22,3.2,0,0,-2.56,.32,3)
  box(bulk,bare,27.6,21.94,.25,0,0,-.996,.084)
  box(bulk,nitride,27.4,21.7,.91,0,0,-.457,.23,2)
  for(const y of [-6,0,6]){
    box(bulk,bare,24.4,1.53,4.86,0,y,2.34,.319,3)
    for(const d of [-1,1]){
      const anchor=group(bulk,7.92*d,y,0)
      box(anchor,lowK,7.88,2.87,4.96,0,0,2.58,.87,3)
      box(anchor,tungsten,5.61,2.21,.49,0,0,5.22,.18,2)
      for(const side of [-1,1])box(anchor,bare,.49,2.26,4.53,side*3.34,0,2.71,.21)
      for(let k=0;k<2;k++){
        disc(posts,tungsten,.912,3.13,d*7.92+2.42*(k-.5),y,6.93,32,.749)
        disc(posts,sublayer,.956,.27,d*7.92+2.42*(k-.5),y,8.416,32)
      }
      box(posts,electroplate,4.11,1.94,1.44,d*7.92,y,9.15,.16,2)
    }
    finProfile(dielectric,lowK,5.76,1.61,4.87,.39).position.y=y
    finProfile(contact,gate,4.91,2.49,5.318,.55).position.y=y
    for(const x of [-2.81,2.81]){
      const spacer=finProfile(contact,silicon,.65,2.54,5.324,.564)
      spacer.position.set(x,y,0)
    }
  }
  for(const y of [-9,-3,3,9])box(contact,gate,4.924,2.63,5.74,0,y,2.97,.12,2)
  box(contact,gate,4.97,20.49,1.26,0,0,6.39,.187)
  box(contact,tungsten,4.56,20.13,.22,0,0,7.05,.067)
  for(const x of [-7.92,7.92]){
    box(cap,sublayer,4.16,20.96,.476,x,0,9.76,.12)
    box(cap,electroplate,4.08,21.02,2.57,x,0,11.16,.236,2)
    box(cap,liner,3.78,20.63,.11,x,0,12.46,.053)
  }
  for(const y of [-6,0,6])disc(posts,tungsten,.89,2.778,0,y,8.55,32,.66)
  box(cap,gate,3.23,20.98,2.44,0,0,11.12,.18,2)
  for(const h of [bulk,cap,contact,dielectric,posts])batch(h)
  node.body.scale.setScalar(.087)
  node.bounds=[envelope(bulk,[27.7,22,9.8],[0,0,.68]),envelope(cap,[21,21,3],[0,0,11]),
    envelope(contact,[6,21,7.3],[0,0,3.59]),envelope(posts,[20,16,4],[0,0,7.6])]
  node.lens=true
  node.frame=(t,portrait)=>{
    const a=smooth(0,.68,t),b=smooth(.11,.82,t),c=smooth(.31,.97,t)
    cap.position.z=20*a+8*b+8*portrait*c
    posts.position.z=12*b+6*c+3*portrait*c
    contact.position.z=11*c
    dielectric.position.z=3.76*smooth(.55,1,t)
    return {az:-42-16*a+30*b*portrait,el:27+17*b+9*portrait*b,
      bank:-14-25*b+31*b*portrait,fill:.76+.091*b,
      tint:[-.035,.26,.4],exposure:.85}
  }
  return node
}

// One etched patch. Layer positions, via footprints and route directions are
// specified in local illustrative units; spacing is expanded for the section.
function field() {
  const slab=group()
  box(slab,silicon,42,30,1.62,0,0,-1.03,.23,2)
  box(slab,bare,41.83,29.83,.229,0,0,-.207,.07)
  box(slab,nitride,41.79,29.79,.18,0,0,-.065,.054)
  const rnd=random(124)
  for(let i=0;i<13;i++){
    const x=(i-6)*3.11
    for(let j=0;j<9;j++){
      const y=(j-4)*3.12
      if(rnd()<.06)continue
      for(const k of [-.84,-.29,.29,.84]){
        box(slab,bare,2.87,.259,.347,x,y+k,.19,.045)
        for(const a of [-.96,0,.96])box(slab,tungsten,.411,.29,.132,x+a,y+k,.407,.035)
      }
      box(slab,rnd()>.58?lowK:sublayer,.31,2.31,.463,x,y,.277,.05)
      for(const a of [-.92,.92])box(slab,tungsten,.282,2.22,.148,x+a,y,.494,.029)
    }
  }
  return batch(slab)
}
const gauges=[.158,.218,.287,.386,.523,.857]
const step=[.653,.792,1.067,1.58,2.12,3.51]
function interconnectPlane(level:number){
  const rails=group()
  const rnd=random(913*level+469)
  const w=gauges[level], transverse=level%2===0
  const length=transverse?41.21:29.34
  const width=transverse?29.25:41.53
  const lines=Math.floor(width/step[level])
  const metal=[tungsten,electroplate,redCopper,electroplate,orangeBus,electroplate][level]
  const z=w*.915
  for(let i=0;i<lines;i++){
    const offset=(i-(lines-1)/2)*step[level]
    const bus=group(rails,0,offset)
    if(i%9===1&&level>1)continue
    let start=-length/2+(rnd()<.67?0:rnd()*length*.31)
    let end=0
    const scale=i%7===0?1.37:i%4===1?.76:1
    const thickness=w*scale
    while(start<length*.5-.53){
      end=Math.min(length*.5,start+length*(.067+.37*rnd()+level*.038))
      if(length*.5-end<w*2.12)end=length*.5
      const len=end-start,x=(end+start)/2
      box(bus,level>2?sublayer:M.graphite,len,thickness+.087,w*.154,x,0,w*.062,.028)
      box(bus,metal,len,thickness,z,x,0,w*.52,.11*w,1)
      if(level>1){
        box(bus,level>3?M.copper:M.bronze,len-w*.09,thickness*.92,w*.069,x,0,w,.029*w)
        for(const edge of [-1,1])box(bus,level>3?liner:tungsten,len-w*.21,thickness*.052,w*.086,x,edge*thickness*.436,w,.018*w)
      }
      const next=step[level+1]||8
      const grid=Math.floor((length+.34)/next)
      for(let j=0;j<grid;j++){
        const xj=(j-(grid-1)/2)*next
        if(xj<start+w*.62||xj>end-w*.62)continue
        if(rnd()>(level<2?.13:level===5?0:.47))continue
        const r=w*.419,h=w*1.33
        disc(bus,level%2===0?tungsten:liner,r*.89,h,xj,0,w+h*.5,12,r)
        disc(bus,sublayer,r*1.1,h*.14,xj,0,w*1.03,12,r*1.13)
        disc(bus,M.gold,r,h*.07,xj,0,w+h,12)
      }
      start=end+w*(.57+rnd()*.52+Math.pow(rnd(),3)*8)
    }
  }
  if(!transverse)rails.rotation.z=tau/4
  return batch(rails)
}
const redCopper=finish(0xb85a34,.28,.87,.77)
const orangeBus=finish(0xde8a50,.328,.897,.8)
export function interconnect(){
  const node=study('metal','金属互连')
  const base=field()
  node.body.add(base)
  node.body.scale.setScalar(.021)
  node.lens=true
  node.bounds.push(envelope(base,[42,30,2.41],[0,0,-.69]))
  const sheets=gauges.map((g,i)=>{
    const layer=interconnectPlane(i)
    node.body.add(layer)
    const boxSize:[number,number,number]=i%2===0?[41.7,29.5,g*2.35]:[29.5,41.7,g*2.35]
    node.bounds.push(envelope(layer,boxSize,[0,0,g]))
    return layer
  })
  attach(node,transistor(),-4.44,8.25,-1.43)
  node.frame=(t,portrait)=>{
    const a=smooth(0,.83,t),b=smooth(.1,1,t)
    let height=.57
    for(let i=0;i<sheets.length;i++){
      height+=(4.37+portrait*1.67)*smooth(.05*(5-i),.758+.037*(5-i),t)
      sheets[i].position.z=height
      height+=gauges[i]*2.331
    }
    return {az:-48+13*a+25*portrait*b,el:43+19*a,bank:-9-16*a+17*portrait*b,
      fill:.86+.009*b,exposure:.722,tint:[.36,.03,-.044]}
  }
  return node
}
