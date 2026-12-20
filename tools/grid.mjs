// Capture a compact matrix of actual WebGL views. Use it to inspect the
// opposite faces and transitional poses without interrupting a live session.
import {launch} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const dir='output/playwright'
await mkdir(dir,{recursive:true})
const poses=process.argv.slice(2)
const [width,height]=(process.env.SIZE||'340x212').split('x').map(Number)
const count=Number(process.env.SAMPLES||1)
const n=Number(process.env.COLS||4)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',err=>console.log(err.stack))
  await page.goto('http://127.0.0.1:5070/')
  await page.waitForSelector('canvas[data-ready=yes]')
  const pixels=await page.evaluate(({poses,n,width,height,count})=>{
    const source=document.querySelector('canvas')
    const grid=document.createElement('canvas')
    grid.width=(width+2)*n
    grid.height=(height+2)*Math.ceil(poses.length/n)
    const ctx=grid.getContext('2d',{alpha:false})
    for(const [i,spec] of poses.entries()){
      const [route,t='0']=spec.split(':')
      const [id,next]=route.split('~')
      if(id==='film'||id==='guide')window.drawTime(+t,id==='guide')
      else window.draw(+t,id,next)
      if(count>1)window.expose(count)
      ctx.drawImage(source,(i%n)*(width+2),Math.floor(i/n)*(height+2),width,height)
    }
    return grid.toDataURL('image/jpeg',.96).split(',')[1]
  },{poses,n,width,height,count})
  const dest=dir+'/'+(process.env.PREFIX||'grid')+'.jpg'
  await writeFile(dest,Buffer.from(pixels,'base64'))
}finally{await browser.close()}
