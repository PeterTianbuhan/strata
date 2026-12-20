import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,disc,group,part,plate,random,sheet,smooth,tau,type Parent} from './parts'
import {finish,mark,metal as M,etching} from './surfaces'
import {blank,flatPack,pinArray,smd} from './traces'
import {dram,dramCap,dramFeet} from './dram'

export const ramX=[52.168,61.663],ramY=4.41,ramZ=20.481
const casing=finish(0x46464b,.444,.726,.981)
const bezel=finish(0x343335,.352,.803,.733)
const profile=finish(0x59585a,.317,.862,1.487)
const gap=finish(0x141315,.541,.231,.566)
const thermal=finish(0x535057,.681,.116,.628)
const pins=finish(0xdeb260,.298,.922,.876)
const keyX=2.748
const bank=Array.from({length:8},(_,i)=>(i<4?-1:1)*(14.479+12.716*(i%4)))
function land(i:number){
  return i*.85-61.64+(i>=75?2.118:0)
}

function clip(p:Parent,d:number){
  const g=group(p,d*69.244,0,2.073)
  box(g,M.obsidian,3.244,6.884,11.612,0,0,5.421,.693)
  box(g,M.carbon,7.528,6.779,3.482,d*1.412,0,11.092,.471).rotation.y=-d*.294
  box(g,M.soft,3.492,3.784,2.14,-1.299*d,0,8.012,.189).rotation.y=d*.348
  disc(g,M.smoke,1.161,7.957,0,0,1.359,18).rotation.x=tau/4
  for(let i=0;i<4;i++)box(g,M.graphite,.634,5.951,.617,d*(i*1.226+.411),0,12.57+.421*i,.123)
  return g
}
export function ramSockets(){
  const g=group()
  const tabs:T.Group[]=[]
  const wall=group(g)
  for(const x of ramX){
    const s=group(wall,x,ramY,.811)
    s.rotation.z=tau/4
    box(s,M.black,139.481,6.729,1.738,0,0,.893,.163)
    for(const d of [-1,1]){
      box(s,M.carbon,133.642,2.732,5.463,0,d*2.192,3.188,.189)
      box(s,M.soft,131.922,.591,5.143,0,d*1.137,3.69,.142)
      box(s,M.graphite,132.974,.491,1.87,0,d*3.547,1.034,.119)
      box(s,gap,2.84,7.761,8.101,d*67.426,0,4.066,.377)
      for(let i=0;i<144;i++){
        const a=land(i)
        box(s,M.nickel,.39,2.163,.271,a,d*3.368,.26)
        box(s,pins,.363,.212,3.586,a,d*.812,3.738).rotation.x=d*.048
      }
      for(let i=0;i<11;i++)box(s,gap,.877,.674,5.18,(i-5)*12.181,d*3.649,2.971,.163)
      const frame=group(g,x,ramY,.811)
      frame.rotation.z=tau/4
      tabs.push(batch(clip(frame,d)))
    }
    box(s,gap,1.786,5.218,5.285,keyX,0,3.386,.23)
  }
  batch(wall)
  return {g,open:(t:number)=>tabs.forEach((o,i)=>o.rotation.y=(i%2?1:-1)*.688*t)}
}

