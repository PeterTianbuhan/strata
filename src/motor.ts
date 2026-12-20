import * as T from 'three'
import {batch,box,disc,group,lathe,part,pipe,plate,rectangle,ring,smooth,tau} from './parts'
import {metal as M,finish} from './surfaces'
import {study,envelope} from './model'

const wire=finish(0xe47336,.226,.861,.266)
const enamel=finish(0xaa421c,.312,.784,.31)
const laminate=finish(0x484e55,.246,.82,.86)
const yoke=finish(0x202326,.297,.849,.64)
const power=finish(0x103329,.377,.473,.52)
const windingCount=9
const teeth=Array.from({length:windingCount},(_,i)=>i*tau/windingCount)

// Two layers of a single conductor fold back over the pole. A rounded
// rectangle keeps each loop tangent to the corners of the bobbin.
class MagnetWire extends T.Curve<T.Vector3>{
  constructor(){super()}
  getPoint(t:number,v=new T.Vector3()){
    const winding=t*26
    const phi=tau*winding
    const change=smooth(12.73,13.23,winding)
    const x=7.216+.294*(13-Math.abs(13-winding))
    const y=1.552+.295*change,z=2.874+.294*change
    const a=Math.sin(phi),b=Math.cos(phi)
    const k=(a**6+b**6)**(-1/6)
    return v.set(x,y*a*k,-z*b*k)
  }
}
const coilGeometry=new T.TubeGeometry(new MagnetWire(),26*42,.144,11,false)
function coil(){
  const g=group()
  part(g,coilGeometry,wire)
  // A split pole has to pass all the way through this insulating sleeve.
  const former=(x:number,w:number,h:number,r:number,depth:number,m:T.Material)=>{
    const outline=rectangle(w,h,r)
    outline.holes.push(rectangle(5.245,2.39,.131))
    plate(g,m,outline,depth,x,0,0,.042,6,2).rotation.y=Math.PI/2
  }
  for(const x of [6.831,11.437]){
    former(x,6.754,4.147,.316,.357,M.graphite)
    former(x+(x<9?-.163:.163),6.166,3.496,.287,.099,M.smoke)
  }
  former(9.14,5.366,2.641,.422,4.426,yoke)
  for(const d of [-1,1]){
    const x=d===1?7.216:7.226
    pipe(g,d===1?enamel:wire,[[x,0,-2.823-d*.14],[x-.16,d*.63,-3.104],
      [x-.11,d*1.737,-3.371],[x+.178,d*1.971,-3.486],[x+.764,d*2.086,-3.686]],.119,23,9)
    disc(g,M.solder,.219,.32,x+.764,d*2.086,-3.741,18)
  }
  return batch(g)
}
function shoes(){
  const g=group()
  const n=11
  for(let i=0;i<n;i++){
    const z=(i-5)*.466
    // Sweep the laminated pole face under the permanent magnet ring.
    const slice=lathe(g,i===0||i===n-1?M.steel:laminate,[[11.72,-.201],[12.99,-.201],
      [13.104,-.157],[13.104,.162],[12.994,.201],[11.72,.201],[11.72,-.201]],0,0,z,27,.496)
    slice.rotation.z=tau/4-.248
    box(g,M.steel,.891,2.74,.414,11.794,0,z,.076)
  }
  for(const y of [-1.027,1.027]){
    disc(g,yoke,.292,5.28,12.249,y,0,22)
    disc(g,M.nickel,.236,.123,12.249,y,2.552,22)
  }
  return batch(g)
}

