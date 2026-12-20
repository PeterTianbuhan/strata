import {batch,box,disc,group,orb,random,sheet,smooth,type Parent} from './parts'
import {attach,study,envelope,bindSites} from './model'
import {metal as M,finish,mark,etching} from './surfaces'
import {cells} from './storage'

const graphite=finish(0x202428,.526,.21,.89)
const nitride=finish(0x253122,.45,.31,.62)
const mouldEdge=finish(0x292a2b,.414,.394,.52)
const wafer=finish(0x191529,.157,.913,.35)
const organic=finish(0x192b23,.399,.473,.36)
const pad=finish(0xb48e52,.233,.92,.45)
const pitch=.675

function mould(){
  const g=group()
  box(g,graphite,13.91,11.923,.883,0,0,2.009,.142,2)
  box(g,mouldEdge,13.979,11.96,.133,0,0,1.557,.063)
  disc(g,M.steel,.328,.017,-5.85,4.86,2.45,32)
  disc(g,M.carbon,.299,.021,-5.85,4.86,2.453,32)
  mark(g,'SAMSUNG',7.33,1.403,0,1.694,2.462,'#8d8c88',650)
  mark(g,'K4VAF325ZC',8.028,1.187,0,-.344,2.462,'#8f9087',500,true)
  mark(g,'SC28',3.26,1.07,.01,-2.124,2.462,'#83847f',500,true)
  return batch(g)
}
function substrate(){
  const g=group()
  box(g,M.resin,14,12.032,.267,0,0,1.322,.059)
  box(g,nitride,13.95,11.99,.057,0,0,1.469,.017)
  const tracks=etching(1400,1200,g=>{
    const rng=random(193)
    g.fillStyle='#15271e';g.fillRect(0,0,1400,1200)
    for(let i=0;i<4;i++){
      g.save();g.translate(700,600);g.scale(i%2?-1:1,i<2?1:-1)
      for(let j=0;j<99;j++){
        g.strokeStyle=j%8?'#415438':'#776c45'
        const x=j*6.47,h=105+rng()*116
        g.lineWidth=1.97
        g.beginPath()
        g.moveTo(136+x*.59,7)
        g.lineTo(136+x*.59,h)
        g.lineTo(x,h+Math.abs(136-.41*x))
        g.lineTo(x,455+rng()*76)
        g.stroke()
      }
      g.restore()
    }
    g.lineWidth=3;g.strokeStyle='#80704a';g.strokeRect(11,11,1378,1178)
    for(let j=0;j<17;j++)for(let i=0;i<20;i++){
      const x=95+i*63,y=71+j*66
      g.fillStyle='#99835b';g.beginPath();g.arc(x,y,7,0,6.284);g.fill()
      g.fillStyle='#1f2e21';g.beginPath();g.arc(x,y,4.6,0,6.284);g.fill()
    }
  })
  const mat=finish(0xffffff,.361,.54,.49)
  mat.map=mat.bumpMap=tracks;mat.bumpScale=.008
  sheet(g,mat,13.893,11.928,0,0,1.501)
  for(const d of [-1,1]){
    box(g,organic,5.934,9.194,.034,d*3.124,0,1.518,.017)
    for(let j=0;j<30;j++)for(let k=0;k<6;k++){
      const x=d*3.124+(j-14.5)*.176
      disc(g,pad,.063,.039,x,(k-2.5)*.261,1.551,12)
    }
    for(let j=0;j<29;j++){
      box(g,M.gold,.26,.267,.029,(j-14)*.436,d*5.339,1.513,.012)
      disc(g,M.nickel,.081,.042,(j-14)*.436,d*5.339,1.536,12)
    }
  }
  for(const [x,y] of pinout())disc(g,pad,.21,.031,x,y,1.187,16)
  return batch(g)
}
function* pinout(){
  for(let i=0;i<19;i++)for(let j=0;j<14;j++){
    yield [(i-9)*pitch,(j-6.5)*pitch+(j>6?.427:-.427)] as const
  }
}
function grid(){
  const g=group()
  for(const [x,y] of pinout()){
    disc(g,M.solder,.097,.037,x,y,1.177,12,.132)
    const ball=orb(g,M.solder,.207,x,y,1.027,12)
    ball.scale.z=.813
  }
  return batch(g)
}
function contacts(g:Parent){
  for(let j=0;j<30;j++)for(let k=0;k<6;k++){
    const x=(j-14.5)*.176,y=(k-2.5)*.261
    disc(g,M.gold,.061,.037,x,y,.155,12)
    disc(g,M.nickel,.044,.079,x,y,.199,12,.055)
  }
}
// Two array areas separated by peripheral circuitry. Each repeated bank is
// divided into four arrays, with independent word-line and bit-line textures.
export function arrayFilm(){
  const tex=etching(1480,2336,g=>{
    const rand=random(3216)
    g.fillStyle='#141824';g.fillRect(0,0,1480,2336)
    for(let d=0;d<2;d++){
      g.save()
      if(d){g.translate(0,2336);g.scale(1,-1)}
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const x0=38+352*i,y0=38+479*j
        g.fillStyle='#665541';g.fillRect(x0,y0,347,473)
        g.fillStyle='#151e28';g.fillRect(x0+2,y0+3,343,467)
        for(let k=0;k<4;k++){
          const x=x0+7+(k%2)*171,y=y0+12+Math.floor(k/2)*228
          g.fillStyle='hsl('+(174+rand()*45)+',53%,34%)'
          g.fillRect(x,y,159,212)
          for(let u=0;u<11;u++)for(let v=0;v<12;v++){
            g.fillStyle='hsl('+(172+u*3+11*v/12)+',58%,'+(23+rand()*12)+'%)'
            g.fillRect(x+1+u*14.26,y+1+v*17.43,13.25,15.5)
          }
          for(let v=0;v<105;v++){
            g.fillStyle=v%6?'rgba(154,205,231,.28)':'rgba(243,173,73,.79)'
            g.fillRect(x,y+1+v*2,159,1)
          }
          for(let u=0;u<12;u++){
            g.fillStyle=u%3?'#17223d':'#ffe4b4'
            g.fillRect(x+u*14.26,y,1.64,211)
          }
          for(let v=0;v<14;v++){
            g.fillStyle=v%3?'#b87538':'#deb655'
            g.fillRect(x+161,y+v*15,6,11)
          }
        }
        for(let k=0;k<59;k++){
          g.fillStyle=k%3?'#e79043':'#ac8973'
          g.fillRect(x0+3+k*5.8,y0+223,3,16)
        }
      }
      for(let j=0;j<1260;j++){
        g.fillStyle=['#d6a269','#cb762b','#4f426e','#a58574','#223e40'][j%5]
        g.fillRect(36+rand()*1372,995+rand()*149,3+29*rand(),1+11*rand())
      }
      for(let j=0;j<194;j++){
        g.fillStyle=j%4?'#79391f':'#cc9961'
        g.fillRect(30+7.33*j,989,2,162)
      }
      g.restore()
    }
    for(let i=0;i<7;i++){
      g.strokeStyle=i%2?'#334857':'#f2b86a';g.lineWidth=1.76
      g.strokeRect(8+i*3.19,8+i*3.19,1464-i*6.38,2320-i*6.38)
    }
  })
  const m=finish(0xffffff,.241,.741,.45)
  m.map=tex;m.bumpMap=tex;m.bumpScale=.0031
  m.emissiveMap=tex;m.emissive.set(0xffffff);m.emissiveIntensity=.143
  m.customProgramCacheKey=()=>'memory-diffraction'
  const coat=m.onBeforeCompile
  m.onBeforeCompile=function(s,r){
    coat.call(this,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 loc=vMapUv;
      float tilt=dot(normalize(vViewPosition),vec3(.52,.74,.14));
      float phase=loc.x*.53-loc.y*.98+tilt+.32*diffuseColor.g;
      vec3 interference=.47+.459*cos(6.283185*phase+vec3(.2,2.41,4.36));
      vec3 flash=interference*vec3(.7,.82,1.);
      outgoingLight+=.351*flash*(.12+diffuseColor.g);
      outgoingLight*=.821+.64*flash;
      #include <opaque_fragment>
    `)
  }
  return m
}
const film=arrayFilm()
function silicon(){
  const g=group()
  box(g,wafer,5.79,9.018,.274,0,0,0,.043)
  box(g,M.bronze,5.764,8.992,.028,0,0,-.142,.012)
  sheet(g,film,5.74,8.94,0,0,.143)
  contacts(g)
  return batch(g)
}

const base=substrate(),cap=mould(),balls=grid(),die=silicon()
export function replica(){
  const body=group()
  body.add(cap.clone(),base.clone(),balls.clone())
  return body
}
export function memory(){
  const node=study('memory','GDDR7')
  const lid=cap.clone(),carrier=base.clone(),bga=balls.clone(),dies=[die.clone(),die.clone()]
  node.body.add(lid,carrier,bga,...dies)
  const array=attach(node,cells())
  node.bounds=[envelope(lid,[14,12,1.03],[0,0,2.01]),envelope(carrier,[14,12,.42],[0,0,1.38]),
    envelope(bga,[13,11,.43],[0,0,1.033]),...dies.map(o=>envelope(o,[5.79,9.02,.47]))]
  const site=bindSites(node.branches[0],dies)
  node.frame=(t,portrait)=>{
    const a=smooth(.008,.569,t),b=smooth(.177,.783,t),c=smooth(.31,.993,t)
    lid.position.z=9.69*a+7.42*b+(5+8*portrait)*c
    lid.rotation.y=.132*c
    lid.rotation.x=-.423*c
    carrier.position.z=-3.58*b
    bga.position.z=-4.43*a-6.73*b-5*portrait*c
    for(const [i,g] of dies.entries()){
      const d=i?1:-1
      g.visible=t>.011
      g.position.set(d*(3.124+1.58*c),d*.387*c,1.798+5.48*b+(3.55+3*portrait)*c)
      g.rotation.y=d*(Math.PI*(1-c)+.096*c)
      g.rotation.x=-.54*c
    }
    const chip=dies[site.index]
    chip.updateMatrix()
    array.position.set(.724,2.366,-.039).applyMatrix4(chip.matrix)
    array.quaternion.copy(chip.quaternion)
    return {az:-18-39*b+51*b*portrait,el:18+20*b+21*portrait*b,
      bank:7-14*b+11*portrait*b,fill:.835+.048*b+.029*portrait,exposure:.954,tint:[.02,.24,.19]}
  }
  return node
}
