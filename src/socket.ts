import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,circle,disc,group,lathe,orb,pipe,plate,rectangle,ring,smooth,tau} from './parts'
import {finish,mark,metal as M} from './surfaces'
import {lands} from './am5'
import {screw} from './fasteners'

const contactGold=finish(0xe1b562,.243,.918,1.242)
const beryllium=finish(0xb77745,.354,.867,.84)
const graphite=finish(0x242422,.359,.367,.93)
const satin=finish(0xb8b8b2,.381,.905,1.287)

function finger(fine=false){
  const g=group()
  // Blank cut from spring strip. The return at the tip bears on the CPU
  // land while the root is captive in the moulding below.
  const spring=new T.Shape()
  spring.moveTo(-.261,1.344);spring.lineTo(-.061,1.344)
  spring.lineTo(-.061,2.354);spring.lineTo(-.165,2.602)
  spring.bezierCurveTo(-.257,2.837,-.244,2.946,-.084,3.114)
  spring.lineTo(.163,3.388)
  spring.bezierCurveTo(.324,3.562,.263,3.684,.112,3.764)
  spring.bezierCurveTo(.014,3.819,-.127,3.787,-.188,3.677)
  spring.lineTo(-.227,3.596);spring.lineTo(-.165,3.564)
  spring.bezierCurveTo(-.069,3.771,.044,3.729,.124,3.666)
  spring.quadraticCurveTo(.244,3.57,.079,3.399)
  spring.lineTo(-.168,3.137)
  spring.quadraticCurveTo(-.369,2.923,-.239,2.596)
  spring.lineTo(-.162,2.378);spring.lineTo(-.259,2.268);spring.closePath()
  plate(g,contactGold,spring,.244,0,0,0,.012,fine?22:4,fine?3:1).quaternion.set(.5,.5,.5,.5)
  box(g,beryllium,.364,.102,1.027,0,-.141,1.933,.017)
  box(g,M.nickel,.384,.381,.154,0,-.066,1.474,.031)
  return g
}

function fingers(){
  const node=study('contact','LGA')
  const blank=finger(),field=group(node.body),hero=group(node.body)
  const focus=group(node.body)
  const chosen=lands.findIndex(([x,y])=>x>.31&&x<.51&&y>5.92&&y<7.112)
  const [x,y]=lands[chosen]
  for(const [i,[x,y,d]] of lands.entries()){
    const instance=i===chosen?finger(true):blank.clone()
    instance.rotation.z=d>0?0:Math.PI
    if(i===chosen)hero.add(instance)
    else{
      instance.position.set(x,y,0)
      field.add(instance)
    }
  }
  batch(field)
  batch(hero)
  node.bounds=[envelope(focus,[38.32,37.82,2.549])]
  node.clearance=(axis,span,t)=>{
    // At grazing angles the row nearest the lens can pass through it.
    // Slide the array back along the optical axis while the pin is lifted.
    // Start the move far enough ahead that the nearest edge stays clear
    // even while the tray is still travelling through a partial offset.
    const depth=axis.dot(field.position.clone().sub(focus.position))
      +Math.abs(axis.x)*18.5+Math.abs(axis.y)*19.1+axis.z*(axis.z<0?1.31:3.82)
    const pull=Math.max(0,depth+.64*span)
    const gap=focus.position.z-3.82-field.position.z
    const safety=axis.z+gap/(pull+2.8*span)
    const gain=smooth(.29,.625,t)*(1-smooth(.002,.041+.122*(1-smooth(.72,.826,t)),safety))
    if(gain)field.position.addScaledVector(axis,-gain*pull)
  }
  node.frame=(t,portrait)=>{
    const a=smooth(.017,.813,t),b=smooth(.406,1,t),c=smooth(.604,.968,t)
    const zoom=Math.exp(-2.557*a-.551*c)
    focus.scale.set(zoom,zoom,1+.188*c)
    hero.position.set(x,y,4.742*c)
    hero.rotation.z=1.18*c
    field.position.set(0,0,.211*c)
    focus.position.set(x*a,y*a,2.584+1.023*a+3.572*c)
    return {az:-18+66*a+39*b,el:16+41*a+15*b+3*c,bank:-5+31*a-1*c+portrait*(16+52*c),
      fill:.784+.216*a-.105*b,exposure:.995-.211*b,diffuse:.242*a,rack:.94*b,tint:[.29,.105,.025]}
  }
  node.frame(0,0)
  return node
}
function mould(){
  const g=group()
  const frame=rectangle(43.882,44.598,2.287)
  frame.holes.push(rectangle(40.476,40.322,.616))
  plate(g,graphite,frame,3.811,0,0,3.267,.094,6)
  const ledge=rectangle(41.032,41.324,.796)
  ledge.holes.push(rectangle(38.012,38.423,.424))
  plate(g,M.soft,ledge,1.831,0,0,2.264,.071,5)
  box(g,graphite,38.071,38.674,1.281,0,0,1.987,.197)
  box(g,M.soft,38.234,1.324,.696,0,0,2.791,.138)
  for(const d of [-1,1]){
    box(g,M.carbon,1.162,38.752,.281,d*19.418,0,3.393,.049)
    box(g,M.carbon,37.931,.757,.311,0,d*19.626,3.376,.068)
    disc(g,graphite,1.071,2.631,-2.814,d*20.113,3.72,34)
    for(const u of [-1,1]){
      box(g,graphite,1.493,2.693,2.055,d*21.803,u*15.531,2.729,.183)
      disc(g,M.black,.639,.077,u*19.64,d*20.96,5.184,16)
    }
  }
  for(const [x,y] of lands){
    disc(g,M.black,.319,.052,x,y,2.637,9)
    disc(g,M.gold,.284,.098,x,y,1.321,10)
  }
  mark(g,'AM5',4.131,1.191,12.296,21.213,5.196,'#898885',500,true)
  return batch(g)
}

