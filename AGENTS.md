# FXJ-VFX-Editor — 工程执行规则

## 本仓库职责

本仓库建设面向 AI Agent 原子创作、人工可接管的通用 2D VFX 创作与资产生产工具，优先覆盖 UI、技能和可编辑手绘特效。基础能力覆盖二维形态、外观、局部形变、时序、分层合成、预览、保存与受控导出。《符仙纪》FXJ-001 是首个正式生产与回归场景，不限定底层能力只能用于 FXJ。目标环境仍为 Windows/浏览器本地工作台，以及 Cocos Creator **2.4.11 + TypeScript** 的微信/抖音小游戏。允许 XY+UV 二维网格、二维投影/假透视、带状面与二维曲面变形，用于表达立体观感；不建设真实 3D 场景或模型编辑系统，相关需求另行立项。禁止将 3.x Cocos 接口或 Spine 4.x 数据误当成兼容实现。

## 技术路线锁定

- 保留已认可的 16 条 Ribbon 流束、角色受光、Shader/粒子层、丹田及突破表现；迁移阶段不无理由重构核心渲染器。
- 资源出口必须保留：透明 PNG/Atlas、真实无缝序列帧候选、Spine 3.8 两条制作路线（A: 局部序列+Linked Mesh/Attachment; B: 导出纹理与运动数据在 Spine 重做）、实时渲染运行时。
- Spine 不是一键 Shader 转换器；序列、Linked Mesh、Spine Professional 功能、Cocos 2.4.11 导入都需要独立验证。
- 原始实时效果是视觉金标准；任何烘焙/重制不得在没有对比的情况下宣布等效。
- AI Agent 通过安全、版本化的原子 Domain API 创建、组合、预览、修改和导出草稿。GUI、MCP、CLI、HTTP 是同一 Domain Core 的调用适配层，必须共用 Schema、权限校验、`expectedRevision` 冲突检测、`dryRun`、幂等与事务回退合同；不得绕过 Core 直写工程。人工可导入草稿、局部编辑并交回 AI。正式资产发布、覆盖已发布母版或游戏资源、修改正式治理规则及扩大权限仍须 Owner 单独授权。

## 浏览器优先与 box 验证边界（2026-11-11 Owner 定案）

- 当前正式交付形态**仅浏览器版**：模块化 TypeScript/WebGL2 + 受约束的本地 Node 服务；Tauri/Electron/Qt 桌面版均 DEFERRED，禁止无 Owner 新授权开工，不引入桌面打包依赖。
- box 云环境可承担 Node、构建、Chrome 自动化、PNG/Atlas 格式和 CI 复核，但不自动拥有私有仓库或用户 Windows 本地配置权限；不得声称云 Chrome 结果替代 Windows 真实 GPU/Cocos/小游戏真机。
- GitHub connector 与 box 的权限隔离保持不变。不要在仓库里放登录凭证或用户私有 profile，不要求在 box 登录 Codex。长期使用的命令与证据需记录在测试文档。
- 技术定案见 `docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md`。

## 模块化开发硬约束（2026-11-05 Owner 决策；通用 2D / AI-First 补充于 2026-11-24 获批）

- 共享基础能力层：Path / Shape / Stroke 等二维形态，以及 Appearance / Modifier / Animation / Composition，作为跨特效类型的类型化共享能力，分别具有模块所有权、版本化类型、Schema、可检查依赖与固定求值阶段。Effect Plugin 通过公开合同复用这些能力，不重复硬编码通用几何、外观、形变、时间或合成逻辑。编辑器采用有限类型对象、图层、Inspector 与时间轴；通用 DAG / Node Editor 不作为默认架构，仍须单独审批。
- 新增一种特效时必须在 `src/effects/<type>/` 独立定义 `typeId` / 版本 / 参数 Schema / 渲染适配器 / 导出能力，不得把新特效的条件分支直接堆到 `workshop/renderer-v2.2.1.html`。
- 参数/工具栏/状态栏通过 `src/core/` 的数据契约及 `src/ui/` 的独立面板模型生成；禁止多个模块直接写全局 DOM、互相修改配置或自行开 rAF 主循环。
- UI 壳、参数校验、渲染几何、材质粒子、时间轴、烘焙、Cocos/Spine 导出、FXJ 运行桥接必须保持清晰模块所有权。插件只可通过公开契约访问其他模块。
- M0 冻结旧 Ribbon Shader 的原始源码指纹；任何拆分须在后续独立 PR 中完成，并具有相同 v3 配置的视觉、时序、导出和状态回归证据。M0 的注册/参数/面板模块仅是可测试基础，**不可声称已替代现有编辑器**。
- 大文件超过约 300–500 行或出现多个职责时需进行模块拆分评审，但不以机械行数削减正确性。
- 架构合同：`docs/MODULAR_ARCHITECTURE.md`；新特效接入、扩展 UI 参数、状态栏时必须先检查该合同。不得未经审批引入通用 DAG/node editor。

