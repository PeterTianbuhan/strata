import * as T from 'three'
import {batch,box,disc,group,plate,random,rectangle,ring,sheet,smooth,tau,type Parent} from './parts'
import {attach,envelope,study} from './model'
import {metal as M,finish,etching} from './surfaces'
import {siliconFilm} from './lithography'
import {lands,lidTop} from './am5'

const navy=finish(0x122638,.379,.443,.626)
const dark=finish(0x0b1526,.332,.274,.838)
const nickel=finish(0xc9c7c1,.381,.827,1.3)
const tin=finish(0x8e8782,.502,.698,.642)
const silicon=finish(0x302b3a,.16,.796,.374)
const organic=finish(0x473f3b,.371,.684,.611)
const pvd=finish(0xebb55d,.372,.927,.631)
const ccd={w:10.771,h:6.556,x:-5.951,y:-6.536}
const iod={w:14.824,h:8.223,x:.161,y:3.131}

function brand(){
  const map=etching(1536,1536,c=>{
    const rnd=random(882)
    c.scale(60,60)
    c.translate(1.075,1.384)
    c.fillStyle='#65615c'
    function word(s:string,x:number,y:number,w:number,h:number,bold=false,italic=false){
      c.save()
      c.translate(x,y)
      c.font=(italic?'italic ':'')+(bold?'900':'500')+' 10px Helvetica Neue, Arial, sans-serif'
      c.scale(w/c.measureText(s).width,h/7.25)
      c.fillText(s,0,0)
      c.restore()
    }
    word('AMD',0,3.915,13.56,3.912,true)
    function shape(pts:number[][]){
      c.beginPath()
      for (let i=0;i<pts.length;i++)c[i?'lineTo':'moveTo'](pts[i][0],pts[i][1])
      c.closePath();c.fill()
    }
    shape([[14.051,-.279],[18.577,-.279],[18.577,4.246],[17.318,2.993],[17.318,.981],[15.313,.981]])
    shape([[14.051,2.346],[15.304,1.083],[15.304,2.997],[17.192,2.997],[15.944,4.246],[14.051,4.246]])
    c.save();c.translate(0,5.777)
    shape([[0,0],[2.221,0],[2.786,.267],[2.786,1.304],[2.175,1.641],[2.933,2.709],[2.201,2.709],[1.511,1.656],[.654,1.656],[.654,2.709],[0,2.709],[0,1.102],[2.099,1.102],[2.099,.535],[0,.535]])
    shape([[3.213,0],[4.061,0],[4.802,1.054],[5.548,0],[6.361,0],[5.126,1.622],[5.126,2.709],[4.436,2.709],[4.436,1.622]])
    shape([[6.757,0],[9.49,0],[9.49,.54],[7.713,2.15],[9.51,2.15],[9.51,2.709],[6.684,2.709],[6.684,2.195],[8.494,.553],[6.757,.553]])
    c.fillRect(10.07,0,2.837,.551)
    shape([[10.07,1.088],[12.906,1.088],[12.906,1.639],[10.74,1.639],[10.74,2.158],[12.906,2.158],[12.906,2.709],[10.07,2.709]])
    shape([[13.531,0],[14.143,0],[15.696,1.666],[15.696,0],[16.363,0],[16.363,2.709],[15.789,2.709],[14.194,1.019],[14.194,2.709],[13.531,2.709]])
    c.restore()
    word('AMD Ryzen 7 9700X',0,12.526,17.932,1.284,true,true)
    c.fillStyle='#74716b'
    for(let i=0;i<24;i++)for(let j=0;j<24;j++){
      if(i===0||j===23||j===0&&i%2===0||i===23&&j%2===0||rnd()>.514)c.fillRect(i*.254,15.572+j*.254,.251,.251)
    }
    for(const [j,s] of ['100-000001404','BY  2429PGY','MADE IN MALAYSIA','©  2023 AMD'].entries()){
      word(s,7.322,16.37+j*1.686,s.length*.821,.701)
    }
  })
  const ink=finish(0xbcb8b2,.52,.562,.993)
  ink.map=map;ink.alphaTest=.347
  ink.polygonOffset=true;ink.polygonOffsetFactor=-1;ink.polygonOffsetUnits=-1
  return ink
}

// A two-level milled heat spreader. Draw the arch and the lower flange
// separately so the notches leave the perimeter capacitors exposed.
function outline(top:boolean){
  const a=top?16.83:18.731,b=14.338,k=top?2.211:3.912
  const quarter=[
    [0,a,0],[1.666,a,top?.32:.877],[1.666,b,.664],
    [12.192,b,.661],[12.192,a,.432],[a,a,k],
    [a,12.192,.432],[b,12.192,.661],[b,3.914,.659],[a,3.914,top?.326:.483],
    [a,0,0]
  ]
  const list:number[][]=[]
  for(let i=0;i<4;i++){
    const points=i%2?[...quarter].reverse():quarter
    for(const [x,y,r] of points.slice(0,-1))list.push([i<2?x:-x,i===0||i===3?y:-y,r])
  }
  const s=new T.Shape()
  for(let i=0;i<list.length;i++){
    const [x,y,r]=list[i]
    const [u,v]=list[(i+list.length-1)%list.length],[a,b]=list[(i+1)%list.length]
    const dx=Math.sign(u-x)*r,dy=Math.sign(v-y)*r
    s[i?'lineTo':'moveTo'](x+dx,y+dy)
    if(!r)continue
    const ex=Math.sign(a-x)*r,ey=Math.sign(b-y)*r
    const cx=x+dx+ex,cy=y+dy+ey
    s.absarc(cx,cy,r,Math.atan2(-ey,-ex),Math.atan2(-dy,-dx),dx*ey>dy*ex)
  }
  s.closePath()
  return s
}

