import * as T from 'three'
import {batch,box,disc,group,orb,plate,random,rectangle,sheet,smooth,tau} from './parts'
import {metal as M,finish,etching} from './surfaces'
import {attach,envelope,study} from './model'
import {die} from './die'
import {chipX} from './boardPaint'

const solderMask=finish(0x1d4035,.373,.318)
const pearl=finish(0xb4a987,.354,.64)
export const siliconW=16.48,siliconH=15.96
const matrix=35,pitch=.957
export function hasLand(i:number,j:number) {
  const x=Math.abs(i-17),y=Math.abs(j-17)
  if(x>15&&y>15)return false
  return (x+y)%2===0||x<8&&y<8||Math.max(x,y)>11
}
function routing(){
  const tex=etching(1536,1536,c=>{
    c.translate(768,768)
    c.scale(40,40)
    c.fillStyle='#1b4134'
    c.fillRect(-19.21,-19.21,38.5,38.5)
    const rnd=random(354)
    for(let n=0;n<4;n++){
      c.rotate(tau/4)
      for(let i=0;i<213;i++){
        c.strokeStyle=['#416253','#1b342c','#39604c','#47694d'][i%4]
        c.lineWidth=.026
        const x=(i-106)*.112
        c.beginPath();c.moveTo(x*.45,6.23)
        const y=6.9+rnd()*1.71
        c.lineTo(x*.45,y)
        c.lineTo(x,y+Math.abs(x*.55))
        c.lineTo(x,15.28+rnd()*1.22)
        c.stroke()
      }
      for(let i=0;i<19;i++)for(let j=0;j<59;j++){
        const x=(j-29)*.587,y=8.45+.52*i
        if(rnd()<.23)continue
        c.fillStyle=rnd()<.84?'#52725c':'#a09962'
        c.beginPath();c.arc(x,y,.07+rnd()*.057,0,tau);c.fill()
        c.fillStyle='#213327'
        c.beginPath();c.arc(x,y,.046,0,tau);c.fill()
      }
    }
    c.strokeStyle='#a79f73'; c.lineWidth=.043
    c.strokeRect(-18.74,-18.74,37.48,37.48)
    c.strokeRect(-18.31,-18.31,36.62,36.62)
    c.fillStyle='#122d26'
    c.fillRect(-8.74,-8.42,17.48,16.84)
    for(let i=0;i<84;i++)for(let j=0;j<84;j++){
      c.fillStyle=(i+j)%13===0?'#867053':'#d3a85d'
      c.beginPath()
      c.arc((i-41.5)*.193,(j-41.5)*.187,.055,0,tau)
      c.fill()
    }
    c.fillStyle='#eed599'
    c.beginPath();c.moveTo(-18.05,18.02);c.lineTo(-16.86,18.02);c.lineTo(-18.05,16.84);c.fill()
  })
  const mat=finish(0xffffff,.37,.455,.38)
  mat.map=tex;mat.bumpMap=tex;mat.bumpScale=.013
  return mat
}
function substrate(){
  const g=group()
  box(g,solderMask,38.4,38.4,.98,0,0,2.06,.146,2)
  sheet(g,routing(),38.19,38.19,0,0,2.556)
  box(g,M.bronze,38.33,38.33,.098,0,0,1.63,.045)
  const rnd=random(510)
  for(let i=0;i<4;i++){
    const edge=group(g)
    edge.rotation.z=i*tau/4
    for(let j=0;j<33;j++){
      const x=(j-16)*.762
      for(const y of [10.26,12.55]){
        if(rnd()>.77||Math.abs(x)>y+1.31)continue
        box(edge,M.gold,.478,1.39,.08,x,y,2.59,.034)
        box(edge,M.nickel,.429,1.25,.32,x,y,2.77,.061)
        box(edge,rnd()>.5?pearl:M.graphite,.444,.66,.366,x,y,2.8,.045)
      }
    }
    for(let j=0;j<12;j++){
      const x=(j-5.5)*2.28
      box(edge,M.gold,.68,.44,.059,x,13.79,2.6,.02)
      disc(edge,M.gold,.123,.086,x,14.31,2.6,8)
    }
  }
  for(const [x,y] of pinout())disc(g,M.gold,.316,.095,x,y,1.54,10)
  return batch(g)
}
function* pinout(){
  for(let i=0;i<matrix;i++)for(let j=0;j<matrix;j++){
    if(hasLand(i,j))yield [(i-17)*pitch,(j-17)*pitch] as const
  }
}
function joints(){
  const g=group()
  for(const [x,y] of pinout()){
    const ball=orb(g,M.steel,.383,x,y,1.216,12)
    ball.scale.z=.954
    disc(g,M.steel,.177,.084,x,y,1.541,10,.241)
  }
  return batch(g)
}
function guard(){
  const g=group()
  const s=rectangle(35.67,35.67,1.39)
  s.holes.push(rectangle(29.37,29.37,1.37))
  plate(g,M.nickel,s,.87,0,0,3.03,.134,16,3)
  return batch(g)
}
export function gpu(){
  const node=study('package','GPU 封装')
  const laminate=substrate(),balls=joints(),frame=guard()
  node.body.add(laminate,balls,frame)
  const silicon=attach(node,die(),0,0,3.46)
  node.bounds=[envelope(laminate,[38.4,38.4,1.53],[0,0,2.2]),envelope(balls,[33.4,33.4,.82],[0,0,1.2]),
    envelope(frame,[35.8,35.8,.9],[0,0,3]),envelope(silicon,[16.5,16,1.25])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.89,t),b=smooth(.24,1,t)
    silicon.position.z=3.46+a*22+b*8
    silicon.rotation.x=-.35*b
    frame.position.z=13.7*b
    balls.position.z=-20*a
    return {az:-28-20*a+39*a*portrait,el:19+33*a,bank:-2-28*a+22*portrait*a,
      fill:.799+.041*a,exposure:1.05,tint:[.04,.21,.18]}
  }
  return node
}

