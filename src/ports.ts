import * as T from 'three'
import {attach,study,envelope} from './model'
import {batch,box,circle,group,lathe,plate,rectangle,smooth,tau,type Parent} from './parts'
import {metal as M,finish} from './surfaces'
import {screw} from './fasteners'

const darkPlate=finish(0x37383a,.409,.726,.83)
const powder=finish(0x28292c,.368,.54,1.17)
const shell=finish(0x676862,.271,.935,.728)
const portEnd=finish(0x303135,.316,.81,.861)
const polymer=finish(0x131414,.457,.37,.793)
const contact=finish(0xedb450,.221,.946,.54)
const lockSites=[[1.73,42.54],[29.7,42.54],[29.7,-42.02],[1.73,-42.02]]
const portsY=[-34.34,-12.97,8.11,29.37]
const throat=8.14
function opening(i:number,inset=0){
  // In the plane of the rear bracket the long edge of each socket stands
  // vertically. DisplayPort has one clipped corner. HDMI has two shoulders.
  const half=(i?3.34:2.945)-inset,len=(i?8.56:7.287)-inset
  const a=throat-half,b=throat+half,v=portsY[i]-len,u=portsY[i]+len
  const s=new T.Shape(),r=.43
  s.moveTo(a+r,v)
  if(i){
    s.lineTo(b-2.44,v);s.lineTo(b,v+2.44)
    s.lineTo(b,u-r)
    s.quadraticCurveTo(b,u,b-r,u)
  }else{
    s.lineTo(b-2.87,v)
    s.lineTo(b-2.18,v+.61);s.lineTo(b-1.33,v+.61);s.lineTo(b,v+1.9)
    s.lineTo(b,u-1.9);s.lineTo(b-1.33,u-.61);s.lineTo(b-2.18,u-.61);s.lineTo(b-2.87,u)
  }
  s.lineTo(a+r,u);s.quadraticCurveTo(a,u,a,u-r)
  s.lineTo(a,v+r);s.quadraticCurveTo(a,v,a+r,v)
  s.closePath()
  return s
}
function blankingPlate(){
  const g=group()
  const s=new T.Shape()
  s.moveTo(-3,49.3)
  for(const [x,y] of [[34.16,49.3],[34.16,-52],[32,-54],[32,-68],[30,-70],[24,-70],[22,-68],
    [22,-55],[20,-54],[12,-54],[11,-55],[11,-68],[9,-70],[2,-70],[1,-68],[1,-55],[-3,-54]])
    s.lineTo(x,y)
  s.closePath()
  const lip=group(g)
  lip.rotation.x=tau/4
  const fold=rectangle(37.3,10.89,.86,15.5,4.24)
  for (const x of [4.3,24.4])fold.holes.push(rectangle(4.17,7.1,1.95,x,4.41))
  plate(lip,darkPlate,fold,1.3,0,0,-49.36,.17)
  s.holes.push(rectangle(32.8,86.7,2.6,15.74,.41))
  plate(g,darkPlate,s,1.37,0,0,0,.167,9)
  const terrace=rectangle(33.76,87.74,3.27,15.74,.41)
  for(let i=0;i<4;i++){
    terrace.holes.push(opening(i,-.38))
    terrace.holes.push(rectangle(15.62,17.55,.82,22.27,-28.74+19.27*i))
  }
  for(const [x,y] of lockSites){
    terrace.holes.push(circle(1.36,x,y))
    lathe(g,M.graphite,[[1.26,1.026],[2.44,1.026],[2.38,1.261],[1.93,1.22],
      [1.31,1.11],[1.26,1.026]],x,y,0,44)
  }
  plate(g,powder,terrace,1.46,0,0,.444,.216,10,3)
  const edge=rectangle(34.36,88.65,3.38,15.74,.41)
  edge.holes.push(rectangle(33.48,87.49,3.09,15.74,.41))
  plate(g,darkPlate,edge,.61,0,0,.71,.173)
  return batch(g)
}
function washer(p:Parent){
  lathe(p,M.steel,[[1.14,.0],[2.28,0],[2.41,.109],[2.41,.386],[2.31,.46],[1.16,.46],[1.14,0]])
  return p
}
function fixing(){
  const node=study('bolt','固定螺钉')
  const bolt=screw(node.body,0,0,0,1,6.48,true)
  const spacer=group(node.body)
  washer(spacer)
  const boss=group(node.body)
  lathe(boss,M.graphite,[[1.29,-6.83],[2.56,-6.83],[2.56,-1.86],[2.4,-1.63],
    [1.46,-1.63],[1.29,-1.83],[1.29,-6.83]],0,0,0,84)
  for(let j=0;j<9;j++){
    lathe(boss,M.steel,[[1.29,0],[1.29,.26],[1.15,.18],[1.15,.1],[1.29,0]],0,0,-2.35-.464*j,54)
  }
  batch(boss)
  node.bounds=[envelope(bolt,[4.23,4.23,7.1],[0,0,-2.96],true),
    envelope(boss,[5.12,5.12,5.2],[0,0,-4.23],true),envelope(spacer,[4.88,4.88,.5],[0,0,.24],true)]
  node.frame=(t,portrait)=>{
    const k=smooth(0,.81,t),j=smooth(.24,1,t)
    bolt.rotation.z=k*tau*8
    bolt.position.z=k*3.72+j*8.15
    spacer.position.z=-.68+4.13*j
    boss.position.z=-1.67*j
    return {az:-29-26*k+33*portrait,el:17+12*k+34*portrait,bank:-7-4*k+15*portrait,fill:.741+.047*j,exposure:1.01}
  }
  return node
}
export function bracket(){
  const node=study('bracket','接口挡板')
  const panel=blankingPlate()
  node.body.add(panel)
  const hero=attach(node,fixing(),...lockSites[0] as [number,number],1.89)
  hero.scale.setScalar(.924)
  const others=lockSites.slice(1).map(([x,y])=>{
    const family=group(node.body,x,y,1.89)
    for(const part of hero.children)family.add(part.clone())
    family.scale.setScalar(.924)
    return family
  })
  node.branches[0].hitArea=[...others,panel]
  node.bounds=[envelope(panel,[37.3,120,2],[15.6,-10,0]),envelope(panel,[37.3,1.5,11.8],[15.6,49.4,4.6]),
    ...[hero,...others].map(g=>envelope(g,[5,5,8],[0,0,-2.92],true))]
  node.body.rotation.y=-tau/4
  node.frame=(t,portrait)=>{
    const a=smooth(.02,.83,t),b=smooth(.27,1,t)
    panel.position.z=-18*b
    for(const [i,o] of [hero,...others].entries()){
      o.rotation.z=tau*(2.5*a+i*.049)
      o.position.z=1.89+9.38+12*a+23*b
    }
    return {az:-11-27*a,el:11+14*b,bank:68+9*a-portrait*61,fill:.805+.045*b,exposure:1.49}
  }
  node.frame(0,0)
  return node
}

