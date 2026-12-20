import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,circle,disc,group,lathe,part,pipe,plate,rectangle,ring,smooth,tau,type Parent,type Vec} from './parts'
import {finish,metal as M,mark} from './surfaces'
import {motor} from './motor'
import {journal} from './journal'

const beige=finish(0xd6bb99,.467,.151,.694)
const auburn=finish(0x69392b,.471,.209,1.139)
const red=finish(0x583024,.579,.094,1.079)
const amber=finish(0xb97e44,.387,.671,.796)
const warmGrey=finish(0x454446,.489,.323,.861)

function vane(noctua:boolean){
  const g=group()
  const slices=42,sections=38,count=(slices+1)*(sections+1)
  const points:number[]=[],uv:number[]=[],idx:number[]=[]
  function skin(t:number,u:number,face:number){
    const taper=1-.041*Math.pow(u,16)-.028*(1-u)**15
    const r=(noctua?22.09:19.64)+t*taper*(noctua?33.814:36.27)
    const sweep=(noctua?.63:.574)*t*t-.143*t
    const chord=(noctua?.83:.705)+(noctua?-.219:-.143)*t+.075*Math.sin(t*Math.PI)
    const a=sweep+(u-.5)*chord
    const rise=(u-.5)*(noctua?9.39-1.881*t:10.896-1.782*t)
    const camber=Math.sin(u*Math.PI)*(.97+1.318*t)
    const thickness=.291+.473*Math.sin(Math.PI*u)**.493
    return [r*Math.cos(a),r*Math.sin(a),rise+camber+(.5-face)*thickness] as Vec
  }
  for(let face=0;face<2;face++)for(let i=0;i<=slices;i++)for(let j=0;j<=sections;j++){
    const t=i/slices,u=j/sections
    points.push(...skin(t,u,face))
    uv.push(t,u)
    const a=face*count+i*(sections+1)+j,b=a+sections+1
    if(i<slices&&j<sections){
      if(face)idx.push(a,a+1,b,b,a+1,b+1)
      else idx.push(a,b,a+1,a+1,b,b+1)
    }
    if(!face){
      if(i<slices&&j===0)idx.push(a,a+count,b,b,a+count,b+count)
      if(i<slices&&j===sections)idx.push(a,b,a+count,b,b+count,a+count)
      if(i===slices&&j<sections)idx.push(a,a+count,a+1,a+1,a+count,a+1+count)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals()
  part(g,geo,noctua?auburn:warmGrey)
  if(noctua)for(let k=0;k<3;k++){
    const points=Array.from({length:16},(_,i)=>{
      const t=.63+i*.022-.046*k,u=.821-.169*k+.099*i/15
      return skin(t,u,-.265)
    })
    pipe(g,auburn,points,.261,23,8)
  }
  return g
}

function wheel(noctua:boolean){
  const g=group()
  const n=noctua?7:9
  const blade=vane(noctua),mat=noctua?auburn:M.carbon
  for(let i=0;i<n;i++){
    const copy=blade.clone()
    copy.rotation.z=tau*i/n
    g.add(copy)
  }
  const r=noctua?22.684:20.453
  lathe(g,mat,[[r,-4.19],[r,4.12],[r-.084,4.744],[r-.437,5.182],[r-.824,5.433],[r-1.407,5.536],
    [r-2.91,5.536],[r-3.67,4.783],[r-3.67,3.813],[r-1.451,3.551],[r-1.451,-4.19],[r,-4.19]],0,0,0,156)
  ring(g,mat,r-.119,.104,0,0,4.687,128)
  for(let i=0;i<12;i++){
    lathe(g,i%2?M.steel:M.graphite,[[r-2.173,-3.978],[r-1.369,-3.978],[r-1.369,3.132],
      [r-2.173,3.132],[r-2.173,-3.978]],0,0,0,14,tau/12-.014).rotation.z=i*tau/12
  }
  return batch(g)
}

function top(noctua:boolean){
  const g=group()
  const r=noctua?19.264:17.093
  disc(g,noctua?M.steel:M.graphite,r,1.13,0,0,-.562,124,r-.397)
  if(noctua){
    disc(g,M.ice,r-.694,.078,0,0,.027,128)
    const brush=finish(0xa8aaa8,.263,.844,.973)
    for(let i=0;i<34;i++){
      ring(g,i%3===0?brush:M.nickel,7.486+.318*i,.039,0,0,.058,96)
    }
    ring(g,M.pewter,18.291,.177,0,0,.083,108)
    disc(g,M.nickel,6.933,.278,0,0,.166,92)
    disc(g,amber,6.04,.307,0,0,.342,92)
    disc(g,M.steel,3.05,.125,0,0,.516,72)
    disc(g,M.ice,2.579,.147,0,0,.578,72)
    ring(g,M.gold,5.324,.108,0,0,.499,84)
    for(let j=0;j<6;j++){
      const a=tau*j/6
      disc(g,M.smoke,.822,.064,4.128*Math.cos(a),4.128*Math.sin(a),.507,24)
    }
  }else{
    disc(g,M.soft,r-.836,.281,0,0,.107,92)
    ring(g,M.smoke,r-.179,.124,0,0,.053)
    mark(g,'CORSAIR',22.826,3.726,0,0,.289,'#aeafaa',620)
  }
  return batch(g)
}
function pads(d:number){
  const g=group()
  const plateShape=new T.Shape()
  plateShape.moveTo(37.017,59.027);plateShape.lineTo(53.541,59.027)
  plateShape.quadraticCurveTo(59.027,59.027,59.027,53.541)
  plateShape.lineTo(59.027,38.069);plateShape.quadraticCurveTo(59.027,36.037,56.886,35.902)
  plateShape.lineTo(52.861,35.902);plateShape.lineTo(35.902,52.861);plateShape.lineTo(35.902,57.431)
  plateShape.closePath()
  plateShape.holes.push(circle(2.62,52.5,52.5))
  plate(g,red,plateShape,1.239,0,0,0,.249,9)
  for(const [x,y] of [[56.438,41.899],[41.899,56.438]])disc(g,red,1.186,2.13,x,y,-1.221*d,24)
  ring(g,auburn,3.113,.167,52.5,52.5,.632*d,44)
  return batch(g)
}
function braces(p:Parent,noctua:boolean){
  const m=noctua?beige:M.carbon
  const r=noctua?22.58:20.853
  for(let i=0;i<4;i++){
    const o=group(p)
    o.rotation.z=tau*(.125+.25*i)
    const s=new T.Shape()
    s.moveTo(r-4.381,6.574);s.quadraticCurveTo(34.262,-.813,59.073,-4.621)
    s.lineTo(59.395,1.41);s.quadraticCurveTo(32.612,3.556,r-2.686,14.546);s.closePath()
    plate(o,m,s,1.737,0,0,-5.646,.251,10)
    if(i===1){
      for(let k=0;k<4;k++){
        pipe(o,noctua?auburn:M.soft,[[15.37,7.649+k*.872,-6.083],[27.82,3.821+k*.847,-6.33],
          [45.45,-1.281+k*.813,-6.316],[58.941,-3.49+k*.845,-6.298],[72.62,-3.798+k*.844,-6.376]],.441,23,8)
      }
    }
  }
  disc(p,m,r,1.772,0,0,-5.738,96)
  const lip=(noctua?22.684:20.453)-2.347
  lathe(p,m,[[lip-.247,-4.863],[lip,-4.863],[lip,-3.653],
    [lip-.042,-3.611],[lip-.247,-3.611],[lip-.247,-4.863]],0,0,0,122)
  const label=group(p)
  label.rotation.x=tau/2
  disc(label,noctua?auburn:M.black,r-2.018,.314,0,0,6.661,112)
  ring(label,noctua?red:M.carbon,r-1.791,.216,0,0,6.756,96)
  mark(label,noctua?'noctua':'CORSAIR',21.632,5.11,0,4.375,6.841,'#e4daca',760)
  mark(label,noctua?'NF-A12x15 PWM':'NR092P',24.713,2.797,0,-1.589,6.841,'#c4b4a8',510,true)
  mark(label,'12V DC',11.712,2.461,0,-6.316,6.841,'#c4b4a8',500,true)
}
function frame(noctua:boolean){
  const g=group()
  const m=noctua?beige:M.carbon
  for(const d of [-1,1]){
    const panel=rectangle(119.486,119.486,6.287)
    panel.holes.push(circle(57.829))
    for(const x of [-52.5,52.5])for(const y of [-52.5,52.5])panel.holes.push(circle(2.369,x,y))
    plate(g,m,panel,2.209,0,0,d*5.327,.242,31)
    if(d>0)for(let j=0;j<4;j++){
      const b=group(g);b.rotation.z=tau*j/4
      box(b,m,24.418,1.981,7.718,0,58.74,0,.329)
      box(b,m,36.344,1.626,2.353,0,58.914,0,.317)
      box(b,m,36.344,1.626,2.353,-34.566,58.914,0,.317)
      box(b,m,36.344,1.626,2.353,34.566,58.914,0,.317)
      lathe(b,m,[[2.158,-4.894],[4.244,-4.894],[4.244,4.901],[2.158,4.901],[2.158,-4.894]],52.5,52.5,0,48)
    }
  }
  lathe(g,m,[[58.224,-5.914],[58.673,-4.621],[58.842,4.819],[57.671,6.221],[56.943,5.977],
    [56.943,5.168],[56.751,5.083],[56.751,4.521],[56.553,4.488],[56.553,3.72],[56.362,3.647],
    [56.362,-4.485],[56.971,-5.677],[57.702,-6.116],[58.224,-5.914]],0,0,0,192)
  braces(g,noctua)
  return batch(g)
}

export function circulator(noctua=true){
  const id=noctua?'airfan':'psufan'
  const node=study(id,noctua?'NF-A12x15 PWM':'NR092P')
  const cage=frame(noctua),blade=wheel(noctua),cap=top(noctua)
  node.body.add(cage,blade,cap)
  const axle=attach(node,journal(id+'-journal',noctua)),stator=attach(node,motor(id+'-motor'))
  const ratio=noctua?1.451:1.328
  axle.scale.set(ratio,ratio,.856)
  stator.scale.set(ratio,ratio,.862)
  node.bounds=[envelope(cage,[120,120,13.891]),envelope(blade,[112,112,11],[0,0,0],true),
    envelope(cap,[39,39,1.97],[0,0,0],true),envelope(axle,[7.1,7.1,10],[0,0,0],true),
    envelope(stator,[27.3,27.3,9.44],[0,0,0],true)]
  const dampers:T.Group[]=[]
  if(noctua){
    for(const d of [-1,1]){
      const item=pads(d)
      for(let i=0;i<4;i++){
        const pad=item.clone()
        pad.rotation.z=i*tau/4
        dampers.push(pad)
        node.body.add(pad)
        node.bounds.push(envelope(pad,[23.81,23.81,2.77],[47.584,47.584,0]))
      }
    }
  }else node.body.scale.set(92/120,92/120,1.193)
  node.frame=(t,portrait)=>{
    const a=smooth(.015,.813,t),b=smooth(.166,1,t),c=smooth(.202,.909,t)
    const length=1+portrait*.274
    for(let j=0;j<dampers.length;j++){
      const d=j<4?-1:1
      dampers[j].position.z=d*(7.008+a*22.671)-58.716*c*length
    }
    cage.position.z=-58.716*c*length
    blade.position.z=94.187*a*length
    blade.rotation.set(-.267*b,-.481*b,.271+.735*tau*a)
    cap.rotation.set(-.118*b,-.316*b,.735*tau*a)
    cap.position.z=5.231+151.233*a*length
    stator.position.z=-.592-7.112*b
    axle.position.z=23.831*c*length
    stator.visible=axle.visible=t>.008
    return {az:-28-31*a+47*portrait*b,el:17+18*c+31*portrait*b,bank:12-33*a+17*portrait*b,
      fill:.837+.053*c-.056*portrait*b,exposure:noctua?1.04:1.412,diffuse:noctua?.514:.624,tint:[.28,.113,.05]}
  }
  node.frame(0,0)
  return node
}
