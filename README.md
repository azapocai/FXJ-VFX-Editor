# FXJ-VFX-Editor

一个通用 2D VFX 创作与资产生产工具。《符仙纪》FXJ-001 是首个正式生产与回归场景，底层能力不限于 FXJ。短期优先保持已经认可的灵气 Ribbon 视觉与安全保存；长期按 **效果插件 + 参数 Schema + 独立面板 + 渲染/导出适配器** 扩展新的特效类型，而不是无限扩张单个 HTML 文件。

A general-purpose 2D VFX authoring and asset-production tool. *Fuxianji* (《符仙纪》) FXJ-001 is the first production and regression scenario; the underlying capabilities are not limited to FXJ. In the short term, the priority is to keep the already-approved spiritual-energy Ribbon visuals and safe saving. In the long term, new effect types are added via **effect plugins + parameter Schema + standalone panels + render/export adapters**, rather than by endlessly expanding a single HTML file.

## 实际状态 / Current Status

- **M0 已通过**：Owner 2026-11-12 确认 M0 PASS。原版 WebGL2 视觉仍为唯一质量金标准；Cocos 2.4.11、Spine 和小游戏真机分别验收。
- **M0 passed**: the Owner confirmed M0 PASS on 2026-11-12. The original WebGL2 visuals remain the sole quality gold standard; Cocos 2.4.11, Spine, and mini-program real-device acceptance are separate gates.
- 已对齐旧 `azapocai/Gamedesign/main@1ff53746` 中合并的 PR #52（序列帧、Cocos 图集、实时/烘焙对比）和 PR #53（P0 配置保护、校验、暂停性能）。
- Aligned with PR #52 (frame sequences, Cocos atlases, real-time/baked comparison) and PR #53 (P0 config protection, validation, pause performance) merged in the old `azapocai/Gamedesign/main@1ff53746`.
- **模块化编辑器已启用，但旧版渲染器仍为兼容层**：`src/core/effect-registry.mjs`、`src/core/parameter-schema.mjs`、`src/ui/parameter-panel-model.mjs`、`src/ui/status-registry.mjs`、`src/effects/fxj-flow-ribbon/definition.mjs`。旧 Ribbon renderer 暂冻结为兼容层。
- **The modular editor is enabled, but the old renderer remains a compatibility layer**: `src/core/effect-registry.mjs`, `src/core/parameter-schema.mjs`, `src/ui/parameter-panel-model.mjs`, `src/ui/status-registry.mjs`, and `src/effects/fxj-flow-ribbon/definition.mjs`. The old Ribbon renderer is frozen for now as a compatibility layer.
- **A0 周期化原理实验**：仍是基于 M0 的 Draft，当前只是 Canvas2D 证明，不是原版 Shader 真正无缝。
- **A0 periodization proof-of-principle experiment**: still a Draft based on M0; at present it is only a Canvas2D proof, not true seamlessness from the original Shader.
- Cocos Creator **2.4.11**、Spine **3.8** 与微信/抖音真机仍是后续独立 Gate。**M0 通过不等于全部资产 production-ready。**
- Cocos Creator **2.4.11**, Spine **3.8**, and WeChat/Douyin real-device acceptance remain separate future gates. **M0 passing does not mean all assets are production-ready.**

## M1 后续开发 / M1 Development

`/m1` 现支持真实 Ribbon v3 的宽度/亮度/薄雾偏移、内存撤销重做与候选 JSON 下载；**不自动写入草稿、不发布游戏、不替代完整 `/editor`**。

`/m1` now supports real Ribbon v3 width/brightness/mist offset, in-memory undo/redo, and candidate JSON download; **it does not automatically write drafts, publish the game, or replace the full `/editor`**.

**UI 新特效 P0（待独立复核）**：`/ui-lab` 浏览器实验页，源文件位于 `m1/`（`m1/ui-lab.html`、`m1/src/UiLab.vue`），注册独立的 `ui.edge-fx` 特效类型，可从透明 PNG 提取轮廓，并在边缘生成辉光、沿边流光、灵焰。能导出透明 PNG / 24 帧 ZIP，但还**不是** Cocos 2.4.11 Atlas 或 FXJ 正式资产。细节见 [UI 轮廓特效 P0](docs/UI_EDGE_FX_P0_AND_GATES.md)。

