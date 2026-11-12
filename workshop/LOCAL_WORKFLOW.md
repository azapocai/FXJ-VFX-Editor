# FXJ-001｜灵气编辑器 → 游戏一键发布 + 性能测试

状态：HTML 开发工具候选 / Cocos 2.4.11 和微信、抖音小游戏真机尚未验证。

## P0｜先保护本地已调好的灵气参数（2026-11-01）

**这个修复分支无法读取其他电脑工作树中的本地草稿。** 当前仓库 main 未包含 published-config.json；不要从仓库默认值推断本地母版已经保存。

在**实际存有本地配置**的工作树中运行：

    node projects/FXJ-001/prototype/html/vfx/backup-local-config.cjs

如果编辑器修复分支与正在开发的 FXJ 采用两个不同的 worktree，可从修复分支运行脚本，并把**当前保存真实参数的 vfx 目录**作为唯一参数，例如：

    node D:\\P0-worktree\\projects\\FXJ-001\\prototype\\html\\vfx\\backup-local-config.cjs "D:\\FXJ-active\\projects\\FXJ-001\\prototype\\html\\vfx"

（以上路径是示例，不是已验证的用户电脑路径。脚本默认备份自身目录；传入目录时仅在目标目录创建 local-backups/。）

它将已有的 draft.local.json 和 published-config.json **原始字节**归档到同目录 local-backups/，生成包含各文件 SHA256 的 manifest；不要求先通过新校验器，也不会修改原文件。如果两个文件均不存在，命令返回非零退出码并提示没有备份。local-backups/ 已加入 Git 忽略规则，**不会自动同步到其他 worktree 或电脑**。使用独立 worktree 时，应保留原工作树与备份目录，不要在清理过程中丢失文件。

**每次发布前还会自动快照**：更新 published-config.json 前，先保存已有 draft/published 的原始字节。自动草稿约每 2 秒保存一次，不会为每次自动保存生成备份，避免无限增长。极端磁盘/IO 故障不承诺两个配置文件的跨文件事务原子性；备份不会自动删除。

发布校验现检查 16 条流束固定名称及顺序、控制点/深度、材质/粒子/吸纳参数和演示轨道，阻止“服务端接受、编辑器却无法加载”的部分无效 v3 配置。**如果使用过手动修改的非标准旧 v3 文件，先原样备份，再用编辑器打开并确认参数仍可用。** 编辑器 v1/v2 手动导入兼容入口不变，本地发布服务只接受 v3。

恢复时根据 manifest 中的原文件名，将选定备份复制回本地目录。恢复前再次备份现有文件，不要覆盖唯一有效副本。

## Windows：打开工作台

前提：从 GitHub 获取本任务的审核分支，已拥有 `projects/FXJ-001/prototype/html/index.html` 和 `vfx/` 文件夹。安装 Node.js 18+（推荐 20/22 LTS）。

1. 进入 `projects/FXJ-001/prototype/html/vfx/`，双击 `START_VFX_WORKSHOP.cmd`，或在仓库根目录运行 `node projects/FXJ-001/prototype/html/vfx/dev-server.cjs`。
2. Edge / Chrome 打开 **http://127.0.0.1:8787/editor**，这是完整的 16 条灵气参数编辑器。
3. 调整轨迹、流束开关、材质、丹田、突破动画等内容；编辑器每隔约 2 秒把更改保存到 `vfx/draft.local.json`（已被 `.gitignore` 忽略）。草稿不会影响游戏。
4. 点击 **「发布到《符仙纪》游戏」**。这会把当前配置写入 `vfx/published-config.json`，无需手动下载、导入 JSON。
5. 打开或刷新 **http://127.0.0.1:8787/game**，查看最新 FXJ HTML 游戏中的效果。当前页面不会自动热更新，刷新即可。
6. 退出工作台：在命令行窗口按 **Ctrl+C**，不会停止游戏文件或者删除已保存配置。

首次切换到本地服务时，原来 `file://` 独立 HTML 的浏览器 LocalStorage 与新页面不是同一个来源；如果之前保存过非常重要的独立编辑参数，可以 **只做一次** JSON 导入。之后便不再需要反复导入导出。

