# M0 浏览器真实 WebGL2 验收｜Windows Edge / Chrome

STATUS: **MANUAL_OWNER_GATE / NOT YET SIGNED OFF**

## 目标

在不覆盖 FXJ 本地已调母版的前提下验证：旧 Ribbon v2.2.1 真 WebGL2、透明输出、同一时间点确定性、跨时间动态变化、快照恢复；另外在正常编辑器独立验证完整 PNG/Atlas ZIP 和导出后 Shader/烘焙对比。

新仓库 `workshop/renderer-v2.2.1.html`、`vfx-bake-export.js` 等八个关键文件已经与旧 `Gamedesign/main@1ff53746` 的 blob SHA 完全一致（`npm test` 提供复验）。这解决**代码来源一致性**，但不是实际 GPU 或画面验收。

## 0. 先保护本地母版

在真正保存有效 `draft.local.json` / `published-config.json` 的旧 FXJ VFX 目录执行原字节备份：

```powershell
node path\to\old\FXJ\prototype\html\vfx\backup-local-config.cjs "path\to\old\FXJ\prototype\html\vfx"
```

上述路径**只是占位符，不是你电脑已验证的绝对路径**。确认 `local-backups/manifest*.json` 中含有效 SHA256，并保留源文件。切换 Git 分支或将旧配置复制到新仓库前先确认备份。新仓库会忽略用户的配置文件；不要直接使用或发布默认 v3 参数冒充最终美术母版。

## 1. Node 和浏览器只读采样

在新仓库 PR #1 分支（不是 main）执行：

```powershell
git fetch origin
git switch review/m0-import-fxj-vfx-20261101
git pull --ff-only
npm test
npm start
```

打开：**http://127.0.0.1:8787/acceptance**

- 工具展示 `/acceptance/editor` 中的隔离渲染器，复用原始 WebGL2 Shader 和最新版导出器，但**不注入 `editor-publish.js`**，避免 1.8 秒草稿自动保存对测试产生副作用。
- 选择优先读取 **本地草稿**、已发布配置或编辑器默认值。读取操作是 GET；无草稿/发布配置时会提示只能进行默认值测试。
- 点击“运行只读采样”。程序调用 `snapshot()`、`configure()`、`renderAt()` 和 `restore()`，在 188×334 的临时合成画布上检查透明像素、同一时刻 0.8 秒重采样一致性，以及 0.8 秒和 1.6 秒的画面变化。
- 检查设备字符串：SwiftShader、llvmpipe 等软件 GPU 不算硬件验收；扩展信息被浏览器隐藏时结果仍需人工确认运行环境。
- 点击 **导出透明合成 PNG**、**导出 JSON 报告**。JSON 只包含来源标签与参数 SHA256，不包含完整配置信息。
- 若发现 FAIL，或同帧有不可解释差异，不应解除 Draft。

命令行的 `npm test` 包含基础配置测试、运行时模拟、导出契约、独立服务路由和模块化合约；不会访问其它 worktree 的实际本地母版。

## 2. 正常编辑器手动验收

打开 **http://127.0.0.1:8787/editor**。这是带自动草稿保存的正式工作台，**不要在未备份母版时直接修改参数或执行发布**。

1. 确认恢复的是你自己的已调参数，16 条流束与角色、丹田、突破表现没有变化。
2. 展开 **「⑦ 透明序列帧 / Cocos 2.4 图集导出」**，导出突破演示 3 秒、15 FPS、50%、behind/front/core；不要勾选 Canvas 2D 降级画质验证。
3. 查看 ZIP 中 `manifest.json`、透明 PNG 或图集 `.png + .plist`，检查帧命名、层数、固定裁剪框、锚点和透明边缘。
4. 在编辑器导出后预览中切换并排/仅实时/仅烘焙，对比雾丝、亮芯、光晕及丹田，播放/暂停/拖动时间轴后确认视觉连续，结束后参数、播放状态得到恢复。
5. 用实际 `FXJ_GAME_HTML` 指向你本地真实游戏 HTML，在 `/game` 检查修炼/生产/暂停/突破效果，而不是仅看默认 `NOT FXJ GAME` 夹具。
6. 在 `/perf` 对 OFF/5/8/12/16 条进行相同设备的多轮比较；浏览器数字不能直接作为小游戏真机证明。

## 3. 旧/新视觉对照与判定

要做可复现的旧/新画质对照，必须使用**同一套用户确认的参数、同一浏览器/显卡、同一渲染时间点和相同的画布合成顺序**。旧仓库可以另外起一个端口独立运行；若同时运行，需要用 `FXJ_VFX_PORT` 改端口（别让两个服务器占用同一个 8787）。来源 Git blob 一致已经降低本体回归风险，但迁移后仍需看实际表现。

本次自动页面只量化新仓库自身的采样，不假装给旧仓库同参像素差异“已通过”。如有差异，应保留旧/新 PNG、设备和配置 hash，优先定位 WebGL 上下文、加载配置时序、合成链路及 Bloom/Alpha。

### 推荐验收记录

| Gate | 证据 | 合格条件 |
|---|---|---|
| G0-SOURCE | `npm test`，八个 Git blob SHA | PASS |
| G0-PROFILE | 原字节备份及 SHA256 manifest | Owner 在真实参数目录核对 |
| G1-WEBGL | `/acceptance` JSON、PNG 与 GPU 信息 | 无 FAIL，硬件 WebGL2；非默认配置优先 |
| G1-EXPORT | ZIP、`.plist`、PNG/Alpha 和导出预览 | 视觉与时间/锚点无不可接受差异 |
| G1-GAME | 同版 FXJ HTML `/game` | 修炼、突破及暂停渲染与旧版一致 |
| G2-COCOS | Cocos Creator 2.4.11 资产导入及真机 | 后续独立 Gate |
| G3-LOOP | 真正周期化 WebGL2 无缝挂机 | **尚未实现** |

## 4. 通过后的合并与真源切换

- 仅在 M0/G1 结果核对、Owner 允许且没有其它活动 writer 冲突时，才能把 **PR #1** 从 Draft 转为可合并并进入新仓库 main。
- PR #2 是 A0 原理实验，**依赖 PR #1**；迁移验收通过不等于真正无缝循环已完成，不能一并宣称 PASS。
- M0 合并不是立刻删除旧库编辑器。需有版本化资产发布与 FXJ 游戏消费接口后，才让新仓库成为唯一源码真源。

## 5. ZIP / Atlas 实际像素等效检验（新增）

在原本的 ⑦ 导出功能中，以**完全相同的配置、图层、分辨率、时长、帧率与动画模式**分别导出透明 PNG 序列帧 ZIP 与 Cocos Atlas ZIP。再运行（Python 3 标准库，无额外包）：

```powershell
python tools/validate-baked-output.py "path\to\FXJ_VFX_..._sequence.zip" "path\to\FXJ_VFX_..._atlas.zip"
```

合格结果应包含 `"allPixelsEqual": true`、`"differentPixels": 0`；工具将读取真实 ZIP、manifest、PNG、plist 并对图集中每一帧的像素区域与 PNG 序列逐个比对。此项用于发现 atlas 排列、锚点/裁剪和编码差异，**不能**取代视觉/真实 GPU/Cocos 2.4.11 验收，也不负责自动判定无缝循环。

在 box 上只完成过 Canvas2D 降级模式（showcase、0.5s、12fps、25%、behind 单层）的实测：6 帧、214,320 对照像素、0 差异。必须在 Windows WebGL2 下复测完整图层组合和正式预设，详见 `BOX_M0_VALIDATION_2026-11-12.md`。
