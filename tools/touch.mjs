import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const browser=await launch()
try{
  const url=process.argv[2]??pathToFileURL(resolve('Strata.html')).href
  const page=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844}})
  if(process.env.TRACE){
    page.on('console',m=>console.log(m.text()))
    await page.addInitScript(()=>{for(const kind of ['pointerdown','pointermove','pointerup','lostpointercapture','pointercancel'])window.addEventListener(kind,e=>console.log(kind,e.pointerId,e.clientX,e.clientY,location.hash))})
  }
  const session=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const send=async(type,...pts)=>{
    const touchPoints=pts.map(([x,y,id],i)=>({x,y,id:id??i+1,radiusX:6,radiusY:6,force:.6}))
    await session.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  async function wait(node,p=0){
    try{
      await page.waitForFunction(([node,p])=>{
        const e=document.querySelector('canvas')?.dataset
        return e?.ready==='yes'&&e.node===node&&Math.abs(Number(e.progress)-p)<.002
      },[node,p],{timeout:3000})
    }catch(e){console.error('Reached',page.url(),'wanted',node,p);throw e}
    const route=page.url().split('#').at(-1)
    console.log(route)
    return route
  }
  async function pair(a,b,c,d,trail=false){
    await send('touchStart',a,b)
    for(let i=1;i<=10;i++){
      const step=(f,t)=>f.map((x,j)=>x+(t[j]-x)*i/10)
      await send('touchMove',step(a,c),step(b,d))
    }
    if(trail){
      await send('touchEnd',c)
      await send('touchMove',[d[0]+21,d[1]+26,2])
    }
    await send('touchEnd')
  }
  await page.goto(url+'#package/0')
  await wait('package')
  await send('touchStart',[110,391])
  await send('touchMove',[153,391])
  await send('touchMove',[270,391])
  await send('touchEnd')
  assert.equal(await wait('package'),'package/0/0,-1,0,0,1,0,0')
  // Pinch, release one finger and drag the remaining finger before letting go.
  await pair([138,390],[252,390],[81,400],[309,400],true)
  const close=await wait('package')
  assert.ok(close.startsWith('package/0/0,-1,0,0,2,0,'))
  // Two-finger translation pans without changing orientation or magnification.
  await pair([110,370],[240,370],[165,389],[295,389])
  const panned=await wait('package')
  assert.notEqual(panned,close)
  assert.ok(panned.startsWith('package/0/0,-1,0,0,2,'))
  await send('touchStart',[150,450],[250,451])
  await send('touchEnd')
  assert.equal(await wait('package'),'package/0')
  await pair([110,400],[280,400],[195,315],[195,485])
  const twist=(await wait('package')).split('/')[2].split(',').map(Number)
  assert.ok(Math.abs(twist[2]-.70711)<.00013&&Math.abs(twist[3]-.70711)<.00013)
  assert.ok(Math.abs(twist[4]-1)<.001&&Math.abs(twist[5]+22/390)<.001&&Math.abs(twist[6]+22/844)<.001)
  await send('touchStart',[150,450],[250,451])
  await send('touchEnd')
  assert.equal(await wait('package'),'package/0')
  await pair([105,300],[275,300],[225,212],[225,482])
  const combo=(await wait('package')).split('/')[2].split(',').map(Number)
  assert.ok(Math.abs(combo[2]-.70711)<.001&&Math.abs(combo[4]-270/170)<.001)
  assert.ok(Math.abs(combo[5]-(30-122*270/170)/390)<.003&&Math.abs(combo[6]-(-75+5*270/170)/844)<.003)
  await send('touchStart',[150,450],[250,451])
  await send('touchEnd')
  assert.equal(await wait('package'),'package/0')
  await pair([132,683],[245,691],[130,104],[249,112],true)
  assert.equal(await wait('package',1),'package/1')
  await pair([101,140],[265,133],[109,685],[272,678])
  assert.equal(await wait('package'),'package/0')
  await pair([121,340],[251,347],[129,450],[248,457])
  await wait('board',1)
  await send('touchStart',[148,405],[235,418])
  await page.waitForTimeout(693)
  await send('touchEnd')
  await page.waitForSelector('canvas[data-ready=moving]')
  await page.waitForTimeout(640)
  await page.touchscreen.tap(92,400)
  assert.notEqual(await wait('board',1),'board/1')
  await page.goto(url+'#die~metal/0.695///1')
  await wait('die~metal',.695)
  await send('touchStart',[195,422])
  await page.waitForTimeout(598)
  await send('touchEnd')
  const bound=await wait('die~metal',.695)
  assert.ok(bound.includes('!'))
  await send('touchStart',[118,322])
  await send('touchMove',[221,418])
  await send('touchEnd')
  const rotated=await wait('die~metal',.695)
  assert.notEqual(rotated,bound)
  await page.reload()
  assert.equal(await wait('die~metal',.695),rotated)
  await send('touchStart',[154,455],[243,456])
  await send('touchEnd')
  assert.equal(await wait('die~metal',.695),'die~metal/0.695///1')
  // A single long press must stop the turntable AND select a point.
  await send('touchStart',[147,429],[247,426])
  await page.waitForTimeout(670)
  await send('touchEnd')
  await page.waitForSelector('canvas[data-ready=moving]')
  await page.waitForTimeout(360)
  await send('touchStart',[195,422])
  await page.waitForTimeout(559)
  await send('touchEnd')
  assert.ok((await wait('die~metal',.695)).includes('!'))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(url+'#card/0')
  await wait('card')
  await page.touchscreen.tap(195,422)
  await page.waitForSelector('canvas[data-ready=moving]')
  await page.waitForTimeout(284)
  await send('touchStart',[195,422])
  await page.waitForTimeout(1776)
  await send('touchEnd')
  await page.waitForSelector('canvas[data-ready=yes]')
  const caught=page.url().split('#').at(-1)
  assert.ok(caught.includes('!')&&+caught.split('/')[1]>0&&+caught.split('/')[1]<.34,caught)
  assert.deepEqual(errors,[])
  console.log('OK, touch rotation, two-finger zoom, pan, reset, assembly, parent and staggered release')
}finally{await browser.close()}
