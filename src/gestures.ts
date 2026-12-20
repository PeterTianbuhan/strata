import {MathUtils,Quaternion,Vector3} from 'three'
import {tau} from './parts'
import type {Orbit} from './camera'

interface Actions {
  live:Orbit
  target:Orbit
  progress:()=>number
  busy:()=>boolean
  wake:()=>void
  pause:()=>void
  takeOver:(catchMove?:boolean)=>boolean
  turntable:()=>void
  darken:()=>void
  scrub:(p:number)=>void
  activate:(x:number,y:number)=>void
  reset:()=>void
  focus:(x:number,y:number)=>void
  hover:(x:number,y:number)=>void
  ascend:()=>void
  hasParent:()=>boolean
}
type Drag={x:number,y:number,began:number,originY:number,progress:number,kind:'orbit'|'roll'|'slide'|'scrub'|'released',moved:boolean,caught:boolean}
export function gestures(canvas:HTMLCanvasElement,api:Actions){
  const pointers=new Map<number,Drag>()
  const {live,target}=api
  let lastWheel=-Infinity,reverse=0,backwards=0
  let horizontal=false
  let pair:{originY:number,x:number,y:number,span:number,angle:number,twist:boolean,
    start:number,mode:'wait'|'pinch'|'scrub'|'slide',progress:number}|null=null
  let pending=0,pointing=0,hoverX=0,hoverY=0
  const vector=new Vector3(),delta=new Quaternion()
  function spin(dx:number,dy:number) {
    // Drag in screen space. The two axes follow the camera across the poles
    // and a full circle comes back to exactly the starting orientation.
    const turn=tau/Math.max(320,Math.min(innerWidth*.81,innerHeight*1.37))
    vector.set(-dy,-dx,0)
    const angle=vector.length()*turn
    delta.setFromAxisAngle(vector.normalize(),angle)
    target.q.multiply(delta).normalize()
  }
  function roll(angle:number,x=innerWidth*.5,y=innerHeight*.5){
    if(api.busy())return
    api.takeOver()
    const px=(target.pan.x+.5)*innerWidth-x,py=(target.pan.y+.5)*innerHeight-y
    const sin=Math.sin(angle),cos=Math.cos(angle)
    target.pan.x+=((cos-1)*px-sin*py)/innerWidth
    target.pan.y+=(sin*px+(cos-1)*py)/innerHeight
    target.pan.clampScalar(-.83,.83)
    target.q.multiply(delta.setFromAxisAngle(vector.set(0,0,1),angle)).normalize()
    api.darken()
    api.wake()
  }
  function zoom(by:number,x=innerWidth*.5,y=innerHeight*.5){
    if(api.busy())return
    api.takeOver()
    const z=MathUtils.clamp(target.zoom*by,.65,4)
    const ratio=z/target.zoom
    target.pan.multiplyScalar(ratio)
    target.pan.x+=(x/innerWidth-.5)*(1-ratio)
    target.pan.y+=(y/innerHeight-.5)*(1-ratio)
    target.pan.clampScalar(-.83,.83)
    target.zoom=z
    api.darken()
    api.wake()
  }
  function slide(dx:number,dy:number){
    target.pan.x+=dx/innerWidth;target.pan.y+=dy/innerHeight
    target.pan.clampScalar(-.83,.83)
  }
  const reset=api.reset
  // Updating the centroid once per animation frame avoids interpreting the
  // first pointermove of a two-finger swipe as a pinch. Lock the gesture until
  // both fingers lift so a slight change of span cannot also open a part.
  function movePair(){
    cancelAnimationFrame(pending)
    pending=0
    if(!pair||pointers.size!==2||api.busy())return
    const [a,b]=pointers.values()
    const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5
    const dx=x-pair.x,dy=y-pair.y
    const span=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
    const angle=Math.atan2(b.y-a.y,b.x-a.x)
    const turn=Math.atan2(Math.sin(angle-pair.angle),Math.cos(angle-pair.angle))
    const twist=Math.abs(turn)*span*.5
    if(pair.mode==='wait'){
      const pinch=Math.abs(span-pair.span)
      if(Math.max(twist,pinch,Math.abs(dx),Math.abs(dy))<7)return
      if(Math.max(twist,pinch)>Math.max(Math.abs(dx),Math.abs(dy))*.95)pair.mode='pinch'
      else if(Math.abs(dx)>Math.abs(dy)*1.12)pair.mode='slide'
      else pair.mode='scrub'
    }
    if(pair.mode==='scrub')api.scrub(-dy/(innerHeight*.555))
    else {
      if(pair.mode==='pinch'){
        zoom(span/pair.span,pair.x,pair.y)
        if(pair.twist||Math.abs(turn)>.083){
          pair.twist=true
          roll(turn,pair.x,pair.y)
          pair.angle=angle
        }
      }
      slide(dx,dy)
    }
    pair.span=span;pair.x=x;pair.y=y
    api.wake()
  }
  // macOS Safari reports trackpad pinch events separately from wheel events.
  let safariScale=1,safariAngle=0
  for(const type of ['gesturestart','gesturechange','gestureend']){
    canvas.addEventListener(type,e=>{
      e.preventDefault()
      if(pointers.size||api.busy())return
      const g=e as Event & {scale:number,rotation?:number,clientX?:number,clientY?:number}
      if(type==='gesturestart'){safariScale=1;safariAngle=g.rotation??0}
      if(type!=='gesturechange'||!Number.isFinite(g.scale)||g.scale<=0)return
      zoom(g.scale/safariScale,g.clientX,g.clientY)
      if(g.rotation!==undefined&&Number.isFinite(g.rotation)){
        roll((g.rotation-safariAngle)*tau/360,g.clientX,g.clientY)
        safariAngle=g.rotation
      }
      safariScale=g.scale
    },{passive:false})
  }
  canvas.addEventListener('wheel',e=>{
    if(e.metaKey)return
    e.preventDefault()
    if(pointers.size)return
    if(e.ctrlKey||e.shiftKey||e.altKey){
      if(api.busy())return
      lastWheel=-Infinity
      const delta=e.deltaY||e.deltaX
      zoom(Math.exp(-delta*(e.ctrlKey?.011:.00165)),e.clientX,e.clientY)
      return
    }
    if(!e.deltaY&&!e.deltaX)return
    const time=performance.now(),fresh=time-lastWheel>200
    lastWheel=time
    // Lock the dominant trackpad axis for a gesture, including momentum.
    // A shallow diagonal should never both turn and open the assembly.
    if(fresh)horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.25
    const unit=e.deltaMode===1?19:e.deltaMode===2?innerHeight:1
    if(horizontal){
      if(!e.deltaX)return
      api.takeOver(true)
      api.pause()
      spin(MathUtils.clamp(-e.deltaX*unit,-335,335)*.6,0)
      api.darken();api.wake()
      return
    }
    if(api.busy()||!e.deltaY)return
    api.takeOver()
    const dy=MathUtils.clamp(e.deltaY*unit,-335,335)
    if(dy>0||fresh){reverse=0;backwards=0}
    const p=api.progress()
    if(p===0&&dy<0&&api.hasParent()){
      if(!backwards)backwards=time
      reverse-=dy
      if(fresh||reverse>170&&time-backwards>80){api.ascend();reverse=0;return}
    }
    api.darken()
    api.scrub(dy/1490)
  },{passive:false})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(pointers.size>=2||e.button>2)return
    api.darken()
    cancelAnimationFrame(pointing);pointing=0
    // Pressing the subject catches even the short move between scales.
    const stopped=api.takeOver(true)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{began:performance.now(),x:e.clientX,y:e.clientY,originY:e.clientY,
      kind:e.shiftKey?'scrub':e.ctrlKey?'roll':e.button!==0||e.altKey?'slide':'orbit',progress:api.progress(),moved:false,caught:stopped})
    if(pointers.size===2){
      const [a,b]=Array.from(pointers.values())
      a.moved=b.moved=true
      const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5
      pair={originY:y,x,y,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),
        angle:Math.atan2(b.y-a.y,b.x-a.x),twist:false,progress:api.progress(),start:performance.now(),mode:'wait'}
      api.pause()
      target.copy(live)
    }
  })
  canvas.addEventListener('pointermove',e=>{
    if(api.busy())return
    const start=pointers.get(e.pointerId)
    if(!start){
      if(e.pointerType==='mouse'&&!pointers.size){
        hoverX=e.clientX;hoverY=e.clientY
        if(!pointing)pointing=requestAnimationFrame(()=>{
          pointing=0
          if(!api.busy()&&!pointers.size)api.hover(hoverX,hoverY)
        })
      }
      return
    }
    if(start.kind==='released'&&!pair)return
    if(!start.moved){
      if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<(e.pointerType==='touch'?7:4))return
      start.moved=true
      api.pause()
      target.copy(live)
    }
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    start.x=e.clientX;start.y=e.clientY
    canvas.style.cursor='grabbing'
    if(pointers.size===2){
      if(!pending)pending=requestAnimationFrame(movePair)
      return
    }else if(start.kind==='scrub')api.scrub(-dy/(innerHeight*.62))
    else if(start.kind==='roll')roll(dx*tau/Math.max(320,innerWidth*.81))
    else if(start.kind==='slide') {
      slide(dx,dy)
    }else spin(dx,dy)
    api.wake()
  })
  function end(e:PointerEvent){
    const start=pointers.get(e.pointerId)
    if(!start)return
    if(pair)movePair()
    pointers.delete(e.pointerId)
    api.darken()
    if(pair){
      // A finger which trails the first release should never spin the scene.
      for(const drag of pointers.values())drag.kind='released'
      const ended=pair
      pair=null
      if(e.type==='pointerup'&&!api.busy()){
        if(ended.mode==='scrub'&&ended.progress===0&&ended.y>ended.originY+55&&api.hasParent())api.ascend()
        if(ended.mode==='wait'){
          const time=performance.now()-ended.start
          if(time<320)reset()
          else if(time>580)api.turntable()
        }
      }
    }else if(e.type==='pointerup'&&!api.busy()){
      const held=e.pointerType!=='mouse'&&performance.now()-start.began>480
      if(!start.moved&&(start.kind==='slide'||start.kind==='roll'||held))api.focus(e.clientX,e.clientY)
      else if(!start.moved&&!start.caught&&start.kind==='orbit')api.activate(e.clientX,e.clientY)
      else if(start.kind==='scrub'&&start.progress===0&&
        e.clientY>start.originY+55&&api.hasParent())api.ascend()
    }
    if(!pointers.size)api.wake()
  }
  canvas.addEventListener('pointerup',end)
  canvas.addEventListener('pointercancel',end)
  canvas.addEventListener('lostpointercapture',end)
  canvas.addEventListener('pointerleave',()=>{
    cancelAnimationFrame(pointing);pointing=0
    if(!pointers.size)api.darken()
  })
  return {pressed:()=>pointers.size>0,zoom,reset,roll,spin}
}
