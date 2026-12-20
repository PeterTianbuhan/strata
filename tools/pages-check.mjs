import {launch} from './browser.mjs'
import {collection,printPose} from './stills.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
if(!process.argv[2])throw Error('Usage: node tools/pages-check.mjs <exhibition root URL>')
const base=new URL(process.argv[2].replace(/\/?$/,'/')).href
const dir='output/playwright'
await mkdir(dir,{recursive:true})
const browser=await launch()
try{
 for(const phone of [false,true]){
  const layout=phone?'Portrait':'Desktop'
  const viewport=phone?{width:390,height:844}:{width:1280,height:720}
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
  const errors=[],external=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160))})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url())})
  const status=await page.goto(base+'gallery/')
  assert.equal(status.status(),200)
  const links=page.locator('a:visible')
  assert.equal(await links.count(),collection.length)
  assert.equal((await page.locator('body').innerText()).trim(),'')
  const anchorInfo=await links.evaluateAll(a=>a.map(e=>[e.href,e.getAttribute('aria-label'),e.querySelector('img').src]))
  for(const [i,[href,label,src]] of anchorInfo.entries()){
   const a=collection[i]
   assert.equal(label,a.label)
   assert.equal(href,base+'#'+printPose(a[layout]))
   assert.equal(src,base+'gallery/'+layout+'/'+a.name+'.jpg')
  }
  await links.last().scrollIntoViewIfNeeded()
  await links.first().scrollIntoViewIfNeeded()
  await page.waitForFunction(()=>[...document.querySelectorAll('a')].filter(a=>a.offsetWidth>0).every(a=>a.querySelector('img').naturalWidth>0))
  await page.screenshot({path:dir+'/live-gallery-'+layout+'.png',fullPage:true})
  const visit=async(i)=>{
    const item=links.nth(i)
    if(phone)await item.tap()
    else await item.click()
    const [node,t]=printPose(collection[i][layout]).split('/')
    await page.waitForFunction(([id,p])=>{
      const d=document.querySelector('canvas')?.dataset
      return d?.node===id&&d.ready==='yes'&&Math.abs(Number(d.progress)-p)<.0002
    },[node,Number(t)],{timeout:15000})
    if(i===3||i===11)await page.screenshot({path:dir+'/live-'+layout+'-'+i+'.png'})
    assert.equal(new URL(page.url()).pathname,new URL(base).pathname)
    await page.goBack()
    await links.first().waitFor()
    assert.equal(page.url(),base+'gallery/')
  }
  for(const i of collection.keys())await visit(i)
  console.log(layout+' · '+collection.length+' gallery links, images, native clicks/taps, view restoration and back')
  for(const preset of ['film','orbit','tour']){
   await page.goto(base+'#'+preset)
   await page.waitForSelector('canvas[data-ready=moving]',{timeout:15000})
   await page.keyboard.press('Space')
   await page.waitForSelector('canvas[data-ready=yes]')
   assert.equal(await page.locator('canvas').getAttribute('data-node'),preset==='orbit'?'card':'computer')
  }
  console.log(layout+' · film, orbit and tour start and pause')
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  await page.close()
 }
}finally{await browser.close()}
