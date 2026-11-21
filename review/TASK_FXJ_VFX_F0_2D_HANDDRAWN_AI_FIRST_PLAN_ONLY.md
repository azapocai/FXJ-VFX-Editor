# TASK-FXJ-VFX-F0-R2｜2D 手绘特效基础元素与 AI 原子组合架构复核

- **项目**：`azapocai/FXJ-VFX-Editor`
- **模式**：`READ_ONLY_AUDIT + PLAN_ONLY_DOCUMENTATION`
- **状态**：`DESIGN_CANDIDATE / INDEPENDENT_REVIEW_REQUIRED / F1_NOT_AUTHORIZED`
- **已核验规划基线**：`develop @ b45d1d971b632098301f242da87700a6d29c0e97`（Codex 开始时必须重新核验）
- **Owner 已确定产品方向**：2D-First、AI-First、Human-in-the-Loop；主要用于 UI 与技能特效，必须支持可编辑的手绘形态。
- **上游设计依据**：`F0_2D_HANDDRAWN_VFX_FOUNDATION_SPEC_DRAFT.md`（2026-11-21；设计候选，**不是**仓库正式规则）。
- **治理前置条件**：现有 `AGENTS.md`、`docs/MODULAR_ARCHITECTURE.md` 的项目职责与通用 2D 编辑器目标存在冲突；F0 只提交修订**候选**，不得自行覆盖治理文件。

## 一、唯一目标

审计现有编辑器代码和规则，形成一套可由 AI 直接调用、并可由人工无损接管的 **2D 手绘 VFX 原子化创作能力合同**。核心问题不是“如何一次生成一个完整特效”，而是：

> AI 能否分别创建 **路径、形状、描边、带状面、贴图**，逐项添加 **变换、UV、描边、遮罩、形变、显现与动画**，再按明确顺序进行组合、预览、保存和导出，同时允许人工只改局部、再交给 AI 继续编辑？

F0 的完成标准是**架构、类型、流程和测试计划可审核**；不是产生完整的火焰、剑气、符纹阵或编辑器运行时代码。

## 二、权限边界与禁止事项

**本轮允许**：只读仓库审计、必要的静态分析、现有只读测试（明确记录是否执行）、本地新增 F0 方案草稿及交接报告。

**本轮禁止**：

- 修改生产代码、Shader、依赖、构建脚本或已锁定的素材/配置；不启动 F1。
- 修改 `AGENTS.md`、README、正式架构合同、Owner 决策或正式项目状态。
- 提交、推送、合并、创建新分支、修改 GitHub 远端、覆盖用户本地 profile。
- 以已有截图、过去测试、概念 API 或样例 JSON 代替实际运行证据。
- 开发 3D 场景、三维模型导入、真实 3D 摄像机/PBR/体积模拟、通用节点图或完整 BoneGyre 克隆。

允许将候选文档保存在本地未跟踪的独立 F0 草稿目录；如现有工作树存在变动，**不得清理或覆盖**。所有目录和文件名先按仓库既有约定选择，不建立平行治理体系。

## 三、审计顺序——先定位真源，按需读取

1. 获取 `develop` 当前 HEAD、工作树状态、远端同步状态、必要的文件 Blob SHA；当 HEAD 与来稿不同，明确实际审计基线，不自动回退、切分支或合并。
2. 首先读取 `AGENTS.md`、`docs/MODULAR_ARCHITECTURE.md`、`docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md`、`docs/RELEASE_GATES.md`、`docs/SPINE_3_8_TWO_ROUTES.md`，再按需读取 README、迁移和导出合同。
3. 精确检查 `src/core/effect-registry.mjs`、`src/core/parameter-schema.mjs`、`src/ui/parameter-panel-model.mjs`、`src/effects/fxj-flow-ribbon/**`、`src/effects/ui-outline-fx/**`、`m1/src/**`、`src/export/**`，只审查与候选架构复用直接相关的部分。
4. 区分 **已实现、只在文档规划、仅有 PoC、尚未存在**；不能从模块目录存在推断功能完整。
5. `手绘练习.psd` 只有在 Codex 确实获得原始文件或可核验的导出图后才能标记“独立检查”；否则只能标记“引用了上游 F0 设计草案的源图观察”，并列为证据缺口。不得凭草案声称已读取 PSD。
6. 如要运行现有测试，不安装依赖、不改变配置；分别记录 Node、浏览器、Cocos、Spine、目标设备证据层级，未执行则写 `NOT_RUN`。

## 四、F0 设计工作包

### R1｜可观察形态与基本对象定义

