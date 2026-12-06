# ADR-001｜编辑器技术栈：浏览器模块化内核 + 可选桌面宿主

STATUS: **ACCEPTED — BROWSER_FIRST / DESKTOP_DEFERRED (Owner 2026-11-11)**
DATE: 2026-11-11
PROJECT: FXJ-VFX-Editor
SCOPE: 技术路线评估，不构成移植授权，不修改运行代码。
BASELINE: `main@087eb6210dde2b067623dd5c9fafed57a80fe3c9` 仍只有 Bootstrap README；M0 Draft PR #1 `a5e42fc717cad933840faf322d70f9e78545510e` 已含 Ribbon/WebGL2 与模块化候选；A0 PR #2 依赖 M0，未合并。
GOAL: 保留《符仙纪》已认可的灵气 16 路流束、丹田、受光与 Bloom，逐步发展为可扩展 2D VFX 制作工具，服务 Web/HTML、Cocos Creator 2.4.11、Spine 3.8；Windows 本地优先，2-3 人加 AI 协作。

## Owner 定案（2026-11-11，优先级高于本文旧评估）

**本阶段只交付浏览器版 FXJ-VFX-Editor；不启动 Tauri、Electron、Qt 桌面版开发，也不安排桌面宿主对照实验 D0。** 这一决策是对交付优先级的锁定，不是宣称桌面技术不可行。

- 选定：**模块化 TypeScript + WebGL2**，UI 可采用 Vite + Vue 3 的最小 PoC，待原有 Renderer/参数/撤销/预览不回归再逐渐迁移。浏览器工作台继续通过 Node 的本地 loopback 服务管理用户明确授权的配置与导出。
- 现有 WebGL2 Ribbon + Alpha/Bloom 是视觉真源；不重写核心 Shader，不将新特效继续堆入单文件 HTML。
- **box 云环境（用户已授权）用于**：Node 合同测试、构建、静态检查、可复现的 Chrome 浏览器自动化、导出 ZIP/PNG 与 manifest 验证、离线测试报告。box 不自动获得 GitHub 私有仓库读取权限；需要授权的仓库访问只能通过既有 GitHub 工具或用户显式提供安全的只读方式。不得要求在 box 登录 Codex/ChatGPT，也不得把 Token 放入仓库。
- **不能由 box 代替的 Gate**：真实 Windows Edge + 用户调好的本地 profile 视觉比对；Cocos Creator 2.4.11 真工程与微信/抖音目标机的 GPU、功耗/内存/兼容性实测。box Chrome 即使能够创建 WebGL2 上下文，也必须区分软/硬件渲染。
- 若未来出现浏览器版无法满足的明确需求（例如跨平台本地文件权限、无法可靠实施的大型批处理、离线分发），才重新立项 Desktop ADR；不预留没有实际使用的 Tauri/Electron 依赖。
- 对本文中此前的“优先验证 Tauri”与“桌面宿主 Spike”任务，统一标记 **DEFERRED / OUT_OF_CURRENT_SCOPE**，不得自动发起。

### box 已确认环境与限制（2026-11-11）

| 组件 | 已观察 |
|---|---|
| box `main` | running；Linux x86-64 |
| Node / npm | v24.21.0 / v11.19.0 |
| Git / Python | v2.43.0 / v3.12.3 |
| Chrome | v157.0.8103.38 |
| `/dev/dri` | 未发现；不能宣称物理 GPU 可用 |
| Headless WebGL2 探针 | 未取得有效渲染报告，状态 **UNVERIFIED** |
| 私有仓库直接 git ls-remote | 无法非交互读取；不得把 box 的访问等同于 GitHub connector 的仓库权限 |

## 最新任务先后

