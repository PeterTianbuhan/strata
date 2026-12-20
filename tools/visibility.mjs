// Find when a renderer switches a buried part on or off, then check that
// the transition remains hidden when the viewer turns to the far side.
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const browser=await launch()
const errors=[]
try {
 for(const size of (process.env.SIZE||'284x160,157x281').split(',')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  const tests=await page.evaluate(({w,h,step})=>{
    const {director,draw}=window
    const canvas=document.querySelector('canvas'),scratch=document.createElement('canvas')
    scratch.width=w;scratch.height=h
    const ctx=scratch.getContext('2d',{willReadFrequently:true})
    function frame(p,spec){
      draw(p,spec)
      ctx.drawImage(canvas,0,0)
      return ctx.getImageData(0,0,w,h).data
    }
    function compare(a,b){
      let large=0,sum=0,peak=0
      for(let i=0;i<a.length;i+=4){
        const v=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        if(v>20)large++
        peak=Math.max(peak,v)
        sum+=v
      }
      return {mean:+(sum/w/h).toFixed(3),peak,changed:+(large/w/h*100).toFixed(3)}
    }
    const tests=[]
    for(const n of director.catalog.values()){
      draw(0,n.id)
      function mask(p){
        n.frame(p,w<h?1:0,0)
        let result=''
        n.body.traverse(o=>{if(!o.visible)result+=o.id+','})
        return result
      }
      let prev=mask(0)
      const cuts=[]
      for(let i=1;i<=100;i++){
        let lo=(i-1)/100,hi=i/100
        const next=mask(hi)
        if(prev!==next){
          for(let k=0;k<21;k++){const mid=(lo+hi)/2;if(mask(mid)===prev)lo=mid;else hi=mid}
          cuts.push([lo,hi])
        }
        prev=next
      }
      for(const [lo,hi] of cuts){
        const rows=[]
        for(let a=0;a<360;a+=step)for(const angle of [[a,0],[0,a],[a,23]]){
          const spec=n.id+'@'+angle
          rows.push({angle:angle.join(','),...compare(frame(lo,spec),frame(hi,spec))})
        }
        tests.push({id:n.id,cut:+lo.toFixed(6),samples:rows.length,...rows.sort((a,b)=>b.mean-a.mean)[0]})
      }
    }
    return tests
  },{w:width,h:height,step:Number(process.env.STEP||24)})
  console.log(size,tests.reduce((sum,o)=>sum+o.samples,0),'visibility checks. Largest changes',
    tests.sort((a,b)=>b.mean-a.mean).slice(0,3))
  errors.push(...tests.filter(v=>v.mean>.16||v.changed>.18))
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
