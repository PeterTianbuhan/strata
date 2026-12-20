import * as T from 'three'
import {batch,box,circle,disc,group,lathe,pipe,plate,rectangle,ring,smooth,type Parent} from './parts'
import {metal as M,finish,mark} from './surfaces'
import {attach,envelope,study} from './model'
import {framePaint,powder} from './wood'
import {screw} from './fasteners'
import {transformer} from './magnetics'

const anodized=finish(0x343438,.386,.589,.617)
const nickel=finish(0xb8b4af,.296,.894,1.08)
const lipstick=finish(0xa71415,.314,.213,.697)
const socket=finish(0x0e0e13,.469,.346,.735)
const plastic=finish(0x262729,.512,.136,.63)
const mask=finish(0x183026,.455,.38,.941)

function slots(plate:T.Shape){
  // Clip diagonal louvres to a rectangular field on the integrated shield.
  for(let i=-5;i<=5;i++){
    const offset=i*5.064
    const y0=Math.max(-10.352,-15.5-offset),y1=Math.min(10.352,15.5-offset)
    if(y1-y0<2)continue
    const x0=offset+y0,x1=offset+y1
    const slot=new T.Shape()
    slot.moveTo(x0-.75,y0+28.293);slot.lineTo(x1-.75,y1+28.293)
    slot.quadraticCurveTo(x1+1.964,y1+29.006,x1+.751,y1+26.791)
    slot.lineTo(x0+.751,y0+26.791)
    slot.quadraticCurveTo(x0-1.917,y0+26.206,x0-.75,y0+28.293)
    slot.closePath()
    plate.holes.push(slot)
  }
}
const portsA=[[-1.11,50.12],[7.236,50.12],[-5.84,1.06],[2.59,1.06],[10.911,1.06],[-5.84,-20.51]]
const portsC=[1.06,-20.51],audio=[-52.32,-62.12,-71.84]
const radio=[-10.746,11.135]
const netX=5.82,netY=-20.51
function shield(){
  const g=group(),surface=rectangle(43.341,154.892,1.071)
  slots(surface)
  for(const [x,y] of portsA)surface.holes.push(rectangle(6.88,14.011,.423,x,y))
  for(const y of portsC)surface.holes.push(rectangle(4.766,10.714,2.354,-14.62,y))
  for(const y of audio)surface.holes.push(circle(3.637,1.16,y))
  for(const x of radio)surface.holes.push(circle(4.152,x,-41.032))
  for(const y of [-60.57,-51.51,66.79])surface.holes.push(rectangle(4.011,4.967,.586,-15.3,y))
  surface.holes.push(rectangle(5.974,15.25,1.123,-14.62,50.12),
    rectangle(11.99,13.896,.896,netX,netY),rectangle(9.64,9.772,.632,-12.883,-70.67))
  plate(g,anodized,surface,1.482,0,0,0,.152,7)
  const folded=rectangle(45.032,157.281,1.039)
  folded.holes.push(rectangle(43.342,155.041,.774))
  plate(g,nickel,folded,3.718,0,0,-1.088,.11,6)
  for(const d of [-1,1]){
    box(g,framePaint,2.53,154.286,2.214,d*20.883,0,-2.697,.312)
    for(const v of [-1,1])screw(g,d*20.641,v*76.137,.914,.489)
  }
  const label=(name:string,x:number,y:number,w:number,h=1.53)=>{
    mark(g,name,w,h,x,y,.753,'#d2d5d4',600)
  }
  label('CMOS',-15.32,71.664,6.19);label('HDMI',-14.6,60.1,5.54)
  label('BIOS',-1.12,59.53,4.781);label('2.0',7.29,59.53,3.744)
  label('10G USB',-14.62,10.99,7.841);label('10G USB',4.071,10.99,8.3)
  label('20G',-14.62,-12.184,4.668);label('10G',-5.84,-11.47,4.587)
  label('2.5G',16.499,-20.53,5.384);label('WI-FI 7',0,-41.091,10.53,2.33)
  for(let i=0;i<3;i++)label(['LINE IN','LINE OUT','MIC IN'][i],10.621,audio[i],7.718)
  for(const y of portsC){
    const lip=rectangle(6.784,12.644,.521,-14.62,y)
    lip.holes.push(rectangle(4.637,10.316,2.268,-14.62,y))
    plate(g,nickel,lip,.216,0,0,.761,.058,5)
  }
  return batch(g)
}

