# 747 Studio · Agent 代码索引

## 先从这里找

按问题跳读：[部件与几何](#部件与几何) · [场景、光线与拍摄](#场景光线与拍摄) · [动画与按钮](#动画与按钮) · [镜头与视角](#镜头与视角) · [修改与验证](#修改与验证)。

- 下表路径均相对于 `skydeck-8/studio/`。先在对应文件搜符号，再按命中位置局部读取；不要先扫描全仓。
- **根目录 `index.html` 是生成物**，内联 Three.js、源码和素材。不要手改、通读或直接输出完整 diff；排查界面请打开 `skydeck-8/studio/index.html`。`skydeck-8/three.min.js`、`archive/`、`dist/` 和 `resources/` 也不是日常搜索入口。
- 例如：`git grep -n -e noseGear -e mainGear -- skydeck-8/studio/gear.js`。若需要查脚本加载顺序，查看源码 HTML 底部；这是共享作用域的经典脚本，不是 ES 模块项目。

## 部件与几何

| 目标 | 首查位置 | 改动联查 |
|---|---|---|
| 机身轮廓、机头、客货机驼峰 | `body.js` → `drawingSection`、`cross`、`section`、`addBody` | `viewer.js` → `setPaint`、`assemble` 负责变体切换；`keel.js` → `fairSection` 调整翼根附近的机腹截面 |
| 一层、二层客窗与左右差异 | `body.js` → `addBody` 内 `rows`、`upperRows`、`windowAt` | `check-body.cjs` 检查二层左右数量、间距、货机版 |
| 驾驶舱风挡、窗框、雨刷外观 | `body.js` → `addWindshield`；`mechanics.js` → `bladeMotion` | `actions.js` → `update` 的 `wipeTime` 控制节奏；`check-body.cjs`、`check-motion.cjs` |
| 主客舱门、上层出口 | `body.js` → `ports`、`upperExit`、`door` | `mechanics.js` → `makeDoor`；`actions.js` → `row('doors'`、`row('upper'`、`focus` |
| 货舱门、货机机鼻货门 | `body.js` → `addBody` 中传给 `makeDoor` 的 `'cargo'`；`Closed nose-loader perimeter` 是仅有轮廓的机鼻货门 | `actions.js` → `focus` 的 `cargo` 分支区分客机和货机镜头 |
| 前起落架、前轮、前收方向 | `gear.js` → `noseGear`、`legMotion` | `body.js` → `noseStart`、`noseEnd`、`noseRim`；`covers.js` → `wellLeaves` 的 `noseBay`；`check-gear.cjs` |
| 翼下 / 机腹主轮、支柱、轮组倾转 | `gear.js` → `mainGear`（按 `wing` 分支）、`bodyClearance`；`keel.js` → `trucks` 是轮组基准位置 | `wings.js`、`body.js` 中的 `gearWell` 调用决定切口；`check-gear.cjs`、`check-motion.cjs` |
| 起落架盖板、舱壁、舱内硬件 | `covers.js` → `wellLeaves`（`Cover Wing` / `Body` / `Wheel bay` 等）；`keel.js` → `gearWell`、`bodyDoorSplit` | `underside.js` → `wellHardware`；`actions.js` → `update` 切换 `stance.open` / `stance.closed`；`check-gear.cjs` |
| 机翼轮廓、翼尖、前缘活动面 | `wings.js` → `stations`、`section`、`point`、`slats` | 改翼面网格保留 `fixedWingSkin` 标记，跑 `check-gear.cjs` |
| 后缘襟翼、扰流板、副翼 | `wings.js` → `inboardFlaps`、`outboardFlaps`、`cutChord`、`flapPanel`、`spoilers`、`ailerons` | 同文件核对蒙皮切口、`hinge` 和活动面体积；`check-flap-clearance.cjs`、`check-motion.cjs` |
| 翼下襟翼导轨整流罩 | `wings.js` → `tracks`、`fairing`、`flapPanel` 内 `mounts` | 固定前段留在翼上，后段在襟翼主段组内；`check-flap-clearance.cjs` |
| 发动机短舱、吊挂、风扇、反推 | `engines.js` → `addEngines`、`engine`；搜 `-fan`、`-sleeve`、`-blocker-` 找活动件 | `actions.js` → `thrust` / `reverse`；`check-motion.cjs` |
| 垂尾、平尾、标志 | `tail.js` → `addTail`、`fin`；`paint.js` → `repaint` | 涂装素材/专用绘制看 `emblems.js`、`special.js`、`ana.js`、`boeing.js` |
| 航行灯与亮度 | `wings.js` 内搜 `redLamp`、`greenLamp`、`whiteLamp`；`viewer.js` → `positionLamp`、`updatePositionLamps` | `check-position-lights.cjs` |

## 场景、光线与拍摄

统一入口：`actions.js` → `titles` / `sceneTo(i)` → `environments.js` 内 `buildEnvironments` 返回的 `select(i)`。入口也管切场景时的起落架、翼面归位和姿态；不要把这些规则写到景物生成器。

| 场景 / 效果 | 搜索锚点 |
|---|---|
| 0 影棚 | `viewer.js` → `studio`、`ground`、`contact`；`photography.js` → `tuneGround` |
| 1 机场跑道 | `environments.js` → `runway`；`check-runway-turntable.cjs` |
| 2 云海 | `environments.js` → `groundTexture` 内 `kind === 2`，天空另查 `makeSky` |
| 3 海洋 | `environments.js` → `groundTexture` 内 `base` 与 `kind === 3`（水面、波纹、浅滩、岛屿） |
| 4 山脉 | `environments.js` → `mountains`（高度网格、配色） |
| 5 草原河流 | `environments.js` → `groundTexture` 内 `kind === 5` 和 `river` |
| 天空色、雾、时段 | `environments.js` → `makeSky`、`fogColors`；`viewer.js` → `timeTo`、`skies`；`photography.js` → `looks`、`setTime`、`tintWorld` |
| 四发航迹云 | `viewer.js` → `syncTrails`、`setTrailMode`、`settleTrailRequest`（场景/收轮联锁）；`photography.js` → `record`、`shapeTrails`、`resetTrails`；`check-cruise-trails.cjs` |
| 拍照、预览、保存 | `viewer.js` → `#shot` 绑定、`previewPhoto`、`download`；`index.html` → `#snapshot` |
| GLB、尺寸标注 | `viewer.js` → `exportModel`、`#glb` 绑定；`exporter.js` 为导出器；`dimensions.js` → `make`、`draw`、`project` |

## 动画与按钮

动作通路：`actions.js` → `row` 生成 `#part-<键>` → `toggle` 或滑杆 `set` → `targetState` → `update` 按 `speed` 推进 → `mechanics.js` → `createRig` 的 `pose` 调用各部件注册的 `moving` 回调。修改「整体速度」找 `speed`；修改「开到哪儿、何时开始」找部件回调；不要混用。起落架 `0` 表示放下，`1` 表示收起。

| 界面或动作 | 绑定 / 状态 | 动画或结果入口 |
|---|---|---|
| 场景、动作面板 | `#places`、`#ops`、`.dismiss`；`actions.js` → `menu` | `#locations` 的 `[data-scene]` 由 `controls` 生成；`sceneTo` 切换 |
| 起落架 | `#part-gear` / `gear`；键盘 `G` | `gear.js` → `noseGear` / `mainGear`；`covers.js` → `wellLeaves` |
| 襟翼、扰流板 | `#part-flaps` / `flaps`、`#part-spoilers` / `spoilers` | `wings.js` → `flapPanel`、`spoilers`，扰流板顶杆搜 `jack-` |
| 风扇、反推 | `#part-thrust` / `thrust`、`#part-reverse` / `reverse` | `actions.js` → `update` 算 `s.fan`；`engines.js` → `engine` |
| 主舱门、上层出口、货舱门 | `#part-doors`、`#part-upper`、`#part-cargo` | `actions.js` → `current` / `set` 用 `chosen` 分流主舱门；`mechanics.js` → `makeDoor` |
| 雨刷 | `#part-wiper` / `wiper` | `actions.js` → `update` 的 `wipeTime`；`body.js` → `addWindshield` |
| 依次演示、暂停、重置 | `#demo`、`#pause`、`#reset` | `actions.js` → `demo`、`next`、`pause`、`reset` |
| 时段与菜单定位 | `#time`、`#timeChoices` 内 `[data-time]` | `viewer.js` → `positionTime`、`closeTime`、`timeTo` |
| 转台、净屏、资料、涂装 | `#spin`、`#clean`、`#info`、`#brandToggle`、`#brandOptions` | `viewer.js` → 对应 `.onclick`、`animate`、`stopSpin`、`init`、`setPaint` |
| 姿态方向键、回平、跑道锁定提示 | `#attitude` 内 `[data-direction]`、`#level`、`#runwayLock` | `attitude.js` → `nudge`、`begin`、`level`、`sceneChanged`、`update` |
| 按钮文字、图标与布局 | 源码 `index.html` 的对应 ID / CSS；动态动作控件看 `actions.js` → `row` | `pictograms.js` → `studioIcons`；别改根目录打包页 |

## 镜头与视角

`viewer.js` → `presets` 每项是 `[名称, 方位角, 仰角, 目标x, 目标y, 目标z, 基础距离, 正交标记?]`（角度为度）。取景安全范围看 `framing`；切换与过渡看 `select`、`advanceFlight`；实际相机位置与投影看 `redraw`。改预设顺序需同步数字引用。

| 入口 | 预设索引 / 符号 |
|---|---|
| 底栏、数字键 `1–5` | `quickViews=[0,2,1,3,9]`：全景、正前、正侧、俯视、后视；按钮由 `init` 生成 |
| 部件聚焦 `.eye` | `actions.js` → `focus`：起落架 25、扰流板 32、襟翼 26、反推 27、风扇 5、雨刷 12、上层门 29、货舱 30、客门 28；后两项位置会动态覆盖 |
| `B` 机腹细节 | `viewer.js` → `window.onkeydown`；14 腹部近景、15 正下方、16 翼根、17 后整流罩、18 轮舱、19 仰拍、20 进气口 |
| `N` 机鼻细节 | 同一快捷键处理；21 机鼻侧影、22 机鼻俯视、31 机头正面 |
| 链接直达 | `viewer.js` → `startViewer`：`#belly` 14、`#nose` 21、`#front` 31；`#actions` / `#scenes` 打开面板 |
| 其他 `presets` 项 | 4 机头、6 起落架、7 机尾、8 机腹、10 右侧、11 前斜、13 窗带、23 风挡斜视、24 飞行。旧预设 6「起落架」不同于动作面板实际调用的 25「收放轮」；24 也用于空中转台。 |
| 拖动、滚轮、双击、双指 | `viewer.js` → `canvas.onpointermove`、`canvas.onwheel`、`canvas.ondblclick`、`pairState`、`applyPair`、`pan`、`dolly` |

## 修改与验证

- 机体坐标单位是米：`+z` 指向机尾，`+x` 指向右舷，`y=0` 是地面。`gear=0` 放下，`gear=1` 收起。改运动件时一起核对蒙皮切口、相邻零件和中间姿态；已有抽样测试不等同于实机尺寸或连续碰撞认证。需要参考资料时只读 `NOTES.txt` 对应段落。
- 从仓库根目录运行 `python3 skydeck-8/studio/pack.py` 重建发布 HTML，再按上表运行 `node skydeck-8/studio/check-名称.cjs`。几何检查使用仓库自带 Three.js；`check-cruise-trails`、`check-position-lights`、`check-runway-turntable` 三项另需 Playwright/Chrome，当前脚本使用环境专用路径。长测试保留日志，不必把完整输出读入上下文。
- 仅改文档不需要重新打包或重新部署。发布应用改动时更新根目录 `sw.js` 的 `VERSION`，按 `README.md` 的 PWA 部署段更新 `/studio/` 静态资源，并对照线上响应验证版本；不要发布整个仓库。

> 由 **Pi Agent** 使用 **gpt-6.2-sol（github-copilot）** 生成 · 2026-12-19 14 CST
