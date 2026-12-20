import * as T from 'three'
import {attach,envelope,study} from './model'
import {batch,box,disc,group,orb,pipe,plate,rectangle,random,sheet,smooth} from './parts'
import {metal as M,finish,etching,mark} from './surfaces'
import {flashStack} from './flash'
import {throughSilicon} from './backlight'
import {land} from './lands'

const seal=finish(0x232224,.491,.292,1.272)
const resin=finish(0x162522,.414,.439,.728)
const foil=finish(0xcaa562,.382,.845,.637)
const wafer=finish(0x353746,.186,.821,.463)
const glue=finish(0x3d3737,.421,.72,.859)
const xOffset=(i:number)=>-.832+.215*(i<8?i:15-i)
const height=(i:number)=>.557+.0506*i
const fingers=Array.from({length:43},(_,i)=>(i-21)*.266)
function mask(){
  const map=etching(1344,1680,c=>{
    const rnd=random(7152)
    c.fillStyle='#172026';c.fillRect(0,0,1344,1680)
    for(let i=0;i<9;i++){
      const k=6+i*3
      c.strokeStyle=i%2?'#986137':'#9f8959';c.lineWidth=i%3?2:1
      c.strokeRect(k,k,1344-2*k,1680-2*k)
    }
    for(let u=0;u<2;u++){
      c.save()
      if(u){c.translate(1344,1680);c.rotate(Math.PI)}
      for(let i=0;i<4;i++){
        const x=42+i*319
        c.fillStyle='#976624';c.fillRect(x,44,307,718)
        c.fillStyle='#182c37';c.fillRect(x+2,46,303,714)
        for(let row=0;row<20;row++){
          const y=51+row*35
          for(let k=0;k<4;k++){
            const xx=x+6+74*k
            c.fillStyle='hsl('+(184+19*k)+',48%,'+(31+rnd()*16)+'%)'
            c.fillRect(xx,y,71,31)
            c.fillStyle='rgba(1,21,51,.72)'
            for(let j=0;j<16;j++)c.fillRect(xx+j*4.5,y,2,31)
            c.fillStyle='#a2875f';c.fillRect(xx+71,y,1.36,31)
            c.fillRect(xx+1,y+1,69,1)
          }
        }
      }
      for(let i=0;i<97;i++){
        for(let j=0;j<9;j++){
          c.fillStyle=['#cf975e','#a76d36','#666d72','#423444','#8a9561'][Math.floor(rnd()*5)]
          c.fillRect(46+i*13,769+j*6,3+rnd()*14,3+rnd()*6)
        }
      }
      c.fillStyle='#bc985a'
      for(let j=0;j<211;j++)c.fillRect(47+j*5.8,828,j%4===0?3:1.6,11)
      c.restore()
    }
  })
  const m=finish(0xffffff,.246,.763,.467)
  m.map=m.bumpMap=m.emissiveMap=map
  m.bumpScale=.021;m.emissive.set(0xffffff);m.emissiveIntensity=.372
  const base=m.onBeforeCompile
  m.customProgramCacheKey=()=>'flash-mask'
  m.onBeforeCompile=function(s,obj){
    base.call(this,s,obj)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float wave=dot(normalize(vViewPosition),vec3(.74,.432,.116))+.638*vMapUv.x-.248*vMapUv.y;
      vec3 scatter=.5+.48*cos(6.283185*(wave+.141*diffuseColor.r)+vec3(.29,2.47,4.52));
      outgoingLight+=scatter*(.043+.54*diffuseColor.g+.22*diffuseColor.r);
      float skim=1.-smoothstep(.013,.179,abs(dot(normalize(vViewPosition),normal)));
      vec3 rim=.111+.103*cos(vec3(4.14,2.61,.173)+6.283185*wave);
      outgoingLight+=skim*(rim+.063)/(1.+5.*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b));
      #include <opaque_fragment>
    `)
  }
  return m
}

// Hold arc length fixed as the flexible die-attach film leaves the back.
// The wafer stays flat. The moving bend and release are staged to expose
// a layer that would normally be bonded into the finished package.
function adhesive(parent:T.Group,silicon:T.Texture){
  const w=10.612,h=13.113,segments=128
  const geometry=new T.BoxGeometry(w,h,.0098,1,segments,1)
  const film=finish(0x693119,.226,.487,.626)
  const seated={value:1}
  const decorate=film.onBeforeCompile
  film.customProgramCacheKey=()=>'attach-film'
  film.onBeforeCompile=function(s,renderer){
    decorate.call(this,s,renderer)
    s.uniforms.arrayMask={value:silicon}
    s.uniforms.seated=seated
    s.fragmentShader='uniform sampler2D arrayMask; uniform float seated;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float skim=1.-abs(dot(normal,normalize(vViewPosition)));
      vec3 edge=vec3(1.,.518,.157)*pow(skim,2.);
      float band=.5+.5*cos(dot(normal,vec3(1.7,1.26,-1.91))*3.41);
      outgoingLight+=edge*(.233+.218*band)+vec3(.031,.014,.004);
      outgoingLight+=vec3(.014,.021,.032)*band;
      // Only the footprint still bonded to the die can transmit its image.
      vec2 dieUV=.5+partPos.xy/vec2(10.593,13.078);
      float contact=seated*(1.-smoothstep(.029,.233,abs(partPos.z)));
      vec3 imprint=texture2D(arrayMask,dieUV,.693).rgb;
      float stripe=partPos.y*.16+partPos.x*.112+dot(normalize(vViewPosition),vec3(.94,.36,.11));
      float soft=.5+.5*cos(4.13*stripe-.73);
      vec3 transmitted=vec3(1.,.45,.116)*dot(imprint,vec3(.32,.67,.24));
      outgoingLight*=.82+.141*soft;
      outgoingLight+=contact*(.11+.435*soft)*transmitted;
      outgoingLight+=vec3(.17,.076,.026)*exp(-17.*stripe*stripe);
      #include <opaque_fragment>
    `)
  }
  const strip=new T.Mesh(geometry,film)
  strip.castShadow=strip.receiveShadow=true
  parent.add(strip)
  const extent=envelope(strip,[w,h,.0098])
  const base=geometry.attributes.position.clone(),norm=geometry.attributes.normal.clone()
  const pos=geometry.getAttribute('position') as T.BufferAttribute,normal=geometry.getAttribute('normal') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
  const keys=Array.from({length:pos.count},(_,i)=>Math.round((.5-base.getY(i)/h)*segments))
  const section=Array.from({length:segments+1},()=>({y:0,z:0,c:0,s:0}))
  const points:T.Vector3[]=[]
  for(let i=0;i<=segments;i+=4)for(const side of [-1,1])points.push(new T.Vector3(side*w*.5,0,0))
  extent.points=points
  let previous=-1
  function bend(progress:number){
    if(progress===previous)return
    previous=progress
    seated.value=1-smooth(.693,.761,progress)
    const peel=smooth(.23,.966,progress)
    const loose=smooth(.703,1,progress)
    const front=1-peel
    const angle=(u:number)=>2.307*smooth(front,front+.277,u)-.614*loose*smooth(.43,1,u)
      +.286*loose*smooth(.017,.53,u)
    let y=h*.5,z=-.0244
    for(let i=0;i<=segments;i++){
      if(i){
        const theta=angle((i-.5)/segments)
        y-=h/segments*Math.cos(theta)
        z-=h/segments*Math.sin(theta)
      }
      if(i%4===0)for(const k of [0,1]){
        const q=points[i/2+k];q.y=y;q.z=z
      }
      const theta=angle(i/segments)
      const row=section[i]
      row.y=y;row.z=z;row.s=Math.sin(theta);row.c=Math.cos(theta)
    }
    for(let i=0;i<pos.count;i++){
      const {y,z,s,c}=section[keys[i]]
      pos.setXYZ(i,base.getX(i),y-s*base.getZ(i),z+c*base.getZ(i))
      normal.setXYZ(i,norm.getX(i),norm.getY(i)*c-norm.getZ(i)*s,norm.getY(i)*s+norm.getZ(i)*c)
    }
    pos.needsUpdate=normal.needsUpdate=true
    strip.position.set(-2.61*loose,1.117*loose,-2.714*loose)
    strip.rotation.set(.11*loose,-.472*loose,.217*loose)
    geometry.computeBoundingSphere()
    if(geometry.boundingBox)geometry.computeBoundingBox()
  }
  bend(0)
  return {bend,extent}
}

