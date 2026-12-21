# SKYDECK · 747-8 航空摄影棚

[技术说明与参考资料](skydeck-8/studio/NOTES.txt) · [Agent 代码索引](TO-AGENTS.md)

一个基于 Three.js 的浏览器航空摄影棚。波音 747-8 的机身、机翼、发动机和起落架由建模代码生成，不依赖外部下载的飞机模型。项目用于摆拍、观察机体和展示机械动作，**不是飞行模拟器**。

## 可以做什么

- 切换国航 B-2485、汉莎 D-ABYA、空军一号-旧（经典蓝白）、空军一号-新（2026 红白金深蓝）、汉莎百年 D-ABYN、波音 Sunrise（N6067E）、顺丰概念货机和全日空 ANA。ANA 涂装参考 747-400D JA8966 的 Triton Blue 配色；顺丰配色参考 747-400F B-2422。两者都适配到本项目自建机体，分别采用 747-8I 和短驼峰、无主舱客窗的 747-8F 概念构型。
- 在影棚、机场跑道、云海、海洋、山脉和草原河流场景中拍照，点左侧时段按钮，在右侧展开的列表中选择日出、上午、正午、金色日落或蓝调时刻。切换场景会保留镜头取景和缩放。
- 展示起落架收放、独立襟翼和扰流板、发动机反推及风扇、舱门和雨刷。翼腹交界处的轮舱盖板随铰接门片开合；飞机姿态可独立调整，跑道上锁定水平。
- 开启四发航迹云。已留下的尾迹不随飞机转动，新尾迹会接上旧轨迹；尾迹最长约 630 米，跑道不显示航迹云。
- 在左侧工具栏用「标注」查看尺寸与性能，用「拍照」短暂预览带白边的照片并保存不含边框、界面和标注的 PNG，或从「资料」导出当前飞机姿态的 GLB。GLB 不含场景、航迹云或动画。

## 操作

| 目的 | 操作 |
| --- | --- |
| 转动镜头、平移和缩放 | 左键拖动旋转，右键拖动平移，滚轮缩放；触屏单指旋转。双指超过启动阈值后，根据捏合/张开与手指中心移动的主导方向锁定本次手势：开合缩放不会同时平移，同向滑动会平移且不会同时缩放；松开两指后再开始新的手势 |
| 聚焦、切换预设视角 | 双击飞机聚焦，点动作菜单的放大镜平滑靠近部件；底部五个飞机轮廓按钮或数字键 `1`–`5` 切换视角，约 0.5 秒完成过渡。系统开启「减少动态效果」时直接切换 |
| 调整飞机姿态 | `↑` 低头、`↓` 抬头、`←` 左倾、`→` 右倾，也可长按屏幕方向键；`0` 或环形箭头回平 |
| 展示机械动作 | 点击「动作」或按 `M`；点击对应的 `◎` 可查看部件特写 |
| 隐藏界面 | 按 `H` 净屏，按 `Esc` 恢复 |

## 本地运行与构建

```sh
git clone https://github.com/su600/747-studio.git
cd 747-studio
```

直接用 Chrome、Edge 或其他支持 WebGL 的现代浏览器打开根目录的 `index.html`。该文件已把建模、渲染代码和主要素材打包在页面里，不需要 npm、后端或外部模型下载。直接打开文件可以离线使用，但不能注册 PWA。

修改 `skydeck-8/studio/` 后，用 Python 3 重新生成根目录页面；下面三个检查使用 Node.js，无需安装 npm 依赖：

```sh
python3 skydeck-8/studio/pack.py
node skydeck-8/studio/check-body.cjs
node skydeck-8/studio/check-keel.cjs
node skydeck-8/studio/check-motion.cjs
```

修改翼腹盖板或起落架后，还应运行下列几何检查；它们使用仓库自带的 Three.js，部分检查耗时较长：

```sh
node skydeck-8/studio/check-gear.cjs
node skydeck-8/studio/check-gear-split.cjs
node skydeck-8/studio/check-wing-gear.cjs
node skydeck-8/studio/check-wing-door-rigs.cjs
node skydeck-8/studio/check-wing-door-seams.cjs
node skydeck-8/studio/check-wing-door-clearance.cjs
```

这些检查覆盖客货机门片连接、姿态和部分净空，但只抽样模型姿态，不等同于连续碰撞认证或实机工程验证。更多代码入口与其他测试见 [Agent 代码索引](TO-AGENTS.md)。

### PWA 部署

将 `index.html`、`manifest.webmanifest`、`sw.js` 和 `icons/` 放在同一 HTTPS 站点的 `/studio/` 下。当前 manifest 和缓存路径按 `/studio/` 配置；发布新版时更新 `sw.js` 中的 `VERSION`。不需要把整个仓库放到站点公开目录。

在 iPhone / iPad 上用 Safari 打开在线版，选择「分享 → 添加到主屏幕」。第一次需要联网加载；缓存成功后可离线启动，但系统仍可能回收站点存储。

## 源码与素材说明

| 路径 | 用途 |
| --- | --- |
| `index.html` | 可独立打开的发布页面 |
| `skydeck-8/studio/` | 机体建模、动作、场景、界面、打包和检查脚本 |
| `skydeck-8/three.min.js` | 随项目附带的 Three.js，许可见 [LICENSE-three.txt](skydeck-8/LICENSE-three.txt) |
| `manifest.webmanifest`、`sw.js`、`icons/` | PWA 安装与离线缓存 |
| `tools/generate_icons.py` | 图标生成脚本，需要 Pillow |

模型参考了[波音公开三视图](https://www.boeing.com/commercial/airports/3-view)和实机照片。曲面、部件行程、光照和航迹为展示用近似，不是原厂 CAD、训练数据或真实飞行动力学。航司标志与涂装归各权利人所有，本项目与相关机构无隶属或背书关系。公开仓库不等于给项目代码和第三方素材授予开源许可证；复用前请核对相应权利。

> 由 **Pi Agent** 使用 **gpt-6.1-terra（github-copilot）** 生成 · 2026-12-21 21 CST
