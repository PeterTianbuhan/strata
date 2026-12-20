import * as T from 'three'
import type {Study} from './model'
import {smooth} from './parts'

export class Orbit {
  q=new T.Quaternion()
  zoom=1
  pan=new T.Vector2()
  clone(){return new Orbit().copy(this)}
  copy(o:Orbit){this.q.copy(o.q);this.zoom=o.zoom;this.pan.copy(o.pan);return this}
  blendTo(o:Orbit,t:number){
    this.q.slerp(o.q,t)
    this.zoom=T.MathUtils.lerp(this.zoom,o.zoom,t)
    this.pan.lerp(o.pan,t)
    if(Math.abs(this.zoom-o.zoom)+this.pan.distanceTo(o.pan)+this.q.angleTo(o.q)<.0002){
      this.copy(o)
      return false
    }
    return true
  }
  get custom(){return Math.abs(this.q.w)<.99999998||this.zoom!==1||this.pan.lengthSq()>.00000001}
  url(){
    if(!this.custom)return ''
    const vals=[...this.q.toArray(),this.zoom,this.pan.x,this.pan.y]
    return '/'+vals.map(n=>Math.round(n*100000)/100000).join(',')
  }
  static fromUrl(str?:string){
    const o=new Orbit()
    const nums=str?.split(',').map(Number)
    if(nums?.length===7&&nums.every(n=>Number.isFinite(n)&&Math.abs(n)<=6)){
      o.q.fromArray(nums).normalize()
      o.zoom=T.MathUtils.clamp(nums[4],.65,4)
      o.pan.set(nums[5],nums[6]).clampScalar(-.83,.83)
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
  rotation.multiply(orbit.q)
  return {focus,rotation,span,zoom:orbit.zoom,pan:orbit.pan.clone(),
    rack:shot.rack??0,bounce:shot.bounce??0,diffuse:shot.diffuse??0,exposure:shot.exposure??.87,tint:new T.Vector3(...(shot.tint??[0,0,0])),opening:progress}
}
