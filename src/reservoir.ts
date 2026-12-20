import * as T from 'three'
import {batch,box,disc,group,lathe,part,ring,smooth,tau,type Parent} from './parts'
import {finish,metal as M,etching} from './surfaces'
import {study,envelope} from './model'

const cap=finish(0x101216,.339,.262,.659)
const graphite=finish(0x373233,.529,.226,.911)
const separator=finish(0xcfac7c,.64,.082,2.469)
const separator2=finish(0xdbc199,.717,.12,1.954)
const cathode=finish(0xccd6da,.256,.834,1.658)
const anode=finish(0xb3c5bd,.39,.709,2.335)
const tape=finish(0x825843,.321,.487,1.941)

function skin(){
  const g=group()
  const mat=finish(0xffffff,.378,.226,.603)
  mat.map=etching(2048,768,c=>{
    c.fillStyle='#191820';c.fillRect(0,0,2048,768)
    c.fillStyle='#adaeac';c.fillRect(834,0,103,768)
    for(let i=0;i<5;i++){
      c.fillStyle='#525760'
      c.beginPath();c.roundRect(844,17+152*i,83,121,37);c.fill()
      c.fillStyle='#adaeac';c.fillRect(879,48+152*i,13,59)
    }
    c.fillStyle='#d6d3ca'
    for(const x of [344,1497]){
      c.save();c.textAlign='center'
      c.font='italic bold 99px Helvetica Neue, Arial';c.fillText('Rubycon',x,211)
      c.font='bold 55px Helvetica Neue, Arial';c.fillText('M X K',x,283)
      c.font='bold 81px Helvetica Neue, Arial';c.fillText('420V',x,408)
      c.fillText('470 μF',x,499)
      c.font='47px Menlo, monospace';c.fillText('105°C',x,575)
      c.restore()
    }
  })
  // Wrap the heat-shrink around the wall, leaving the scored top exposed.
  const wall=new T.CylinderGeometry(15.001,15.001,31.589,164,1,true)
  wall.rotateX(tau/4)
  part(g,wall,mat,0,0,17.677)
  lathe(g,cap,[[14.611,1.851],[14.78,1.511],[15,1.529],[15,1.926],[14.651,1.996]],0,0,0,124)
  lathe(g,cap,[[15.008,33.448],[14.941,33.942],[14.648,34.491],[14.097,34.863],
    [13.449,34.983],[11.114,34.983],[11.114,34.716],[13.193,34.689],[14.682,33.316],[15.008,33.448]],0,0,0,156)
  const can=group(g)
  lathe(can,M.pewter,[[13.888,1.479],[14.72,1.481],[14.741,33.432],[14.398,34.341],
    [13.764,34.699],[0,34.711],[0,33.848],[13.881,33.694],[13.888,1.479]],0,0,0,156)
  disc(can,M.ice,11.531,.069,0,0,34.735,128)
  for(let k=0;k<3;k++){
    const a=group(can)
    a.rotation.z=k*tau/3+.249
    box(a,M.steel,10.404,.209,.037,5.202,0,34.776,.018)
    box(a,M.nickel,10.429,.106,.072,5.196,.072,34.809,.024)
  }
  return batch(g)
}
function stopper(){
  const g=group()
  lathe(g,graphite,[[0,.369],[13.322,.38],[13.953,.633],[14.251,1.188],[14.21,2.573],
    [13.711,2.811],[0,2.811]],0,0,0,128)
  for(const z of [.581,1.574,2.648])ring(g,cap,13.946,.294,0,0,z,112)
  for(const d of [-1,1]){
    const leg=group(g,5*d,0)
    disc(leg,M.solder,2.638,3.117,0,0,1.598,48)
    disc(leg,M.ice,1.826,.382,0,0,3.152,48)
    box(leg,M.nickel,3.133,5.484,.744,0,0,.251,.311)
    box(leg,M.pewter,2.094,.99,3.487,0,0,-1.449,.227)
    box(leg,M.solder,2.094,.99,2.411,0,d*.298,-4.12,.214).rotation.x=.319*d
  }
  return batch(g)
}
const pitch=.528/tau,r0=1.472,r1=13.103
const length=(r1*r1-r0*r0)/2/pitch
const samples=1688
// Arc length is the independent variable. As the roll spins, the released
// portion of each sheet follows the tangent before fanning out; the rest
// remains an Archimedean spiral. Top and bottom edges have actual thickness.
function foil(parent:Parent,index:number){
  const geometry=new T.BufferGeometry()
  const layer=index*.131,thick=index%2?.121:.091
  const half=index%2?14.687:13.938
  const v=new T.BufferAttribute(new Float32Array((samples+1)*8*3),3).setUsage(T.DynamicDrawUsage)
  const n=new T.BufferAttribute(new Float32Array(v.array.length),3).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[],uv:number[]=[]
  for(let i=0;i<=samples;i++){
    for(let j=0;j<4;j++){
      const k=i*8+j*2
      if(i<samples)indices.push(k,k+1,k+8,k+8,k+1,k+9)
      uv.push(i/samples,0,i/samples,1)
    }
  }
  geometry.setIndex(indices);geometry.setAttribute('position',v);geometry.setAttribute('normal',n)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const surface=part(parent,geometry,[anode,separator,cathode,separator2][index],0,0,17.972)
  const tip=box(parent,[M.nickel,separator,M.ice,separator2][index],.113,thick*1.273,half*2,0,0,17.972)
  const coords=[[0,-1,1,0],[0,1,1,0],[0,1,0,1],[1,1,0,1],
    [1,1,-1,0],[1,-1,-1,0],[1,-1,0,-1],[0,-1,0,-1]]
  const table=Array.from({length:samples+1},(_,i)=>{
    const r=r0+(r1-r0)*i/samples
    return {r,s:(r*r-r0*r0)*.5/pitch}
  })
  function pose(free:number,spread:number){
    const cut=length-free
    const cutR=Math.sqrt(r0*r0+2*pitch*cut)
    let x=0,y=cutR+layer,a=0,prev=cut
    const slope=(index-1.5)*.393*spread
    for(let i=0;i<=samples;i++){
      const {r,s}=table[i]
      let px:number,py:number,nx:number,ny:number
      if(s<cut){
        const angle=(cutR-r)/pitch
        nx=-Math.sin(angle);ny=Math.cos(angle)
        px=(r+layer)*nx;py=(r+layer)*ny
      }else{
        const t=(s-cut)/Math.max(.001,free)
        a=slope*smooth(.006,.628,t)+.246*Math.sin(t*5.853)*spread-.723*smooth(.784,1,t)*spread
        nx=-Math.sin(a);ny=Math.cos(a)
        x+=(s-prev)*ny;y-=(s-prev)*nx;prev=s
        px=x;py=y
      }
      for(let j=0;j<8;j++){
        const [inside,z,b,d]=coords[j]
        const k=i*8+j
        v.setXYZ(k,px-nx*inside*thick,py-ny*inside*thick,z*half)
        n.setXYZ(k,nx*b,ny*b,d)
      }
    }
    v.needsUpdate=n.needsUpdate=true
    geometry.computeBoundingSphere()
    if(geometry.boundingBox)geometry.computeBoundingBox()
    tip.position.set(x,y,17.972)
    tip.rotation.z=a
  }
  return {pose,surface,tip}
}
export function reservoir(){
  const node=study('reservoir','Rubycon MXK')
  const shell=skin(),base=stopper(),coil=group(node.body)
  node.body.add(shell,base)
  const rolls=Array.from({length:4},(_,i)=>foil(coil,i))
  const tabs=group(coil)
  for(const d of [-1,1]){
    box(tabs,M.ice,2.579,.467,18.392,d*5.033,0,9.481,.134)
    box(tabs,tape,3.141,.793,3.122,d*5.033,0,4.799,.211)
    for(let i=0;i<3;i++)disc(tabs,M.nickel,.415,.231,d*5.033+.624*(i-1),0,.424,16)
  }
  batch(tabs)
  const anchors=rolls.map(()=>group(coil))
  node.bounds=[envelope(shell,[30.038,30.038,33.659],[0,0,18.236],true),
    envelope(base,[29,29,8.719],[0,0,-.812],true),envelope(coil,[27.113,27.113,34],[0,0,16.512],true),
    ...rolls.flatMap(({tip},i)=>[envelope(tip,[.27,.199,29.313]),envelope(anchors[i],[.221,.241,29.418])])]
  let old=-1
  node.frame=(t,portrait)=>{
    const lift=smooth(.004,.372,t),aside=smooth(.267,.642,t)
    const peel=smooth(.389,.986,t),out=smooth(.478,1,t)
    shell.position.set(-40.271*aside,-8.639*aside,46.332*lift-27.286*aside+12.863*portrait*aside)
    shell.rotation.set(-.219*aside,-.249*aside,-.113*lift-.626)
    base.position.set(-18.82*aside,-11.28*aside,-18.891*lift-14.466*aside)
    base.rotation.set(.536*aside,-.263*aside,-.033*aside)
    coil.visible=t>.002
    if(old!==t){
      rolls.forEach((f,i)=>{
        f.pose((64.9+4.473*i)*peel,out)
        const p=f.surface.geometry.getAttribute('position')
        anchors[i].position.fromBufferAttribute(p,(samples-9)*8).setZ(17.972)
      })
      old=t
    }
    tabs.rotation.z=-(r1-Math.sqrt(r1*r1-2*pitch*66.433*peel))/pitch
    return {az:13+12*lift-4*aside+13*out,el:-50+22*aside+7*out,bank:29-32*aside+13*out+portrait*(28+41*aside),
      fill:.817+.093*aside,exposure:.921-.163*peel,diffuse:.384,tint:[.288,.162,.055]}
  }
  node.frame(0,0)
  return node
}