function lid(){
  const g=group()
  const bottom=outline(false)
  bottom.holes.push(rectangle(27.716,26.573,1.017))
  plate(g,nickel,bottom,1.059,0,0,1.832,.096,8)
  plate(g,nickel,outline(true),lidTop-2.189,0,0,(lidTop+2.189)/2,.153,10,3)
  sheet(g,brand(),25.6,25.6,0,0,lidTop+.0055)
  ring(g,M.ice,.479,.072,-15.171,15.213,lidTop,32)
  disc(g,M.pewter,.441,.021,-15.171,15.213,lidTop+.006,32)
  for(const die of [ccd,iod]){
    box(g,pvd,die.w+.513,die.h+.411,.058,die.x,die.y,2.177,.028)
    box(g,tin,die.w-.023,die.h-.017,.111,die.x,die.y,2.098,.043)
  }
  for(const d of [-1,1]){
    for(const x of [-15.036,15.036])box(g,M.soft,4.567,3.114,.173,x,d*16.224,1.295,.071)
    box(g,M.soft,2.627,3.675,.172,0,d*16.193,1.293,.065)
    box(g,M.soft,3.656,6.487,.172,d*16.61,0,1.293,.065)
  }
  return batch(g)
}

function masks(){
  const map=etching(1280,1280,c=>{
    c.translate(640,640)
    c.scale(32,-32)
    const rnd=random(8964)
    c.fillStyle='#132739';c.fillRect(-20,-20,40,40)
    for(const d of [ccd,iod]){
      for(let i=0;i<Math.floor(d.w/.175);i++)for(let j=0;j<Math.floor(d.h/.175);j++){
        const x=d.x-d.w*.5+.135+i*.175,y=d.y-d.h*.5+.135+j*.175
        if(rnd()<.21)continue
        c.fillStyle=rnd()>.4?'#dba661':'#806848'
        c.beginPath();c.arc(x,y,.056,0,tau);c.fill()
      }
    }
    for(let i=0;i<4;i++){
      c.rotate(tau/4)
      for(let n=0;n<172;n++){
        const x=(n-86)*.186
        c.strokeStyle=['#284153','#385265','#344545','#4b5060'][n%4]
        c.lineWidth=.041
        const start=7+1.362*rnd(),length=10.411+.31*rnd()
        c.beginPath()
        c.moveTo(x*.56,start);c.lineTo(x*.56,length)
        c.lineTo(x,length+Math.abs(x)*.44)
        c.lineTo(x,18.773)
        c.stroke()
      }
      for(let n=0;n<122;n++){
        const x=(n-61)*.291
        for(const y of [12.538,13.027,13.492]){
          if(rnd()>.53)continue
          c.fillStyle=rnd()>.3?'#6c6750':'#333c3f'
          c.beginPath();c.arc(x,y,.072,0,tau);c.fill()
        }
      }
    }
    const stops=[[-15,16],[0,16],[15,16],[-15,-16],[15,-16],[0,-16],[-16,0],[16,0]]
    for(const [x,y] of stops){
      c.fillStyle='#080d11';c.beginPath()
      c.roundRect(x-1.5,y-1.165,3,2.33,.484);c.fill()
    }
  })
  const m=finish(0xffffff,.313,.383,.694)
  m.map=m.bumpMap=map;m.bumpScale=.022
  return m
}
function ceramic(p:Parent,x:number,y:number,rot:number){
  const a=group(p,x,y,1.267)
  a.rotation.z=rot
  box(a,pvd,1.284,.64,.091,0,0,0,.035)
  box(a,M.solder,1.083,.6,.367,0,0,.178,.069)
  box(a,organic,.647,.606,.392,0,0,.186,.066)
}
function substrate(){
  const g=group()
  const s=new T.Shape()
  s.moveTo(-19.907,-19.907)
  s.lineTo(-4.059,-19.907);s.absarc(-2.827,-19.907,1.232,Math.PI,0,true)
  s.lineTo(19.907,-19.907);s.lineTo(19.907,19.907)
  s.lineTo(-1.595,19.907);s.absarc(-2.827,19.907,1.232,0,Math.PI,true)
  s.lineTo(-19.907,19.907);s.closePath()
  plate(g,navy,s,1.16,0,0,.64,.085,13)
  sheet(g,masks(),37.99,37.097,0,0,1.225)
  const tri=new T.Shape()
  tri.moveTo(-19.431,19.417);tri.lineTo(-17.409,19.417);tri.lineTo(-19.431,17.385);tri.closePath()
  plate(g,pvd,tri,.031,0,0,1.246)
  for(const d of [-1,1]){
    for(let i=0;i<6;i++)ceramic(g,6.941*d+(i-2.5)*1.11,-16.744,tau/4)
    for(let i=0;i<4;i++){
      ceramic(g,6.941*d+(i-1.5)*1.684,-15.254,0)
      for(let j=0;j<2;j++){
        ceramic(g,d*(14.996+j*1.682),-8.03+(i-1.5)*1.056,0)
        for(const u of [-1,1])box(g,pvd,.322,.677,.084,d*(15.613+j*1.223+u*.452),8.112+(i-1.5)*1.099,1.281,.024)
      }
    }
    for(const y of [-7.127,-9.172])ceramic(g,d*17.986,y,tau/4)
    for(let j=0;j<3;j++)box(g,M.gold,1.21,.21,.065,d*17.19,-11.247+.45*j,1.273)
  }
  // Individual raised lands on the board side catch the light from behind.
  for(const [x,y] of lands){
    disc(g,pvd,.316,.074,x,y,.034,14)
  }
  box(g,dark,36.57,.79,.065,0,0,.044,.031)
  for(let i=0;i<24;i++)disc(g,pvd,.111,.061,(i-11.5)*1.487,0,.012,8)
  return batch(g)
}

