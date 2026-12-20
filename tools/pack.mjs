import {readFile,writeFile} from 'node:fs/promises'
const capture=process.argv[2]==='capture'
const dir=capture?'output/capture':'dist'
const template=await readFile(dir+'/index.html','utf8')
const tag=template.match(/<script type="module"[^>]*?src="\.\/(assets\/[\w.-]+\.js)"[^>]*><\/script>/)
if(!tag)throw Error('The exhibition needs one local entry module.')
const js=await readFile(dir+'/'+tag[1],'utf8')
const license=await readFile('node_modules/three/LICENSE','utf8')
const html=template.replace(tag[0],()=>'<script type="module">\n/*\n'+license+'*/\n'+
  js.replaceAll(/<\/script/gi,'<\\/script')+'\n</script>')
if(/<(script|img|link)[^>]+(?:src|href)="(?!data:)/.test(html))throw Error('Unexpected external dependency')
const targets=capture?[dir+'/index.html']:['Strata.html','dist/index.html']
await Promise.all(targets.map(path=>writeFile(path,html)))
console.log('Built '+targets[0]+' · '+Math.round(Buffer.byteLength(html)/1024)+' KiB')
