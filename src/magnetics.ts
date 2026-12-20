import * as T from 'three'
import {batch,disc,group,part,smooth,tau} from './parts'
import {finish,metal as M} from './surfaces'
import {study,envelope} from './model'

const core=finish(0x26242a,.529,.492,1.3)
const lacquer=[finish(0xd2642c,.202,.854,.429),finish(0xcb964f,.237,.841,.243),
  finish(0x23796f,.236,.784,.486),finish(0x5eafa1,.218,.795,.344)]
const major=1.512,minor=.462,tube=.553
const count=15
const slices=32*count,around=9

function ferrite(){
  const g=group()
  part(g,new T.TorusGeometry(major,minor,38,96,Math.PI),core)
  for(const d of [-1,1]){
    disc(g,M.graphite,minor,.004,d*major,.002,0,48).rotation.x=tau/4
    disc(g,M.smoke,minor-.044,.005,d*major,.001,0,48).rotation.x=tau/4
  }
  return batch(g)
}

// A cut ferrite torus opens into two semicircles. The two conductors in a
// bundle translate around the same arc and then continue onto its tangent.
// Generate the moving tubes directly, including their normals, so the wire
// gauge and the pitch are preserved even in a close-up of the cut.
function winding(colour:number){
  const geometry=new T.BufferGeometry()
  const n=(slices+1)*(around+1)
  const verts=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
  const normals=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[]
  for(let i=0;i<slices;i++)for(let j=0;j<around;j++){
    const k=i*(around+1)+j
    indices.push(k,k+1,k+around+1,k+1,k+around+2,k+around+1)
  }
  geometry.setIndex(indices);geometry.setAttribute('position',verts);geometry.setAttribute('normal',normals)
  const mesh=new T.Mesh(geometry,lacquer[colour])
  mesh.castShadow=mesh.receiveShadow=true
  const normal=new T.Vector3(),c0=new T.Vector3(),c1=new T.Vector3(),tangent=new T.Vector3()
  const phase=colour%2===1?.094:0
  const wireRadius=.0381
  function pose(progress:number){
    for(let i=0;i<=slices;i++){
      const v=i/slices
      const a=.076+(Math.PI-.242)*v+phase-3.228*progress
      const phi=tau*(count*v+progress*.668)
      const u=Math.max(0,a)
      const co=Math.cos(u),si=Math.sin(u),r=major+tube*Math.cos(phi)
      const cp=Math.cos(phi),sp=Math.sin(phi)
      const dx=co*r,dy=si*r+Math.min(0,a)*major,dz=tube*sp
      const roll=2*Math.PI*count*tube
      const h=(Math.PI-.242)*(a<0?major:r)
      tangent.set(-si*h-co*sp*roll,co*h-si*sp*roll,cp*roll).normalize()
      c0.set(co*cp,si*cp,sp)
      c1.crossVectors(tangent,c0).normalize()
      for(let j=0;j<=around;j++){
        const theta=tau*j/around
        normal.copy(c0).multiplyScalar(Math.cos(theta)).addScaledVector(c1,Math.sin(theta))
        const k=i*(around+1)+j
        normals.setXYZ(k,normal.x,normal.y,normal.z)
        verts.setXYZ(k,dx+wireRadius*normal.x,dy+wireRadius*normal.y,dz+wireRadius*normal.z)
      }
    }
    normals.needsUpdate=verts.needsUpdate=true
    geometry.computeBoundingSphere()
    if(geometry.boundingBox)geometry.computeBoundingBox()
  }
  return {mesh,pose}
}

export function transformer(){
  const node=study('toroid','磁环')
  const halves=[ferrite(),ferrite()]
  const wires=Array.from({length:4},(_,i)=>winding(i))
  const carriers=halves.map((f,i)=>{
    const g=group(node.body)
    g.add(f,wires[i*2].mesh,wires[i*2+1].mesh)
    g.rotation.z=i*Math.PI
    return g
  })
  const moving=carriers.map(g=>group(g,1.54,0,0))
  node.bounds=carriers.flatMap((o,i)=>[envelope(o,[4.28,2.723,1.25],[0,.762,0]),
    envelope(moving[i],[1.277,.141,1.245])])
  let value=-1
  node.frame=(t,portrait)=>{
    const a=smooth(0,.407,t),b=smooth(.181,.972,t)
    for(const [i,g] of carriers.entries()){
      const sign=i===0?1:-1
      g.position.set(-sign*.084*b,sign*(.722*a+1.443*b),sign*.993*a)
      moving[i].position.y=Math.min(0,.093-3.228*b)*major
    }
    if(value!==b){
      wires.forEach(w=>w.pose(b))
      value=b
    }
    return {az:-25+14*b,el:23+5*a,bank:11+48*b-portrait*(3+53*b),
      fill:.836+.018*b,exposure:1.029,tint:[.428,.179,.045]}
  }
  node.frame(0,0)
  return node
}