function balls(){
  const g=group()
  for(const [x,y] of lands){
    orb(g,M.solder,.281,x,y,1.092,8)
    disc(g,M.solder,.129,.051,x,y,1.346,10,.162)
  }
  return batch(g)
}
function anchor(){
  const g=group()
  const seat=rectangle(49.032,58.423,2.74)
  seat.holes.push(rectangle(45.528,45.542,1.973))
  for(const x of [-16.53,16.53])for(const y of [-25.975,25.975])seat.holes.push(circle(1.706,x,y))
  plate(g,M.pewter,seat,1.739,0,0,2.171,.133,7)
  for(const x of [-16.53,16.53])for(const y of [-25.975,25.975]){
    ring(g,M.steel,2.372,.143,x,y,3.052,32)
    screw(g,x,y,3.451,1.067)
  }
  for(const d of [-1,1]){
    for(const u of [-1,1]){
      const cross=group(g,10.031*d,24.314*u,4.842)
      cross.rotation.y=tau/4
      lathe(cross,satin,[[1.179,-1.917],[1.911,-1.917],[2.014,-1.773],[2.014,1.783],[1.91,1.917],
        [1.179,1.917],[1.179,-1.917]],0,0,0,36)
    }
    box(g,satin,2.518,5.279,3.531,d*22.014,-24.75,3.446,.386)
  }
  disc(g,M.steel,1.031,26.341,0,24.314,4.824,36).rotation.y=tau/4
  box(g,M.pewter,3.892,3.762,5.495,23.291,18.316,4.871,.317)
  box(g,M.pewter,3.928,3.46,1.267,25.89,18.316,7.043,.247)
  return batch(g)
}

