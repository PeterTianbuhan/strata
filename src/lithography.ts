import * as T from 'three'
import {random} from './parts'

type Context=CanvasRenderingContext2D

// Draw a mask for three independent properties: metal coverage, film
// thickness and diffractive response. No colours are baked into the floorplan.
function photomask(){
  const size=3072
  function surface(w:number,h:number){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    return canvas.getContext('2d',{alpha:false})!
  }
  const mask=surface(size,size)
  const rand=random(1530)
  const rgb=(r:number,g:number,b:number)=>'rgb('+r+','+g+','+b+')'
  function block(g:Context,x:number,y:number,w:number,h:number,phase:number,level=0){
    if(level<3&&w>45&&h>24){
      const f=.22+rand()*.52
      if(w/h>.72+rand()*.5){
        const cut=Math.floor(w*f)
        block(g,x,y,cut-1,h,phase+.08,level+1)
        block(g,x+cut,y,w-cut,h,phase-.03,level+1)
      } else {
        const cut=Math.floor(h*f)
        block(g,x,y,w,cut-1,phase+.12,level+1)
        block(g,x,y+cut,w,h-cut,phase-.04,level+1)
      }
      return
    }
    const gain=9+192*rand(), op=63+rand()*177
    const shift=215*phase+41*rand()
    g.fillStyle=rgb(gain,shift,op)
    g.fillRect(x,y,w,h)
    const count=1+Math.floor(w*h/52)
    for(let i=0;i<count;i++){
      g.fillStyle=rgb(gain+(rand()-.5)*169,shift+rand()*34,op+(rand()-.5)*100)
      const l=1+Math.floor(rand()*(w-3)),t=1+Math.floor(rand()*(h-3))
      g.fillRect(x+l,y+t,Math.min(2+Math.floor(rand()*9),w-l),Math.min(1+Math.floor(rand()*4),h-t))
    }
    g.fillStyle=rgb(16,shift,18)
    g.fillRect(x,y,w,1)
    g.fillRect(x,y,1,h)
    if(w>14&&h>6){
      g.fillStyle=rgb(228,shift,242)
      g.fillRect(x+2,y+1,w-4,1)
      g.fillRect(x+1,y+2,1,h-4)
    }
  }
  function grid(g:Context,x:number,y:number,w:number,h:number,cols:number,rows:number,phase:number){
    const dw=w/cols,dh=h/rows
    g.fillStyle=rgb(29,phase*219,19);g.fillRect(x,y,w,h)
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
      const u=x+dw*i,v=y+dh*j
      g.fillStyle=rgb(68+22*(j%2)+rand()*27,phase*213+rand()*13,104)
      g.fillRect(u+1,v+1,dw-2,dh-2)
      g.fillStyle=rgb(214,phase*211+11,220)
      for(let k=2;k<dw-2;k+=3)g.fillRect(u+k,v+2,1,dh-4)
      g.fillRect(u+3,v+dh-3,dw-6,1)
    }
  }
  function rails(g:Context,x:number,y:number,w:number,h:number,mirror:boolean,step=4){
    g.save();g.translate(x,y)
    if(mirror){g.rotate(Math.PI/2);g.translate(0,-w);[w,h]=[h,w]}
    for(let j=0;j<h-1;j+=step){
      const r=rand()
      g.fillStyle=rgb(37+161*r,146,202)
      g.fillRect(0,j,w,step*.41)
      g.fillStyle=rgb(218,112,202)
      const l=Math.min(w,40+rand()*w*.48)
      g.fillRect((w-l)*rand(),j+1,l,1)
    }
    g.restore()
  }
  // Reuse the layout cell, just as adjacent compute blocks on a die repeat.
  const sm=surface(255,212)
  block(sm,0,0,255,212,.43)
  grid(sm,3,3,30,198,2,9,.62)
  grid(sm,212,12,29,186,1,7,.51)
  for(let i=0;i<4;i++){
    const x=42+(i%2)*85, y=6+Math.floor(i/2)*103
    block(sm,x,y,77,94,.25+.038*i)
    grid(sm,x+6,y+6,54,27,3,2,.19)
    grid(sm,x+3,y+72,62,16,5,1,.4)
    rails(sm,x+64,y+2,12,78,true)
  }
  rails(sm,3,100,248,8,false)
  const island=surface(546,1158)
  block(island,0,0,546,1158,.43)
  for(let i=0;i<5;i++){
    const y=24+i*225
    island.drawImage(sm.canvas,11,y)
    island.save();island.translate(535,y);island.scale(-1,1);island.drawImage(sm.canvas,0,0);island.restore()
    rails(island,11,y+213,523,10,false)
  }
  for(const x of [3,267,537])rails(island,x,4,x===267?13:7,1147,true,3)
  mask.fillStyle=rgb(12,43,25);mask.fillRect(0,0,size,size)
  for(let i=0;i<15;i++){
    const j=i*3+4
    mask.strokeStyle=rgb(i%2?224:57,98+i*3,181)
    mask.lineWidth=i%3===0?3:1
    mask.strokeRect(j,j,size-2*j,size-2*j)
  }
  for(let i=0;i<5;i++){
    const x=132+i*566
    mask.drawImage(island.canvas,x,119)
    mask.save();mask.translate(x,2953);mask.scale(1,-1);mask.drawImage(island.canvas,0,0);mask.restore()
    for(const y of [59,2956]){
      grid(mask,x,y,546,57,19,2,.77)
      rails(mask,x,y+24,544,9,false)
    }
    rails(mask,x-17,127,17,1146,true)
    rails(mask,x-17,1795,17,1146,true)
    for(const y of [1290,1603]){
      for(let n=0;n<4;n++){
        const x1=x+n*136
        grid(mask,x1,y,126,164,3,7,.73)
        rails(mask,x1+126,y,7,164,true,3)
        grid(mask,x1+4,y+32,118,35,8,1,.67)
      }
    }
  }
  rails(mask,123,1276,2822,14,false)
  rails(mask,123,1770,2822,20,false)
  for(let i=0;i<2;i++){
    const u=i===0?53:2950
    for(let j=0;j<16;j++)block(mask,u,60+185*j,66,180,.81)
    rails(mask,u+5,60,16,2952,true)
  }
  for(let i=0;i<25;i++){
    block(mask,124+113*i,1464,109,134,.35+.36*rand())
    grid(mask,126+113*i,1481,102,30,6,2,.78)
  }
  rails(mask,130,1523,2810,22,false,3)
  rails(mask,130,1584,2810,16,false,3)
  // Outer redistribution and power grids lie above the small blocks.
  for(let j=0;j<2;j++){
    mask.save()
    if(j) {mask.translate(size,0);mask.rotate(Math.PI/2)}
    for(let i=0;i<100;i++){
      const x=64+i*29.59
      mask.fillStyle='rgba(238,126,232,.36)'
      mask.fillRect(x,57,i%5?1.5:3.6,2958)
      mask.fillStyle='rgba(17,68,64,.42)'
      mask.fillRect(x-2.25,57,1.5,2958)
    }
    mask.restore()
  }
  const map=new T.CanvasTexture(mask.canvas)
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=8
  return map
}

