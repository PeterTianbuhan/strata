import * as T from 'three'
import {attach,envelope,study} from './model'
import {smooth,tau} from './parts'
import {air,datum} from './air'
import {dimm,ramX,ramY,ramZ} from './dimm'
import {nvme,ssdX,ssdY,ssdZ} from './nvme'
import {socket} from './socket'
import {ryzen} from './ryzen'
import {cpuX,cpuY,seat} from './am5'
import {rearIO} from './io'
import {strix,topShield} from './strix'

export function mainboard(){
  const node=study('mainboard','ROG Strix B850-I')
  const cooler=attach(node,air(),cpuX,cpuY,datum)
  const logic=strix(),base=attach(node,logic.node)
  const memory=dimm(),primary=attach(node,memory)
  const modules=[primary,primary.clone()]
  node.body.add(modules[1])
  memory.hitArea=[modules[1]]
  memory.pick=o=>{if(o!==modules[0])modules.reverse()}
  const drive=attach(node,nvme(),ssdX,ssdY,ssdZ),plate=topShield()
  node.body.add(plate)
  const io=attach(node,rearIO())
  const cpu=attach(node,ryzen(),cpuX,cpuY,seat)
  const am5=socket(),retainer=attach(node,am5.node,cpuX,cpuY)
  node.bounds=[envelope(cooler,[134,134,88],[4.74,3.42,34]),envelope(drive,[80,22,4.6]),...modules.map(o=>envelope(o,[135,35,7.31])),
    envelope(retainer,[62,74,53],[3,0,26]),envelope(cpu,[40,40,6],[0,0,3]),envelope(plate,[97.3,30.51,10.713],[0,0,7.943]),
    envelope(base,[170,170,22],[0,0,4]),envelope(base,[38,144,47],[-65,4,23]),
    envelope(io,[46,158,27],[0,0,-11])]
  const q=new T.Quaternion()
  node.frame=(t,portrait)=>{
    const lift=smooth(.009,.257,t),aside=smooth(.12,.333,t)
    const a=smooth(.342,.682,t),b=smooth(.386,.842,t),c=smooth(.566,.997,t)
    cooler.position.set(cpuX+(158+31*portrait)*aside,cpuY+68*b+31*aside+27*(b-c),datum+136*lift-45*c)
    cooler.rotation.set(-.298*c,.315*aside,-.097*c)
    logic.slots.open(smooth(.349,.479,t))
    modules.forEach((o,i)=>{
      const pull=smooth(.431+.031*(1-i),.668,t)
      const drift=smooth(.521+.049*(1-i),.849,t)
      const stagger=smooth(.517,.759,t)*(1-smooth(.805,.987,t))
      o.position.set(ramX[i]+(99+10*i+31*portrait)*drift+(i?38:-36)*stagger,ramY-(87-54*i)*drift-(i?5:17)*stagger,ramZ+(48+36*i)*pull-24*i*c)
      const roll=smooth(.548+.054*(1-i),.77+.069*(1-i),t)
      const fan=smooth(.694+.027*(1-i),.956+.041*(1-i),t)
      q.setFromEuler(new T.Euler(-.369*roll,tau/4*(1-roll)-.136*roll,tau/4*(1-fan)-.108*fan,'YXZ'))
      o.quaternion.copy(q)
    })
    plate.position.set(ssdX-77*c,ssdY-44*c,ssdZ+54*a+8*c)
    plate.rotation.set(-.393*c,-.118*c,-.122*c)
    const free=smooth(.574,.792,t),angle=.442*smooth(.471,.673,t)-.611*c
    drive.rotation.set(-.334*c,angle,-.094*c)
    drive.position.set(ssdX+38.1*(1-Math.cos(angle))-19*free+45*c,ssdY-52*c,
      ssdZ+38.1*Math.sin(angle)+13.71*free+19*c)
    am5.clamp(smooth(.376,.683,t))
    const up=smooth(.624,.858,t),drift=smooth(.726,.997,t)
    cpu.position.set(cpuX+39*drift,cpuY+140*drift,seat+78*up-16*c)
    cpu.rotation.set(-.344*drift,-.213*drift,.069*drift)
    io.position.set(-87.217-(63+32*portrait)*b,3.58+19*b,23.72+14*b)
    io.rotation.y=-tau/4+1.144*b
    base.position.z=retainer.position.z=-21*drift
    return {az:-28+15*aside,el:21+5*lift-6*b,bank:3-6*b+portrait*(4+78*aside),fill:.886+.027*b,
      exposure:1.073+.138*b,diffuse:.37*aside,tint:[.119,.174,.187]}
  }
  node.frame(0,0)
  return node
}
