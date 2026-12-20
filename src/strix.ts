import * as T from 'three'
import {envelope,study} from './model'
import {batch,box,circle,disc,group,lathe,pipe,plate,random,rectangle,ring,sheet,smooth,tau,type Parent} from './parts'
import {metal as M,finish,mark,etching} from './surfaces'
import {standoffs,boardX,boardY} from './rails'
import {busX,busY,socketContacts,socketHardware} from './riser'
import {ramSockets} from './dimm'
import {ssdX,ssdY,ssdZ,m2} from './nvme'
import {cpuX,cpuY,lands,mounts} from './am5'
import {headers} from './connector'
import {flatPack,smd,blank,pinArray} from './traces'
import {screw} from './fasteners'
import {deposited} from './crystal'

const edge=finish(0x34353a,.446,.762,1.221)
const jacket=finish(0x19191d,.359,.771,1.147)
const bead=finish(0x3c3837,.492,.566,.679)
const oxide=finish(0x25252b,.345,.711,.923)
const thermal=finish(0x747278,.682,.182,.438)
const hot=finish(0x302828,.516,.372,.896)
const hologram=deposited(0xa4a3a4,.351,.767,.038,.321,.681,.234)
const indX=-33.091,indY=54.405
const stages=[
  ...Array.from({length:8},(_,i)=>[indX,-22.461+8.987*i,1]),
  ...Array.from({length:5},(_,i)=>[-17.643+8.975*i,indY,0])
]
const holes=[...mounts.map(([x,y])=>[x+cpuX,y+cpuY]),...standoffs]
const corners=[[-46.853,-64.07],[-46.853,-39.781],[42.149,-64.07],[42.149,-39.781]]
function silk(c:CanvasRenderingContext2D,side:number){
  for(const [x,y] of holes){
    for(const r of [3.291,3.526]){
      c.strokeStyle='#c9c4aa';c.lineWidth=.084
      c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
    }
    for(let i=0;i<12;i++){
      const a=i*tau/12
      c.fillStyle='#bd9f73'
      c.beginPath();c.arc(x+2.648*Math.cos(a),y+2.648*Math.sin(a),.218,0,tau);c.fill()
    }
  }
  if(side>0){
    pinArray(c,ssdX,ssdY,23,23,.824,.824,.268)
    for(const [x,y] of lands){
      c.fillStyle='#b19863';c.beginPath();c.arc(cpuX+x,cpuY+y,.223,0,tau);c.fill()
    }
    for(const [x,y] of stages){
      c.strokeStyle='#89887d';c.lineWidth=.092;c.strokeRect(x-3.884,y-3.622,7.768,7.246)
      c.fillStyle='#b6b0a6'
      for(const d of [-1,1])c.fillRect(x+d*2.97-.71,y-3.283,1.423,6.566)
    }
    c.fillStyle='#0d1014';c.fillRect(-7,73.025,48,2.911)
    for(let i=0;i<2;i++){
      const x=52.168+i*9.495
      c.strokeStyle='#aea99e';c.lineWidth=.141;c.strokeRect(x-4.339,-66,8.678,140.34)
    }
  }
  c.save();c.scale(side,-1)
  function legend(text:string,x:number,y:number,h=1.648){
    c.font='bold '+h+'px Menlo, monospace'
    c.fillStyle='#d2cec0';c.fillText(text,x,y)
  }
  if(side>0){
    legend('ROG STRIX B850-I GAMING WIFI',-34,70.579,2.373)
    legend('PCIEX16',-69.56,73.827)
    legend('USB 3.2',72.83,-14.269)
    legend('PANEL',72.199,57.275)
    legend('M.2_1',17.692,34.47)
    legend('CPU_FAN',13.114,-73.019)
    legend('AIO_PUMP',27.737,-73.019)
    legend('ATX_12V',-46.978,-71.497)
    legend('B850-I   REV 1.01',-5,-73.219)
  }else{
    legend('ROG   STRIX',-63.291,72.422,4.627)
    legend('M.2_2',37.02,41.44)
    legend('B850-I',31.475,-70.486,5.86)
    c.fillStyle='#a7a795'
    for(let i=0;i<86;i++)c.fillRect(53.141+i*.271,52.634,.071+.144*Math.abs(Math.sin(i*13.641)),4.682)
  }
  c.restore()
}

