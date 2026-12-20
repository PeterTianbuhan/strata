import * as T from 'three'
import {random,tau} from './parts'
import {etching,finish} from './surfaces'

export const chipX=-42
export const mounts=[[-65,-23],[-65,23],[-19,23],[-19,-23],[-109,40],[-109,-40],[19,37],[19,-37]]
export const memorySites=[[chipX-7.65,27.4],[chipX+7.65,27.4],[chipX-27.4,-7.65],
  [chipX-27.4,7.65],[chipX+27.4,-7.65],[chipX+27.4,7.65]]

export function boardPath(){
  const s=new T.Shape()
  const path=[[-117,-34],[-110,-34],[-109,-42],[-101,-44],[34,-44],[36,-42],
    [36,-35],[7,-6],[7,6],[37,35],[37,43],[35,45],[-105,45],[-109,42],[-110,35],[-117,35]]
  s.moveTo(...path[0] as [number,number])
  for(const [x,y] of path.slice(1))s.lineTo(x,y)
  s.closePath()
  return s
}
function bga(c:CanvasRenderingContext2D,x:number,y:number,size:number,count:number,d:number,dark=false) {
  c.fillStyle=dark?'#291c14':'#242528'
  c.fillRect(x-size/2,y-size/2,size,size)
  const k=size/count
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    if(i>count*.25&&j>count*.25&&i<count*.75&&j<count*.75&&(i+j)%5===0) continue
    c.fillStyle=(i+j)%7===0?'#cca663':'#aba594'
    c.beginPath();c.arc(x+(i+.5)*k-size/2,y+(j+.5)*k-size/2,d,0,tau);c.fill()
  }
}
type Ctx=CanvasRenderingContext2D
// Bundles share the same elbows. An offset normal at each 45-degree corner
// preserves spacing; tiny doglegs and via lands break up the straight runs.
function tracks(c:Ctx,seed:number,etched:boolean,side:number){
  const rnd=random(seed)
  for(let k=0;k<115;k++){
    c.save()
    const x=rnd()*176-129,y=rnd()*121-60
    c.translate(x,y); c.rotate(Math.floor(rnd()*4)*Math.PI/2)
    const len=3+rnd()*24,reach=2+rnd()*28, bend=(2+rnd()*20)*(rnd()>.5?1:-1)
    const n=3+Math.floor(rnd()*16)
    const trace=etched?(k%3===0?'#e2a061':'#b9703e'):(k%3===0?'#383638':'#2d3032')
    c.lineWidth=etched?.165:.108
    for(let i=0;i<n;i++){
      const offset=(i-n/2)*.335
      const start=len-.414*Math.sign(bend)*offset
      const end=start+Math.abs(bend)
      c.strokeStyle=trace
      c.beginPath()
      c.moveTo(0,offset)
      c.lineTo(start,offset);c.lineTo(end,bend+offset)
      const stop=end+reach+(i%2===1?.71:0)
      c.lineTo(stop,bend+offset)
      c.stroke()
      c.fillStyle=etched?'#ffce83':'#686456'
      c.beginPath();c.arc(stop,bend+offset,.153,0,tau);c.fill()
      c.fillStyle='#0a0a0b'
      c.beginPath();c.arc(stop,bend+offset,.074,0,tau);c.fill()
    }
    c.restore()
  }
  for(let i=0;i<156;i++){
    const x=rnd()*152-116,y=rnd()*88-43
    c.fillStyle=etched?'#a57847':'#2a2927'
    const w=rnd()*8
    c.fillRect(x,y,w,.18)
    for(let n=0;n<5;n++){
      c.fillStyle=etched?'#de9351':'#69655d'
      c.fillRect(x+n*.68,y+.4,.3,.39)
    }
  }
  if(side>0)for(const y of [-18,18]){
    c.lineWidth=.156
    for(let j=0;j<24;j++){
      c.strokeStyle=etched?'#ffd49a':'#514943'
      c.beginPath();c.moveTo(-68+j*.565,y)
      c.lineTo(-68+j*.565,y+Math.sign(y)*(9+j*.21))
      c.lineTo(-60+j*.565,y+Math.sign(y)*(17+j*.21));c.stroke()
    }
  }
}
function silk(c:Ctx){
  const rnd=random(314)
  c.strokeStyle='#c6c5ad';c.fillStyle='#c6c5ad'
  c.lineWidth=.093
  c.font='0.85px Menlo, monospace'
  for(let i=0;i<320;i++){
    const x=-107+rnd()*131,y=rnd()*80-39
    if(x>5-Math.max(0,5-Math.abs(y)))continue
    c.fillText(['R','Q','C','L','U'][i%5]+(i+11),x,y)
    if(i%2) c.fillRect(x,y+.34,1.85,.08)
    if(i%5===0)c.strokeRect(x-.51,y-1.3,3.12,1.85)
  }
  for(const [x,y] of mounts){
    c.strokeStyle='#cac7bc'
    c.beginPath();c.arc(x,-y,3.31,0,tau);c.stroke()
    c.strokeStyle='#0f1112'
    c.lineWidth=.72
    c.beginPath();c.arc(x,-y,2.82,0,tau);c.stroke()
    c.lineWidth=.093
    for(let n=0;n<12;n++){
      c.fillStyle='#b7a674'
      c.beginPath();c.arc(x+Math.sin(n*tau/12)*2.74,-y+Math.cos(n*tau/12)*2.74,.167,0,tau);c.fill()
    }
  }
  c.strokeStyle='#c7c7b3'
  c.fillStyle='#c7c7b3'
  c.font='bold 1.37px Menlo, monospace'
  c.fillText('PG   01      REV  A',-81,39)
  c.font='bold 1.28px Menlo, monospace'
  c.fillText('GB205    12G',-25,-38)
  for(let i=0;i<48;i++){
    c.fillRect(-35+i*.32,-41,rnd()*.239+.042,3.37)
  }
  for(let i=0;i<256;i++){
    c.fillStyle=i%6?'#8f8f82':'#b6945a'
    const x=rnd()*130-107,y=rnd()*84-42
    c.fillRect(x,y,.19,.53)
    c.fillRect(x+.44,y,.19,.53)
  }
}
export function laminateSurface(index:number,etched=false){
  const texture=etching(2560,1536,c=>{
    c.scale(16,16)
    c.translate(120,48)
    c.fillStyle=etched?'#49271b':'#191b1d'
    c.fillRect(-120,-48,160,96)
    tracks(c,3637+index*23,etched,index)
    if(!etched)silk(c)
    bga(c,chipX,0,34.36,39,.265,etched)
    for(const [x,y] of memorySites)bga(c,x,-y,11.52,14,.208,etched)
  })
  const mat=finish(0xffffff,etched?.304:.435,etched?.86:.49,.44)
  mat.map=texture
  mat.bumpMap=texture
  mat.bumpScale=etched?.033:.019
  return mat
}
// Extrusions use millimetres for their native UVs. Only project the broad
// faces onto the board artwork, keeping the cut edge a separate material.
export function laminateUV(g:T.BufferGeometry) {
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv')
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+120)/160,(pos.getY(i)+48)/96)
}