## 第二种特效类型：UI 边缘光效（2026-11-12 P0 实验）

- Owner 已确认下一种研发方向是 **UI 图标/按钮边缘 VFX**：辉光、绕轮廓流光、边缘火焰等。独立 `ui.edge-fx` 插件放在 `src/effects/ui-outline-fx/`；预览 `/ui-lab`，严禁将这类渲染逻辑堆入 `renderer-v2.2.1.html` 或 M1 的 v3 参数存档。
- 轮廓识别来自 PNG 真正的 Alpha 像素，不把图标外接矩形误当作真实轮廓；对透明度缺失/多组件/空洞应明确限制。用户本地素材仅在浏览器内读取，不自动上传服务器、GitHub 或游戏资源库。
- 输出 **独立透明 VFX 层**，严格保存锚点与尺寸；按钮底图不混入特效 ZIP。循环端点像素一致不等于真机无缝验收：未经目标设备/采样 Gate 仍保持 `seamless:false`。
- UI 轮廓输出的 Cocos 2.4.11 Atlas/.plist、SpriteFrame/AnimationClip 及 FXJ `ready/press/success` 状态接入均属于后续 Gate；不把浏览器 PoC 宣称为已接入游戏。
- 合同及测试：`docs/UI_EDGE_FX_P0_AND_GATES.md`、`tests/ui-edge-core.cjs`、`tests/ui-edge-browser-smoke.cjs`、`tools/validate-ui-edge-zip.py`。

## 文件与来源

- `workshop/`: 从 Gamedesign 中迁入的实际编辑器、工作台、导出器及原始测试（暂保留同名文件以降低迁移风险）。
- `integrations/html/`: 独立测试夹具；真实 FXJ 游戏仍属于 Gamedesign。
- `integrations/cocos-creator-2.4.11/`: Cocos 资源接入示例；未实测不得标生产可用。
- `docs/MIGRATION.md`: 固定源 SHA / 双 PR 依赖 / 真源迁移。
- `docs/SPINE_3_8_TWO_ROUTES.md`: 必须同时维护两种 Spine 路线。
- `docs/RELEASE_GATES.md`: 每次输出/交付的证据边界。

## 安全与隔离

1. Git 只保存公开或经 Owner 确认可版本化的资源配置。**不得**自动提交 `draft.local.json`、`published-config.json`、`local-backups/`、本地截图或个人绝对路径。
2. 在切换分支或改变数据格式前，必须先在真正保存配置的 FXJ 目录运行原始字节备份并核验 SHA256；远程聊天无法读取本地未提交的配置。
3. `main` 只接纳 Owner 已确认验收的稳定版本；所有新特效与后续阶段继续沿用项目唯一长期工作分支 `develop`，通过 Draft PR 和独立复核进 main，不为每次任务重复创建 review 分支。
4. 原始 FXJ PR #52/#53 已合并旧仓库 main；新仓库 M0 与 M1-01A/B 均已 Owner 通过、合并 main。不要同时在两仓库修改同一个编辑器源码；迁移源 SHA 以 `docs/MIGRATION.md` 为准。
5. 不修改 FXJ 玩法、存档、修炼机制、商业系统；正式游戏逻辑只读取版本化视觉产物。
6. 运行测试必须区分 Node、浏览器 WebGL2、Cocos 导入和目标小游戏真机，严禁用一种证据冒充另一种。
7. 独立 `/game` 为明确标注的 HTML 测试夹具，不是 FXJ 实际 Demo；必要时用 `FXJ_GAME_HTML` 环境变量指向用户本机真正的 HTML 构建。

## 待解决的 Gate

- G0: 已批准源码与参数备份；P0 与基础导出 Node 测试；原始游戏视觉不变。
- G1: 浏览器实际 WebGL2 导出、Alpha、连续时间采样和帧/图集格式。
- G2: Cocos 2.4.11 真实资产导入、播放与目标设备性能。
- G3: 周期化挂机连续循环，自动接缝指标 + 人工视觉验收。
- G4: Spine S-A / S-B 的同机 A/B 选型。

不得因为建立了新仓库、GitHub 自动检查成功或拥有代码文件就宣称以上 Gate 已通过。
