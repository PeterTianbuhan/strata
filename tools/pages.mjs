// Stage only the exhibition and the contact sheet. Never publish the render
// tools, original PNGs or the intermediate JS bundle from Vite.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {collection} from './stills.mjs'
import {galleryPage} from './gallery-page.mjs'

const root='output/pages'
const site=process.env.PAGES_URL
const description='从一台电脑，一直拆到一颗晶体管。拖动旋转，滚动拆装，点选零件进入下一层。'
function withPreview(html,title,route){
 if(!site)return html
 const base=new URL(site.replace(/\/?$/,'/'))
 if(!['http:','https:'].includes(base.protocol))throw Error('Invalid Pages URL')
 base.protocol='https:'
 const tags=[
   '<meta name="description" content="'+description+'">',
   '<meta property="og:title" content="'+title+'">',
   '<meta property="og:type" content="website">',
   '<meta property="og:description" content="'+description+'">',
   '<meta property="og:url" content="'+new URL(route,base).href+'">',
   '<meta property="og:image" content="'+new URL('gallery/Desktop/04-Strata.jpg',base).href+'">',
   '<meta property="og:image:alt" content="悬浮的显卡外壳、电路板与散热器">',
   '<meta name="twitter:card" content="summary_large_image">'
 ]
 return html.replace('</title>',()=>'</title>\n'+tags.join('\n'))
}

for(const layout of ['Desktop','Portrait']){
 await mkdir(root+'/gallery/'+layout,{recursive:true})
 for(const art of collection){
   const key='gallery/'+layout+'/'+art.name+'.jpg'
   const jpeg=await readFile(key)
   if(jpeg.readUInt16BE(0)!==0xffd8||jpeg.readUInt16BE(jpeg.length-2)!==0xffd9)throw Error(key)
   await writeFile(root+'/'+key,jpeg)
 }
}
const single=await readFile('dist/index.html','utf8')
if(!single.includes('The MIT License')||single.includes('/Users/'))throw Error('Unexpected build')
await writeFile(root+'/index.html',withPreview(single,'Strata',''))
await writeFile(root+'/gallery/index.html',withPreview(galleryPage(),'Strata · 十六个视角','gallery/'))
console.log('Prepared '+root+' · interactive piece and '+collection.length+' views in both orientations')