function loadPlate(){
  const pivot=group(),g=group(pivot,0,-24.314,-4.842)
  const border=new T.Shape()
  border.moveTo(-17.927,21.695);border.lineTo(-22.788,18.124);border.lineTo(-22.788,-18.241)
  border.lineTo(-18.249,-21.924);border.lineTo(-4.061,-21.924);border.lineTo(-4.061,-26.291)
  border.lineTo(4.061,-26.291);border.lineTo(4.061,-21.924);border.lineTo(18.249,-21.924)
  border.lineTo(22.788,-18.241);border.lineTo(22.788,18.124);border.lineTo(17.927,21.695);border.closePath()
  border.holes.push(rectangle(38.491,38.566,3.144))
  for(const d of [-1,1])for(const y of [-12.996,12.996])border.holes.push(rectangle(1.467,5.621,.721,d*21.069,y))
  plate(g,satin,border,1.41,0,0,6.861,.132,7)
  for(const d of [-1,1]){
    box(g,satin,2.839,7.198,1.431,d*18.633,0,6.861,.326,2)
    box(g,satin,.896,31.421,2.356,d*22.484,0,6.164,.241,2)
    box(g,satin,3.274,3.997,1.328,d*5.592,22.504,6.371,.181).rotation.x=-.436
    lathe(g,satin,[[1.076,-1.613],[1.901,-1.613],[1.966,-1.421],[1.966,1.411],[1.846,1.616],
      [1.076,1.616],[1.076,-1.613]],d*5.592,24.314,4.842,44).rotation.y=tau/4
    box(g,M.nickel,1.698,23.821,.431,d*23.112,0,5.452,.171)
    box(g,M.pewter,.511,25.746,.342,d*23.713,0,5.531,.13)
  }
  box(g,M.steel,6.653,3.417,.814,0,-24.088,5.846,.193)
  mark(g,'SOCKET AM5',10.415,1.491,-10.842,-20.56,7.58,'#525456',530,true)
  mark(g,'LOTES',5.947,1.534,12.078,20.434,7.579,'#5d615e',500,true)
  return batch(pivot)
}
function handle(){
  const g=group()
  const path=[
    [-14.551,0,0],[-7.212,0,0],[-5.026,-.037,.161],[-3.153,-.586,2.841],[3.153,-.586,2.841],
    [5.026,-.037,.162],[7.213,0,0],[22.192,0,0],[24.726,.628,0],[26.443,2.571,.122],
    [26.965,6.663,.162],[26.965,45.282,.171],[27.223,47.727,.136],[28.757,49.236,.221],[31.252,49.791,.486]
  ] as [number,number,number][]
  pipe(g,M.nickel,path,.994,126,16)
  orb(g,M.nickel,.994,31.252,49.791,.486)
  disc(g,M.nickel,.978,.047,-14.555,0,0,36).rotation.y=tau/4
  return batch(g)
}

export function socket(){
  const node=study('socket','AM5')
  const base=anchor(),latch=loadPlate(),lever=handle(),carrier=mould(),solder=balls()
  node.body.add(base,latch,lever,carrier,solder)
  const pins=attach(node,fingers())
  node.bounds=[
    envelope(base,[53,59,7],[1,0,4]),envelope(latch,[47,53,4],[0,-24.4,1.099]),
    envelope(lever,[49,5,5],[8.47,1.322,1.226]),envelope(lever,[7,51,2.4],[28.992,25,.468]),
    envelope(carrier,[45,45,4],[0,0,3.17]),envelope(pins,[38.27,37.94,2.645],[0,0,2.552]),
    envelope(solder,[38,38,.58],[0,0,1.092])]
  function clamp(open:number,shift=0){
    const swing=smooth(.09,.518,open)
    const unlatch=smooth(.0,.155,open)*(1-smooth(.174,.432,open))
    const fold=smooth(.3,.92,open)
    base.position.set(-17*shift,0,63*shift)
    latch.position.copy(base.position)
    latch.position.y+=24.314;latch.position.z+=4.842
    latch.rotation.x=-1.94*fold+1.412*shift
    lever.position.copy(base.position)
    lever.position.y-=24.314;lever.position.z+=4.842
    lever.rotation.set(1.817*swing-1.25*shift,0,-.068*unlatch,'ZXY')
    pins.visible=solder.visible=open>.71
  }
  node.frame=(t,portrait)=>{
    const a=smooth(.011,.756,t),b=smooth(.266,1,t)
    clamp(1,a)
    carrier.position.set(13.41*b,-2.841*b,-14.47*b-6*portrait*b)
    solder.position.set(28.731*b,-6.376*b,-49.422*b-27*portrait*b)
    pins.position.z=19.61*b
    return {az:37+17*b-44*portrait*b,el:41-16*b+39*portrait*b,bank:-12+6*a+7*b*portrait,
      fill:.829+.029*b,exposure:1.074+.146*b,tint:[.263,.106,.052]}
  }
  node.frame(0,0)
  return {node,clamp}
}
