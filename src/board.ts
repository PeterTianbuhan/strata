import * as T from 'three'
import {batch,box,circle,disc,group,lathe,plate,random,smooth,tau, type Parent} from './parts'
import {metal as M,finish,mark} from './surfaces'
import {chipX,mounts,boardPath,laminateSurface,laminateUV,memorySites,reverseMask} from './boardPaint'
import {attach,study,envelope} from './model'
import {memory,replica} from './gddr'
import {via} from './via'
import {sockets} from './ports'
import {gpu} from './silicon'
import {screw} from './fasteners'

const ferrite=finish(0x44464b,.43,.58,.65)
const mlcc=finish(0x936640,.36,.41)
const terminal=finish(0xad9c85,.34,.84)
function inductor(p:Parent,x:number,y:number,side:number){
  box(p,M.solder,6.68,6.1,.68,x,y,1.15,.22)
  box(p,ferrite,6.71,6.53,4.79,x,y,3.78,.43,2)
  mark(p,'R15',4.12,1.85,x,y,6.2,'#a9a79f',500,true)
  const u=x+side*7.25
  box(p,M.carbon,5.53,4.83,1.18,u,y,1.63,.21)
  box(p,M.pewter,2.36,3.27,.18,u+.74*side,y,2.24,.09)
  for(let i=-3;i<=3;i++)box(p,M.solder,.76,.35,.64,u-2.8*side,y+i*.56,1.26,.057)
  for(let i=0;i<3;i++){
    const z=x+11.84*side
    box(p,terminal,1.32,1.43,1.23,z,y+(i-1)*1.91,1.44,.12)
    box(p,mlcc,1.27,.96,1.25,z,y+(i-1)*1.91,1.51,.07)
  }
  const v=x-6.18*side
  box(p,M.soft,4.52,6.31,2.38,v,y,2.09,.32)
  box(p,M.solder,4,1.08,1.74,v,y+2.77,1.92,.19)
  box(p,M.steel,4,1.05,1.67,v,y-2.77,1.92,.21)
  box(p,M.cream,3.7,.46,.09,v,y+1.95,3.31)
}
function smd(p:Parent,x:number,y:number,orient:boolean,type:number){
  const long=type===0?2.05:1.29,w=long*.54,h=w*.68
  box(p,type===0?M.solder:terminal,orient?w:long,orient?long:w,h,x,y,.87+h*.5,.063)
  box(p,type===0?mlcc:M.carbon,orient?w:long*.63,orient?long*.63:w,h+.06,x,y,.92+h*.5,.067)
}
function controller(p:Parent,x:number,y:number){
  box(p,M.soft,6.17,6.17,.91,x,y,1.49,.13)
  disc(p,M.steel,.26,.07,x-2.23,y+2.13,1.96,12)
  for(const d of [-1,1])for(let j=0;j<11;j++){
    box(p,M.solder,.64,.22,.35,x+d*3.04,y+(j-5)*.48,1.17,.034)
    box(p,M.solder,.22,.64,.35,x+(j-5)*.48,y+d*3.04,1.17,.034)
  }
}
function solderSide(g:Parent){
  const p=group(g)
  p.rotation.y=Math.PI
  // The decoupling array sits directly under the package. Leave an annulus
  // of vias free and populate larger passives near the VRM banks.
  const rnd=random(394)
  for(let j=0;j<8;j++)for(let i=0;i<13;i++){
    if((i===6&&j>1&&j<6)||rnd()<.063)continue
    smd(p,-chipX+(i-6)*1.654,(j-3.5)*2.64,true,0)
  }
  for(let i=0;i<9;i++){
    const y=(i-4)*7.92
    for(let j=0;j<8;j++)for(const v of [-1,1]){
      if(rnd()<.22)continue
      smd(p,80.96+j*2.23,y+v*1.13,false,j%2)
    }
    for(let j=0;j<5;j++)smd(p,73.29+(j%2)*1.34,y+(j-2)*1.295,true,1)
  }
  for(const [x,y] of memorySites){
    const top=y>20
    for(let j=0;j<8;j++)for(const v of [-1,1]){
      const a=(j-3.5)*1.63
      smd(p,-x+(top?a:v*3.72),y+(top?v*3.72:a),top,1)
      if(j%2===0)smd(p,-x+(top?a:v*1.9),y+(top?v*1.9:a),top,1)
    }
  }
  for(const [x,y] of [[82,38],[4,15],[39,-32],[22,33]])controller(p,x,y)
  for(const [x,y] of mounts){
    lathe(p,M.steel,[[1.54,.83],[2.68,.83],[2.68,1.154],[1.56,1.154],[1.54,.83]],-x,y,0,32)
  }
}
function population(){
  const g=group()
  solderSide(g)
  for(let i=0;i<9;i++)inductor(g,-87.4,(i-4)*7.92,-1)
  for(const y of [-30,-21.9,27])inductor(g,-3.16,y,1)
  const rnd=random(83)
  for(const [x,y] of [[-35,-28],[-78,38],[2,38],[-54,-29]])controller(g,x,y)
  // Reserve the actual land patterns, thermal contacts and mounting keepouts.
  function free(x:number,y:number){
    if(x>1+Math.max(0,Math.abs(y)-4)||Math.abs(y)>42)return false
    if(x<-74.5&&x>-102&&Math.abs(y)<36.8)return false
    if(x>-11&&x<11&&((y<-16.5&&y>-35)||(y>21&&y<32)))return false
    if(Math.abs(x-chipX)<20&&Math.abs(y)<20)return false
    if(y<-35.5&&x>-69&&x<-15)return false
    if(memorySites.some(([a,b])=>Math.abs(x-a)<8.65&&Math.abs(y-b)<8.65))return false
    if(mounts.some(([a,b])=>Math.hypot(x-a,y-b)<4.94))return false
    if([[-35,-28],[-78,38],[2,38],[-54,-29]].some(([a,b])=>Math.abs(x-a)<5&&Math.abs(y-b)<5))return false
    return true
  }
  for(let j=0;j<34;j++)for(let i=0;i<51;i++){
    const x=-105+i*2.38,y=-40+j*2.42
    if(!free(x,y)||rnd()<.23)continue
    smd(g,x,y,(Math.floor(i/4)+Math.floor(j/5))%2===0,rnd()<.42?0:1)
  }
  for(const [x,y] of mounts){
    lathe(g,M.gold,[[2.38,0],[2.38,.93],[1.65,.93],[1.65,-.82],[2.38,-.82],[2.38,0]],x,y,0,28)
    for(let k=0;k<8;k++){
      const a=tau*k/8
      disc(g,M.solder,.16,.055,x+2.64*Math.cos(a),y+2.64*Math.sin(a),.88,8)
    }
  }
  for(let i=0;i<4;i++){
    const y=[-34.34,-12.97,8.11,29.37][i]
    box(g,M.pewter,6.71,i?17.34:15.16,9.37,-106.83,y,5.64,.32)
    for(const d of [-1,1]){
      box(g,M.graphite,.98,3.45,.11,-107.37,y+d*3.67,10.33,.034)
      box(g,M.nickel,.56,2.39,.11,-107.37,y+d*3.67,10.38,.035)
    }
    for(let j=0;j<10;j++)box(g,M.solder,1.8,.31,.47,-103.48,y+(j-4.5)*.83,1.21,.08)
  }
  // Short board-to-board header and the two FPC sockets.
  box(g,M.carbon,50.74,4.21,2.16,chipX,-40.45,1.9,.43)
  box(g,M.pewter,48.3,2.69,1.8,chipX,-40.45,2.26,.19)
  for(let i=0;i<89;i++) box(g,M.gold,.235,2.18,.36,chipX+(i-44)*.52,-40.45,3.11,.051)
  for(const x of [-91,-21]){
    box(g,M.soft,9.6,3.6,1.91,x,40,1.86,.27)
    box(g,M.cream,8.6,1.77,1.3,x,40.93,2.29,.21)
    for(let i=0;i<9;i++)box(g,M.gold,.29,2.47,.31,x+(.86*i-3.44),39.74,2.42)
  }
  const port=group(g,26,35.7,5.42)
  port.rotation.z=-.33
  box(port,M.soft,18.86,10.34,8.4,0,0,0,.7)
  for(let i=0;i<6;i++){
    box(port,M.solder,1.19,5.66,1.32,(i-2.5)*2.97,-5.57,-3.51,.17)
    box(port,M.graphite,1.25,9.5,.76,(i-2.5)*2.97,.02,4.26,.22)
  }
  return batch(g)
}

