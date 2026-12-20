// Render the actual WebGL timeline at a fixed frame interval. The video
// encoder receives the canvas in the same task, before its next swap.
// The isolated capture build keeps live edits out of long offline takes.
import {launch} from './browser.mjs'
import {resolve,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,stat,open,readFile,rename,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {strict as assert} from 'node:assert'
const env=process.env
const featureFile=resolve(env.CAPTURE||'output/capture/index.html')
const sha=createHash('sha256').update(await readFile(featureFile)).digest('hex').slice(0,12)
const fps=+(env.FPS||60),samples=+(env.SAMPLES||8),bitrate=+(env.MBIT||52)*1e6
const detailRate=env.DETAIL_MBIT?Number(env.DETAIL_MBIT)*1e6:bitrate
const [width,height]=(env.SIZE||'3840x2160').split('x').map(Number)
const hevc=env.CODEC==='hevc'
const format=hevc?'hevc':'h264'
const start=+(env.START||0),shutter=Number(env.SHUTTER??.432)
const mode=env.REEL==='orbit'?'orbit':false
const film=env.OUTPUT||(mode?'Film/Strata-Orbit-4K60.mp4':'Film/Strata-4K60.mp4')
const rates=detailRate===bitrate?bitrate:bitrate+'_'+detailRate
const tag=[sha,mode||'film',width,height,fps,samples,format,rates,start,env.LENGTH||'loop',shutter].join('-')
const folder=resolve('output/reels/'+tag)
await mkdir(folder,{recursive:true})
await mkdir(dirname(film),{recursive:true})
const browser=await launch()
const segments=[]
const errors=[]
let frames,seconds
try{
 const viewport={width:Math.round(1280*width/Math.max(width,height)),height:Math.round(1280*height/Math.max(width,height))}
 const page=await browser.newPage({viewport})
 page.on('pageerror',e=>errors.push(e.message.slice(0,364)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,351))})
 await page.goto(pathToFileURL(featureFile).href)
 await page.waitForSelector('canvas[data-ready=yes]')
 const length=await page.evaluate(({width,height,start,mode})=>{
  window.drawTime(start,mode)
  window.studio.resize(width,height)
  window.drawTime(start,mode)
  if(document.querySelector('canvas').width!==width)throw Error('Frame size mismatch')
  return (mode?window.revolution:window.feature).length
 },{width,height,start,mode})
 seconds=+(env.LENGTH||length)
 frames=Math.round(seconds*fps)
 const config={width,height,fps,bitrate,detailRate,hevc,samples,start,frameTime:seconds/frames,shutter,mode}
 console.log(JSON.stringify({tag,frames,seconds,film,config}))
 const chunk=Math.round(fps*5)
 let destination,count=0,received=0,bytes=0,previous=0
 const began=performance.now()
 await page.exposeFunction('appendVideo',async(encoded,pts,key)=>{
   if(!count)assert.equal(key,true)
   if(count&&pts<=previous)throw Error('Nonmonotonic packet '+pts+' after '+previous)
   previous=pts
   const block=Buffer.from(encoded,'base64')
   await destination.writeFile(block)
   bytes+=block.length
   count++
 })
 for(let first=0;first<frames;first+=chunk){
   const part=folder+'/'+String(segments.length).padStart(4,'0')+'.'+format
   segments.push(part)
   const size=Math.min(chunk,frames-first)
   if(await stat(part).then(f=>f.size>0).catch(()=>false)){console.log('cached',first,size);continue}
   destination=await open(part+'.work','w')
   count=0
   try {
    await page.evaluate(async({cfg,first,size})=>{
      const {width,height,fps,hevc,samples,start,frameTime,shutter,mode}=cfg
      // The regular lines on the die are the hardest part to encode.
      // Spend bits here instead of on the still dark area around the case.
      const mid=window.feature.sample(start+frameTime*(first+size*.5))
      const target=mid.passage?.branch.id??mid.node.id
      const bitrate=!mode&&['die','metal','fin'].includes(target)?cfg.detailRate:cfg.bitrate
      const canvas=document.querySelector('canvas')
      const config={codec:hevc?'hvc1.1.6.L153.B0':'avc1.640034',width,height,bitrate,
        hardwareAcceleration:'prefer-hardware',framerate:fps,latencyMode:'realtime',bitrateMode:'variable'}
      if(hevc)config.hevc={format:'annexb'}
      else config.avc={format:'annexb'}
      let failure=null
      let write=Promise.resolve()
      const encoder=new VideoEncoder({
        error:e=>{failure=e.message},
        output:chunk=>{
          const bytes=new Uint8Array(chunk.byteLength)
          chunk.copyTo(bytes)
          let chars=''
          for(let i=0;i<bytes.length;i+=16384)chars+=String.fromCharCode(...bytes.subarray(i,i+16384))
          const data=btoa(chars)
          write=write.then(()=>window.appendVideo(data,chunk.timestamp,chunk.type==='key'))
        }
      })
      encoder.configure(config)
      try{
        for(let i=0;i<size;i++){
          const f=first+i
          if(failure)throw Error(failure)
          window.frameAt(start+frameTime*f,samples,shutter*frameTime,mode)
          if(window.studio.renderer.getContext().isContextLost())throw Error('WebGL failed on frame '+f)
          const frame=new VideoFrame(canvas,{timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps),alpha:'discard'})
          encoder.encode(frame,{keyFrame:i%(fps*2)===0})
          frame.close()
          if(encoder.encodeQueueSize>5)await encoder.flush()
          if(i%8===7)await write
        }
        await encoder.flush()
        await write
        if(failure)throw Error(failure)
      }finally{if(encoder.state!=='closed')encoder.close()}
    },{cfg:config,first,size})
   }finally{await destination.close()}
   assert.equal(count,size)
   assert.deepEqual(errors,[])
   await rename(part+'.work',part)
   received+=count
   const speed=received*1000/(performance.now()-began)
   console.log('Rendered',first+count,'/',frames,'at',speed.toFixed(2),'fps',Math.round(bytes/1e6),'MB',Math.round((frames-first-count)/speed),'s remaining')
 }
 await writeFile(folder+'/settings.json',JSON.stringify({sha,film,config,frames,seconds,segments:segments.map(p=>basename(p))},null,2))
}finally{await browser.close()}
// No intermediate JPEG compression or frame-rate conversion. Concatenate
// same-format elementary streams, then index them in one standard MP4.
const temp=film+'.part.mp4'
const processVideo=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-fflags','+genpts',
  '-f',format,'-framerate',String(fps),'-i','pipe:0','-c:v','copy','-an','-bsf:v','setts=ts=N/'+fps+'/TB:duration=1/'+fps+'/TB','-movflags','+faststart',
  ...(hevc?['-tag:v','hvc1']:[]),'-video_track_timescale',String(fps*1000),temp],{stdio:['pipe','ignore','inherit']})
const done=once(processVideo,'exit')
for(const path of segments){
 const block=await readFile(path)
 if(!processVideo.stdin.write(block))await once(processVideo.stdin,'drain')
}
processVideo.stdin.end()
const [code]=await done
assert.equal(code,0)
await rename(temp,film)
console.log('Complete',film,frames,'frames',(await stat(film)).size,'bytes')
