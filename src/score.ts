import {Euler,Vector3} from 'three'
import {compose,Orbit} from './camera'
import {cardOutline} from './card'
import {clamp,smooth} from './parts'
import type {Study} from './model'
import type {Director} from './director'

type Key = [number,number?,number?,number?,number?,number?,number?]
type Track = [number,...Key[]]
type Shot = {duration:number,at:number,node:Study,keys:number[][],back:boolean}
type Passage = {duration:number,at:number,node:Study,branch:Study,from:Orbit,to:Orbit,back:boolean}
type Clip = Shot | Passage
export type State={
  node:Study
  progress:number
  orbit:Orbit
  passage?:{branch:Study,from:Orbit,to:Orbit,step:number,sign:number}
}
// Uniform time knots. The first column advances the actual mechanism.
// Angle, tilt, roll and optional crop are independent of the scroll path.
const entrances:Record<string,Track>={
  computer:[16.7,[0,-3,-2,-1,1.058],[.034,-9,1,0,1.052],[.14,2,-1,0,1.03],
    [.249,17,-3,2,1.038],[.329,34,4,2,1.021],[.406,64,9,1],
    [.49,102,6,-1,1.025],[.537,128,3,-1,1.038],[.606,147,-3,-4,1.053],
    [.674,178,-5,-6,1.043],[.739,221,-11,-4,1.023],[.803,266,-15,-4,1.013],
    [.855,305,-15,1],[.928,343,-7,0],[1,360,0,0,1.042]],
  card:[9.9,[0,-24,-9,-4,1.09],[.006,-11,-4,-1,1.076],[.043,2,1,1,1.035],[.117,9,2,2,1.011],
    [.26,10,4,2],[.421,5,2,1],[.558,-1,-2,-1],[.724,-5,-5,-3,1.032],
    [.903,-5,-3,-2,1.049],[1,2,1,1,1.026]],
  board:[7.3,[0,27,8,4,1.121],[.036,16,4,2,1.087],[.192,4,1,0,1.039],[.413,-5,1,-2],
    [.651,-8,-2,-3,1.021],[.863,-4,-2,-2,1.035],[1,5,2,1,1.046]],
  package:[6.74,[0,-16,7,-8,1.153],[.038,-7,2,-3,1.095],[.217,4,-5,-1,1.012],[.453,12,-7,2],
    [.71,12,-5,4],[.941,4,1,1,1.034],[1,-6,4,-3,1.065]],
  die:[7.62,[0,-19,-12,5,1.145],[.123,-10,-6,3,1.065],[.251,1,-2,1,1.034],
    [.443,8,3,0,1.052],[.624,12,6,-1,1.071],[.814,9,8,-3,1.049],[.969,2,4,-3,1.061],[1,-5,1,1,1.1]],
  metal:[8.1,[0,-15,7,-3,1.109],[.053,-5,4,1,1.06],[.168,6,2,3,1.021],[.34,11,1,5],
    [.521,12,1,4],[.708,5,-1,0,1.019],[.909,-4,-3,-2,1.043],[1,-13,-6,-5,1.057]],
  fin:[8.7,[0,21,-7,-4,1.126],[.041,11,-3,-2,1.074],[.185,1,1,1,1.035],[.397,-7,4,3,1.006],
    [.579,-12,5,5],[.779,-9,4,3,1.018],[.94,1,0,1,1.045],[1,13,-6,-2,1.065]],
  mainboard:[10.7,[0,26,1,-3,1.075],[.092,15,-4,-4,1.037],[.211,5,-4,-2],
    [.317,-3,-3,0,1.057],[.346,-12,-5,3,1.071],[.454,-16,-2,3,1.018],
    [.627,-12,2,2],[.763,-6,7,0],[.916,1,2,-2,1.016],[1,7,-1,1,1.038]],
  socket:[7.14,[0,-29,-8,4,1.091],[.136,-11,-3,3,1.047],[.352,2,4,0],[.61,11,3,-2],[.859,7,1,-2,1.025],[1,1,-4,1,1.07]],
  contact:[6.75,[0,9,0,3,1.124],[.145,4,-2,1,1.08],[.493,-4,-1,-1],[.737,-11,2,-2],[.892,-9,1,0,1.072],[1,0,0,1,1.084]],
  'fan-l':[7.6,[0,22,4,-4,1.122],[.091,11,2,-2,1.068],[.238,1,-1,0],[.423,-6,0,2],
    [.617,-12,-2,4],[.864,-3,-1,3,1.022],[1,11,4,1,1.012]],
  pipe:[7.93,[0,-7,-3,4,1.041],[.182,0,-1,1],[.412,9,1,-2],[.617,12,2,-3],[.842,1,0,-1,1.047],[1,-9,-4,1,1.061]],
  cpu:[6.9,[0,17,8,-4,1.093],[.111,9,5,-2,1.038],[.311,1,-2,1],[.519,-6,-3,3],[.779,-9,-3,4,1.021],[1,-2,2,0,1.045]],
  reservoir:[7.51,[0,21,-3,7,1.055],[.131,8,-1,3,1.031],[.307,-5,1,-2],[.503,-11,5,-1],
    [.704,-8,0,0],[.893,2,-3,3,1.025],[1,9,-5,4,1.03]],
  stack:[7.71,[0,-9,8,5,1.078],[.206,-4,3,2,1.027],[.452,4,-3,-1],[.697,12,-7,-4,1.023],
    [.923,9,-4,-3,1.025],[1,2,-2,1,1.048]]
}
const pageOrder:Record<string,string[]>={
  computer:['card','mainboard','supply','harness','case'],
  card:['board','shroud','cooler','bracket'],
  board:['package','memory','laminate','ports'],
  mainboard:['cpu','socket','ssd','dimm','io','logic','air'],
  supply:['converter','psufan','distributor'],
  converter:['reservoir','isolation','inductor']
}
const mainPath=['computer','card','board','package','die','metal','fin']
const normalize=(v:Key)=>[v[0],v[1]??0,v[2]??0,v[3]??0,v[4]??1,v[5]??0,v[6]??0]
function orbitOf(v:number[]){
  const a=new Orbit(),rad=Math.PI/180
  a.q.setFromEuler(new Euler(v[2]*rad,v[1]*rad,v[3]*rad,'YXZ'))
  a.zoom=v[4]
  a.pan.set(v[5],v[6])
  return a
}
// Monotone cubic tangents prevent the film from accidentally reclosing a
// latch at a hold, and let the camera continue moving during those holds.
function atKeys(keys:number[][],t:number){
  const f=clamp(t)*(keys.length-1)
  const left=Math.min(Math.floor(f),keys.length-2)
  const u=f-left
  const lo=keys[left],hi=keys[left+1],prev=keys[left-1],next=keys[left+2]
  const slope=(x:number,y:number)=>x*y<=0?0:2*x*y/(x+y)
  return lo.map((x,i)=>{
    const y=hi[i],d=y-x
    const a=prev?slope(x-prev[i],d):0,b=next?slope(d,next[i]-y):0
    return x+u*(a+u*(3*d-2*a-b+u*(a+b-2*d)))
  })
}
function shotFor(node:Study,index:number){
  const d=index%2===0?-1:1
  const [length,...keys]=entrances[node.id]||[5.7,
    [0,12*d,5,-5*d,1.048],[.149,5*d,1,-2*d,1.024],[.433,-3*d,-1,1*d],
    [.72,-8*d,-3,3*d],[.935,-5*d,-2,d,1.023],[1,d,1,-d,1.028]] as Track
  const path=keys.map(normalize)
  return {duration:length,at:0,node,keys:path,back:false}
}
function returnShot(node:Study,start:number[],end:number[],i:number){
  const d=i%2===0?-1:1
  const path=[end,normalize([.796,d*14,-4,3*d]),normalize([.433,22*d,2,5*d]),
    normalize([.13,4*d,6,3*d]),start]
  if(node.id==='computer')path.splice(0,4,normalize([1,0,0,0,1.042]),normalize([.873,-9,-4,3]),normalize([.617,-13,-8,4]),
    normalize([.387,-4,-6,1]),normalize([.249,8,3,-1,1.049]),normalize([.079,1,8,-3,1.045]))
  return {duration:node.id==='computer'?7.64:node.id==='card'?5.5:3.86,at:0,node,keys:path,back:true}
}
// Slow the high-contrast run across the die. The last part of the
// logarithmic zoom already decelerates sharply, so spend its extra
// time on the approach. Keep the actual scroll gesture linear.
function throughDie(branch:Study){return branch.id==='metal'||branch.id==='fin'}
function passageTime(branch:Study,t:number){
  return throughDie(branch) ? .75*t+.25*t**8 : t
}
function passageClock(branch:Study,step:number){
  if(step===0||step===1||!throughDie(branch))return step
  let lo=0,hi=1
  for(let i=0;i<24;i++){
    const mid=(lo+hi)*.5
    if(passageTime(branch,mid)<step)lo=mid
    else hi=mid
  }
  return (lo+hi)*.5
}
export class Score {
  clips:Clip[]=[]
  length=0
  constructor(root:Study,long=false){
    const append=(clip:Clip)=>{clip.at=this.length;this.clips.push(clip);this.length+=clip.duration}
    let i=0
    const write=(node:Study,track:Shot)=>{
      append(track)
      const ends=track.keys.at(-1)!
      const parentOrbit=orbitOf(ends)
      const order=pageOrder[node.id]
      const branches=long?[...node.branches]:node.branches.filter(n=>mainPath.includes(n.id))
      if(order)branches.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
      for(const branch of branches){
        const next=shotFor(branch,++i)
        const move={node,branch,from:parentOrbit,to:orbitOf(next.keys[0]),at:0,back:false,duration:branch.lens?4.32:3.119}
        append(move)
        write(branch,next)
        append({...move,back:true,duration:branch.lens?3.28:2.36})
      }
      append(returnShot(node,track.keys[0],ends,i))
    }
    write(root,shotFor(root,0))
  }
  sample(seconds:number):State{
    const time=seconds>=0?seconds%this.length:(seconds%this.length+this.length)%this.length
    const clip=this.clips.find(c=>time<c.at+c.duration)??this.clips[0]
    const t=clamp((time-clip.at)/clip.duration)
    if('keys' in clip){
      const pose=atKeys(clip.keys,t)
      return {node:clip.node,progress:clamp(pose[0]),orbit:orbitOf(pose)}
    }
    return {node:clip.node,progress:1,orbit:new Orbit(),passage:{branch:clip.branch,
      from:clip.from,to:clip.to,step:passageTime(clip.branch,clip.back?1-t:t),sign:clip.back?-1:1}}
  }
  locate(node:Study,p:number,passage?:{branch:Study,step:number,sign:number}|null){
    if(passage){
      const back=passage.sign<0
      const clip=this.clips.find(c=>'branch' in c&&c.branch===passage.branch&&c.back===back)
      if(clip){
        const elapsed=passageClock(passage.branch,passage.step)
        return clip.at+(back?1-elapsed:elapsed)*clip.duration
      }
    }
    const clip=this.clips.find(c=>c.node===node&&'keys' in c&&!c.back)
    if(!clip||!('keys' in clip))return 0
    if(p===0)return clip.at
    let lo=0,hi=1
    for(let k=0;k<22;k++){
      const t=(lo+hi)*.5
      if(atKeys(clip.keys,t)[0]<p)lo=t
      else hi=t
    }
    return clip.at+clip.duration*lo
  }
}

