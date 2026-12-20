import {spawn,execFileSync} from 'node:child_process'
import {resolve,extname,basename} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const file=resolve(process.argv[2]||'Film/Strata-4K60.mp4')
const video=extname(file)==='.mp4'
const fps=Number(process.env.FPS||60)
const width=192,height=108,size=width*height
const dest=resolve('output/proof')
await mkdir(dest,{recursive:true})
let expected=0
if(video){
 const raw=execFileSync('ffprobe',['-v','error','-show_entries',
  'stream=codec_type,codec_name,width,height,time_base,avg_frame_rate,nb_frames,duration,color_space,color_range:packet=pts,dts,duration,size,flags','-of','json',file],{maxBuffer:32e6})
 const {streams,packets}=JSON.parse(raw)
 assert.equal(streams.length,1,'unexpected additional track')
 const stream=streams[0]
 console.log(stream)
 assert.equal(stream.codec_type,'video')
 assert.equal(stream.width,3840);assert.equal(stream.height,2160)
 assert.equal(stream.avg_frame_rate,fps+'/1')
 expected=Number(stream.nb_frames)
 assert.equal(expected,packets.length)
 const [n,d]=stream.time_base.split('/').map(Number)
 const step=d/(fps*n)
 assert.ok(Number.isInteger(step))
 for(const [i,p] of packets.entries()){
  assert.equal(p.pts,step*i,'pts at '+i)
  assert.equal(p.dts,step*i,'dts at '+i)
  assert.equal(p.duration,step,'duration at '+i)
  assert.ok(p.size>0)
 }
 if(process.env.FRAMES)assert.equal(expected,Number(process.env.FRAMES))
 console.log('constant interval',step,'ticks ·',expected,'packets')
}
const args=['-hide_banner','-loglevel','error','-xerror','-threads','3','-i',file,'-an',
 '-vf','scale='+width+':'+height+':flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','pipe:1']
const decode=spawn('ffmpeg',args,{stdio:['ignore','pipe','inherit']})
const done=once(decode,'exit')
const stats=[],bad=[],jumps=[]
let prior=null,first=null
function inspect(frame){
 const i=stats.length
 let sum=0,count=0,peak=0,change=0,dark=0
 for(let j=0;j<size;j++){
  const v=frame[j]
  sum+=v
  if(v>peak)peak=v
  if(v<6)dark++
  if(v>66)count++
  if(prior)change+=Math.abs(v-prior[j])
 }
 const round=a=>+a.toFixed(4)
 const record={i,mean:round(sum/size),peak,fraction:round(count/size),delta:round(change/size)}
 if(peak<79||sum/size<10||dark/size>.88||count<16)bad.push({...record,type:'dark'})
 if(record.delta>12)jumps.push(record)
 stats.push(record)
 if(!first)first=frame
 prior=frame
}
let buf=Buffer.alloc(0)
for await(const b of decode.stdout){
 buf=Buffer.concat([buf,b])
 while(buf.length>=size){
   inspect(buf.subarray(0,size))
   buf=buf.subarray(size)
 }
}
const [code]=await done
assert.equal(code,0)
assert.equal(buf.length,0)
assert.ok(stats.length>1)
if(expected)assert.equal(stats.length,expected)
let loop=0
for(let j=0;j<size;j++)loop+=Math.abs(prior[j]-first[j])
loop/=size
const min=field=>stats.reduce((a,b)=>a[field]<b[field]?a:b)
const max=field=>stats.reduce((a,b)=>a[field]>b[field]?a:b)
const result={frames:stats.length,loop,minimum:min('fraction'),dimmest:min('mean'),brightest:max('mean'),fastest:max('delta')}
await writeFile(resolve(dest,basename(file)+'.json'),JSON.stringify({result,bad,jumps,stats}))
console.log(result)
console.log('dark',bad.length,bad.slice(0,4),'motion peaks',jumps.length)
assert.equal(bad.length,0)
if(process.env.LOOP)assert.ok(loop<1.4,'first and last frame difference '+loop)

