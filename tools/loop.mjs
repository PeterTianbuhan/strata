// Measure projected trajectories, including the join. Running through the
// actual camera with the render pass disabled makes this cheap at 60 fps.
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await launch(),fps=+(process.env.FPS||60),errors=[]
const label=process.env.LABEL||'motion'
await mkdir('output/proof',{recursive:true})
try{
 for(const size of (process.env.SIZE||'3840x2160,2160x3840,4520x1950').split(',')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width:640,height:360}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  const data=await page.evaluate(({fps,width,height})=>{
    const {studio,director,revolution,drawTime}=window
    const rate=Math.round(revolution.length*fps)
    const camera=studio.camera
    camera.aspect=width/height
    let sample
    studio.render=(_,span)=>{
      camera.updateMatrixWorld()
      const positions=[]
      for(const {o,points} of director.current.bounds)for(const point of points){
        const q=point.clone().applyMatrix4(o.matrixWorld).project(camera)
        positions.push(q.x*width/2,q.y*height/2)
      }
      sample={positions,span:span/camera.zoom}
    }
    const history=[]
    for(let i=0;i<rate;i++){
      drawTime(i/fps,'orbit')
      history.push(sample)
    }
    const rows=history.map(({positions,span},i)=>{
      const prev=history[(i+rate-1)%rate],next=history[(i+1)%rate]
      let v=0,a=0
      for(let j=0;j<positions.length;j+=2){
        const diff=k=>next.positions[k]-prev.positions[k]
        const accel=k=>next.positions[k]+prev.positions[k]-2*positions[k]
        v=Math.max(v,Math.hypot(diff(j),diff(j+1))*.5)
        a=Math.max(a,Math.hypot(accel(j),accel(j+1)))
      }
      const round=x=>+x.toFixed(5)
      return {t:round(i/fps),v:round(v),a:round(a),scale:round(span),
       lens:round(1000*(next.span+prev.span-2*span)/span)}
    })
    return rows
  },{fps,width,height})
  await writeFile('output/proof/orbit-'+label+'-'+size+'.json',JSON.stringify(data))
  assert.ok(data.every(d=>Number.isFinite(d.a)&&Number.isFinite(d.v)))
  const top=(key,n=5)=>[...data].sort((a,b)=>Math.abs(b[key])-Math.abs(a[key])).slice(0,n).map(s=>s.t+'s '+s[key]).join(' / ')
  console.log(size,data.length,'frames, speed peaks',top('v',2),'px per frame')
  console.log('acceleration',top('a'),'join',data[0].a,'px per frame²')
  console.log('lens',top('lens',3),'per mille')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