**正式构建：** `node projects/FXJ-001/prototype/html/build-demo.cjs` 会自动把 `published-config.json` 注入最终 `index.html`，得到可离线打开的单文件游戏。若发布后修改过配置而用 `file://` 打开旧 HTML，请先重新运行构建命令；通过本地服务 `/game` 则直接刷新。

> 「发布到游戏」只改本地游戏工程中的配置文件，**不会自动 Git commit / push / merge main**。要把自己的调参结果共享给其他开发环境，检查并提交 `published-config.json` 即可。所有图片上传数据不会写入 JSON 文件；编辑器中的角色/背景预览照片仍需游戏自己的资源管理。

## 本机浏览器性能测试

打开 **http://127.0.0.1:8787/perf**，可选择以下 5 组并下载 CSV：

| 测试档位 | 目的 |
|---|---|
| VFX 完全关闭 | 游戏本底帧率对照；不仅隐藏画布，还暂停 VFX 后台渲染 |
| 5 条 | 默认效果成本 |
| 8 条 | 常规较丰富场景 |
| 12 条 | 建议压力档位 |
| 16 条 | 上限压力测试，不代表建议正式全开 |

**建议流程**：固定浏览器窗口、屏幕分辨率、设备电源模式，不开其它占用 GPU 的程序；先热身 3 分钟；各档测 30 秒，每档至少 3 轮；再对 12/16 条及突破高潮单独观察。注意测试中始终把游戏和测试页保持为前台，否则浏览器后台降频会污染结果。

表中主要指标：

- `medianFps`：浏览器 `requestAnimationFrame` 帧间隔的中位数换算，**不是精确 GPU FPS**；
- `p95FrameMs`：95% 分位的帧间隔，越小越顺畅；
- `over33msPercent`：帧间隔大于 33.3ms 的比例，越低越好；
- `copyP95Ms`：合成层 `drawImage` CPU 调用的 p95 时长，不代表 GPU 真正执行完成时刻。

参考预算：**60 FPS ≈ 16.7ms/帧；30 FPS ≈ 33.3ms/帧**。例如目标 30 FPS 时，应尽量让 p95 帧间隔小于 33.3ms 且没有频繁长帧；若是 60 FPS 目标则需要更严格。判定也要比较 VFX 关闭基线，不要只看当前屏幕角落的 FPS。

**详细定位卡顿**：Chrome/Edge 按 F12 → Performance 录制 15–30 秒，观察 Main、Raster、GPU、Long Task；在 More tools → Performance monitor 看 JS heap、DOM 节点；Task Manager（Shift+Esc）查看标签内存/显存趋势。浏览器 Canvas2D 降级、SwiftShader 软件 WebGL 和真 GPU 是不同档位，测试结果不可相互代替。

**突破测试**：在游戏 `?fxjVfxDebug=1` 页面点击「预览突破」，观察聚能高潮 0–16 条临时流束，测试 10–20 次。录屏观察是否有明显 50–100ms 的卡顿。配置里的演示循环只为编辑器对标，不代表玩家挂机状态可循环突破演出。

**手机/小游戏正式验证（尚未进行）**：HTML 浏览器测试通过后，再把实际 Cocos Creator 2.4.11 适配器运行到目标 Android/iOS 和微信/抖音调试/真机环境，分别测 5/8/12/16 条、30min 挂机、突破爆发、后台恢复。关注实际 FPS/p95、Draw Calls、峰值内存、GC、功耗/发热、机型层级、WebGL 兼容。Cocos 自己的运行时渲染组件与当前 HTML 隐藏 iframe + Canvas 拷贝不是同一条渲染链，因此 **不能把浏览器数据直接当成小游戏最终性能结论**。

## 边界与安全

- 服务只绑定 `127.0.0.1`，拒绝非同源 POST、限制请求大小、固定写入目标文件，不提供任意文件写入或联网发布。
- 草稿保存使用 `vfx/draft.local.json`；正式游戏读取 `vfx/published-config.json`。两者都是参数，不包含人物图像与存档。
- 只作用于 HTML VFX 工作台，不修改《符仙纪》游戏经济、存档 schema、世界模拟、人物动作或 Cocos 2.4.11 项目。
- 验收仍需完整最新 FXJ v9 HTML 构建和用户真机验证，不能用独立样板测试冒充通过。
