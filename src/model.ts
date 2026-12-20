import * as T from 'three'
import { group, type Vec } from './parts'

export interface Shot {
  // All angles in degrees. Positive bank rotates the image counter-clockwise.
  az: number
  el: number
  bank: number
  fill: number
  tint?: Vec
  exposure?: number
  diffuse?: number
  bounce?: number
  rack?: number
}
export interface Study {
  id: string
  title: string
  body: T.Group
  branches: Study[]
  frame: (progress:number,portrait:number,wide?:number)=>Shot
  bounds: Box[]
  lens?:boolean
  approach?:number
  surfaceSample?:T.Object3D
  hitArea?:T.Object3D[]
  pick?:(object:T.Object3D)=>void
}
export interface Box {
  o:T.Object3D
  points:T.Vector3[]
}
export function envelope(o:T.Object3D, size:Vec, at:Vec=[0,0,0], cylindrical=false):Box {
  const [x,y,z]=at
  const [a,b,c]=size.map(q=>q/2)
  const points:T.Vector3[]=[]
  for(const h of [z-c,z+c]){
    if(cylindrical) for(let i=0;i<24;i++){
      points.push(new T.Vector3(x+a*Math.cos(i*Math.PI/12),y+b*Math.sin(i*Math.PI/12),h))
    }
    else for(const u of [x-a,x+a]) for(const v of [y-b,y+b])points.push(new T.Vector3(u,v,h))
  }
  return {o,points}
}
export function study(id:string,title:string):Study {
  const body=group()
  body.name=id
  return {id,title,body,branches:[],bounds:[],frame:()=>({az:-25,el:35,bank:0,fill:.8})}
}
export function attach(parent:Study,child:Study,x=0,y=0,z=0) {
  parent.body.add(child.body)
  parent.branches.push(child)
  child.body.position.set(x,y,z)
  child.frame(0,0)
  return child.body
}
