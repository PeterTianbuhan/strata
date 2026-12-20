import {attach,envelope,study} from './model'
import {batch,box,disc,group,orb,pipe,plate,rectangle,sheet,smooth,tau} from './parts'
import {finish,mark,metal as M} from './surfaces'
import {arrayFilm} from './gddr'
import {throughSilicon} from './backlight'
import {land} from './lands'

const mould=finish(0x202227,.549,.246,1.149)
const die=finish(0x242230,.162,.882,.49)
const mask=finish(0x132718,.394,.396,.587)
const gold=finish(0xe8ac55,.244,.91,.943)
const columns=[-3.166,-2.366,-1.566,1.566,2.366,3.166]

export function dramCap(){
  const g=group()
  box(g,mould,7.431,10.934,.554,0,0,.828,.106,2)
  box(g,mask,7.515,10.99,.102,0,0,.527,.034)
  disc(g,M.graphite,.262,.031,-3.017,4.741,1.099,26)
  mark(g,'DDR5',3.532,1.096,0,1.571,1.116,'#666763',540,true)
  mark(g,'16G  X8',4.636,.907,0,-.089,1.116,'#746e68',540,true)
  for(let j=0;j<3;j++)for(let i=0;i<12;i++){
    if((i*j+5*i+4*j)%7<3)continue
    box(g,M.ceramic,.127,.14,.018,(i-5.5)*.248,-1.971-j*.248,1.109)
  }
  return batch(g)
}
export function dramFeet(light=false){
  const g=group()
  for(const x of columns)for(let j=-6;j<=6;j++){
    const y=j*.8
    if(light){disc(g,M.gold,.192,.231,x,y,.224,8);continue}
    const joint=orb(g,M.solder,.205,x,y,.14,10)
    joint.scale.z=.716
    disc(g,M.solder,.11,.038,x,y,.271,12,.132)
  }
  return batch(g)
}
function carrier(){
  const g=group()
  const s=rectangle(7.451,10.934,.143)
  s.holes.push(rectangle(.947,8.919,.267))
  plate(g,mask,s,.209,0,0,.39,.024)
  for(const x of columns)for(let j=-6;j<=6;j++)land(g,M.gold,x,j*.8,.277,.203,.036,16)
  for(const d of [-1,1]){
    for(let i=0;i<39;i++){
      const y=(i-19)*.211
      box(g,M.gold,.427,.146,.031,d*.827,y,.283,.012)
      box(g,M.bronze,.329,.051,.022,d*1.188,y,.288)
      box(g,M.bronze,1.978,.037,.021,d*1.76,y,.492)
      disc(g,M.gold,.057,.022,d*2.811,y,.498,10)
    }
    box(g,M.bronze,7.122,.092,.021,0,d*5.272,.497)
    box(g,M.bronze,.092,10.522,.018,d*3.517,0,.503)
  }
  return batch(g)
}
function wires(){
  const node=study('bonds','引线键合')
  node.approach=.157
  const left=group(node.body),right=group(node.body)
  for(const d of [-1,1]){
    const side=d<0?left:right
    for(let i=0;i<39;i++){
      const y=(i-19)*.211
      const x=d*.094
      orb(side,gold,.042,x,y,.524,10)
      disc(side,M.gold,.048,.027,x,y,.533,14)
      box(side,gold,.137,.073,.044,.786*d,y,.243,.017)
      pipe(side,gold,[[x,y,.522],[x,y,.418],[.128*d,y,.319],[.239*d,y,.207],
        [.417*d,y,.152+(i%2)*.011],[.579*d,y,.176],[.698*d,y,.22],[.798*d,y,.244]],.017,24,8)
    }
    batch(side)
  }
  const focus=group(node.body)
  node.bounds=[envelope(focus,[1.743,8.182,.541])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.924,t),b=smooth(.277,.981,t)
    const zoom=Math.exp(-1.614*a)
    left.position.x=-.306*b;right.position.x=.306*b
    left.rotation.y=.62*b;right.rotation.y=-.62*b
    focus.position.set(0,1.196*a,.333+.181*b)
    focus.scale.set(1,zoom,1+.24*b)
    return {az:26+21*b,el:31+28*a,bank:77-126*a-portrait*(67-94*a),
      fill:.846+.565*a,rack:.936*b,tint:[.287,.162,.026],exposure:.966}
  }
  node.frame(0,0)
  return node
}
export function dram(){
  const node=study('dram','DDR5 SDRAM')
  const lid=dramCap(),pad=carrier(),balls=dramFeet()
  const wafer=group(node.body)
  const slab=box(wafer,die,6.745,9.573,.219,0,0,.12,.021),face=arrayFilm()
  throughSilicon(slab,face.map!,6.687,9.52,.219,.031,true)
  sheet(wafer,face,6.687,9.52,0,0,.007).rotation.y=tau/2
  for(const d of [-1,1])for(let j=0;j<39;j++){
    box(wafer,M.gold,.122,.135,.021,.094*d,(j-19)*.211,0,.006)
  }
  batch(wafer)
  node.body.add(lid,pad,balls)
  const thread=attach(node,wires())
  node.bounds=[envelope(lid,[7.503,11,.661],[0,0,.796]),envelope(wafer,[6.81,9.62,.26],[0,0,.119]),
    envelope(pad,[7.513,11.05,.256],[0,0,.377]),envelope(balls,[6.81,10.014,.323],[0,0,.145]),
    envelope(thread,[1.79,8.181,.521],[0,0,.349])]
  node.frame=(t,portrait)=>{
    const a=smooth(.018,.896,t),b=smooth(.143,.995,t)
    lid.position.set(5.611*b,0,16.429*a+5.211*b+portrait*4.82*b)
    wafer.position.set(2.161*b,0,.565+10.149*a+3.03*portrait*b)
    wafer.rotation.y=2.474*smooth(.316,.991,t)
    pad.position.set(-1.566*b,0,-5.318*b-4.012*b*portrait)
    balls.position.set(-4.166*b,0,-13.917*a-9.924*portrait*b)
    thread.position.set(.461*b,1.326*b,2.739*a)
    thread.rotation.y=-.404*b
    return {az:-16-32*a+43*portrait*b,el:13+9*a+43*portrait*b,bank:61-75*a-portrait*(63-67*b),
      fill:.806+.067*a,diffuse:.25,exposure:1.181,tint:[.106,.15,.036]}
  }
  node.frame(0,0)
  return node
}
