import * as T from 'three'
import {group, batch, box, circle, disc, ring, plate, rectangle, smooth, tau, type Parent} from './parts'
import {metal as M, finish, mark} from './surfaces'
import {study, attach, envelope} from './model'
import {fan} from './fan'
import {screw} from './fasteners'

const alloy=finish(0x787974,.295,.88,1.25)
const anodized=finish(0x313336,.405,.55,.94)
const fanX=70.3
const lining=finish(0x232428,.433,.68,.52)

// These lobes and the rounded notch at the waist define the two continuous
// surfaces of the cast aluminium surround. Also used on the reverse side.
function lobe(inset:number) {
  const s=new T.Shape()
  const edge=117.5-inset, v=46.55-inset, k=6.3+1.43*inset
  s.moveTo(edge,33)
  s.quadraticCurveTo(edge,v,104,v)
  s.lineTo(60,v)
  s.bezierCurveTo(51,v,48,v-.98,42,v-7.1)
  s.lineTo(k,4.63)
  s.quadraticCurveTo(k-4.27,0,k,-4.63)
  s.lineTo(42,-v+7.1)
  s.bezierCurveTo(48,-v+.98,51,-v,60,-v)
  s.lineTo(104,-v)
  s.quadraticCurveTo(edge,-v,edge,-33)
  s.closePath()
  return s
}
function outline() {
  const s=new T.Shape()
  s.moveTo(-120.45,33.5)
  s.quadraticCurveTo(-120.45,49.35,-104.6,49.35)
  s.lineTo(-58,49.35)
  s.bezierCurveTo(-48,49.35,-45,47.75,-40,43.1)
  s.lineTo(-6,9.6);s.quadraticCurveTo(0,3.92,6,9.6)
  s.lineTo(40,43.1);s.bezierCurveTo(45,47.75,48,49.35,58,49.35)
  s.lineTo(104.6,49.35);s.quadraticCurveTo(120.45,49.35,120.45,33.5)
  s.lineTo(120.45,-33.5);s.quadraticCurveTo(120.45,-49.35,104.6,-49.35)
  s.lineTo(58,-49.35);s.bezierCurveTo(48,-49.35,45,-47.75,40,-43.1)
  s.lineTo(6,-9.6);s.quadraticCurveTo(0,-3.92,-6,-9.6)
  s.lineTo(-40,-43.1);s.bezierCurveTo(-45,-47.75,-48,-49.35,-58,-49.35)
  s.lineTo(-104.6,-49.35);s.quadraticCurveTo(-120.45,-49.35,-120.45,-33.5)
  s.closePath()
  return s
}
function reflect(s:T.Shape) {
  const points=s.getPoints(14).map(p=>new T.Vector2(-p.x,p.y))
  return new T.Path(points)
}
function rim(p:Parent,z:number) {
  const s=outline()
  s.holes=[lobe(-.19),reflect(lobe(-.19))]
  plate(p,alloy,s,3.13,0,0,z,.48,20,4)
}
function insert(p:Parent,z:number) {
  const s=new T.Shape()
  s.moveTo(-44.4,46)
  s.lineTo(-5.44,7.46)
  s.quadraticCurveTo(0,2.02,5.44,7.46)
  s.lineTo(44.4,46)
  s.closePath()
  for(const dir of [1,-1]) {
    const g=group(p)
    if(dir<0) g.rotation.z=Math.PI
    plate(g,M.obsidian,s,1.3,0,0,z-.85,.2)
    plate(g,anodized,s,1.2,0,0,z-.1,.32)
  }
}
function sides(p:Parent) {
  for(const dir of [-1,1]) {
    const g=group(p)
    if(dir<0)g.rotation.z=tau/2
    const s=new T.Shape()
    s.moveTo(48,-49.34);s.lineTo(104.5,-49.34)
    s.quadraticCurveTo(120.45,-49.34,120.45,-33.45)
    s.lineTo(120.45,33.45);s.quadraticCurveTo(120.45,49.34,104.5,49.34)
    s.lineTo(48,49.34);s.lineTo(48,47.16);s.lineTo(104.5,47.16)
    s.quadraticCurveTo(118.24,47.16,118.24,33.45)
    s.lineTo(118.24,-33.45);s.quadraticCurveTo(118.24,-47.16,104.5,-47.16)
    s.lineTo(48,-47.16);s.closePath()
    if(dir<0){
      // Leave the exhaust side open to the bracket instead of sealing the fins.
      s.lineTo(48,-49.34)
      for(const y of [1,-1]){
        const end=new T.Shape()
        end.moveTo(48,49.34*y)
        end.lineTo(104.5,49.34*y)
        end.quadraticCurveTo(120.45,49.34*y,120.45,33.45*y)
        end.lineTo(118.24,33.45*y)
        end.quadraticCurveTo(118.24,47.16*y,104.5,47.16*y)
        end.lineTo(48,47.16*y)
        end.closePath()
        plate(g,alloy,end,33.91,0,0,15,.49,16,4)
      }
    }else{
      plate(g,alloy,s,33.91,0,0,15,.49,16,4)
      box(g,lining,.69,67,32.9,117.45,0,15,.245)
      for(const y of [-32,32]){
        const plug=group(g,120.93,y,9)
        plug.rotation.y=tau/4
        disc(plug,M.obsidian,1.69,.1,0,0,.041,48)
        ring(plug,M.steel,1.706,.116,0,0,.086,48)
        disc(plug,lining,1.27,.08,0,0,.118,44)
        ring(plug,M.nickel,1.086,.066,0,0,.166,40)
        disc(plug,M.black,.97,.043,0,0,.196,36)
      }
    }
    for(const side of [-1,1]) {
      box(g,lining,56.22,.66,33.24,76.63,46.443*side,15,.29)
      const rail=group(g,0,46.5*side,15)
      box(rail,M.graphite,3.6,2,31,52.3,0,0,.38)
      for(const v of [-12.5,12.5])screw(rail,52.28,0,v,.61)
    }
  }
  // The centre of the frame rolls over to meet the two narrow exhaust slots.
  for(const side of [-1,1]) {
    const edge=group(p,0,side*48.37,15)
    edge.rotation.x=-side*tau/4
    const shape=rectangle(94,36.9,2.86)
    const d=side===1?-9:9
    for(const dy of [-2.5,2.5]) shape.holes.push(rectangle(60,2.6,1.04,d,dy))
    if(side>0)shape.holes.push(rectangle(21.3,20.6,1.8,33,2.32))
    plate(edge,anodized,shape,2.5,0,0,0,.52)
    for(const dy of [-2.5,2.5]){
      box(edge,M.black,61.4,2.93,.78,d,dy,-2)
      for(let i=0;i<31;i++)box(edge,M.smoke,.21,2.71,.21,d-29+i*1.93,dy,-1.52)
    }
    if(side>0){
      const socket=group(edge,33,2.32,-1.76)
      const plug=rectangle(20.5,17.2,1.18)
      for(let j=0;j<6;j++)for(const y of [-1,1]){
        const x=(j-2.5)*3.07
        plug.holes.push(rectangle(2.65,2.79,.22,x,y*1.61))
        box(socket,M.black,2.81,3,.26,x,y*1.61,-7.63)
        box(socket,M.gold,.56,.68,5.16,x,y*1.61,-4.92,.12)
      }
      for(let j=0;j<4;j++){
        plug.holes.push(rectangle(1.31,1.21,.07,(j-1.5)*1.87,4.35))
        box(socket,M.gold,.34,.43,3.55,(j-1.5)*1.87,4.35,-2.86)
      }
      plate(socket,M.soft,plug,8.55,0,0,-3.32,.105,4)
      box(socket,M.carbon,10.3,1.48,.98,0,-5.5,1.15,.36)
      const word=mark(p,'GEFORCE RTX',47.7,7.4,79,49.89,15,'#e3e0db',700)
      word.rotation.x=-Math.PI/2
    }
    for(const x of [-47.56,47.56])box(edge,M.carbon,.41,31,.5,x,0,.27,.1)
    for(const q of [-1,1]) box(edge,anodized,91,3.69,3.75,0,16.38*q,-.144,1.81,4)
  }
}
export function shroud() {
  const node=study('shroud','风罩')
  const frame=group(node.body)
  rim(frame,33.39)
  sides(frame)
  const bridge=group(frame)
  insert(bridge,32.56)
  const carrier=group(node.body)
  for(const d of [-1,1]){
    const g=group(carrier)
    if(d<0)g.rotation.z=Math.PI
    const s=lobe(.41)
    s.holes.push(circle(46.34,fanX,0))
    plate(g,M.graphite,s,2.08,0,0,32.01,.18,68)
    const r=circle(46.54,fanX)
    r.holes.push(circle(45.95,fanX))
    plate(g,M.obsidian,r,10.93,0,0,27.94,.075,60)
    const mount=circle(17.168,fanX)
    mount.holes.push(circle(13.137,fanX))
    plate(g,M.graphite,mount,1.21,0,0,20.508,.161,42)
    ring(g,M.smoke,16.347,.188,fanX,0,19.936,92)
    for(let i=0;i<3;i++){
      const g2=group(g,fanX,0,0)
      g2.rotation.z=i*tau/3+.4+(d<0?Math.PI:0)
      box(g2,M.graphite,33.62,3.52,1.54,31.96,-.07,20.49,.49)
      disc(g2,M.smoke,2.715,.748,17.08,0,19.57,36)
      disc(g2,M.obsidian,1.12,.908,17.08,0,19.556,28)
      box(g2,M.smoke,29.5,.29,.17,31,1.08,21.26,.059)
      box(g2,M.graphite,4,4,3,45.9,0,21.79,.46)
    }
  }
  batch(frame);batch(carrier)
  const left=attach(node,fan('fan-l'),-fanX,0,28.31)
  const right=attach(node,fan('fan-r'),fanX,0,28.31)
  node.bounds=[envelope(frame,[242,100,38],[0,0,16]),envelope(left,[92,92,13],[0,0,0],true),
    envelope(right,[92,92,13],[0,0,0],true),envelope(carrier,[235,93,13],[0,0,27])]
  node.frame=(t,portrait,wide=0)=>{
    const a=smooth(.02,.74,t),b=smooth(.16,1,t)
    const rise=portrait*smooth(.085,.761,t)
    const sweep=portrait*smooth(.068,.376,t)*(1-smooth(.384,.756,t))
    const spread=wide*smooth(.086,.99,t)
    const unfold=wide*smooth(.382,.981,t)
    left.position.z=28.31+83*a+21*b+204*rise+204*spread
    right.position.z=28.31+75*b+29*a+204*rise+204*spread
    left.rotation.x=right.rotation.x=-.274*b+.156*unfold
    left.rotation.y=right.rotation.y=-.48*unfold
    left.position.z-=27*unfold
    right.position.z+=27*unfold
    frame.rotation.y=carrier.rotation.y=-.327*unfold
    left.rotation.z=a*1.52
    right.rotation.z=b*1.52
    carrier.position.z=43*b+72*rise+73*spread
    
    frame.position.z=-45*b-88*rise-102*spread
    return {az:-26-(15+22*wide)*a+portrait*a*32+26*sweep,el:18+(41-46*wide)*b+11*sweep,bank:(3-32*b+26*spread)*(1-portrait)+portrait*(66-71*smooth(.081,.654,t)),fill:.861+.038*portrait,reflector:1.02,exposure:.97+.163*b}
  }
  return node
}
export function backplate() {
  const g=group()
  rim(g,-3.4)
  insert(g,-2.8)
  const trim=group(g)
  trim.rotation.z=Math.PI
  plate(trim,M.carbon,lobe(.48),1.24,0,0,-2.69,.28)
  for(let i=0;i<73;i++){
    const x=6+1.525*i
    const h=Math.min(89,1.96*(x-3),87-.16*Math.max(0,x-105)**2)
    box(trim,M.graphite,.67,h,.96,x,0,-3.52,.26)
  }
  const word=mark(g,'RTX 5070',23.26,4.85,-22.9,33.96,-4.321,'#aaa9a8',500)
  word.rotation.set(0,Math.PI,-2.36,'YXZ')
  const maker=mark(g,'NVIDIA',6.34,1.49,-36.87,-37.78,-4.985,'#535355',700)
  maker.rotation.set(0,Math.PI,-.783,'YXZ')
  // Broken arcs on the inside surround the threaded mounting bosses.
  for(const [x,y] of [[-65,23],[-65,-23],[-19,23],[-19,-23],[-109,40],[-109,-40]]){
    if(Math.abs(x)<Math.abs(y)+6)continue
    disc(g,M.graphite,2.71,.72,x,y,-1.82,32)
    ring(g,M.smoke,2.43,.178,x,y,-1.44,32)
    disc(g,M.black,.89,.13,x,y,-1.406,24)
  }
  return batch(g)
}