function chip(){
  const node=study('flash','闪存裸片')
  const layer=group(node.body)
  const slab=box(layer,wafer,10.687,13.185,.039,0,0,0,.012)
  const face=mask()
  throughSilicon(slab,face.map!,10.593,13.078,.039,.003)
  const tape=adhesive(node.body,face.map!)
  sheet(layer,face,10.593,13.078,0,0,.021)
  for(const y of fingers)box(layer,M.gold,.128,.127,.012,5.234,y,.021,.004)
  batch(layer)
  const spot=attach(node,flashStack(),.278,.831,-.384)
  node.bounds=[envelope(layer,[10.7,13.211,.071]),tape.extent]
  node.frame=(t,portrait)=>{
    const a=smooth(.017,.922,t),b=smooth(.188,.997,t)
    tape.bend(t)
    const pulse=smooth(.027,.51,t)*(1-smooth(.518,.834,t))
    spot.position.z=-.416+.069*a
    return {az:-27+58*a,el:29+19*pulse-4*b,bank:65+2*b-portrait*(59-7*b),
      fill:.829+.106*b+.77*pulse,rearFill:.984,edgeLight:.246*(1-smooth(.22,.79,t)),exposure:1.021+.11*a,tint:[.18,.037,.23]}
  }
  return node
}
export function cap(){
  const g=group()
  box(g,seal,14.024,17.96,.103,0,0,1.454,.042,2)
  const ring=rectangle(13.951,17.906,.213)
  ring.holes.push(rectangle(13.548,14.331,.303))
  plate(g,seal,ring,1.013,0,0,.934,.041,5)
  plate(g,resin,ring,.105,0,0,.411,.023,5)
  disc(g,M.carbon,.393,.026,-5.889,7.894,1.512,24)
  mark(g,'SanDisk',8.046,2.071,0,3.73,1.517,'#83817b',700)
  mark(g,'BiCS5',5.286,1.312,-1.468,1.132,1.517,'#73706c',500,true)
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    if((i*j+5*j+3*i+4)%13<6)continue
    box(g,M.graphite,.231,.233,.028,-4.223+i*.216,-1.993-j*.214,1.509)
  }
  return batch(g)
}
function* pinout(){
  for(let i=-5;i<=5;i++)for(let j=-7;j<=7;j++){
    if(i===0&&Math.abs(j)<=2&&j!==0)continue
    if(Math.abs(i)===5&&Math.abs(j)===7)continue
    yield [i*1.111,j*1.073] as const
  }
}
export function joints(light=false){
  const g=group()
  for(const [x,y] of pinout()){
    if(light)disc(g,M.gold,.244,.294,x,y,.18,8)
    else{
      const ball=orb(g,M.solder,.266,x,y,.184,12)
      ball.scale.z=.7
      disc(g,M.solder,.143,.046,x,y,.347,16,.174)
    }
  }
  return batch(g)
}

