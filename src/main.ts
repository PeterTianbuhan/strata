import {Euler,Quaternion,Vector3} from 'three'
import {Orbit} from './camera'
import {gestures} from './gestures'
import {Director} from './director'
import {card} from './card'
import {terra} from './terra'
import {clamp,lerp,smooth,tau} from './parts'
import type {Study} from './model'

const canvas=document.querySelector('canvas')!
const director=new Director(canvas,terra(card()))
const {studio}=director
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const orbit=new Orbit(),aim=new Orbit()
const viewpoints=new Map<Study,Orbit>()
let p=0,target=0,hover=0,lastHover=0
let raf=0,last=0,turning=false
let cross:{branch:Study,step:number,sign:number,from:Orbit,to:Orbit}|null=null
let glide:{from:number,to:number,step:number}|null=null
let exporting=false
let spin:{origin:Orbit,seconds:number}|null=null
const spinAxis=new Vector3(0,1,.185).normalize()
const arc=new Quaternion()
function turntable(){
  if(cross)return
  if(spin){takeOver();return}
  glide=null
  target=p;turning=false
  aim.copy(orbit)
  spin={origin:orbit.clone(),seconds:0}
  darken()
  wake()
}
function takeOver(){
  if(!spin)return false
  spin=null
  aim.copy(orbit)
  wake()
  return true
}
let settle=0,polish=0
function cancelPolish(){
  clearTimeout(settle)
  cancelAnimationFrame(polish)
}
function stillFrame(){
  if(cross)director.bridge(cross.branch,smooth(0,1,cross.step),cross.from,cross.to)
  else director.draw(p,orbit)
}
function refine(){
  cancelPolish()
  let i=0
  function add(){
    if(exporting||raf||input.pressed()||document.hidden)return
    studio.sample(i++,stillFrame)
    if(i<9)polish=requestAnimationFrame(add)
  }
  settle=window.setTimeout(add,98)
}

