# FXJ-VFX-Editor

面向《符仙纪》FXJ-001 的独立 2D VFX 编辑器。短期优先保持已经认可的灵气 Ribbon 视觉与安全保存；长期按 **效果插件 + 参数 Schema + 独立面板 + 渲染/导出适配器** 扩展新的特效类型，而不是无限扩张单个 HTML 文件。

## 实际状态

- **M0 已通过并进入 main**：Owner 2026-11-12 确认 M0 PASS；[PR #1](https://github.com/azapocai/FXJ-VFX-Editor/pull/1) 已合并，接收 SHA `a9b45177953f291f9eebf96bcb0a30fdabe00e4e`。原版 WebGL2 视觉仍为唯一质量金标准；Cocos 2.4.11、Spine 和小游戏真机分别验收。
- 已对齐旧 `azapocai/Gamedesign/main@1ff53746` 中合并的 PR #52（序列帧、Cocos 图集、实时/烘焙对比）和 PR #53（P0 配置保护、校验、暂停性能）。
- **模块化编辑器已启用，但旧版渲染器仍为兼容层**：`src/core/effect-registry.mjs`、`src/core/parameter-schema.mjs`、`src/ui/parameter-panel-model.mjs`、`src/ui/status-registry.mjs`、`src/effects/fxj-flow-ribbon/definition.mjs`。旧 Ribbon renderer 暂冻结为兼容层。
- **A0 周期化原理实验**：<https://github.com/azapocai/FXJ-VFX-Editor/pull/2>，仍是基于 M0 的 Draft，当前只是 Canvas2D 证明，不是原版 Shader 真正无缝。
- M0 已由 Owner 签收，但 Windows 本地原始 PNG/JSON 证据未由本会话独立读取；Cocos Creator **2.4.11**、Spine **3.8** 与微信/抖音真机仍是后续独立 Gate。**不因 M0 合并就宣布全部资产 production-ready。**

## M1 后续开发

M1-01A [PR #3](https://github.com/azapocai/FXJ-VFX-Editor/pull/3) 与 M1-01B [PR #4](https://github.com/azapocai/FXJ-VFX-Editor/pull/4) 已由 Owner 分别复核通过并合并 `main`。`/m1` 现支持真实 Ribbon v3 的宽度/亮度/薄雾偏移、内存撤销重做与候选 JSON 下载；**不自动写入草稿、不发布游戏、不替代完整 `/editor`**。

**UI 新特效 P0（待独立复核）**：`develop` 现有 `/ui-lab` 浏览器实验页，注册独立的 `ui.edge-fx` 特效类型，可从透明 PNG 提取轮廓，并在边缘生成辉光、沿边流光、灵焰。能导出透明 PNG / 24 帧 ZIP，但还**不是** Cocos 2.4.11 Atlas 或 FXJ 正式资产。细节见 [UI 轮廓特效 P0](docs/UI_EDGE_FX_P0_AND_GATES.md)。

## 当前技术路线（Owner 2026-11-11）

**优先完成浏览器版**：TypeScript 模块化编辑器 + WebGL2 视觉基线 + Node 本地工作台。Tauri/Electron 桌面版暂缓，不安排桌面打包研发。可用 box 云环境进行 Node/Chrome 自动化测试、构建和导出验证，但其 Linux WebGL 不替代真实 Windows/Cocos/小游戏验收，私有仓库权限也需单独授权。

技术决策与任务顺序见 [ADR-001](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md)。

## 开发机运行

要求 Node.js 18+、Windows Edge/Chrome（带 WebGL2 的实际 GPU 用于视觉验收）。

```powershell
npm --prefix m1 ci
npm run test:m1
npm run build:m1
npm test
npm start
```

- <http://127.0.0.1:8787/editor> — 原版 Ribbon 正式编辑器、⑦ 透明 PNG/Atlas 导出、Shader/烘焙对比。
- <http://127.0.0.1:8787/m1> — Vue3/TypeScript 模块化 Ribbon 工作台，限内存编辑与未发布候选。
- <http://127.0.0.1:8787/ui-lab> — **新增 UI 特效 P0**：沿透明图标边缘发光、流光、灵焰，可导出透明帧 ZIP（实验性）。
- <http://127.0.0.1:8787/game> — **独立 VFX 演示夹具，不是《符仙纪》游戏本身**。
- <http://127.0.0.1:8787/perf> — 浏览器参考性能档。
- <http://127.0.0.1:8787/acceptance> — **M0 只读 WebGL2 验收**：隔离编辑器、透明采样、参数恢复、GPU 信息和 JSON/PNG 证据，不启动自动保存/发布。说明见 [Windows 浏览器验收](docs/M0_BROWSER_ACCEPTANCE.md)。

如需真实 FXJ 游戏测试，明确设置 `FXJ_GAME_HTML` 为本机已构建的 HTML 绝对路径；默认不会引入游戏业务源码。可运行 `workshop/START_VFX_WORKSHOP.cmd`。

## 模块和运行边界

```text
src/core/                    特效注册/参数验证，未来播放状态与时间轴
src/effects/                 每种特效自己的定义及渲染适配器
src/ui/                      数据驱动的参数面板，未来独立 Dock/状态栏
workshop/                    M0 冻结的原版 Ribbon、导出和本地工作台
integrations/html/           独立夹具，不含正式 FXJ 玩法
integrations/cocos-creator-2.4.11/  图集播放示例（未验收）
docs/                        架构、迁移、资产出口、Spine 3.8 双路线和 Gate
tests/                       Node 合约、源文件指纹、模块验证
```

新增特效不能靠复制 `renderer-v2.2.1.html`。独立 `typeId`、版本化参数 Schema、面板、渲染适配器、导出能力和测试后才能接入。详细约束见 [模块化架构](docs/MODULAR_ARCHITECTURE.md)。

## 配置保护与资源出口

- 不自动跟踪/复制用户本地 `draft.local.json`、`published-config.json`、`local-backups/`。在原有真实工作树先做原始字节和 SHA256 备份，不用仓库旧预设覆盖已认可的调参母版。
- 透明 PNG + Cocos 2.4 `.plist` 图集：已有候选导出；挂机截段仍 `seamless:false`，需要 A1 真周期化验证。
- Spine 3.8 必须保留两种制作路线：S-A 局部短序列 + Linked Mesh/Attachment；S-B 亮芯/雾丝贴图 + 路径数据在 Spine 重建。都不是自动 Shader → Spine 骨骼转换。
- 独立仓库成为**唯一编辑器源码真源**前，旧 Gamedesign 编辑器仍保留，游戏只消费明确版本化的视觉产物。

参考 [M0 迁移](docs/MIGRATION.md)、[模块化合同](docs/MODULAR_ARCHITECTURE.md)、[编辑器技术栈 ADR-001（浏览器优先已定案）](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md)、[Spine 双路线](docs/SPINE_3_8_TWO_ROUTES.md)、[验收 Gate](docs/RELEASE_GATES.md)。
