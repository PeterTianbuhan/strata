import * as T from 'three'
import {batch,box,circle,disc,group,plate,rectangle,ring,tau} from './parts'
import {metal as M,finish,mark} from './surfaces'
import {bevel,darkJade,framePaint,jade,powder,rubber} from './wood'
import {crest} from './fascia'
import {screw} from './fasteners'

const pullTab=finish(0x372820,.736,.016,1.03)
const engraved=finish(0x779172,.345,.756,.76)
// The narrow channels see very little of the broad studio sources. Leave the
// outside bevel bright and bake only the occlusion of the slot walls.
const ventAlloy=finish(0x80977e,.411,.72,.829)
ventAlloy.vertexColors=true
function milledPanel(g:T.Group,s:T.Shape,top:boolean){
  const mesh=plate(g,ventAlloy,s,top?3.431:3.113,0,0,0,top?.233:.221,6,2)
  const {position,normal}=mesh.geometry.attributes
  const a=new Float32Array(position.count*3)
  for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i)),y=position.getY(i)
    const inSlot=x<139.5&&(top?Math.abs(y)<54:y>-57&&y<92)
    const wall=Math.abs(normal.getZ(i))
    const glint=inSlot?.018+.982*wall**3:1
    a.fill(glint,3*i,3*i+3)
  }
  mesh.geometry.setAttribute('color',new T.BufferAttribute(a,3))
}
// Adjacent slots meet the central web at staggered heights. Both ends are
// semicircular cuts in solid stock so light passes through at grazing angles.
function ventilation(s:T.Shape,roof=false,dir=1){
  for(let i=-17;i<=17;i++){
    const x=8.022*i
    const c=roof?(((i+17)%2)*8.61-4.3):((i+17)%2===0?2.62:17.65)
    const low=roof?-51.48:-55.24+Math.max(0,-dir*i-14)*4.41
    const high=roof?51.48:90.26
    const gap=roof?2.52:2.91
    const width=roof?3.54:3.847
    for(const [a,b] of [[low,c-gap*.5],[c+gap*.5,high]]){
      s.holes.push(rectangle(width,b-a,width*.5,x,(a+b)*.5))
    }
  }
}
export function sidePanel(dir:number){
  const panel=group(),g=group(panel,0,-100.25,dir*1.766)
  if(dir<0)g.rotation.y=Math.PI
  const s=new T.Shape()
  s.moveTo(-162.66,103.29)
  s.lineTo(162.66,103.29)
  s.lineTo(162.66,-107.16)
  s.quadraticCurveTo(162.66,-108.13,161.69,-108.13)
  s.lineTo(130,-108.13)
  s.bezierCurveTo(126,-108.13,123.66,-103.17,118.61,-96.84)
  s.quadraticCurveTo(114.03,-88.44,106.911,-88.44)
  s.lineTo(-106.911,-88.44)
  s.quadraticCurveTo(-114.03,-88.44,-118.61,-96.84)
  s.bezierCurveTo(-123.66,-103.17,-126,-108.13,-130,-108.13)
  s.lineTo(-161.69,-108.13)
  s.quadraticCurveTo(-162.66,-108.13,-162.66,-107.16)
  s.closePath()
  ventilation(s,false,dir)
  milledPanel(g,s,false)
  // The upper return is a single curved rail with the hinge pin below it.
  const lip=new T.Shape()
  lip.moveTo(-1.546,102.83)
  lip.lineTo(-1.546,104.14)
  lip.quadraticCurveTo(-1.546,108.755,3.071,108.755)
  lip.lineTo(9.775,108.755)
  lip.lineTo(9.775,105.514)
  lip.lineTo(3.146,105.514)
  lip.quadraticCurveTo(1.512,105.514,1.512,103.878)
  lip.lineTo(1.512,102.83)
  lip.closePath()
  plate(g,jade,lip,325.377,0,0,0,.111,9).rotation.y=Math.PI/2
  for(const d of [-1,1]){
    const hinge=group(g,149.877*d,100.25,-1.766)
    box(hinge,powder,25.3,9.36,4.32,0,0,-2.16,.679)
    const axle=group(hinge,2.43*d,0,0)
    axle.rotation.y=d*tau/4
    disc(axle,M.steel,1.273,26,0,0,2.23,32)
    disc(axle,framePaint,2.11,15.3,0,0,-1.99,32)
    disc(axle,rubber,1.836,2.32,0,0,13.85,32)
    for(let j of [-1,1])screw(hinge,j*7,-.04,-4.42,.801).rotation.y=Math.PI
    box(g,darkJade,22.31,6.456,6.419,d*150.431,-98.348,-4.866,.521)
    box(g,rubber,18.73,3.98,5.693,d*150.037,-97.831,-5.41,1.347)
    screw(g,151.1*d,-99.18,-8.354,.93).rotation.y=Math.PI
  }
  if(dir===1)crest(g,-141.2,-70.51,1.552,2.02,engraved)
  batch(g)
  return panel
}
export function roof(){
  const deck=group()
  const top=rectangle(325.06,128.29,1.97)
  ventilation(top,true)
  milledPanel(deck,top,true)
  for(const d of [-1,1]){
    box(deck,framePaint,301.36,5.13,2.389,0,d*59.23,-2.927,.333)
    for(const x of [-146.53,144.816]){
      const latch=group(deck,x,d*58.256,-3.64)
      box(latch,powder,21.336,10.977,4.334,0,0,-.273,.628,2)
      disc(latch,M.steel,2.211,3.618,0,0,-3.262,36)
      disc(latch,M.graphite,3.253,2.006,0,0,-5.031,28,2.516)
      for(const side of [-1,1])screw(latch,side*7.412,.464,-2.533,.737).rotation.y=Math.PI
    }
  }
  box(deck,jade,7.63,127.12,9.36,-166.671,0,-3.122,1.117,3)
  box(deck,pullTab,21.61,19.18,1.288,-171.2,0,.832,.421)
  box(deck,pullTab,18.72,19.18,1.288,-172.73,0,-4.114,.395)
  disc(deck,pullTab,3.132,19.18,-181.35,0,-1.639,46).rotation.x=tau/4
  disc(deck,powder,1.856,19.237,-181.35,0,-1.639,42).rotation.x=tau/4
  for(let k=0;k<13;k++)box(deck,M.carbon,.711,18.733,.093,-179.8+k*1.27,0,1.449,.041)
  for(const d of [-1,1])screw(deck,-168.31,6.511*d,-5.561,.911).rotation.y=Math.PI
  const baked=batch(deck)
  baked.rotation.x=-tau/4
  return baked
}

