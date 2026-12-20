// A wallpaper should reproduce the camera without knowing its filename or
// path. The browser opens a local file and receives a real File in a drop.
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {crc32} from 'node:zlib'
import assert from 'node:assert/strict'
import {collection,printPose} from './stills.mjs'
const input=resolve(process.env.OUT||'Wallpapers')
const url=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const folder='output/proof/prints'
await mkdir(folder,{recursive:true})
const browser=await launch()
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:896,height:504},acceptDownloads:true,reducedMotion:'reduce'})
 page.on('pageerror',e=>errors.push(e.message.slice(0,127)))
 page.on('request',r=>{if(/^https?/.test(r.url()))errors.push('unexpected request')})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,182))})
 await page.goto(url+'#card/0')
 const ready=async name=>{
   await page.waitForFunction(key=>{
     const d=document.querySelector('canvas')?.dataset
     return d?.ready==='yes'&&d.node===key
   },name,{timeout:5500})
   return page.url().split('#')[1]
 }
 await ready('card')
 await page.evaluate(()=>{
   const file=document.createElement('input')
   file.type='file'
   file.hidden=true
   document.body.append(file)
 })
 const drop=async file=>{
   await page.locator('input').setInputFiles(file)
   await page.evaluate(()=>{
     const dt=new DataTransfer()
     dt.items.add(document.querySelector('input').files[0])
     const canvas=document.querySelector('canvas')
     for(const name of ['dragover','drop']){
       const e=new DragEvent(name,{bubbles:true,cancelable:true,dataTransfer:dt})
       if(canvas.dispatchEvent(e))throw Error('Browser would navigate away on '+name)
     }
   })
 }
 const read=async file=>{
    const p=await readFile(file)
    assert.equal(p.readUInt32BE(0),0x89504e47)
    let end=41+p.readUInt32BE(33)
    assert.equal(p.toString('latin1',37,53),'tEXtStrata View\0')
    assert.equal(p.readUInt32BE(end),crc32(p.subarray(37,end)))
    return p.toString('latin1',53,end)
 }
 const test=async(file,pose)=>{
    assert.equal(await read(file),pose)
    if(!page.url().endsWith('#card/0')){
      await page.goto(url+'#card/0')
      assert.equal(await ready('card'),'card/0')
    }
    await drop(file)
    await page.waitForFunction(view=>{
      const [id,p]=view.split('/')
      const d=document.querySelector('canvas').dataset
      return location.hash!=='#card/0'&&d.ready==='yes'&&d.node===id&&Math.abs(d.progress-Number(p))<.00012
    },pose,{timeout:8000})
    const result=await ready(pose.split('/')[0])
    const canonical=s=>s.split('/').map((p,i)=>!i?p:p.split(',').map(x=>Number.isFinite(+x)?Math.round(x*1e4)/1e4:x))
    if(result!==pose)assert.deepEqual(canonical(result),canonical(pose))
 }
 if(!process.env.ONLY_PERSONAL){
   for(const layout of ['Desktop','Portrait']){
     const portrait=layout==='Portrait'
     await page.setViewportSize({width:portrait?450:800,height:portrait?800:450})
     for(const art of collection)await test(resolve(input,layout,art.name+'.png'),printPose(art[layout]))
     console.log(layout,collection.length,'bookmark drops')
   }
 }
 const file=resolve(folder,'untitled.png')
 for(const [i,route] of ['card/0.62','die~metal/0.654///1','mainboard~dimm/0.495///1?dimm=1','harness~usb-cable/0.313///1'].entries()){
    await page.setViewportSize({width:i===1?450:960,height:i===1?800:612})
    await page.goto(url+'#'+route)
    await ready(route.split('/')[0])
    const {width,height}=page.viewportSize()
    await page.mouse.click(i===3?474:width/2,i===3?390:height/2,{button:'right'})
    await ready(route.split('/')[0])
    await page.mouse.move(width*.4,height*.5)
    await page.mouse.down()
    await page.mouse.move(width*.591,height*.421,{steps:11})
    await page.mouse.up()
    const stored=await ready(route.split('/')[0])
    const capture=page.waitForEvent('download',{timeout:45000})
    await page.keyboard.press('p')
    const item=await capture
    await item.saveAs(file)
    await item.delete()
    await test(file,stored)
    await page.reload()
    assert.equal(await ready(route.split('/')[0]),stored)
    await page.evaluate(()=>{
     const input=document.createElement('input')
     input.type='file';input.hidden=true
     document.body.append(input)
    })
    console.log('reopened',stored)
 }
 // A still saved from a live turn includes its animated lens correction.
 await page.goto(url+'#orbit')
 await page.waitForSelector('canvas[data-ready=moving]')
 await page.waitForTimeout(916)
 const download=page.waitForEvent('download',{timeout:45000})
 await page.keyboard.press('p')
 const picture=await download
 await picture.saveAs(file)
 await picture.delete()
 const pose=await read(file)
 assert.equal(pose.split('/')[0],'card')
 assert.equal(pose.split('/')[2].split(',').length,11)
 await test(file,pose)
 await page.mouse.move(226,241)
 await page.mouse.down()
 await page.mouse.move(454,385,{steps:8})
 await page.mouse.up()
 assert.notEqual(await ready('card'),pose)
 console.log('resumed a still from the 360-degree loop')
 const keep=page.url()
 const damaged=resolve(folder,'ignored.png')
 const invalid=(await readFile(file)).subarray(0,250)
 invalid[53]^=8
 await writeFile(damaged,invalid)
 await drop(damaged)
 await page.waitForTimeout(180)
 assert.equal(page.url(),keep)
 await writeFile(damaged,'Strata View\0card/0')
 await drop(damaged)
 await page.waitForTimeout(180)
 assert.equal(page.url(),keep)
 assert.deepEqual(errors,[])
 console.log('Unrelated and damaged files ignored')
}finally{await browser.close()}
