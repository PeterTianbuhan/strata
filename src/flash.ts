import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,circle,disc,group,lathe,part,plate,rectangle,ring,smooth,tau} from './parts'
import {metal as M} from './surfaces'
import {deposited} from './crystal'

const nitride=deposited(0x6c487c,.244,.696,.875,.56,.88,.322)
const oxide=deposited(0x18434e,.279,.631,.636,.61,.762,.718)
const tunnel=deposited(0x86a5a6,.261,.767,1.271,.879,.51,.156)
const channel=deposited(0x37304d,.245,.816,.781,.632,.749,.164)
const metal=deposited(0xc8a884,.236,.917,.592,.744,.236,.93)
const bitLine=deposited(0xd57838,.284,.921,.86,.423,.229,.142)
const sub=deposited(0x151d2a,.237,.869,.727,.631,.862,.243)
const dielectricGlass=deposited(0x132438,.512,.746,.337,.873,.373,.286)
const tungsten=deposited(0x74554b,.466,.87,.687,.899,.633,.682)
const bore=deposited(0x667c83,.242,.931,1.121,.826,.821,.35)

function curvedWall(g:T.Group,m:T.Material,r:number,a:number,z:number,h:number,angle:number,n=72){
  // Start and end cuts are closed as actual radial faces, including the
  // concentric lips along the edge of the film.
  const b=Math.min(.014,(r-a)*.22,h*.085)
  lathe(g,m,[[r,z+b],[r,z+h-b],[r-b,z+h],[a+b,z+h],[a,z+h-b],[a,z+b],[a+b,z],[r-b,z],[r,z+b]],
    0,0,0,n,angle)
  for(const phi of [0,angle]){
    const face=group(g)
    face.rotation.z=phi
    box(face,m,b*1.082,r-a,h,0,-(r+a)*.5,z+h*.5,.33*b)
  }
}

function string(){
  const node=study('channel','电荷俘获层')
  node.lens=true
  node.body.scale.setScalar(.105)
  const core=group(node.body)
  disc(core,tunnel,.742,10.37,0,0,0,96)
  for(const d of [-1,1]){
    disc(core,M.nickel,.74,.068,0,0,d*5.194,96)
    ring(core,M.polish,.665,.024,0,0,d*5.231,96)
  }
  batch(core)
  node.bounds.push(envelope(core,[1.51,1.51,10.49],[0,0,0],true))
  const strata=[
    {m:channel,r:.919,a:.742},{m:tunnel,r:1.036,a:.919},
    {m:nitride,r:1.221,a:1.036},{m:oxide,r:1.424,a:1.221}
  ]
  const shells:T.Group[][]=[]
  for(let index=0;index<5;index++){
    const layer:T.Group[]=[]
    for(let sector=0;sector<3;sector++){
      const g=group(node.body)
      const angle=tau/3
      if(index<4){
        const {m,r,a}=strata[index]
        curvedWall(g,m,r,a,-4.971,9.942,angle)
        for(const d of [-1,1])curvedWall(g,index%2?metal:bore,r+.008,r-.026,d*4.762-.048,.096,angle)
      }else for(let i=-3;i<=3;i++){
        const z=i*1.369
        curvedWall(g,metal,2.092,1.425,z-.414,.828,angle)
        curvedWall(g,bitLine,2.106,2.083,z-.265,.046,angle)
        curvedWall(g,bore,1.71,1.425,z+.414,.541,angle)
      }
      layer.push(batch(g))
      node.bounds.push(envelope(g,[index===4?4.25:2.85,index===4?4.25:2.85,10.23],[0,0,0],true))
    }
    shells.push(layer)
  }
  node.frame=(t,portrait)=>{
    const a=smooth(.021,.832,t),b=smooth(.303,1,t)
    shells.forEach((layer,k)=>layer.forEach((o,j)=>{
      const p=smooth(.088*(4-k),.651+.087*(4-k),t)
      const theta=(j+.5)*tau/3-.446+.226*b
      const r=(.914+1.263*k)*p
      const q=(j===2?1:j===1?-1:0)*p
      o.position.set(r*Math.sin(theta),-r*Math.cos(theta),q*(1.231+.43*k+portrait*2.811))
      o.rotation.z=theta-tau/6+.107*b*q
    }))
    return {az:-38+18*a+25*b,el:58-21*a+3*b+portrait*24*a,bank:55-68*a-portrait*(65-34*b),
      fill:.868+.064*b,exposure:.842+.148*b,tint:[.043,.31,.427]}
  }
  node.frame(0,0)
  return node
}