function usb(p:Parent,x:number,y:number,typeC=false){
  const g=group(p,x,y,0)
  const width=typeC?3.919:6.249,height=typeC?9.461:13.479,r=typeC?1.949:.36
  const s=rectangle(width,height,r)
  s.holes.push(rectangle(width-.68,height-.671,r-.29))
  plate(g,nickel,s,14.54,0,0,-7.039,.091,6)
  box(g,M.black,width-.18,height-.11,5.904,0,0,-15.61,.533)
  box(g,typeC||y>10?socket:lipstick,typeC?.757:1.376,height-2.51,10.401,typeC?0:-1,0,-6.298,.177)
  const count=typeC?12:y>10?4:9
  for(let k=0;k<count;k++){
    const v=(k-(count-1)*.5)*(typeC?.476:count===4?2.37:1.05)
    box(g,M.gold,.106,typeC?.227:.429,5.51,typeC?.378:-.324,v,-4.247-(typeC?0:k%2)*3.13,.031)
    box(g,M.solder,.292,.372,3.17,.57,v,-19.628,.049)
  }
}

function usbBank(){
  const g=group()
  for(const [x,y] of portsA)usb(g,x,y)
  for(const y of portsC)usb(g,-14.62,y,true)
  const s=rectangle(5.394,14.633,.821)
  s.holes.push(rectangle(4.716,13.93,.523))
  plate(g,nickel,s,12.498,-14.62,50.12,-6.166,.092,5)
  box(g,plastic,5.223,14.29,4.116,-14.62,50.12,-12.21,.414)
  box(g,socket,1.358,11.237,9.917,-15.22,50.12,-6.839,.247)
  for(let i=0;i<19;i++)box(g,M.gold,.077,.193,4.476,-15.22+(i%2?.67:-.67),45.629+i*.502,-5.306)
  for(const y of [-20.51,1.061,50.11]){
    box(g,framePaint,30.134,14.825,4.842,-2.118,y,-18.892,.358)
    for(let j=0;j<14;j++)box(g,M.solder,.41,2.34,4.576,-18.03+j*2.211,y,-22.831,.087)
  }
  const vent=group(g,1.1,27.51,-10.284)
  for(let j=0;j<12;j++)box(vent,M.graphite,31,.638,14.46,0,(j-5.5)*1.717,0,.184)
  return batch(g)
}
function accessories(){
  const g=group()
  for(const [i,y] of audio.entries()){
    const a=group(g,1.16,y,0)
    box(a,plastic,8.726,9.256,15.943,0,0,-9.647,.772)
    lathe(a,socket,[[1.915,-2.019],[3.273,-2.019],[3.273,1.461],[3.06,1.848],
      [1.915,1.848],[1.783,1.553],[1.915,-2.019]],0,0,0,52)
    ring(a,i===1?lipstick:M.smoke,2.786,.091,0,0,1.817,44)
    disc(a,M.black,1.99,.33,0,0,-1.717,36)
    for(let j=0;j<3;j++)box(a,M.solder,1.17,.817,4.339,0,(j-1)*2.465,-19.882,.059)
  }
  const optical=group(g,-12.89,-70.64,0)
  box(optical,socket,9.397,9.286,14.596,0,0,-6.904,.448)
  box(optical,M.pewter,7.217,6.883,1.286,0,0,.576,.61)
  for(const y of [-60.57,-51.51,66.79]){
    box(g,plastic,6.377,6.89,8.478,-15.3,y,-5.264,.527)
    box(g,M.smoke,3.041,3.741,5.156,-15.3,y,-.955,.386)
  }
  box(g,mask,30.12,22.13,1.91,-.33,-43.482,-21.421,.524)
  for(const x of radio){
    lathe(g,socket,[[1.136,-12.31],[3.84,-12.31],[3.84,2.628],[3.37,3.121],
      [1.533,3.121],[1.136,2.893],[1.136,-12.31]],x,-41.032,0,56)
    ring(g,framePaint,3.216,.223,x,-41.032,3.04,48)
    ring(g,nickel,1.68,.193,x,-41.032,3.056,40)
    disc(g,M.pewter,1.136,2.329,x,-41.032,1.364,36)
    disc(g,M.gold,.387,.916,x,-41.032,2.519,28)
    pipe(g,M.graphite,[[x,-41.032,-11.039],[x,-41.032,-16.174],[x*.661,-38.117,-19.737],[x*.467,-37.68,-20.39]],.577,28,9)
    disc(g,M.gold,1.22,1.061,x*.467,-37.68,-20.39,22)
  }
  return batch(g)
}

