// The contact sheets are generated from the finished PNGs. Following a
// thumbnail reopens the model at the exact pose, without a network server.
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch} from './browser.mjs'
import {collection} from './stills.mjs'
import {galleryPage} from './gallery-page.mjs'
import assert from 'node:assert/strict'

const base=resolve(process.env.OUT||'Wallpapers')
const embedded=new Map()
const refresh=process.argv.includes('--refresh')
const browser=await launch()
try {
 for(const layout of ['Desktop','Portrait']){
   const upright=layout==='Portrait'
   const page=await browser.newPage({viewport:{width:600,height:500}})
   await page.setContent('<input type=file><canvas></canvas>')
   const input=page.locator('input')
   const columns=upright?8:4, rows=Math.ceil(collection.length/columns)
   const width=upright?207:480,height=upright?368:270
   await page.evaluate(({w,h})=>{
    const c=document.querySelector('canvas')
    c.width=w;c.height=h
   },{w:width*columns,h:height*rows})
   if(refresh)await mkdir(resolve('gallery',layout),{recursive:true})
   for(const [i,art] of collection.entries()){
     const name=art.name+'.png'
     await input.setInputFiles(resolve(base,layout,name))
     const thumb=await page.evaluate(async({x,y,width,height,upright})=>{
       const file=document.querySelector('input').files[0]
       const image=await createImageBitmap(file)
       if(image.width!==(upright?2160:3840)||image.height!==(upright?3840:2160))throw Error(file.name+' dimensions')
       const out=document.createElement('canvas')
       out.width=upright?468:832;out.height=upright?832:468
       const ctx=out.getContext('2d',{alpha:false})
       ctx.imageSmoothingQuality='high'
       ctx.drawImage(image,0,0,out.width,out.height)
       image.close()
       const grid=document.querySelector('canvas').getContext('2d')
       grid.imageSmoothingQuality='high'
       grid.drawImage(out,x,y,width,height)
       const pixels=ctx.getImageData(0,0,out.width,out.height).data
       let light=0,peak=0
       for(let j=0;j<pixels.length;j+=4){
        const v=Math.max(pixels[j],pixels[j+1],pixels[j+2])
        if(v>82)light++
        if(v>peak)peak=v
       }
       return {data:out.toDataURL('image/jpeg',.93),light:light/(out.width*out.height),peak}
     },{width,height,x:width*(i%columns),y:height*Math.floor(i/columns),upright})
     assert.ok(thumb.light>.001&&thumb.peak>96,name+' is too dark')
     const key=layout+'/'+art.name+'.jpg'
     embedded.set(key,thumb.data)
     if(refresh)await writeFile(resolve('gallery',key),Buffer.from(thumb.data.split(',')[1],'base64'))
   }
   const sheet=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1])
   await writeFile(resolve(base,layout+'.jpg'),Buffer.from(sheet,'base64'))
   console.log(layout,collection.length,'prints decoded, verified and indexed')
   await page.close()
 }
}finally{await browser.close()}
const html=galleryPage(embedded)
await writeFile(resolve(base,'Index.html'),html)
console.log('Index.html',Buffer.byteLength(html),'bytes')
