import {attach,envelope,study} from './model'
import {batch,box,circle,disc,group,pipe,plate,rectangle,ring,smooth,tau,type Parent,type Vec} from './parts'
import {finish,metal as M,mark} from './surfaces'
import {blank,smd,flatPack} from './traces'
import {screw} from './fasteners'
import {choke,isolation} from './chokes'
import {reservoir} from './reservoir'

const gold=finish(0xd8944c,.233,.887,.531)
const resin=finish(0x1f2328,.537,.331,.871)
const film=finish(0x171a1f,.19,.446,.723)
const sleeve=finish(0x16181c,.367,.242,.91)
const yellow=finish(0xde9c32,.333,.39,.677)
const blue=finish(0x365173,.339,.291,.541)
const tag=finish(0x793846,.537,.302,.482)
const iron=finish(0x35383c,.427,.701,1.161)

function buck(p:Parent,x:number,y:number,z:number){
  const g=group(p,x,y,z)
  // A pair of edge-mounted, wire-wound output filters.
  const outer=group(g);outer.rotation.y=tau/4
  const core=circle(8.426)
  core.holes.push(circle(3.714))
  plate(outer,resin,core,5.66,0,0,0,.471,26,2)
  const curve:Vec[]=[]
  for(let i=0;i<=432;i++){
    const a=tau*(.049+.897*i/432),b=tau*i/24
    const r=6.182+4.021*Math.cos(b)
    curve.push([4.027*Math.sin(b),r*Math.sin(a),-r*Math.cos(a)])
  }
  pipe(g,gold,curve,.631,484,10)
  for(const d of [-1,1])pipe(g,M.bronze,[[4.012,3.152*d,-9.533],[2.919,3.342*d,-10.731],
    [2.813,3.142*d,-z-1.318]],.652,17,8)
}

function polymer(p:Parent,x:number,y:number,z:number,small=false){
  const g=group(p,x,y,z),h=small?8.749:11.046
  box(g,M.soft,6.327,6.349,1.038,0,0,.488,.389)
  disc(g,M.pewter,3.01,h-1,0,0,h*.5+.45,32)
  disc(g,M.ice,2.891,.366,0,0,h-.172,32)
  box(g,tag,.881,3.538,.081,-1.789,0,h,.031)
  for(let k=0;k<3;k++)box(g,M.graphite,1.712-k*.063,.284,.092,.621,(k-1)*.829,h)
  for(const d of [-1,1])box(g,M.solder,1.102,1.102,2.529,d*1.28,0,-.691,.199)
}
function sink(){
  const g=group()
  // Narrow milled valleys between the bridge, boost and switching stages.
  for(const [y,w] of [[-35.823,9.13],[-17.921,23.441],[5.383,18.671],[22.64,12.583],[32.758,4.019]]){
    box(g,iron,3.359,w,33.47,-5.89,y,18.564,.389)
    box(g,M.graphite,14.353,w,3.742,.13,y,33.281,.361)
    for(let j=0;j<11;j++)box(g,iron,.676,w,2.733,-6.456+1.307*j,y,35.736,.169)
    for(let k=0;k<Math.ceil(w/12);k++){
      const o=group(g,-9.713,y+Math.min(12,w)*(k-(Math.ceil(w/12)-1)/2),15.776)
      o.rotation.y=-tau/4
      box(o,M.soft,15.634,9.379,3.715,0,0,0,.753)
      box(o,M.solder,13.964,8.813,.873,1.713,0,-1.863,.317)
      screw(o,4.514,0,1.981,.782)
      for(let i=-1;i<2;i++)box(o,M.solder,10.019,.971,.811,-12.574,i*2.466,0,.092)
    }
  }
  return batch(g)
}
function card(){
  const g=group()
  const mask=rectangle(117.947,78.663,1.932)
  for(const x of [-53.364,53.364])for(const y of [-37.138,36.043])mask.holes.push(circle(1.77,x,y))
  const pcb=group(g,0,-4.632,-.827)
  blank(pcb,mask,117.947,78.663,1.638,5913,undefined,1024)
  for(const x of [-53.364,53.364])for(const y of [-41.77,31.417])screw(g,x,y,.131,.917)
  const reverse=group(g,0,0,-1.738)
  for(let i=0;i<6;i++)flatPack(reverse,-47.345+18.543*i,15.973,0,5.437,7)
  reverse.rotation.x=Math.PI
  for(let i=0;i<10;i++){
    const o=group(reverse,-47.413+10.276*i,2.928)
    box(o,M.soft,5.913,8.539,.962,0,0,.531,.29)
    for(const d of [-1,1])for(let j=0;j<7;j++){
      box(o,M.solder,.931,.527,.466,d*2.991,(j-3)*1.11,.224,.063)
    }
    for(let j=0;j<6;j++)smd(o,(j%3-1)*2.891,7+Math.floor(j/3)*2.314,0,.931,false,j%3)
  }
  for(let i=0;i<13;i++)for(let j=0;j<4;j++){
    smd(reverse,-48.38+8.006*i,19.624+3.973*j,0,1.361,!!(i%2),j)
    smd(reverse,-45.26+8.006*i,21.634+3.973*j,0,.811,false,j)
  }
  for(let k=0;k<12;k++)for(let i=0;i<4;i++){
    const x=-46.274+k*8.392,y=-35.472+13.582*i+(k%2)*4.07
    disc(g,M.solder,.897,2.211,x,y,-1.426,12,.441)
    box(g,M.nickel,.479,.511,2.994,x,y,-1.487,.113)
  }
  for(let i=0;i<13;i++){
    const x=-53.129+i*8.836
    for(let j=0;j<3;j++)smd(g,x,-36.661+26.582*j,.021,.861,false,i%3)
  }
  const upright=group(g,-56.116,.736,17.137)
  upright.quaternion.set(.5,.5,.5,.5)
  blank(upright,rectangle(54.492,34.757,1.353),54.492,34.757,1.492,158,undefined,512)
  for(let u=0;u<2;u++){
    const x=-14.517+u*26.544
    flatPack(upright,x,-7.331,.83,6.693,7)
    box(upright,M.cream,11.313,5.142,4.922,x,12.843,3.184,.552)
    for(let k=0;k<5;k++){
      box(upright,M.carbon,1.721,2.353,.215,x+(k-2)*2.107,12.843,5.653,.093)
      box(upright,M.solder,1.139,.626,1.081,x+(k-2)*2.107,12.833,5.609,.116)
    }
    for(let j=0;j<6;j++)smd(upright,x+(j-2.5)*2.755,4.474,.782,.852,true,j%3)
  }
  buck(g,-48.876,19.458,18.713)
  buck(g,-48.876,-2.077,18.713)
  for(let j=0;j<3;j++){
    const y=-1.338+11.177*j
    box(g,iron,9.686,10.641,26.876,-38.391,y,13.764,.683)
    box(g,resin,9.687,9.733,3.443,-38.391,y,28.467,.578)
    for(const d of [-1,1])disc(g,M.bronze,1.188,25.308,-38.393+d*4.457,y,13.734,16)
    for(let t=0;t<7;t++)ring(g,M.copper,4.826,.404,-38.378,y,16.742+.887*t,24)
  }
  for(let i=0;i<8;i++)polymer(g,-49.109+i*7.521,29.712,.024)
  for(let i=0;i<6;i++)polymer(g,7.828+i*7.613,29.544,.026)
  for(let i=0;i<2;i++){
    for(let j=0;j<4;j++)polymer(g,8.327+i*7.089,-11.371+j*7.386,.03,true)
  }
  for(let i=0;i<3;i++)polymer(g,-46.75+i*7.351,-18.831,.02,true)
  for(let i=0;i<2;i++){
    for(let j=0;j<3;j++)polymer(g,-26.639+j*7.62,-18.337-i*7.664,.041,true)
  }
  for(let k=0;k<2;k++){
    const x=47.387+k*7.488
    disc(g,sleeve,3.443,18.672,x,23.041,9.397,34)
    disc(g,M.ice,2.536,.178,x,23.041,18.74,32)
    box(g,M.nickel,4.722,.261,.113,x,23.041,18.829)
  }
  const aux=group(g,-22.314,-19.916,20.611)
  box(aux,resin,16.037,13.885,19.136,0,0,0,1.336,2)
  box(aux,yellow,19.762,10.916,13.671,0,0,.999,1.896,2)
  box(aux,film,25.028,13.824,1.407,1.915,0,9.421,.655,3).rotation.x=.129
  for(let k=0;k<4;k++){
    box(aux,M.nickel,1.061,.693,11.368,-6.655+k*4.431,4.962,-15.093,.227)
    smd(g,9.467+k*3.734,-38.313,.021,1.102,true,k%2)
  }
  box(g,resin,21.643,10.442,22.173,39.787,-38.684,11.106,.761,2)
  mark(g,'0.47 μF',10.446,2.124,39.787,-38.691,22.251,'#9ba1a2',470,true)
  for(const d of [-1,1]){
    disc(g,blue,4.611,2.561,-17.543+d*4.281,-35.437,14.363,34).rotation.x=tau/4
    for(const e of [-1,1])disc(g,M.solder,.347,13.364,-17.543+d*4.281+e*1.969,-35.437,6.314,12)
  }
  return batch(g)
}

