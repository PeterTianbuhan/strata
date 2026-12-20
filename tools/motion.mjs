import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
const browser=await launch()
const fps=+(process.env.FPS||30)
const long=process.env.REEL==='orbit'?'orbit':!!process.env.LONG
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:320,height:180}})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
 await page.waitForSelector('canvas[data-ready=yes]')
 const data=await page.evaluate(({fps,long})=>{
  const {studio,feature,score,drawTime}=window
  const reel=long==='orbit'?window.revolution:long?score:feature
  const source=document.querySelector('canvas'),scratch=document.createElement('canvas')
  const width=scratch.width=source.width,height=scratch.height=source.height
  const ctx=scratch.getContext('2d',{willReadFrequently:true})
  const pixels=()=>{ctx.drawImage(source,0,0);return ctx.getImageData(0,0,width,height).data}
  const n=Math.round(reel.length*fps),items=[]
  const q=studio.camera.quaternion
  const last=q.clone()
  let prev,past
  for(let i=0;i<=n;i++){
   const time=i*reel.length/n
   drawTime(time,long)
   const img=pixels()
   if(prev){
     let sum=0,moved=0,dd=0
     for(let j=0;j<img.length;j+=4){
       const d=Math.max(Math.abs(img[j]-prev[j]),Math.abs(img[j+1]-prev[j+1]),Math.abs(img[j+2]-prev[j+2]))
       sum+=d
       if(d>30)moved++
       if(past)dd+=Math.abs(img[j+1]+past[j+1]-2*prev[j+1])
     }
     const round=u=>+u.toFixed(4)
     const clip=reel.sample(time)
     items.push([round(time),round(sum/width/height),round(moved/width/height),round(dd/width/height),
       round(last.angleTo(q)*fps*180/Math.PI),clip.node.id+(clip.passage?'~'+clip.passage.branch.id:'')])
   }
   last.copy(q);past=prev;prev=img
  }
  return items
 },{fps,long})
 await mkdir('output/proof',{recursive:true})
 await writeFile('output/proof/'+(long==='orbit'?'orbit':long?'tour':'film')+'-motion.json',JSON.stringify(data))
 console.log('frames',data.length,'errors',errors)
 for(const k of [1,3,4]){
  const list=[]
  for(const row of [...data].sort((a,b)=>b[k]-a[k])){
    if(list.every(t=>Math.abs(t[0]-row[0])>.68))list.push(row)
    if(list.length>=8)break
  }
  console.log(['','max change','','acceleration','rotation'][k],list.map(r=>r[5]+' @'+r[0]+' '+r[k]))
 }
}finally{await browser.close()}
