# Strata · 观看与制作

[在线体验](https://petertianwork.me/strata/) · [十六个机位](https://petertianwork.me/strata/gallery/) · [随身离线包](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-Offline.zip) · [返回项目](README.md)

用支持 WebGL 2 的浏览器打开，建议开启硬件加速。默认从显卡开始。想带走互动版，单独下载 [Strata.html](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata.html)，双击就能离线观看。离线包里还带有横竖版图集和按键说明，解压时保留文件夹结构。

## 怎么走

先往下滚一点，再拖动画面。点击后自动拆开时，按住画面就能停在半路，把零件转过来看。拆到尽头，移到零件上会有微弱的补光，点一下就能靠近。反向滚回起点，松开滚轮再往上滚一次，就会退回上一层。

想从整台电脑开始，可以在显卡合着时按一次 Esc，等视角拉远后按 Home。打开本地文件后，把地址最后一个井号及其后的内容换成 `#computer/0` 也行。

| 想做的事 | 鼠标和键盘 | 触控 |
| --- | --- | --- |
| 自由转动 | 左键拖动，或在触控板上双指横滑 | 单指拖动 |
| 转动地平线 | Q / E 或按住 Ctrl 左右拖 | 双指扭转 |
| 拆开或装回 | 滚轮、上下键、按住 Shift 上下拖 | 双指上下滑 |
| 放大细看 | 捏合、Shift 或 Ctrl 加滚轮、+ / − | 双指捏合 |
| 移动构图 | 右键、中键或 Alt 加拖动 | 双指横移 |
| 围绕零件上的某一点转动 | 右键单击或 Alt 加单击 | 单指按住约半秒后松开 |
| 开始或停下自动旋转 | T | 双指按住约 0.6 秒后放开 |
| 从头放映显卡绕行 | Shift + T | 通过地址 `#orbit` 进入 |
| 恢复原构图，保留拆解位置 | R | 双指轻点 |
| 拆至终点，选中一个零件 | 点击，或 End 后点零件 | 轻点，等停下后再点零件 |
| 自动拆装，途中暂停 | 空格 | 点击后拖动接管 |
| 从当前位置开始巡游、暂停或继续 | A | 轻点接管 |
| 从头放映短片 | Shift + A | 通过地址 `#film` 进入 |
| 装回，回上一层 | Esc 或退格。在起点再按一次 | 双指下滑。在起点再向下滑一次 |
| 全屏 | F，受浏览器限制时切换指针自动隐藏 | 取决于浏览器 |
| 保存当前画面 | P | 有键盘时可用 |

想贴着风扇观察，可以先右键点一下轴心，再转动或拆开显卡。镜头会跟随选中的位置。卷芯、弯曲的线缆和贴片胶膜展开时，也能跟随表面的一点。转到背面时，前面的部件可能会挡住它。右键单击空白处会退回原倍率并保留转角，R 会恢复整幅构图。穿过两个层级时也能随时按住画面，选择旋转中心。点中即将进入的零件，镜头会跟着这个点进入下一层。如果点中旁边经过的东西，继续往前时，镜头会慢慢转回原来的目标。此处按 R 会一起恢复两端的取景。

按 P 会用当前长宽比重新渲染一张长边 3840 像素的 PNG，采用 16 次采样。16∶9 屏幕可得到 3840 × 2160 的壁纸。把这张原始 PNG 拖回打开的 Strata 网页，就能从同一机位接着转动。图集附带的 32 张原图也能这样用。图片里只附带场景和镜头参数，网页在本地读取。窗口比例改变时会重新取景。截图或重新压缩过的图片可能没有这些参数。

构图停稳时，地址会记录当前部件、拆解位置、旋转中心、转角、倍率和平移。点进第二根内存条或某一颗显存时，地址里也会保留它的位置。收藏地址或刷新即可回到这里。在另一台机器上打开时，保留井号后面的部分即可。

## 放映

按 T 让手上这件零件沿当前角度慢慢转。想看显卡一边转动一边拆开、合拢，按 Shift + T 或打开[绕行一周](https://petertianwork.me/strata/#orbit)。这段 30 秒的循环为横屏、竖屏和超宽屏分别安排了机位，可以在[下载页](https://github.com/PeterTianbuhan/strata/releases/latest)找到这段影片。

按 Shift + A，跟着镜头从整机钻进显卡，直到看见晶体管，再回到原点。一次循环约 2 分 15 秒。按 A 可以从当前部件开始看完整巡游，经过所有分支，整圈约 17 分半。也可以直接打开[短片](https://petertianwork.me/strata/#film)或[完整巡游](https://petertianwork.me/strata/#tour)。

放映中按 A 或空格可暂停，再按一次继续。放映、慢转和全屏观看时，停下的鼠标指针会自动隐去，移动鼠标就能重新看见。浏览器不允许本地文件全屏时，按 F 也能让静止的指针隐去，再按一次恢复。用鼠标或手指拖动就可以拿回镜头，即使正从一个尺度穿到下一个尺度也可以转动、调焦距、滚动前后看、按 P 保存。松手后按空格走完剩下的一段。刷新会恢复停下时的构图。

[绕行一周](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-Orbit-4K60.mp4)和[从整机到晶体管](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-4K60.mp4)可以在普通播放器里循环播放。两部影片均为 3840 × 2160，每秒 60 帧，无音轨和字幕。绕行共 1,800 帧，整机短片共 8,077 帧。需要拖动或变换视角时，打开上面的互动短片即可。

## 壁纸

壁纸包里的 GPU 背面（Reverse.png）是用 P 键从网页里直接保存的横屏壁纸，可以把原图拖回去，或者直接打开[这个机位](https://petertianwork.me/strata/#package/0.847/0.68103,-0.73121,-0.03655,0.01362,1.179,0.093,0.042)。

打开[十六个机位](https://petertianwork.me/strata/gallery/)可从任意一张图进入三维场景。点进去后可以转到背面、拆开或装回。图集会根据窗口方向切换横竖版，浏览器的后退键会回到图集。

[4K 壁纸包](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-Wallpapers-4K.zip)里有 16 张 3840 × 2160 横版、16 张 2160 × 3840 竖版和一张 GPU 背面。图集中的 32 张 PNG 均为 32 次采样，竖版重新安排了角度与留白，部分零件的拆开方向也有变化。原图可以拖回网页，离线包的图集则直接打开上一级目录里的 Strata.html。

## 几条路线

- 从显卡进入 PCB，点 GPU 封装，取下硅片，穿过金属互连，最后看鳍式晶体管。
- 进入风罩，拿起一边的风扇，继续拆电机或轴承。另一侧也能独立进入。
- 进入散热器，取出弯曲的热管，看铜管内的毛细结构。
- 从机箱另一侧取出主板。散热器先抬起，接着 CPU、内存和固态盘依次离座。可以沿插座看触点，也可以沿存储颗粒走进三维闪存。
- 在电源里取出电路板，再点大电容。转到圆筒上方，可以看见铝箔和隔纸从卷芯里展开。
- 在整机下方取出线束。点上面三束能看到单线编织套和绞合铜丝，点最下面的前置连接线能看到 USB 线的屏蔽和差分线对。

## 参照

以[一台真实装机](https://www.reddit.com/r/sffpc/comments/1n288q3/first_pc_build_fractal_terra_rtx_5070_fe/)为线索。用产品尺寸、拆机照和器件剖面重建模型。外壳、鳍片、线圈和连接器均为实时三维几何。机内走线、隐藏的安装细节、硅片纹理和微观层次经过艺术化取舍。跨尺度时会放大局部并调整间距。沿背面观察抬起的触点或穿过层级时，邻近零件会稍微后退，给镜头留出空间。不能据此推断真实掩模、引脚电气定义、制造尺寸或拆装工序。

- 显卡外形和电路板参考 [KitGuru](https://www.kitguru.net/components/graphic-cards/dominic-moass/nvidia-rtx-5070-review/all/1/)、[LanOC](https://lanoc.org/review/video-cards/nvidia-rtx-5070-founders-edition?showall=1)、[ComputerBase](https://www.computerbase.de/artikel/grafikkarten/nvidia-geforce-rtx-5070-test.91530/) 和[快科技](https://m.mydrivers.com/newsview/1033848_all.html)的 RTX 5070 Founders Edition 照片。
- 风扇电机背面的元件布局参考[一块风扇控制板](https://commons.wikimedia.org/wiki/File:Fan_Motor_PCB.jpg)。从硅基底背面望见的纹理受[红外背面成像](https://www.bunniestudios.com/blog/2023/infra-red-in-situ-iris-inspection-of-silicon/)启发，用正面几何的投影和假色表现。
- 封装和芯片参考 [ASE 覆晶封装](https://ase.aseglobal.com/flip-chip-packaging/)、[IEEE 互连结构](https://web.stanford.edu/class/ee311/NOTES/Interconnect_Havemann.pdf#page=4) 和 [Berkeley FinFET](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2018/Archive/EECS-2018-148.pdf#page=20)。散热器参考 [Celsia 热管剖面](https://celsiainc.com/wp-content/uploads/2017/05/Celsia-Datasheet-Heat-Pipe.pdf#page=1)。
- 焊球和焊盘的连接参考 [TI 的 BGA 封装剖面](https://www.ti.com/lit/wp/ssyz015b/ssyz015b.pdf#page=10)。焊球拆开后可以看到留在基板上的接点。各类封装的引脚网格和走线经过简化。
- 存储器结构参考 [TechInsights 的三星 GDDR7 分析](https://www.techinsights.com/blog/samsung-8gb-gddr7-k4v80165zc-floorplan-analysis)、[Micron GDDR7 封装](https://assets.micron.com/adobe/assets/urn%3Aaaid%3Aaem%3A087330f6-6d71-4575-b622-cb10f20cdaf0/original/as/gddr7-product-brief.pdf#page=2) 和 [Kioxia 三维闪存](https://www.kioxia.com/en-jp/business/news/2020/20200131-1.html)。
- 整机参考 [Fractal Terra Jade](https://www.fractal-design.com/products/cases/terra-series/terra/terra-jade/)、[ROG Strix B850-I](https://rog.asus.com/uk/motherboards/rog-strix/rog-strix-b850-i-gaming-wifi/)、[Ryzen 7 9700X](https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9700x.html)、[AM5 插座图纸](https://static.deren.com/static/lib/ueditor/1.4.3/net/upload/file/20240711/6385628836295613387284466.pdf#page=1)、[Corsair 内存外形尺寸](https://help.corsair.com/hc/en-us/articles/34381966388881-RAM-Memory-Module-Dimensions) 和 [NH-L12Sx77](https://aphnetworks.com/reviews/noctua-nh-l12sx77/2)。
- 闪存裸片背面的贴片胶膜参考 [SK hynix 封装工艺](https://news.skhynix.com/en/semiconductor-back-end-process-episode-6-conventional-packages/)和 [LG Chem 的 DAF 资料](https://www.lgchem.com/product-detail/daf?lang=en_US)。片中把已粘合的薄膜单独展开，展示它的位置和厚度关系。卷起的轨迹是为观看设计的。
- USB 线屏蔽结构参考 [USB-IF 线缆规范](https://usb.org/sites/default/files/CabConn_3_0_Compliance_Document_20101020.pdf#page=20)。
- 电源参考 [Corsair SF750](https://www.corsair.com/ww/en/explorer/diy-builder/power-supply-units/sf750sf850sf1000-platinum-atx-31-everything-you-need-to-know/)、[HardZone 拆机](https://hardzone.es/reviews/fuentes-alimentacion/corsair-sf750/)、[Cybenetics 元件清单](https://gzhls.at/blob/ldb/5/b/7/9/9f5d5e7b69bf59554912b639afe463ea63c4.pdf#page=4) 和 [Nichicon 铝电解电容结构](https://www.nichicon.co.jp/english/products/pdf/aluminum-e.pdf#page=4)。

## 发布与本地开发

线上作品和图集由同一份源码构建。`npm run pages` 生成 `output/pages/`，根目录是互动版，`gallery/` 是可点入场景的图集。部署到其他域名时可设置 `PAGES_URL` 为包含项目路径的 HTTPS 网址，用于站外分享预览。两个页面都使用相对路径，可以放进子目录。

GitHub Pages 从 `main` 分支构建。工作流只上传 `output/pages/`。影片和壁纸原图单独放在 Releases 里。更新机位后，重新输出原图，再运行 `node tools/gallery.mjs --refresh` 更新仓库内的横竖版缩略图。普通的 `node tools/gallery.mjs` 只更新本地图集。

发布后运行 `node tools/pages-check.mjs https://petertianwork.me/strata/`。测试会在桌面和手机尺寸的 Chrome 中逐张打开图集，核对机位与拆解进度，后退回到图集，再检查三种放映模式。也可以传入本地静态服务器上作品的根地址。

使用 Node.js 22.12 以上和 npm。第一次运行 `npm ci`。运行 `npm run dev -- --port 5070` 后在浏览器里打开 [127.0.0.1:5070](http://127.0.0.1:5070/)。`npm run lint` 做静态检查，`npm run build` 生成可直接分发的单文件 Strata.html 和 dist/index.html。构建时保留 Three.js 许可证，网页不依赖外部脚本、字体、图片或服务。

建模尺度由各子装配定义，整机使用毫米。src/terra.ts 和 src/card.ts 组装场景，src/director.ts 处理层级衔接和点选，src/camera.ts 处理取景，src/studio.ts 负责光照与采样。默认测试使用本机 Chrome。以下测试需先完成构建，其中 anchor、forest、seams 和 profile 还需要开发服务器。

```sh
node tools/walk.mjs
node tools/turntable.mjs
node tools/anchor.mjs
node tools/touch.mjs
node tools/cinema.mjs
node tools/save.mjs
node tools/display.mjs
SIZE=1280x800,390x844,1680x720 node tools/forest.mjs
SIZE=416x260,222x444,650x280 node tools/seams.mjs
STEP=12 node tools/visibility.mjs
SPIN=1 node tools/profile.mjs computer card mainboard
```

forest 先从开发版的几何投影中选点，再在离线版执行鼠标点击和触摸。seams 分别渲染每次镜头衔接前后的画面，比较像素差异。截图和日志写入 output/。

### 输出作品

构建单文件后，运行 `npm run capture` 生成带有渲染接口的本地副本。以下几个脚本只在制作时使用。观看不需要安装这些工具。

```sh
npm run capture
node tools/wallpapers.mjs
node tools/gallery.mjs
node tools/gallery-check.mjs
node tools/print-check.mjs
node tools/handoff.mjs
npm run portable
node tools/sites.mjs
STEP=15 SIZE=196x112,112x210 node tools/reveal.mjs
PIN=1 STEP=3 SIZE=248x138,142x251 node tools/reveal.mjs
node tools/proof.mjs
LONG=1 node tools/proof.mjs
node tools/motion.mjs
REEL=orbit STEP=.05 node tools/proof.mjs
node tools/loop.mjs
LIGHT=1 STEP=12 SIZE=240x135,120x220 node tools/orbits.mjs
PASSAGES=1 STEP=15 POSES=.308,.51,.719 SIZE=228x132,126x249 node tools/orbits.mjs
SAMPLES=16 MBIT=50 DETAIL_MBIT=76 node tools/film.mjs
FRAMES=8077 LOOP=1 node tools/film-check.mjs
REEL=orbit SAMPLES=16 MBIT=54 SHUTTER=.39 node tools/film.mjs
FRAMES=1800 LOOP=1 node tools/film-check.mjs Film/Strata-Orbit-4K60.mp4
```

`npm run portable` 把构建好的单文件、图集和按键说明装进随身离线包，并解压核对内容。print-check 用图集和现场保存的 PNG 还原机位。handoff 在跨层移动中选中表面，旋转后核对该点的位置。sites 测试重复零件的定位和恢复。reveal 对比仅渲染目标与渲染全部模型的两组深度测试结果，检查镜头转过侧面时的遮挡。

visibility 从模型里找出遮挡部件的显示时刻，在各个方向比较切换前后的像素，检查背面是否会突然多出零件。proof 检查放映中途接管、继续前后的镜头位置。

静帧机位存放在 tools/stills.mjs。放映路径在 src/score.ts 中。loop 逐帧计算显卡轮廓上各个点在屏幕上的运动，检查转弯和首尾衔接。

单独重出一张可用 `LAYOUT=Portrait node tools/wallpapers.mjs 11-Copper`，完成后重新运行图集生成与检查。影片输出使用 Chrome 的 WebCodecs 接口和 ffmpeg。整机短片走到密集的芯片纹理时，编码器会用 `DETAIL_MBIT` 指定的码率。每五秒写入一个片段，中断后在同一份渲染副本上以同样参数运行会从最后保存的位置继续。源文件、成片和图集都在本机生成。
