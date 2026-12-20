import * as T from 'three'
import {conductor,dataCable} from './conductor'
import {study,envelope,attach} from './model'
import {batch,box,disc,group,smooth,tau,type Vec} from './parts'
import {finish,metal as M} from './surfaces'
import {loom,dress} from './loom'
import {atx,eps,atxDepth,atxPitch,connector,header,usb3,usbC} from './connector'
import {ports,portPitch,portLevel} from './sfx-panel'
import {boardX,boardY,boardZ,cardOffset,supplyX,supplyY,supplyZ} from './rails'

const black=finish(0x1f2125,.543,.304,1.036)
const ridge=finish(0x343438,.461,.384,.817)
const downward=new T.Quaternion().setFromEuler(new T.Euler(tau/4,0,0))
const gpu=new T.Quaternion().setFromEuler(new T.Euler(-tau/4,0,0))
const vertical=(roll:number)=>new T.Quaternion().setFromEuler(new T.Euler(tau/2,0,roll))
const motherboard=(coords:readonly number[],depth:number):Vec=>[boardX+coords[0],boardY-coords[1],boardZ-coords[2]-depth]
function plug(n:number,pitch=atxPitch){
  const g=group()
  connector(g,n,pitch)
  return batch(g)
}
function smallPlug(kind:number){
  const g=group()
  const w=[21.9,14.47,13.263][kind],h=[8.139,6.571,5.371][kind]
  box(g,black,w,h,14.26,0,0,4.11,.971,2)
  for(let k=0;k<4;k++)box(g,ridge,w+.162,h+.133,.648,0,0,6.847+k*1.192,.289)
  disc(g,black,h*.426,5.432,0,0,12.493,28,h*.392)
  if(kind===1){
    box(g,M.solder,12.218,5.311,6.277,0,0,-5.49,.359)
    box(g,M.black,11.471,4.722,.392,0,0,-8.511,.142)
  }
  return batch(g)
}
type Rig=ReturnType<typeof loom>
function moduleEnd(rig:Rig,i:number,x:number,y:number){
  const [u,v,n]=ports[i]
  return rig.dock(plug(n,portPitch),[supplyX+u,supplyY-portLevel,supplyZ-v],downward,[x,y,0],true,5.617)
}

function mainPower(){
  const rig=loom()
  const a=moduleEnd(rig,1,-98.331,-16.214),b=moduleEnd(rig,0,-98.331,9.624)
  const dst=rig.dock(plug(12),motherboard(atx,atxDepth),vertical(-tau/4),[98.224,0,0],false,6.588)
  for(let j=0;j<2;j++)for(let i=0;i<14;i++){
    const small=i<5,source=small?a:b
    const h=(j-.5)*portPitch,k=i-6.5,m=(small?i-2:i-9)*portPitch
    const joint=Math.round(i*11/13)
    const sense=i===3||i===10
    const u=k*2.221,v=(j-.5)*2.64,r=sense?.739:1.109
    const path:Vec[]=[
      [(small?65.817:90.985)+m,-62.77-.193*k,-15.496+v],
      [63.546+.653*u,-70.127-.774*u,-21.736+v],
      [38.761+.239*u,-67.836-u,-29.664+v],
      [23.673+.224*u,-54.862-u,-32.727+v],
      [9.938+v,-40.243-1.317*u,-25.714+.209*u],
      [4.421+v,-38.207-1.575*u,-19.735]]
    rig.line(source,dst,[m,h,8.389],[(5.5-joint)*atxPitch,(j-.5)*atxPitch,11.793],r,path,
      dress(168.61,k*3.45,h,6,7.418,.267))
  }
  rig.finish()
  return rig
}
function auxiliary(){
  const rig=loom()
  const a=moduleEnd(rig,4,-94.487,0)
  const dst=rig.dock(plug(4),motherboard(eps,atxDepth),vertical(0),[93.513,0,0],false,5.313)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const u=(i-1.5)*2.657,v=(j-.5)*2.716
    const route:Vec[]=[
      [106.227+.899*u,-62.571,-31.584+v],[83.113+.311*u,-77.028-u,-42.693+v],
      [38.673,-77.761-u,-43.135+v],[5.721,-75.713-u,-33.678+v],[-20.183,-76.281-u,-29.692+v],
      [-71.457,-78.316-u,-25.394+v],[-93.214,-77.911-u,-21.623+v],[-107.439-u,-75.034-v,-18.933]]
    rig.line(a,dst,[(i-1.5)*3,(j-.5)*3,8.409],[(1.5-i)*4.2,(j-.5)*4.2,11.775],1.158,route,
      dress(155.883,u*1.34,v,8,-4.341,-.373))
  }
  rig.finish()
  return rig
}
function graphics(){
  const rig=loom()
  const src=moduleEnd(rig,2,-93.683,-9.973),aux=moduleEnd(rig,3,-93.683,9.973)
  // Mate the connector to the external 12+4 socket in the upper shroud.
  const p=group()
  connector(p,6,3.07)
  box(p,black,9.801,2.066,10.151,0,4.413,-.531,.383)
  for(let i=0;i<4;i++)box(p,ridge,1.371,1.593,7.241,(i-1.5)*1.876,4.394,-2.751,.129)
  const end=rig.dock(batch(p),[cardOffset[0]+33,cardOffset[1]+47.666,cardOffset[2]+12.68],gpu,[90.471,0,0],false,9.174)
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    const k=i-3.5,u=k*2.496,v=(j-.5)*2.621,side=i<4
    const sense=i===0||i===7
    const tail:Vec=sense?[(i===0?1:-1)*(.934+1.87*j),4.35,4.419]:[(3.5-i)*3.07,(j-.5)*3.07,8.594]
    const m=(i%4-1.5)*3
    const path:Vec[]=[
      [side?60.862+m:83.576+m,-67.362-.326*u,-25.318+v],
      [84.338+u,-74.273+v,-9.739-.391*u],
      [97.483+u,-72.271+v,21.514],
      [106.622+u,-52.218+v,40.188],
      [109.419+u,-10.488,41.924+v],
      [108.784+u,43.71,43.436+v],
      [96.375+.698*u,65.027+.987*u,45.034+v],
      [58.173,76.711+u,46.339+v],
      [22.587-.407*u,77.331+u,47.337+v],
      [3.47-u,72.264+.531*u,47.479+v]]
    rig.line(side?src:aux,end,[m,(j-.5)*3,8.424],tail,sense?.621:1.124,path,dress(150.42,k*3.632,v,10,3.893,.349))
  }
  rig.finish()
  return rig
}

