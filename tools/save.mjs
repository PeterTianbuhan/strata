// Exercise the same keyboard download as a viewer at the high-load macro
// transitions and check every exported file for dimensions and actual pixels.
import {launch} from './browser.mjs'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const file=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const dir='output/playwright'
const errors=[]
await mkdir(dir,{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:450,height:800},acceptDownloads:true})
 page.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 for(const shot of ['die~metal/0.5993///1','metal~fin/0.5993///1','flash/0.89']){
  await page.goto(file+'#'+shot)
  await page.waitForSelector('canvas[data-ready=yes]')
  const before=page.url()
  const download=page.waitForEvent('download',{timeout:40000})
  await page.keyboard.press('p')
  const item=await download
  const path=dir+'/'+item.suggestedFilename()
  await item.saveAs(path)
  const data=await readFile(path)
  assert.equal(data.readUInt32BE(16),2160)
  assert.equal(data.readUInt32BE(20),3840)
  assert.ok(data.length>2000000)
  assert.equal(page.url(),before)
  const luma=await page.evaluate(async bytes=>{
    const img=new Image()
    img.src='data:image/png;base64,'+bytes
    await img.decode()
    const c=document.createElement('canvas')
    c.width=90;c.height=160
    const ctx=c.getContext('2d')
    ctx.drawImage(img,0,0,90,160)
    const {data}=ctx.getImageData(0,0,90,160)
    let high=0
    for(let j=0;j<data.length;j+=4)if(data[j]+data[j+1]+data[j+2]>300)high++
    return high/(90*160)
  },data.toString('base64'))
  assert.ok(luma>.003)
  console.log(shot,data.length,'bytes',luma.toFixed(4),'bright')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
