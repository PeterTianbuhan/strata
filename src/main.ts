import {Director} from './director'
import {card} from './card'
import {clamp,lerp,smooth} from './parts'
import type {Study} from './model'

const canvas=document.querySelector('canvas')!
const director=new Director(canvas,card())
const {studio}=director
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let p=0,target=0,yaw=0,yawTarget=0,hover=0,lastHover=0
let raf=0,last=0,lastWheel=0
let cross:{branch:Study,step:number,sign:number}|null=null
let glide:{from:number,to:number,step:number}|null=null
let pressed:{x:number,y:number,p:number,yaw:number,axis?:'x'|'y',id:number}|null=null
let exporting=false

function syncURL(){
  const id=director.current.id
  const suffix=[id,Math.round(p*10000)/10000].join('/')
  if(location.hash!=='#'+suffix) history.replaceState(null,'','#'+suffix)
  document.title=director.current.title+' · Strata'
  canvas.dataset.node=id
  canvas.dataset.progress=p.toFixed(4)
  canvas.dataset.ready='yes'
}
function resize(){
  const density=Math.min(devicePixelRatio,Math.sqrt(4200000/(innerWidth*innerHeight)))
  studio.resize(Math.round(innerWidth*density),Math.round(innerHeight*density))
  if(cross)director.bridge(cross.branch,smooth(0,1,cross.step))
  else director.draw(p,yaw)
}
function fromURL(){
  const [id,pos]=location.hash.slice(1).split('/')
  cross=glide=null
  yaw=yawTarget=hover=0
  director.select(director.catalog.get(id)??director.root)
  p=target=clamp(Number(pos)||0)
  resize()
  syncURL()
}
function wake(){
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
  if(cross){
    cross.step=clamp(cross.step+cross.sign*dt/(reduced.matches?.01:1.12))
    if(cross.step>0&&cross.step<1) director.bridge(cross.branch,smooth(0,1,cross.step))
    else {
      if(cross.step===1) director.select(cross.branch)
      p=target=1-cross.step
      cross=null
      director.draw(p)
    }
  } else {
    if(glide){
      glide.step=clamp(glide.step+dt/(reduced.matches?.01:1.93*Math.max(.32,Math.abs(glide.to-glide.from))))
      p=lerp(glide.from,glide.to,smooth(0,1,glide.step))
      if(glide.step===1)glide=null
    }else p=lerp(p,target,pressed?.64:blend)
    yaw=lerp(yaw,yawTarget,blend)
    if(Math.abs(yaw-yawTarget)<.015) yaw=yawTarget
    if(Math.abs(p-target)<.00035&&!glide) p=target
    director.draw(p,yaw)
  }
  if(cross||glide||yaw!==yawTarget||p!==target||director.spotGain||hover){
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
  yawTarget=0
  target=to
  glide={from:p,to,step:0}
  wake()
}
function enter(branch:Study){
  if(cross||!director.current.branches.includes(branch))return
  darken()
  glide=null
  yaw=yawTarget=0
  cross={branch,step:0,sign:1}
  wake()
}
function ascend(){
  darken()
  if(cross){cross.sign=-1;return}
  const child=director.current,parent=director.parents.get(child)
  if(!parent){glideTo(0);return}
  if(p>.001||yaw!==0){glideTo(0);return}
  glide=null
  director.select(parent)
  cross={branch:child,step:1,sign:-1}
  wake()
}
function activate(x:number,y:number){
  if(cross)return
  if(p<.999){glideTo(1);return}
  const hit=director.hit(x,y)
  if(hit)enter(hit)
  else glideTo(0)
}
canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  e.preventDefault()
  const fresh=performance.now()-lastWheel>210
  lastWheel=performance.now()
  if(cross||pressed||!e.deltaY)return
  let dy=e.deltaY*(e.deltaMode===1?19:e.deltaMode===2?innerHeight:1)
  if(p===0&&dy<0&&fresh&&director.current!==director.root){ascend();return}
  dy=Math.sign(dy)*Math.min(335,Math.abs(dy))
  darken()
  if(glide){target=p;glide=null}
  target=clamp(target+dy/1490)
  yawTarget=0
  wake()
},{passive:false})
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||cross)return
  pressed={x:e.clientX,y:e.clientY,p,yaw,id:e.pointerId}
  canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
  if(cross)return
  if(pressed&&pressed.id===e.pointerId){
    const dx=e.clientX-pressed.x,dy=e.clientY-pressed.y
    if(!pressed.axis){
      if(Math.hypot(dx,dy)<6)return
      pressed.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
    }
    darken()
    glide=null
    if(pressed.axis==='y')target=clamp(pressed.p-dy/(innerHeight*.62))
    else yawTarget=Math.min(33,Math.max(-33,pressed.yaw-dx/innerWidth*78))
    canvas.style.cursor='grabbing'
    wake()
    return
  }
  if(e.pointerType==='mouse'&&p===1&&!glide){
    if(director.hit(e.clientX,e.clientY)){
      canvas.style.cursor='pointer'
      lastHover=performance.now()
      hover=1;wake()
    }else darken()
  }
})
canvas.addEventListener('pointerup',e=>{
  if(!pressed||e.pointerId!==pressed.id)return
  const start=pressed
  pressed=null
  darken()
  if(!start.axis)activate(e.clientX,e.clientY)
  else if(start.axis==='y'&&start.p===0&&e.clientY>start.y+55)ascend()
  else {yawTarget=0;wake()}
})
canvas.addEventListener('pointerleave',darken)
canvas.addEventListener('pointercancel',()=>{pressed=null;yawTarget=0;darken();wake()})
async function save(){
  if(exporting)return
  exporting=true
  const long=Math.max(innerWidth,innerHeight)
  const scale=3840/long
  const name='Strata-'+director.current.id+'-'+Math.round(p*10000)+'.png'
  const gain=director.spotGain
  try {
    director.spotGain=0
    studio.resize(Math.round(innerWidth*scale),Math.round(innerHeight*scale))
    if(cross)director.bridge(cross.branch,smooth(0,1,cross.step))
    else director.draw(p,yaw)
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
  if(e.key==='Escape'||e.key==='Backspace')ascend()
  else if(e.code==='Space'){
    if(glide){target=p;glide=null}
    else glideTo(p===1?0:1)
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    if(e.key==='ArrowUp'&&p===0&&!e.repeat)ascend()
    else if(!cross){glide=null;target=clamp(target+(e.key==='ArrowUp'?-.09:.09));wake()}
  }else if(e.key==='Home'||e.key==='End')glideTo(e.key==='Home'?0:1)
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
if(import.meta.env.DEV)Object.assign(window,{studio,director,draw:(n:number,id:string,next?:string)=>{
  if(raf)cancelAnimationFrame(raf)
  raf=0
  glide=cross=null
  const dest=director.catalog.get(id)!
  if(director.current!==dest)director.select(dest)
  p=target=n;director.spotGain=hover=0
  if(next)director.bridge(director.catalog.get(next)!,n)
  else director.draw(p)
  syncURL()
}})
