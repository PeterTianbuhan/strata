import * as T from 'three'
import {batch,box,disc,group,plate,random,smooth,tau,type Parent} from './parts'
import {study,envelope} from './model'
import {deposited} from './crystal'
import {metal as M,finish,etching} from './surfaces'

const epoxy=finish(0x624732,.39,.18,.6)
const electro=deposited(0xcd7a47,.247,.934,.212,.86,.128,.43)
const foil=deposited(0x9c5132,.299,.902,.341,.84,.091,.69)
const flash=deposited(0xf0c577,.179,.891,.344,.71)
const mask=finish(0x151b1f,.385,.47,.85)
const inside=finish(0xa65b33,.355,.88,.78)
const land=3.27,drill=1.44,outside=1.751
const height=17.34,z0=height/2,depth=.295
const width=11.87,n=8,gap=(height-depth)/(n-1)

// Alternating warp and weft of the laminate at the polished edge. The
// transverse bundles leave hundreds of small elliptical fibre sections.
function weave(){
  const texture=etching(1536,256,c=>{
    const r=random(1315)
    c.fillStyle='#473025';c.fillRect(0,0,1536,256)
    for(let side=0;side<2;side++){
      const v=side?171:45
      for(let i=0;i<57;i++){
        const y=v+(i-28)*1.244
        c.beginPath()
        for(let x=0;x<=1536;x+=8){
          const base=17*Math.sin(x*tau/512+side*Math.PI)
          c[x?'lineTo':'moveTo'](x,y+base+r()*2.6)
        }
        c.lineWidth=.78+r()*.89
        c.strokeStyle='hsla('+(23+r()*17)+',29%,'+(28+28*r())+'%,.8)';c.stroke()
      }
      for(let j=0;j<6;j++){
        const cx=128+j*256
        for(let a=-10;a<=10;a++)for(let b=-5;b<=5;b++){
          if((a/10.38)**2+(b/5.3)**2>1||r()<.04)continue
          const x=cx+a*10.22+r()*2.27
          const y=v+(side?-58:58)+b*7.16+(j%2?8:-8)+r()*1.65
          c.fillStyle='hsl(35,32%,'+(49+r()*25)+'%)'
          c.beginPath();c.ellipse(x,y,4.31,3.31,r()*.18,0,tau);c.fill()
          c.fillStyle='rgba(86,58,31,.5)';c.beginPath();c.ellipse(x,y,3.04,2.24,.084,0,tau);c.fill()
        }
      }
    }
    for(let j=0;j<13700;j++){
      c.fillStyle=r()>.5?'#f6d49c3c':'#160c0938'
      c.fillRect(r()*1536,r()*256,2,.89+r()*.86)
    }
  })
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  const m=finish(0x818e85,.475,.52,.43)
  m.map=m.bumpMap=texture;m.bumpScale=.0065
  return m
}
const resin=weave()
function fringe(r:number,w=width,h=width){
  const s=new T.Shape()
  s.moveTo(0,-h);s.lineTo(w,-h);s.lineTo(w,h);s.lineTo(0,h)
  s.lineTo(0,r);s.absarc(0,0,r,tau/4,-tau/4,true);s.lineTo(0,-h)
  s.closePath()
  return s
}
function arc(r1:number,r2:number){
  const s=new T.Shape()
  s.absarc(0,0,r2,-tau/4,tau/4,false)
  s.lineTo(0,r1);s.absarc(0,0,r1,tau/4,-tau/4,true);s.lineTo(0,-r2)
  s.closePath()
  return s
}
function dielectric(p:Parent,z:number,i:number){
  const d=gap-depth+.0066
  const laminate=plate(p,resin,fringe(outside+.012),d,0,0,z,.017,41,1)
  const geo=laminate.geometry
  const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  const norm=geo.getAttribute('normal')
  for(let j=0;j<uv.count;j++){
    const x=pos.getX(j),y=pos.getY(j),h=pos.getZ(j)
    if(Math.abs(norm.getZ(j))>.8)uv.setXY(j,x/8.27,y/8.27)
    else uv.setXY(j,(x+y)*(.094+.007*Math.sin(5*i))+i*.1736,h/d+.5)
  }
  for(const a of [-1,1]){
    box(p,epoxy,.05,width-outside,.112,0,a*(width+outside)/2,z,.013)
    box(p,epoxy,width,.051,.11,width/2,a*width,z,.022)
  }
}
function sample(id:number){
  const part=group()
  const rng=random(id+2377)
  plate(part,electro,arc(drill,outside),height,0,0,0,.027,52)
  plate(part,inside,arc(drill-.052,drill+.037),height-.59,0,0,0,.009,52)
  for(let j=0;j<41;j++){
    if(rng()<.67)continue
    plate(part,foil,arc(drill-.069,drill-.044),.04,0,0,(rng()-.5)*16,.003,28,1)
  }
  for(let i=0;i<n;i++){
    const z=z0-depth*.5-i*gap
    const face=i===0||i===n-1
    const tie=face||i===2||i===5
    const solid=i===2||i===4||i===6
    if(tie&&!face){
      for(const side of [-1,1]){
        const len=side>0?width-outside:3.49
        const s=side*(outside+len*.5)
        box(part,electro,.133,len,depth+.037,-.031,s,z,.035)
        box(part,flash,.045,len,.039,-.092,s,z+depth*.42,.018)
      }
    }
    if(i<n-1)dielectric(part,z-gap/2,i)
    if(solid){
      plate(part,foil,fringe(tie?outside:land+.53),depth,0,0,z,.021,40)
      if(!tie)plate(part,epoxy,arc(outside+.04,land+.548),depth,0,0,z,.012,38)
    }else{
      const plated=tie?land:outside
      plate(part,face?mask:epoxy,fringe(plated),depth,0,0,z,.019,40)
      if(tie)plate(part,electro,arc(drill,land),depth+.009,0,0,z,.017,46)
      const axis=i===5||face
      if(axis){
        for(let j=-8;j<=8;j++){
          const dist=Math.abs(j*1.177)
          const start=dist>land+.416?.035:Math.sqrt((land+.761)**2-dist**2)
          const w=i===5&&j===0?1.096:.597
          const length=j===0&&tie?width-2.87:width-start
          box(part,face?M.graphite:electro,length,w,depth+.041,width-length/2,1.177*j,z,.056)
        }
      }else for(let j=0;j<7;j++){
        box(part,electro,.52,width*2,depth+.008,3.21+j*1.228,0,z,.056)
      }
    }
  }
  for(const side of [-1,1]){
    const top=side*z0
    plate(part,flash,arc(drill-.008,land-.107),.092,0,0,top,.024,56)
    plate(part,M.bronze,arc(drill+.12,drill+.168),.029,0,0,top+.054*side,.006,52)
    plate(part,M.steel,arc(land+.401,land+.535),.046,0,0,top+.029*side,.017,48)
    for(const d of [-1,1]){
      const k=rng()*3.4
      for(let j=0;j<5;j++){
        const x=3.565+k+j*.782,y=7.09*d
        box(part,M.steel,.51,1.66,.114,x,y,top+.064*side,.051)
        box(part,mask,.34,1.49,.138,x,y,top+.063*side,.043)
        disc(part,flash,.196,.087,x,y+1.5*d,top+.046*side,18)
      }
    }
    // The two exposed edges of the deposit are much brighter after sectioning.
    for(const d of [-1,1]){
      box(part,electro,.038,outside-drill+.071,height-.061,-.021,d*(outside+drill)/2,0,.018)
      box(part,flash,.052,.042,height-.21,-.024,d*(drill+.013),0,.016)
    }
  }
  return batch(part)
}
export function via(){
  const node=study('via','镀通孔')
  node.lens=true
  node.body.scale.setScalar(.095)
  const a=sample(0),b=sample(1)
  node.body.add(a,b)
  b.rotation.z=Math.PI
  node.bounds=[a,b].map(o=>envelope(o,[width,width*2,17.65],[width/2,0,0]))
  node.frame=(t,portrait)=>{
    const r=smooth(.04,.87,t),s=smooth(.13,1,t)
    a.position.x=11.36*r+4.51*s*portrait
    b.position.x=-a.position.x
    a.rotation.z=-.313*s
    b.rotation.z=Math.PI+.313*s
    a.rotation.y=1.033*s
    b.rotation.y=-.87*s
    a.position.y=-1.37*s
    b.position.y=1.37*s
    return {az:-31+15*s,el:23-5*r,bank:9-23*s+portrait*(39+51*s),fill:.803+.036*r+.028*portrait,
      reflector:1.39,exposure:.88,tint:[.425,.191,-.123]}
  }
  return node
}
