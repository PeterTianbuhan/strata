import {launch} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir='output/playwright'
await mkdir(dir,{recursive:true})
const browser=await launch(!process.env.HEADED)
try{
 const url=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
 const page=await browser.newPage({viewport:{width:1000,height:650},reducedMotion:'reduce'})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('pageerror',e=>errors.push(e.message))
 const settle=async (id,progress)=>{
    await page.waitForFunction(([name,t])=>{
      const d=document.querySelector('canvas')?.dataset
      return d?.node===name&&d.ready==='yes'&&Math.abs(Number(d.progress)-t)<.001
    },[id,progress],{timeout:6000})
    return page.url().split('#').pop()
 }
 const drag=async(x,y,u,v,button='left')=>{
    await page.mouse.move(x,y)
    await page.mouse.down({button})
    await page.mouse.move(u,v,{steps:15})
    await page.mouse.up({button})
 }
 async function shot(key){
   await page.waitForTimeout(320)
   await page.screenshot({path:dir+'/orbit-'+key+'.png'})
 }
 await page.goto(url)
 await settle('card',0)
 await shot('front')
 await drag(282,280,687,280)
 const rear=await settle('card',0)
 console.log('180',rear)
 assert.match(rear,/^card\/0\/0,-1,0,0,1,0,0$/)
 await shot('rear')
 await page.reload()
 assert.equal(await settle('card',0),rear)
 await drag(282,280,687,280)
 assert.equal(await settle('card',0),'card/0')
 await shot('360')
 await drag(455,211,378,392)
 const tilt=await settle('card',0)
 assert.notEqual(tilt,'card/0')
 console.log('lower',tilt)
 await shot('lower')
 await page.keyboard.press('=')
 const zoom=await settle('card',0)
 assert.ok(zoom.includes('1.18'))
 await drag(310,210,381,141,'right')
 const pan=await settle('card',0)
 assert.notEqual(zoom,pan)
 await shot('pan')
 await page.keyboard.press('End')
 const assembly=await settle('card',1)
 console.log('exploded',assembly)
 assert.equal(pan.slice(7),assembly.slice(7))
 await shot('exploded')
 await page.keyboard.press('3')
 await settle('board',0)
 await drag(580,270,172,381)
 await settle('board',0)
 await shot('board')
 await page.keyboard.press('Escape')
 assert.equal(await settle('card',1),assembly)
 await page.keyboard.press('r')
 assert.equal(await settle('card',1),'card/1')
 assert.deepEqual(errors,[])
 console.log('OK, full rotation, reload, tilt, pan, zoom, progress, return, reset')
}finally{await browser.close()}