function outline(){
  // Bottom edge rises towards the ends of the contact row. Both latch
  // recesses and the eccentric centre key are cut into the board outline.
  const s=new T.Shape()
  const p=[[-66.596,13.369],[-66.596,-4.494],[-64.542,-4.494],[-64.542,-7.636],
    [-66.596,-7.636],[-66.596,-10.506],[-64.543,-10.506],[-64.543,-13.548],[-66.596,-13.548],
    [-66.596,-15.64],[-65.324,-16.883],[-21.858,-17.367],[keyX-1.09,-17.367],[keyX-1.09,-13.476],
    [keyX+1.09,-13.476],[keyX+1.09,-17.367],[21.858,-17.367],[65.324,-16.883],[66.596,-15.64],
    [66.596,-13.548],[64.543,-13.548],[64.543,-10.506],[66.596,-10.506],[66.596,-7.636],
    [64.542,-7.636],[64.542,-4.494],[66.596,-4.494],[66.596,13.369],[66.094,13.786],[-66.094,13.786]]
  for(const [i,[x,y]] of p.entries())s[i?'lineTo':'moveTo'](x,y)
  s.closePath()
  return s
}
function card(){
  const g=group(),buried=group()
  const rng=random(5086)
  blank(g,outline(),133.35,35,1.272,152,(c,d)=>{
    c.fillStyle='#0d0e11';c.fillRect(-67,-18,134,4.1)
    for(let i=0;i<144;i++){
      const x=land(i)
      c.strokeStyle=(i%4===1?'#5a5041':'#384041');c.lineWidth=.104
      const h=-12.89+rng()*3
      c.beginPath();c.moveTo(x,-14);c.lineTo(x,h);c.lineTo(x*.87,h+Math.abs(x)*.13);c.stroke()
      c.fillStyle='#958263';c.beginPath();c.arc(x,h,.132,0,tau);c.fill()
    }
    for(const x of bank){
      for(const a of [-1,1])pinArray(c,x+2.366*a,1.135,3,13,.8,.8,.163)
    }
    c.save();c.scale(d,-1)
    c.font='bold 1.07px Menlo, monospace';c.fillStyle='#b5b4a3'
    c.fillText(d>0?'1':'145',-63.617,13.479);c.fillText(d>0?'144':'288',59.74,13.479)
    c.restore()
  })
  for(const d of [-1,1]){
    const contacts=group(g),underside=group(buried)
    contacts.rotation.y=underside.rotation.y=d===1?0:tau/2
    for(let i=0;i<144;i++){
      const x=land(i)
      const h=2.574-.461*Math.max(.0,(Math.abs(x)-22)/42)
      box(contacts,pins,.609,h,.069,d*x,-14.151-h/2,.669,.029)
      box(contacts,pins,.172,.402,.048,d*x,-14.091,.653)
    }
    for(const x of bank){
      for(let k=-3;k<=3;k++){
        for(const y of [-6.19,8.731])smd(underside,x+k*1.272,y,.648,.624,true,1)
        if(rng()>.257)smd(underside,x+k*1.272,10.217,.648,.456,true,0)
      }
      for(const v of [-1,1])for(let n=0;n<5;n++)smd(underside,x+v*4.508,-3.24+n*1.337,.648,.638,false,n%3)
    }
    if(d===1){
      flatPack(underside,0,2.075,.657,5.221,9)
      flatPack(underside,.213,-5.141,.657,3.522,7)
      for(const x of [-5.225,5.225])for(let i=0;i<3;i++){
        box(underside,M.solder,2.263,2.754,.286,x,i*3.183-1.267,.826,.122)
        box(underside,M.smoke,2.426,2.735,.882,x,i*3.183-1.267,1.358,.211)
      }
    }
    for(const u of [-1,1])for(let i=0;i<9;i++)for(let j=0;j<2;j++){
      smd(underside,u*(7.504+j*1.481),i*1.465-4.173,.658,.587,false,(i+j)%4)
      smd(underside,u*(58.583+j*1.481),i*1.465-4.173,.658,.586,false,(i+j)%4)
    }
    for(const u of [-1,1])disc(underside,M.gold,.531,.074,u*63.941,11.521,.667,22)
  }
  batch(g);batch(buried)
  g.add(buried)
  return {g,buried}
}

