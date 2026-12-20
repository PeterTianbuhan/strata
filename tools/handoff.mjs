// Verify a physical point on either side of a camera handoff. The second
// pass sends the same mouse events to the uninstrumented, single file build.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const samples=[
 ['card~board',.448],['die~metal',.635],['metal~fin',.689],['memory~cells',.68],
 ['mainboard~dimm',.58,'?dimm=1'],['board~memory',.552,'?memory=4'],
 ['dimm~dram',.588,'?dram=9'],['harness~strand',.64,'?strand=2'],
 ['card~board',.239,'',true],['die~metal',.48,'',true],
 ['mainboard~cpu',.279,'',true],['harness~usb-cable',.313,'',true]
]
const toURL=path=>pathToFileURL(resolve(path)).href
const file=process.argv[2]||toURL('Strata.html')
const browser=await launch()
const errors=[],points=[]
await mkdir('output/playwright',{recursive:true})
try{
 for(const live of [true,false]){
   const url=live?toURL('output/capture/index.html'):file
   const page=await browser.newPage({viewport:{width:960,height:612},reducedMotion:live?'reduce':'no-preference'})
   page.on('pageerror',e=>errors.push(e.message.slice(0,198)))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,128))})
   const ready=async(id)=>{
     await page.waitForFunction(id=>{
       const d=document.querySelector('canvas')?.dataset
       return d?.ready==='yes'&&d.node===id
     },id,{timeout:6000})
     return page.url().split('#')[1]
   }
   const key=async k=>page.keyboard.press(k)
   const drag=async()=>{
     await page.mouse.move(255,248)
     await page.mouse.down()
     await page.mouse.move(517,358,{steps:12})
     await page.mouse.up()
   }
   for(const [i,[route,step,slot='',leaving=false]] of samples.entries()){
     if(!live&&![0,1,4,8,11].includes(i))continue
     const [parent,child]=route.split('~')
     const start=route+'/'+step+'///1'+slot
     await page.goto(url+'#'+start)
     assert.equal(await ready(route),start)
     if(live){
       const selected=await page.evaluate(({child,step,leaving})=>{
         const d=window.director,b=d.catalog.get(child)
         const t=step*step*(3-2*step)
         for(let i=0;i<1230;i++){
           const mag=.042+.367*((i%73)/73),theta=i*2.399963
           const x=Math.round(innerWidth*(.5+mag*Math.cos(theta)))
           const y=Math.round(innerHeight*(.5+mag*Math.sin(theta)))
           const target=d.passageAnchor(x,y,b,t)
           if(target&&!!target.to!==leaving){
             const vis=b.body.visible;b.body.visible=true
             const position=d.nearest(x,y).point.toArray()
             b.body.visible=vis
             return {x,y,position}
           }
         }
       },{child,step,leaving})
       assert.ok(selected,'No visible point for '+route+' '+(leaving?'outgoing':'incoming'))
       points[i]=selected
     }
     const {x,y,position}=points[i]
     await page.mouse.click(x,y,{button:'right'})
     const clicked=await ready(route)
     assert.ok(clicked.includes('!'),clicked)
     assert.equal(clicked.split('/')[3].includes('!'),!leaving)
     const drift=async()=>{
       if(!live)return
       const dist=await page.evaluate(({position,leaving})=>{
         const {director:d,studio:s}=window
         const test=s.camera.position.clone().fromArray(position)
         // A leaving part can travel along the viewing axis. Reconstruct
         // its picked point independently in the rendered transform.
         if(leaving){
           const [ref,x,y,z,,face]=location.hash.split('/')[2].split('!')[1].split(',')
           const path=ref.split('~')[0].split('.').map(Number)
           let o=d.current.body
           for(const k of path)o=o.children[k]
           test.set(+x,+y,+z)
           if(face!=null){
             const geo=o.geometry,acc=test.clone().set(0,0,0)
             for(const [i,factor] of test.toArray().entries()){
               const index=3*Number(face)+i
               acc.addScaledVector(test.clone().fromBufferAttribute(geo.attributes.position,geo.index?.getX(index)??index),factor)
             }
             test.copy(acc)
           }
           test.applyMatrix4(o.matrixWorld)
         }
         const offset=test.project(s.camera)
         const delta=Math.hypot(offset.x*innerWidth/2,offset.y*innerHeight/2)
         return delta
       },{position,leaving})
       assert.ok(dist<.19,route+' focus drift '+dist+'px')
       return dist
     }
     const first=await page.evaluate(position=>{
       if(!window.director)return 0
       const camera=window.studio.camera
       const point=camera.position.clone().fromArray(position).project(camera)
       return Math.hypot(point.x*innerWidth*.5,point.y*innerHeight*.5)
     },position)
     assert.ok(first<.25,'focus missed '+route+' by '+first+'px')
     await drag()
     const turned=await ready(route)
     assert.notEqual(clicked,turned)
     await drift()
     if(!live||i===1||i===8){
       await page.waitForTimeout(340)
       await page.screenshot({path:'output/playwright/focus-'+i+'.png'})
       await page.reload()
       assert.equal(await ready(route),turned)
       await drift()
     }
     console.log(live?'capture':'offline',route,leaving?'leaving':'incoming',x,y,Math.round(first*10000)/10000)
     await key('r')
     assert.equal(await ready(route),start)
     await page.mouse.click(x,y,{button:'right'})
     await ready(route)
     await key('End')
     const end=await ready(child)
     assert.equal(end.includes('!'),!leaving)
     if(!leaving)await drift()
     await key('Escape')
     const original=await ready(parent)
     assert.ok(original.includes('!'))
     assert.ok(!original.includes('~'))
   }
   await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