// The plate releases before its captive hardware moves sideways. They all
// belong to one node but turn independently during the initial unscrewing.
export function loosen(panel:T.Group,t:number) {
  const s=smooth(0,.195,t)
  for(const [i,o] of panel.children.slice(1).entries()){
    o.position.z=1.89+9.38*s
    o.rotation.z=tau*(s*12.5+i*.049)
  }
}
function socket(index:number,id:string){
  const node=study(id,index?'DisplayPort':'HDMI')
  const shield=group(node.body),housing=group(node.body),tongue=group(node.body)
  const pins=group(node.body),rear=group(node.body)
  const y=portsY[index],len=index?17.11:14.57
  for(const [outer,inside,material,h,z] of [[0,.277,portEnd,1.09,.3],[.11,.347,shell,10.77,-5.35],
    [.364,.775,polymer,7.29,-4.57]] as const){
    const outline=opening(index,outer)
    outline.holes.push(opening(index,inside))
    plate(outer>.33?housing:shield,material,outline,h,0,0,z,.051,6)
  }
  box(housing,polymer,5.39,len-2.23,2.23,throat,y,-8.34,.22)
  for(const d of [-1,1]){
    for(let j=-3;j<=3;j++)box(housing,M.carbon,.086,.42,5.57,throat+d*2.978,y+j*1.33,-4.44,.041)
    box(housing,M.soft,1.39,len-1.13,.73,throat+d*2.13,y,-8.87,.12)
  }
  for(const dx of [-1,1]){
    box(shield,M.nickel,.266,len-.65,6.38,throat+dx*3.23,y,-7.11,.121)
    for(const dy of [-1,1]){
      const wing=group(shield,throat+dx*3.38,y+dy*3.71,-4.21)
      box(wing,M.obsidian,.077,2.46,4.47,0,0,0,.03)
      box(wing,portEnd,.173,1.97,3.99,-dx*.026,0,-.142,.08).rotation.y=.044*dx
      box(wing,M.steel,.182,1.25,.41,.023*dx,0,.855,.085)
      box(shield,M.steel,1.57,.57,2.71,throat+dx*2.34,y+dy*(len*.5-.21),-10.8,.127)
    }
  }
  const x0=throat+(index?.42:-.115)
  const short=len-4.02
  box(tongue,M.carbon,index?1.21:.91,short,6.26,x0,y,-4.244,.127)
  box(tongue,polymer,1.66,short+1.24,1.12,x0,y,-7.19,.087)
  if(index)for(const d of [1,-1])box(tongue,M.carbon,1.63,.51,5.48,x0+.19,y+d*(short/2-.192),-3.948,.095)
  // Two banks of contacts. The HDMI tongue has a staggered tenth pin
  // on only one face. The spring bends and solder feet are separate metal.
  const pitch=index?1.064:.956
  for(const d of [-1,1]) for(let j=0;j<(index||d>0?10:9);j++){
    const v=y+(j-4.5)*pitch+(!index&&d<0?pitch*.5:0)
    const x=x0+d*(index?.61:.465)
    const z=-2.5-(j%3===1?.32:0)
    box(pins,contact,.128,.36,7.71+z,x,v,(z-7.71)*.5,.052)
    box(pins,contact,.134,.35,.94,x+d*.059,v,z-.597,.054).rotation.y=-.121*d
    box(pins,shell,.216,.391,3.776,x,v,-9.46,.073)
    box(pins,shell,2.46,.371,.251,x-1.22,v,-11.25-.53*d,.091)
  }
  box(rear,M.soft,6.1,len-.42,2.12,throat,y,-10.79,.311)
  for(let i=0;i<10;i++)box(rear,M.graphite,4.84,.52,1.22,throat,y+(i-4.5)*pitch,-11.76,.14)
  for(const o of [shield,housing,tongue,pins,rear])batch(o)
  node.bounds=[envelope(shield,[7.18,len,13.26],[throat,y,-5.4]),envelope(rear,[6.9,len,3.61],[throat,y,-10.54]),
    envelope(tongue,[2.21,len-2,7.23],[x0,y,-4.54]),envelope(pins,[3,len-3,10.43],[x0,y,-6.92]),
    envelope(housing,[6.6,len,8.9],[throat,y,-5.26])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.72,t),b=smooth(.12,.937,t),c=smooth(.27,1,t)
    rear.position.z=-22*c
    shield.position.z=(17+5*portrait)*a
    housing.position.z=4.76*b
    tongue.position.z=-4.33*b
    pins.position.z=-14*c
    return {az:-22-36*a+44*portrait*b,el:19+6*a+39*portrait*a,
      bank:72-69*a+21*portrait,fill:.827+.021*b,exposure:1.155,tint:[.22,.15,.042]}
  }
  return node
}
export function sockets(){
  const node=study('ports','视频输出')
  node.body.rotation.y=-tau/4
  const ports=portsY.map((y,i)=>{
    const p=attach(node,socket(i,i?'dp-'+i:'hdmi'))
    node.bounds.push(envelope(p,[7.6,17.55,13.78],[throat,y,-5.49]))
    return p
  })
  node.frame=(t,portrait)=>{
    const s=smooth(0,1,t)
    ports.forEach((o,i)=>{
      o.position.y=(i-1.5)*s*(8.87+3*portrait)
      o.position.z=(i-1.5)*s*1.69
    })
    return {az:-22+10*s,el:13+3*s,bank:79+5*s-78*portrait,fill:.814+.039*s,exposure:1.14}
  }
  return node
}
