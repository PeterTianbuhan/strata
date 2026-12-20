import * as T from 'three'
import {attach,envelope,study} from './model'
import {shroud,backplate} from './frame'
import {metal as M} from './surfaces'
import {batch,box,group,plate,rectangle,smooth,tau} from './parts'
import {screw} from './fasteners'

function io(){
  const g=group()
  g.rotation.y=-tau/4
  const s=new T.Shape()
  s.moveTo(-3,50)
  for(const [x,y] of [[34,50],[34,-52],[32,-54],[32,-68],[30,-70],[24,-70],[22,-68],
    [22,-55],[20,-54],[12,-54],[11,-55],[11,-68],[9,-70],[2,-70],[1,-68],[1,-55],[-3,-54]])
    s.lineTo(x,y)
  s.closePath()
  const lip=group(g)
  lip.rotation.x=tau/4
  const fold=rectangle(37.3,11.82,.82,15.5,5.03)
  for (const x of [4.3,24.4])fold.holes.push(rectangle(4.17,7.1,1.95,x,6))
  plate(lip,M.pewter,fold,1.3,0,0,-50.09,.165)
  for(let i=0;i<4;i++){
    const y=-34.3+22.8*i
    const h=i===0?14:15.2
    s.holes.push(rectangle(8.62,h+1.15,.63,6.82,y))
    s.holes.push(rectangle(16.5,19.63,.84,23.45,y))
    const port=rectangle(7.55,h,.55)
    port.holes.push(rectangle(6.3,h-1.09,.39))
    plate(g,M.nickel,port,9.7,6.82,y,-4.01,.09)
    box(g,M.black,6.73,h-.82,1.18,6.82,y,-5.39)
    box(g,M.soft,1.72,h-3.13,5.23,6.82,y,-2.53,.11)
    for(let j=0;j<10;j++)box(g,M.gold,.21,.43,3.09,5.87,y+1.07*(j-4.5),-1.59)
  }
  plate(g,M.pewter,s,1.34,0,0,0,.16,5)
  for(const y of [-49.2,-22.9,.011,22.65,45.11])screw(g,6.9,y,.77,.69)
  return batch(g)
}
export function card() {
  const node=study('card','GeForce RTX 5070')
  const shell=attach(node,shroud())
  const back=backplate(),bracket=io()
  node.body.add(back,bracket)
  const cooler=group(node.body),board=group(node.body)
  for(let i=0;i<74;i++){
    box(cooler,M.graphite,115,.39,12,-58,1.227*(i-36.5),13.22,.12)
    box(cooler,M.smoke,.34,91,21.94,2+1.53*i,0,8.31,.11)
  }
  box(board,M.resin,153,92,1.7,-40,0,0)
  box(board,M.resin,83,13,1.64,-37,-52.5,0)
  for(let i=0;i<82;i++)box(board,M.gold,.72,8.9,.16,-77.4+i,-53.4,.83)
  batch(cooler);batch(board)
  node.bounds=[envelope(shell,[242,100,37],[0,0,16.7]),envelope(back,[242,100,3],[0,0,-3]),
    envelope(cooler,[232,93,22],[0,0,9]),envelope(board,[154,108,8],[-40,-6,2]),
    envelope(bracket,[37,105,2],[15,-2,0]),envelope(bracket,[30,16,1],[16,-62,0])]
  node.frame=(t,portrait)=>{
    const a=smooth(.06,.95,t),b=smooth(.17,1,t),c=smooth(.01,.48,t)
    shell.position.set(0,0,a*126+c*8)
    back.position.z=-b*57
    cooler.position.z=57*b
    bracket.position.x=-122.46-26*c
    return {az:-34-3*a,el:22+35*a,bank:4-23*a+portrait*(48-36*a),fill:.802+.047*a,exposure:.74+.18*a}
  }
  node.frame(0,0)
  return node
}