function daughter(){
  const g=group()
  const shape=new T.Shape()
  shape.moveTo(-45.86,-6.89)
  shape.quadraticCurveTo(-45.86,-8.32,-44.53,-8.32)
  shape.lineTo(-32.24,-8.32);shape.lineTo(-32.24,1.13)
  shape.quadraticCurveTo(-31.48,2.56,-30.71,1.13)
  shape.lineTo(-30.71,-8.32);shape.lineTo(44.54,-8.32)
  shape.quadraticCurveTo(45.85,-8.32,45.85,-6.89)
  shape.lineTo(45.85,7.14);shape.quadraticCurveTo(45.85,8.32,44.52,8.32)
  shape.lineTo(28.44,8.32);shape.lineTo(27.24,13.83)
  shape.lineTo(-27.24,13.83);shape.lineTo(-28.44,8.32)
  shape.lineTo(-44.59,8.32);shape.quadraticCurveTo(-45.86,8.32,-45.86,7.16)
  shape.closePath()
  shape.holes.push(circle(1.04,42.4,4))
  plate(g,M.resin,shape,1.43,0,0,0,.115)
  box(g,M.gold,7.25,.61,.19,42.3,2.28,.73)
  for(let i=0;i<82;i++){
    const x=i+(i>=11?1.53:0)-42.45,h=i===12||i===80?6.9:8.14
    for(const d of [-1,1]) {
      box(g,M.gold,.689,h,.084,x,-3.12,d*.748,.036)
      box(g,M.bronze,.23,4.15,.082,x,2.91,d*.738,.026)
    }
  }
  box(g,M.graphite,52.15,4.15,1.81,0,11.61,.97,.18)
  for(let i=0;i<85;i++)box(g,M.nickel,.22,3.21,.23,(i-42)*.583,11.63,1.93,.052)
  return batch(g)
}
export function bareBoard(){
  const node=study('laminate','印刷电路板')
  const layers:T.Group[]=[]
  for(let i=0;i<5;i++){
    const layer=group(node.body)
    const s=boardPath()
    s.holes=mounts.map(([x,y])=>circle(1.85,x,y))
    const m=i===0?laminateSurface(0):i===2||i===4?laminateSurface(i,true):finish(0x302827,.53,.18)
    const piece=plate(layer,m,s,i%2?.47:.237,0,0,0,.05,10,1)
    laminateUV(piece.geometry)
    if(i===4){
      const rear=plate(layer,reverseMask(),s,.065,0,0,-.147,.012,10,1)
      laminateUV(rear.geometry)
    }
    if(i===1||i===3){
      for(const [x,y] of mounts)lathe(layer,M.copper,[[2.27,-.27],[2.27,.27],[1.84,.27],[1.84,-.27],[2.27,-.27]],x,y,0,22)
      for(let j=0;j<127;j++){
        const x=-104+(j%24)*4.59,y=-34+Math.floor(j/24)*12.54
        if(x<4)disc(layer,M.copper,.31,.625,x,y,0,8)
      }
    }
    if(i===0){
      lathe(layer,M.gold,[[.17,-.075],[.327,-.075],[.327,.159],[.178,.159],[.17,-.075]],-79.4,10.75,0,32)
      disc(layer,M.black,.167,.076,-79.4,10.75,.105,32)
    }
    layers.push(batch(layer))
    node.bounds.push(envelope(layer,[154,89,.52],[-40,0,0]))
  }
  const detail=attach(node,via(),-79.4,10.75)
  node.frame=(t,portrait)=>{
    const a=smooth(0,.9,t)
    for(let i=0;i<5;i++){
      layers[i].position.z=.707-i*.355+(2-i)*(34+18*portrait)*smooth(.037*i,.8+.05*i,t)
    }
    detail.position.z=layers[0].position.z-.724
    return {az:-29-14*a+34*a*portrait,el:17+45*a,bank:-2-19*a+portrait*(43-29*a),fill:.804+.06*portrait,exposure:1.02,tint:[.31,.05,0]}
  }
  return node
}
export function board(){
  const node=study('board','图形电路板')
  const laminate=attach(node,bareBoard()),pack=attach(node,gpu(),chipX)
  const outputs=attach(node,sockets(),-122.46)
  const pop=population(),link=daughter(),bolts=group()
  const dram=memory()
  const vram=[attach(node,dram),...memorySites.slice(1).map(()=>replica())]
  node.body.add(pop,...vram.slice(1),link,bolts)
  // Swap the detailed package into the selected physical socket. The other
  // five use the identical exterior, without five copies of the micro-world.
  const detailed=vram[0]
  dram.hitArea=vram.slice(1)
  dram.pick=o=>{
    const slot=vram.findIndex(g=>g===o),prior=vram.indexOf(detailed)
    if(slot>=0&&slot!==prior)[vram[prior],vram[slot]]=[vram[slot],detailed]
  }
  node.branches[0].hitArea=[pop,link,bolts]
  for(const [x,y] of mounts)screw(bolts,x,y,1.68,.88,3.7)
  batch(bolts)
  node.bounds=[envelope(outputs,[9,84,14],[8.14,0,-5.6]),envelope(laminate,[154,89,1.7],[-40,0,0]),envelope(pop,[154,89,11],[-40,.5,5]),
    envelope(pack,[39,39,4],[0,0,2]),...vram.map(g=>envelope(g,[14,12.1,1.89],[0,0,1.64])),
    envelope(link,[93,17,3]),envelope(bolts,[133,82,4],[-45,0,0])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.95,t),b=smooth(.15,1,t)
    seal(false)
    pack.position.z=b*(72+62*portrait)+10*a
    pack.position.x=chipX-17.34*b*(1-portrait)
    pack.rotation.x=-.41*b
    const bank=smooth(.3,.969,t)
    vram.forEach((g,i)=>{
      const [x,y]=memorySites[i]
      const col=i%2,row=Math.floor(i/2)
      const targetX=8.56+col*22.26-40*portrait
      const targetY=16.32-row*19.72+portrait*(12-11*col)
      g.position.set(x*(1-bank)+targetX*bank,y*(1-bank)+targetY*bank,a*25.8+(10.43+15*portrait)*b)
      g.rotation.z=(1-bank)*(x<chipX-17?tau/4:x>chipX+17?-tau/4:0)
      g.rotation.x=-.346*bank
    })
    link.position.set(-42-8*b,-53.53-29*a,-.59-15*b)
    bolts.position.z=19*smooth(0,.63,t)
    laminate.position.z=-18*b
    pop.position.z=laminate.position.z
    outputs.position.set(-122.46-21*a,8*b,10*a)
    outputs.rotation.y=-tau/4+.418*b
    return {az:-14-24*a+30*portrait*a,el:17+27*b+9*portrait*a,bank:9-16*b+portrait*(32-33*a),fill:.857+.036*portrait,tint:[.1,.085,.012],exposure:1.09}
  }
  function seal(shut:boolean){
    pack.visible=!shut
    for(const chip of vram)chip.visible=!shut
  }
  node.frame(0,0)
  return Object.assign(node,{seal})
}
