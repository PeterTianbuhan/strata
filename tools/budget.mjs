import {launch} from './browser.mjs'
const b=await launch()
try{
 const page=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
 const before=performance.now()
 await page.goto('http://127.0.0.1:5070/')
 await page.waitForSelector('canvas[data-ready=yes]')
 console.log('startup',Math.round(performance.now()-before))
 const summary=await page.evaluate(ids=>{
  const result={}
  for(const id of ids){
   const [route,time]=id.split(':')
   window.draw(Number(time||'0'),route)
   const root=window.director.current
   const items={}
   root.body.traverseVisible(o=>{
     if(!o.isMesh)return
     const path=[]
     let parent=o.parent
     while(parent!==root.body){
       path.unshift(parent.name||parent.parent.children.indexOf(parent))
       parent=parent.parent
     }
     const name=path.filter(p=>isNaN(+p)).join('/')+'-'+(path.at(-1)??'')
     const item=items[name]??(items[name]=[0,0])
     item[0]+=Math.round((o.geometry.index?.count||o.geometry.attributes.position.count)/3)*(o.count||1);item[1]++
   })
   result[id]=Object.entries(items).sort((a,b)=>b[1][0]-a[1][0]).slice(0,36)
  }
  return result
 },process.argv.length>2?process.argv.slice(2):['computer:0','card:1'])
 for(const [id,groups] of Object.entries(summary)){
  console.log(id)
  for(const [key,[tris,n]] of groups)console.log(key,tris,n)
 }
}finally{await b.close()}
