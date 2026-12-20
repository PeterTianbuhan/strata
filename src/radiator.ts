import * as T from 'three'
import {batch,box,circle,disc,group,lathe,part,pipe,plate,rectangle,ring,smooth,tau,type Parent,type Vec} from './parts'
import {envelope,study} from './model'
import {metal as M,finish} from './surfaces'
import {screw} from './fasteners'

const alu=finish(0x99999b,.342,.915,.864)
const alloy=finish(0xbdbcb9,.293,.936,1.061)
const nickel=finish(0xcdccc9,.19,.939,.982)
const spring=finish(0x83817c,.282,.937,.859)
export const finX=10.683,finZ=64.127,bladeX=9.637,bladeZ=42.795
const barrel=2.949,pitch=2.016
const courses=[-52.46,-29.475,-9.846,9.846,29.475,52.46].map((y,i)=>({
  y,z:finZ+[-1.151,1.414,-.167,-.167,1.414,-1.151][i],base:(i-2.5)*6.176
}))
function template(relief=false){
  const g=group()
  const spans=relief?[[-63.364,-43.736],[-34.428,34.428],[43.736,63.364]]:[[-63.364,63.364]]
  for(const [a,b] of spans){
    const s=new T.Shape()
    s.moveTo(a,-12.566)
    const lugs=[-59.611,-56.211,-34.593,-31.806,-3.569,3.569,31.806,34.593,56.211,59.611]
      .filter(x=>x>a+1.171&&x<b-1.171)
    for(const x of lugs){
      s.lineTo(x-.942,-12.566);s.lineTo(x-.911,-11.837);s.lineTo(x+.911,-11.837);s.lineTo(x+.943,-12.566)
    }
    s.lineTo(b,-12.566)
    if(b>60){
      for(const [x,y] of [[b,-6.13],[b-1.962,-5.873],[b-1.962,-3.917],[b,-3.725],
        [b,3.197],[b-1.861,3.472],[b-1.861,5.787],[b,6.245]])s.lineTo(x,y)
    }
    s.lineTo(b,12.718)
    for(const x of [...lugs].reverse()){
      s.lineTo(x+.854,12.718);s.lineTo(x+.814,11.672);s.lineTo(x-.817,11.672);s.lineTo(x-.859,12.718)
    }
    s.lineTo(a,12.718)
    if(a<-60){
      for(const [x,y] of [[a,6.245],[a+1.861,5.787],[a+1.861,3.472],[a,3.197],
        [a,-3.725],[a+1.962,-3.917],[a+1.962,-5.873],[a,-6.13]])s.lineTo(x,y)
    }
    s.closePath()
    for(const {y,z} of courses){
      if(y<a||y>b)continue
      s.holes.push(circle(3.019,y,z-finZ))
      lathe(g,alloy,[[2.961,-.168],[3.241,-.168],[3.313,.121],[3.313,.881],[3.198,1.072],
        [2.961,1.072],[2.961,-.168]],y,z-finZ,0,22)
    }
    plate(g,alu,s,.368,0,0,0,.037,6,1)
    if(a<-60)for(const d of [-1,1]){
      box(g,alloy,.439,3.948,1.958,62.986*d,.111,.689,.128)
      box(g,M.pewter,.332,2.743,.582,63.193*d,1.161,.687,.082)
    }
    for(const y of [-60.84,60.84])if(y>a&&y<b){
      for(const z of [-9.667,9.622])box(g,alloy,4.657,.392,1.417,y,z,.496,.104)
    }
  }
  return g
}

function leaves(){
  // Identical stamps are instanced. Four central fins consist of three
  // shorter pieces, so a driver can reach both spring-loaded screws.
  const g=group(),regular=template(),channel=template(true)
  for(let i=0;i<55;i++){
    const x=finX+(i-27)*pitch
    const a=(Math.abs(x)<4.57?channel:regular).clone()
    a.position.set(x,0,finZ)
    a.quaternion.set(.5,.5,.5,.5)
    g.add(a)
  }
  return batch(g)
}

function pipes(){
  const g=group()
  for(const {y,z,base} of courses){
    const blend=(k:number)=>base+(y-base)*k
    // The outboard U is higher than the VRM cover and clears the intake
    // edge. Finish with a straight run through the entire set of leaves.
    const path:Vec[]=[
      [20.038,base,4.638],[7.619,base,4.638],[-7.621,base,4.638],[-18.991,base,4.638],
      [-24.471,blend(.032),5.818],[-30.716,blend(.113),10.917],[-37.783,blend(.285),20.86],
      [-43.166,blend(.458),27.312],[-48.713,blend(.608),31.397],[-53.194,blend(.742),34.282],
      [-56.899,blend(.851),40.387],[-57.736,blend(.932),z-11.741],[-55.437,blend(.985),z-5.241],
      [-50.625,y,z-1.481],[-46.613,y,z-.162],[-44.239,y,z],[-35.192,y,z],[63.034,y,z],[66.214,y,z]
    ]
    pipe(g,nickel,path,barrel,176,32)
    const tip=group(g,66.019,y,z)
    tip.rotation.y=tau/4
    lathe(tip,alloy,[[barrel,0],[barrel,1.116],[2.823,1.447],[2.717,1.779],[2.596,3.494],
      [2.483,3.721],[2.241,3.892],[.811,4.394],[.311,4.461],[0,4.474]],0,0,0,56)
    ring(tip,M.polish,2.885,.074,0,0,1.052,48)
    const tail=group(g,19.632,base,4.638)
    tail.rotation.y=tau/4
    lathe(tail,alloy,[[barrel,0],[barrel,1.373],[2.823,1.852],[2.37,2.951],
      [1.871,3.482],[.418,4.071],[0,4.134]],0,0,0,44)
    ring(tail,M.steel,2.772,.066,0,0,1.952,48)
    disc(tail,M.steel,.714,.117,0,0,3.981,32)
  }
  return batch(g)
}

