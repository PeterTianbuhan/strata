import {batch,box,circle,disc,group,lathe,pipe,plate,rectangle,ring,smooth,tau,type Vec} from './parts'
import {finish,metal as M} from './surfaces'
import {study,envelope} from './model'
import {emblem} from './sfx-panel'

const enamel=finish(0xd06e39,.201,.852,.341)
const tint=finish(0xb4562f,.238,.878,.371)
const ferrite=finish(0x36343a,.314,.621,1.413)
const coating=finish(0x326457,.428,.27,.866)
const poly=finish(0xe3a425,.279,.397,.459)
const wrap=finish(0xf5c64d,.332,.286,.581)
const varnish=finish(0x654232,.277,.57,.899)

function wind(side:number){
  const g=group()
  const radius=9.383,thread=5.573,turns=9
  const paths:Vec[]=[]
  for(let i=0;i<=30*turns;i++){
    const u=i/(30*turns)
    const phi=-1.338+2.676*u
    const a=tau*(turns*u+.25)
    const r=radius+thread*Math.cos(a)
    paths.push([side*r*Math.cos(phi),thread*Math.sin(a),r*Math.sin(phi)])
  }
  const start=paths[0],end=paths.at(-1)!
  pipe(g,enamel,paths,.532,turns*42,12)
  pipe(g,tint,[[side*3.844,4.232,-17.663],[side*3.829,4.232,-14.751],
    [side*.995,5.419,-11.172],start,paths[1]],.532,28,12)
  pipe(g,tint,[paths.at(-2)!,end,[side*.688,5.742,8.543],[side*.376,4.49,5.777],
    [side*.591,3.973,-.891],[side*.705,.436,-4.689],[side*.958,-4.311,-7.453],
    [side*3.834,-5.684,-14.329],[side*3.834,-5.684,-17.683]],.532,62,12)
  for(const y of [-5.684,4.232])disc(g,M.solder,.496,1.973,side*3.838,y,-17.299,16)
  return batch(g)
}
function half(side:number){
  const g=group()
  lathe(g,coating,[[5.124,-1.916],[5.269,-2.303],[5.601,-2.63],[6.024,-2.731],[12.703,-2.731],[13.112,-2.622],
    [13.557,-2.219],[13.67,-1.881],[13.67,1.881],[13.557,2.219],[13.112,2.622],[12.703,2.731],
    [6.024,2.731],[5.601,2.63],[5.269,2.303],[5.124,1.916],[5.124,-1.916]],0,0,0,84,Math.PI).rotation.x=tau/4
  for(const d of [-1,1]){
    box(g,M.graphite,.016,4.892,7.945,.009,0,d*9.389,.007)
    box(g,ferrite,.071,4.117,7.409,.045,0,d*9.389,.024)
    for(let i=0;i<12;i++)box(g,M.smoke,.076,.053,7.247,.049,(i-5.5)*.307,d*9.389)
  }
  g.rotation.z=side<0?Math.PI:0
  return batch(g)
}
export function choke(){
  const node=study('inductor','共模电感')
  const cores=[half(-1),half(1)],coils=[wind(-1),wind(1)]
  const spacer=group(node.body)
  box(spacer,coating,1.121,7.651,30.351,0,0,0,.467,2)
  for(const d of [-1,1]){
    box(spacer,coating,2.426,9.742,1.173,0,0,14.914*d,.341)
    box(spacer,M.graphite,2.592,10.896,1.817,0,0,2.772*d,.813,2)
  }
  batch(spacer)
  node.body.add(...cores,...coils)
  node.bounds=[...coils.map((o,i)=>envelope(o,[15.786,13.07,33.858],[i?7.615:-7.615,0,-1.431])),
    ...cores.map(o=>envelope(o,[13.821,5.71,27.543],[6.827,0,0])),envelope(spacer,[2.73,11.11,31.2])]
  node.frame=(t,portrait)=>{
    const a=smooth(.002,.303,t),b=smooth(.065,.451,t),c=smooth(.704,1,t)
    const turn=smooth(.403,.839,t)
    spacer.position.set(0,-4.479*a,-19.812*b)
    spacer.rotation.x=.311*b
    for(const [i,coil] of coils.entries()){
      const d=i?1:-1
      // Rotate the two half cores along the bore of each winding.
      coil.position.set(d*(16.982*b+2.177*c),5.438*c,7.32*c)
      coil.rotation.set(-.237*c,-.142*d*c,.213*d*c)
      cores[i].position.set(d*16.982*b,-7.637*c,-5.481*c)
      cores[i].rotation.set(-.103*c,-d*Math.PI*turn,(1-i)*Math.PI-.281*d*c,'YXZ')
    }
    return {az:26-14*b,el:56-24*b,bank:-17+26*c+portrait*(26+45*b),fill:.846+.042*c,
      exposure:1.077,tint:[.252,.127,.061]}
  }
  node.frame(0,0)
  return node
}

