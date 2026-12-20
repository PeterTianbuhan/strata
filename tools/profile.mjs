import {launch} from './browser.mjs'
const browser=await launch()
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
 await page.goto('http://127.0.0.1:5070')
 await page.waitForSelector('canvas[data-ready=yes]')
 for(const id of (process.argv.length>2?process.argv.slice(2):['card','board','cooler','pipe','package','die','motor-l','fan-l','bearing-l','memory','cells','metal','fin'])){
  const values=await page.evaluate(async ([id,spin])=>{
    const gl=window.studio.renderer
    gl.info.autoReset=false
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    window.draw(.3,id)
    await frame()
    const diffs=[],update=[]
    for(let i=0;i<52;i++){
     gl.info.reset()
     const start=performance.now()
     window.draw(i/51,spin?id+'@'+(i/51*360)+',17':id)
     const stop=performance.now()
     await frame()
     if(i>3){diffs.push(performance.now()-start);update.push(stop-start)}
    }
    const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)].toFixed(1)
    return {medianMs:median(diffs),cpuMs:median(update),slowMs:diffs[43].toFixed(1),triangles:gl.info.render.triangles,calls:gl.info.render.calls}
  },[id,!!process.env.SPIN])
  console.log(id,values)
 }
} finally {await browser.close()}