export function endWall(){
  const front=group()
  const s=new T.Shape()
  s.moveTo(-75.991,-81.901)
  s.lineTo(75.991,-81.901)
  s.lineTo(75.991,77.107)
  s.quadraticCurveTo(75.991,81.742,71.311,81.742)
  s.lineTo(-71.311,81.742)
  s.quadraticCurveTo(-75.991,81.742,-75.991,77.107)
  s.closePath()
  const face=group(front,0,0,2.589)
  plate(face,jade,s,2.899,0,0,0,.42,8,3)
  const edge=rectangle(151.489,162.904,4.026)
  edge.holes.push(rectangle(123.44,132.611,6.34,0,-2.94))
  plate(front,jade,edge,5.516,0,0,-1.311,.204)
  box(front,darkJade,150.13,1.467,6.78,0,-82.53,-.409,.545)
  const liner=rectangle(108.213,110.998,7.228)
  liner.holes.push(rectangle(103.366,105.213,6.674))
  plate(front,darkJade,liner,.883,0,0,.928,.142)
  for(const d of [-1,1]){
    const block=group(front,d*62.68,71.17,-3.86)
    box(block,powder,21.527,9.46,7.088,0,0,-3.55,1.449)
    disc(block,rubber,2.96,6.246,0,0,-5.231,32)
    for(const j of [-1,1])screw(block,6.8*j,.03,-7.216,.864).rotation.y=Math.PI
    for(const v of [-1,1])screw(front,70.816*d,68.461*v,-4.418,1.124).rotation.y=Math.PI
  }
  box(front,rubber,12.447,70.16,1.769,0,-6.7,-5.171,.727)
  const tag=mark(front,'Fractal',28.81,6.741,0,-8.227,-6.168,'#868687',500)
  tag.rotation.set(0,Math.PI,tau/4)
  for(const v of [-1,1]){
    box(front,powder,20.414,6.714,7.13,0,v*36.47-6.731,-3.192,1.172)
    for(const d of [-1,1])screw(front,7.839*d,v*36.47-6.731,-7.018,.781).rotation.y=Math.PI
  }
  return batch(front)
}

