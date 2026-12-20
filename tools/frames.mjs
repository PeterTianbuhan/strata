import {launch} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
const dir='output/playwright'
await mkdir(dir,{recursive:true})
const specs=process.argv.slice(2)
const b=await launch(!process.env.HEADED)
try{
const page=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:Number(process.env.DPR||1)})
page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')console.log(msg.text().slice(0,2400))})
page.on('pageerror',e=>console.log(e.stack))
await page.goto('http://127.0.0.1:5070/')
await page.waitForSelector('canvas[data-ready=yes]',{timeout:9000})
let prev
for(const spec of specs){
 const [route,pos='0',width='1440',height='900']=spec.split(':')
 const [id,next]=route.split('~')
 const key=[width,height].join('-')
 if(prev!==key){
   await page.setViewportSize({width:+width,height:+height})
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   console.log(id,await page.evaluate(()=>[window.studio?.renderer.info.memory,performance.now()]))
 }
 await page.evaluate(([id,t,next])=>window.draw(t,id,next),[id,+pos,next])
 if(process.env.SAMPLES)await page.evaluate(n=>window.expose(n),Number(process.env.SAMPLES))
 prev=key
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 const path=dir+'/'+(process.env.PREFIX||'')+spec.replaceAll(':','-')+'.png'
 await page.screenshot({path})
 console.log(path)
}
}finally{await b.close()}
