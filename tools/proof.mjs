// Profile the actual footage before exporting it. Read coverage from the
// multisampled 3D target before compositing it with the dark backdrop.
import {launch} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dest='output/proof'
await mkdir(dest,{recursive:true})
const browser=await launch()
const mode=process.env.REEL==='orbit'?'orbit':!!process.env.LONG
const sizes=(process.env.SIZE||'384x216,173x361').split(',')
let failures=0
try{
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>console.error(e.stack))
  await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  const summary=await page.evaluate(({step,full})=>{
   const {studio,drawTime}=window
   const reel=full==='orbit'?window.revolution:full?window.score:window.feature
   const canvas=studio.renderer.domElement,w=canvas.width,h=canvas.height
   const hasHalf=studio.target.texture.type===1016
   const source=hasHalf?new Uint16Array(w*h*4):new Uint8Array(w*h*4)
   const copy=document.createElement('canvas')
   copy.width=w;copy.height=h
   const ctx=copy.getContext('2d',{willReadFrequently:true})
   const pixels=()=>{ctx.drawImage(canvas,0,0);return ctx.getImageData(0,0,w,h).data}
   function stats(){
     studio.renderer.readRenderTargetPixels(studio.target,0,0,w,h,source)
     let count=0,sides=0,sum=0,white=0,black=0,peak=0,x0=w,x1=0,y0=h,y1=0
     const p=pixels()
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const k=4*(w*y+x)
       if(!source[k+3])continue
       count++
       const j=4*(w*(h-1-y)+x)
       const l=p[j]*.213+p[j+1]*.715+p[j+2]*.072
       if(l<28)black++
       if(l>240)white++
       peak=Math.max(peak,l)
       sum+=l
       if(y===0||y===h-1||x===0||x===w-1)sides++
       x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
     }
     const rnd=n=>+n.toFixed(3)
     const area=Math.max(1,count)
     return {cover:rnd(count/w/h),sides,luma:rnd(sum/area),white:rnd(white/area),dark:rnd(black/area),
       peak:rnd(peak),x0,x1,y0,y1}
   }
   function change(a,b){
    let diff=0,sum=0
    for(let j=0;j<a.length;j+=4){
      const d=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
      if(d>10)diff++
      sum+=d
    }
    return {changed:+(diff/w/h).toFixed(5),mean:+(sum/w/h).toFixed(4)}
   }
   const samples=[],clips=[],cuts=[]
   for(const c of reel.clips){
     const name=c.node.id+(c.branch?'~'+c.branch.id:'')+(c.back?'-':'+')
     clips.push({name,start:+c.at.toFixed(4),length:c.duration})
     if(c.branch){
       // Pressing A from a manually interrupted zoom should find the very
       // same frame, even when the lens follows a non-uniform time curve.
       for(let j=0;j<41;j++){
         const t=c.at+c.duration*(j+.5)/41
         const state=reel.sample(t)
         if(Math.abs(reel.locate(state.node,state.progress,state.passage)-t)>.00001)
           throw Error('Cannot resume '+name+' at '+t)
       }
     }
     drawTime(c.at-.0000001,full)
     const before=pixels()
     drawTime(c.at+.0000001,full)
     const after=pixels()
     const result=change(before,after)
     if(result.changed>.002||result.mean>.08)cuts.push({name,...result})
     const n=Math.ceil(c.duration/step)
     for(let i=0;i<n;i++){
       const t=c.at+c.duration*i/n
       if(i!==0)drawTime(t,full)
       const state=reel.sample(t)
       samples.push({name,t:+t.toFixed(4),p:+(state.passage?state.passage.step:state.progress).toFixed(4),...stats()})
     }
   }
   return {length:reel.length,clips,cuts,samples}
  },{step:Number(process.env.STEP||1.3),full:mode})
  const prefix=(mode==='orbit'?'orbit-film':mode?'tour':'film')+'-'+size
  await writeFile(dest+'/'+prefix+'.json',JSON.stringify(summary,null,1))
  const blank=summary.samples.filter(s=>s.cover<.01||s.peak<45)
  const small=summary.samples.filter(s=>s.cover<.05)
  const by=s=>s.name+'@'+s.t+'('+s.cover+')'
  console.log(prefix,summary.length.toFixed(2)+'s',summary.clips.length,'shots',summary.samples.length,'frames sampled')
  console.log('boundaries',summary.cuts.length,summary.cuts.slice(0,10))
  console.log('empty',blank.length,blank.slice(0,8).map(by),'small',small.length,small.slice(0,8).map(by))
  failures+=blank.length+summary.cuts.length
  await page.close()
 }
}finally{await browser.close()}
if(failures)process.exitCode=1