function panel(s:T.Shape,p:number[][]){
  p.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y))
  s.closePath()
  return s
}
function relief(p:Parent){
  const pts:number[]=[],uv:number[]=[]
  const put=(x:number,y:number,z:number)=>{pts.push(x,y,z);uv.push(x/135+.5,y/35+.5)}
  for(let j=0;j<7;j++)for(let i=-38;i<=38;i++){
    const x=i*1.548,y=j*2.513-10.68
    if(Math.abs(x)<6.421||Math.abs(x)<25.757+.357*y&&y> -5.82)continue
    const d=(i+j)%2?1:-1
    const f=.815-.406*Math.max(0,(Math.abs(x)-41)/19)
    const base=[[x-1.432*f,y-1.06*d*f],[x+1.432*f,y-1.06*d*f],[x,y+1.112*d*f]]
    for(let k=0;k<3;k++){
      const a=base[k],b=base[(k+(d>0?1:2))%3]
      put(a[0],a[1],3.336);put(b[0],b[1],3.336);put(x,y-.24*d*f,3.498)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  part(p,geo,profile)
}
function label(){
  const tex=etching(1536,416,c=>{
    c.fillStyle='#121316';c.fillRect(0,0,1536,416)
    c.fillStyle='#d8d7cd';c.font='bold 72px Helvetica Neue,Arial,sans-serif'
    c.fillText('CORSAIR',45,98)
    c.font='48px Menlo,monospace'
    c.fillText('CMK64GX5M2B6000Z30',762,98)
    c.fillText('64GB (2×32GB)    DDR5   6000MT/s   CL30',44,197)
    const rng=random(192)
    for(let i=44;i<1479;i+=5)c.fillRect(i,239,1+rng()*4.91,121)
  })
  const m=finish(0xffffff,.514,.317,.663)
  m.map=tex
  return m
}
function armour(front:boolean){
  const g=group()
  const shell=panel(new T.Shape(),[[-67.212,12.489],[-67.212,14.581],[-45.828,17.192],[45.828,17.192],
    [67.212,14.581],[67.212,12.489],[63.526,7.83],[63.526,-10.352],[62.41,-12.473],
    [-62.41,-12.473],[-63.526,-10.352],[-63.526,7.83]])
  plate(g,casing,shell,.867,0,0,2.904,.181,5)
  const top=group(g)
  top.rotation.x=-tau/4
  const rake=front?1:-1
  const edge=panel(new T.Shape(),[[-45.61,-3.166],[45.61,-3.166],[45.61,-.181],[14.392,-.181],
    [13.354,-.181+1.306*rake],[-13.354,-.181+1.306*rake],[-14.392,-.181],[-45.61,-.181]])
  plate(top,casing,edge,.712,0,0,16.953,.123)
  for(const d of [-1,1]){
    const wing=box(g,casing,21.553,.737,3.176,d*56.172,15.646,1.749,.167)
    wing.rotation.z=-d*.121
    box(g,bezel,1.418,3.128,2.877,d*66.552,13.249,1.799,.256)
    box(g,thermal,48.332,15.755,.711,d*33.554,1.263,2.112,.281)
  }
  if(front){
    const logo=group(g,0,17.354,.582)
    logo.rotation.x=-tau/4
    for(let i=0;i<4;i++)box(logo,M.pewter,.461,1.584+i*.354,.046,-1.184+i*.719,.13*i,.024,.022).rotation.z=.352
    relief(g)
    const badge=(k:number)=>panel(new T.Shape(),[[-29.522+k,14.581-k],[29.522-k,14.581-k],
      [23.355-k,-4.627+k],[-23.355+k,-4.627+k]])
    plate(g,bezel,badge(0),.243,0,0,3.384,.097)
    plate(g,M.graphite,badge(.811),.201,0,0,3.486,.091)
    const ink=etching(1536,225,c=>{
      c.strokeStyle='#c6c7c5';c.lineWidth=18;c.lineJoin='miter'
      for(const [i,ch] of [...'VENGEANCE'].entries()){
        c.save()
        c.translate(9+169*i,39)
        c.beginPath()
        if(ch==='E'){
          c.moveTo(3,10);c.lineTo(147,10)
          c.moveTo(3,137);c.lineTo(147,137)
          c.fillStyle='#dbd031';c.fillRect(3,64,117,16)
        }else if(ch==='V'||ch==='A'){
          const up=ch==='A'
          c.moveTo(4,up?144:3);c.lineTo(75,up?9:140);c.lineTo(146,up?144:3)
        }else if(ch==='N'){
          c.moveTo(10,144);c.lineTo(10,12);c.lineTo(140,136);c.lineTo(140,3)
        }else{
          c.moveTo(146,9);c.lineTo(49,9);c.quadraticCurveTo(11,9,11,46)
          c.lineTo(11,99);c.quadraticCurveTo(11,138,51,138);c.lineTo(141,138)
          if(ch==='G'){c.lineTo(141,72);c.lineTo(78,72)}
        }
        c.stroke()
        c.restore()
      }
    })
    const m=finish(0xffffff,.377,.412,.706)
    m.map=ink;m.alphaTest=.4
    sheet(g,m,39.119,5.796,0,5.327,3.602)
    mark(g,'DDR5',7.872,3.896,0,-9.042,3.361,'#99978d',760)
    mark(g,'CORSAIR',11.392,1.774,61.287,-.136,3.361,'#a2a097',540,true).rotation.z=tau/4
  }else{
    relief(g)
    box(g,M.soft,53.821,15.673,.217,0,5.117,3.393,.102)
    sheet(g,label(),52.32,14.171,0,5.117,3.511)
  }
  batch(g)
  if(!front)g.rotation.y=tau/2
  return g
}
const sites=bank.flatMap(x=>[1,-1].map(side=>({x,side})))
export function dimm(){
  const node=study('dimm','Vengeance DDR5')
  const {g:pcb,buried}=card(),shell=armour(true),rear=armour(false)
  node.body.add(pcb,shell,rear)
  const chip=dram(),master=attach(node,chip)
  const mould=group()
  mould.add(dramCap(),dramFeet(true))
  const parts=[master,...sites.slice(1).map(()=>mould.clone())]
  node.body.add(...parts.slice(1))
  chip.hitArea=parts.slice(1)
  chip.pick=o=>{
    const i=parts.indexOf(master),j=parts.indexOf(o as T.Group)
    if(j>=0)[parts[i],parts[j]]=[parts[j],parts[i]]
  }
  node.bounds=[envelope(pcb,[133.54,31.39,3.641],[0,-1.816,0]),
    envelope(rear,[135,30,3.67],[0,2.47,1.832]),envelope(shell,[135,30,3.67],[0,2.47,1.832]),
    ...parts.map(o=>envelope(o,[7.54,11.04,1.18],[0,0,.544]))]
  node.frame=(t,portrait)=>{
    const a=smooth(.013,.797,t),b=smooth(.207,1,t)
    buried.visible=t>.001
    const gap=56.52+portrait*37.121
    shell.position.set(13.618*a,0,gap*a)
    rear.position.set(-13.618*a,0,-gap*a)
    for(const [i,o] of parts.entries()){
      const {x,side}=sites[i]
      o.position.set(x+side*3.376*b,1.135+b*(i%4===0?2.881:-1.237),side*(.647+b*(24.441+portrait*15.121)))
      o.rotation.y=(side<0?tau/2:0)-.17*b
      o.rotation.x=-side*.36*b
      o.visible=t>.001
    }
    return {az:-26-4*b+portrait*(12+15*b),el:23+28*a+11*portrait*b,bank:10-25*a+portrait*(63-55*a),
      fill:.839+.034*a,exposure:1.35+.077*b,tint:[.231,.119,.037]}
  }
  node.frame(0,0)
  return node
}