export function reverseMask(){
  const map=etching(2048,1229,c=>{
    // Planar projection on the solder side. Reflected printing reads in the
    // same direction as the neighbouring marks when seen from underneath.
    c.scale(12.8,12.8)
    c.translate(120,48)
    c.fillStyle='#131518'
    c.fillRect(-120,-48,160,97)
    tracks(c,4319,false,1)
    c.save();c.translate(chipX,0);c.scale(-1,1)
    const rnd=random(2466)
    for(let side=0;side<4;side++){
      c.rotate(tau/4)
      for(let i=0;i<39;i++)for(let j=0;j<7;j++){
        if(rnd()<.16)continue
        const x=(i-19)*.91,y=12.65+j*.944
        c.fillStyle=rnd()<.66?'#484443':'#554721'
        c.beginPath();c.arc(x,y,.195,0,tau);c.fill()
        c.fillStyle='#0c0e0f';c.beginPath();c.arc(x,y,.082,0,tau);c.fill()
      }
    }
    c.strokeStyle='#9f9983';c.lineWidth=.083
    c.strokeRect(-12.4,-12.4,24.8,24.8)
    c.restore()
    for(const [x,y] of mounts){
      c.strokeStyle='#a29c83';c.lineWidth=.142
      c.beginPath();c.arc(x,-y,3.14,0,tau);c.stroke()
    }
    c.save();c.translate(-80,31);c.scale(-1,1)
    c.fillStyle='#bcb9ac';c.font='1.2px Menlo,monospace'
    c.fillText('PG  01   REV A',0,0)
    for(let i=0;i<56;i++)c.fillRect(i*.25,1,.047+.155*rnd(),2.49)
    for(let j=0;j<19;j++)for(let i=0;i<19;i++){
      if(rnd()>.5||j===0||i===18)c.fillRect(i*.262-5.96,j*.262-1,.266,.266)
    }
    c.restore()
  })
  const m=finish(0xffffff,.478,.42,.62)
  m.map=map;m.bumpMap=map;m.bumpScale=.013
  return m
}
