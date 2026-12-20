// A cut on the very first or last frame can conceal a jump in the middle
// of a manual, reversed camera move. Compare both ends in the framebuffer.
import {launch} from './browser.mjs'
const b=await launch()
let bad=0
try{
  for(const size of (process.env.SIZE||'416x260,222x444').split(',')){
    const [width,height]=size.split('x').map(Number)
    const page=await b.newPage({viewport:{width,height}})
    page.on('pageerror',e=>console.error(e.stack))
    await page.goto('http://127.0.0.1:5070/')
    await page.waitForSelector('canvas[data-ready=yes]')
    const result=await page.evaluate(angles=>{
      const scene=document.querySelector('canvas')
      const scratch=document.createElement('canvas')
      const w=scratch.width=scene.width,h=scratch.height=scene.height
      const ctx=scratch.getContext('2d',{willReadFrequently:true})
      function frame(...args){
        window.draw(...args)
        ctx.drawImage(scene,0,0)
        return ctx.getImageData(0,0,w,h).data
      }
      function compare(a,b){
        let changed=0,sum=0,peak=0
        for(let i=0;i<a.length;i+=4){
          const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
          if(v>10)changed++
          peak=Math.max(peak,v)
          sum+=v
        }
        return [+((sum*4/a.length).toFixed(4)),peak,changed]
      }
      const tests=[]
      for(const suffix of angles)for(const n of window.director.catalog.values())for(const child of n.branches){
        const route=n.id+suffix
        const start=compare(frame(1,route),frame(0,route,child.id))
        const end=compare(frame(1,route,child.id),frame(0,child.id))
        tests.push({path:route+' → '+child.id,start,end})
      }
      return tests
    },(process.env.ANGLES||'|@173,22,-13|@65,-41,4,1.13').split('|'))
    await page.close()
    const failures=result.filter(r=>[r.start,r.end].some(([mean,,pixels])=>mean>.08||pixels>width*height*.002))
    console.log(size,result.length,'connections,',failures.length,'mismatches')
    if(failures.length)console.table(failures)
    bad+=failures.length
  }
}finally{await b.close()}
if(bad)process.exitCode=1
