// Inspect the silhouettes on horizontal and vertical sweeps. Keep sampling
// cheap by reading one small depth-tested alpha buffer, before compositing.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dest='output/proof'
const env=process.env
const browser=await launch()
const subjects=process.argv.slice(2)
const poses=(env.POSES||'0,.49,1').split(',').map(Number)
const step=Number(env.STEP||10)
const errors=[]
await mkdir(dest,{recursive:true})
try {
 for(const size of (env.SIZE||'256x144').split(',')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,256))})
  await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  const rows=[]
  const nodes=await page.evaluate(moving=>{
    window.draw(0,'card')
    const all=[...window.director.catalog.values()]
    return moving?all.flatMap(s=>s.branches.map(c=>s.id+'~'+c.id)):all.map(s=>s.id)
  },!!env.PASSAGES)
  for(const id of subjects.length?subjects:nodes){
   const views=await page.evaluate(({id,poses,step,light})=>{
    const {studio,draw,director,feature}=window
    const orbit=feature.sample(0).orbit
    orbit.zoom=1;orbit.pan.set(0,0)
    const {renderer,target}=studio,w=target.width,h=target.height
    const src=target.texture.type===1016?new Uint16Array(w*h*4):new Uint8Array(w*h*4)
    const views=[]
    const gl=renderer.getContext()
    const color=light?new Uint8Array(w*h*4):undefined
    for(const p of poses)for(const axis of [0,1]){
     let prev=null
     for(let angle=0;angle<=360;angle+=step){
      const rotation=axis?[0,angle]:[angle,0]
      const [part,next]=id.split('~')
      const spec=part+'@'+rotation
      if(next){
        // Dragging a caught transition adds the same rotation to both
        // cameras, rather than spinning a single endpoint of its path.
        const root=director.catalog.get(part),child=director.catalog.get(next)
        if(director.current!==root)director.select(root)
        const v=studio.camera.position.clone().set(axis,1-axis,0)
        orbit.q.setFromAxisAngle(v,angle*Math.PI/180)
        director.bridge(child,p,orbit,orbit)
      }else draw(p,spec)
      if(renderer.getContext().isContextLost())throw Error('Lost WebGL during '+spec)
      renderer.readRenderTargetPixels(target,0,0,w,h,src)
      if(color)gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,color)
      let count=0,edges=0,xsum=0,ysum=0,diff=0,peak=0,luma=0,glints=0
      const data=new Uint8Array(w*h)
      for(let j=0;j<w*h;j++){
        const on=src[4*j+3]?1:0
        if(prev&&on!==prev[j])diff++
        data[j]=on
        if(!on)continue
        const x=j%w,y=Math.floor(j/w)
        count++;xsum+=x;ysum+=y
        if(color){
          const i=j*4,c=Math.max(color[i],color[i+1],color[i+2])
          luma+=.2126*color[i]+.7152*color[i+1]+.0722*color[i+2]
          peak=Math.max(peak,c)
          if(c>84)glints++
        }
        if(x===0||x===w-1||y===0||y===h-1)edges++
      }
      prev=data
      const r=x=>+x.toFixed(5)
      views.push({id,p,axis,angle,ratio:r(count/w/h),delta:r(diff/w/h),cx:r(xsum/w/(count||1)),cy:r(ysum/h/(count||1)),edges,
        ...(color?{peak,mean:Math.round(luma/(count||1)*10)/10,bright:r(glints/w/h)}:{})})
     }
    }
    return views
   },{id,poses,step,light:!!env.LIGHT})
   rows.push(...views)
   const blank=views.filter(t=>t.ratio===0||t.peak===0)
   if(blank.length)errors.push(...blank)
   console.log(size,id,'min',Math.min(...views.map(t=>t.ratio)),'edge',Math.max(...views.map(t=>t.edges)))
  }
  await writeFile(resolve(dest,'orbit-'+(env.LABEL||(env.PASSAGES?'bridges':'all'))+'-'+size+'.json'),JSON.stringify(rows))
  console.log(size,rows.length,'views. Failures',errors.length)
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
