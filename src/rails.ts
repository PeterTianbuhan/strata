import * as T from 'three'
import {batch,box,circle,disc,group,lathe,pipe,plate,rectangle,ring,tau,type Parent} from './parts'
import {metal as M,finish} from './surfaces'
import {framePaint,powder,rubber} from './wood'
import {inletX,inletZ} from './sfx-panel'
import {screw} from './fasteners'

const steel=finish(0x45464a,.456,.738,1.168)
const strap=finish(0x272426,.682,.046,1.13)
const sheath=finish(0x101217,.524,.12,.821)
export const boardX=-73.4,boardY=2.642,boardZ=15.434
export const standoffs=[[-78.55,-78.4],[-78.55,78.26],[78.54,78.26],[78.54,-78.4]]
export const supplyX=91.36,supplyY=8.561,supplyZ=-22.452
export const cardOffset=[-35.132,2.72,34.8] as const

function tray(p:Parent){
  const g=group(p,0,0,24.311)
  const cut=new T.Shape()
  cut.moveTo(-160.313,-86.617);cut.lineTo(16.148,-86.617)
  cut.lineTo(24.861,-79.821);cut.lineTo(24.861,-56.93)
  cut.quadraticCurveTo(24.861,-51.048,32.36,-51.048)
  cut.lineTo(148.337,-51.048);cut.lineTo(148.337,64.633)
  cut.lineTo(22.831,64.633);cut.lineTo(15.933,96.338)
  cut.lineTo(-153.909,96.338);cut.lineTo(-160.313,86.311)
  cut.closePath()
  cut.holes.push(rectangle(114.372,123.613,5.72,-73.19,10.368))
  cut.holes.push(rectangle(86.323,84.941,5.267,90.929,5.711))
  for(const y of [-8.044,31.13])cut.holes.push(rectangle(23.785,27.114,2.707,25.333,y))
  for(const x of [36.588,44.269,130.355,138.036]){
    for(const y of [-42.75,56.603])cut.holes.push(rectangle(3.204,11.809,1.571,x,y))
  }
  for(const [x,y] of standoffs)cut.holes.push(circle(1.873,x+boardX,boardY-y))
  for(const x of [-145.91,-8.421])for(const y of [-64.147,65.049]){
    cut.holes.push(rectangle(8.812,2.663,.759,x,y))
    box(g,steel,12.731,3.206,1.022,x,y-2.032,.653,.424)
  }
  plate(g,framePaint,cut,1.578,0,0,0,.229,6)
  for(const [u,v] of standoffs){
    const x=u+boardX,y=boardY-v
    lathe(g,M.steel,[[1.482,-7.938],[3.338,-7.938],[3.338,.017],[1.48,.017],[1.482,-7.938]],x,y,0,6)
    disc(g,M.smoke,3.89,.71,x,y,-1.14,34)
    disc(g,M.graphite,3.74,.56,x,y,1.039,32)
    screw(g,x,y,1.595,1)
  }
  for(const x of [34.451,142.018])for(const y of [55.362,-41.828]){
    disc(g,M.graphite,3.755,9.931,x,y,-5.721,6)
    screw(g,x,y,1.257,1.21)
  }
  const upper=group(g,-72,92.692,-13.423)
  box(upper,powder,157.611,2.232,21.36,0,0,-1.478,.641)
  for(const d of [-1,1]){
    box(upper,steel,36.81,1.166,18.758,d*55.745,1.35,-2.286,.387)
    for(let i=0;i<7;i++)disc(upper,i===0?M.gold:M.graphite,.721,1.109,d*55.745,1.623,i*2.398-9.114,16).rotation.x=-tau/4
    screw(upper,d*42.3,2.01,.06,1.31).rotation.x=-tau/4
  }
  box(g,powder,182.43,2.13,22.68,-68.6,-85.93,-2.11,.431)
  for(const x of [-129,-3.61])screw(g,x,-84.611,5.014,1.093).rotation.x=-tau/4
}

function acInlet(p:Parent){
  const inlet=group(p,46.61,-74.36,1.625)
  const flange=rectangle(39.683,26.741,5.531)
  const opening=new T.Shape()
  opening.moveTo(-12.42,-8.717);opening.lineTo(12.42,-8.717)
  opening.lineTo(12.42,3.44);opening.lineTo(7.552,8.721);opening.lineTo(-7.552,8.721)
  opening.lineTo(-12.42,3.44);opening.closePath()
  flange.holes.push(opening)
  plate(inlet,powder,flange,4.931,0,0,.327,.421)
  for(const v of [-1,1]){
    screw(inlet,v*16.846,0,3.351,.867)
    box(inlet,M.nickel,1.992,4.973,9.134,v*7.016,-2.49,-2.374,.258)
  }
  box(inlet,M.nickel,1.992,4.973,10.049,0,3.19,-1.849,.257)
  box(inlet,rubber,30.81,23.963,15.323,0,0,-9.312,3.7,3)
  box(inlet,M.black,25.65,19.721,.683,0,0,-6.543,.321)
  for(const y of [-1,1])box(inlet,sheath,24.934,1.299,5.06,0,y*8.266,-4.127,.297)
  for(const x of [-1,1])box(inlet,sheath,1.291,16.16,5.062,x*11.977,0,-4.127,.297)
  disc(inlet,powder,6.38,8.646,0,0,-19.54,40,4.714)
}