1. **M0 验收与归档**：真实用户参数备份、浏览器视觉回归、现有 PR #1 的 Node/HTTP Gate；通过后合并。
2. **M1-01 模块化 UI**：以既有 `src/core/` 和 `src/ui/` 为合同，先接真实参数组、状态栏、时间轴，再开始迁移渲染器；此阶段不需要桌面软件。
3. **box 验证管线**：在获准的源码访问前提下运行 `npm test`，增加 Chrome 无头/可见浏览器视觉与导出格式测试、生成报告；只将经验证的结果提交，不写生产配置。
4. **A1 真周期化与 Spine 两路线**：根据 M0/M1 结果推进，资产出口统一，但制作路线分别验证。

## 决策建议（一句话）

**不要将“单文件 HTML”误认为“必须保留单文件架构”，也不要把 UI 宿主替换和 GPU 特效内核重写捆绑在一起。**

推荐：
- **核心编辑器：TypeScript + Vite + Vue 3（建议的 UI 实现，仍需小范围 PoC）**。参数面板按 effect definition / schema 驱动，Dock 及状态栏组件化；避免单体 HTML 的全局 DOM 和多套运行时主循环。
- **GPU 预览：继续 WebGL2 + Canvas**，将原 Ribbon v2.2.1 包成 legacy renderer adapter，保持相同 Shader、渲染时间、颜色和叠加顺序。将来可以单独评估 WebGPU，但不得替代小游戏兼容的 WebGL/烘焙输出。
- **编辑器宿主：先保持浏览器开发与测试；通过同一 Host API 可选包装 Tauri 2（Windows WebView2）**，完成文件对话框、工程存取、版本备份、长任务进度、资源目录监听和 Windows 分发。不得在决定使用 Tauri 时自动重写现有 Node 配置服务或已经合并的 game runtime。
- **回退选择：Electron**。如果 WebView2 GPU/混合层表现、原 Node 本地服务集成、打包调试成本明显不达标，保留 Electron 小型对照试验；它内置 Chromium/Node，通常兼容现有 JS/Node 工作流更直接，但发布包与运行时资源一般更大。
- Cocos Creator 2.4.11 **只作为运行时消费/导入适配目标**，不应成为独立编辑器的核心宿主。Spine 3.8 **只作为双生产路线的一类导出/制作目标**，不能假装把 WebGL Shader 自动转骨骼。

这是一份架构提案，不是已实现的桌面版本，亦不代表 WebView2 的实际画质已通过。

## “替代 HTML”的路径比较

| 方案 | 可复用当前效果/配置 | Windows 本地文件能力 | 项目/插件/大型 UI 扩展 | 主要风险 | 当前判断 |
|---|---|---|---|---|---|
| A. 单文件 HTML + Node server（现状） | 完整 | 依赖本地服务与浏览器下载 | 较差，继续膨胀 | 参数/渲染/UI/导出混在一起 | 只保留为回归基线 |
| B. TS+Vite+Vue 3 + WebGL2 浏览器版 | 保留 Shader，逐步抽模块 | 仍需本地 Node 服务/有限的浏览器 FS 能力 | 很好 | 首次抽离 DOM 和状态流需回归 | **近期首选** |
| C. B + Tauri 2 / WebView2 桌面宿主 | 理论可复用 Canvas/WebGL2，需 Win GPU PoC | 原生 FS 插件/权限受限 API/可选 sidecar | 很好 | Rust/C++ 构建链、WebView2 GPU 差异、Node 服务整合 | **优先验证的桌面方向** |
| D. B + Electron / Chromium 桌面宿主 | Chromium 相似，仍需实测 | Node 主进程/IPC 较易整合 | 很好 | 安装包、内存、Chromium 维护、安全隔离 | **备选桌面方向** |
| E. Qt 6 Quick + C++/Python 原生 GPU | 需要重写 GLSL 接入与部分渲染 | 丰富 | 良好 | Qt RHI/Shader 与当前浏览器不同，视觉回归/研发成本高 | 本阶段不采用 |
| F. Godot/Unity/Cocos 编辑器内插件 | 需要重构预览/工具链 | 丰富 | 依附游戏引擎 | 引擎锁定/不适合跨项目资产生产 | 只做游戏侧导入扩展 |

