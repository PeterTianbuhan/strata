import {MathUtils,Quaternion,Vector3} from 'three'
import {tau} from './parts'
import {Orbit} from './camera'

interface Actions {
  live:Orbit
  target:Orbit
  progress:()=>number
  busy:()=>boolean
  wake:()=>void
  pause:()=>void
  darken:()=>void
  scrub:(p:number)=>void
  activate:(x:number,y:number)=>void
  hover:(x:number,y:number)=>void
  ascend:()=>void
  hasParent:()=>boolean
}
type Drag={x:number,y:number,originX:number,originY:number,progress:number,kind:'orbit'|'slide'|'scrub',moved:boolean}
export function gestures(canvas:HTMLCanvasElement,api:Actions){
  const pointers=new Map<number,Drag>()
  const {live,target}=api
  let lastWheel=0,reverse=0,backwards=0,pinch=0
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
  function zoom(by:number,x=innerWidth*.5,y=innerHeight*.5){
    if(api.busy())return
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
  canvas.addEventListener('wheel',e=>{
    if(e.metaKey)return
    e.preventDefault()
    if(api.busy()||pointers.size)return
    if(e.ctrlKey||e.shiftKey||e.altKey){
      const delta=e.deltaY||e.deltaX
      zoom(Math.exp(-delta*(e.ctrlKey?.011:.00165)),e.clientX,e.clientY)
      return
    }
    if(!e.deltaY)return
    const time=performance.now(),fresh=time-lastWheel>200
    lastWheel=time
    let dy=e.deltaY*(e.deltaMode===1?19:e.deltaMode===2?innerHeight:1)
    dy=Math.sign(dy)*Math.min(335,Math.abs(dy))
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
    if(api.busy()||pointers.size>=2||e.button>2)return
    api.darken()
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,
      kind:e.shiftKey?'scrub':e.button!==0||e.altKey?'slide':'orbit',progress:api.progress(),moved:false})
    if(pointers.size===2){
      const [a,b]=Array.from(pointers.values())
      a.moved=b.moved=true
      a.progress=b.progress=api.progress()
      a.originY=a.y;b.originY=b.y
      pinch=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
      api.pause()
    }
  })
  canvas.addEventListener('pointermove',e=>{
    if(api.busy())return
    const start=pointers.get(e.pointerId)
    if(!start){
      if(e.pointerType==='mouse'&&!pointers.size)api.hover(e.clientX,e.clientY)
      return
    }
    if(!start.moved){
      if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<4)return
      start.moved=true
      api.pause()
      target.copy(live)
    }
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    start.x=e.clientX;start.y=e.clientY
    canvas.style.cursor='grabbing'
    if(pointers.size===2){
      const [a,b]=Array.from(pointers.values())
      const dist=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
      const movement=a.y+b.y-a.originY-b.originY
      if(Math.abs(dist/pinch-1)>.004){
        zoom(dist/pinch)
        pinch=dist
      }
      if(Math.abs(movement)>4) api.scrub(-dy/(innerHeight*1.11))
    }else if(start.kind==='scrub')api.scrub(-dy/(innerHeight*.62))
    else if(start.kind==='slide') {
      target.pan.x+=dx/innerWidth;target.pan.y+=dy/innerHeight
      target.pan.clampScalar(-.83,.83)
    }else spin(dx,dy)
    api.wake()
  })
  function end(e:PointerEvent){
    const start=pointers.get(e.pointerId)
    if(!start)return
    pointers.delete(e.pointerId)
    api.darken()
    if(e.type==='pointerup'&&!api.busy()){
      if(!start.moved&&start.kind==='orbit')api.activate(e.clientX,e.clientY)
      else if((start.kind==='scrub'||pointers.size===1)&&start.progress===0&&
        e.clientY>start.originY+55&&api.hasParent())api.ascend()
    }
    if(!pointers.size)api.wake()
  }
  canvas.addEventListener('pointerup',end)
  canvas.addEventListener('pointercancel',end)
  canvas.addEventListener('lostpointercapture',end)
  canvas.addEventListener('pointerleave',()=>{if(!pointers.size)api.darken()})
  return {pressed:()=>pointers.size>0,zoom,reset:()=>{target.copy(new Orbit());api.darken();api.wake()}}
}
