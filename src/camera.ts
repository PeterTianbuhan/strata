import * as T from 'three'
import type {Study} from './model'
import {smooth} from './parts'

// The selected point lives in its mesh, not in a frame of the animation.
// Its short path is relative to this assembly, so it survives a page reload.
export interface Anchor {
  path:number[]
  local:T.Vector3
  face?:number
}
export class Orbit {
  q=new T.Quaternion()
  zoom=1
  pan=new T.Vector2()
  // Two points can contribute during a smooth hand-off. Keep their weights
  // if a drag interrupts the move halfway through.
  anchors=new Map<Anchor,number>()
  clone(){return new Orbit().copy(this)}
  copy(o:Orbit){
    this.q.copy(o.q);this.zoom=o.zoom;this.pan.copy(o.pan)
    if(this.anchors.size||o.anchors.size)this.anchors=new Map(o.anchors)
    return this
  }
  follow(anchor?:Anchor){
    this.anchors.clear()
    this.pan.set(0,0)
    if(!anchor){this.zoom=1;return}
    this.anchors.set(anchor,1)
    this.zoom=Math.max(this.zoom,1.92)
  }
  blendTo(o:Orbit,t:number){
    this.q.slerp(o.q,t)
    this.zoom=T.MathUtils.lerp(this.zoom,o.zoom,t)
    this.pan.lerp(o.pan,t)
    let distance=0
    if(this.anchors.size||o.anchors.size){
      for(const a of o.anchors.keys())if(!this.anchors.has(a))this.anchors.set(a,0)
      for(const [a,f] of this.anchors){
        const target=o.anchors.get(a)??0
        const v=T.MathUtils.lerp(f,target,t)
        if(v<.00001&&!target)this.anchors.delete(a)
        else this.anchors.set(a,v)
        distance+=Math.abs(target-v)
      }
    }
    if(Math.abs(this.zoom-o.zoom)+this.pan.distanceTo(o.pan)+this.q.angleTo(o.q)+distance<.0002){
      this.copy(o)
      return false
    }
    return true
  }
  get custom(){return this.anchors.size>0||Math.abs(this.q.w)<.99999998||this.zoom!==1||this.pan.lengthSq()>.00000001}
  url(){
    if(!this.custom)return ''
    const rounded=(n:number)=>Math.round(n*100000)/100000
    // A full turn negates a unit quaternion. Keep one spelling for both
    // representations so a bookmarked camera returns to the same address.
    const sign=rounded(this.q.w)<0?-1:1
    const vals=[...this.q.toArray().map(v=>v*sign),this.zoom,this.pan.x,this.pan.y]
    let str='/'+vals.map(rounded).join(',')
    for(const [a,f] of this.anchors){
      const coords=a.local.toArray().map(n=>Math.round(n*1e7)/1e7)
      str+='!'+[a.path.join('.'),...coords,rounded(f),...(a.face==null?[]:[a.face])].join(',')
    }
    return str
  }
  static fromUrl(str?:string){
    const o=new Orbit()
    if(!str)return o
    const [angles,...anchors]=str.split('!')
    const nums=angles.split(',').map(Number)
    if(nums?.length===7&&nums.every(n=>Number.isFinite(n)&&Math.abs(n)<=6)){
      o.q.fromArray(nums).normalize()
      o.zoom=T.MathUtils.clamp(nums[4],.65,4)
      o.pan.set(nums[5],nums[6]).clampScalar(-.83,.83)
      let available=1
      for(const encoded of anchors.slice(0,8)){
        const [route,...parts]=encoded.split(',')
        const path=route.split('.').map(Number),v=parts.map(Number)
        const face=v.length===5?v.pop():undefined
        if((face!=null&&(!Number.isSafeInteger(face)||face<0))||v.length!==4||!v.every(n=>Number.isFinite(n)&&Math.abs(n)<1e5)||
          path.length>48||!path.every(k=>Number.isInteger(k)&&k>=0&&k<1e5))continue
        const weight=Math.min(available,v[3])
        if(weight<=0)continue
        o.anchors.set({path,local:new T.Vector3(v[0],v[1],v[2]),face},weight)
        available-=weight
      }
    }
    return o
  }
}
// Compute the pivot with the art-directed camera first. Manual rotation
// always goes around that same point, even with an asymmetric assembly.
export function compose(node:Study,progress:number,aspect:number,orbit=new Orbit()) {
  const portrait=1-smooth(.63,1.2,aspect)
  const shot=node.frame(progress,portrait,smooth(1.63,2.38,aspect))
  node.body.updateWorldMatrix(true,true)
  const rad=Math.PI/180
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(-shot.el*rad,shot.az*rad,-shot.bank*rad,'YXZ'))
  rotation.premultiply(node.body.getWorldQuaternion(new T.Quaternion()))
  const inv=rotation.clone().invert()
  const bounds=node.bounds.flatMap(({o,points})=>points.map(v=>v.clone().applyMatrix4(o.matrixWorld).applyQuaternion(inv)))
  const range=new T.Box3().setFromPoints(bounds)
  const center=range.getCenter(new T.Vector3())
  const f=.5/Math.tan(9*rad)
  let span=0
  // With a telephoto lens, projected support points give a tighter fit than a
  // sphere and keep thin components in frame at the extremes of a pull-apart.
  for(let i=0;i<3;i++){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    span=0
    for(const q of bounds){
      const offset=(q.z-center.z)/f
      const w=2*Math.abs(q.x-center.x)/aspect,h=2*Math.abs(q.y-center.y)
      span=Math.max(span,Math.max(w,h)/shot.fill+offset)
    }
    for(const q of bounds){
      const scale=f*span/(f*span+center.z-q.z)
      const x=(q.x-center.x)*scale,y=(q.y-center.y)*scale
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
    }
    center.x+=(x0+x1)*.5
    center.y+=(y0+y1)*.5
  }
  if(orbit.custom){
    inv.copy(orbit.q).invert()
    for(const q of bounds){
      q.sub(center).applyQuaternion(inv)
      const projected=2*Math.max(Math.abs(q.x)/aspect,Math.abs(q.y))
      span=Math.max(span,projected/Math.max(shot.fill,.899)+q.z/f)
    }
  }
  const focus=center.applyQuaternion(rotation)
  if(orbit.anchors.size){
    const origin=focus.clone()
    for(const [{path,local,face},weight] of orbit.anchors){
      let mesh:T.Object3D|undefined=node.body
      for(const index of path)mesh=mesh?.children[index]
      if(!mesh)continue
      if(path.length===1)for(const {site} of node.branches){
        if(!site?.swap)continue
        const slot=site.original.indexOf(mesh)
        if(slot>=0){mesh=site.parts[slot];break}
      }
      const delta=local.clone()
      if(face!=null){
        // Barycentric coordinates stay attached to a record of material as
        // flexible cables, foils, labels and winding surfaces change shape.
        if(!(mesh instanceof T.Mesh))continue
        const {index,attributes:{position}}=mesh.geometry as T.BufferGeometry
        const i=3*face
        if(i+2>=(index?.count??position.count))continue
        const at=(j:number)=>index?index.getX(j):j
        T.Triangle.getInterpolatedAttribute(position,at(i),at(i+1),at(i+2),local,delta)
      }
      delta.applyMatrix4(mesh.matrixWorld).sub(origin)
      if(delta.length()<span*Math.max(2,aspect*1.25))focus.addScaledVector(delta,weight)
    }
  }
  rotation.multiply(orbit.q)
  return {focus,rotation,span,zoom:orbit.zoom,pan:orbit.pan.clone(),
    rack:shot.rack??0,bounce:shot.bounce??0,diffuse:shot.diffuse??0,exposure:shot.exposure??.87,tint:new T.Vector3(...(shot.tint??[0,0,0])),opening:progress}
}
