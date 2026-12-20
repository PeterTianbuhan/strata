import {attach,envelope,study,type Study} from './model'
import {smooth,tau} from './parts'
import {endWall,floorPan,roof,sidePanel,tail} from './panels'
import {fascia} from './fascia'
import {mainboard} from './mainboard'
import {boardX,boardY,boardZ,rails,cardOffset,supplyX,supplyY,supplyZ} from './rails'
import {harness} from './harness'
import {supply} from './supply'
import {riser} from './riser'

function enclosure(){
  const node=study('case','Terra Jade')
  const side=sidePanel(1),far=sidePanel(-1)
  const deck=roof(),floor=floorPan(),front=endWall(),rear=tail()
  const trim=attach(node,fascia()),bus=attach(node,riser())
  const frame=rails()
  node.body.add(side,far,deck,floor,front,rear,frame)
  front.rotation.y=trim.rotation.y=tau/4
  rear.rotation.y=-tau/4
  node.bounds=[envelope(side,[326,218,11],[0,-100,-2.64]),envelope(far,[326,218,11],[0,-100,2.64]),
    envelope(deck,[357,129,10],[-6,0,-2]),envelope(floor,[326,144,25],[0,0,-7]),
    envelope(front,[153,165,12]),envelope(trim,[153,53,14]),envelope(rear,[153,218,10]),envelope(frame,[321,188,125]),envelope(bus,[131,175,49],[-77.13,16.5,12.3])]
  function position(lift:number,open:number,split=0,spread=0){
    deck.position.set(-17*lift+182*spread,107.11+84*lift+59*split-49*spread,-85*spread)
    deck.rotation.x=-tau/4+.247*spread
    floor.position.set(-191*spread,-88.43-111*split+13*spread,71*spread)
    floor.rotation.x=-tau/4+.171*spread
    front.position.set(167.14+173*split,26.684-3*split,10*spread)
    front.rotation.set(-.267*spread,tau/4-.941*spread,-.032*spread,'YXZ')
    trim.position.set(167.14+174*split,-81.927-5*split,31*spread)
    trim.rotation.set(-.281*spread,tau/4-1.196*spread,-.04*spread,'YXZ')
    rear.position.x=-167.162-172*split
    rear.rotation.set(-.218*spread,-tau/4+1.012*spread,.025*spread,'YXZ')
    frame.position.set(-62*spread,8*split,0)
    bus.position.set(246*spread,41*split,157*split-74*spread)
    bus.rotation.y=.291*spread
    side.position.set(161*spread,100.25-175*spread,72.911+92*split)
    side.rotation.x=-1.95*open+.616*spread
    far.position.set(-201*spread,100.25-13*spread,-72.911-82*split)
    far.rotation.x=1.95*open-.219*spread
  }
  node.frame=(t,portrait)=>{
    const a=smooth(0,.291,t),b=smooth(.081,.453,t),c=smooth(.329,.833,t),d=smooth(.455,1,t)
    position(a,b,c,d)
    return {az:45-11*a-32*d,el:15+17*b-3*d,bank:1+5*c+portrait*(48+30*c),
      fill:.833+.061*c,exposure:1.097+.031*c,diffuse:1,tint:[.061,.256,.145]}
  }
  return {node,position}
}
export function terra(gpu:Study){
  const computer=study('computer','Terra')
  const card=attach(computer,gpu)
  const board=attach(computer,mainboard())
  const cabinet=enclosure()
  const shell=attach(computer,cabinet.node)
  const power=attach(computer,supply())
  const wiring=harness()
  const loom=attach(computer,wiring.node)
  computer.bounds=[envelope(power,[125,100,63.5]),envelope(card,[249,121,40],[0,-10,15]),envelope(board,[177,170,92],[0,0,39]),
    ...cabinet.node.bounds,envelope(loom,[227,137,51],[0,0,1])]
  computer.frame=(t,portrait,wide=0)=>{
    const a=smooth(.004,.186,t),b=smooth(.023,.266,t),d=smooth(.537,.848,t)
    const free=smooth(.218,.341,t),unplug=smooth(.282,.59,t),fold=smooth(.489,.778,t)
    const out=smooth(.283,.618,t),spread=smooth(.449,.862,t),turn=smooth(.642,.928,t),back=smooth(.748,.997,t)
    cabinet.position(a*(1-d),b*(1-d))
    card.position.set(cardOffset[0]-193*spread-70*wide*back,cardOffset[1]-81*turn,cardOffset[2]+176*out-83*back)
    board.position.set(boardX-136*spread-59*wide*back,boardY+73*turn,boardZ-242*out+207*back)
    board.rotation.set(Math.PI*(1-turn)-.162*turn,-.426*back,-.058*back)
    shell.position.set(107*spread+65*wide*back,73*d,-83*back)
    shell.rotation.y=-.556*back
    power.rotation.set(Math.PI*(1-turn)-.664*turn,.817*back,.291*back)
    power.position.set(supplyX+171*spread+81*wide*back,supplyY-141*d,supplyZ-187*out+273*back)
    wiring.arrange(free,unplug,fold)
    loom.position.set(11.737*fold,-114*fold,40.92*back)
    loom.rotation.set(-.367*back,.241*back,-.05*back)
    return {az:49-21*b+14*out-31*d,el:13-17*b-6*out+21*d+3*back,bank:1-3*d+portrait*(53+37*d),fill:.844+.05*d,exposure:1.113+.048*d,bounce:.32*b+.68*d,diffuse:1-.034*d,tint:[.09,.261,.164]}
  }
  computer.frame(0,0)
  return computer
}
