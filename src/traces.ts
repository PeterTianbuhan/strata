import * as T from 'three'
import {metal as M,finish,etching} from './surfaces'
import {plate,box,disc,random,tau,type Parent} from './parts'
type Context=CanvasRenderingContext2D
const brown=finish(0x975c32,.313,.481,.752)
const cap=finish(0x5d5246,.455,.379,.627)
const terminal=finish(0xa9a495,.327,.859,.664)

export function smd(p:Parent,x:number,y:number,base:number,size=1,vertical=false,type=0){
  const u=vertical?1:1.717,v=vertical?1.717:1
  box(p,terminal,size*u,size*v,.647*size,x,y,base+.326*size,.082*size)
  box(p,[cap,M.soft,brown,M.ceramic][type%4],size*u*(vertical?1.02:.61),size*v*(vertical?.61:1.02),.669*size,
    x,y,base+.35*size,.071*size)
}
export function flatPack(p:Parent,x:number,y:number,base:number,w=5,n=8){
  box(p,M.soft,w,w,1.006,x,y,base+.594,.141)
  disc(p,M.graphite,.208,.051,x-w*.362,y+w*.362,base+1.108,12)
  for(let i=0;i<n;i++)for(const d of [-1,1]){
    const v=(i-(n-1)*.5)*(w-1)/n
    box(p,M.solder,.562,.18,.451,x+d*(w*.5+.039),y+v,base+.261,.043)
    box(p,M.solder,.18,.562,.451,x+v,y+d*(w*.5+.039),base+.261,.043)
  }
}

// Lay a pair of masks over the actual milled FR-4. Front and back share one
// texture so the bevel and drilled edges can stay in the same draw call.
export function blank(p:Parent,shape:T.Shape,w:number,h:number,thickness:number,seed:number,
  inks?:(c:Context,side:number)=>void,resolution=1536){
  const tw=resolution,th=Math.floor(resolution*h/w)
  const map=etching(tw,th*2,c=>{
    const rnd=random(seed)
    for(const side of [1,-1]){
      c.save()
      c.translate(tw*.5,th*(side>0?.5:1.5))
      c.scale(tw/w,-th/h)
      c.beginPath();c.rect(-w*.5,-h*.5,w,h);c.clip()
      c.fillStyle=side>0?'#14171b':'#181a1c';c.fillRect(-w,-h,w*2,h*2)
      const ratio=Math.max(.57,Math.min(1,Math.sqrt(w*h)/86))
      for(let j=0;j<w*h*.014/(ratio*ratio);j++){
        c.save()
        c.translate((rnd()-.5)*w,(rnd()-.5)*h)
        c.rotate(Math.floor(rnd()*4)*tau/4)
        c.scale(ratio,ratio)
        const dir=rnd()>.5?-1:1
        const n=Math.floor(14*rnd()+3)
        const lead=rnd()*18+3,leg=rnd()*13+2,run=rnd()*19+1
        c.lineWidth=.106
        c.strokeStyle=['#383936','#2c3032','#333335','#292d31'][j%4]
        for(let k=0;k<n;k++){
          const y=(k-n*.5)*.352
          const a=lead-y*.414*dir,b=a+leg
          c.beginPath()
          c.moveTo(-.315*(k%3),y)
          c.lineTo(a,y);c.lineTo(b,y+dir*leg)
          c.lineTo(b+run,y+dir*leg)
          c.stroke()
          c.fillStyle=rnd()<.16?'#aa9166':'#686660'
          c.beginPath();c.arc(b+run,y+dir*leg,.157,0,tau);c.fill()
          c.fillStyle='#121312'
          c.beginPath();c.arc(b+run,y+dir*leg,.082,0,tau);c.fill()
        }
        c.restore()
      }
      for(let j=0;j<w*h*.012;j++){
        const x=(rnd()-.49)*w,y=(rnd()-.5)*h
        c.save()
        c.translate(x,y);c.scale(side*ratio,-ratio)
        c.font='.88px Menlo, monospace'
        c.fillStyle='#9b988a'
        c.fillText(['R','Q','C','L','U','D'][j%6]+(118+j),0,0)
        c.lineWidth=.091;c.strokeStyle='#aba99c'
        if(j%3)c.strokeRect(0,-2.809,2.41,1.944)
        for(let k=0;k<6;k++){
          c.fillStyle=j%4?'#767871':'#ab935f'
          c.fillRect(k*.655,-2.24,.214,.549)
        }
        c.restore()
      }
      inks?.(c,side)
      c.restore()
    }
  })
  const mat=finish(0xffffff,.347,.471,.787)
  mat.map=map;mat.bumpMap=map;mat.bumpScale=.041
  const piece=plate(p,mat,shape,thickness,0,0,0,.068,6,2)
  const {uv,position}=piece.geometry.attributes
  for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i)
    uv.setXY(i,.5+x/w,(position.getZ(i)>.0?.75:.25)+.498*y/h)
  }
  return piece
}
export function pinArray(c:Context,x:number,y:number,nx:number,ny:number,dx:number,dy=dx,r=.139){
  c.save()
  c.fillStyle='#27282a'
  c.fillRect(x-dx*nx/2,y-dy*ny/2,nx*dx,ny*dy)
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    c.fillStyle=(i+j)%8?'#b0a88d':'#e2c694'
    c.beginPath();c.arc(x+(i-(nx-1)*.5)*dx,y+(j-(ny-1)*.5)*dy,r,0,tau);c.fill()
  }
  c.restore()
}
