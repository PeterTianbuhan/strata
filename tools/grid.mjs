// Capture a compact matrix of actual WebGL views. Use it to inspect the
// opposite faces and transitional poses without interrupting a live session.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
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
  const errors=[]
  page.on('pageerror',err=>errors.push(err.stack))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,960))})
  const master=process.env.CAPTURE
  await page.goto(master?pathToFileURL(resolve(master)).href:'http://127.0.0.1:5070/')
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
      if(id.startsWith('orbit-')&&next){
        const [branch,pose]=next.split('@')
        const [az=0,el=0,bank=0]=pose.split(',').map(a=>Number(a)*Math.PI/180)
        const part=id.slice(6)
        if(!i||window.director.current.id!==part)window.draw(1,part)
        const orbit=window.feature.sample(0).orbit
        orbit.zoom=1;orbit.q.identity()
        for(const [x,y,z,angle] of [[0,1,0,az],[1,0,0,el],[0,0,1,bank]]){
          const axis=window.studio.camera.position.clone().set(x,y,z)
          orbit.q.multiply(orbit.q.clone().setFromAxisAngle(axis,angle))
        }
        const render=()=>window.director.bridge(window.director.catalog.get(branch),+t,orbit,orbit)
        if(count>1)window.studio.expose(count,render)
        else render()
      }else{
        if(id==='film'||id==='guide'||id==='orbit')window.drawTime(+t,id==='orbit'?'orbit':id==='guide')
        else window.draw(+t,id,next)
        if(count>1)window.expose(count)
      }
      ctx.drawImage(source,(i%n)*(width+2),Math.floor(i/n)*(height+2),width,height)
    }
    return grid.toDataURL('image/jpeg',.96).split(',')[1]
  },{poses,n,width,height,count})
  if(errors.length)throw Error(errors.slice(0,3).join('\n'))
  const dest=dir+'/'+(process.env.PREFIX||'grid')+'.jpg'
  await writeFile(dest,Buffer.from(pixels,'base64'))
}finally{await browser.close()}
