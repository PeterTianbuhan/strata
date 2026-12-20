import * as T from 'three'
import { group,disc,ring,plate,tau,type Parent } from './parts'
import { metal as M } from './surfaces'

let drive:T.BufferGeometry
export function screw(p:Parent,x:number,y:number,z:number,scale=1,depth=0) {
  const g=group(p,x,y,z)
  g.scale.setScalar(scale)
  disc(g,M.graphite,2.42,.19,0,0,-.135,28)
  disc(g,M.steel,1.82,.46,0,0,.01,32,2.08)
  ring(g,M.nickel,1.79,.066,0,0,.224,32)
  if(!drive) {
    const s=new T.Shape()
    for(let i=0;i<60;i++){
      const a=tau*i/60, r=.846+Math.cos(6*a)*.156
      s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
    }
    drive=plate(g,M.black,s,.037,0,0,.26).geometry
  } else {
    const top=new T.Mesh(drive,M.black)
    top.position.z=.26
    g.add(top)
  }
  if(depth){
    disc(g,M.steel,1.14,depth,0,0,-depth/2,20)
    for(let i=0;i<depth-.65;i+=.66) {
      const thread=disc(g,M.nickel,1.28,.38,0,0,-i-.55,20,1.11)
      thread.rotation.x=.09
    }
  }
  return g
}
