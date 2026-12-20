import {box,disc,type Parent,type Mat} from './parts'
import {finish} from './surfaces'

const covered=finish(0x4c643f,.383,.392,.648)
const hole=finish(0x132219,.531,.268,.319)

// Underside package pads. Fan out diagonally into a via under the mask.
// The land stays on the substrate when the solder joint comes away.
export function land(g:Parent,metal:Mat,x:number,y:number,z:number,r:number,h:number,n:number){
  const s=x<0?-1:1,d=1.37*r
  box(g,covered,d*Math.SQRT2,r*.304,h*.59,x+s*d/2,y+d/2,z+.005).rotation.z=s*Math.PI/4
  disc(g,covered,r*.415,h*.693,x+s*d,y+d,z+.004,10)
  disc(g,hole,r*.217,h*.89,x+s*d,y+d,z+.003,10)
  disc(g,metal,r,h,x,y,z,n,r*.947)
}