不要用没有实测支持的“Electron/Tauri 更快”“Qt 一定更省资源”等说法。生产性能由同参数同设备、同层/分辨率、相同 GPU 状态下的实测决定。

## 目标分层

```text
FXJ-VFX-Editor
├─ UI Shell (Vue 3 + TS / alternative allowed in PoC)
│  ├─ Workspace & Dock layout
│  ├─ Inspector generated from ParameterSchema
│  ├─ Timeline / events / curve editor
│  ├─ Assets / presets / project explorer
│  ├─ Undo/redo & status/error/progress panels
│  └─ Viewport component (owns Canvas only, not Shader business)
├─ Editor Domain (framework-agnostic TypeScript)
│  ├─ EffectRegistry / EffectDefinition / ParameterSchema
│  ├─ Document & EditorState / command history
│  ├─ Timeline / seeded deterministic render-time contracts
│  ├─ PreviewScene / layering / stage anchors
│  └─ Profiles and versioned asset metadata
├─ Effect Plugins
│  ├─ fxj-flow-ribbon (legacy adapter -> later extracted geometry/material)
│  ├─ second distinct effect (future: MagicRing, only after M1 acceptance)
│  └─ ...
├─ Render Backends
│  ├─ WebGL2 current visual gold standard
│  ├─ Canvas2D only for format/fallback tests
│  └─ optional WebGPU PoC (not production baseline)
├─ Exporters (no direct edit to a live document)
│  ├─ PNG RGBA frame sampling / Atlas + Cocos 2.4 plist
│  ├─ actual seamless loop validation/bake
│  ├─ Spine 3.8 S-A short sequence/attachments authoring pack
│  ├─ Spine 3.8 S-B ribbon textures + motion data authoring pack
│  └─ Manifest / profiles / versioned runtime adapter
└─ Host API (capability-scoped, explicitly user-approved writes)
   ├─ browser + localhost Node backend (current)
   ├─ Tauri 2 / Windows WebView2 (candidate)
   └─ Electron fallback (candidate)
```

### Boundary contracts (must be shared between Browser and Desktop)

```ts
// Conceptual contract only; not a current implementation.
interface ProjectHost {
  openProject(): Promise<ProjectSnapshot | null>;
  saveProject(snapshot: ProjectSnapshot, expectedRevision: string): Promise<SaveResult>;
  exportAssetBundle(artifact: Uint8Array, manifest: ExportManifest): Promise<void>;
  chooseAssetFolder(): Promise<string | null>;
  verifyAssetHashes(paths: string[]): Promise<HashReport>;
}
interface EffectRenderer {
  renderAt(timeSeconds: number, stage: Stage, outputs: LayerTarget[]): void;
  snapshot(): RendererSnapshot;
  restore(snapshot: RendererSnapshot): void;
  capabilities(): {rgba: boolean; webgl2: boolean; actorLight: boolean};
}
```

The browser/Node implementation and Tauri/Electron implementation **must share** editor domain, renderer adapter, exports, document schema and tests. Native bridge only owns file dialogs/process control/permission checks, not shader, undo, timeline or FXJ gameplay.

## 任务顺序（阻止双线重复开发）

**Gate 0 — 先收口已有迁移，而非另起工程：**
- PR #1 仍是 Draft，包含旧 Shader、已同步的导出器与独立 /acceptance 浏览器验收页。Owner 备份真实 profile 并完成 WebGL2 比较；`npm test` Node 合同 PASS 不等于视觉/真机 PASS。
- PR #2 A0 仍基于旧 M0 分支提交，待 PR #1 合并后重新对齐；不得宣称真正无缝。
- 以上之前不要删旧 Gamedesign 编辑器或宣称新库已经唯一真源。

