# 闭店之后 · AFTER CLOSING

金海广场，2008 年 6 月 1 日夜。最后一个顾客在一排按摩椅上醒来。

[在线游玩](https://ark2000.github.io/after-closing/) · [下载离线版](https://github.com/Ark2000/after-closing/raw/refs/heads/main/dist/After%20Closing.html) · [性能报告](https://ark2000.github.io/after-closing/Benchmark.html) · [实机巡览](https://ark2000.github.io/after-closing/tour.mp4)

![金海广场中庭实机画面](media/01-Atrium.jpg)

## 游玩

用带硬件加速的桌面 Chrome 或 Edge 在线游玩，或下载并打开 dist/After Closing.html。画面、场景、语音和音效全部离线。菜单中的音量图标可以静音。第一次播放需等待浏览器建立着色器。

- W A S D 行走，Shift 快走，鼠标或方向键环视。指针锁被浏览器拒绝时可按住鼠标拖动。
- E 或空格互动，右键拉近视角，F 显示目标方向和距离，P 开关性能读数，Esc 暂停。菜单里可以重玩当前章节。
- 游戏按章存档。换浏览器、移动 HTML 或开启隐私模式可能改变本地存储范围。画质和后端在首次运行前设置，重新载入可再次选择。
- 游戏含短暂的照明变化。推荐耳机，初次游玩建议用适中音量。

## 项目组成

- src/game.ts 负责菜单、主循环、交互提示、章节存档、基准测试与导出。
- src/story.ts 串联八章、东门回廊和清晨尾声。九个主场景按章载入。第一章中庭六层合计 216 个店面，大部分是封闭的建筑立面。商场按故事路线开放，楼层转换采用分段加载。
- src/space.ts 和其余场景模块生成材质、标牌、建筑、监控、演员与道具。场景使用 WebGPU 或 WebGL2 实时绘制，程序化模型保留了几何风格。
- assets/title.png 和 assets/ads.png 分别为标题原画和四联广告图。内置 ImageGen 的原始提示词见 assets/ART.md。游戏内招牌、菜单灯箱、地砖等另由代码绘制。
- src/sound.ts 包含环境、乐曲和音效合成。src/voice-data.ts 为内嵌普通话广播，已用 Windows 本地语音合成。sound-design/record.ps1 供需要重录时使用。
- upstream 收录 [web-fps-engine 的游戏专用分支](https://github.com/Ark2000/web-fps-engine/tree/e0a59e98ae995576a62e4b31a77e92624a73444e) 的源码，基于 v0.2.0（2db00ce）。随附补丁可应用于干净的 v0.2.0 检出，之后执行 npm ci 与 npm test 重新生成 dist。
- 引擎新增的 CellBatch、SightGate、FrameCapture、System.measured、固定画幅和碰撞网格修复见 upstream/README.md 与 upstream/test/scale.test.mjs。

## 构建与验证

已在 Windows、Node.js 24、Chrome 154 上验证。从仓库根目录执行。

```sh
npm ci --prefix upstream
npm ci
npm test
npm run build
```

产物写入 dist/After Closing.html。构建脚本将三个 Three.js 入口统一解析到应用安装的 0.187.0。交付的离线 HTML 无需上述工具。

下列浏览器脚本默认使用 Windows 的 Chrome。其他路径可设置 CHROME_PATH，音频测试单独使用 CHROMIUM_PATH。

```sh
node build.mjs --qa
node play.mjs
node sound-design/qa.mjs
node check.mjs bench-native 240 cells
node check.mjs bench-global 240 global
node check.mjs bench-stress 240 cells 6 all
node check.mjs bench-gl 90 cells
```

play.mjs 使用独立的 QA 构建，以 60 Hz 加速输入通过实际移动、碰撞、视线与章节逻辑，使用浏览器按键和按钮触发互动。发布版没有测试跳转入口。capture.mjs 使用 QA 构建的实时场景和原声录制八段导览镜头，隐藏界面，摄像机采用预设路径。

## 实机画面

| 星梦乐园 | 地下超市 |
| --- | --- |
| ![星梦乐园](media/05-Playground.jpg) | ![地下超市](media/06-Supermarket.jpg) |

## 复测

主菜单选择“性能测试”。可选单一场景或全九场，90、240 或 720 个采样帧，720p 到 4K 固定画幅或游戏分辨率。按 Esc 终止。启动性能测试不会改写故事存档。

每场预热 36 帧，随后按帧索引重放同一条相机路线。固定画幅锁定物理像素与投影比例，关闭动态分辨率。每帧等待下一次浏览器动画回调取得原始帧间隔。构建、首次 CPU 提交和预热耗时单独记录。载入下一章和销毁上一章的间隔排除在帧率以外。页面被隐藏时会丢弃跨越切换的间隔，正式比较时请保持前台并减少其他负载。

- 分区合批按空间和网格材质分类，旨在减少视野外几何体。全局合批跨空间复用同一组实例，通常会减少提交次数。专用角色、动画与货架批次独立管理。
- 超市“全部使用近景模型”对所有可见货架强制近景几何，便于测量多边形开销。近景和远景依然服从视锥剔除。
- 导出 JSON 包含每帧的间隔、CPU 提交耗时、所有渲染通道合计的绘制调用与三角形。CPU 提交耗时和浏览器帧间隔均有独立列。未采集 GPU 内部执行时间。资源追踪字节来自 Three.js 计数器。
- 测试镜头涵盖实时反射、监控、影院、动态游乐设施和晨间队伍。基准模式没有故事输入和音频，路线会展示结局场景。
