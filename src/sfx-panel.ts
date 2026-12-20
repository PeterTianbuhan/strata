import * as T from 'three'
import {batch,box,circle,disc,group,plate,rectangle,ring,sheet,tau,type Parent} from './parts'
import {finish,metal as M,mark,etching,decal} from './surfaces'
import {screw} from './fasteners'
import {receptacle} from './connector'
import {blank,smd} from './traces'

const coat=finish(0x27282c,.501,.538,1.222)
const lip=finish(0x1d1e21,.413,.576,.823)
const satin=finish(0x101114,.459,.371,.648)
const pale=finish(0x949398,.464,.477)
const pedal=finish(0x3c3b3c,.443,.328,.997)
const imprint='#dcdedc'
const sail=decal(etching(192,192,c=>{
  c.fillStyle='#dfdfda'
  for(let i=0;i<3;i++){
    const x=i*52+3,y=170-18*i
    c.beginPath()
    c.moveTo(x,y);c.quadraticCurveTo(x+42,y-61+i*8,x+8,y-129)
    c.quadraticCurveTo(x+61,y-72,x+65,y-23)
    c.closePath();c.fill()
  }
}))
export function emblem(p:Parent,x:number,y:number,z:number,size:number){
  return sheet(p,sail,size,size,x,y,z)
}
function polygon(x:number,y:number,r:number,n:number,angle=0){
  const s=new T.Shape()
  for(let i=0;i<n;i++){
    const a=angle+i*tau/n
    s[i===0?'moveTo':'lineTo'](x+r*Math.cos(a),y+r*Math.sin(a))
  }
  s.closePath()
  return s
}
export function canopy(){
  const g=group()
  // The openings are through-cuts. Viewed edge-on the two patterns cast
  // different shadows on the fan blades and the AC input filter.
  const grille=rectangle(124.813,99.872,1.197)
  for(let row=-6;row<=6;row++)for(let j=-12;j<=12;j++){
    const up=(row+j)%2===0
    const x=4.106*j,y=row*7.112+(up?-1:1)*1.182
    const r=Math.hypot(x,y)
    if(r>44.69||r<8.3)continue
    grille.holes.push(polygon(x,y,3.945,3,up?tau/4:-tau/4))
  }
  for(const x of [-41.25,41.25])for(const y of [-41.25,41.25]){
    grille.holes.push(circle(1.886,x,y))
    screw(g,x,y,.648,.914)
  }
  plate(g,coat,grille,1.116,0,0,0,.128,5,1)
  disc(g,lip,6.36,.216,0,0,.572,72)
  ring(g,M.graphite,6.271,.085,0,0,.741,76)
  emblem(g,0,.011,.742,7.304)
  for(const d of [-1,1]){
    const side=group(g,d*61.892,0,-30.875)
    side.quaternion.set(.5*d,.5,.5,.5*d)
    box(side,coat,98.612,61.709,1.101,0,0,0,.427,2)
    box(side,satin,95.076,50.364,.206,0,1.247,.582,.094)
    box(side,lip,97.363,.673,.369,0,26.934,.612,.15)
    mark(side,'SF750',33.572,13.871,25.441,1.224,.728,'#f1f1ef',730)
    mark(side,'C O R S A I R',24.578,3.871,-20.441,1.108,.728,'#dcdbda',601)
    emblem(side,-37.584,1.177,.724,8.317)
    for(const x of [-43,43])screw(side,x,-27.978,.645,.813)
  }
  return batch(g)
}
export const inletX=-36.312,inletZ=8.623
function inlet(p:Parent){
  const g=group(p,inletX,inletZ)
  const s=rectangle(31.462,22.053,1.853)
  const k=new T.Shape()
  k.moveTo(-12.064,-8.374);k.lineTo(12.064,-8.374);k.lineTo(12.064,3.155)
  k.lineTo(7.182,8.314);k.lineTo(-7.182,8.314);k.lineTo(-12.064,3.155);k.closePath()
  s.holes.push(k)
  plate(g,M.carbon,s,14.372,0,0,-4.688,.372)
  box(g,M.soft,32.01,22.64,3.722,0,0,-12.493,.863)
  for(const d of [-1,1]){
    box(g,M.nickel,1.912,4.894,11.431,6.966*d,-2.382,-5.432,.279)
    box(g,M.steel,1.932,5.373,4.402,6.966*d,-2.382,-15.071,.194)
    screw(g,d*18.139,-.143,1.214,.946)
  }
  box(g,M.ice,1.912,4.894,12.216,0,3.187,-5.043,.279)
  box(g,M.steel,1.932,5.373,5.763,0,3.187,-15.686,.194)
  const rocker=group(p,-40.873,-11.839,0)
  box(rocker,M.soft,22.713,15.914,15.671,0,0,-5.661,1.332,2)
  box(rocker,M.black,19.846,13.677,1.016,0,0,1.953,.464)
  const button=group(rocker,0,0,1.891)
  button.rotation.y=.133
  box(button,pedal,18.074,12.239,4.212,0,0,0,1.016,3)
  ring(button,pale,1.838,.267,-4.884,0,2.104,32)
  box(button,pale,.497,3.859,.149,4.884,0,2.08,.072)
  for(const x of [-47.141,-36.614])box(rocker,M.solder,1.124,4.316,5.99,x+40.873,.666,-15.438,.201)
  emblem(p,-17.557,-12.702,.778,8.544)
  mark(p,'// SF750',11.458,2.087,-25.376,-12.344,.777,'#abaeac',510).rotation.z=tau/4
}
export function input(){
  const g=group()
  const s=rectangle(122.757,62.911,1.227)
  s.holes.push(rectangle(30.133,20.714,.785,inletX,inletZ),rectangle(21.307,14.328,.61,-40.873,-11.839))
  for(let j=-7;j<=7;j++)for(let i=-15;i<16;i++){
    const x=i*3.516+Math.abs(j%2)*1.758,y=3.045*j
    if(x<-11.827&&y<-3.5)continue
    if(x<-13.9&&y>-3.5&&y<20.73)continue
    if(y>19.6&&x<-50)continue
    s.holes.push(polygon(x,y,1.684,6,tau/4))
  }
  for(const x of [-57.416,57.416])for(const y of [-26.73,.241,26.73])s.holes.push(circle(1.417,x,y))
  plate(g,coat,s,1.297,0,0,0,.117,4,1)
  box(g,lip,97.673,6.319,.897,0,27.016,.689,.392)
  for(const x of [-44.53,44.53])screw(g,x,27.016,1.173,.935)
  inlet(g)
  return batch(g)
}
// World-space cable dressing and the detachable plug board share these pin
// centres. +Y is the modular side. The latch points toward the base plate.
export const ports=[
  [-.481,-7.76,9],[-27.573,-7.76,5],[-28.984,6.398,4],
  [-6.278,6.398,4],[16.383,6.398,4],[-28.984,20.551,4],
  [38.673,6.398,3],[38.673,-7.76,3],[23.678,-7.76,3]
] as const
export const portPitch=3,portDepth=10.521,portLevel=49.879
export function output(){
  const g=group()
  const face=rectangle(122.341,62.331,1.087)
  for(const [x,y,n] of ports){
    face.holes.push(rectangle(n*portPitch+3.778,7.948,.474,x,-y))
    face.holes.push(rectangle(4.461,3.223,.119,x,-y+5.774))
  }
  plate(g,coat,face,1.133,0,0,-.466,.117,4,1)
  box(g,lip,101.382,9.513,.819,0,26.581,.004,.361)
  for(const [x,y] of [[-57.612,-26.815],[57.612,-26.815],[-55.231,9.083],[50.227,9.083],[27.91,26.847],[-45.112,26.847]])screw(g,x,y,.486,.954)
  const ink=group(g)
  ink.rotation.z=Math.PI
  for(const [name,x,y,w] of [['SATA / PATA',-38.289,12.301,11.422],['PCIe / CPU',28.936,26.534,11.325],['MOTHERBOARD',13.792,-16.498,17.042]] as const){
    mark(ink,name,w,2.121,x,y,.193,imprint,457)
  }
  for(const [x,y,w,h] of [[-46.321,-2.147,.152,28.83],[-39.441,-16.631,13.771,.142],
    [-28.021,4.106,.152,16.163],[-22.887,-2.441,.152,27.819],
    [-9.587,-16.631,26.415,.141],[30.977,-16.631,15.453,.141],
    [38.621,-2.52,.152,28.341],[-20.585,5.364,.144,13.623],
    [9.221,12.145,21.437,.139],[19.822,19.351,.134,14.571],
    [38.591,19.312,.146,14.495],[9.124,-1.717,58.456,.133]])box(ink,pale,w,h,.076,x,y,.178)
  return batch(g)
}
export function daughter(){
  const g=group()
  const shape=rectangle(114.312,50.363,1.741)
  blank(g,shape,114.312,50.363,1.738,726,undefined,896)
  for(const [x,y,n] of ports){
    receptacle(group(g,x,-y,.879),n,portPitch,portDepth)
    for(let i=0;i<n;i++)for(const d of [-1,1]){
      const k=x+portPitch*(i-(n-1)*.5)
      disc(g,M.solder,.921,.781,k,-y+d*1.5,-1.106,16,.651)
      box(g,M.nickel,.648,.679,1.053,k,-y+d*1.5,-1.489,.133)
    }
  }
  for(let i=0;i<16;i++){
    disc(g,M.solder,.913,3.242,-45.441+i*6.013,22.516,-.167,16)
    smd(g,-44.441+i*6.013,16.577,.88,1.124,true,i%3)
  }
  for(const x of [-45.321,43.319])for(const y of [-18.778,18.778]){
    disc(g,M.graphite,2.721,6.16,x,y,3.671,24)
    screw(g,x,y,-.91,.823).rotation.y=tau/2
  }
  return batch(g)
}
export function tray(){
  const g=group()
  box(g,lip,123.512,98.132,1.232,0,0,0,.451)
  box(g,satin,111.532,87.413,.263,0,0,-.689,.119)
  const stamp=group(g,0,0,-.85)
  stamp.rotation.x=tau/2
  mark(stamp,'CORSAIR',25.358,5.336,-32.7,32.72,.096,imprint,642)
  mark(stamp,'SF750',21.116,7.871,32,32.72,.096,imprint,665)
  for(let j=0;j<6;j++)box(stamp,pale,92,.174,.089,0,21.449-j*6.308,.105)
  for(let j=0;j<6;j++)box(stamp,pale,.172,31.471,.097,(j-2.5)*18.4,5.675,.102)
  for(let j=0;j<5;j++){
    const x=(j-2)*18.4
    mark(stamp,['+3.3V','+5V','+12V','−12V','+5Vsb'][j],12.737,2.826,x,18.461,.183,imprint,535)
    mark(stamp,['20A','20A','62.5A','0.3A','3A'][j],10.472,2.841,x,12.157,.183,imprint,483)
  }
  mark(stamp,'750 W',18.173,4.292,0,-6.813,.171,imprint,544)
  for(let i=0;i<48;i++)if(i%7!==1)box(stamp,pale,.356+.277*(i%3),8.229,.173,9.633+i*.809,-31.723,.251)
  for(const x of [-53.364,53.364]){
    box(g,coat,15.117,97.978,1.173,x,0,.629,.384)
    for(const y of [-41.77,31.417])disc(g,lip,3.684,3.431,x,y,2.482,24)
  }
  return batch(g)
}
