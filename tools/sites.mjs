// Search for each physical part in the capture build, then hit it with
// actual mouse events in a second page without a rendering API.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const url=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const capture=pathToFileURL(resolve('output/capture/index.html')).href
const dir='output/proof'
const viewport={width:1040,height:660}
await mkdir(dir,{recursive:true})
const browser=await launch()
const errors=[]
async function makePage(reducedMotion){
  const page=await browser.newPage({viewport,reducedMotion})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
  return page
}
async function ready(page,node){
  await page.waitForFunction(id=>{
    const d=document.querySelector('canvas')?.dataset
    return d?.ready==='yes'&&d.node===id
  },node,{timeout:7400})
  return page.url().split('#')[1]
}
function site(page,child){return Number(new URLSearchParams(page.url().split('?').at(1)).get(child))}
try{
 browser.on('disconnected',()=>console.log('Browser closed'))
 const probe=await makePage('reduce')
 await probe.goto(capture)
 await ready(probe,'card')
 const list=await probe.evaluate(()=>{
   const d=window.director,camera=d.studio.camera,targets=[]
   const V=camera.position.constructor
   for(const child of d.catalog.values()){
     if(!child.site)continue
     const parent=d.parents.get(child),set=child.site
     const items=set.parts.map((o,i)=>({parent:parent.id,child:child.id,index:i,swap:set.swap}))
     for(const [yaw,pitch] of [[0,0],[180,0],[38,39],[143,-34],[-13,33],[-169,-53],[57,-13],[-28,-35]]){
       window.draw(1,parent.id+'@'+yaw+','+pitch)
       const angle=window.feature.sample(0).orbit
       angle.zoom=1;angle.pan.set(0,0)
       angle.q.setFromAxisAngle(new V(0,1,0),yaw*Math.PI/180)
       angle.q.multiply(angle.q.clone().setFromAxisAngle(new V(1,0,0),pitch*Math.PI/180))
       for(const item of items){
         if(item.point)continue
         const part=set.parts[item.index]
         function check(pt){
           if(item.point)return
           pt.project(camera)
           const x=Math.round((1+pt.x)*innerWidth/2),y=Math.round((1-pt.y)*innerHeight/2)
           if(x<4||x>=innerWidth-4||y<4||y>=innerHeight-4)return
           let hit=d.nearest(x,y)?.object
           while(hit&&hit.parent!==parent.body)hit=hit.parent
           if(hit!==part||d.hit(x,y)!==child)return
           item.point=[x,y]
           item.pose=angle.url()
         }
         for(const {points,o} of parent.bounds){
           if(o!==part)continue
           const center=points.reduce((s,p)=>s.add(p),new V()).divideScalar(points.length)
           for(const f of [0,.44,.79,.92])for(const p of points){
             check(center.clone().lerp(p,f).applyMatrix4(o.matrixWorld))
             if(item.point||!f)break
           }
         }
         let n=0
         if(!item.point)part.traverseVisible(m=>{
           if(!m.isMesh||item.point||n++>50)return
           if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
           check(m.geometry.boundingBox.getCenter(new V()).applyMatrix4(m.matrixWorld))
         })
       }
       if(items.every(a=>a.point))break
     }
     targets.push(...items)
   }
   return targets
 })
 await probe.close()
 await writeFile(dir+'/sites.json',JSON.stringify(list,null,2))
 assert.equal(list.filter(t=>!t.point).length,0,'missed '+list.filter(t=>!t.point).map(t=>t.child+t.index))
 console.log('Located',list.length,'parts')
 const page=await makePage('reduce')
 for(const {parent,child,index,point,pose} of (process.env.ONLY_RELOAD?[]:list)){
   await page.goto(url+'#'+parent+'/1'+pose)
   await ready(page,parent)
   await page.mouse.click(...point)
   await ready(page,child)
   assert.equal(site(page,child),index,child+' '+index+' entering')
   await page.keyboard.press('Escape')
   await ready(page,parent)
   assert.equal(site(page,child),index)
   // Revisit the original location and then switch to the first package.
   await page.mouse.click(...point)
   await ready(page,child)
   assert.equal(site(page,child),index,child+' '+index+' reopening')
   await page.keyboard.press('Escape')
   await ready(page,parent)
   if(!pose&&index&&!list.find(t=>t.child===child&&t.index===0).pose){
     await page.mouse.click(...list.find(t=>t.child===child&&t.index===0).point)
     await ready(page,child)
     assert.equal(site(page,child),0,child+' returning to slot 0')
   }
 }
 if(!process.env.ONLY_RELOAD)console.log('Opened and reopened',list.length,'individual parts')
 await page.close()
 console.log('Checking paused transitions')
 const viewer=await makePage('no-preference')
 const examples=[...new Set(list.map(t=>t.child))].map(id=>list.find(t=>t.child===id&&t.index===1))
 for(const {parent,child,point,pose,swap} of examples){
   console.log('Reloading',parent,child,point,pose)
   await viewer.goto(url+'#'+parent+'/1'+pose)
   await ready(viewer,parent)
   await viewer.mouse.click(...point,{button:'right'})
   const held=await ready(viewer,parent)
   assert.ok(held.includes('!'))
   await viewer.mouse.click(viewport.width/2,viewport.height/2)
   await viewer.waitForTimeout(406)
   await viewer.keyboard.press('Space')
   const paused=await ready(viewer,parent+'~'+child)
   console.log('Paused',paused)
   assert.equal(site(viewer,child),1)
   await viewer.mouse.move(360,299)
   await viewer.mouse.down()
   await viewer.mouse.move(591,376,{steps:12})
   await viewer.mouse.up()
   const moved=await ready(viewer,parent+'~'+child)
   assert.notEqual(paused,moved)
   const before=await preview()
   await viewer.reload()
   const restored=await ready(viewer,parent+'~'+child)
   assert.equal(restored,moved)
   const after=await preview()
   const delta=after.reduce((s,v,i)=>s+Math.abs(v-before[i]),0)/after.length
   assert.ok(delta<1.1,'mean image drift '+delta+' for '+child)
   await viewer.emulateMedia({reducedMotion:'reduce'})
   await viewer.keyboard.press('End')
   await ready(viewer,child)
   await viewer.keyboard.press('Escape')
   const back=await ready(viewer,parent)
   assert.equal(site(viewer,child),1)
   assert.ok(back.includes('!'))
   assert.equal(back.split('!')[1].split('?')[0],held.split('!')[1])
   if(swap){
     // The selected point may be hidden by the board from the far side.
     // Reverse the drag before raycasting the original visible surface.
     await viewer.mouse.move(591,376)
     await viewer.mouse.down()
     await viewer.mouse.move(360,299,{steps:12})
     await viewer.mouse.up()
     const facing=await ready(viewer,parent)
     assert.equal(facing.split('!')[1].split('?')[0],held.split('!')[1])
     await viewer.mouse.click(viewport.width/2,viewport.height/2)
     await ready(viewer,child)
     assert.equal(site(viewer,child),1)
   }
   await viewer.emulateMedia({reducedMotion:'no-preference'})
   console.log(parent,child,'reload mean change',delta.toFixed(4))
 }
 async function preview(){
   await viewer.waitForTimeout(470)
   const screenshot=await viewer.screenshot()
   return viewer.evaluate(async bytes=>{
     const source=new Image(),small=document.createElement('canvas')
     source.src='data:image/png;base64,'+bytes
     await source.decode()
     small.width=130;small.height=82
     const ctx=small.getContext('2d')
     ctx.drawImage(source,0,0,130,82)
     const pixels=Array.from(ctx.getImageData(0,0,130,82).data)
     if(!pixels.some((x,i)=>i%4!==3&&x>64))throw Error('Blank capture')
     return pixels
   },screenshot.toString('base64'))
 }
 await viewer.close()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