function reverse(p:Parent){
  const g=group(p)
  g.rotation.x=tau/2
  const rng=random(3216)
  for(let i=0;i<13;i++)for(let j=0;j<10;j++){
    if(rng()<.136)continue
    smd(g,cpuX+(i-6)*2.116,-cpuY+(j-4.5)*2.616,.843,.866,true,i%4)
  }
  for(const [x,y,k] of stages){
    const u=x+7.371*k,v=y+6.697*(1-k)
    for(let i=-2;i<=2;i++)for(let j=0;j<5;j++){
      if(rng()<.164)continue
      smd(g,u+i*1.912,-v+(j-2)*1.619,.838,.608,k===0,(i+j+5)%4)
    }
  }
  for(let j=-32;j<=32;j++){
    for(const x of [51.611,61.461]){
      for(const d of [-1,1]){
        disc(g,M.pewter,.282,.177,x+d*2.989,j*1.988-5.343,.851,12)
        if(j%2===1)smd(g,x+d*1.686,j*1.988-5.223,.842,.647,true,0)
      }
    }
  }
  for(const [x,y] of [[34.4,68.267],[69.711,31.497],[-56.6,-5.336],[-37.242,-51.728],[-69.387,31.57],[-51.436,-40.772]]){
    flatPack(g,x,y,.824,6.362,11)
  }
  for(const [x,y] of standoffs)lathe(g,M.pewter,[[1.961,.788],[3.262,.788],[3.262,.916],[1.951,.916],[1.961,.788]],x,-y,0,36)
  m2(g,-3.415,52.318,4.571)
}

function pcb(){
  const g=group()
  const s=rectangle(169.74,169.74,1.486)
  for(const [x,y] of holes){
    s.holes.push(circle(1.887,x,y))
    lathe(g,M.pewter,[[1.811,-.826],[2.118,-.826],[2.118,.836],[3.161,.836],[3.161,.928],[1.797,.928],[1.811,-.826]],x,y,0,32)
  }
  blank(g,s,170,170,1.612,1284,silk,2048)
  reverse(g)
  const slot=group(g,busX-boardX,boardY-busY,.82)
  socketHardware(slot,true)
  socketContacts(slot)
  headers(g)
  for(const [x,y,k] of stages){
    const cell=group(g,x,y,.836)
    if(k)cell.rotation.z=tau/4
    const fet=group(cell,0,k?9.376:0,0)
    box(fet,M.carbon,6.556,5.917,1.883,0,7.072,.996,.197)
    box(fet,M.smoke,5.411,4.14,.386,0,7.284,1.88,.132)
    for(let i=0;i<9;i++)box(fet,M.solder,.317,1.391,.529,(i-4)*.644,4.35,.31,.109)
    for(const d of [-1,1])box(cell,M.solder,1.223,6.457,.468,d*2.751,0,.246,.053)
    box(cell,M.soft,5.129,2.741,2.348,0,-5.528,1.218,.231)
    for(const d of [-1,1])box(cell,M.solder,.763,2.682,1.839,d*2.407,-5.528,1.137,.124)
    box(cell,M.cream,.514,2.284,.09,-1.071,-5.528,2.394,.021)
  }
  for(const [x,y] of corners){
    lathe(g,M.nickel,[[1.146,.811],[2.337,.811],[2.337,12.996],[1.145,12.996],[1.146,.811]],x,y,0,12)
    ring(g,edge,2.416,.236,x,y,1.089,24)
  }
  for(const [x,y] of [[32.174,-28.983],[-42.351,-29.165],[70.643,67.849],[69.99,-74.108],[55.923,-72.264],[-60.416,-55.443],[-57.916,43.364]]){
    flatPack(g,x,y,.864,6.686,11)
  }
  for(let i=0;i<4;i++){
    const x=-58.475,y=-47.866+8.771*i
    disc(g,oxide,3.564,9.583,x,y,5.732,38)
    disc(g,hot,3.427,.344,x,y,10.442,38)
    ring(g,M.steel,3.353,.119,x,y,10.616,38)
    for(const d of [-1,1])box(g,M.pewter,4.606,.18,.069,x,y,10.631).rotation.z=d*.711
  }
  const rng=random(785)
  for(let j=-24;j<=24;j++)for(let i=-17;i<=16;i++){
    const x=i*2.416,y=j*2.761
    if(x< -21&&y> -26&&y<48||x> -23&&x<35&&y> -19&&y<42)continue
    if(y< -36||y>46&&x<23)continue
    if(stages.some(([a,b])=>Math.abs(a-x)<5.544&&Math.abs(b-y)<7.21))continue
    if(holes.some(([a,b])=>Math.hypot(a-x,b-y)<5.21)||rng()<.228)continue
    if(y<-24&&x>26||y>58&&x<29)continue
    smd(g,x,y,.851,.757,i%3===0,Math.floor(4*rng()))
  }
  for(const x of [-63.47,68.355]){
    for(let i=0;i<47;i++)smd(g,x,-55.1+i*2.486,.851,.761,i%2===1,i%4)
  }
  return batch(g)
}