const pitch=.151,levels=112,depth=levels*pitch
const positions:[number,number][]=[]
for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++)positions.push([1.172*i+Math.abs(j%2)*.586,1.138*j])
function plates(){
  const profile=rectangle(9.474,6.317,0)
  for(const [x,y] of positions)profile.holes.push(circle(.393,x,y))
  const template=group()
  const conductor=plate(template,metal,profile,.084,0,0,0,0,5).geometry
  const dielectric=plate(template,oxide,profile,.067,0,0,0,0,5).geometry
  const shelves:T.Group[]=[]
  for(let section=0;section<4;section++){
    const g=group()
    for(let k=0;k<28;k++){
      const z=pitch*k,idx=28*section+k
      part(g,conductor,idx%8===0?bitLine:tungsten,0,0,z+.042)
      part(g,dielectric,idx%7===0?nitride:dielectricGlass,0,0,z+.1175)
      const w=.122*(levels-idx)
      box(g,idx%8===0?bitLine:tungsten,w,6.317,.084,4.737+w*.5,0,z+.042)
      box(g,idx%7===0?nitride:dielectricGlass,w-.096,6.317,.067,4.689+w*.5,0,z+.1175)
      disc(g,M.gold,.048,.023,4.677+w,(idx%8-3.5)*.731,z+.087,12)
    }
    shelves.push(batch(g))
  }
  return shelves
}
function pillars(){
  const g=group()
  for(const [x,y] of positions){
    disc(g,bore,.351,depth+.559,x,y,depth*.5,22)
    disc(g,sub,.267,.083,x,y,depth+.274,20)
    disc(g,M.gold,.228,.201,x,y,depth+.366,24)
    disc(g,M.copper,.272,.071,x,y,-.317,20)
    for(let k=0;k<4;k++){
      const z=pitch*(28*k+13.5)
      lathe(g,channel,[[.339,z-1.851],[.373,z-1.851],[.373,z+1.846],[.339,z+1.846],[.339,z-1.851]],x,y,0,19)
      ring(g,metal,.351,.034,x,y,z+1.862,20)
      ring(g,bitLine,.351,.034,x,y,z-1.862,20)
    }
  }
  return batch(g)
}
function contacts(){
  const g=group()
  for(let j=0;j<levels;j++){
    const y=(j%8-3.5)*.731,x=4.677+.122*(levels-j)
    const h=depth-j*pitch+.571
    disc(g,metal,.035,h,x,y,j*pitch+.087+h*.5,9)
    disc(g,M.copper,.051,.16,x,y,depth+.614,12)
  }
  for(let i=0;i<8;i++){
    const y=(i-3.5)*.731
    box(g,bitLine,13.717,.231,.159,11.569,y,depth+.747,.031)
    for(const d of [-1,1])box(g,M.gold,13.417,.064,.047,11.569,y+.064*d,depth+.815)
    for(let j=0;j<12;j++){
      disc(g,metal,.081,.287,5.27+j*1.118,y,depth+.949,10)
    }
  }
  for(let j=0;j<12;j++)box(g,bore,.385,5.773,.197,5.27+j*1.118,0,depth+1.154,.043)
  for(let j=-2;j<=2;j++){
    box(g,bitLine,9.27,.341,.227,0,j*1.138,depth+.573,.039)
    box(g,M.copper,9.162,.083,.051,0,j*1.138+.073,depth+.689)
    for(let k=-3;k<=3;k++){
      const x=1.172*k+Math.abs(j%2)*.586,y=j*1.138
      disc(g,metal,.226,.214,x,y,depth+.798,20)
      box(g,metal,.456,.545,.078,x,y,depth+.928,.021)
    }
  }
  return batch(g)
}

export function flashStack(){
  const node=study('stack','BiCS FLASH')
  node.lens=true
  node.body.scale.setScalar(.0173)
  const shelves=plates(),rods=pillars(),loom=contacts()
  const bed=group(node.body)
  box(bed,sub,23.91,6.783,1.153,6.848,0,-1.088,.172,2)
  box(bed,oxide,23.64,6.582,.255,6.846,0,-.419,.076)
  box(bed,nitride,23.48,6.492,.291,6.846,0,-.148,.032)
  for(const [x,y] of positions)disc(bed,metal,.389,.063,x,y,.021,20)
  for(let i=0;i<112;i++)box(bed,i%8===0?metal:channel,.088,6.391,.034,4.677+.122*(levels-i),0,.012)
  batch(bed)
  node.body.add(...shelves,rods,loom)
  const sample=attach(node,string())
  node.bounds=[envelope(bed,[24.033,6.83,1.773],[6.826,0,-.821]),envelope(rods,[8.876,6.016,17.924],[0,0,8.531]),
    envelope(loom,[23.34,5.957,18.278],[6.85,0,9.134]),
    ...shelves.map((g,i)=>envelope(g,[9.474+.122*(112-28*i),6.326,4.239],[.061*(112-28*i),0,2.11]))]
  node.frame=(t,portrait)=>{
    const a=smooth(.006,.539,t),b=smooth(.177,.624,t),c=smooth(.62,.997,t)
    const fan=smooth(.685,1,t),drop=smooth(.836,.998,t)
    loom.position.set(7.428*smooth(.435,.944,t),-2.011*c,26.184*a+1.574*c)
    bed.position.set(-2.16*c,0,-3.692*a-2.391*c)
    rods.position.set(-10.447*smooth(.612,.851,t),2.95*c,20.816*b-10.08*drop)
    for(const [i,g] of shelves.entries())g.position.set(1.121*fan*i,0,28*pitch*i+(.092+.124*i)*a+3.961*i*fan)
    sample.position.copy(rods.position)
    sample.position.x+=.586;sample.position.y+=1.138;sample.position.z+=14.368
    return {az:-47+17*a+19*c,el:43-6*a+6*c+19*portrait*b,bank:-8+39*a+5*c-portrait*(14+46*c),
      fill:.91-.011*b,exposure:.781+.138*b,tint:[.038,.249,.347]}
  }
  node.frame(0,0)
  return node
}
