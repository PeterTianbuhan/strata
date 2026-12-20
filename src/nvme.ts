import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,disc,group,lathe,part,random,smooth,tau,type Parent} from './parts'
import {metal as M,finish,etching,mark} from './surfaces'
import {blank,flatPack,pinArray,smd} from './traces'
import {cap,joints,nand} from './nand'

export const ssdX=-3.412,ssdY=-51.971,ssdZ=10.913
const polymer=finish(0x19191c,.471,.236,.847)
const ceramic=finish(0x333131,.471,.389,.931)
const liner=finish(0x514e50,.559,.487,1.11)
const plc=finish(0x253334,.389,.412,.662)
const lands=finish(0xe6b86e,.222,.842,.549)
const chips=[[-26.912,1],[-11.831,1],[-26.912,-1],[-11.831,-1]]
const edgeY=(i:number,d:number)=>(i>=5?2.09:0)+i*.5-9.11+(d===1?0:.247)

export function m2(p:Parent,cx:number,cy:number,cz:number){
  const g=group(p,cx,cy,cz)
  box(g,M.black,4.701,21.729,5.362,40.41,0,-.744,.243)
  box(g,M.carbon,4.296,20.857,2.57,37.74,0,-1.824,.186)
  box(g,M.carbon,4.917,20.771,1.131,37.397,0,1.217,.187)
  box(g,M.obsidian,3.925,1.282,2.662,37.862,-5.817,.141,.198)
  for(const d of [-1,1]){
    box(g,M.soft,7.614,1.126,5.939,39.196,d*10.548,-.851,.231)
    box(g,M.steel,6.171,1.842,.793,39.632,d*10.617,-3.356,.211)
    for(let i=0;i<(d>0?34:33);i++){
      const y=edgeY(i,d)
      box(g,lands,2.676,.286,.137,36.676,y,d*.511)
      box(g,M.solder,2.356,.251,.263,d===1?43.137:34.578,y,-3.423)
    }
  }
  lathe(g,M.nickel,[[1.376,-3.677],[3.424,-3.677],[3.424,-.468],[1.987,-.468],
    [1.987,.497],[1.673,.629],[1.376,.629],[1.376,-3.677]],-39.987,0,0,56)
  box(g,M.graphite,7.561,2.051,1.116,-40.041,.628,1.267,.513).rotation.z=.414
  disc(g,M.pewter,1.362,1.917,-39.987,0,.978,24)
}

