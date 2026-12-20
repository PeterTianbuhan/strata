// Socket and processor share one coordinate system and one land pattern.
// The half-pitch stagger lets each row of contact arms nest between its neighbours.
export const cpuX=3.18,cpuY=10.71,seat=3.796,lidTop=5.757
export const lands:[number,number,number][]=[]
for(const side of [-1,1]){
  for(let i=0;i<46;i++)for(let j=0;j<19;j++){
    const u=Math.min(i,45-i)
    if(j===0&&u<2||j===18&&u<3||j===17&&u<1||j===18&&(i===18||i===19||i===20))continue
    const x=.81*(i-22.5),y=side*(1.176+j*.94+(i%2)*.47)
    lands.push([x,y,side])
  }
}
if(lands.length!==1718)throw Error('AM5 socket and land pattern disagree')
export const mounts=[[-45,-27],[45,-27],[-45,27],[45,27]]