function core(d:number){
  const g=group()
  box(g,ferrite,20.069,31.615,4.508,0,0,d*11.292,.782,2)
  disc(g,ferrite,5.448,9.381,0,0,4.749*d,72)
  disc(g,M.graphite,5.229,.143,0,0,.089*d,72)
  for(const f of [-1,1]){
    box(g,ferrite,20.068,3.679,10.736,0,f*14.109,d*5.469,.597,2)
    box(g,M.graphite,19.127,3.121,.127,0,f*14.109,d*.129,.058)
  }
  if(d===1){
    box(g,varnish,17.361,30.994,.164,0,0,13.576,.078)
    box(g,poly,15.994,30.129,.149,0,0,13.673,.072)
    box(g,ferrite,14.636,28.839,.152,0,0,13.766,.074)
    emblem(g,0,0,13.863,7.339)
  }
  return batch(g)
}

function bobbin(d:number){
  const g=group()
  if(d<0)lathe(g,poly,[[5.631,-8.794],[6.387,-8.794],[6.387,8.794],[5.631,8.794],[5.631,-8.794]],0,0,0,88)
  {
    const flange=rectangle(24.126,23.585,9.26)
    flange.holes.push(circle(5.641))
    plate(g,wrap,flange,.921,0,0,d*8.314,.213)
    if(d<0)for(const d of [-1,1]){
    box(g,poly,3.628,23.566,4.572,d*12.827,0,-10.326,.438)
    for(let j=0;j<6;j++){
      box(g,M.nickel,1.081,.847,6.214,d*12.841,(j-2.5)*3.892,-15.41,.198)
      box(g,M.solder,1.792,1.416,1.147,d*12.841,(j-2.5)*3.892,-12.691,.196)
    }
    }
  }
  return batch(g)
}
function winding(j:number){
  const g=group()
  const r=6.906+j*1.184
  if(j===1||j===3){
    lathe(g,j===1?poly:wrap,[[r-.618,-7.508],[r-.352,-7.813],[r+.121,-7.813],
      [r+.473,-7.523],[r+.462,7.343],[r+.288,7.652],[r-.271,7.735],[r-.618,7.452],[r-.618,-7.508]],0,0,0,96)
    for(let i=0;i<9;i++)ring(g,poly,r+.461,.054,0,0,(i-4.053)*1.692,96).rotation.y=.037
    box(g,poly,.989,1.836,14.741,r-.014,0,0,.354).rotation.x=.074
  }else{
    const turns=j?8:17
    const path:Vec[]=[]
    for(let i=0;i<=turns*28;i++){
      const a=i*tau/28
      path.push([Math.cos(a)*r,Math.sin(a)*r,14.011*(i/turns/28-.5)])
    }
    const coil=pipe(g,j?M.copper:enamel,path,j?.501:.398,turns*38,11)
    if(j===2){
      // Broad flat secondary conductors wound on edge.
      for(const f of [1,-1]){const copy=coil.clone();copy.position.z=f*.331;g.add(copy)}
    }
  }
  return batch(g)
}
export function isolation(){
  const node=study('isolation','主变压器')
  const upper=core(1),lower=core(-1),spool=bobbin(-1),lip=bobbin(1)
  const layers=Array.from({length:4},(_,i)=>winding(i))
  node.body.add(upper,lower,spool,lip,...layers)
  node.bounds=[envelope(upper,[20.324,32,14.133],[0,0,6.931]),envelope(lower,[20.324,32,14.133],[0,0,-6.971]),
    envelope(lip,[24.662,24.272,1.323],[0,0,8.314]),envelope(spool,[29.44,23.721,27.403],[0,0,-4.724]),...layers.map(o=>envelope(o,[21.782,21.782,16.63],[0,0,0],true))]
  node.frame=(t,portrait)=>{
    const a=smooth(.006,.288,t),b=smooth(.107,.329,t),c=smooth(.303,.49,t)
    const shift=-30.418*c,slip=smooth(.471,.705,t),draw=smooth(.659,.914,t),gather=smooth(.837,1,t)
    upper.position.set(shift-4.226*draw,7.267*draw,39.173*a+4.147*draw)
    lower.position.set(shift-4.779*draw,-1.142*draw,-43.627*a+9.842*gather)
    upper.rotation.y=-.267*draw
    lower.rotation.y=.347*draw
    spool.position.set(shift,.843*c,-20.447*b+13.884*gather)
    lip.position.set(shift,4.113*c,20.397*b-9.189*gather)
    layers.forEach((layer,i)=>{
      layer.position.set(4.398*draw+27.433*i*draw,3.91*draw,20.473*slip*i-16.814*i*gather)
      layer.rotation.y=-.414*gather
    })
    return {az:27+11*c,el:32-3*b,bank:12-18*c+portrait*(22+59*b),fill:.852+.056*c,
      exposure:.991,diffuse:.361,tint:[.279,.139,.049]}
  }
  node.frame(0,0)
  return node
}
