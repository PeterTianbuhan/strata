import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const built=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const dir='output/playwright'
await mkdir(dir,{recursive:true})
const errors=[]
const browser=await launch()
try{
 for(const url of ['http://127.0.0.1:5070/',built]){
  const live=url.startsWith('http:')
  const page=await browser.newPage({viewport:{width:1000,height:650},reducedMotion:live?'no-preference':'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  const check=async(id='card',p=0,locked=true)=>{
   await page.waitForFunction(([id,p,locked])=>{
     const state=document.querySelector('canvas')?.dataset
     return state?.ready==='yes'&&state.node===id&&Math.abs(+state.progress-p)<.001&&location.hash.includes('!')===locked
   },[id,p,locked],{timeout:10000})
   if(live&&locked){
    const result=await page.evaluate(()=>{
     const {director,studio}=window
     let focus=director.current.body
     const [route,x,y,z,,face]=location.hash.split('!')[1].split(',')
     for(const index of route.split('.'))focus=focus.children[+index]
     const pt=focus.position.clone().set(+x,+y,+z)
     if(face!=null){
       const geo=focus.geometry
       const verts=[0,1,2].map(offset=>{
         const id=3*Number(face)+offset
         return pt.clone().fromBufferAttribute(geo.attributes.position,geo.index?.getX(id)??id)
       })
       pt.copy(verts[0]).multiplyScalar(+x).addScaledVector(verts[1],+y).addScaledVector(verts[2],+z)
     }
     pt.applyMatrix4(focus.matrixWorld)
     const ndc=pt.project(studio.camera)
     return Math.hypot(ndc.x*innerWidth/2,ndc.y*innerHeight/2)
    })
    assert.ok(result<.12,'anchor moved '+result+'px from center')
   }
   return page.url().split('#')[1]
  }
  const rotate=async()=>{
    await page.mouse.move(262,330)
    await page.mouse.down()
    await page.mouse.move(667,330,{steps:20})
    await page.mouse.up()
  }
  await page.goto(url+'#card/0')
  await check('card',0,false)
  await page.mouse.click(335,361,{button:'right'})
  const front=await check()
  assert.ok(front.includes(',1.92,0,0!'))
  await page.waitForTimeout(248)
  await page.screenshot({path:dir+'/locked-front.png'})
  await rotate()
  const back=await check()
  assert.equal(front.split('!')[1],back.split('!')[1])
  assert.notEqual(front,back)
  await page.screenshot({path:dir+'/locked-rear.png'})
  await page.reload()
  assert.equal(await check(),back)
  await rotate()
  assert.equal(await check(),front)
  await page.mouse.wheel(0,298)
  await check('card',.2)
  await page.keyboard.press('End')
  const open=await check('card',1)
  assert.equal(open.split('!')[1],front.split('!')[1])
  await page.screenshot({path:dir+'/locked-open.png'})
  await page.keyboard.press('1')
  await check('shroud',0,false)
  await page.keyboard.press('Escape')
  assert.equal(await check('card',1),open)
  await page.setViewportSize({width:450,height:810})
  await page.waitForTimeout(142)
  await check('card',1)
  await page.setViewportSize({width:1000,height:650})
  await page.keyboard.press('r')
  assert.equal(await check('card',1,false),'card/1')
  await page.goto(url+'#bearing-l/0.34')
  await check('bearing-l',.34,false)
  await page.keyboard.down('Alt')
  await page.mouse.click(403,307)
  await page.keyboard.up('Alt')
  await check('bearing-l',.34)
  await rotate()
  await check('bearing-l',.34)
  for(const [id,p] of [['flash',1],['strand',.61],['reservoir',.91],['ssd',.45]]){
    await page.goto(url+'#'+id+'/'+p)
    await check(id,p,false)
    if(!live&&id!=='flash')continue
    const point=live?await page.evaluate(()=>{
      const d=window.director
      // Find an actually exposed patch of the flexible sheet or cable.
      for(let j=2;j<18;j++)for(let i=2;i<26;i++){
        const x=Math.round(i*innerWidth/28),y=Math.round(j*innerHeight/20)
        if(d.anchor(x,y)?.face!=null)return [x,y]
      }
    }):[260,209]
    assert.ok(point,'No moving surface on '+id)
    await page.mouse.click(...point,{button:'right'})
    const selection=await check(id,p)
    assert.equal(selection.split('!')[1].split(',').length,6)
    await page.mouse.wheel(0,-298)
    const swept=await check(id,p-.2)
    assert.equal(swept.split('!')[1],selection.split('!')[1])
    if(id==='flash'){
      await page.reload()
      assert.equal(await check(id,p-.2),swept)
    }
    console.log('Flexible',id,point)
  }
  console.log(live?'development':'offline','Selected point stays centered, survives spin, part motion, resize, reload and return',front)
  await page.close()
 }
 if(!process.env.WEBKIT){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const session=await page.context().newCDPSession(page)
  await page.goto(built+'#package/0')
  await page.waitForSelector('canvas[data-ready=yes]')
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:189,y:409,id:1}]})
  await page.waitForTimeout(650)
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.waitForFunction(()=>location.hash.includes('!')&&document.querySelector('canvas')?.dataset.ready==='yes',null,{timeout:4000})
  assert.ok(page.url().includes('#package/0/'))
  console.log('touch hold',page.url().split('#')[1])
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
