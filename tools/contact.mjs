import { launch } from './browser.mjs'
import { mkdir } from 'node:fs/promises'
const dir='output/playwright'
await mkdir(dir,{recursive:true})
const browser=await launch()
try {
  const routes=process.argv.slice(2)
  const [width,height]=(process.env.SIZE||'400x250').split('x').map(Number)
  const cols=Number(process.env.COLS||5)
  const rows=Number(process.env.ROWS||1)
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  page.on('pageerror',m=>console.error(m.message))
  await page.goto('http://127.0.0.1:5070/')
  await page.waitForSelector('canvas[data-ready=yes]')
  const catalog=await page.evaluate(()=>[...window.director.catalog.values()].map(n=>[n.id,...n.branches.map(b=>b.id)]))
  const list=routes.length?routes:catalog.flatMap(([n,...children])=>[n,...children.map(b=>n+'~'+b)])
  for(const [i,route] of list.entries()){
    const [id,next]=route.split('~')
    for(let k=0;k<cols*rows;k++){
      const p=k/(cols*rows-1)
      await page.evaluate(([id,t,child])=>window.draw(t,id,child),[id,p,next])
      await page.screenshot({path:dir+'/frame-'+i+'-'+k+'.jpg',type:'jpeg',quality:94})
    }
    console.log(i,route)
  }
} finally {await browser.close()}
