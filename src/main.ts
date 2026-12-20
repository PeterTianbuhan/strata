import {Euler,Quaternion,Vector3} from 'three'
import {Orbit} from './camera'
import {Revolution,Score,project,type State} from './score'
import {gestures} from './gestures'
import {printView,printWithView} from './print'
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
type Move=NonNullable<State['passage']>&{held:boolean,edit?:{from:Orbit,to:Orbit}}
let cross:Move|null=null
const score=new Score(director.root,true)
const feature=new Score(director.root)
const revolution=new Revolution(director.catalog.get('card')!,()=>director.aspect)
type Reel=Score|Revolution
const reels:Record<string,Reel>={film:feature,tour:score,orbit:revolution}
let screening:{reel:Reel,clock:number,lead:number,playing:boolean,from:State}|null=null
let glide:{from:number,to:number,step:number}|null=null
let exporting=false
let spin:{origin:Orbit,seconds:number}|null=null
const spinAxis=new Vector3(0,1,.185).normalize()
const arc=new Quaternion()
// The cursor should not remain in the middle of an unattended screening.
let idle=0,quietWindow=false
const hidesCursor=()=>quietWindow||!!screening?.playing||!!spin||!!document.fullscreenElement
function revealPointer(){
  canvas.classList.remove('quiet')
  clearTimeout(idle)
  if(!hidesCursor())return
  idle=window.setTimeout(()=>{
    if(hidesCursor()&&!input.pressed())canvas.classList.add('quiet')
  },1500)
}
for(const action of ['pointerdown','pointerup','pointermove','wheel'])
  canvas.addEventListener(action,revealPointer,{passive:true})