function backplate(){
  const g=group()
  const s=rectangle(98.04,63.331,5.23)
  s.holes.push(rectangle(34.097,32.381,2.349))
  for(const x of [-30,30])s.holes.push(rectangle(15.727,28.341,2.116,x,0))
  for(const [x,y] of mounts){
    s.holes.push(circle(2.624,x,y))
    lathe(g,M.steel,[[1.441,-2.571],[2.486,-2.571],[2.486,.041],[1.621,.041],[1.621,4.1],[1.054,4.1],[1.054,-2.571],[1.441,-2.571]],x,y,0,36)
    ring(g,M.nickel,2.879,.247,x,y,-3.174,36)
  }
  plate(g,M.graphite,s,1.727,0,0,-2.638,.163,6)
  for(const d of [-1,1]){
    box(g,edge,72.773,2.218,1.517,0,d*28.768,-3.854,.644)
    box(g,edge,2.438,42.382,1.476,d*45.507,0,-3.854,.491)
    for(const x of [-16.53,16.53]){
      disc(g,M.pewter,3.236,1.175,x,d*25.975,-3.914,26)
      disc(g,M.soft,1.516,.131,x,d*25.975,-4.549,22)
    }
  }
  return batch(g)
}
function inductors(){
  const g=group()
  for(const [x,y,k] of stages){
    const a=group(g,x,y,0)
    if(k)a.rotation.z=tau/4
    box(a,M.solder,6.392,6.192,.469,0,0,1.318,.162)
    box(a,bead,6.912,6.743,5.289,0,0,4.124,.461,2)
    mark(a,'R15',4.788,2.241,0,0,6.783,'#8c857c',540,true)
  }
  return batch(g)
}

