// A print is also a portable camera bookmark. Keep only the local scene
// coordinates in a standard PNG text chunk. There is no URL or file path.
const header=33 // signature + IHDR
const tag='tEXtStrata View\0'
const maximum=8192
const encoder=new TextEncoder()
const decoder=new TextDecoder('latin1')

function checksum(data:Uint8Array){
  let sum=0xffffffff
  for(const byte of data){
    sum^=byte
    for(let bit=0;bit<8;bit++)sum=(sum>>>1)^((sum&1)?0xedb88320:0)
  }
  return (sum^0xffffffff)>>>0
}

export function printWithView(png:Blob,view:string){
  const body=encoder.encode(tag+view)
  if(header+body.length+8>maximum)return png
  const data=new Uint8Array(body.length+8)
  const words=new DataView(data.buffer)
  words.setUint32(0,body.length-4)
  data.set(body,4)
  words.setUint32(body.length+4,checksum(body))
  return new Blob([png.slice(0,header),data,png.slice(header)],{type:'image/png'})
}

export async function printView(file:Blob){
  // A bounded read is enough for files written by Strata. Do not decode
  // pixel data, execute text, or follow links supplied by a dropped file.
  const bytes=new Uint8Array(await file.slice(0,maximum).arrayBuffer())
  if(bytes.length<header+tag.length+8)return
  const words=new DataView(bytes.buffer)
  if(words.getUint32(0)!==0x89504e47||words.getUint32(4)!==0x0d0a1a0a||
     words.getUint32(8)!==13||words.getUint32(12)!==0x49484452)return
  const end=header+8+words.getUint32(header)
  if(end+4>bytes.length||end<header+4+tag.length)return
  const body=bytes.subarray(header+4,end)
  if(words.getUint32(end)!==checksum(body))return
  const text=decoder.decode(body)
  if(!text.startsWith(tag))return
  const pose=text.slice(tag.length)
  if(!/^[a-z][a-z0-9-]*(?:~[a-z][a-z0-9-]*)?\/[01](?:\.\d+)?(?:\/[0-9.,!e~+-]*){0,3}(?:\?[a-z0-9-]+=\d+(?:&[a-z0-9-]+=\d+)*)?$/.test(pose))return
  return pose
}
