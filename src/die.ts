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
  // The micron-thin residue fades with its ink. Keeping an opaque shadow
  // until the last sample would lift the whole polished face in a single cut.
  residue.children[0].castShadow=false
  transfer.transparent=true;transfer.depthWrite=false
  const ink=(label.material as T.MeshStandardMaterial).clone()
  label.material=ink
  attach(node,interconnect(),.416,.86,.356)
  node.bounds=[envelope(layer,[siliconW,siliconH,1.14])]
  node.frame=(t,portrait)=>{
    const a=smooth(0,.96,t),tilt=smooth(.12,.66,t)
    film.scan.value=smooth(.102,.89,t)
    residue.visible=t<.238
    transfer.opacity=ink.opacity=1-smooth(.02,.234,t)
    transfer.alphaTest=.003
    const push=smooth(.031,.523,t)*(1-smooth(.568,.984,t))
    return {az:-28+9*a-11*push,el:26+16*tilt-19*smooth(.48,1,t)+12*push,bank:4-2*a-13*push,
      fill:.776+.068*a+(.657+.17*portrait)*push,tint:[.18,.02,.22],exposure:1.084}
  }
  return node
}
