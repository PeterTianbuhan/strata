import * as T from 'three'
import {batch,box,disc,group,lathe,plate,random,smooth,tau,type Parent} from './parts'
import {study,envelope} from './model'
import {deposited} from './crystal'
import {backlight} from './backlight'

const bulkSi=deposited(0x222734,.215,.765,.25,.74,.53,.23)
const crystal=deposited(0x4b7082,.207,.704,.32,.73,.92,.76)
const buried=deposited(0x313a49,.196,.82,.184,.91,.37,.49)
const imd=deposited(0x14303b,.296,.57,.171,.55,.51,.83)
const sio2=deposited(0x6196a4,.222,.812,.292,.7,.95,.67)
const highK=deposited(0x437782,.193,.697,.411,.64,1,.45)
const gate=deposited(0xab8448,.213,.932,.218,1.08,.43,.24)
const silica=deposited(0x162432,.241,.673,.35,.71,.61,.94)
const tungsten=deposited(0x9da2a8,.284,.927,.144,.84,.22,.16)
const refractory=deposited(0x514850,.247,.868,.257,.82,.46,.074)
const adhesion=deposited(0x8d5338,.254,.93,.223,.82,.32,.89)
const copper=deposited(0xd08655,.258,.951,.174,.89,.19,.03)
const copperFace=deposited(0xe7a168,.246,.922,.133,1.04,.085,.23)
const cobalt=deposited(0x465966,.304,.83,.283,.81,.92,.81)