function driver(){
  const g=group()
  lathe(g,power,[[2.72,-4.764],[13.18,-4.764],[13.377,-4.661],[13.377,-4.169],
    [13.222,-4.093],[2.72,-4.093],[2.72,-4.764]],0,0,0,136)
  ring(g,M.gold,12.89,.073,0,0,-4.088,120)
  ring(g,M.graphite,12.47,.063,0,0,-4.094,120)
  for(const r of [3.33,3.6,4.43,4.89,5.964,6.21,7.08])ring(g,r===3.6?M.gold:M.resin,r,.057,0,0,-4.081,84)
  for(let i=0;i<teeth.length;i++){
    const g1=group(g)
    g1.rotation.z=teeth[i]
    for(const d of [-1,1]){
      box(g1,M.copper,1.167,.771,.081,8.06,d*2.072,-4.047,.032)
      disc(g1,M.solder,.304,.173,7.984,d*2.086,-3.958,24,.372)
      box(g1,power,2.61,.16,.065,6.488,d*2.079,-4.021,.031)
      box(g1,M.gold,.87,.232,.112,9.731,d*2.379,-4.043,.048)
    }
    for(let j=0;j<11;j++){
      const angle=(j-5)*.056
      disc(g1,M.gold,.112,.054,11.91*Math.cos(angle),11.91*Math.sin(angle),-4.077,12)
    }
    if(i%3===2){
      box(g1,M.soft,2.711,2.724,.64,9.56,0,-3.773,.119,2)
      for(let j=-2;j<=2;j++)for(const d of [-1,1]){
        box(g1,M.solder,.831,.29,.329,9.56+d*1.43,j*.512,-3.882,.067)
      }
      disc(g1,M.steel,.138,.053,8.816,.777,-3.462,12)
    }else{
      for(const v of [-1,1]){
        box(g1,M.nickel,1.937,.914,.413,10.189,.811*v,-3.876,.061)
        box(g1,v>0?M.cream:M.graphite,1.142,.963,.464,10.189,.811*v,-3.84,.092)
      }
    }
    const p=group(g1,0,0,-4.811)
    for(let j=0;j<5;j++){
      const stripe=lathe(p,j===2?M.gold:power,[[8.33+.31*j,0],[8.395+.31*j,0],
        [8.395+.31*j,.066],[8.33+.31*j,.066],[8.33+.31*j,0]],0,0,0,14,.542)
      stripe.rotation.z=.144
    }
  }
  return batch(g)
}
function collar(){
  const g=group()
  lathe(g,yoke,[[2.432,-3.887],[6.21,-3.887],[6.292,-3.662],[6.292,2.477],
    [6.16,2.662],[5.632,2.662],[5.632,.723],[2.543,.723],[2.432,.443],[2.432,-3.887]],0,0,0,112)
  for(let i=0;i<11;i++){
    const z=(i-5)*.466
    ring(g,laminate,6.193,.168,0,0,z,86)
    for(const angle of teeth){
      const a=group(g)
      a.rotation.z=angle
      box(a,laminate,5.562,2.23,.413,8.864,0,z,.079)
    }
  }
  ring(g,M.steel,5.917,.172,0,0,2.696,96)
  ring(g,M.polish,5.94,.036,0,0,2.864,96)
  ring(g,wire,3.68,.114,0,0,.774,96)
  disc(g,M.obsidian,2.778,.132,0,0,.346,96)
  for(const a of teeth){
    const x=4.832*Math.cos(a),y=4.832*Math.sin(a)
    disc(g,laminate,.299,.106,x,y,.776,22)
    disc(g,M.graphite,.191,.077,x,y,.844,22)
  }
  return batch(g)
}
const shoeTemplate=shoes(),coilTemplate=coil(),plateTemplate=driver(),yokeTemplate=collar()

export function motor(id:string){
  const node=study(id,'无刷电机')
  const base=plateTemplate.clone(),core=yokeTemplate.clone()
  node.body.add(base,core)
  node.bounds=[envelope(core,[23.7,23.7,7],[0,0,0],true),envelope(base,[27,27,2],[0,0,-4.36],true)]
  const winding=group(node.body)
  const poles=teeth.map(angle=>{
    const shoe=shoeTemplate.clone(),coil=coilTemplate.clone()
    winding.add(shoe,coil)
    shoe.rotation.z=coil.rotation.z=angle
    node.bounds.push(envelope(shoe,[2.22,6.6,5.64],[12.13,0,0]),envelope(coil,[5.1,4.695,7.69],[9.139,0,-.38]))
    return {shoe,coil,angle}
  })
  node.frame=(t,portrait)=>{
    const a=smooth(.01,.75,t),b=smooth(.04,.61,t),c=smooth(.19,.88,t),d=smooth(.583,1,t)
    base.position.z=-26.731*a-41.28*d-7.4*portrait*d
    core.position.z=-36.88*d
    winding.rotation.y=(-.516+.482*portrait)*smooth(.763,1,t)
    winding.rotation.x=(-.153-.41*portrait)*smooth(.763,1,t)
    base.rotation.y=(-.362+.329*portrait)*d
    core.rotation.y=(-.261+.233*portrait)*d
    base.rotation.x=-.231*portrait*d
    core.rotation.x=-.258*portrait*d
    for(const {shoe,coil,angle} of poles){
      const x=Math.cos(angle),y=Math.sin(angle)
      shoe.position.set(x*(8.64*b+3.68*c),y*(8.64*b+3.68*c),3.22*c+8*portrait*d)
      coil.position.set(x*7.817*c,y*7.817*c,1.66*d)
    }
    return {az:-24-29*a+44*portrait*c,el:21+c+34*portrait*c,bank:8-11*b+7*portrait*b,
      fill:.89+.006*portrait,exposure:.977,tint:[.468,.091,-.051]}
  }
  return node
}
