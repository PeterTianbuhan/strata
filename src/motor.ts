import * as T from 'three'
import {batch,box,disc,group,lathe,part,pipe,plate,rectangle,ring,smooth,tau} from './parts'
import {metal as M,finish,etching} from './surfaces'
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
  }
  underside(g)
  return batch(g)
}
// Keep the winding tails aligned with their plated holes on both sides.
// The motor sits close to a backing plate. All solder relief fits in .37 mm.
function underside(g:T.Group){
  const rad=13.172
  const mask=etching(1536,1536,c=>{
    c.translate(768,768)
    c.scale(768/rad,768/rad)
    c.fillStyle='#0b2a24';c.fillRect(-14,-14,28,28)
    function trace(col:string,w:number,...points:number[][]){
      c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round'
      c.beginPath()
      points.forEach(([x,y],j)=>{if(j)c.lineTo(x,y);else c.moveTo(x,y)})
      c.stroke()
    }
    function lane(start:number,end:number,r:number,w:number,color:string){
      c.lineWidth=w;c.strokeStyle=color
      c.beginPath();c.arc(0,0,r,start,end);c.stroke()
    }
    for(const [i,a] of teeth.entries()){
      c.save();c.rotate(a)
      const phase=i%3
      const gold='#b89c64',silk='#c8d3bb'
      for(let l=0;l<3;l++){
        const ink=['#165345','#1f5943','#26654b'][l]
        const r=3.76+l*.461
        lane(-.352,.352,r,.275,ink)
        if(phase===l)trace(ink,.24,[r,0],[5.346,0],[7.418,2.086],[7.984,2.086])
        if(phase===(l+1)%3)trace(ink,.21,[r,-.504],[5.794,-.504],[7.38,-2.086],[7.984,-2.086])
      }
      for(const side of [-1,1]){
        const y=side*2.086
        trace('#317255',.28,[7.984,y],[8.977,y],[10.438,side*.631],[11.454,side*.631])
        trace('#246143',.152,[9.062,side*2.67],[9.811,side*2.67],[11.248,side*1.234],[12.05,side*1.234])
        trace('#316a52',.394,[5.463,side*1.414],[6.263,side*1.414],[7.086,side*2.086],[7.984,y])
        c.strokeStyle=gold;c.lineWidth=.081;c.beginPath();c.arc(7.984,y,.698,-1.77,.668);c.stroke()
      }
      for(let l=0;l<3;l++)lane(-.34,.337,12.83-.268*l,.152,['#38634d','#22523c','#20543b'][l])
      if(i===0){
        c.fillStyle='#143b2e';c.fillRect(9.94,-2.862,2.284,5.724)
        c.lineWidth=.089;c.strokeStyle=silk;c.strokeRect(9.93,-2.961,2.312,5.922)
      }else if(phase===2){
        trace(silk,.076,[11.358,-2.801],[11.358,2.546],[11.117,2.787],[8.903,2.787])
        for(let n=-2;n<=2;n++)trace('#39805c',.214,[7.99,n*.51],[9.413,n*.51],[10.319,n*.817])
      }else{
        trace(silk,.093,[10.628,-1.39],[8.781,-1.39],[8.781,1.39],[10.628,1.39])
        for(let l=0;l<3;l++)trace('#2d7358',.121,[5.573+l*.31,0],[6.392+l*.31,.83],[8.779,.83+l*.245])
      }
      lane(-.259,.214,3.088,.078,silk)
      c.restore()
    }
    lane(0,tau,13.014,.061,'#a19262')
  })
  const green=finish(0xffffff,.322,.434,.72)
  green.map=green.bumpMap=mask;green.bumpScale=.024
  part(g,new T.RingGeometry(2.741,rad,148).rotateX(Math.PI),green,0,0,-4.776)
  ring(g,M.bronze,2.863,.049,0,0,-4.787,86)
  function via(p:T.Group,x:number,y:number){
    disc(p,M.bronze,.158,.038,x,y,-4.794,16)
    disc(p,M.black,.079,.041,x,y,-4.807,16)
  }
  for(const [i,a] of teeth.entries()){
    const at=group(g);at.rotation.z=a
    for(const d of [-1,1]){
      const x=7.984,y=d*2.086
      disc(at,M.gold,.527,.065,x,y,-4.793,26)
      lathe(at,M.solder,[[0,-.278],[.141,-.294],[.215,-.261],[.341,-.143],
        [.401,-.096],[.491,-.036],[.478,0],[0,0]],x,y,-4.808,28)
      disc(at,M.copper,.117,.087,x,y,-5.065,16)
      via(at,5.463,d*1.414)
      if(i)via(at,12.05,d*1.234)
    }
    if(i===0){
      for(let n=0;n<4;n++){
        const y=1.419*(n-1.5)
        box(at,M.gold,1.921,1.139,.072,11.106,y,-4.799,.028)
        box(at,M.solder,1.621,.95,.113,11.101,y,-4.846,.051)
        disc(at,M.black,.328,.059,11.046,y,-4.901,28)
        ring(at,M.solder,.341,.081,11.046,y,-4.917,28)
      }
    }else if(i%3===2){
      for(let n=-2;n<=2;n++)via(at,7.99,n*.51)
      for(const y of [-.811,.811]){
        box(at,M.solder,2,.854,.116,10.186,y,-4.827,.056)
        box(at,y>0?M.cream:M.graphite,1.25,.931,.273,10.186,y,-4.921,.09)
        for(const s of [-1,1])box(at,M.nickel,.359,.907,.24,10.186+s*.719,y,-4.899,.065)
      }
    }else{
      for(const d of [-1,1]){
        box(at,M.gold,.798,.737,.061,9.431,d*.606,-4.797,.033)
        via(at,10.886,d*.634)
      }
      if(i%3===1){
        disc(at,M.gold,.44,.061,11.262,-2.441,-4.799,24)
        disc(at,M.gold,.364,.061,11.193,2.616,-4.799,24)
      }
    }
  }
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