// Cross sections are drawn in the YZ-plane and swept along the channel.
// A single gate crosses all three fins. The oxide and the metal follow each
// flank and the top of each fin and are open towards the isolation trench.
function over(p:Parent,m:T.Material,length:number,y:number,width:number,z:number,r:number,x=0){
  const a=width*.5,b=a+r
  const s=new T.Shape()
  const c=Math.min(r*1.18,.449)
  s.moveTo(-b,.021);s.lineTo(-b,z+r-c)
  s.quadraticCurveTo(-b,z+r,-b+c,z+r)
  s.lineTo(b-c,z+r);s.quadraticCurveTo(b,z+r,b,z+r-c)
  s.lineTo(b,.021);s.lineTo(a,.021);s.lineTo(a,z-.067)
  s.quadraticCurveTo(a,z,a-.065,z)
  s.lineTo(-a+.065,z);s.quadraticCurveTo(-a,z,-a,z-.067)
  s.lineTo(-a,.021);s.closePath()
  const obj=plate(p,m,s,length,x,y,0,.013,7,2)
  obj.rotation.set(tau/4,0,tau/4,'ZXY')
}
function wafer(p:Parent){
  // The substrate and field oxide remain exposed at the fracture plane.
  const substrate=box(p,bulkSi,27.91,21.89,2.73,0,0,-2.716,.054,1)
  box(p,buried,27.86,21.8,.177,0,0,-1.28,.036)
  box(p,crystal,27.86,21.84,.103,0,0,-1.151,.024)
  box(p,silica,27.85,21.82,.831,0,0,-.701,.045)
  box(p,imd,27.85,21.82,.312,0,0,-.156,.022)
  for(const dy of [-6,0,6]){
    box(p,silica,27.81,3.31,.117,0,dy,.016,.045)
    box(p,crystal,26.77,1.217,4.836,0,dy,2.39,.112,2)
    box(p,highK,26.72,1.25,.13,0,dy,4.826,.063,2)
    for(const dir of [-1,1]){
      for(let j=0;j<4;j++){
        const w=.164-.021*j
        box(p,j%2?sio2:crystal,27.73,w,.071,0,dy+dir*(.892+.213*j),.081,.022)
      }
      // Faceted epitaxial source and drain on opposite sides of the gate.
      const s=new T.Shape()
      s.moveTo(-.782,.48)
      s.lineTo(-1.742,1.9);s.lineTo(-1.742,3.383);s.lineTo(-.804,4.882)
      s.lineTo(.804,4.882);s.lineTo(1.742,3.383);s.lineTo(1.742,1.9)
      s.lineTo(.782,.48);s.closePath()
      const epi=plate(p,cobalt,s,8.782,dir*8.414,dy,0,.092,2)
      epi.rotation.set(tau/4,0,tau/4,'ZXY')
      for(const d of [-1,1]){
        const skin=box(p,crystal,8.36,.076,1.53,8.412*dir,dy+d*1.376,4.177,.029)
        skin.rotation.x=d*.559
        box(p,buried,8.77,.094,.112,8.411*dir,dy+d*1.779,2.75,.03)
        box(p,highK,8.768,.10,.045,8.41*dir,dy+d*1.788,2.56,.02)
      }
      box(p,refractory,7.68,2.236,.201,8.31*dir,dy,4.984,.068)
      box(p,tungsten,7.45,2.093,.238,8.31*dir,dy,5.176,.069)
      for(const u of [-1,1]){
        const x=dir*8.31+u*1.69
        disc(p,refractory,.841,.101,x,dy,5.29,48)
        disc(p,tungsten,.713,.081,x,dy,5.357,48)
      }
    }
  }
  const rnd=random(783)
  for(const y of [-9.5,-3,3,9.5]){
    const w=Math.abs(y)>8?2.75:1.12
    box(p,bulkSi,27.73,w,.104,0,y,.029,.047)
    for(let i=0;i<6;i++)box(p,i%2?buried:imd,27.67,.077,.043,0,y+(i-2.5)*.149,.102)
    for(let i=0;i<32;i++){
      const x=(i-15.5)*.818
      if(rnd()<.18||Math.abs(x)<3.16)continue
      for(const d of [-1,1]){
        box(p,crystal,.671,.097,.067,x,y+.356*d,.123,.018)
        if(Math.abs(y)>8){
          box(p,buried,.479,.748,.251,x,y+.869*d,.163,.03)
          box(p,highK,.463,.691,.057,x,y+.869*d,.3,.024)
        }
      }
    }
  }
  // Narrow polished strata exposed by the cut, with the natural variations
  // in thickness retained at the lower surface.
  for(const d of [-1,1]){
    for(let i=0;i<9;i++){
      const h=.028+.034*rnd(),z=-1.69-i*.209
      box(p,i%3?buried:bulkSi,27.81,.046,h,0,10.94*d,z)
      box(p,i%3?buried:bulkSi,.049,21.78,h,13.953*d,0,z)
    }
  }
  backlight(p,substrate,.35,3.26)
}
function contact(p:Parent,x:number,y:number,height:number,base:number){
  const b=group(p,x,y,base)
  const h=height
  lathe(b,refractory,[[.44,0],[.615,0],[.699,.17],[.814,h-.102],[.77,h],[.62,h],[.44,0]],0,0,0,42)
  lathe(b,tungsten,[[.69,.22],[.729,.23],[.83,h-.176],[.826,h-.12],[.777,h-.121],[.69,.22]],0,0,0,42)
  disc(b,adhesion,.841,.112,0,0,h-.084,42)
  disc(b,copperFace,.781,.072,0,0,h-.025,42)
  disc(b,tungsten,.548,h,0,0,h/2,42)
}
function rails(p:Parent){
  for(const x of [-8.31,0,8.31]){
    const width=x===0?2.782:4.783
    const g=group(p,x,0,0)
    box(g,refractory,width,21.49,.23,0,0,9.585,.066,2)
    box(g,adhesion,width-.053,21.45,.165,0,0,9.77,.071)
    box(g,copper,width-.093,21.33,1.96,0,0,10.73,.135,2)
    box(g,copperFace,width-.134,21.31,.176,0,0,11.71,.076)
    for(const d of [-1,1]){
      box(g,adhesion,.129,21.13,.57,d*(width/2-.056),0,9.944,.043)
      box(g,gate,.121,21.08,.096,d*(width/2-.056),0,10.22,.037)
      box(g,tungsten,.093,21.23,.09,d*(width/2-.103),0,11.67,.037)
      box(g,silica,.087,21.22,.061,d*(width/2-.236),0,11.791,.029)
    }
    for(const y of [-6,0,6])for(const v of x===0?[0]:[-1,1]){
      const px=v*1.18
      disc(g,adhesion,.789,.175,px,y,11.825,48,.942)
      disc(g,copper,.713,1.82,px,y,12.582,48,.785)
      disc(g,gate,.746,.093,px,y,13.482,48)
      disc(g,copperFace,.637,.047,px,y,13.545,48)
    }
  }
}
export function transistor() {
  const node=study('fin','鳍式晶体管')
  const base=group(node.body),oxide=group(node.body),metal=group(node.body)
  const contacts=group(node.body),bus=group(node.body)
  wafer(base);rails(bus)
  for(const y of [-6,0,6]){
    over(oxide,sio2,7.41,y,1.31,4.938,.097)
    over(oxide,highK,7.33,y,1.53,5.071,.219)
    over(metal,adhesion,5.28,y,2.03,5.313,.185)
    over(metal,gate,5.13,y,2.41,5.517,.481)
    for(const dir of [-1,1]){
      over(metal,buried,.31,y,2.03,5.313,.683,dir*2.793)
      over(metal,cobalt,.28,y,2.03,5.313,.629,dir*3.108)
      over(metal,highK,.16,y,2.03,5.313,.442,dir*3.391)
      for(const d of [-1,1])contact(contacts,dir*8.31+d*1.69,y,3.348,5.364)
      box(contacts,adhesion,5.09,1.933,.238,dir*8.31,y,8.627,.094)
      box(contacts,copper,4.935,1.846,.677,dir*8.31,y,9.031,.109,2)
      box(contacts,tungsten,4.825,1.776,.173,dir*8.31,y,9.393,.072)
    }
    contact(contacts,0,y,2.567,6.913)
  }
  for(const y of [-9,-3,3,9]){
    box(metal,gate,5.112,2.72,5.758,0,y,3.126,.108)
    for(const d of [-1,1]){
      box(metal,adhesion,.113,2.548,5.64,d*2.58,y,3.147,.034)
      box(metal,buried,.579,2.58,5.7,d*2.931,y,3.114,.163)
    }
  }
  box(metal,gate,5.128,20.75,.598,0,0,6.19,.142)
  box(metal,refractory,5.103,20.681,.179,0,0,6.536,.056)
  box(metal,tungsten,4.992,20.604,.322,0,0,6.764,.113)
  for(const y of [-6,0,6]){
    disc(metal,copper,.816,.12,0,y,6.912,44)
    disc(metal,refractory,.737,.051,0,y,6.982,44)
  }
  for(const h of [base,oxide,metal,contacts,bus])batch(h)
  node.body.scale.setScalar(.087)
  node.bounds=[envelope(base,[28,22,9.58],[0,0,.66]),
    envelope(bus,[22,21.65,4.21],[0,0,11.54]),envelope(metal,[7.06,20.8,7.01],[0,0,3.5]),
    envelope(oxide,[7.5,14.4,5.49],[0,0,2.73]),envelope(contacts,[22.1,14.36,4.2],[0,0,7.41])]
  node.lens=true
  node.frame=(t,portrait)=>{
    const a=smooth(.006,.611,t),b=smooth(.14,.841,t),c=smooth(.306,.951,t),d=smooth(.51,1,t)
    const opening=portrait*13.3
    bus.position.z=12.27*a+9.67*b+8.33*c+(7.367+opening)*d
    contacts.position.z=9.67*b+8.33*c+(6.367+opening*.61)*d
    metal.position.z=8.33*c+(5.767+opening*.32)*d
    oxide.position.z=6.28*d
    return {az:-42-23*a-6*c+42*portrait*b,el:31-9*b-6*c+41*portrait*b,
      bank:4-10*a-4*c+2*portrait*b,fill:.802+.04*b+.036*portrait,
      tint:[-.272,.231,.724],exposure:.767}
  }
  return node
}