export function siliconFilm(){
  const map=photomask()
  const scan={value:0}
  const m=new T.MeshStandardMaterial({color:0x272636,metalness:.9,roughness:.192})
  m.onBeforeCompile=s=>{
    s.uniforms.lattice={value:map}
    s.uniforms.scan=scan
    s.vertexShader='varying vec2 waferUV;\n'+s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nwaferUV=uv;')
    s.fragmentShader=`
      varying vec2 waferUV;
      uniform sampler2D lattice;
      uniform float scan;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q = waferUV;
      vec3 tr = texture2D(lattice,q).rgb;
      float edge = .75*q.x+.25*q.y;
      float front = (scan*1.42-.21);
      float reveal = 1.-smoothstep(-.18,.18,edge-front);
      float diffraction = 1.-smoothstep(0.,.13,abs(edge-front));
      float sweep = q.x*.24 - q.y*.42 + dot(normalize(vViewPosition).xy,vec2(1.,.4));
      float phase = tr.g*1.55+sweep*1.12+scan*.32+.181;
      float grooves = texture2D(lattice,q+vec2(.00036,0.)).r-tr.r;
      float contrast = smoothstep(.24,.76,tr.r);
      float coast = smoothstep(.21,.72,tr.b);
      vec3 rainbow = .50+.48*cos(phase*6.283185+vec3(.52,2.15,4.05));
      vec3 film = mix(vec3(.36,.29,.12),rainbow,.21+.56*coast);
      float highlight=smoothstep(.49,.69,tr.r);
      vec3 plate = (.003+pow(contrast,2.)*.735+.033*tr.r)*mix(film,vec3(1.,.61,.24),highlight*.64);
      plate *= .98+grooves;
      plate *= .41+.94*smoothstep(-.32,.155,sweep+.19);
      plate += vec3(.002,.006,.017)*(.6+tr.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,plate,reveal);
      totalEmissiveRadiance+=reveal*plate*(.26+.42*tr.b) + diffraction*film*.115;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.27+.16*tr.r,reveal);
    `).replace('#include <opaque_fragment>',`
      float polish = dot(q,vec2(.6,.84))-.42+.39*normalize(vViewPosition).x;
      float line = exp(-pow(abs(polish*7.),2.))+.53*exp(-abs(31.*(polish+.198)));
      vec3 incident = vec3(.37,.51,.73)*.17*line;
      outgoingLight = mix(outgoingLight+incident, plate+.05*min(outgoingLight,vec3(.14))+
        .035*line*film,reveal);
      #include <opaque_fragment>
    `)
  }
  return {material:m,scan}
}