function temper(){
  const image=etching(384,2048,c=>{
    c.fillStyle='#28292b';c.fillRect(0,0,384,2048)
    for(let i=0;i<34;i++){
      c.strokeStyle='hsl('+(179+i*3)+',32%,'+(41+.66*i)+'%)'
      c.lineWidth=i%4===0?3:1.43
      c.beginPath();c.moveTo(13+i*8,2067)
      c.bezierCurveTo(31+i*8,1355,391+i*3,1396,268+i*5,840)
      c.bezierCurveTo(218+i*7,711,53+i*8,731,52+i*8,305);c.lineTo(52+i*8,0);c.stroke()
    }
    c.save()
    c.translate(2,113);c.rotate(-.417)
    for(let j=0;j<192;j++)for(let i=0;i<72;i++){
      if((i+j*5)%7===2)continue
      c.fillStyle=j%3===0?'#19181b':'#39414c'
      c.fillRect(i*13-880,13*j,7,2)
    }
    c.restore()
    for(let j=0;j<4;j++){
      c.strokeStyle=j%2?'#5c595d':'#79777c'
      c.lineWidth=6;c.beginPath()
      c.moveTo(0,355+j*25);c.lineTo(384,73+j*25);c.stroke()
    }
  })
  const m=finish(0xffffff,.287,.736,1.212)
  m.map=m.bumpMap=image
  m.bumpScale=.049;m.emissiveMap=image;m.emissive.set(0xffffff);m.emissiveIntensity=.062
  return m
}
function cooling(){
  const g=group()
  // The rear I/O cowl has a stepped shoulder under the fan frame.
  box(g,jacket,13.281,98.738,8.141,-53.76,2.294,8.142,.821,2)
  box(g,thermal,6.916,73.38,1.241,-49.604,9.126,3.437,.136)
  for(let j=0;j<36;j++){
    const y=-44.497+2.684*j
    box(g,oxide,13.318,1.269,26.717,-53.76,y,24.716,.322)
    box(g,edge,6.784,1.483,21.671,-50.641,y,23.173,.291)
  }
  box(g,M.carbon,53.099,10.741,6.32,.645,63.195,7.139,.842)
  box(g,thermal,46.499,6.793,1.135,.245,61.672,3.372,.276)
  for(let i=0;i<19;i++){
    const x=(i-9)*2.713+.661
    box(g,edge,1.334,10.804,15.671,x,63.191,17.982,.224)
  }
  pipe(g,M.nickel,[[-53.892,-44.113,12.431],[-53.892,45.814,12.431],[-51.775,54.664,12.325],
    [-44.181,62.231,12.448],[-36.442,63.221,12.597],[-23.681,63.221,12.597],[24.911,63.221,12.597]],2.877,96,18)
  box(g,edge,11.726,122.617,4.776,-54.581,4.813,37.914,.584,2)
  for(let i=0;i<3;i++)box(g,M.smoke,1.142,118.341,1.734,-58.084+i*2.611,4.674,40.012,.229)
  const cap=new T.Shape()
  cap.moveTo(-83.769,-65.963);cap.lineTo(-71.691,-65.963)
  cap.lineTo(-61.547,-54.762);cap.lineTo(-61.547,67.178)
  cap.lineTo(-67.678,73.415);cap.lineTo(-83.769,73.415);cap.closePath()
  plate(g,edge,cap,3.627,0,0,43.748,.362,6)
  box(g,jacket,4.377,121.524,6.341,-62.737,5.069,40.496,.421)
  sheet(g,temper(),20.141,120.336,-72.463,5.521,45.574)
  const herald=group(g,-72.216,8.875,45.751)
  herald.rotation.z=tau/4
  for(let i=0;i<3;i++){
    const s=new T.Shape()
    s.moveTo(-12.231+i*6.267,-5.96)
    s.lineTo(-8.614+i*6.267,-5.96);s.lineTo(2.779+i*6.267,5.92)
    s.lineTo(-.34+i*6.267,5.92);s.closePath()
    plate(herald,hologram,s,.329,0,0,0,.067,3)
  }
  mark(g,'R O G',19.307,6.559,-72.217,38.554,45.608,'#c6c6c9',760).rotation.z=tau/4
  mark(g,'B850-I',15.162,4.613,-72.941,-39.021,45.608,'#aeafb2',580,true).rotation.z=tau/4
  for(const y of [-56.642,65.831])screw(g,-77.761,y,45.778,.848)
  return batch(g)
}
function chipset(){
  const g=group()
  box(g,M.resin,21.412,21.376,.574,0,0,1.489,.153)
  box(g,M.carbon,20.978,20.931,1.533,0,0,2.502,.422)
  box(g,edge,14.883,13.318,.361,0,0,3.299,.169)
  for(let i=-11;i<=11;i++)for(let j=-11;j<=11;j++){
    disc(g,M.solder,.261,.432,i*.824,j*.824,1.041,8)
  }
  mark(g,'AMD',8.221,3.273,0,1.741,3.491,'#9a9894',720)
  mark(g,'B850',6.066,2.167,0,-2.047,3.491,'#9a9894',500,true)
  return batch(g)
}
function lowerShield(){
  const g=group()
  box(g,thermal,17.211,15.619,.707,ssdX,ssdY,3.861,.298)
  box(g,edge,85.817,25.114,2.17,ssdX,ssdY,5.252,.442)
  for(const d of [-1,1])box(g,M.carbon,84.612,1.127,2.798,ssdX,ssdY+11.756*d,6.681,.38)
  box(g,thermal,31.212,18.681,2.412,ssdX-19.643,ssdY,7.643,.384)
  m2(g,ssdX,ssdY,ssdZ)
  return batch(g)
}
export function topShield(){
  const g=group()
  box(g,thermal,68.6,18.917,1.183,-1.611,0,2.811,.419)
  box(g,jacket,95.761,27.635,4.114,0,0,5.332,.494,2)
  box(g,edge,93.774,26.917,.96,0,0,7.861,.281)
  for(let j=0;j<25;j++){
    const x=-42.186+j*3.393
    box(g,jacket,2.647,23.51,4.452,x,0,10.081,.231).rotation.z=-.376
    box(g,oxide,1.712,23.415,.396,x,0,12.293,.124).rotation.z=-.376
  }
  const p=group(g,8.48,0,12.271)
  const s=new T.Shape()
  s.moveTo(-25.524,-10.612);s.lineTo(16.235,-10.612)
  s.lineTo(25.672,10.611);s.lineTo(-16.087,10.611);s.closePath()
  plate(p,edge,s,.972,0,0,0,.182)
  mark(p,'STRIX',31.456,10.662,0,.374,.498,'#bbbdc1',820)
  for(let i=0;i<4;i++){
    box(g,hologram,1.526,23.101,.441,-30.71+i*2.713,0,12.651,.103).rotation.z=-.42
  }
  for(const [x,y] of corners){
    disc(g,M.graphite,2.876,6.613,x-ssdX,y-ssdY,9.07,34)
    screw(g,x-ssdX,y-ssdY,12.626,1.031)
  }
  return batch(g)
}

