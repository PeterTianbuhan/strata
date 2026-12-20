import * as T from 'three'
import {random,tau} from './parts'
import {etching,finish} from './surfaces'

export const chipX=-42
export const mounts=[[-65,-23],[-65,23],[-19,23],[-19,-23],[-109,40],[-109,-40],[19,37],[19,-37]]
export const memorySites=[[chipX-7.65,27.4],[chipX+7.65,27.4],[chipX-27.4,-7.65],
  [chipX-27.4,7.65],[chipX+27.4,-7.65],[chipX+27.4,7.65]]

// Components on the solder side use a local frame looking into the back.
// Feed this same footprint plan to both the assembled card and the bare mask.
export const rearControllers=[[82,38],[4,15],[39,-32],[22,33]]
export function smdSize(turned:boolean,type:number){
  const length=type===0?2.05:1.29,width=length*.54
  return {length,width,x:turned?width:length,y:turned?length:width}
}
export const rearParts=(()=>{
  const placed:{x:number,y:number,turned:boolean,type:number}[]=[]
  const occupied=rearControllers.map(([x,y])=>({x,y,w:6.95,h:6.95}))
  for(const [x,y] of mounts)occupied.push({x:-x,y,w:6.3,h:6.3})
  const place=(x:number,y:number,turned:boolean,type:number)=>{
    const {x:w,y:h}=smdSize(turned,type)
    if(occupied.some(s=>Math.abs(x-s.x)<(w+s.w)/2+.17&&Math.abs(y-s.y)<(h+s.h)/2+.17))return
    occupied.push({x,y,w,h})
    placed.push({x,y,turned,type})
  }
  const rnd=random(394)
  for(let j=0;j<8;j++)for(let i=0;i<13;i++){
    if((i===6&&j>1&&j<6)||rnd()<.063)continue
    place(-chipX+(i-6)*1.654,(j-3.5)*2.64,true,0)
  }
  for(const [x,y] of memorySites){
    const top=y>20
    for(let j=0;j<8;j++)for(const v of [-1,1]){
      const a=(j-3.5)*1.63
      place(-x+(top?a:v*3.72),y+(top?v*3.72:a),top,1)
      if(j%2===0)place(-x+(top?a:v*1.9),y+(top?v*1.9:a),top,1)
    }
  }
  for(let i=0;i<9;i++){
    const y=(i-4)*7.92
    for(let j=0;j<8;j++)for(const v of [-1,1]){
      if(rnd()<.22)continue
      place(80.96+j*2.23,y+v*1.13,false,j%2)
    }
    for(let j=0;j<5;j++)place(73.29+(j%2)*1.48,y+(j-2)*1.47,true,1)
  }
  for(const [x,y] of rearControllers){
    for(let k=-2;k<=2;k++){
      place(x+k*1.205,y-4.66,true,1)
      if(rnd()<.713)place(x+4.81,y+k*1.055,false,1)
    }
  }
  return placed
})()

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