function circuit(){
  const g=group()
  const s=new T.Shape()
  s.moveTo(-39.926,-10.516)
  for(const [x,y] of [[-39.461,-10.921],[35.417,-10.921],[35.417,-9.887],[39.588,-9.887],
      [39.911,-9.38],[39.911,-6.619],[35.465,-6.619],[35.465,-5.024],
      [39.911,-5.024],[39.911,9.368],[39.579,9.887],[35.417,9.887],
      [35.417,10.921],[-39.455,10.921],[-39.926,10.516],[-39.926,2.22]])s.lineTo(x,y)
  s.absarc(-39.926,0,2.22,tau/4,-tau/4,true);s.closePath()
  blank(g,s,80,22,.818,5187,(c,d)=>{
    for(const [x,side] of chips)if(side===d)pinArray(c,x,0,11,15,1.111,1.073,.21)
    if(d>0){
      pinArray(c,22.713,0,19,19,.751)
      pinArray(c,2.22,1.287,11,13,.775)
    }
    c.fillStyle='#141517';c.fillRect(35,-11,6,22)
  },1280)
  const rng=random(813)
  for(const d of [-1,1]){
    const side=group(g)
    if(d<0)side.rotation.x=tau/2
    for(let i=0;i<(d>0?34:33);i++){
      const y=d*edgeY(i,d)
      box(side,lands,3.703,.319,.067,37.644,y,.437,.027)
      box(side,M.bronze,.911,.112,.061,35.462,y,.436)
      disc(side,M.gold,.107,.065,34.974,y,.432,10)
    }
    lathe(side,lands,[[2.161,.413],[3.262,.413],[3.262,.477],[2.161,.477],[2.161,.413]],-39.911,0,0,48,Math.PI)
    for(const u of [-1,1]){
      for(let i=0;i<28;i++){
        if(rng()<.22)continue
        smd(side,-32.872+i*2.373,u*9.997,.431,.641,false,i%3)
      }
      for(let j=0;j<4;j++)smd(side,-36.712,u*(3.74+j*1.622),.421,.73,false,1)
      for(let j=0;j<8;j++)smd(side,32.224,u*(.371+j*1.211),.432,.613,false,j%4)
    }
    if(d>0){
      flatPack(side,2.379,-6.69,.432,4.356,8)
      flatPack(side,10.511,4.872,.432,4.457,7)
      for(let j=0;j<3;j++){
        box(side,M.solder,4.271,2.949,.415,10.389,-1.149-j*3.167,.664,.122)
        box(side,M.smoke,4.501,2.475,1.01,10.389,-1.149-j*3.167,1.219,.171)
      }
      for(const x of [-3.154,7.216])for(let j=0;j<11;j++)smd(side,x,-8.13+j*1.689,.431,.682,true,j%4)
    }else{
      for(let k=0;k<3;k++){
        for(let j=0;j<12;j++){
          smd(side,16.019+j*1.14,5.212-k*1.596,.431,.652,true,j%3)
          smd(side,16.019+j*1.14,-5.212+k*1.596,.431,.652,true,j%3)
        }
      }
      for(let i=0;i<8;i++)for(let j=0;j<6;j++)if(rng()<.722)smd(side,-1.317+i*1.879,6.271-j*2.422,.421,.736,false,j%3)
    }
  }
  return batch(g)
}
function controller(){
  const g=group()
  box(g,plc,15.979,15.971,.29,0,0,.396,.078)
  box(g,polymer,15.93,15.92,.896,0,0,1.017,.187)
  disc(g,M.graphite,.492,.032,-6.785,6.726,1.463,22)
  mark(g,'SanDisk',9.78,2.189,0,3.531,1.484,'#848689',710)
  mark(g,'NVMe',4.43,1.372,0,-.111,1.484,'#6e6963',500,true)
  for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
    if(Math.max(Math.abs(i),Math.abs(j))<=3)continue
    disc(g,M.solder,.211,.281,i*.751,j*.751,.131,10)
  }
  return batch(g)
}
function buffer(){
  const g=group()
  box(g,polymer,9.108,11.416,1.102,0,0,.894,.141)
  disc(g,ceramic,.224,.021,-3.746,4.874,1.442,18)
  mark(g,'D9',2.515,1.301,0,1.941,1.458,'#716f6f',660)
  mark(g,'DDR4',4.717,1.486,0,.171,1.458,'#6e6d6a',500,true)
  for(let i=-5;i<=5;i++)for(let j=-6;j<=6;j++)disc(g,M.solder,.212,.357,i*.775,j*.775,.171,10)
  return batch(g)
}

