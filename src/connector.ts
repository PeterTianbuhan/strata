import * as T from 'three'
import {box,group,plate,rectangle,tau,type Parent} from './parts'
import {finish,metal as M} from './surfaces'

const P=finish(0x1c1c1e,.526,.301,.84)
const trim=finish(0x353438,.516,.389,.853)

export const atx=[77.36,40.69,.831] as const
export const eps=[-36.52,77.761,.831] as const
export const usb3=[77.324,-.99,.831] as const
export const usbC=[77.267,-21.681,.831] as const
export const header=[76.532,-63.242,.831] as const
export const cpuFan=[17.313,79.252,.831] as const
export const atxDepth=12.781
export const atxPitch=4.2

function cut(x:number,y:number,s:number,key:boolean){
  if(!key)return rectangle(2*s,2*s,.039,x,y)
  const shape=new T.Shape()
  shape.moveTo(x-s,y+s);shape.lineTo(x-s,y-.39*s)
  shape.lineTo(x-.39*s,y-s);shape.lineTo(x+.39*s,y-s)
  shape.lineTo(x+s,y-.39*s);shape.lineTo(x+s,y+s);shape.closePath()
  return shape
}
// The same pitch, keying and latch positions are used at each mated end.
export function receptacle(p:Parent,n:number,pitch=atxPitch,h=atxDepth){
  const w=n*pitch+1.062,l=pitch*2+1.197
  const s=rectangle(w,l,.512)
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const x=(i-(n-1)*.5)*pitch,y=(j-.5)*pitch
    s.holes.push(cut(x,y,.398*pitch,(i+(i%5===2?1:0)+j)%2===1))
    box(p,M.solder,pitch*.201,pitch*.192,h+1.236,x,y,h*.5-1.235,.063)
    box(p,M.soft,1.871,1.877,.252,x,y,1.311,.066)
    box(p,M.nickel,1.361,1.383,.329,x,y,-1.688,.062)
  }
  plate(p,P,s,h-1.08,0,0,h*.5+.533,.073,3,1)
  box(p,M.soft,w,l,1.37,0,0,.699,.231)
  box(p,P,4.68,1.497,3.36,0,l*.5+.547,h-2.962,.197).rotation.x=.27
  for(const d of [-1,1])box(p,P,.82,l-2.129,h-.937,d*w*.5,0,h*.5,.213)
}
export function connector(p:Parent,n:number,pitch=atxPitch){
  const w=n*pitch+.737,l=pitch*2+.79
  const length=2.82*pitch
  box(p,P,w,l,length,0,0,length*.5+.071,.359)
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const x=(i-(n-1)*.5)*pitch,y=(j-.5)*pitch
    const profile=cut(x,y,.358*pitch,(i+(i%5===2?1:0)+j)%2===1)
    profile.holes.push(rectangle(.507*pitch,.51*pitch,.111,x,y))
    plate(p,P,profile,pitch*1.85,0,0,-pitch*.881,.061,2,1)
    box(p,M.steel,1.611,1.714,.562,x,y,-pitch*.511,.174)
    box(p,trim,pitch*.83,pitch*.81,.867,x,y,length,.235)
  }
  box(p,trim,3.403,2.176,2.442,0,l*.5+.916,length*.373,.328)
  for(const d of [-1,1])box(p,P,1.344,1.339,length+4.17,d*2.111,l*.5+2.213,length*.231,.177)
  box(p,P,5.539,1.368,2.322,0,l*.5+2.198,-4.685,.174)
  box(p,P,6.827,1.329,4.688,0,l*.5+2.273,length*.633,.277).rotation.x=-.146
  for(let k=0;k<3;k++)box(p,trim,5.79,.457,.521,0,l*.5+2.793,length*.556+k*1.031,.104)
}

function cableHeader(p:Parent,n:number,pitch:number,double:boolean){
  const w=pitch*n+2.14,h=double?8.42:4.49
  box(p,P,w,h,2.61,0,0,1.362,.381)
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*pitch
    for(let j=0;j<(double?2:1);j++){
      if(i===n-1&&j===1)continue
      const y=double?(j-.5)*pitch:0
      box(p,M.gold,.57,.57,6.619,x,y,5.321,.076)
      box(p,M.solder,.684,.643,2.941,x,y,-.459,.066)
    }
  }
  if(double){
    for(const d of [-1,1]){
      box(p,trim,w,1.034,9.872,0,d*(h*.5-.517),5.271,.23)
      box(p,P,1.026,h,9.886,d*(w*.5-.493),0,5.26,.246)
    }
  }else{
    box(p,trim,w-1.826,1.048,7.992,0,h*.5,4.311,.219)
    for(const d of [-1,1])box(p,trim,.813,1.514,7.699,d*3.534,h*.5-.685,4.286,.157)
  }
}
export function headers(p:Parent){
  const a=group(p,...atx)
  a.rotation.z=-tau/4
  receptacle(a,12)
  receptacle(group(p,...eps),4)
  const usb=group(p,...usb3)
  usb.rotation.z=tau/4
  cableHeader(usb,10,2.01,true)
  for(const x of [-12.641,2.332,cpuFan[0],32.552,47.516]){
    cableHeader(group(p,x,cpuFan[1],.826),4,2.533,false)
  }
  const plug=group(p,...usbC)
  plug.rotation.z=tau/4
  const outline=rectangle(14.482,6.851,.781)
  outline.holes.push(rectangle(13.553,5.995,.614))
  plate(plug,M.nickel,outline,8.363,0,0,4.272,.132,6)
  box(plug,M.carbon,13.667,5.88,2.387,0,0,1.236,.335)
  box(plug,M.black,11.846,2.41,6.896,0,0,4.282,.716)
  for(let i=0;i<10;i++)for(const d of [-1,1]){
    box(plug,M.gold,.311,.143,3.566,(i-4.5)*.831,d*1.173,5.504,.039)
  }
  for(let i=0;i<2;i++){
    const sata=group(p,77.177,-37.334-i*14.289,.893)
    sata.quaternion.set(Math.SQRT1_2,0,Math.SQRT1_2,0)
    const edge=rectangle(6.68,13.636,.61)
    edge.holes.push(rectangle(4.872,11.318,.252))
    plate(sata,M.carbon,edge,12.633,5.337,0,0,.159,4)
    box(sata,M.soft,6.211,12.826,1.163,5.339,0,-5.767,.335)
    box(sata,M.graphite,1.756,9.692,9.467,5.818,0,-.347,.134)
    for(let j=0;j<7;j++)box(sata,lands,.136,.448,5.116,4.913,(j-3)*1.134,.376)
  }
  cableHeader(group(p,...header),5,2.54,true)
}
const lands=finish(0xb29765,.283,.877,.514)
