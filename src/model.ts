import * as T from 'three'
import { group, type Vec } from './parts'

export interface Shot {
  // All angles in degrees. Positive bank rotates the image counter-clockwise.
  az: number
  el: number
  bank: number
  fill: number
  rearFill?:number
  edgeLight?:number
  reflector?:number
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
  clearance?: (axis:T.Vector3,span:number,progress:number)=>void
  lens?:boolean
  approach?:number
  surfaceSample?:T.Object3D
  hitArea?:T.Object3D[]
  site?:ReturnType<typeof bindSites>
}
// Repeated packages share a single interior. Keep the selected position
// independent of which mesh currently occupies it, including after reload.
export function bindSites(child:Study,parts:T.Object3D[]){
  const original=parts.slice()
  const swap=parts[0]===child.body
  let chosen=0
  function choose(index:number){
    chosen=Number.isInteger(index)&&index>=0&&index<parts.length?index:0
    if(swap)for(let i=0;i<parts.length;i++){
      const from=i===0?chosen:i===chosen?0:i
      parts[i]=original[from]
    }
  }
  child.hitArea=original.filter(o=>o!==child.body)
  const site={get index(){return chosen},choose,original,parts,swap}
  child.site=site
  return site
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