function shoe(){
  const g=group()
  const bottom=rectangle(38.221,38.017,1.582)
  plate(g,alloy,bottom,1.773,0,0,.926,.116)
  box(g,M.polish,35.886,35.842,.149,0,0,.041,.069)
  for(const [i,{base}] of courses.entries()){
    const channel=group(g,0,base,4.638)
    channel.rotation.y=tau/4
    lathe(channel,alloy,[[2.967,-18.471],[3.251,-18.471],[3.266,18.438],[2.969,18.438],
      [2.967,-18.471]],0,0,0,16,tau/2).rotation.z=tau/4
    if(i<5)box(g,alloy,37.726,.509,2.998,0,base+3.088,3.064,.144)
  }
  return batch(g)
}
function bridge(){
  const g=group()
  box(g,M.pewter,36.734,38.032,1.956,0,0,8.497,.339)
  for(const x of [-13.204,13.204])for(let i=0;i<7;i++)box(g,alloy,1.044,36.763,3.713,x+(i-3)*1.628,0,10.716,.261)
  const s=rectangle(14.788,88.62,4.14)
  for(const d of [-1,1]){
    s.holes.push(circle(2.431,0,39.041*d))
    s.holes.push(rectangle(5.596,10.642,2.783,0,d*26.841))
  }
  plate(g,M.nickel,s,2.032,0,0,10.696,.187,10)
  box(g,M.steel,15.847,30.472,1.366,0,0,12.065,.355)
  for(const y of [-10.181,10.181])screw(g,0,y,12.984,1.382)
  for(const d of [-1,1]){
    for(const x of [-6.581,6.581])box(g,M.pewter,1.697,17.443,1.991,x,d*24.874,12.064,.355)
  }
  return batch(g)
}

class Coil extends T.Curve<T.Vector3>{
  constructor(){super()}
  getPoint(t:number,out=new T.Vector3()){
    const phi=t*6.482*tau
    return out.set(3.323*Math.cos(phi),3.323*Math.sin(phi),t*8.667)
  }
}
const winding=new T.TubeGeometry(new Coil(),220,.529,11,false)
function thumbscrew(p:Parent,y:number){
  const g=group(p,0,y,12.215)
  disc(g,M.steel,1.931,18.112,0,0,.136,52)
  part(g,winding,spring)
  for(const z of [-.309,9.116])lathe(g,M.ice,[[2.082,z-.292],[4.118,z-.292],[4.214,z-.18],
    [4.214,z+.192],[4.024,z+.309],[2.082,z+.309],[2.082,z-.292]],0,0,0,72)
  disc(g,alloy,3.758,2.471,0,0,10.336,84)
  for(let i=0;i<34;i++){
    const a=tau*i/34
    disc(g,M.pewter,.226,1.938,3.679*Math.cos(a),3.679*Math.sin(a),10.45,9)
  }
  screw(g,0,0,11.813,1.218)
}
export function radiator(){
  const node=study('radiator','NH-L12Sx77')
  const blade=leaves(),coolant=pipes(),contact=shoe(),pressure=bridge(),springs=group()
  for(const d of [-1,1])thumbscrew(springs,d*39.041)
  batch(springs)
  node.body.add(blade,coolant,contact,pressure,springs)
  node.bounds=[envelope(blade,[111.333,127.297,25.406],[finX,0,finZ]),
    envelope(coolant,[131.456,111.44,8.913],[4.75,0,finZ]),
    envelope(coolant,[45.097,99.411,55.727],[-38.665,0,36.834]),
    envelope(coolant,[57.226,38.98,11.861],[-4.734,0,5.47]),
    envelope(contact,[38.81,38.427,6.257],[0,0,2.84]),envelope(pressure,[38,89.232,6.1],[0,0,10.787]),
    envelope(springs,[9.012,87.169,21.877],[0,0,14.54])]
  node.frame=(t,portrait)=>{
    const a=smooth(.015,.736,t),b=smooth(.231,.863,t),c=smooth(.406,1,t)
    blade.position.set(178.268*a,1.471*c,-15.832*smooth(.662,.985,t))
    blade.rotation.y=.112*smooth(.73,1,t)
    contact.position.set(-4.134*c,53*c,-39.44*b)
    contact.rotation.x=2.561*c
    pressure.position.set(102.719*b,12*c,21.671*b)
    pressure.rotation.y=-.176*c
    springs.position.set(104.429*b-24*c,12*c,35.77*b+17.87*c)
    return {az:38-50*a,el:49-15*b,bank:5-7*b+portrait*(38+53*c),
      fill:.889,exposure:.933,diffuse:.321,tint:[.17,.16,.093]}
  }
  node.frame(0,0)
  return node
}