export function tail(){
  const rear=group()
  const s=new T.Shape()
  s.moveTo(-70.51,-108.415)
  s.quadraticCurveTo(-76.043,-108.415,-76.043,-102.929)
  s.lineTo(-76.043,104.579)
  s.quadraticCurveTo(-76.043,108.481,-71.94,108.481)
  s.lineTo(-64.773,108.481)
  s.lineTo(-64.773,101.11)
  s.quadraticCurveTo(-64.773,97.02,-60.603,97.02)
  s.lineTo(60.603,97.02)
  s.quadraticCurveTo(64.773,97.02,64.773,101.11)
  s.lineTo(64.773,108.481);s.lineTo(71.94,108.481)
  s.quadraticCurveTo(76.043,108.481,76.043,104.579)
  s.lineTo(76.043,-102.929)
  s.quadraticCurveTo(76.043,-108.415,70.51,-108.415)
  s.closePath()
  s.holes.push(rectangle(139.466,175.941,1.23,.501,-3.518))
  s.holes.push(circle(1.855,0,96.295))
  plate(rear,jade,s,7.921,0,0,0,.419,10,3)
  disc(rear,powder,1.448,2.12,0,96.05,2.521,24)
  const thumb=group(rear,0,94.04,-4.362)
  screw(thumb,0,0,-.31,1).rotation.y=Math.PI
  for(const d of [-1,1]){
    const notch=group(rear,74.436*d,100.25,.437)
    box(notch,framePaint,3.544,11.169,7.31,0,0,-1.386,1.33)
    disc(notch,framePaint,1.922,5.931,0,0,1.469,28)
    ring(notch,M.steel,1.701,.073,0,0,4.472,22)
  }
  crest(rear,-13.44,-100.124,4.013,.676,bevel)
  mark(rear,'Fractal',22.091,7.627,2.551,-100.17,4.027,'#90ae91',500)
  return batch(rear)
}

export function floorPan(){
  const pan=group()
  const s=rectangle(325.044,143.725,2.031)
  for(let i=-7;i<=7;i++){
    for(let j=0;j<4;j++){
      const x=(j-1.5)*77.83
      s.holes.push(rectangle(68.251,4.98,2.448,x,i*8.562))
    }
  }
  plate(pan,powder,s,2.379,0,0,0,.204,4)
  for(const d of [-1,1]){
    box(pan,framePaint,324.26,1.479,7.15,0,d*71.454,2.087,.311)
    box(pan,framePaint,1.496,140.721,9.812,d*160.262,0,1.864,.251)
    for(const q of [-1,1]){
      const foot=group(pan,d*145.461,q*56.991,-9.819)
      box(foot,powder,33.111,27.383,15.877,0,0,.766,1.21)
      box(foot,rubber,32.061,26.674,3.459,0,0,-7.991,1.292)
      box(foot,M.obsidian,25.561,19.372,2.198,0,0,-9.27,1.033)
      for(const x of [-7.77,7.77]){
        screw(foot,x,0,-10.457,1.11).rotation.y=Math.PI
        screw(foot,x,0,11.447,1.076)
      }
    }
  }
  const bottom=batch(pan)
  bottom.rotation.x=-tau/4
  return bottom
}
