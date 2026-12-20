import {readFile,writeFile} from 'node:fs/promises'
const template=await readFile('dist/index.html','utf8')
const tag=template.match(/<script type="module"[^>]*?src="\.\/(assets\/[\w.-]+\.js)"[^>]*><\/script>/)
if(!tag)throw Error('The exhibition needs one local entry module.')
const js=await readFile('dist/'+tag[1],'utf8')
const license=await readFile('node_modules/three/LICENSE','utf8')
const html=template.replace(tag[0],()=>'<script type="module">\n/*\n'+license+'*/\n'+
  js.replaceAll(/<\/script/gi,'<\\/script')+'\n</script>')
if(/<(script|img|link)[^>]+(?:src|href)="(?!data:)/.test(html))throw Error('Unexpected external dependency')
await Promise.all(['Strata.html','dist/index.html'].map(path=>writeFile(path,html)))
console.log('Built Strata.html · '+Math.round(Buffer.byteLength(html)/1024)+' KiB')