**New UI effect P0 (pending independent review)**: the `/ui-lab` browser experiment page, whose source lives in `m1/` (`m1/ui-lab.html`, `m1/src/UiLab.vue`), registers a standalone `ui.edge-fx` effect type. It extracts outlines from transparent PNGs and generates glow, edge-flowing light, and spirit flame along the edges. It can export transparent PNG / 24-frame ZIP, but it is **not** yet a Cocos 2.4.11 Atlas or an official FXJ asset. See [UI Outline FX P0](docs/UI_EDGE_FX_P0_AND_GATES.md) for details.

## 当前技术路线（Owner 2026-11-11）/ Current Technical Direction (Owner, 2026-11-11)

**优先完成浏览器版**：TypeScript 模块化编辑器 + WebGL2 视觉基线 + Node 本地工作台。Tauri/Electron 桌面版暂缓，不安排桌面打包研发。可用 box 云环境进行 Node/Chrome 自动化测试、构建和导出验证，但其 Linux WebGL 不替代真实 Windows/Cocos/小游戏验收。

**Browser version first**: a TypeScript modular editor + WebGL2 visual baseline + Node local workbench. The Tauri/Electron desktop version is deferred; no desktop packaging work is scheduled. A box cloud environment may be used for Node/Chrome automated testing, builds, and export verification, but its Linux WebGL does not replace real Windows/Cocos/mini-program acceptance.

技术决策与任务顺序见 [ADR-001](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md)。

See [ADR-001](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md) for technical decisions and task ordering.

## 开发机运行 / Running Locally

要求 Node.js 18+、Windows Edge/Chrome（带 WebGL2 的实际 GPU 用于视觉验收）。

Requires Node.js 18+, and Windows Edge/Chrome (a real GPU with WebGL2 for visual acceptance).

```powershell
npm --prefix m1 ci
npm run test:m1
npm run build:m1
npm test
npm start
```

- <http://127.0.0.1:8787/editor> — 原版 Ribbon 正式编辑器、⑦ 透明 PNG/Atlas 导出、Shader/烘焙对比。
- <http://127.0.0.1:8787/editor> — the original Ribbon editor, ⑦ transparent PNG/Atlas export, and Shader/baked comparison.
- <http://127.0.0.1:8787/m1> — Vue3/TypeScript 模块化 Ribbon 工作台，限内存编辑与未发布候选。
- <http://127.0.0.1:8787/m1> — the Vue3/TypeScript modular Ribbon workbench, limited to in-memory editing and unpublished candidates.
- <http://127.0.0.1:8787/ui-lab> — **新增 UI 特效 P0**：沿透明图标边缘发光、流光、灵焰，可导出透明帧 ZIP（实验性）。
- <http://127.0.0.1:8787/ui-lab> — **new UI effect P0**: glow, flowing light, and spirit flame along transparent icon edges, with transparent-frame ZIP export (experimental).
- <http://127.0.0.1:8787/game> — **独立 VFX 演示夹具，不是《符仙纪》游戏本身**。
- <http://127.0.0.1:8787/game> — **a standalone VFX demo fixture, not the *Fuxianji* game itself**.
- <http://127.0.0.1:8787/perf> — 浏览器参考性能档。
- <http://127.0.0.1:8787/perf> — browser reference performance tiers.
- <http://127.0.0.1:8787/acceptance> — **M0 只读 WebGL2 验收**：隔离编辑器、透明采样、参数恢复、GPU 信息和 JSON/PNG 证据，不启动自动保存/发布。说明见 [Windows 浏览器验收](docs/M0_BROWSER_ACCEPTANCE.md)。
- <http://127.0.0.1:8787/acceptance> — **M0 read-only WebGL2 acceptance**: an isolated editor, transparency sampling, parameter restore, GPU info, and JSON/PNG evidence, without auto-save/publish. See [Windows Browser Acceptance](docs/M0_BROWSER_ACCEPTANCE.md).