function chiplet(type:'cores'|'ports'){
  const logic=type==='cores'
  const d=logic?ccd:iod
  const node=study(logic?'ccd':'iod',logic?'Zen 5':'I/O Die')
  const g=group(node.body),bga=group(node.body)
  box(g,silicon,d.w,d.h,.621,0,0,.115,.049,2)
  box(g,M.bronze,d.w-.022,d.h-.022,.053,0,0,-.203,.016)
  const film=siliconFilm(type)
  sheet(g,film.material,d.w-.053,d.h-.053,0,0,.431)
  const cols=Math.floor(d.w/.28),rows=Math.floor(d.h/.28)
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const x=(i-(cols-1)*.5)*.28,y=(j-(rows-1)*.5)*.28
    disc(g,M.gold,.103,.034,x,y,-.236,8)
    disc(bga,M.solder,.094,.029,x,y,-.261,8,.087)
    disc(bga,M.solder,.087,.141,x,y,-.322,10)
  }
  batch(bga);batch(g)
  node.bounds=[envelope(g,[d.w,d.h,.664],[0,0,.114]),envelope(bga,[d.w,d.h,.179],[0,0,-.302])]
  node.frame=(t,portrait)=>{
    const a=smooth(.014,.86,t),b=smooth(.391,1,t)
    film.scan.value=.197+.803*a
    bga.position.z=-b*(3.78+portrait*1.2)
    const arc=smooth(0,.472,t)*(1-smooth(.52,.97,t))
    return {az:-21+41*a-13*b,el:29-18*a+41*b,bank:6-12*a+7*b+portrait*(65-42*b),
      fill:.838+.271*arc+.053*b,exposure:1.233,tint:logic?[.191,.028,.12]:[.068,.222,.271]}
  }
  return node
}
export function ryzen(){
  const node=study('cpu','Ryzen 7 9700X')
  const carrier=substrate(),cap=lid()
  node.body.add(carrier,cap)
  const core=attach(node,chiplet('cores')),io=attach(node,chiplet('ports'))
  node.bounds=[envelope(carrier,[40,40,1.745],[0,0,.881]),
    envelope(cap,[37.94,37.94,4.55],[0,0,3.543]),
    envelope(core,[ccd.w,ccd.h,.874]),envelope(io,[iod.w,iod.h,.874])]
  node.frame=(t,portrait)=>{
    const a=smooth(.009,.772,t),b=smooth(.178,1,t),c=smooth(.539,.95,t)
    cap.position.set(11.711*b-7*portrait*b,5.622*b,39.14*a+13.57*b+9.67*portrait*b)
    cap.rotation.set(-.38*b,-.29*b,.042*b)
    core.visible=io.visible=t>.002
    core.position.set(ccd.x-3.532*c,ccd.y-3.17*b,1.621+15.21*b)
    io.position.set(iod.x+7.42*c,iod.y+2.444*c,1.621+22.41*b)
    core.rotation.set(-.371*c,-.323*c,-.112*c)
    io.rotation.set(-.512*c,-.413*c,.086*c)
    carrier.position.set(-8.9*b,2.12*b,-11.22*b)
    carrier.rotation.set(-.179*b,-.247*b,-.042*b)
    return {az:-21-31*a+38*b*portrait,el:21+21*b+16*b*portrait,bank:-7-11*a+14*portrait*b,
      fill:.823+.037*b,exposure:1.086,tint:[.067,.113,.211]}
  }
  node.frame(0,0)
  return node
}