document.addEventListener('fullscreenchange',()=>{
  quietWindow=false
  revealPointer()
})
async function toggleFullscreen(){
  // A browser may expose the API but reject the local file at request time.
  // Keep a clean viewing window in that case. Another F reveals the cursor.
  if(quietWindow){
    quietWindow=false
    revealPointer()
    return
  }
  try{
    if(document.fullscreenElement){
      await document.exitFullscreen()
      return
    }
    if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
      await document.documentElement.requestFullscreen()
      return
    }
  }catch{
    if(document.fullscreenElement)return
  }
  quietWindow=true
  revealPointer()
}
function turntable(){
  if(spin){takeOver();return}
  takeOver(true)
  glide=null
  target=p;turning=false
  aim.copy(orbit)
  spin={origin:orbit.clone(),seconds:0}
  revealPointer()
  darken()
  wake()
}
function takeOver(catchMove=false){
  const caught=catchMove&&!!cross&&!cross.held
  if(caught)cross!.held=true
  if(cross)cross.edit=undefined
  // A stationary press can turn into a long-press pivot. Freeze an
  // ordinary opening at pointer-down too, so that surface cannot slip away.
  const stopped=catchMove&&!!glide
  if(stopped){glide=null;target=p}
  if(!spin&&!screening&&!caught&&!stopped)return false
  spin=screening=null
  revealPointer()
  aim.copy(orbit)
  wake()
  return true
}
let settle=0,polish=0
function cancelPolish(){
  clearTimeout(settle)
  cancelAnimationFrame(polish)
}
function offset(base:Orbit){
  if(!orbit.custom)return base
  const result=base.clone()
  result.q.multiply(orbit.q).normalize()
  result.zoom=Math.min(4,Math.max(.65,result.zoom*orbit.zoom))
  result.pan.multiplyScalar(orbit.zoom).add(orbit.pan).clampScalar(-.83,.83)
  return result
}
// Bake the live drag into both endpoints before refocusing, so interruption,
// reversing the move and restoring a bookmark all use the same two poses.
function editPassage(x?:number,y?:number){
  if(!cross)return
  cross.from=offset(cross.from).clone()
  cross.to=offset(cross.to).clone()
  orbit.copy(new Orbit());aim.copy(orbit)
  if(x==null||y==null)cross.edit={from:new Orbit(),to:new Orbit()}
  else {
    const {branch,step}=cross
    const point=director.passageAnchor(x,y,branch,smooth(0,1,step))
    const from=cross.from.clone(),to=cross.to.clone()
    from.follow(point?.from);to.follow(point?.to)
    cross.edit={from,to}
  }
  darken();wake()
}
function currentShot():State {
  return cross?{node:director.current,progress:1,orbit:new Orbit(),passage:{
    branch:cross.branch,step:cross.step,sign:cross.sign,from:offset(cross.from),to:offset(cross.to)
  }}:{node:director.current,progress:p,orbit:orbit.clone()}
}
function stillFrame(){
  if(cross)director.bridge(cross.branch,smooth(0,1,cross.step),offset(cross.from),offset(cross.to))
  else director.draw(p,orbit)
}
function adopt(state:State){
  if(director.current!==state.node)director.select(state.node)
  p=target=state.progress
  orbit.copy(state.orbit);aim.copy(orbit)
  cross=state.passage?{...state.passage,held:true}:null
  glide=null;turning=false
}
function play(start?:Reel){
  if(spin)takeOver()
  if(start){
    director.restoreSites()
    const from=start.sample(0)
    viewpoints.clear()
    adopt(from)
    screening={clock:0,reel:start,lead:1,playing:true,from}
  }else if(screening){
    screening.playing=!screening.playing
  }else{
    glide=null
    turning=false
    target=p
    aim.copy(orbit)
    if(cross)cross.held=true
    screening={reel:score,clock:score.locate(director.current,p,cross),lead:0,playing:true,from:currentShot()}
  }
  revealPointer()
  darken()
  director.spotGain=0
  wake()
}
function advance(dt:number){
  if(!screening)return
  const show=screening
  if(show.lead<1){
    show.lead=clamp(show.lead+dt/1.36)
    const f=smooth(0,1,show.lead)
    const start=show.from,goal=show.reel.sample(show.clock)
    const mix=(a:Orbit,b:Orbit)=>{
      const o=a.clone()
      o.blendTo(b,f)
      return o
    }
    if(start.passage&&goal.passage){
      adopt({...start,passage:{...start.passage,from:mix(start.passage.from,goal.passage.from),to:mix(start.passage.to,goal.passage.to)}})
    }else if(!start.passage&&!goal.passage)adopt({...start,orbit:mix(start.orbit,goal.orbit)})
  }else {
    show.clock=(show.clock+dt)%show.reel.length
    adopt(show.reel.sample(show.clock))
  }
  stillFrame()
}
function finishMove(){
  if(!cross)return
  const entry=cross.step===1
  const parent=offset(cross.from).clone()
  for(const point of parent.anchors.keys())delete point.release
  const final=entry?offset(cross.to):parent
  if(entry){
    viewpoints.set(director.current,parent)
    director.select(cross.branch)
  }
  p=target=entry?0:1
  orbit.copy(final);aim.copy(orbit)
  cross=null;turning=false
}
function moveView(branch:Study,step:number,sign:number,from:Orbit,to:Orbit){
  cross={branch,step,sign,from,to,held:false}
  orbit.copy(new Orbit());aim.copy(orbit)
  p=target=1
  wake()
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

function viewRoute(){
  const id=director.current.id
  const number=(v:number)=>Math.round(v*10000)/10000
  const suffix=cross?[id+'~'+cross.branch.id,number(cross.step),offset(cross.from).url().slice(1),
      offset(cross.to).url().slice(1),cross.sign].join('/'):[id,number(p)].join('/')+orbit.url()
  return suffix+director.sitesURL()
}
function syncURL(){
  const id=director.current.id
  if(input.pressed()){canvas.dataset.ready='moving';return}
  const address='#'+viewRoute()
  if(location.hash!==address) history.replaceState(null,'',address)
  document.title=director.current.title+' · Strata'
  canvas.dataset.node=cross?id+'~'+cross.branch.id:id
  canvas.dataset.progress=(cross?cross.step:p).toFixed(4)
  canvas.dataset.ready='yes'
  refine()
}
function resize(){
  const density=Math.min(devicePixelRatio,Math.sqrt(4200000/(innerWidth*innerHeight)))
  const oldAspect=studio.camera.aspect
  studio.resize(Math.round(innerWidth*density),Math.round(innerHeight*density))
  if(Math.abs(oldAspect-studio.camera.aspect)>.001)director.select(director.current)
  if(screening?.playing&&screening.reel===revolution)adopt(revolution.sample(screening.clock))
  stillFrame()
  refine()
}
function fromURL(){
  const [route,sites]=location.hash.slice(1).split('?')
  const [path,pos,angle,arrival,sign]=route.split('/')
  const [id,next]=path.split('~')
  const reel=Object.hasOwn(reels,id)?reels[id]:null
  director.restoreSites(reel?'':sites)
  cross=glide=spin=screening=null
  if(raf)cancelAnimationFrame(raf)
  raf=hover=0
  turning=false
  viewpoints.clear()
  orbit.copy(Orbit.fromUrl(angle))
  aim.copy(orbit)
  director.select(director.catalog.get(id)??director.catalog.get('card')!)
  p=target=clamp(Number(pos)||0)
  const branch=director.current.branches.find(s=>s.id===next)
  if(branch){
    cross={branch,step:p,from:orbit.clone(),to:Orbit.fromUrl(arrival),sign:sign==='-1'?-1:1,held:true}
    p=target=1;orbit.copy(new Orbit());aim.copy(orbit)
  }
  if(reel){
    const from=reel.sample(0)
    adopt(from)
    screening={clock:0,reel,lead:1,playing:true,from}
    resize()
    revealPointer()
    wake();return
  }
  revealPointer()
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
  if(screening?.playing)advance(dt)
  else if(spin){
    const s=spin.seconds+=dt
    const phase=(s<1.2?s*s/2.4:s-.6)/22
    arc.setFromAxisAngle(spinAxis,tau*(phase%1))
    orbit.q.copy(spin.origin.q).multiply(arc).normalize()
    aim.copy(orbit)
    stillFrame()
  }else if(cross&&!cross.held){
    cross.step=clamp(cross.step+cross.sign*dt/(reduced.matches?.01:cross.branch.lens?1.95:1.16))
    if(cross.step>0&&cross.step<1) stillFrame()
    else {
      finishMove()
      stillFrame()
    }
  } else {
    if(glide){
      glide.step=clamp(glide.step+dt/(reduced.matches?.01:1.93*Math.max(.32,Math.abs(glide.to-glide.from))))
      p=lerp(glide.from,glide.to,smooth(0,1,glide.step))
      if(glide.step===1)glide=null
    }else p=lerp(p,target,input.pressed()?.72:blend)
    const fade=input.pressed()||reduced.matches?1:1-Math.exp(-dt*17)
    turning=orbit.blendTo(aim,fade)
    if(cross?.edit){
      const leaving=cross.from.blendTo(cross.edit.from,fade)
      const arriving=cross.to.blendTo(cross.edit.to,fade)
      if(leaving||arriving)turning=true
      else cross.edit=undefined
    }
    if(Math.abs(p-target)<.00035&&!glide) p=target
    stillFrame()
  }
  if(screening?.playing||spin||(cross&&!cross.held)||glide||turning||p!==target||director.spotGain||hover){
    canvas.dataset.ready='moving'
    raf=requestAnimationFrame(tick)
  } else syncURL()
}
function darken(){
  hover=0
  canvas.style.cursor=''
}
function glideTo(to:number){
  if(cross){cross.sign=to===1?1:-1;cross.held=false;wake();return}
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
  moveView(branch,0,1,orbit.clone(),new Orbit())
}
function ascend(){
  darken()
  if(cross){cross.sign=-1;cross.held=false;wake();return}
  const child=director.current,parent=director.parents.get(child)
  if(!parent){glideTo(0);return}
  if(p>.001){glideTo(0);return}
  glide=null
  director.select(parent)
  turning=false
  moveView(child,1,-1,viewpoints.get(parent)??new Orbit(),orbit.clone())
}
function activate(x:number,y:number){
  if(cross){cross.held=false;wake();return}
  if(p<.999){glideTo(1);return}
  const hit=director.hit(x,y,true)
  if(hit)enter(hit)
  else glideTo(0)
}
function scrub(delta:number){
  if(cross?.held){
    cross.step=clamp(cross.step+delta)
    if(delta)cross.sign=Math.sign(delta)
    if(cross.step===0||cross.step===1)finishMove()
  }else if(!cross){
    if(glide){target=p;glide=null}
    target=clamp(target+delta)
  }
  wake()
}
const input=gestures(canvas,{
  live:orbit,target:aim,progress:()=>cross?.step??p,busy:()=>!!cross&&!cross.held,
  wake,darken,ascend,activate,takeOver,turntable,
  hasParent:()=>director.current!==director.root,
  pause(){glide=null;target=p},
  reset(){
    if(cross){editPassage();return}
    aim.copy(new Orbit());darken();wake()
  },
  focus(x,y){
    if(cross){editPassage(x,y);return}
    glide=null;target=p
    aim.copy(orbit).follow(director.anchor(x,y))
    darken()
    wake()
  },
  scrub,
  hover(x,y){
    if(screening||cross||spin||p!==1||glide||turning)return
    if(director.hit(x,y)){
      canvas.style.cursor='pointer'
      lastHover=performance.now()
      hover=1;wake()
    }else darken()
  }
})
canvas.addEventListener('dragover',e=>{
  if(!e.dataTransfer?.types.includes('Files'))return
  e.preventDefault()
  e.dataTransfer.dropEffect='copy'
})
canvas.addEventListener('drop',async e=>{
  e.preventDefault()
  const file=e.dataTransfer?.files[0]
  if(!file||exporting||input.pressed())return
  const route=await printView(file).catch(()=>undefined)
  if(!route)return
  const [root,child]=route.split('/')[0].split('~')
  const part=director.catalog.get(root)
  if(!part||child&&!part.branches.some(b=>b.id===child))return
  if(location.hash!=='#'+route)history.pushState(null,'','#'+route)
  fromURL()
})
async function save(){
  if(exporting)return
  cancelPolish()
  exporting=true
  const long=Math.max(innerWidth,innerHeight)
  const scale=3840/long
  const piece=director.current.id+(cross?'-'+cross.branch.id:'')
  const name='Strata-'+piece+'-'+Math.round((cross?.step??p)*10000)+'.png'
  const pose=viewRoute()
  const gain=director.spotGain
  try {
    director.spotGain=0
    studio.resize(Math.round(innerWidth*scale),Math.round(innerHeight*scale))
    studio.expose(16,stillFrame)
    canvas.toBlob(file=>{
      if(!file)return
      const a=document.createElement('a')
      a.download=name
      a.href=URL.createObjectURL(printWithView(file,pose))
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
  if(key==='a'||(screening&&e.code==='Space')){
    if(!e.repeat)play(key==='a'&&e.shiftKey?feature:undefined)
    e.preventDefault();return
  }
  if(screening&&key!=='p'&&key!=='f'){
    takeOver()
    if(key==='escape'){e.preventDefault();return}
  }
  if(key==='t'){
    if(!e.repeat){if(e.shiftKey)play(revolution);else turntable()}
    e.preventDefault();return
  }
  if(spin&&key!=='p'&&key!=='f'){
    takeOver()
    if(key==='escape'||e.code==='Space'){e.preventDefault();return}
  }
  if(e.key==='Escape'||e.key==='Backspace')ascend()
  else if(e.code==='Space'){
    if(cross){cross.held=!cross.held;wake()}
    else if(glide){target=p;glide=null}
    else glideTo(p===1?0:1)
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    if(e.key==='ArrowUp'&&p===0&&!e.repeat)ascend()
    else scrub(e.key==='ArrowUp'?-.09:.09)
  }else if(e.key==='Home'||e.key==='End')glideTo(e.key==='Home'?0:1)
  else if((key==='q'||key==='e')&&(!cross||cross.held))input.roll((key==='q'?-1:1)*tau/48)
  else if((key==='arrowleft'||key==='arrowright')&&(!cross||cross.held)){
    input.spin(Math.max(320,Math.min(innerWidth*.81,innerHeight*1.37))*(key==='arrowleft'?-1:1)/48,0)
    darken(); wake()
  }
  else if(e.key.toLowerCase()==='r'&&(!cross||cross.held))input.reset()
  else if(e.key==='+'||e.key==='=')input.zoom(1.18)
  else if(e.key==='-'||e.key==='_')input.zoom(1/1.18)
  else if(e.key.toLowerCase()==='p'&&!e.repeat)void save()
  else if(key==='f'&&!e.repeat)void toggleFullscreen()
  else if(e.key.match(/^[1-9]$/)&&p===1){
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
if(import.meta.env.DEV||import.meta.env.MODE==='capture')Object.assign(window,{studio,director,feature,score,revolution,printWithView,
  frameAt:(time:number,n:number,shutter:number,long:boolean|'orbit'=false)=>{
    const reel=long==='orbit'?revolution:long?score:feature
    for(let i=0;i<n;i++){
      const phase=((i+.5)/n-.5)*shutter
      const state=reel.sample(time+phase)
      studio.sample(i,()=>project(director,state))
    }
  },
  drawTime:(time:number,long:boolean|'orbit'=false)=>{
    if(raf)cancelAnimationFrame(raf)
    raf=0
    glide=cross=spin=screening=null
    const reel=long==='orbit'?revolution:long?score:feature
    const state=reel.sample(time)
    cancelPolish()
    director.spotGain=hover=0
    inspection=()=>project(director,state)
    inspection()
    canvas.dataset.ready='yes'
  },draw:(n:number,route:string,next?:string)=>{
  const [id,params]=route.split('@')
  if(raf)cancelAnimationFrame(raf)
  raf=0
  glide=cross=spin=screening=null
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
},expose:(n:number)=>studio.expose(n,inspection)})