如需真实 FXJ 游戏测试，明确设置 `FXJ_GAME_HTML` 为本机已构建的 HTML 绝对路径；默认不会引入游戏业务源码。可运行 `workshop/START_VFX_WORKSHOP.cmd`。

For real FXJ game testing, explicitly set `FXJ_GAME_HTML` to the absolute path of the locally built HTML; by default no game business source is pulled in. You can run `workshop/START_VFX_WORKSHOP.cmd`.

## 模块和运行边界 / Modules and Runtime Boundaries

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

```text
src/core/                    Effect registration / parameter validation; future playback state and timeline
src/effects/                 Each effect's own definition and render adapter
src/ui/                      Data-driven parameter panel; future standalone Dock / status bar
workshop/                    M0-frozen original Ribbon, export, and local workbench
integrations/html/           Standalone fixture; contains no official FXJ gameplay
integrations/cocos-creator-2.4.11/  Atlas playback example (not yet accepted)
docs/                        Architecture, migration, asset export, Spine 3.8 dual routes, and gates
tests/                       Node contracts, source-file fingerprints, module verification
```

新增特效不能靠复制 `renderer-v2.2.1.html`。独立 `typeId`、版本化参数 Schema、面板、渲染适配器、导出能力和测试后才能接入。详细约束见 [模块化架构](docs/MODULAR_ARCHITECTURE.md)。

New effects must not be added by copying `renderer-v2.2.1.html`. A new effect may only be added with its own `typeId`, versioned parameter Schema, panel, render adapter, export capability, and tests. See [Modular Architecture](docs/MODULAR_ARCHITECTURE.md) for the detailed constraints.

## 配置保护与资源出口 / Config Protection and Asset Export

- 不自动跟踪/复制用户本地 `draft.local.json`、`published-config.json`、`local-backups/`。在原有真实工作树先做原始字节和 SHA256 备份，不用仓库旧预设覆盖已认可的调参母版。
- Do not automatically track/copy the user's local `draft.local.json`, `published-config.json`, or `local-backups/`. First make a raw-byte and SHA256 backup in the original real working tree; do not overwrite an approved tuning master with old presets from the repo.
- 透明 PNG + Cocos 2.4 `.plist` 图集：已有候选导出；挂机截段仍 `seamless:false`，需要 A1 真周期化验证。
- Transparent PNG + Cocos 2.4 `.plist` atlas: candidate export already exists; idle-loop segments remain `seamless:false` and need A1 true-periodization verification.
- Spine 3.8 必须保留两种制作路线：S-A 局部短序列 + Linked Mesh/Attachment；S-B 亮芯/雾丝贴图 + 路径数据在 Spine 重建。都不是自动 Shader → Spine 骨骼转换。
- Spine 3.8 must keep both production routes: S-A, short local sequences + Linked Mesh/Attachment; S-B, bright-core/mist textures + path data rebuilt in Spine. Neither is an automatic Shader → Spine skeleton conversion.
- 独立仓库成为**唯一编辑器源码真源**前，旧 Gamedesign 编辑器仍保留，游戏只消费明确版本化的视觉产物。
- Until this standalone repo becomes the **sole source of truth for editor source code**, the old Gamedesign editor remains, and the game only consumes explicitly versioned visual products.

参考 [M0 迁移](docs/MIGRATION.md)、[模块化合同](docs/MODULAR_ARCHITECTURE.md)、[编辑器技术栈 ADR-001（浏览器优先已定案）](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md)、[Spine 双路线](docs/SPINE_3_8_TWO_ROUTES.md)、[验收 Gate](docs/RELEASE_GATES.md)。

References: [M0 Migration](docs/MIGRATION.md), [Modular Contract](docs/MODULAR_ARCHITECTURE.md), [Editor Tech Stack ADR-001 (browser-first, decided)](docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md), [Spine Dual Routes](docs/SPINE_3_8_TWO_ROUTES.md), [Acceptance Gates](docs/RELEASE_GATES.md).