export function strix(){
  const node=study('logic','B850-I')
  const base=pcb(),slots=ramSockets(),back=backplate(),bank=inductors(),cowl=cooling(),b850=chipset(),lower=lowerShield()
  node.body.add(base,slots.g,back,bank,cowl,b850,lower)
  node.bounds=[envelope(base,[170,170,20],[0,0,3.132]),envelope(back,[98.51,63.77,8]),
    envelope(bank,[59.712,84.89,6.2],[-8.322,16.06,3.816]),envelope(cowl,[38,142,44],[-65.501,4.352,24]),
    envelope(cowl,[78,17,24],[-11.778,61.141,13.01]),envelope(b850,[21.61,21.61,3],[0,0,2.1]),
    envelope(lower,[89,25.68,9.76],[ssdX,ssdY,8.75])]
  node.frame=(t,portrait)=>{
    const a=smooth(.001,.711,t),b=smooth(.238,.994,t)
    slots.open(1)
    back.position.set(cpuX+106.52*a,cpuY+36*b,-71.711*a)
    back.rotation.set(-.218*b,.181*b,.124*b)
    bank.position.set(-84.111*b,-15.343*b,40.243*b)
    cowl.position.set(-118.222*a,12.816*b,29.38*a)
    cowl.rotation.y=.267*b
    lower.position.set(164.617*smooth(.149,.891,t),4.141*a,74.614*a)
    lower.rotation.set(-.586*b,.332*b,.121*b)
    b850.position.set(ssdX+136.811*b,ssdY+43.762*b,35.371*b)
    b850.rotation.set(-.527*b,.341*b,-.168*b)
    return {az:-27+49*a,el:22+2*a,bank:6-5*a+portrait*(12+68*b),
      fill:.846+.016*a,exposure:1.149+.241*b,diffuse:.454*b,tint:[.051,.04,.19]}
  }
  node.frame(0,0)
  return {node,slots}
}