function portAperture(inset:number){
  const s=new T.Shape()
  const w=6.343-inset
  s.moveTo(-5.425+inset,-w)
  for(const [x,y] of [[3.071-inset,-w],[3.071-inset,-3.451+inset],[4.121-inset,-3.451+inset],
    [4.121-inset,-2.327+inset],[5.167-inset,-2.327+inset],[5.167-inset,2.327-inset],
    [4.121-inset,2.327-inset],[4.121-inset,3.451-inset],[3.071-inset,3.451-inset],
    [3.071-inset,w],[-5.425+inset,w]])s.lineTo(x,y)
  s.closePath()
  return s
}
function shieldCan(){
  const g=group()
  const outline=rectangle(12.32,15.12,.512)
  outline.holes.push(portAperture(-.08))
  const shell=rectangle(12.454,15.231,.383)
  shell.holes.push(rectangle(12.097,14.861,.221))
  plate(g,nickel,shell,21.836,0,0,-11.217,.021,6)
  for(const d of [-1,1]){
    outline.holes.push(rectangle(1.866,2.581,.218,4.492,d*5.481))
    for(let j=0;j<5;j++){
      const z=-3.71-3.55*j
      box(g,M.smoke,1.87,.099,.61,.566,d*7.611,z,.036)
      box(g,M.pewter,.443,.77,1.743,.566,d*7.879,z-.427,.119).rotation.x=-.311*d
    }
    for(let i=0;i<7;i++)box(g,M.steel,.45,1.638,.711,-6.343,d*(.571+i*.998),-18.56,.145)
  }
  plate(g,M.steel,outline,.452,0,0,-.217,.049,5)
  return batch(g)
}
function receiver(){
  const g=group()
  const outer=rectangle(11.63,14.628,.318)
  outer.holes.push(portAperture(.039))
  plate(g,socket,outer,13.032,0,0,-6.982,.077)
  box(g,M.soft,11.46,14.461,1.697,0,0,-13.687,.182)
  for(const d of [-1,1]){
    box(g,d<0?M.bronze:mask,1.516,2.122,6.031,4.491,5.481*d,-2.711,.272)
    box(g,d<0?M.gold:lipstick,1.266,1.811,.309,4.491,5.481*d,.314,.124)
    box(g,powder,2.373,.673,6.164,3.61,2.783*d,-9.081,.147)
  }
  for(let i=0;i<9;i++)box(g,plastic,3.216,.392,4.346,-3.258,(i-4)*1.021,-11.76,.131)
  return batch(g)
}
function prongs(){
  const g=group()
  for(let j=0;j<8;j++){
    const y=(j-3.5)*1.021
    pipe(g,M.gold,[[-5.114,y,-2.701],[-4.588,y,-2.916],[-3.421,y,-6.046],[-2.104,y,-10.147],
      [-2.004,y,-11.712],[-2.83,y,-12.62],[-3.836,y,-13.12],[-4.339,y,-14.936]],.186,41,12)
    box(g,M.copper,1.362,.441,3.277,-4.343,y,-14.042,.121)
    box(g,M.gold,.368,.376,2.722,-3.943,y,-14.218,.066)
  }
  return batch(g)
}

