import {batch,box,disc,group,random,smooth,tau} from './parts'
import {study,envelope,attach} from './model'
import {metal as M,finish} from './surfaces'
import {transistor} from './transistor'
import {deposited} from './crystal'
import {backlight} from './backlight'

const silicon=deposited(0x344155,.229,.76,.31,.84,.54,.89)
const nitride=deposited(0x193643,.325,.49,.37,.32,.88,.03)
const bare=deposited(0x566582,.214,.78,.41,.73,.72,.56)
const tungsten=deposited(0x9b9bab,.262,.92,.24,.78,.34,.23)
const electroplate=deposited(0xb97144,.218,.947,.32,.66,.186,.85)
const sublayer=deposited(0x764632,.206,.915,.411,.74,.38,.91)
const liner=finish(0xe7b060,.264,.863,.46)
const lowK=deposited(0x35576b,.188,.728,.47,.83,.64,.21)

// One etched patch. Layer positions, via footprints and route directions are
// specified in local illustrative units; spacing is expanded for the section.
function field() {
  const slab=group()
  const substrate=box(slab,silicon,42,30,1.62,0,0,-1.03,.23,2)
  box(slab,bare,41.83,29.83,.229,0,0,-.207,.07)
  box(slab,nitride,41.79,29.79,.18,0,0,-.065,.054)
  const rnd=random(124)
  for(let i=0;i<13;i++){
    const x=(i-6)*3.11
    for(let j=0;j<9;j++){
      const y=(j-4)*3.12
      if(rnd()<.06)continue
      for(const k of [-.84,-.29,.29,.84]){
        box(slab,bare,2.87,.259,.347,x,y+k,.19,.045)
        for(const a of [-.96,0,.96])box(slab,tungsten,.411,.29,.132,x+a,y+k,.407,.035)
      }
      box(slab,rnd()>.58?lowK:sublayer,.31,2.31,.463,x,y,.277,.05)
      for(const a of [-.92,.92])box(slab,tungsten,.282,2.22,.148,x+a,y,.494,.029)
    }
  }
  backlight(slab,substrate,.299,.37)
  return batch(slab)
}
const gauges=[.119,.164,.232,.317,.426,.676]
const pitch=[.416,.534,.834,1.14,1.671,2.66]
const redCopper=deposited(0xb85a34,.23,.94,.24,.7,.25,.78)
const orangeBus=deposited(0xe09456,.291,.93,.22,.81,.112,.26)
const vanadium=deposited(0x58444d,.231,.82,.273,.93,.48,.65)
const colors=[tungsten,vanadium,redCopper,electroplate,orangeBus,electroplate]
type Trace={offset:number,start:number,end:number,width:number}

function route(w:number,level:number){
  const result:Trace[]=[]
  const rnd=random(3687+level*419),horizontal=level%2===0
  const length=horizontal?41.36:29.21
  const width=horizontal?29.26:41.51
  const rows=Math.floor(width/pitch[level])
  for(let i=0;i<rows;i++){
    const offset=(i-(rows-1)/2)*pitch[level]
    const power=level>2?(i%6===0||i%6===1):i%14===1
    const scale=power?1.56:i%6===2?.78:1
    if(i%13===8&&level>1)continue
    let start=-length/2+(!power&&rnd()<.37?rnd()*length*.21:0)
    while(start<length*.5-2*w){
      let end=power?length*.5:Math.min(length*.5,start+length*(.054+.28*rnd()+level*.042))
      if(length*.5-end<2.4*w)end=length*.5
      result.push({offset,start,end,width:scale*w})
      start=end+w*(.87+rnd()*.56+Math.pow(rnd(),3)*9)
    }
  }
  return result
}

function interconnectPlane(level:number,layout:Trace[][]){
  const rails=group(),rnd=random(913*level+469),w=gauges[level]
  const horizontal=level%2===0
  for(const {offset,start,end,width} of layout[level]){
    const len=end-start,x=(end+start)/2
    const metal=colors[level]
    box(rails,level>1?sublayer:M.graphite,len,width+.04,w*.194,x,offset,w*.084,.038*w)
    box(rails,metal,len,width,w*.885,x,offset,w*.533,.123*w)
    if(level>1){
      box(rails,level>3?M.copper:M.bronze,len-w*.15,width*.91,w*.061,x,offset,w,.028*w)
      for(const side of [-1,1]){
        box(rails,level>3?liner:vanadium,len-w*.27,width*.062,w*.079,x,offset+side*width*.45,w,.022*w)
        if(level>3)box(rails,sublayer,len-.08*w,.073*width,.119*w,x,offset+side*width*.474,w*.293,.024*w)
      }
    }
    // Rows on alternate levels are rotated by 90 degrees. Project both
    // intervals before accepting any via so it cannot land in a missing wire.
    for(const next of layout[level+1]??[]){
      const u=horizontal?-next.offset:next.offset
      const v=horizontal?offset:-offset
      const size=Math.min(width,next.width),r=.402*size
      if(u<start+r||u>end-r||v<next.start+r||v>next.end-r)continue
      if(rnd()>(level<2?.135:level>3?.71:.29))continue
      const height=w*1.331
      disc(rails,level%2===0?tungsten:electroplate,r*.94,height,u,offset,w+height*.5,14,r*.875)
      disc(rails,sublayer,r*1.12,height*.19,u,offset,w*1.089,14,r*1.17)
      disc(rails,level>2?liner:bare,r*1.07,height*.13,u,offset,w+height*.936,14)
      if(level>2){
        disc(rails,level%2?tungsten:orangeBus,r*.915,height*.05,u,offset,w+height*.992,18)
        disc(rails,vanadium,r*.96,height*.11,u,offset,w+height*.233,14)
      }
    }
  }
  if(!horizontal)rails.rotation.z=tau/4
  return batch(rails)
}
export function interconnect(){
  const node=study('metal','金属互连')
  const base=field()
  node.body.add(base)
  node.body.scale.setScalar(.021)
  node.lens=true
  node.bounds.push(envelope(base,[42,30,2.41],[0,0,-.69]))
  const layout=gauges.map(route)
  const sheets=gauges.map((g,i)=>{
    const layer=interconnectPlane(i,layout)
    node.body.add(layer)
    const boxSize:[number,number,number]=i%2===0?[41.7,29.5,g*2.35]:[29.5,41.7,g*2.35]
    node.bounds.push(envelope(layer,boxSize,[0,0,g]))
    return layer
  })
  attach(node,transistor(),-4.44,8.25,-1.43)
  node.frame=(t,portrait)=>{
    const a=smooth(0,.83,t),b=smooth(.1,1,t)
    let height=.57
    for(let i=0;i<sheets.length;i++){
      height+=(4.83+portrait*2.46)*smooth(.05*(5-i),.758+.037*(5-i),t)
      sheets[i].position.z=height
      height+=gauges[i]*2.331
    }
    return {az:-27-36*a+54*portrait*b,el:36-14*a+39*portrait*b,bank:7-19*a+14*portrait*b,
      fill:.832+.021*b,exposure:.672,tint:[.481,.013,-.19]}
  }
  return node
}
