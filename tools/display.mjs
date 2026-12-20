// Browsers may grant or deny fullscreen to a local file. In both cases
// the cursor should fade on idle and a gesture should restore control.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const file=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const b=await launch()
const errs=[]
try{
  const page=await b.newPage({viewport:{width:952,height:535},reducedMotion:'reduce'})
  const ready=()=>page.waitForSelector('canvas[data-node=package][data-ready=yes]',{timeout:9000})
  page.on('pageerror',e=>errs.push(e.message))
  page.on('request',req=>{if(file.startsWith('file')&&req.url().startsWith('http'))errs.push('network')})
  await page.goto(file+'#package/0.847/0.68103,-0.73121,-0.03655,0.01362,1.179,0.093,0.042')
  await ready()
  const quiet=()=>page.waitForSelector('canvas.quiet',{timeout:4800})
  const visible=()=>page.waitForSelector('canvas:not(.quiet)',{timeout:2200})
  assert.equal(await page.locator('body').innerText(),'')
  {
    await page.mouse.move(371,217)
    await page.waitForTimeout(1752)
    await page.keyboard.press('f')
    await quiet()
    const native=await page.evaluate(()=>!!document.fullscreenElement)
    if(process.env.FULLSCREEN_REQUIRED==='1')assert.ok(native)
    assert.equal(await page.locator('canvas').evaluate(e=>getComputedStyle(e).cursor),'none')
    await page.mouse.move(330,170)
    await visible()
    await page.keyboard.press('f')
    await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:4800})
    await ready()
    await page.waitForTimeout(1775)
    await visible()
    console.log(native?'native fullscreen':'windowed fallback','cursor auto-hide and reveal')
  }
  const pose=page.url()
  await page.keyboard.press('t')
  await quiet()
  await page.mouse.move(390,240);await visible()
  await page.mouse.down();await page.mouse.move(480,290,{steps:9});await page.mouse.up()
  await ready()
  assert.notEqual(pose,page.url())
  const rotated=page.url()
  await page.waitForTimeout(400)
  const before=await page.screenshot()
  await page.setViewportSize({width:401,height:847})
  await ready()
  await page.setViewportSize({width:952,height:535})
  await ready()
  assert.equal(page.url(),rotated)
  await page.waitForTimeout(660)
  assert.ok((await page.screenshot()).equals(before),'layout changed view on return')
  console.log('silent spin, takeover, orientation change and return')
  if(!process.env.WEBKIT){
    const restored=page.waitForEvent('load',{timeout:22000})
    await page.evaluate(()=>{
       const gl=document.querySelector('canvas').getContext('webgl2')
       const ext=gl.getExtension('WEBGL_lose_context')
       if(!ext)throw Error('No simulated context loss on this GPU')
       ext.loseContext()
       setTimeout(()=>ext.restoreContext(),555)
    })
    await restored
    await ready()
    assert.equal(page.url(),rotated)
    console.log('return from GPU context loss kept the bookmark')
  }
  assert.deepEqual(errs,[])
}finally{await b.close()}
