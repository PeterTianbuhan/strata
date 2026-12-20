// A small offline copy containing the interactive piece, a two-orientation
// contact sheet and a plain-text key guide. The full-resolution exports stay
// in their own directories on the source computer.
import {execFileSync} from 'node:child_process'
import {mkdir,mkdtemp,copyFile,readFile,rename,writeFile,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const guide=`Strata

解压后，双击 Strata.html。用支持 WebGL 2 的现代浏览器打开，开启硬件加速。
只想先看看，可以按 F 全屏，再按 Shift + A。看中一个瞬间，拖住就能转。
浏览器不允许全屏时，按 F 也能让静止的指针隐去，再按一次恢复。
双击 Wallpapers 文件夹里的 Index.html 也能从任意一张图进入对应机位。

鼠标左键拖动可以绕到任意角度。右键点一下零件，就围着那一点观察。
触控板双指横滑能旋转，上下滚动可以拆开和装回。零件都散开时，点其中一个就能继续往里看。
显卡合拢时再往上滚一次，就能回到整机。按 Home 把整机装好。

右键拖动平移，按住 Shift 滚动缩放。Q 和 E 转动地平线。
T 开启或停下慢转。R 恢复默认角度，保留拆解位置。
Shift + T 放映 30 秒的显卡绕行。零件边转边拆开，再合拢。
进入下一层的途中，按一下就能停住、转动、重新选取旋转中心。
空格拆装或暂停。Esc 装回当前部件，再按一次返回上一层。
A 从当前位置巡游。Shift + A 从头放映短片。放映时按空格暂停或继续。
P 保存当前构图，输出长边 3840 像素的 PNG。
把保存的原始 PNG 拖回网页，就能从这个机位接着转。机位数据只在本地读取。
截屏或重新压缩可能丢掉这些数据。窗口比例改变时会重新取景。
停稳后可以收藏当前地址。换电脑时，把地址中井号及之后的内容带过去。

触屏上单指拖动旋转，按住半秒后松开选择中心。
双指上下滑动拆装，横移平移，捏合缩放，扭转调整角度。
双指轻点恢复默认角度，双指长按开启慢转。

作品参考了真实的 Fractal Terra 主机和 RTX 5070 Founders Edition。
微观表面、层间距离和运动经过艺术化处理，不能作为维修或制造依据。`
const root=resolve('output/portable')
const dir=resolve(root,'Strata')
await mkdir(resolve(dir,'Wallpapers'),{recursive:true})
const files=['Strata.html','Wallpapers/Index.html']
for(const f of files){
 await copyFile(f,resolve(dir,f))
 const data=await readFile(f,'utf8')
 assert.ok(!data.includes('/Users/')&&!data.includes('http://127.0.0.1:'),'non-portable file path')
}
await writeFile(resolve(dir,'Readme.txt'),'\ufeff'+guide.replaceAll('\n','\r\n')+'\r\n')
const target=resolve('Strata-Offline.zip')
const temp=resolve(root,'out-'+process.pid+'.zip')
const entries=[...files,'Readme.txt'].map(p=>'Strata/'+p)
execFileSync('zip',['-q','-9','-X',temp,...entries],{cwd:root})
execFileSync('unzip',['-tq',temp])
const verify=await mkdtemp(resolve(root,'check-'))
execFileSync('unzip',['-q',temp,'-d',verify])
for(const f of entries)assert.ok((await readFile(resolve(verify,f))).equals(await readFile(resolve(root,f))))
await rename(temp,target)
console.log('Verified',target,(await stat(target)).size,'bytes')
console.log('Unpacked to',verify)