function solderMask(c:Ctx){
  // Draw from behind, with the same origin as the placed parts.
  const rnd=random(4319)
  c.save()
  c.scale(-1,-1)
  function via(x:number,y:number,r=.149,bright=false){
    c.fillStyle=bright?'#c2a065':'#6e695a'
    c.beginPath();c.arc(x,y,r,0,tau);c.fill()
    c.fillStyle='#111316';c.beginPath();c.arc(x,y,r*.532,0,tau);c.fill()
  }
  function ribbon(x:number,y:number,angle:number,lanes:number,a:number,offset:number,b:number){
    c.save();c.translate(x,y);c.rotate(angle)
    for(let i=0;i<lanes;i++){
      const z=(i-lanes*.5)*.381
      const turn=a-z*.414*Math.sign(offset)
      const next=turn+Math.abs(offset)
      const end=next+b+.441*(i%2)
      c.lineWidth=i%4===0?.147:.103
      c.strokeStyle=i%4===0?'#343637':'#29292c'
      c.beginPath()
      c.moveTo(0,z);c.lineTo(turn,z)
      c.lineTo(next,z+offset);c.lineTo(end,z+offset);c.stroke()
      via(0,z,.145)
      via(end,z+offset,.16,rnd()<.096)
    }
    c.restore()
  }
  for(const d of [-1,1]){
    ribbon(58,8*d,0,12,2.4,4.54*d,3.49)
    ribbon(25,10*d,Math.PI,14,3.28,4.13*d,2.115)
    ribbon(23,17.65*d,Math.PI,11,5.61,-8.26*d,11.28)
    ribbon(56,18*d,d*tau/4,16,5.65,4.12,7.98)
    ribbon(70,15*d,d*tau/4,9,6.027,-1.81,12.12)
    ribbon(14,18*d,d*tau/4,12,4.19,-1.12,13.92)
    ribbon(31,20*d,d*tau/4,10,2.74,5.24,2.36)
    ribbon(98,18*d,Math.PI,9,2.31,3.38*d,9.49)
    ribbon(98,4*d,Math.PI,10,4.31,-2.38*d,7.49)
  }
  for(const x of [3,9,15,21,27])ribbon(x,-41,Math.PI/2,8,2.63,2.71,6.85)
  for(let i=0;i<4;i++){
    const cy=[-31.631,-10.93,9.92,30.37][i]
    const y=(i<2?-1:1)
    ribbon(108,cy,Math.PI,10,7.213,y*4.02,6.12)
    for(const d of [-1,1]){
      for(const x of [102.744,111.093])via(x,cy+d*6.411,.638,true)
      for(let j=-4;j<=4;j++){
        const x=104.37+1.034*(j%2)
        via(x,cy+j*.916+d*.173,.157)
      }
    }
  }
  for(const [x,y] of memorySites){
    c.save();c.translate(-x,y)
    if(y<=20)c.rotate(tau/4)
    for(const d of [-1,1])for(let j=0;j<17;j++){
      via((j-8)*.737,d*5.48,.157)
      if(j%2===0)via((j-8)*.737,d*4.77,.13,true)
    }
    c.restore()
  }
  for(const [x,y] of rearControllers){
    c.save();c.translate(x,y)
    c.fillStyle='#242629';c.fillRect(-3.27,-3.27,6.54,6.54)
    c.fillStyle='#686763';c.fillRect(-2.26,-2.26,4.52,4.52)
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)via(i*.844,j*.844,.169)
    for(let side=0;side<4;side++){
      c.rotate(tau/4)
      c.strokeStyle='#c7c6bd';c.lineWidth=.113
      c.beginPath();c.moveTo(-2.928,3.557);c.lineTo(-3.557,3.557);c.lineTo(-3.557,2.928);c.stroke()
      c.fillStyle='#aaa598'
      for(let j=-5;j<=5;j++)c.fillRect(.48*j-.112,2.774,.224,.69)
    }
    c.restore()
  }
  // Leave the pad metal in place when all the capacitors have lifted off.
  for(const {x,y,turned,type} of rearParts){
    const {length:l,width:w}=smdSize(turned,type)
    c.save();c.translate(x,y)
    if(turned)c.rotate(tau/4)
    c.fillStyle='#14171a';c.fillRect(-l*.547,-w*.558,l*1.094,w*1.116)
    for(const s of [-1,1]){
      c.fillStyle=type?'#958972':'#bbae8a'
      c.fillRect(l*s*.367-l*.169,-w*.479,l*.338,w*.958)
    }
    if(rnd()<.344){
      c.fillStyle='#aaa99e';c.fillRect(-.09,-w*.627,.22,.097)
    }
    c.restore()
  }
  for(const [x,y] of mounts){
    c.save();c.translate(-x,y)
    c.fillStyle='#131516';c.beginPath();c.arc(0,0,3.202,0,tau);c.fill()
    c.lineWidth=.47;c.strokeStyle='#b29b6d';c.beginPath();c.arc(0,0,2.274,0,tau);c.stroke()
    for(let j=0;j<12;j++)via(2.814*Math.sin(j*tau/12),2.814*Math.cos(j*tau/12),.139)
    c.restore()
  }
  c.restore()
}

export function reverseMask(){
  const map=etching(2560,1536,c=>{
    // Planar projection on the solder side. Reflected printing reads in the
    // same direction as the neighbouring marks when seen from underneath.
    c.scale(16,16)
    c.translate(120,48)
    c.fillStyle='#131518'
    c.fillRect(-120,-48,160,97)
    solderMask(c)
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
    c.save();c.translate(-77,38.65);c.scale(-1,1)
    c.fillStyle='#191b1c';c.fillRect(-6.41,-1.597,21.48,5.527)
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
