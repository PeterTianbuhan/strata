import {launch} from './browser.mjs'
import {mkdir, readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir='output/playwright'
await mkdir(dir,{recursive:true})
const browser=await launch(!process.env.HEADED)
const errors=[]
const url=process.argv[2]??pathToFileURL(resolve('Strata.html')).href
try{
 const page=await browser.newPage({viewport:{width:1120,height:700},acceptDownloads:true})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(url.startsWith('file:')&&r.url().startsWith('http'))errors.push('network request: '+r.url())})
 async function check(node,t){
   try {
    await page.waitForFunction(([name,time])=>{
      const e=document.querySelector('canvas')?.dataset
      return e?.ready==='yes'&&e.node===name&&(time==null||Math.abs(Number(e.progress)-time)<.002)
    },[node,t],{timeout:6000})
   }catch(error){
    console.log(page.url(),await page.locator('canvas').evaluate(e=>({...e.dataset})),errors)
    await page.screenshot({path:dir+'/issue.png'})
    throw error
   }
   console.log(page.url().split('#').pop())
 }
 async function click(x,y,dest){
   await page.mouse.click(x,y)
   await check(dest,0)
 }
 await page.goto(url)
 await check('card',0)
 await page.mouse.wheel(0,298)
 await check('card',.2)
 await page.mouse.wheel(0,-298)
 await check('card',0)
 await page.mouse.click(570,303)
 await check('card',1)
 await page.screenshot({path:dir+'/open.png'})
 await click(446,257,'board')
 await page.keyboard.press('End')
 await check('board',1)
 await page.screenshot({path:dir+'/opened-board.png'})
 await page.keyboard.press('2')
 await check('package',0)
 await page.keyboard.press('Escape')
 await check('board',1)
 await page.keyboard.press('Home')
 await check('board',0)
 await page.mouse.wheel(0,-75)
 await check('card',1)
 await page.mouse.click(534,527)
 await check('shroud',0)
 await page.mouse.move(502,620)
 await page.keyboard.down('Shift')
 await page.mouse.down()
 await page.mouse.move(502,140,{steps:14})
 await page.mouse.up()
 await page.keyboard.up('Shift')
 await check('shroud',1)
 await page.screenshot({path:dir+'/open-shroud.png'})
 const download=page.waitForEvent('download',{timeout:9000})
 await page.keyboard.press('p')
 const item=await download
 const path=dir+'/wallpaper.png'
 await item.saveAs(path)
 const png=await readFile(path)
 assert.equal(png.readUInt32BE(16),3840)
 assert.equal(png.readUInt32BE(20),2400)
 console.log(item.suggestedFilename(),png.length)
 await page.reload()
 await check('shroud',1)
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:dir+'/narrow.png'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
