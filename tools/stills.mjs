import {Euler,Quaternion} from 'three'
// [filename, accessible label, desktop pose, portrait pose].
// Angles in degrees relative to the art-directed orbit, followed by
// magnification, normalized screen offsets and the mechanism parameter.
export const collection=[
  ["01-Terra","青玉与胡桃木","computer@-4,1,1,1,.116,-.004:0","computer@8,1,4,1.027,0,.08:0"],
  ["02-Wings","双翼","computer@8,-1,-3,1.017,-.029,0:.217","computer@-7,0,-6,1.02,0,.098:.249"],
  ["03-Founders","显卡","card@3,1,-8,1.041,.017,0:0","card@-10,-7,6,.951,0,.062:0"],
  ["04-Strata","悬浮","card@-2,2,-4,.979,.054,0:.813","card@-3,-7,0,.975,0,.056:.771"],
  ["05-Rotor","电机","motor-l@5,7,6,2.57,-.342,-.158:.39","motor-l@-10,-4,-7,2.15,.131,.073:.286"],
  ["06-Bearing","轴承","bearing-l@8,13,-24,1.111,-.135,.003:.355","bearing-l@-13,-8,36,1.077,0,.079:.317"],
  ["07-Wick","热管","pipe@1,1,4,1.087:0.93","pipe@2,-4,6,1.17,0,.06:.882"],
  ["08-Flux","磁环","toroid@8,1,12,1.249,.11,0:.706","toroid@-6,6,-10,1.031,0,.068:.668"],
  ["09-Board","电路板","board@-14,13,-8,2.13,.26,.027:.01","board@-14,3,-8,2.21,.141,.108:.01"],
  ["10-Mosaic","硅片","die@4,2,-4,1.614,.021,-.036:.563","die@3,5,-1,1.648,0,.22:.584"],
  ["11-Copper","铜互连","die~metal:.648","die~metal:.647"],
  ["12-Gate","鳍片与接点","metal~fin:.641","metal~fin:.647"],
  ["13-Contact","触点","contact@0,3,3,1.151,.026,0:.881","contact@0,-3,14,1.076,0,.056:.837"],
  ["14-Gilded","键合线","bonds@-2,0,9,1.148,.076,0:.808","bonds@-1,0,-4,1.13,0,.044:.76"],
  ["15-Prism","三维闪存","channel@21,-3,39,1.012,.091,0:.462","channel@9,11,-26,1.282,0,.083:.549"],
  ["16-Vellum","卷芯","reservoir@-8,-2,6,1.013,.059,0:.924","reservoir@3,-4,-3,.92,0,.058:.91"]
].map(([name,label,Desktop,Portrait])=>({name,label,Desktop,Portrait}))

export function printPose(spec){
 const [route,pos]=spec.split(':')
 const [id,next]=route.split('~')
 const [name,params]=id.split('@')
 const numeric=n=>Math.round(n*1e5)/1e5
 let angle=''
 if(params){
  const [az=0,el=0,bank=0,zoom=1,x=0,y=0]=params.split(',').map(Number)
  const rad=Math.PI/180
  const q=new Quaternion().setFromEuler(new Euler(el*rad,az*rad,bank*rad,'YXZ'))
  angle=[...q.toArray(),zoom,x,y].map(numeric).join(',')
 }
 if(!next)return name+'/'+Number(pos)+(angle?'/'+angle:'')
 // Interactive passages store the clock, while study views specify the
 // eased position. Invert the cubic ease before making the link.
 let lo=0,hi=1
 for(let k=0;k<32;k++){
   const t=(lo+hi)*.5
   if(t*t*(3-2*t)<+pos)lo=t
   else hi=t
 }
 return [name+'~'+next,numeric((lo+hi)*.5),angle,'',1].join('/')
}
