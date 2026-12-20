import {launch} from './browser.mjs'
const b=await launch()
try {
  const p=await b.newPage({viewport:{width:1280,height:800}})
  await p.goto('http://127.0.0.1:5070/')
  await p.waitForSelector('canvas[data-ready=yes]')
  for(const id of process.argv.length>2?process.argv.slice(2):['card','board','fan-l','package','metal','shroud']){
    const summary=await p.evaluate(id=>{
      const d=window.director
      window.draw(1,id)
      const times=[],hit={}
      for(let i=0;i<100;i++){
        const x=innerWidth*(.2+.6*((i*.61803398875)%1))
        const y=innerHeight*(.1+.8*((i*.75487766)%1))
        const t=performance.now(),n=d.hit(x,y)
        times.push(performance.now()-t)
        if(n)hit[n.id]=(hit[n.id]||0)+1
      }
      times.sort((a,b)=>a-b)
      return {p50:times[50].toFixed(2),p90:times[90].toFixed(2),p99:times[99].toFixed(2),hit}
    },id)
    console.log(id,summary)
  }
}finally{await b.close()}
