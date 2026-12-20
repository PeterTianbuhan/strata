import {bracket,loosen} from './ports'
import {attach,envelope,study,type Study} from './model'
import {shroud,backplate} from './frame'
import {group,smooth} from './parts'
import {cooler} from './thermal'
import {board} from './board'
export function card() {
  const node=study('card','GeForce RTX 5070')
  const shell=attach(node,shroud())
  const back=backplate()
  node.body.add(back)
  const circuit=board()
  const sink=attach(node,cooler()),pcb=attach(node,circuit)
  const panel=attach(node,bracket())
  return rig(node,shell,back,sink,pcb,panel,circuit.seal)
}
// Identical framing geometry for the travelling camera. Sampling its future
// bounds must never reposition the hardware currently under the pointer.
export function cardOutline(){
  const outline=study('outline','')
  const part=()=>group(outline.body)
  return rig(outline,part(),part(),part(),part(),part())
}
function rig(node:Study,shell:Study['body'],back:Study['body'],sink:Study['body'],
  pcb:Study['body'],panel:Study['body'],seal?:(shut:boolean)=>void){
  node.bounds=[envelope(shell,[242,100,37],[0,0,16.7]),envelope(back,[242,100,3],[0,0,-3]),
    envelope(sink,[232,93,22],[0,0,9]),envelope(pcb,[154,108,8],[-40,-6,2]),
    envelope(panel,[37,105,14],[15,-2,5]),envelope(panel,[30,16,1],[16,-62,0])]
  node.frame=(t,portrait,wide=0)=>{
    const a=smooth(.061,.95,t),b=smooth(.17,1,t),c=smooth(.01,.48,t)
    seal?.(t<.021)
    const tilt=smooth(.413,.962,t)
    const rise=portrait*smooth(.119,.747,t)
    const sweep=portrait*smooth(.073,.388,t)*(1-smooth(.393,.742,t))
    const spread=wide*smooth(.086,.99,t)
    const unfold=wide*smooth(.382,.981,t)
    shell.position.set(0,0,a*131+184*rise+c*7+203*spread)
    shell.rotation.x=-(.276+.107*portrait)*tilt+.167*unfold
    shell.rotation.y=-.409*unfold
    back.position.z=-b*66-82*rise-126*spread
    back.rotation.y=-.296*unfold
    sink.position.z=59*b+82*rise+87*spread
    sink.rotation.y=-.266*unfold
    pcb.rotation.x=-.167*tilt+.091*unfold
    pcb.rotation.y=-.438*unfold
    loosen(panel,t)
    panel.position.x=-122.46-(27-4*portrait)*smooth(.173,.462,t)
    panel.rotation.y=-Math.PI*.5+.454*tilt-.322*unfold
    panel.position.z=-108*unfold
    panel.position.y=-84*unfold
    panel.rotation.x=1.497*unfold
    return {az:-27-18*a+(37*portrait-19*wide)*a+26*sweep,el:9.67+48*a-42*wide*a+14*sweep,
      bank:(6.24-36.41*a+wide*(28*a-5))*(1-portrait)+portrait*(68-73*smooth(.081,.629,t)),
      fill:.841+.028*a+portrait*.036,
      reflector:1.17*(1-smooth(.197,.658,t)),exposure:.78+.183*a}
  }
  node.frame(0,0)
  return node
}