**Gate 1 — UI 模块化 PoC（M1-01）**
- 抽取只读 Inspector 和一个真实参数组（不先编辑全部 v3），组件通过原 `__FXJ_VFX_EDITOR` facade 读取。之后再做写入、撤销/重做、自动保存等桥接。
- Vue 3/TS/Vite 与当前纯 JS/DOM 并行运行对照；不能同时有两个编辑器持有并写入同一 v3 配置。
- 完成参数值/类型/面板显隐、流束选中、历史和阶段恢复后再切换入口。
- 没有证明 Dock 复杂需求前，不加入节点图编辑器/自制图形 UI 运行库。

**Gate 2 — Desktop shell comparison spike（可与 UI PoC 隔离开发，绝不改 legacy renderer）**
- 建一个 Tauri 2 / WebView2 Windows 包装样机，使用**同一只读 Canvas + 同一套获准 profile**，打开工程、预览 16 路 Ribbon、export 一段 3s × 15 FPS 透明输出；native host 不允许默认发布到游戏。
- 与 Edge 浏览器原版逐项对比：WebGL2 成功与否、GPU renderer、实际 Alpha/Bloom/亮芯是否一致、同时间点画面、文件系统权限及单实例/多窗口运行状态。
- 测量启动耗时、工作集内存、CPU/GPU 帧耗时、长时间稳定性、导出总时长、应用包体、发生崩溃时配置是否无损。
- Tauri 若需保留 Node server，评估 dev-only localhost（不得自动绑定 0.0.0.0）和是否适合单独 sidecar；生产包优先权限受限的原生 FS，不无理由携带整个 Node/npm 开发环境。
- 如果 Tauri 2 有不可接受的 WebView2 GPU、混合层或后台任务整合问题，用同一数据和 Shader 在 Electron 做最小对照。只对比可量化/可观察证据，不预先宣告胜负。
- 验收前同时保留 Browser 入口，不能因桌面包装而放弃未来自动化 HTML/游戏截图回归。

**Gate 3 — 抽离导出、渲染，再拓展效果类型：**
- 分批将 ZIP/plist、透明烘焙、预览、渲染时间、Ribbon 材质/几何等从原 HTML 挪出模块，每步保持 manifest/anchor/alpha 不变。
- 第二个几何不同的效果类型可验证 registry/parameter panels/render backend 是否真的通用；先二种，不假设未来上千种都能共享同一 Shader。
- 保留原 Cocos 2.4.11 与 Spine 3.8 S-A/S-B 双出口，不强行统一为同一种动画。

## 决策门槛

在 Owner 审核这份 ADR 前：
- **不重写/删除** `workshop/renderer-v2.2.1.html`。
- **不新增** Tauri/Electron 生产依赖，不能把原 `npm start` 替换为桌面应用。
- **不修改** GitHub 外的用户本地 profile、不将本地图片/绝对路径入库。
- **不合并** Draft PR #1/#2，仅在既有项目分支上留存可复核的评估和方案。
- **不承诺** Tauri/Electron 比当前 WebGL2 更快；性能测试通过后才能锁定宿主。

## External technical basis (2026-11-11)

- Tauri 2 Windows webview: https://v2.tauri.app/reference/webview-versions/ — WebView2/Edge/Chromium，依赖系统 WebView。
- Tauri FS capabilities/scopes: https://v2.tauri.app/plugin/file-system/ — 原生文件操作按能力授权。
- Tauri sidecar: https://v2.tauri.app/develop/sidecar/ — 可封装外部程序，但增加分发/权限复杂度。
- Electron runtime: https://www.electronjs.org/docs/latest/ — 内置 Chromium 和 Node。
- Electron security: https://www.electronjs.org/docs/latest/tutorial/security — context isolation/sandbox/IPC。
- Qt 6 scene-graph RHI: https://doc.qt.io/qt-6/qtquick-visualcanvas-scenegraph-renderer.html — OpenGL/Vulkan/Metal/Direct3D 抽象，旧 Shader 不等价直接可用。
- Cocos Creator 2.4 extension manual: https://docs.cocos.com/creator/2.4/manual/en/extension/ — 能做引擎扩展，但不是独立编辑器首选。
- WebGPU support: https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API — 仍不宜作为目标小游戏全平台唯一后端。