在源图事实与产品推导分离的前提下，建立对象/操作词汇表和可组合性矩阵。

**候选基础对象**：`Path2D`、`Shape2D`、`Stroke2D`、`Ribbon2D`、`Sprite2D`、`Group2D`；`Mesh2D`、`ParticleEmitter2D` 暂为下一阶段候选。

至少说明每一种对象的：输入、输出、坐标/锚点、稳定 ID、可编辑属性、依赖、空值/无效状态、预览方式、序列化要求、P0/P1 优先级。

严格区分：
- `Path2D` 是被引用的路径数据，不等同于已经绘制的线条；
- `Stroke2D` 是路径笔迹表现，`Ribbon2D` 是沿中心线生成的二维带状几何；
- `ParticleEmitter2D` 是生成行为源，不是静态面片；
- 2D 网格的 XY+UV 不等于 3D 模型编辑器。

### R2｜Appearance / Modifier / Animation / Compositing 合同

建立四类能力及其合法输入输出、冲突检测、稳定性、导出限制：

1. **Appearance**：Fill、Stroke、空间宽度曲线、首尾收尖、Outline（内/外/居中）、Brush Preset、手绘不规则边缘、Glow。明确“空间弧长宽度曲线 s”与“时间动画曲线 t”不是同一数据类型。
2. **Modifier**：Transform、UV Offset/Scale/Rotate、Path Reveal、Mask Alpha、Outline Extract、Deform、Visibility、Blend；Repeat、Boolean、Distortion、粒子力场作为后置候选。
3. **Animation**：统一时间坐标、可动画属性路径、关键帧、插值、循环、确定性 seed、任意时刻直接采样。
4. **Compositing**：节点树与 Draw Order 分离、局部/组级 Mask、Normal/Additive 与预乘 Alpha 规则、导出透明背景。

**不要允许任意 Modifier 随意调换顺序。** 先定义带类型约束的执行阶段：源几何 → 局部几何形变 → 外观生成 → UV/材质 → Reveal/局部 Alpha → Mask → Transform → 图层合成 → 透明输出。必须单独处理：描边作用在遮罩前还是后、局部与组级遮罩、闭合与开放路径、布尔运算产生的复合轮廓。

### R3｜统一工程数据、操作接口与安全

输出 **候选** `EffectDocument` 类型树及引用图：Stage、Assets、Nodes、Appearance、Modifiers、Tracks、Relations、RenderOrder、ExportProfile。所有类型标注版本、ID、引用完整性、未知扩展字段往返策略。

正式工程格式尚未冻结：`.vfxproj` / `.vfxpack` 只能作为候选，不得依据上游 schemaVersion=0 的演示 JSON 直接编码。

AI/GUI 必须调用**同一个 Domain Core**。设计按原子能力划分的 MCP / CLI / HTTP 接口：

- `list_capabilities`、`get_schema`
- `create_project`、`validate_project`
- `create_path`、`edit_path_points`
- `add_node`、`set_parent`、`reorder_node`
- `apply_stroke`、`apply_fill`、`apply_outline`
- `add_modifier`、`patch_modifier`、`set_mask`
- `set_keyframes`、`set_curve`
- `render_node_at`、`render_composite_at`
- `get_diff`、`apply_changeset`
- `validate_export`、`export_sequence`

这是**候选接口语义**，不是要求 F0 实现这些工具。每个写操作定义 `expectedRevision`、dry-run、idempotencyKey、校验错误、changedPaths、回滚边界、与人工并发修改冲突后的处理。导入项目不得执行脚本，处理不可信 SVG/贴图/压缩包时必须有权限、大小、路径和资源引用限制。

### R4｜两个最小组合案例的验证合同

**案例 A：UI 符纹 / 边缘激活。** 至少包含圆环、四段曲线路径、独立 Stroke/Outline、局部 Alpha Mask、Path Reveal、时间渐隐、图层叠加。验证小尺寸清晰度、图标锚点/尺寸、遮罩范围、透明序列输出。

**案例 B：手绘剑气 / 条带。** 至少包含 Bezier 中心线、两端收尖的 Width Profile、Ribbon2D、分面填充/笔触、Noise Deform、Transform/Alpha 时间曲线。验证更换中心线/宽度曲线后局部修改的稳定性、UV 连贯、自交诊断和可撤销修改。

**两案例必须共享** Path、Appearance、Transform、Mask、Animation、预览/保存/加载、Revision、AI 原子操作协议。出现大量复制的专用逻辑，应判定通用性设计失败；不能把两份独立 Shader 冒充可复用内核。