// Peel the label at constant arc length. The tangent rotates only inside
// the travelling bend, leaving both the free and bonded ends straight.
function label(){
  const g=group(),s=96,w=69.61,h=19.327
  const image=etching(2048,568,c=>{
    c.fillStyle='#151619';c.fillRect(0,0,2048,568)
    const rng=random(421)
    c.fillStyle='#dedcda';c.font='900 162px Helvetica Neue,Arial,sans-serif'
    c.fillText('WD_BLACK',52,216,926)
    c.font='bold 78px Helvetica Neue,Arial,sans-serif'
    c.fillText('SN850X  NVMe™ SSD',62,363,882)
    c.fillStyle='#e67832';c.fillRect(62,451,256,21)
    c.fillStyle='#bbb9b7';c.fillRect(1016,64,5,441)
    c.font='bold 126px Helvetica Neue,Arial,sans-serif'
    c.fillText('4TB',1096,167)
    c.font='46px Menlo,monospace'
    c.fillText('WDS400T2X0E',1096,263)
    c.fillText('PCIe Gen4 ×4',1096,322)
    for(let i=1096;i<1980;i+=7)c.fillRect(i,402,1+rng()*6,86)
    for(let i=0;i<28;i++)for(let j=0;j<28;j++)if(rng()<.49)c.fillRect(1708+9*i,63+9*j,9,9)
  })
  const ink=finish(0xffffff,.483,.301,.883);ink.map=image
  const paper=new T.PlaneGeometry(w,h,s,1)
  const back=paper.clone()
  for(const geometry of [paper,back])(geometry.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
  const front=part(g,paper,ink),rear=part(g,back,liner)
  rear.position.z=-.078
  liner.side=T.BackSide
  front.frustumCulled=rear.frustumCulled=false
  const support=envelope(g,[w,h,.161])
  function bend(t:number){
    const twist=.694*smooth(.012,.331,t)*(1-smooth(.368,.734,t))
    let x=w*.5,z=0
    for(let i=0;i<=s;i++){
      const u=i/s
      const angle=twist*smooth(.95-t*1.659,1.26-t*1.659,u)
      if(i>0){x-=Math.cos(angle)*w/s;z+=Math.sin(angle)*w/s}
      for(const geom of [paper,back]){
        const pos=geom.attributes.position
        for(const k of [s-i,s-i+s+1])pos.setXYZ(k,x,pos.getY(k),z)
        pos.needsUpdate=true
      }
    }
    support.points.length=0
    const pos=paper.attributes.position
    for(let k=0;k<=s;k+=4){
      for(const j of [k,k+s+1])support.points.push(new T.Vector3().fromBufferAttribute(pos,j))
    }
    for(const geom of [paper,back]){
      geom.computeVertexNormals()
      geom.computeBoundingSphere()
      geom.computeBoundingBox()
    }
  }
  return {g,bend,support}
}
export function nvme(){
  const node=study('ssd','WD_BLACK SN850X')
  const pcb=circuit(),silicon=controller(),dram=buffer(),strip=label()
  node.body.add(pcb,silicon,dram,strip.g)
  const flash=nand(),master=attach(node,flash)
  const small=group()
  small.add(cap(),joints(true))
  const memory=[master,small,small.clone(),small.clone()]
  node.body.add(...memory.slice(1))
  flash.hitArea=memory.slice(1)
  flash.pick=o=>{
    const i=memory.indexOf(master),j=memory.indexOf(o as T.Group)
    if(j>=0)[memory[i],memory[j]]=[memory[j],memory[i]]
  }
  node.bounds=[envelope(pcb,[80,22,3.172]),strip.support,
    envelope(silicon,[16,16,1.54],[0,0,.746]),envelope(dram,[9.24,11.446,1.48],[0,0,.74]),
    ...memory.map(g=>envelope(g,[14.043,18.062,1.54],[0,0,.742]))]
  node.frame=(t,portrait)=>{
    const a=smooth(.14,.814,t),b=smooth(.334,.982,t),c=smooth(.429,1,t)
    strip.bend(t)
    strip.g.position.set(-.62+5.56*c,4.431*a,2.104+35.917*a+17.673*c*portrait)
    strip.g.rotation.x=-.464*c
    silicon.position.set(22.713+9.43*b,-1.153*b,.417+19.87*b)
    silicon.rotation.set(-.339*c,-.314*c,.122*c)
    dram.position.set(2.22+5.184*b,1.287+1.915*b,.413+18.81*b)
    dram.rotation.set(-.292*c,-.214*c,.073*c)
    for(const [i,o] of memory.entries()){
      const [x,d]=chips[i]
      o.position.set(x+b*(i%2?-.664:-6.146)-2.561*c,1.374*c*d,d*(.411+20.361*b+portrait*6.226*b))
      o.rotation.set(-.301*c,(d<0?tau/2:0)-.278*c,0)
    }
    return {az:-22-13*a+24*portrait*b,el:22+26*a+14*portrait*b,bank:7-29*b+portrait*(65-54*b),
      fill:.84+.03*b,exposure:1.287-.09*a,tint:[.218,.092,.037]}
  }
  node.frame(0,0)
  return node
}