// A split print of the thermal interface. The small voids and the squeeze-out
// along its edges are shared by the negative on the underside of the plate.
function createPrint(){
  const rnd=random(877)
  const noise=new Float32Array(256*256).map(()=>rnd()-.5)
  function f(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y)
    const dx=x-i,dy=y-j
    const a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy)
    const at=(p:number,q:number)=>noise[(p&255)+256*(q&255)]
    return (1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1))
  }
  const size=512
  const arr=new Uint8ClampedArray(size*size*4)
  const residue=new Uint8ClampedArray(arr.length)
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
    const x=(i-size/2)*2/size,y=(j-size/2)*2/size
    const d=Math.pow(x**12+y**12,1/12)
    const n=f(3.1*x,3.1*y)+.57*f(6*x,6*y)+.284*f(12*x,12*y)+.16*f(24*x,24*y)+.09*f(48*x,48*y)+.044*f(96*x,96*y)
    const grains=f(36*x+4*n,36*y)+rnd()*.33
    const q=n+.051*grains
    const ridge=Math.exp(-Math.abs(q)*29)
    const index=(i+size*j)*4
    const lum=124+46*q+29*grains+46*ridge
    const edge=d+.067*q+grains*.023
    const gap=edge>1.009||Math.abs(q)*.77+edge>1.274
    for(let j=0;j<3;j++)arr[index+j]=residue[index+j]=lum+j*2
    arr[index+3]=gap||edge>.945||q<-.362?0:255
    residue[index+3]=gap||edge>.946||d<.934+.145*q+.014*grains?0:255
  }
  return [arr,residue].map(bytes=>etching(size,size,c=>c.putImageData(new ImageData(bytes,size,size),0,0)))
}
const [pasteMap,residueMap]=createPrint()
export function thermalPrint(flip=false){
  const m=finish(0xa1a4a8,.578,.35)
  m.map=m.bumpMap=flip?pasteMap:residueMap
  m.bumpScale=.044;m.alphaTest=.475
  m.side=T.DoubleSide
  const g=group()
  sheet(g,m,16.56,16.04,flip?chipX:0,0,flip?4.045:.566)
  return g
}
