import {collection,printPose} from './stills.mjs'

// A saved picture and its link always refer to the same orientation.
// Offline copies embed JPEGs. Pages fetches only visible previews.
export function galleryPage(embedded){
 const sections=['Desktop','Portrait'].map(layout=>{
   const previews=collection.map(art=>{
     const key=layout+'/'+art.name+'.jpg'
     const href=(embedded?'../Strata.html#':'../#')+printPose(art[layout])
     const src=embedded?embedded.get(key):key
     if(!src)throw Error('Missing preview '+key)
     const lazy=embedded?'':' loading="lazy"'
     return '<a href="'+href+'" aria-label="'+art.label+'"><img alt=""'+lazy+' src="'+src+'"></a>'
   })
   return '<section class="'+layout+'">'+previews.join('\n')+'</section>'
 })
 return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#080a0e">
<link rel="icon" href="data:,">
<title>Strata · 十六个视角</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#080a0e;display:grid;place-items:center;min-height:100vh;min-height:100svh}
section{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}
a{display:block;overflow:hidden;outline-offset:-2px}
a:focus-visible{outline:2px solid #b6cab7}
img{display:block;width:100%;height:auto;aspect-ratio:16/9}
.Portrait{display:none}
@media(max-width:1100px){section{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){section{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(orientation:portrait){
 .Desktop{display:none}
 .Portrait{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
 img{aspect-ratio:9/16}
}
@media(orientation:portrait) and (max-width:740px){
 .Portrait{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 img{transition:transform .68s cubic-bezier(.2,.6,.3,1)}
 a:hover img,a:focus-visible img{transform:scale(1.048)}
}
</style>
<body>
${sections.join('\n')}
</body>
</html>`
}
