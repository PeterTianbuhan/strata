// Render each composition directly on its own film gate. The mobile poses
// are separate compositions, including changes to how the parts separate.
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile,rename,stat,open} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {collection,printPose} from './stills.mjs'

const env=process.env, samples=Number(env.SAMPLES||32)
const master=resolve(env.CAPTURE||'output/capture/index.html')
const digest=value=>createHash('sha256').update(value).digest('hex')
const sha=digest(await readFile(master))
const base=env.OUT||'Wallpapers'
const list=process.argv.slice(2)
const chosen=collection.filter(({name})=>!list.length||list.includes(name))
if(!chosen.length)throw Error('No matching composition')
const long=Number(env.LONG||3840),short=Math.round(long*9/16)
assert.ok(samples>0&&long>0)
const records=resolve('output/prints/'+digest(resolve(base)).slice(0,12))
await mkdir(records,{recursive:true})
const browser=await launch()
const errors=[]
try{
 for(const orientation of ['Desktop','Portrait']){
  if(env.LAYOUT&&env.LAYOUT!==orientation)continue
  const portrait=orientation==='Portrait'
  const dir=resolve(base,orientation)
  const [width,height]=portrait?[short,long]:[long,short]
  await mkdir(dir,{recursive:true})
  const page=await browser.newPage({acceptDownloads:true,viewport:portrait?{width:450,height:800}:{width:800,height:450}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,220)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await page.goto(pathToFileURL(master).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  await page.evaluate(({width,height})=>{
    window.studio.resize(width,height)
    const canvas=document.querySelector('canvas')
    if(canvas.width!==width||canvas.height!==height)throw Error('Print resolution unavailable')
  },{width,height})
  for(const art of chosen){
    const {name}=art
    const spec=art[orientation]
    const file=join(dir,name+'.png')
    const stamp=join(records,orientation+'-'+name+'.json')
    const pose=printPose(spec)
    const job={sha,spec,samples,width,height,pose}
    const record=await readFile(stamp,'utf8').then(s=>JSON.parse(s)).catch(()=>null)
    if(!env.FORCE&&record&&record.size>width*height*.25&&record.id===digest(JSON.stringify(job))&&await stat(file).then(s=>s.size===record.size).catch(()=>false)){
      console.log('cached',orientation,name)
      continue
    }
    const begin=performance.now()
    const download=page.waitForEvent('download',{timeout:90000})
    await page.evaluate(async({spec,name,samples,pose})=>{
      const [route,pos]=spec.split(':'),[id,next]=route.split('~')
      const node=window.director.catalog.get(id.split('@')[0])
      if(!node)throw Error('Invalid view '+spec)
      window.director.select(node)
      window.draw(+pos,id,next)
      window.expose(samples)
      const canvas=document.querySelector('canvas')
      const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!file)throw Error('PNG encoding failed')
      const tmp=document.createElement('a')
      tmp.download=name+'.png'
      tmp.href=URL.createObjectURL(window.printWithView(file,pose))
      tmp.click()
      setTimeout(()=>URL.revokeObjectURL(tmp.href),5000)
    },{spec,name,samples,pose})
    const item=await download
    const partial=file+'.part'
    await item.saveAs(partial)
    await item.delete()
    const handle=await open(partial,'r')
    const {buffer:header}=await handle.read(Buffer.alloc(24),0,24,0)
    await handle.close()
    assert.equal(header.readUInt32BE(0),0x89504e47)
    assert.equal(header.readUInt32BE(16),width)
    assert.equal(header.readUInt32BE(20),height)
    assert.deepEqual(errors,[])
    assert.ok((await stat(partial)).size>width*height*.25,'Empty print '+name)
    await rename(partial,file)
    const size=(await stat(file)).size
    await writeFile(stamp,JSON.stringify({...job,size,id:digest(JSON.stringify(job))}))
    console.log(orientation,name,size,(performance.now()-begin).toFixed(0)+'ms')
  }
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
