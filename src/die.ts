import * as T from 'three'
import {batch,box,disc,group,sheet,smooth} from './parts'
import {interconnect} from './microscope'
import {attach,study,envelope} from './model'
import {siliconH,siliconW,thermalPrint} from './silicon'
import {metal as M,finish,mark} from './surfaces'
import {siliconFilm} from './lithography'

const mirror=finish(0x4e4c57,.148,.81)
export function die(){
  const node=study('die','硅片')
  const layer=group(node.body)
  box(layer,mirror,siliconW,siliconH,.87,0,0,.117,.037)
  box(layer,M.gold,siliconW-.031,siliconH-.031,.037,0,0,-.323,.013)
  for(let x=-25;x<=25;x++)for(let y=-25;y<=25;y++){
    disc(layer,M.solder,.072,.172,x*.312,y*.303,-.43,8)
  }
  batch(layer)
  const film=siliconFilm()
  sheet(node.body,film.material,siliconW-.065,siliconH-.065,0,0,.559)
  const residue=thermalPrint()
  node.body.add(residue)
  const label=mark(residue,'GB205-300',5.12,.821,0,0,.568,'#888683',500,true)
  const transfer=(residue.children[0] as T.Mesh).material as T.MeshStandardMaterial
  transfer.transparent=true;transfer.depthWrite=false
  const ink=(label.material as T.MeshStandardMaterial).clone()
  label.material=ink
  attach(node,interconnect(),.416,.86,.356)
  node.bounds=[envelope(layer,[siliconW,siliconH,1.14])]
  node.frame=(t)=>{
    const a=smooth(0,.96,t),tilt=smooth(.12,.66,t)
    film.scan.value=smooth(.102,.89,t)
    residue.visible=t<.238
    transfer.opacity=ink.opacity=1-smooth(.02,.234,t)
    transfer.alphaTest=.003
    return {az:-28+9*a,el:26+16*tilt-19*smooth(.48,1,t),bank:4-2*a,
      fill:.776+.068*a,tint:[.18,.02,.22],exposure:.947}
  }
  return node
}