至少设计下列反例：开放路径填充、对不支持 UV 的元素使用 UV Modifier、无效路径/零宽线、Ribbon 自交、薄笔锋被描边吞没、Mask/父子引用循环、Alpha 污染、同一 seed/time 不一致、预览与导出时钟分离、旧 revision 覆盖人工新改动、未知字段丢失、恶意资源包路径穿越、Spine 输出伪装等效。

### R5｜最小实施顺序与 Gate

只设计、不授权实施。建议顺序：

- `F1-0`：Path2D / Stroke2D / Shape2D，几何与笔触单测及不同尺寸预览；
- `F1-1`：Ribbon2D / Width Profile / 基本变形；
- `F1-2`：Mask Alpha / Outline / UV / Blend；
- `F1-3`：Timeline / Revision / AI Adapter / 工程格式往返；
- `F1-4`：两个案例共享实现的整体验证；
- 后续独立立项：粒子/力场、复杂笔刷、性能优化与 Spine/Cocos 出口成熟化。

优先量化：结果确定性、引用/操作合法性、Alpha 正确性、锚点漂移、UI 64/128/256/512 尺寸可读性、预览/导出一致性、导入-人工修改-AI 再读取无损性。不得在没有实测数据时编造 FPS/显存性能预算或 `seamless:true`。

## 五、正式交付文件（本地草稿，不提交）

按照仓库现有文档结构，输出以下候选，文件名可在不冲突时使用：

1. `docs/F0_2D_HANDDRAWN_CAPABILITY_MATRIX_DRAFT.md` —— PSD 证据表、对象/操作分类、类型兼容矩阵、现有代码复用路径。
2. `docs/F0_2D_HANDDRAWN_DOMAIN_API_FORMAT_DRAFT.md` —— 数据模型、执行阶段、MCP/CLI/API、文件导入、Revision/事务、安全规则。
3. `docs/F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md` —— 两案例的最小组合图、正反例、分阶段 Gate、失败回退。
4. `docs/F0_2D_HANDDRAWN_GOVERNANCE_PROPOSAL.md` —— 逐条对照现有 `AGENTS.md`、架构合同的冲突及**最小必要**修订候选；标记 `OWNER_DECISION_REQUIRED`。
5. `docs/F0_2D_HANDDRAWN_REVIEW_HANDOFF.md` —— 实际 HEAD/Blob、证据层级、测试结果、未解决事项和独立复核入口。

不新增“第二套治理规范”。第 4 项只是待 Owner 裁定的正式治理文件**修订提案**。

## 六、独立复核 Gate（全部满足才能结束 F0）

| Gate | PASS 条件 | FAIL 示例 |
|---|---|---|
| G01 真源 | HEAD、规则、必要 Blob 和工作树身份明确 | 用聊天记忆代替代码 |
| G02 来源 | PSD 事实与设计推导分开，Codex 访问状态真实 | 未见 PSD 却声称看过 |
| G03 类型 | 基础对象、外观、操作、动画、合成的类型和输入输出明确 | 所有东西都定义成任意 Node |
| G04 顺序 | Modifier 阶段、Mask/Outline 例外明确且有反例 | 任意拖动顺序即可改变语义 |
| G05 复用 | 两案例共享基础核心，有可检验的复用判据 | 两份独立特效代码 |
| G06 AI-First | 原子接口、人工接管、冲突拒绝、可回滚方案完整 | MCP 只是浏览器点击包装 |
| G07 安全 | 文件/资源包导入及发布权限边界明确 | 导入脚本执行、静默覆盖母版 |
| G08 兼容 | 保留旧 Ribbon、FXJ v3、Cocos 2.4.11、Spine 3.8 S-A/S-B 的隔离和回归路径 | 声称 Shader 自动转 Spine |
| G09 治理 | 明确列出变更候选，不私自改 AGENTS 或架构合同 | 擅自改变治理真源 |
| G10 状态 | 设计/实施/测试/复核分开报告 | 用文档代替实测，宣布 F1 完成 |

**结论状态**：
- 完成设计且无阻塞：`F0_PLAN_READY_PENDING_INDEPENDENT_REVIEW`。
- 资料缺失但可继续：`F0_PLAN_READY_WITH_EVIDENCE_GAPS`，必须逐项标注。
- 严重冲突或无法建立合同：`F0_BLOCKED`，不得自发扩大授权。

此任务完成后，向 Owner 提交简要报告：真实 HEAD、文件路径和 Blob SHA、各 Gate 结论、执行/未执行测试、关键开放问题。**不提交、不推送、不启动 F1**。
