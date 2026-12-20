import {launch} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const dir='output/playwright'
await mkdir(dir,{recursive:true})
const url=process.argv[2]||pathToFileURL(resolve('Strata.html')).href
const browser=await launch()
const errors=[]
const sizes=(process.env.SIZE||'1280x800,390x844').split(',')
function listen(page){
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,380))})
  page.on('request',r=>{if(page.url().startsWith('file:')&&r.url().startsWith('http'))errors.push(r.url())})
}
try{
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number)
  const viewport={width,height}
  const useTouch=width<670
  const config={viewport,reducedMotion:'reduce',hasTouch:useTouch}
  // Obtain candidate points from projected geometry in the dev build, then
  // open a second, isolated file:// page and use only actual input there.
  const probe=await browser.newPage(config)
  listen(probe)
  await probe.goto('http://127.0.0.1:5070/')
  await probe.waitForSelector('canvas[data-ready=yes]')
  const list=await probe.evaluate(()=>{
    const d=window.director,cam=window.studio.camera
    const items=[]
    for(const part of d.catalog.values()){
      if(!part.branches.length)continue
      window.draw(1,part.id)
      const V=cam.position.constructor
      for(const b of part.branches){
        const candidates=[]
        function add(pos){
          const point=pos.clone().project(cam)
          const x=Math.round((point.x+1)*innerWidth*.5),y=Math.round((1-point.y)*innerHeight*.5)
          if(x>2&&x<innerWidth-2&&y>2&&y<innerHeight-2)candidates.push([x,y])
        }
        const sources=b.lens?part.bounds:part.bounds.filter(e=>e.o===b.body)
        for(const {o,points} of sources){
          const mean=points.reduce((sum,p)=>sum.add(p),new V()).divideScalar(points.length)
          add(mean.clone().applyMatrix4(o.matrixWorld))
          for(const step of [.4,.74,.94]){
           for(const pt of points.slice(0,28))add(mean.clone().lerp(pt,step).applyMatrix4(o.matrixWorld))
          }
        }
        if(b.body.visible)b.body.traverseVisible(o=>{
          if(!o.isMesh)return
          if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
          add(o.geometry.boundingBox.getCenter(new V()).applyMatrix4(o.matrixWorld))
        })
        let coords=candidates.find(([x,y])=>d.hit(x,y)===b)
        if(!coords){
          for(let i=0;i<144&&!coords;i++){
            const x=Math.round(((i*.754877666+.17)%1)*innerWidth),y=Math.round(((i*.56984029+.5)%1)*innerHeight)
            if(d.hit(x,y)===b)coords=[x,y]
          }
        }
        items.push({parent:part.id,child:b.id,coords})
      }
    }
    return items
  })
  await writeFile(dir+'/targets-'+size+'.json',JSON.stringify(list,null,2))
  await probe.close()
  const page=await browser.newPage(config)
  listen(page)
  await page.goto(url)
  async function wait(name,t){
    await page.waitForFunction(([node,p])=>{
      const d=document.querySelector('canvas')?.dataset
      return d?.node===node&&d.ready==='yes'&&Math.abs(Number(d.progress)-p)<.01
    },[name,t],{timeout:5200})
  }
  await wait('card',0)
  let success=0
  for(const {parent,child,coords} of list){
    if(!coords){errors.push(size+' '+parent+' -> '+child+' unreachable');continue}
    if(!page.url().endsWith('#'+parent+'/1'))await page.goto(url+'#'+parent+'/1')
    await wait(parent,1)
    const [x,y]=coords
    if(useTouch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    try {
      await wait(child,0)
      await page.keyboard.press('End')
      await wait(child,1)
      await page.keyboard.press('Home')
      await wait(child,0)
      await page.keyboard.press('Escape')
      await wait(parent,1)
      success++
    }catch{
      errors.push(size+' '+parent+' -> '+child+' at '+coords+' reached '+page.url().split('#').at(-1))
      await page.screenshot({path:dir+'/missed-'+size+'-'+child+'.png'})
    }
  }
  console.log(size,useTouch?'tap':'mouse',success,'/',list.length,errors)
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
