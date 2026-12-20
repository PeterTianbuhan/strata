import {Euler} from 'three'
import {Orbit} from './camera'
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
      from:clip.from,to:clip.to,step:clip.back?1-t:t,sign:clip.back?-1:1}}
  }
  locate(node:Study,p:number,passage?:{branch:Study,step:number,sign:number}|null){
    if(passage){
      const back=passage.sign<0
      const clip=this.clips.find(c=>'branch' in c&&c.branch===passage.branch&&c.back===back)
      if(clip)return clip.at+(back?1-passage.step:passage.step)*clip.duration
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
export function project(director:Director,state:State){
  const {passage,node,orbit,progress}=state
  if(node!==director.current)director.select(node)
  if(passage)director.bridge(passage.branch,smooth(0,1,passage.step),passage.from,passage.to)
  else director.draw(progress,orbit)
}

