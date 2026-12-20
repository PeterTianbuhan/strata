import * as T from 'three'
import type {Study} from './model'
import {smooth} from './parts'

export function compose(node:Study,progress:number,aspect:number,yaw=0) {
  const portrait=1-smooth(.63,1.2,aspect)
  const shot=node.frame(progress,portrait)
  node.body.updateWorldMatrix(true,true)
  const rad=Math.PI/180
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(-shot.el*rad,(shot.az+yaw)*rad,-shot.bank*rad,'YXZ'))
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
  return {focus:center.applyQuaternion(rotation),rotation,span,
    exposure:shot.exposure??.87,tint:new T.Vector3(...(shot.tint??[0,0,0])),opening:progress}
}