function syncURL(){
  const id=director.current.id
  if(input.pressed()){canvas.dataset.ready='moving';return}
  const suffix=[id,Math.round(p*10000)/10000].join('/')+orbit.url()
  if(location.hash!=='#'+suffix) history.replaceState(null,'','#'+suffix)
  document.title=director.current.title+' · Strata'
  canvas.dataset.node=id
  canvas.dataset.progress=p.toFixed(4)
  canvas.dataset.ready='yes'
  refine()
}
function resize(){
  const density=Math.min(devicePixelRatio,Math.sqrt(4200000/(innerWidth*innerHeight)))
  const oldAspect=studio.camera.aspect
  studio.resize(Math.round(innerWidth*density),Math.round(innerHeight*density))
  if(Math.abs(oldAspect-studio.camera.aspect)>.001)director.select(director.current)
  stillFrame()
  refine()
}
function fromURL(){
  const [id,pos,angle]=location.hash.slice(1).split('/')
  cross=glide=spin=null
  if(raf)cancelAnimationFrame(raf)
  raf=hover=0
  turning=false
  viewpoints.clear()
  orbit.copy(Orbit.fromUrl(angle))
  aim.copy(orbit)
  director.select(director.catalog.get(id)??director.catalog.get('card')!)
  p=target=clamp(Number(pos)||0)
  resize()
  syncURL()
}
function wake(){
  cancelPolish()
  canvas.dataset.ready='moving'
  if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
}
function tick(time:number) {
  raf=0
  const dt=Math.min(.055,Math.max(.001,(time-last)*.001))
  last=time
  const blend=1-Math.exp(-dt*13)
  if(time-lastHover>740)hover=0
  director.spotGain=lerp(director.spotGain,hover,blend)
  if(director.spotGain<.002)director.spotGain=0
  if(spin){
    const s=spin.seconds+=dt
    const phase=(s<1.2?s*s/2.4:s-.6)/22
    arc.setFromAxisAngle(spinAxis,tau*(phase%1))
    orbit.q.copy(spin.origin.q).multiply(arc).normalize()
    aim.copy(orbit)
    director.draw(p,orbit)
  }else if(cross){
    cross.step=clamp(cross.step+cross.sign*dt/(reduced.matches?.01:cross.branch.lens?1.95:1.16))
    if(cross.step>0&&cross.step<1) stillFrame()
    else {
      if(cross.step===1) director.select(cross.branch)
      p=target=1-cross.step
      orbit.copy(cross.step===1?cross.to:cross.from)
      aim.copy(orbit)
      cross=null
      director.draw(p,orbit)
    }
  } else {
    if(glide){
      glide.step=clamp(glide.step+dt/(reduced.matches?.01:1.93*Math.max(.32,Math.abs(glide.to-glide.from))))
      p=lerp(glide.from,glide.to,smooth(0,1,glide.step))
      if(glide.step===1)glide=null
    }else p=lerp(p,target,input.pressed()?.72:blend)
    turning=orbit.blendTo(aim,input.pressed()||reduced.matches?1:1-Math.exp(-dt*17))
    if(Math.abs(p-target)<.00035&&!glide) p=target
    director.draw(p,orbit)
  }
  if(spin||cross||glide||turning||p!==target||director.spotGain||hover){
    canvas.dataset.ready='moving'
    raf=requestAnimationFrame(tick)
  } else syncURL()
}
function darken(){
  hover=0
  canvas.style.cursor=''
}
function glideTo(to:number){
  if(cross)return
  darken()
  target=to
  glide={from:p,to,step:0}
  wake()
}
function enter(branch:Study){
  if(cross||!director.current.branches.includes(branch))return
  darken()
  glide=null
  turning=false
  viewpoints.set(director.current,orbit.clone())
  cross={branch,step:0,sign:1,from:orbit.clone(),to:new Orbit()}
  wake()
}
function ascend(){
  darken()
  if(cross){cross.sign=-1;return}
  const child=director.current,parent=director.parents.get(child)
  if(!parent){glideTo(0);return}
  if(p>.001){glideTo(0);return}
  glide=null
  director.select(parent)
  turning=false
  cross={branch:child,step:1,sign:-1,from:viewpoints.get(parent)??new Orbit(),to:orbit.clone()}
  wake()
}
function activate(x:number,y:number){
  if(cross)return
  if(p<.999){glideTo(1);return}
  const hit=director.hit(x,y,true)
  if(hit)enter(hit)
  else glideTo(0)
}
const input=gestures(canvas,{
  live:orbit,target:aim,progress:()=>p,busy:()=>!!cross,
  wake,darken,ascend,activate,takeOver,turntable,
  hasParent:()=>director.current!==director.root,
  pause(){glide=null;target=p},
  scrub(delta){
    if(glide){target=p;glide=null}
    target=clamp(target+delta)
    wake()
  },
  hover(x,y){
    if(spin||p!==1||glide||turning)return
    if(director.hit(x,y)){
      canvas.style.cursor='pointer'
      lastHover=performance.now()
      hover=1;wake()
    }else darken()
  }
})
async function save(){
  if(exporting)return
  cancelPolish()
  exporting=true
  const long=Math.max(innerWidth,innerHeight)
  const scale=3840/long
  const name='Strata-'+director.current.id+'-'+Math.round(p*10000)+'.png'
  const gain=director.spotGain
  try {
    director.spotGain=0
    studio.resize(Math.round(innerWidth*scale),Math.round(innerHeight*scale))
    for(let i=0;i<16;i++)studio.sample(i,stillFrame)
    canvas.toBlob(file=>{
      if(!file)return
      const a=document.createElement('a')
      a.download=name
      a.href=URL.createObjectURL(file)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    })
  } finally {
    director.spotGain=gain
    resize()
    exporting=false
  }
}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.key.toLowerCase()
  if(key==='t'){
    if(!e.repeat)turntable()
    e.preventDefault();return
  }
  if(spin&&key!=='p'&&key!=='f'){
    takeOver()
    if(key==='escape'||e.code==='Space'){e.preventDefault();return}
  }
  if(e.key==='Escape'||e.key==='Backspace')ascend()
  else if(e.code==='Space'){
    if(glide){target=p;glide=null}
    else glideTo(p===1?0:1)
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    if(e.key==='ArrowUp'&&p===0&&!e.repeat)ascend()
    else if(!cross){glide=null;target=clamp(target+(e.key==='ArrowUp'?-.09:.09));wake()}
  }else if(e.key==='Home'||e.key==='End')glideTo(e.key==='Home'?0:1)
  else if((key==='q'||key==='e')&&!cross)input.roll((key==='q'?-1:1)*tau/48)
  else if((key==='arrowleft'||key==='arrowright')&&!cross){
    input.spin(Math.max(320,Math.min(innerWidth*.81,innerHeight*1.37))*(key==='arrowleft'?-1:1)/48,0)
    darken(); wake()
  }
  else if(e.key.toLowerCase()==='r'&&!cross)input.reset()
  else if(e.key==='+'||e.key==='=')input.zoom(1.18)
  else if(e.key==='-'||e.key==='_')input.zoom(1/1.18)
  else if(e.key.toLowerCase()==='p'&&!e.repeat)void save()
  else if(e.key.toLowerCase()==='f'&&!e.repeat){
    if(document.fullscreenElement)void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.()
  }else if(e.key.match(/^[1-9]$/)&&p===1){
    const child=director.current.branches[Number(e.key)-1]
    if(child)enter(child)
  }else return
  e.preventDefault()
})
addEventListener('resize',resize)
addEventListener('hashchange',fromURL)
canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
canvas.addEventListener('webglcontextrestored',()=>location.reload())
fromURL()

// Deterministic access for contact sheets in the local development build only.
let inspection=stillFrame
if(import.meta.env.DEV)Object.assign(window,{studio,director,draw:(n:number,route:string,next?:string)=>{
  const [id,params]=route.split('@')
  if(raf)cancelAnimationFrame(raf)
  raf=0
  glide=cross=spin=null
  const dest=director.catalog.get(id)!
  if(director.current!==dest)director.select(dest)
  p=target=n;director.spotGain=hover=0
  const test=new Orbit()
  if(params){
    const [az=0,el=0,bank=0,zoom=1,x=0,y=0]=params.split(',').map(Number)
    const rad=Math.PI/180
    test.q.setFromEuler(new Euler(el*rad,az*rad,bank*rad,'YXZ'))
    test.zoom=zoom;test.pan.set(x,y)
  }
  inspection=next?()=>director.bridge(director.catalog.get(next)!,n,test):()=>director.draw(n,test)
  inspection()
  canvas.dataset.ready='yes'
  cancelPolish()
},expose:(n:number)=>{for(let i=0;i<n;i++)studio.sample(i,inspection)}})
