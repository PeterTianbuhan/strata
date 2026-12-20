import * as T from 'three'
import {batch,box,disc,group,lathe,ring,smooth,type Parent} from './parts'
import {attach,study,envelope} from './model'
import {metal as M} from './surfaces'
import {deposited} from './crystal'
import {backlight} from './backlight'

const nitride=deposited(0x384c55,.231,.881,1.03,.651,.38,.625)
const glaze=deposited(0x285362,.193,.773,1.37,.67,.94,.11)
const plate=deposited(0xb98142,.242,.933,1.41,.67,.174,.03)
const oxide=deposited(0x866997,.206,.714,1.21,.73,.93,.43)
const strip=deposited(0xb9703f,.214,.922,.712,.67,.217,.89)
const buried=deposited(0x142534,.193,.773,.94,.79,.584,.94)
const edge=deposited(0xc1c2bf,.192,.911,.92,.64,.22,.312)
const shellHeight=9.281

function junction(p:Parent,x:number,y:number,detail=false){
  const n=detail?64:12
  disc(p,M.steel,.361,.87,x,y,.468,n,.416)
  disc(p,M.bronze,.476,.094,x,y,.834,n)
  disc(p,plate,.711,.166,x,y,.961,n,.52)
  disc(p,buried,.734,.126,x,y,1.072,n)
  if(detail){
    ring(p,M.copper,.459,.031,x,y,.817,64)
    ring(p,nitride,.382,.058,x,y,.291,64)
    ring(p,strip,.676,.037,x,y,.984,64)
  }
}
function shell(p:Parent,x:number,y:number){
  const h=shellHeight
  // A staggered field of thin walled, open cylinders. The inner wall
  // continues back to the bottom of each cup, even at a grazing angle.
  lathe(p,nitride,[[.737,1.108],[.737,h-.043],[.703,h],[.55,h],[.55,1.108],[.737,1.108]],x,y,0,24)
  lathe(p,plate,[[.564,h-.118],[.56,h+.005],[.492,h+.005],[.492,1.121],[.564,1.121],[.564,h-.118]],x,y,0,24)
  disc(p,buried,.573,.078,x,y,1.205,20)
  for(const z of [3.41,7.24])disc(p,glaze,.771,.22,x,y,z,24)
}
function halfPipe(material:T.Material,r:number,thickness:number,angle:number,tone:T.Material){
  const g=group(),a=r-thickness,h=shellHeight,b=1.138
  lathe(g,material,[[r,b],[r,h-.032],[r-.019,h],[a+.019,h],[a,h-.024],[a,b],[r,b]],0,0,0,86,angle)
  for(const phi of [0,angle]){
    const lip=group(g)
    lip.rotation.z=phi
    box(lip,tone,.021,thickness,h-b,0,-(r+a)*.5,(b+h)*.5,.009)
  }
  for(const z of [b+.137,h-.17])lathe(g,tone,[[r-.01,z],[r+.011,z],[r+.012,z+.047],[r-.01,z+.047]],0,0,0,86,angle)
  return batch(g)
}
function capacitor(){
  const node=study('capacitor','存储电容')
  node.approach=.062
  const foot=group(node.body)
  junction(foot,0,0,true)
  batch(foot)
  const halves:T.Group[]=[]
  for(const d of [-1,1]){
    const angle=Math.PI
    const electrode=halfPipe(nitride,.736,.121,angle,edge)
    const film=halfPipe(oxide,.614,.067,angle,glaze)
    const outer=group()
    outer.add(electrode,film)
    halves.push(outer)
    const inner=halfPipe(plate,.544,.084,angle,M.gold)
    halves.push(inner)
    node.body.add(outer,inner)
    outer.rotation.z=inner.rotation.z=d===1?0:Math.PI
  }
  const bands=group(node.body)
  for(const z of [3.41,7.24]){
    lathe(bands,glaze,[[.735,z-.122],[.769,z-.125],[.786,z-.104],[.786,z+.114],
      [.764,z+.132],[.735,z+.131],[.735,z-.122]],0,0,0,112)
    ring(bands,nitride,.777,.018,0,0,z+.104,96)
  }
  batch(bands)
  node.bounds=[...halves.map(h=>envelope(h,[1.49,1.49,8.17],[0,0,5.21],true)),
    envelope(foot,[1.52,1.52,1.21],[0,0,.565],true),envelope(bands,[1.6,1.6,4.24],[0,0,5.32],true)]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.623,t),b=smooth(.493,.953,t),c=smooth(.574,1,t)
    bands.position.z=6.147*a
    foot.position.z=-2.033*a
    halves.forEach((g,i)=>{
      const d=i>1?1:-1,outer=i%2===0
      g.position.set(d*(outer?5.03*b+.432*c:2.37*c),outer?-.481*b:.67*c,outer?.21*b:-.289*c)
      g.rotation.z=(d===1?0:Math.PI)-d*(outer?.462*b:1.023*c)
    })
    return {az:-24+15*b,el:61+8*a,bank:(35+12*a-35*b)*(1-portrait)+portrait*(-32+16*b),
      fill:.875+.019*b,tint:[.021,.131,.51],exposure:.954}
  }
  return node
}
export function cells(){
  const node=study('cells','存储阵列')
  node.lens=true
  node.body.scale.setScalar(.008)
  const silicon=group(node.body)
  const substrate=box(silicon,buried,31.71,20.86,1.688,0,0,-1.27,.191)
  box(silicon,glaze,31.64,20.81,.193,0,0,-.431,.041)
  box(silicon,buried,31.61,20.78,.34,0,0,-.21,.061)
  node.bounds=[envelope(silicon,[31.8,21,3.48],[0,0,-.45])]
  const columns=[group(node.body),group(node.body)]
  const core=attach(node,capacitor())
  node.branches[0].hitArea=[silicon,...columns]
  for(let j=-6;j<=6;j++){
    const y=j*1.527
    box(silicon,nitride,31.27,.442,.231,0,y,.037,.067)
    for(const d of [-1,1])box(silicon,strip,31.275,.138,.173,0,y+d*.377,.031,.048)
    for(let i=-8;i<=8;i++){
      const x=i*1.763+(j%2)*.8815
      if(Math.abs(x)>14.5)continue
      const p=columns[x<0||x===0&&y<0?0:1]
      if(i!==0||j!==0){
        junction(p,x,y)
        shell(p,x,y)
      }
      disc(silicon,plate,.55,.131,x,y,.128,12)
      for(const d of [-1,1])box(silicon,M.graphite,.19,.975,.174,x+.696*d,y,.073,.047)
      if(i<8&&Math.abs(x)>.91)for(const z of [3.41,7.24]){
        box(p,glaze,.56,.349,.176,x+.863,y,z,.055)
      }
    }
  }
  for(let i=-17;i<=17;i++)box(silicon,strip,.226,20.55,.213,i*.8815,0,-.366,.05)
  backlight(silicon,substrate,.093,.48)
  for(const g of [silicon,...columns])batch(g)
  for(const [i,g] of columns.entries())node.bounds.push(envelope(g,[16,20.86,9.41],[i?7.61:-7.61,0,4.71]))
  node.bounds.push(envelope(core,[1.62,1.62,9.5],[0,0,4.67],true))
  node.frame=(t,portrait)=>{
    const a=smooth(.006,.726,t),b=smooth(.153,.878,t),c=smooth(.498,1,t)
    silicon.position.z=-5.15*a-3.17*b
    columns[0].position.x=-5.051*b
    columns[1].position.x=5.051*b
    core.position.z=4.49*a+8.62*c
    return {az:-34+23*a,el:31+30*a,bank:8-27*a+portrait*(39-3*b),
      fill:1.73-.72*a-.107*b,rearFill:.966,exposure:.714,tint:[-.17,.18,.286]}
  }
  return node
}