function back(p:Parent){
  const rear=group(p,-159.78,0,0)
  rear.rotation.y=-tau/4
  const plateA=rectangle(79.447,175.743,1.911,-11.119,-3.735)
  plateA.holes.push(rectangle(45.99,158.779,.676,-8.366,-.939))
  for(const y of [-64.277,-21.372,21.533,64.139]){
    plateA.holes.push(rectangle(4.623,33.167,2.23,-42.311,y))
  }
  plate(rear,framePaint,plateA,1.58,0,0,0,.177,5)
  box(rear,powder,3.278,165.718,9.931,22.44,-2.751,-3.611,.431)
  box(rear,framePaint,46.254,33.89,2.165,46.63,-73.671,0,.523)
  const support=group(rear,0,0,-2.001)
  box(support,steel,3.81,115.413,1.424,29.694,-1.81,0,.233)
  box(support,steel,3.803,115.414,1.424,70.178,-1.811,0,.232)
  box(support,steel,42.828,4.371,2.334,50.047,-52.05,-.496,.316)
  box(support,powder,43.614,2.38,9.863,50.024,54.391,3.88,.43)
  for(const x of [39.1,59.2]){
    const knob=group(support,x,57.812,6.33)
    knob.rotation.x=-tau/4
    disc(knob,M.graphite,3.911,5.584,0,0,1.673,42)
    for(let i=0;i<28;i++){
      const a=tau*i/28
      disc(knob,steel,.267,4.853,3.887*Math.sin(a),3.887*Math.cos(a),1.677,8)
    }
    disc(knob,framePaint,3.62,.567,0,0,4.707,36)
    screw(knob,0,0,4.948,.953)
  }
  for(const y of [-65.043,36.281])screw(rear,19.571,y,2.181,1.111)
  acInlet(rear)
}
function psuBracket(p:Parent){
  const holder=group(p,supplyX,supplyY,supplyZ)
  const top=rectangle(129.414,66.944,1.232)
  top.holes.push(rectangle(116.458,53.394,1.17))
  for(const x of [-59.786,59.786])for(const y of [-28.353,28.353]){
    top.holes.push(circle(1.69,x,y))
    screw(holder,x,51.981,-y,1.094).rotation.x=-tau/4
  }
  plate(holder,powder,top,1.819,0,51.212,0,.271,6).rotation.x=-tau/4
  for(const d of [-1,1]){
    box(holder,framePaint,9.833,98.488,2.127,d*55.61,0,33.127,.519)
    box(holder,powder,128.741,9.167,1.638,0,d*45.14,33.556,.349)
    for(const y of [-42.66,42.66]){
      disc(holder,steel,3.761,2.498,d*55.61,y,33.64,32)
      screw(holder,d*55.61,y,35.171,1.175)
    }
  }
  box(holder,strap,12.48,87.331,2.77,-.744,0,34.374,.553)
  box(holder,powder,16.611,8.881,2.124,-.743,-5.61,36.221,.539)
  box(holder,steel,14.178,6.229,1.73,-.743,-5.61,37.489,.38)
  box(holder,strap,11.147,3.771,1.361,-.743,-5.61,38.446,.316)
  for(const x of [-5.7,4.44])for(let i=0;i<26;i++){
    box(holder,powder,.633,.857,.282,x,(i-12.53)*3.147,35.763,.118)
  }
}

export function rails(){
  const g=group()
  tray(g)
  back(g)
  psuBracket(g)
  const cx=supplyX+inletX,cz=supplyZ-inletZ
  pipe(g,sheath,[[-137.01,-74.36,46.61],[-116.453,-75.693,46.61],
    [-45.671,-78.553,49.171],[10.319,-78.215,46.772],[28.7,-73.416,22.883],
    [23.487,-59.671,8.154],[19.172,-33.911,-3.116],[19.41,33.18,-18.427],
    [19.811,61.286,-28.147],[23.262,69.782,cz],[31.022,72.634,cz],[cx-12.417,72.697,cz]],3.427,126,15)
  box(g,rubber,31.744,15.65,20.139,cx-1.727,71.32,cz,3.471,2)
  box(g,sheath,24.114,16.49,16.041,cx,63.99,cz,1.573)
  for(let i=0;i<6;i++){
    ring(g,powder,4.24,.667,cx-23.229+i*1.718,72.71,cz,28).rotation.y=tau/4
  }
  return batch(g)
}
