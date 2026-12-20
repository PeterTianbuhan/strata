// The contact sheets are generated from the finished PNGs. Following a
// thumbnail reopens the model at the exact pose, without a network server.
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {Euler,Quaternion} from 'three'
import {launch} from './browser.mjs'
import {collection} from './stills.mjs'
import assert from 'node:assert/strict'

const base=resolve(process.env.OUT||'Wallpapers')
function anchor(spec){
 const [route,pos]=spec.split(':')
 const [id,next]=route.split('~')
 const [name,params]=id.split('@')
 const numeric=n=>Math.round(n*1e5)/1e5
 let angle=''
 if(params){
  const [az=0,el=0,bank=0,zoom=1,x=0,y=0]=params.split(',').map(Number)
  const rad=Math.PI/180
  const q=new Quaternion().setFromEuler(new Euler(el*rad,az*rad,bank*rad,'YXZ'))
  angle=[...q.toArray(),zoom,x,y].map(numeric).join(',')
 }
 if(!next)return name+'/'+Number(pos)+(angle?'/'+angle:'')
 // Interactive passages store the clock, while study views specify the
 // eased position. Invert the cubic ease before making the link.
 let lo=0,hi=1
 for(let k=0;k<32;k++){
   const t=(lo+hi)*.5
   if(t*t*(3-2*t)<+pos)lo=t
   else hi=t
 }
 return [name+'~'+next,numeric((lo+hi)*.5),angle,'',1].join('/')
}
const sections=[]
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
   const previews=[]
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
     const href='../Strata.html#'+anchor(art[layout])
     previews.push('<a href="'+href+'" aria-label="'+art.label+'"><img alt="" src="'+thumb.data+'"></a>')
   }
   const sheet=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1])
   await writeFile(resolve(base,layout+'.jpg'),Buffer.from(sheet,'base64'))
   sections.push('<section class="'+layout+'">'+previews.join('\n')+'</section>')
   console.log(layout,previews.length,'prints decoded, verified and indexed')
   await page.close()
 }
}finally{await browser.close()}
const html=`<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#080a0e">
<link rel="icon" href="data:,">
<title>Strata · 十六个视角</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#080a0e;display:grid;place-items:center;min-height:100vh;min-height:100svh}
section{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}
a{display:block;overflow:hidden;outline-offset:-2px}
a:focus-visible{outline:2px solid #b6cab7}
img{display:block;width:100%;height:auto;aspect-ratio:16/9}
.Portrait{display:none}
@media(max-width:1100px){section{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){section{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(orientation:portrait){
 .Desktop{display:none}
 .Portrait{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
 img{aspect-ratio:9/16}
}
@media(orientation:portrait) and (max-width:740px){
 .Portrait{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 img{transition:transform .68s cubic-bezier(.2,.6,.3,1)}
 a:hover img,a:focus-visible img{transform:scale(1.048)}
}
</style>
<body>
${sections.join('\n')}
</body>
</html>`
await writeFile(resolve(base,'Index.html'),html)
console.log('Index.html',Buffer.byteLength(html),'bytes')
