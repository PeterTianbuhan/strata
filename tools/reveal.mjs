// Measure actual occlusion during a caught transition. Render an ID pass
// with and without the foreground assembly and compare depth-tested pixels.
import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const env=process.env,subjects=process.argv.slice(2)
const pin=!!env.PIN
const progress=(env.POSES||(pin?'.68,.76,.83,.92,1':'.315,.51,.635,.75,.87')).split(',').map(Number)
const step=Number(env.STEP||15)
const browser=await launch()
const errors=[]
await mkdir('output/proof',{recursive:true})
try{
 for(const size of (env.SIZE||'196x112').split(',')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await page.goto(pathToFileURL(resolve(env.CAPTURE||'output/capture/index.html')).href)
  await page.waitForSelector('canvas[data-ready=yes]')
  const data=await page.evaluate(({progress,step,subjects,pin})=>{
    const {director:d,studio:s,feature}=window
    window.draw(0,'card')
    const {renderer:gl,camera:cam}=s,w=s.target.width,h=s.target.height
    const ids=s.target.clone()
    ids.samples=0
    gl.shadowMap.enabled=false
    const pixels=ids.texture.type===1016?new Uint16Array(w*h*4):new Uint8Array(w*h*4)
    const Material=s.quad.material.constructor
    const material=color=>new Material({
      vertexShader:'#include <common>\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\n}',
      fragmentShader:'void main(){gl_FragColor=vec4('+color+',0.,0.,1.);}'
    })
    const white=material('1.'),black=material('0.')
    const orbit=feature.sample(0).orbit
    orbit.zoom=1
    const axis=cam.position.clone()
    const rows=[]
    let child
    let whole,shown
    function count(group){
      gl.setRenderTarget(ids)
      gl.render(group,cam)
      gl.readRenderTargetPixels(ids,0,0,w,h,pixels)
      let n=0
      for(let i=0;i<pixels.length;i+=4)if(pixels[i])n++
      return n
    }
    s.render=()=>{
      d.current.body.updateWorldMatrix(true,true)
      cam.updateMatrixWorld()
      whole=count(child)
      shown=count(d.current.body)
    }
    if(pin){
      const contact=d.catalog.get('contact')
      d.select(contact)
      child=contact.body.children[1]
      contact.body.traverse(o=>{if(o.isMesh)o.material=black})
      child.traverse(o=>{if(o.isMesh)o.material=white})
      const steps=Math.ceil(360/step)
      for(const p of progress)for(const a of [0,1,2]){
        for(let i=0;i<(a===2?steps*3:steps);i++){
          const angle=i*360/steps
          if(a===2){
            const y=1-(i+.5)*2/(steps*3),r=Math.sqrt(1-y*y)
            axis.set(r*Math.cos(i*2.399963),y,r*Math.sin(i*2.399963))
            orbit.q.setFromUnitVectors(axis.clone().set(0,0,1),axis)
          }else orbit.q.setFromAxisAngle(axis.set(a,1-a,0),angle*Math.PI/180)
          d.draw(p,orbit)
          rows.push({id:'contact',p,a,angle,lens:false,whole,shown,share:whole?+(shown/whole).toFixed(4):0})
        }
      }
    }else for(const root of d.catalog.values())for(const branch of root.branches){
      const id=root.id+'~'+branch.id
      if(subjects.length&&!subjects.includes(id))continue
      d.select(root);child=branch.body
      const saved=new Map()
      root.body.traverse(o=>{if(o.isMesh){saved.set(o,o.material);o.material=black}})
      branch.body.traverse(o=>{if(o.isMesh)o.material=white})
      for(const p of progress)for(const a of [0,1]){
        axis.set(a,1-a,0)
        for(let angle=0;angle<360;angle+=step){
          orbit.q.setFromAxisAngle(axis,angle*Math.PI/180)
          d.bridge(branch,p,orbit,orbit)
          rows.push({id,p,a,angle,lens:!!branch.lens,whole,shown,share:whole?+(shown/whole).toFixed(4):0})
        }
      }
      for(const [o,m] of saved)o.material=m
    }
    if(gl.getContext().isContextLost())throw Error('ID pass lost WebGL context')
    ids.dispose()
    return rows
  },{progress,step,subjects,pin})
  await writeFile('output/proof/reveal-'+(env.LABEL||(pin?'pin':'all'))+'-'+size+'.json',JSON.stringify(data))
  console.log(size,data.length,'views')
  for(const p of progress)for(const lens of [true,false]){
    const items=data.filter(t=>t.p===p&&t.lens===lens)
    if(!items.length)continue
    const none=items.filter(t=>t.shown===0)
    const small=items.filter(t=>t.share<.5)
    const unique=[...new Set(none.map(t=>t.id))]
    console.log(p,lens?'lens':'assembly',items.length,'hidden',none.length,'below half',small.length,unique.join(' '))
    if(p>=.75&&none.length)errors.push(...none.slice(0,3))
  }
  await page.close()
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
