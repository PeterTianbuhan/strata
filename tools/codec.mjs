import {launch} from './browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const browser=await launch()
try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL(resolve('output/capture/index.html')).href)
 console.log(await page.evaluate(async()=>{
   if(!('VideoEncoder' in window))return 'No WebCodecs support'
   const supported=[]
   for(const codec of ['avc1.640034','hvc1.1.6.L153.B0'])for(const hardwareAcceleration of ['prefer-hardware','no-preference']){
     const c={codec,hardwareAcceleration,width:3840,height:2160,bitrate:52000000,framerate:60,latencyMode:'realtime'}
     if(codec.startsWith('avc'))c.avc={format:'annexb'}
     else c.hevc={format:'annexb'}
     const {supported:ok}=await VideoEncoder.isConfigSupported(c)
     supported.push([codec,hardwareAcceleration,ok])
   }
   return supported
 }))
}finally{await browser.close()}