function magjack(){
  const node=study('ethernet','以太网插座')
  const tin=shieldCan(),insert=receiver(),pins=prongs()
  const PCB=group()
  box(PCB,mask,11.69,14.683,.939,0,0,-21.52,.193)
  for(let i=0;i<12;i++){
    const y=(i-5.5)*1.062
    for(const d of [-1,1]){
      disc(PCB,M.gold,.28,.25,d*4.416,y,-20.991,12)
      box(PCB,M.solder,.353,.371,4.291,d*4.416,y,-22.047,.036)
    }
    box(PCB,M.solder,2.963,.366,.066,0,y,-21.99,.022)
  }
  for(const x of [-2.813,2.813])for(const y of [-5.862,5.862]){
    box(PCB,M.solder,3.74,.994,1.46,x,y,-20.493,.112)
    box(PCB,plastic,2.046,1.088,1.477,x,y,-20.434,.187)
  }
  batch(PCB)
  node.body.add(tin,insert,pins,PCB)
  const ringNode=transformer(),main=attach(node,ringNode)
  const rings=[main,main.clone(),main.clone(),main.clone()]
  node.body.add(...rings.slice(1))
  ringNode.hitArea=rings.slice(1)
  ringNode.pick=o=>{
    const a=rings.indexOf(main),b=rings.indexOf(o as T.Group)
    if(b>=0)[rings[a],rings[b]]=[rings[b],rings[a]]
  }
  node.bounds=[envelope(tin,[12.84,15.64,22],[0,0,-11.18]),
    envelope(insert,[11.85,14.8,15],[0,0,-7]),envelope(pins,[3.65,8.446,13],[-3.664,0,-9]),
    envelope(PCB,[11.9,14.97,5],[0,0,-22]),...rings.map(o=>envelope(o,[4.26,4.26,1.292],[0,0,0],true))]
  node.frame=(t,portrait)=>{
    const a=smooth(.003,.746,t),b=smooth(.131,1,t),c=smooth(.243,.925,t)
    tin.position.set(7.174*b,0,a*(28+10*portrait))
    insert.position.z=2.21*b
    pins.position.set(-9.341*b,-1.316*b,-2.429*b)
    PCB.position.z=-b*(15+11*portrait)
    for(let i=0;i<rings.length;i++){
      const x=(i%2-.5)*(4.897+1.429*c)
      const y=(Math.floor(i/2)-.5)*(4.806+1.971*c)
      rings[i].position.set(x,y,-17.911-5.179*c)
      rings[i].rotation.y=-.643*c
      rings[i].rotation.x=-.39*c
      rings[i].visible=t>.001
    }
    return {az:12-71*a+46*portrait*b,el:30-2*a+34*portrait*b,bank:12-24*b+14*portrait*b,
      fill:.839+.018*b,exposure:1.097,tint:[.241,.17,.034]}
  }
  node.frame(0,0)
  return node
}

export function rearIO(){
  const node=study('io','主板背板')
  const panel=shield(),usb=usbBank(),aux=accessories()
  node.body.add(panel,usb,aux)
  const net=attach(node,magjack(),netX,netY,0)
  node.bounds=[envelope(panel,[46,158,4]),envelope(usb,[39,89,26],[0,18,-11]),envelope(aux,[36,151,27],[0,-4,-8.5]),
    envelope(net,[13,15.8,24],[0,0,-11])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.793,t),b=smooth(.124,1,t)
    panel.position.z=a*(54+53*portrait)
    usb.position.set(5.87*b,6.611*b,-21.43*b)
    aux.position.set(-19.27*b,-10.34*b,-57.213*b-33*portrait*b)
    net.position.set(netX+55.319*b,netY-5.77*b,-18.365*b)
    net.rotation.y=-.446*b
    net.rotation.x=-.516*b
    return {az:-22-34*a+26*b*portrait,el:12+18*b+20*portrait*a,bank:69-43*a-portrait*(61-14*a),
      fill:.833+.02*a,exposure:1.292,tint:[.191,.031,-.022]}
  }
  return node
}