export function converter(){
  const node=study('converter','SF750 · LLC')
  const board=card(),fin=sink()
  node.body.add(board,fin)
  const cell=attach(node,reservoir()),pair=attach(node,choke()),link=attach(node,isolation())
  node.bounds=[envelope(board,[118.036,79.088,4.771],[0,-4.717,-1.394]),envelope(board,[65.871,61.457,35.742],[-26.057,1.614,17.836]),
    envelope(board,[26.311,12.091,22.717],[39.552,-38.098,11.04]),envelope(fin,[18.928,77.358,37.867],[-1.174,-4.38,18.122]),
    envelope(pair,[31.228,13.463,33.391],[0,0,-1.641]),envelope(cell,[30,30,40.17],[0,0,14.959],true),
    envelope(link,[29.531,32.363,32.338],[0,0,-2.399])]
  node.frame=(t,portrait)=>{
    const a=smooth(.014,.572,t),b=smooth(.199,.821,t),c=smooth(.351,.994,t)
    const x=smooth(.281,.713,t),y=smooth(.416,.957,t)
    cell.position.set(39.773+58.544*b,1.271+25.881*b,.638+43.383*a-21.614*c)
    cell.rotation.set(-.369*c,-.272*c,.464*b)
    pair.position.set(38.973+62.415*y,-23.824-16.338*y,16.312+44.817*x-9.894*y)
    pair.rotation.set(.213*y,-.373*y,-.215*y)
    link.position.set(-18.763-74.918*c,8.178+3.764*c,15.721+56.181*b-33.747*c)
    link.rotation.set(-.477*c,.294*c,.172*c)
    fin.position.set(14.397*c,61.481*c,61.713*a-23.612*c)
    fin.rotation.set(-.623*c,.199*b,-1.405*c)
    return {az:22-14*c,el:-29+14*c,bank:4+1*b+portrait*(39+39*b),
      fill:.871+.04*c,exposure:1.131,diffuse:.49,tint:[.166,.209,.198]}
  }
  node.frame(0,0)
  return node
}
