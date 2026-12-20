import {bracket,loosen} from './ports'
import {attach,envelope,study} from './model'
import {shroud,backplate} from './frame'
import {smooth} from './parts'
import {cooler} from './thermal'
import {board} from './board'
export function card() {
  const node=study('card','GeForce RTX 5070')
  const shell=attach(node,shroud())
  const back=backplate()
  node.body.add(back)
  const sink=attach(node,cooler()),pcb=attach(node,board())
  const panel=attach(node,bracket())
  node.bounds=[envelope(shell,[242,100,37],[0,0,16.7]),envelope(back,[242,100,3],[0,0,-3]),
    envelope(sink,[232,93,22],[0,0,9]),envelope(pcb,[154,108,8],[-40,-6,2]),
    envelope(panel,[37,105,14],[15,-2,5]),envelope(panel,[30,16,1],[16,-62,0])]
  node.frame=(t,portrait)=>{
    const a=smooth(.06,.95,t),b=smooth(.17,1,t),c=smooth(.01,.48,t)
    shell.position.set(0,0,a*(126+65*portrait)+c*8)
    back.position.z=-b*(57+32*portrait)
    sink.position.z=(57+33*portrait)*b
    loosen(panel,t)
    panel.position.x=-122.46-(21-3*portrait)*smooth(.173,.462,t)
    return {az:-34-3*a+portrait*a*28,el:22+35*a+portrait*a*2,bank:4-23*a+portrait*(48-37*a),fill:.802+.047*a+portrait*.037,exposure:.74+.18*a}
  }
  node.frame(0,0)
  return node
}