function steps(){
  const deck=group(),wires=group()
  const faces:T.Group[]=[]
  const templates=[-1,1].map(d=>{
    const o=group()
    box(o,wafer,10.687,13.185,.039,0,0,0,.012)
    box(o,glue,10.612,13.113,.0098,0,0,-.024,.003)
    for(const y of fingers)box(o,foil,.132,.124,.022,d*5.227,y,.021)
    return batch(o)
  })
  for(let i=0;i<15;i++){
    const g=templates[i<8?0:1].clone()
    deck.add(g)
    faces.push(g)
  }
  const first=group(wires)
  for(const y of fingers){
    for(const d of [-1,1]){
      const i=d===-1?0:8
      const x=xOffset(i)+d*5.223,z=height(i)+.031
      pipe(first,M.gold,[[x,y,z],[x+.32*d,y,z+.156],[6.338*d,y,z+.185],[6.58*d,y,.726],[6.611*d,y,.553]],.018,16,7)
      for(let n=i;n<i+7;n++){
        const a=xOffset(n)+d*5.223,h=height(n)+.033
        pipe(first,M.gold,[[a,y,h],[a-.027*d,y,h+.107],[a-.144*d,y,h+.146],[a-.215*d,y,h+.06]],.018,9,6)
      }
    }
  }
  batch(first)
  return {deck,wires,faces}
}
export function nand(){
  const node=study('nand','NAND 封装')
  const lid=cap(),solder=joints(),{deck,wires,faces}=steps()
  const die=attach(node,chip())
  const base=group(node.body)
  box(base,resin,14.016,17.961,.182,0,0,.463,.036)
  for(const [x,y] of pinout())land(base,foil,x,y,.363,.274,.04,18)
  for(const y of fingers)for(const d of [-1,1]){
    box(base,M.gold,.564,.146,.041,6.53*d,y,.561,.014)
    box(base,foil,3.733,.056,.029,4.366*d,y,.558)
    disc(base,M.gold,.054,.038,2.426*d,y,.56,10)
  }
  batch(base)
  node.body.add(lid,solder,wires,deck)
  node.bounds=[
    envelope(lid,[14.1,18,1.23],[0,0,.95]),envelope(solder,[12.71,16.614,.41],[0,0,.19]),
    envelope(base,[14.049,18,.242],[0,0,.479]),...faces.map(o=>envelope(o,[10.719,13.23,.052])),
    envelope(wires,[13.292,11.473,1.178],[0,0,1.097]),envelope(die,[10.81,13.23,.081])]
  node.frame=(t,portrait)=>{
    const a=smooth(.011,.885,t),b=smooth(.171,.977,t),c=smooth(.317,1,t)
    lid.position.set(9.652*b,1.72*b,27.751*a+11.471*b+9.76*portrait*b)
    lid.rotation.y=-.334*c
    die.position.set(xOffset(15)+6.696*c,-1.525*c,height(15)+19.173*b+5.74*portrait*b)
    die.rotation.y=-.438*c
    deck.position.set(-1.91*c,0,6.637*b)
    faces.forEach((o,i)=>o.position.set(xOffset(i)+.157*c*(i-7),0,height(i)+.527*i*c))
    wires.position.set(-3.814*c,0,-2.917*b)
    wires.rotation.y=-.264*c
    base.position.set(-6.797*b,0,-10.971*b-2.94*portrait*b)
    solder.position.set(-9.181*b,0,-24.883*a-9.76*portrait*b)
    deck.visible=wires.visible=die.visible=t>.002
    return {az:-24-32*b+49*portrait*b,el:13+13*b+43*portrait*b,bank:61-75*a-portrait*(62-72*b),
      fill:.819+.042*a,exposure:1.137+.073*b,diffuse:.28,tint:[.183,.074,.173]}
  }
  node.frame(0,0)
  return node
}
