import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

export type Vec = [number, number, number]
export type Parent = T.Object3D
export type Mat = T.Material
export const tau = 2 * Math.PI
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export function smooth(a: number, b: number, t: number) {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - u * 2)
}
export const lerp = T.MathUtils.lerp
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function group(parent?: Parent, x=0, y=0, z=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  parent?.add(g)
  return g
}
const geometries = new Map<string,T.BufferGeometry>()
function cached(key:string, make:()=>T.BufferGeometry) {
  if (!geometries.has(key)) geometries.set(key,make())
  return geometries.get(key)!
}
export function part(p:Parent, geometry:T.BufferGeometry, m:Mat, x=0,y=0,z=0) {
  const o=new T.Mesh(geometry,m)
  o.position.set(x,y,z)
  o.castShadow=o.receiveShadow=!m.transparent
  p.add(o)
  return o
}
export function box(p:Parent,m:Mat,w:number,h:number,d:number,x=0,y=0,z=0,r=0,n=1) {
  const geo = cached(['b',w,h,d,r,n].join(), () => r>0?
    new RoundedBoxGeometry(w,h,d,n,r) : new T.BoxGeometry(w,h,d))
  return part(p,geo,m,x,y,z)
}
export function disc(p:Parent,m:Mat,r:number,h:number,x=0,y=0,z=0,n=56,r2=r) {
  const geo=cached(['c',r,h,n,r2].join(),()=>new T.CylinderGeometry(r,r2,h,n).rotateX(Math.PI/2))
  return part(p,geo,m,x,y,z)
}
export function orb(p:Parent,m:Mat,r:number,x=0,y=0,z=0,n=16) {
  return part(p,cached('s'+[r,n],()=>new T.SphereGeometry(r,n,Math.max(6,n*.67))),m,x,y,z)
}
export function ring(p:Parent,m:Mat,r:number,wire:number,x=0,y=0,z=0,n=96) {
  return part(p,cached('r'+[r,wire,n],()=>new T.TorusGeometry(r,wire,8,n)),m,x,y,z)
}
// A turned part is specified by its radial profile, from one lip to the next.
export function lathe(p:Parent,m:Mat,profile:number[][],x=0,y=0,z=0,n=128,angle=tau) {
  const geo=cached('l'+[profile,n,angle],()=>new T.LatheGeometry(
    profile.map(a=>new T.Vector2(a[0],a[1])),n,0,angle).rotateX(Math.PI/2))
  return part(p,geo,m,x,y,z)
}
export function pipe(p:Parent,m:Mat,path:Vec[],r:number,n=48,sides=16) {
  const spline = new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)))
  return part(p,new T.TubeGeometry(spline,n,r,sides,false),m)
}
export function sheet(p:Parent,m:Mat,w:number,h:number,x=0,y=0,z=0) {
  return part(p,cached('p'+[w,h],()=>new T.PlaneGeometry(w,h)),m,x,y,z)
}
export function rectangle(w:number,h:number,r:number,x=0,y=0) {
  const s = new T.Shape(), a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
  r=Math.min(r,w/2-.0001,h/2-.0001)
  s.moveTo(a+r,c)
  s.lineTo(b-r,c)
  if(r) s.absarc(b-r,c+r,r,-tau/4,0,false)
  s.lineTo(b,d-r)
  if(r) s.absarc(b-r,d-r,r,0,tau/4,false)
  s.lineTo(a+r,d)
  if(r) s.absarc(a+r,d-r,r,tau/4,tau/2,false)
  s.lineTo(a,c+r)
  if(r) s.absarc(a+r,c+r,r,tau/2,tau*.75,false)
  s.closePath()
  return s
}
export function circle(r:number,x=0,y=0) {
  const s=new T.Shape()
  s.absarc(x,y,r,0,tau,false)
  return s
}
export function plate(p:Parent,m:Mat,s:T.Shape,h:number,x=0,y=0,z=0,b=0,n=10,rounds=2) {
  const g = new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:b>0,bevelThickness:b,
    bevelSize:b,bevelSegments:rounds,curveSegments:n,steps:1})
  g.translate(0,0,-h/2+b)
  const capCount=g.groups[0].count
  const geo=toCreasedNormals(g,.63), normals=geo.getAttribute('normal')
  for(let i=0;i<capCount;i++)normals.setXYZ(i,0,0,i<capCount/2?-1:1)
  return part(p,geo,m,x,y,z)
}

// Bake only rigid sub-assemblies. Long runs of identical parts share one draw.
export function batch(parent: T.Group) {
  const buckets=new Map<Mat, Map<T.BufferGeometry,T.Matrix4[]>>()
  parent.updateWorldMatrix(true,true)
  const inv=parent.matrixWorld.clone().invert()
  parent.traverse(o=>{
    if (!(o instanceof T.Mesh)) return
    if(o instanceof T.InstancedMesh) throw Error('Batch only rigid parts once')
    if (!buckets.has(o.material)) buckets.set(o.material,new Map())
    const mats=buckets.get(o.material)!
    if(!mats.has(o.geometry)) mats.set(o.geometry,[])
    mats.get(o.geometry)!.push(inv.clone().multiply(o.matrixWorld))
  })
  parent.clear()
  for (const [m,map] of buckets) {
    const merging: T.BufferGeometry[]=[]
    for (const [geo,matrices] of map) {
      if (matrices.length>=6) {
        const inst=new T.InstancedMesh(geo,m,matrices.length)
        matrices.forEach((a,i)=>inst.setMatrixAt(i,a))
        inst.castShadow=inst.receiveShadow=!m.transparent
        parent.add(inst)
      } else {
        for (const matrix of matrices) {
          const copy=geo.index?geo.toNonIndexed():geo.clone()
          copy.applyMatrix4(matrix)
          merging.push(copy)
        }
      }
    }
    if(merging.length) part(parent,merging.length>1?mergeGeometries(merging)!:merging[0],m)
  }
  return parent
}
