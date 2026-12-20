import * as T from 'three'
import {group, batch, box, disc, lathe, orb, part, ring, tau, smooth} from './parts'
import {metal as M, finish} from './surfaces'
import {study,envelope} from './model'
import {screw} from './fasteners'

// Sweep a thin airfoil around the axis. The attack angle decreases at the tip.
// Two sides plus the leading and trailing lips remain visible from the back.
function impellerBlade() {
  const points:number[]=[], uv:number[]=[], idx:number[]=[]
  const slices=44, sections=54, count=(slices+1)*(sections+1)
  for(let face=0;face<2;face++) for(let i=0;i<=slices;i++)for(let j=0;j<=sections;j++){
    const t=i/slices,u=j/sections
    const r=16.3+t*28.42
    const sweep=.05+.83*t-.237*t*t
    const chord=.56+.14*t+.068*Math.sin(Math.PI*t)
    const a=sweep+(u-.5)*chord
    const camber=(1.35+1.64*t)*Math.sin(u*Math.PI)
    const height=1.23*(1-t)+camber+(u-.51)*(10.6-2.8*t)
    const skin=.19+.41*Math.pow(Math.sin(u*Math.PI),.62)
    points.push(r*Math.cos(a),r*Math.sin(a),height+skin*(.5-face))
    uv.push(t,u)
    const k=face*count+i*(sections+1)+j, l=k+sections+1
    if(i<slices&&j<sections) {
      if(face) idx.push(k,k+1,l,k+1,l+1,l)
      else idx.push(k,l,k+1,k+1,l,l+1)
    }
    if(!face&&i<slices){
      if(j===0)idx.push(k,k+count,l,l,k+count,l+count)
      if(j===sections)idx.push(k,l,k+count,l,l+count,k+count)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
const airfoil=impellerBlade()
const bladeSurface=finish(0x1a1c20,.46,.31,.82)
const anodized=finish(0x48494a,.34,.84,.35)
const radial=new T.MeshPhysicalMaterial({color:0x585a5b,metalness:.87,roughness:.455,anisotropy:.82})
const radialDisc=new T.CircleGeometry(14.4,128)
const normalMap:number[]=[]
for(let i=0;i<160;i++)for(let j=0;j<160;j++){
  const a=Math.atan2(i-79.5,j-79.5)
  normalMap.push(128+126*Math.cos(a),128+126*Math.sin(a),255,255)
}
radial.anisotropyMap=new T.DataTexture(new Uint8Array(normalMap),160,160)
radial.anisotropyMap.magFilter=T.LinearFilter
radial.anisotropyMap.needsUpdate=true

function impeller(){
  const r=group()
  for(let i=0;i<7;i++)part(r,airfoil,bladeSurface).rotation.z=i*tau/7
  lathe(r,M.carbon,[[44.9,-4.7],[45.29,-4.53],[45.39,-4.28],[45.39,4.32],
    [45.18,4.6],[44.42,4.6],[44.21,4.36],[44.21,-4.54],[44.9,-4.7]],0,0,0,192)
  ring(r,M.graphite,44.9,.17,0,0,4.6,192)
  lathe(r,M.carbon,[[16.2,-4.5],[16.8,-4.3],[16.95,-3.8],[16.95,5.4],[16.93,5.48],
    [16.35,6.03],[16.24,6.07],[15.62,6.07],[15.37,5.83],[15.37,4.89],
    [14.4,4.89],[14.4,-4.34],[16.2,-4.5]])
  ring(r,M.smoke,16.27,.075,0,0,6.06)
  disc(r,M.graphite,15.5,1.05,0,0,4.52,96)
  disc(r,M.obsidian,15.45,1.1,0,0,5.1,96)
  for(let i=0;i<12;i++){
    const pole=group(r)
    pole.rotation.z=tau*i/12
    lathe(pole,i%2?M.steel:M.graphite,[[13.64,-3.57],[14.49,-3.57],[14.49,3.6],[13.64,3.6],[13.64,-3.57]],0,0,0,10,tau/12-.018)
  }
  return batch(r)
}
function hubCap(){
  const c=group()
  disc(c,anodized,14.43,.69,0,0,-.27,96,14.63)
  ring(c,M.pewter,14.35,.082,0,0,.04)
  part(c,radialDisc,radial,0,0,.08)
  return batch(c)
}
const winding=finish(0xc9632b,.231,.82,.32)
function stator() {
  const g=group()
  disc(g,M.resin,13.3,.65,0,0,-4.43,80)
  ring(g,M.gold,12.83,.086,0,0,-4.08)
  for (let i=0;i<9;i++){
    const tooth=group(g)
    tooth.rotation.z=i*tau/9
    box(tooth,M.steel,6.4,2.43,4.86,8.97,0,0,.21)
    const shoe=group(tooth)
    shoe.rotation.z=tau/4-.26
    lathe(shoe,M.smoke,[[11.51,-2.65],[12.86,-2.65],[13.08,-2.42],[13.08,2.42],
      [12.86,2.65],[11.51,2.65],[11.51,-2.65]],0,0,0,12,.52)
    for(const x of [6.65,11.63])box(tooth,M.soft,.67,4.16,6.62,x,0,0,.24)
    for(let k=0;k<11;k++) {
      const loop=ring(tooth,winding,2.39,.224,7.05+k*.41,0,0,22)
      loop.rotation.y=Math.PI/2
      loop.scale.set(1.35,.86,1)
    }
    box(tooth,M.solder,1.13,1.77,.46,10.64,3.03,-3.96,.11)
    box(tooth,M.cream,1.01,.68,.38,9.8,-3.25,-3.91,.09)
  }
  disc(g,M.graphite,6.32,6.28,0,0,-.4)
  ring(g,M.steel,5.91,.29,0,0,2.68)
  return batch(g)
}
function bearing(){
  const g=group()
  for(const r of [2.62,5.05]) {
    lathe(g,M.steel,[[r-.44,-1.28],[r+.31,-1.28],[r+.48,-1.06],[r+.48,1.12],[r+.31,1.22],[r-.37,1.22],
      [r-.47,1.12],[r-.47,-1.15],[r-.44,-1.28]],0,0,0,64)
  }
  ring(g,M.gold,3.89,.28,0,0,-.31,64)
  for(let k=0;k<12;k++){
    const a=k*tau/12
    orb(g,M.polish,.8,3.83*Math.cos(a),3.83*Math.sin(a),.37,20)
  }
  disc(g,M.obsidian,2.26,.19,0,0,-.92)
  return batch(g)
}

export function fan(id:string){
  const node=study(id,'轴流风扇')
  const base=group(node.body)
  disc(base,M.carbon,16.4,1.44,0,0,-5.86,96)
  disc(base,M.pewter,4.02,1.15,0,0,-5.12)
  for(let i=0;i<3;i++){
    const arm=group(base)
    arm.rotation.z=tau*i/3+.4
    box(arm,M.graphite,6.04,6.76,1.14,16.54,0,-5.94,1)
    screw(arm,17.18,0,-5.29,.73,3.8)
  }
  batch(base)
  const stat=stator(),ball=bearing(),rotor=impeller(),cap=hubCap(),pin=group()
  disc(pin,M.polish,1.94,11.89,0,0,-.82)
  ring(pin,M.steel,1.90,.16,0,0,-5.64)
  disc(pin,M.smoke,2.49,.47,0,0,4.85)
  batch(pin)
  node.body.add(rotor,stat,cap,ball,pin)
  node.bounds=[envelope(rotor,[91,91,11],[0,0,.6],true),envelope(cap,[29.4,29.4,1],[0,0,0],true),
    envelope(base,[39,39,5],[0,0,-8],true),envelope(stat,[27,27,8],[0,0,0],true)]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.84,t),b=smooth(.16,1,t)
    cap.position.z=6.03+a*66+b*41
    rotor.position.z=a*66
    rotor.rotation.z=(id==='fan-l'?.31:.17)+a*tau*.66
    pin.position.z=44*a-4*b
    ball.position.z=3.72+19*a+2*b
    stat.position.z=-7*b
    base.position.z=-33*b
    return {az:-27-40*a+59*portrait*a,el:20+10*a+36*portrait*a,
      bank:0-13*a+6*portrait*a,fill:.782+.032*a,exposure:1.16, tint:[.21,.06,.01]}
  }
  node.frame(0,0)
  return node
}
