import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {collection} from './stills.mjs'

const url=process.argv[2]||pathToFileURL(resolve('Wallpapers/Index.html')).href
const browser=await launch()
const errors=[]
try {
 for(const [width,height] of [[832,468],[468,832]]){
  const phone=width<height
  const page=await browser.newPage({viewport:{width,height},hasTouch:phone,reducedMotion:'reduce'})
  page.on('request',r=>{if(r.url().startsWith('http'))errors.push('network')})
  page.on('pageerror',e=>errors.push(e.message.slice(0,128)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  await page.goto(url)
  const visible=page.locator('a:visible')
  const items=await visible.evaluateAll(links=>links.map(a=>({href:a.href,src:a.firstElementChild.src})))
  assert.equal(items.length,collection.length)
  assert.equal((await page.locator('body').innerText()).trim(),'')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  const results=[],shots=[]
  for(const [i,{href}] of items.entries()){
   if(i===0||i===11){
     if(i)await page.goto(url)
     if(phone)await visible.nth(i).tap()
     else await visible.nth(i).click()
     await page.waitForURL(href)
   }else await page.goto(href)
   await page.waitForFunction(hash=>{
     const d=document.querySelector('canvas')?.dataset
     return d?.ready==='yes'&&d.node===hash.split('/')[0]&&Math.abs(+d.progress-Number(hash.split('/')[1]))<.0002
   },href.split('#')[1])
   await page.waitForTimeout(530)
   const encoded=(await page.screenshot()).toString('base64')
   shots.push('data:image/png;base64,'+encoded)
   if(!i){
     await page.goBack()
     await visible.nth(1).waitFor({state:'visible'})
   }
  }
  // A 4K frame reduced to a thumbnail has a different texture footprint
  // and sampling density. Also compare to an independent reference drawn
  // from the original angles directly at the viewer's own resolution.
  await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  for(const [i,{src}] of items.entries()){
   const spec=collection[i][phone?'Portrait':'Desktop']
   const stats=await page.evaluate(async({sample,ref,spec})=>{
     const buf=document.createElement('canvas')
     buf.width=Math.round(innerWidth/4);buf.height=Math.round(innerHeight/4)
     const ctx=buf.getContext('2d',{willReadFrequently:true})
     ctx.imageSmoothingQuality='high'
     async function pixels(url){
       const img=new Image()
       img.src=url
       await img.decode()
       ctx.drawImage(img,0,0,buf.width,buf.height)
       return ctx.getImageData(0,0,buf.width,buf.height).data
     }
     const a=await pixels(sample),b=await pixels(ref)
     const [route,p]=spec.split(':')
     const [node,next]=route.split('~')
     window.draw(+p,node,next)
     window.expose(9)
     // Decode both sides through identical bitmap filtering. Directly
     // downsampling a hardware WebGL texture uses a different filter.
     const live=await pixels(document.querySelector('canvas').toDataURL())
     let diff=0,off=0,exact=0
     for(let k=0;k<a.length;k+=4){
       const d=(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]))/3
       exact+=(Math.abs(a[k]-live[k])+Math.abs(a[k+1]-live[k+1])+Math.abs(a[k+2]-live[k+2]))/3
       diff+=d
       if(d>35)off++
     }
     return {native:+(4*exact/a.length).toFixed(3),mean:+(4*diff/a.length).toFixed(3),mismatch:+(4*off/a.length).toFixed(4)}
   },{sample:shots[i],ref:src,spec})
   const result={id:collection[i].name,...stats}
   results.push(result)
   if(stats.native>=1.5||stats.mismatch>.08)errors.push(result)
  }
  console.log('Max native error',Math.max(...results.map(s=>s.native)))
  console.log(width+'×'+height,results.length,'pictures verified. Largest differences',results.sort((a,b)=>b.mean-a.mean).slice(0,3))
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