// One continuous turn with periodic camera velocity. During the two side
// views, keep the layers horizontal on a wide display and stack them on a
// narrow one. Interpolate the angles before constructing the quaternion.
export class Revolution {
  readonly length=30
  readonly clips
  private card:Study
  private aspect:()=>number
  private horizontal:number[][]
  private vertical:number[][]
  private panorama:number[][]
  constructor(card:Study,aspect:()=>number){
    this.card=card
    this.aspect=aspect
    this.clips=[{at:0,duration:this.length,node:card}]
    const loop=(poses:Key[])=>{
      const knots=poses.map(normalize)
      const shift=(key:number[],a:number)=>key.map((v,i)=>i===1?v+a:v)
      return [shift(knots.at(-1)!,-360),...knots,shift(knots[0],360),shift(knots[1],360)]
    }
    this.horizontal=loop([
      [0,-5,0,-3,1.045],[.021,10,6,1,1.043],[.119,30,12,4,1.045],[.259,49,12,2,1.05],
      [.391,67,8,0,1.08],[.459,86,-1,5,1.093],[.518,108,-8,18,1.134],[.573,122,-11,31,1.218],
      [.619,138,-17,26,1.17],[.69,164,-22,5,1.136],[.736,186,-22,-6,1.112],[.76,204,-27,-11,1.096],
      [.779,228,-22,-25,1.073],[.764,249,-14,-41,1.096],[.723,267,-7,-56,1.106],[.731,286,-1,-63,1.093],
      [.81,303,2,-63,1.106],[.871,316,-4,-55,1.126],[.924,327,-11,-34,1.113],[.98,340,-11,-15,1.053],
      [.909,352,-4,-2,1.033],[.66,352,2,4,1.045],[.353,345,4,4,1.061],[.101,341,2,1,1.053],
      [.017,346,1,-2,1.045]
    ])
    this.vertical=loop([
      [0,-6,0,-9,1.026],[.031,8,3,-15,1.045],[.088,25,8,-26,1.069],[.178,43,10,-28,1.084],
      [.246,61,9,-18,1.077],[.297,80,3,-10,1.084],[.361,98,-4,-23,1.078],[.418,121,-9,-45,1.076],
      [.487,143,-17,-51,1.062],[.613,164,-22,-37,1.039],[.736,185,-21,-17,1.03],[.739,202,-15,1,1.039],
      [.656,224,-7,17,1.05],[.581,242,-4,32,1.065],[.504,260,-3,43,1.09],[.462,277,-1,43,1.091],
      [.512,291,4,35,1.078],[.605,306,9,27,1.06],[.782,321,6,18,1.05],[.905,335,3,9,1.044],
      [.822,346,0,1,1.044],[.637,349,2,-9,1.05],[.463,345,9,-26,1.08],[.272,340,5,-27,1.047],
      [.097,344,3,-15,1.023]
    ])
    this.panorama=loop([
      [0,-5,2,-5,1.06],[.017,10,4,-1,1.053],[.074,30,6,2,1.04],[.156,49,9,2,1.042],
      [.246,67,9,4,1.058],[.319,86,4,5,1.069],[.403,108,-3,7,1.081],[.483,122,-9,9,1.074],
      [.54,138,-14,10,1.06],[.64,164,-19,8,1.031],[.71,186,-22,6,1.028],[.759,204,-28,3,1.024],
      [.747,228,-25,-4,1.047],[.659,249,-17,-6,1.062],[.521,267,-9,-8,1.071],[.421,286,-2,-9,1.054],
      [.348,303,3,-11,1.047],[.388,316,5,-10,1.058],[.57,327,7,-7,1.061],[.808,340,6,-3,1.04],
      [.927,352,3,-2,1.031],[.73,352,2,-5,1.03],[.45,345,1,-8,1.068],[.209,341,6,-9,1.066],
      [.048,346,4,-7,1.056]
    ])
  }
  private pose(seconds:number,aspect:number){
    const u=seconds/this.length
    const t=(1+(u-Math.floor(u))*(this.horizontal.length-3))/(this.horizontal.length-1)
    const portrait=1-smooth(.63,1.23,aspect),wide=smooth(1.78,2.28,aspect)
    const pose=atKeys(this.horizontal,t)
    if(portrait||wide){
      const alt=atKeys(wide?this.panorama:this.vertical,t)
      for(let i=0;i<pose.length;i++)pose[i]+=(alt[i]-pose[i])*(wide||portrait)
    }
    const room=smooth(1.41,1.75,aspect)*(1-smooth(1.8,2.07,aspect))
    pose[4]=Math.min(pose[4],1.05+.18*room)
    return {node:this.card,progress:clamp(pose[0]),orbit:orbitOf(pose)}
  }
  private outline=cardOutline()
  private lastAspect=0
  private track=new Map<number,{focus:Vector3,lens:number,distance:number}>()
  sample(seconds:number):State{
    const aspect=this.aspect()
    if(this.lastAspect!==aspect){
      this.lastAspect=aspect
      this.track.clear()
    }
    const shot=this.pose(seconds,aspect)
    const measure=({progress,orbit}:State)=>compose(this.outline,progress,aspect,orbit)
    const view=measure(shot)
    // At a change of supporting corner an exact fit can cause a sudden
    // zoom. Average the path in camera space on both sides of the current
    // instant. The cache is periodic, bounded, and independent of playback.
    const rate=14,x=seconds*rate,n=this.length*rate
    const center=new Vector3()
    let lens=0,distance=0,total=0
    for(let k=Math.round(x)-9;k<=Math.round(x)+9;k++){
      const tick=((k%n)+n)%n
      let point=this.track.get(tick)
      if(!point){
        const m=measure(this.pose(tick/rate,aspect))
        point={focus:m.focus,lens:Math.log(m.zoom),distance:Math.log(m.span)}
        this.track.set(tick,point)
      }
      const w=Math.exp(-.5*((k-x)/2.04)**2)
      lens+=w*point.lens
      distance+=w*point.distance
      center.addScaledVector(point.focus,w)
      total+=w
    }
    // Blend the physical distance and the focal length separately. A
    // zoom alone cannot stabilize the different depths in an exploded view.
    const offset=center.divideScalar(total).sub(view.focus).divideScalar(view.span)
    shot.orbit.trim.set(offset.x,offset.y,offset.z,Math.exp(distance/total)/view.span-1)
    shot.orbit.zoom=Math.exp(lens/total)
    return shot
  }
}
export function project(director:Director,state:State){
  const {passage,node,orbit,progress}=state
  if(node!==director.current)director.select(node)
  if(passage)director.bridge(passage.branch,smooth(0,1,passage.step),passage.from,passage.to)
  else director.draw(progress,orbit)
}

