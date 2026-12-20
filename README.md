# Strata

从一台电脑，一直拆到一颗晶体管。<br>
*Take a PC apart, all the way down to a transistor.*

**[打开作品 · Explore](https://petertianwork.me/strata/)**　[从整机出发](https://petertianwork.me/strata/#computer/0)　[看短片](https://petertianwork.me/strata/#film)　[十六个机位](https://petertianwork.me/strata/gallery/)　[下载](https://github.com/PeterTianbuhan/strata/releases/latest)

[![悬浮的显卡外壳、电路板与散热器。点击进入这个机位。](gallery/Desktop/04-Strata.jpg)](https://petertianwork.me/strata/#card/0.813/0.01805,-0.01683,-0.03458,0.9991,0.979,0.054,0)

<a href="https://petertianwork.me/strata/#computer/0.217/-0.01053,0.0695,-0.0255,0.9972,1.017,-0.029,0"><img src="gallery/Desktop/02-Wings.jpg" width="32.8%" alt="掀开机箱"></a>
<a href="https://petertianwork.me/strata/#motor-l/0.39/0.06319,0.04029,0.04953,0.99596,2.57,-0.342,-0.158"><img src="gallery/Desktop/05-Rotor.jpg" width="32.8%" alt="风扇电机里的铜线圈"></a>
<a href="https://petertianwork.me/strata/#metal~fin/0.59515///1"><img src="gallery/Desktop/12-Gate.jpg" width="32.8%" alt="铜互连下方的晶体管"></a>

点上面任意一张图，就能从画里的角度接着拆。

**滚动**拆开或装回，**拖动**转到背面。零件分开后，**点一下**感兴趣的那件。比如拆开风扇，可以去看电机里的铜线圈，也可以去看轴承里的滚珠。按 **Esc** 退回上一层。

在手机上，单指转动，双指上下滑动拆装，捏合缩放。看[短片](https://petertianwork.me/strata/#film)时随时可以伸手把画面停住。

按 **P** 保存一张 4K 壁纸。把原始 PNG 拖回网页，就能回到拍下它的那一刻，继续转动。也可以直接复制停稳后的地址，分享你看到的角度。

*Scroll to take things apart. Drag to orbit, click a part to go deeper, and press Esc to step back. On touchscreens, drag with one finger, slide with two to disassemble, and pinch to zoom. Press P to save a 4K PNG. Drop it back into Strata to resume the view.*

## 离线观看

[单文件 HTML](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata.html) · [含图集和按键说明的离线包](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-Offline.zip) · [33 张 4K 壁纸](https://github.com/PeterTianbuhan/strata/releases/latest/download/Strata-Wallpapers-4K.zip) · [两部 4K 60 fps 影片](https://github.com/PeterTianbuhan/strata/releases/latest)

下载 HTML 后双击打开。互动版需要支持 WebGL 2 的浏览器，建议开启硬件加速。两部影片可以用普通播放器观看。

## 制作

以 Fractal Terra Jade 机箱和 RTX 5070 Founders Edition 为参照，使用 TypeScript 和 Three.js 建模。机内走线、微观结构和层间距离经过艺术化处理。[操作手册、参考资料和渲染方法](GUIDE.md)

使用 Node.js 22.12 或更新版本，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

`npm run build` 会把模型、材质和渲染代码打进一个可离线打开的 `Strata.html`。运行时无需请求外部模型、图片或脚本。