function front(){
  const rig=loom(false)
  for(let i=0;i<3;i++){
    const r=[2.447,2.014,1.146][i]
    const a=group()
    box(a,black,6.647,9.876,7.28,0,0,-.129,.746)
    disc(a,M.soft,r*1.288,5.943,0,0,4.173,24,r*1.097)
    const tail=[10.831,-3.613,-14.731][i]
    const start=rig.dock(batch(a),[150.224,-78.379,[31.272,45.983,54.248][i]],[-1,0,0],[-98.373+4.517*i,tail,0],true,6.872)
    const target=[usb3,usbC,header][i]
    const dock=rig.dock(smallPlug(i),motherboard(target,[9.33,8.333,7.821][i]),vertical(i===2?0:tau/4),
      [96.132-i*3,[12.316,-8.394,-24.433][i],0],false,5.173)
    const y=boardY-target[1],u=[-4.781,.182,3.311][i]
    const guide:Vec[]=[
      [116.136,-74.443+u,45.663+u],[64.719,-71.727+u,34.173+u],[35.764,-65.682+u,19.276+u],
      [24.412,-52.331,1.189+u],[22.973+u,-21.637,-7.369+u],[20.362+u,y-8.311,-18.863-u],
      [11.427,y-1.023,-24.726-u]]
    const path=dress(153.18,tail,0,7,-6.221,.136)
    for(let k=0;k<path.length;k++){
      const f=smooth(.44,1,(k+1)/(path.length+1))
      path[k][1]+=f*([12.316,-8.394,-24.433][i]-tail)
      path[k][2]+=i*7*f
    }
    rig.line(start,dock,[0,0,6.644],[0,0,14.779],r,guide,path)
  }
  rig.finish()
  return rig
}
export function harness(){
  const node=study('harness','线束')
  const rigs=[mainPower(),graphics(),auxiliary(),front()]
  for(const [i,rig] of rigs.entries()){
    node.body.add(rig.body)
    node.bounds.push(envelope(rig.body,[221,[58,39,20,51][i],41],[0,i===3?-4:0,2]))
  }
  const braid=conductor(),shield=dataCable()
  const copper=attach(node,braid),data=attach(node,shield)
  copper.visible=data.visible=false
  copper.scale.setScalar(.744);data.scale.setScalar(.764)
  let selected=0
  braid.hitArea=rigs.slice(0,3).map(r=>r.body)
  braid.pick=o=>{selected=rigs.findIndex(r=>r.body===o)}
  shield.hitArea=[rigs[3].body]
  function arrange(unplug:number,travel:number,fold:number,spread=0,portrait=0){
    for(const [i,rig] of rigs.entries()){
      const back=i%2===0
      const advance=travel*(back?-1:1)*(i<2?186.83:217.72)
      rig.place(unplug,[0,0,advance],fold,spread*.471)
      const y0=[43.276,1.722,-23.169,-47.771][i]
      const y1=[104.63,20.76,-27.943,-89.368][i]
      rig.body.position.set(([4,-8,4,-4][i]*fold)+[27,-24,21,-13][i]*spread,
        y0*fold+(y1-y0)*spread,[2,-2,-3,-4][i]*fold+[11,-4,12,-11][i]*spread)
      rig.body.rotation.set((.116+portrait*.141)*spread,[.061,-.051,.049,-.061][i]*spread,
        [-.034,-.013,.027,-.015][i]*fold+[.052,.062,.026,.053][i]*spread)
    }
  }
  node.frame=(t,portrait)=>{
    const a=smooth(.023,.994,t)
    arrange(1,1,1,a,portrait)
    const pick=rigs[selected]??rigs[0]
    braid.surfaceSample=pick.body
    shield.surfaceSample=rigs[3].body
    pick.inspect(copper,[20,5,5][selected]??6)
    rigs[3].inspect(data,0)
    return {az:-19+11*a,el:23+8*a,bank:7-13*a+portrait*(61-51*a),fill:.876,exposure:1.557,diffuse:.53,tint:[.126,.213,.19]}
  }
  node.frame(0,0)
  return {node,arrange}
}
