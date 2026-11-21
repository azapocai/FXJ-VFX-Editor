# F0｜现行治理合同最小修订提案

`OWNER_DECISION_REQUIRED / NOT_APPLIED / F1_NOT_AUTHORIZED` · 2026-11-21 · `develop@b45d1d971b632098301f242da87700a6d29c0e97`

对象为现行 [AGENTS.md](../AGENTS.md) 和[模块化架构合同](MODULAR_ARCHITECTURE.md)的具体条款。用户确认的设计方向为 2D-First、AI-First、人工可接管、优先处理手绘 UI 与技能特效。写入正式范围与动工均须单独授权。包内 [Owner 决策提案](../review/F0_VFX_GOVERNANCE_OWNER_DECISION_PROPOSAL.md)作为输入，以下为按本次审计收敛的待批改动。

## 逐条对照

| 位置 | 当前生效文字或含义 | 判定 | 最小候选变更 |
|---|---|---|---|
| `AGENTS.md` 开头「本仓库的唯一职责」 | 围绕《符仙纪》FXJ-001 需要的 2D 特效和目标环境 | 职责冲突。通用基础能力与跨工程使用需要正式纳入范围 | 以 A1 替换职责标题及职责段，保留原有目标版本和运行环境要求 |
| `AGENTS.md`「技术路线锁定」AI Skill 条目 | 安全、版本化 CLI/API；发布和覆盖由 Owner 控制 | 可兼容。需明确首要任务是原子编辑，GUI 和 MCP 使用同一个业务入口 | 以 A2 替换该条，保留原发布权限 |
| `AGENTS.md`「模块化开发硬约束」首条及末条 | 每种特效的独立 `typeId`、版本、Schema、渲染适配器与出口；通用 DAG 须另获审批 | 约束针对 Effect Plugin，缺共享基础元素所有权 | 在首条后加 A3；既有效果插件、DAG 限制及大文件拆分要求继续适用 |
| `MODULAR_ARCHITECTURE.md` `TARGET` | 先稳定 FXJ-001，再逐步支持不同 2D 特效类型；通用节点式特效引擎受到限制 | 需要明确通用类型化组合基础与节点编辑器的边界 | 用 M1 文本调整 TARGET。维持旧视效金标准和兼容提取策略 |
| `MODULAR_ARCHITECTURE.md`「模块隔离规则」1、2、3、4 | 效果插件、Schema 面板、独立状态与统一 `renderAt/snapshot/restore` | 原约束可延伸。共享原子命令、工作区与统一采样归属需明确 | 在隔离规则后追加 M2 小段。目标目录树可等授权实施后按真实代码补证据 |
| `MODULAR_ARCHITECTURE.md`「模块隔离规则」5、6 和 `AGENTS.md`「安全与隔离」 | 导出、v3 profile、发布写入隔离；正式资源需要 Owner 签收 | 能兼容。格式新增只需明确独立工作区，不需要放松写入规则 | M2 补一句工程与 v3 不混存。原条款继续适用 |
| ADR-001、`RELEASE_GATES`、`SPINE_3_8_TWO_ROUTES` | 浏览器优先、桌面延期；旧 FXJ 真源；真实 Cocos 2.4.11 和 Spine 3.8 S-A/S-B 各有 Gate | 无治理冲突 | 本提案无需改这些文件。现有条件独立适用 |

## 拟替换或追加的原文候选

### A1 · AGENTS 的项目职责

> 本仓库建设面向 AI 原子创作、人工可接管的 2D VFX 编辑及资产生产工具，优先覆盖 UI、技能和可编辑手绘特效。支持基础形态、外观、局部形变、时序、分层合成、预览、保存及受控导出。《符仙纪》FXJ-001 是首个正式生产与回归场景。目标仍为 Windows 浏览器本地工作台及 Cocos Creator 2.4.11 + TypeScript 的微信/抖音小游戏。允许局部 XY+UV、二维投影形变和分区明暗。真实 3D 场景/资产系统另行立项。

### A2 · AGENTS 的 AI 能力与发布边界

> AI 通过安全、版本化的原子 Domain API 创建、组合、预览、修改及导出草稿。GUI、MCP、CLI 与 HTTP 作为同一 Domain Core 的调用面，遵守相同 Schema、权限、预期 revision、冲突拒绝与回退合同。人工可以导入草稿、局部编辑并交回 AI。正式资产发布、覆盖已发布母版或游戏资源、权限扩大均需 Owner 单独授权。

### A3 · AGENTS 的共享基础能力与插件

> 共享的 2D 路径、图元、外观、操作、动画及合成定义有各自模块所有权、版本化类型与可测试依赖。Effect Plugin 继续以独立 typeId、Schema、适配器和出口接入，通过公开合同复用能力。编辑器使用有限类型的组合、图层、Inspector 与时间轴。通用 DAG/node editor 维持单独审批。

### M1 · 模块化架构合同的 TARGET

> 以 FXJ-001 作为首个正式兼容与回归场景，分阶段建立跨特效类型共用的可编辑二维形态、外观、操作、时间与合成能力。组合使用有类型的对象与固定执行阶段。通用节点式编辑器和真正的 3D 编辑器维持独立立项。

### M2 · 模块化架构合同的职责补充

> Domain Core 负责文档、Schema、引用校验、原子操作、修订与时间采样。几何、材质和合成在独立 renderer 阶段处理，以显式时刻消费 Core 快照。AI/GUI 适配层调用同一 Core，渲染和导出通过受控能力请求工作区服务。Effect Plugin 只通过公开合同复用这些阶段。新工程使用独立格式、资产与存储区域，FXJ v3 继续使用其现行校验、备份和兼容入口。

## Owner 裁定条件

1. ChatGPT 独立复核裁定类型、阶段、复用、人工接管、兼容与证据缺口，必要时提出精确修改项。
2. Owner 对 A1–A3、M1–M2 逐项签收或修订，明确是否允许正式文件落盘、何时更新对应状态。现有 README、历史实施记录、项目状态均无本轮改动请求。
3. 正式治理如获批，继续通过项目 `develop` 和既有 Draft PR/独立复核流程。批准治理文案和批准 F1 分别记录。

继续适用的发布/隔离合同见 [AGENTS.md](../AGENTS.md)、[ADR-001](ADR-001_EDITOR_TECH_STACK_2026-11-11.md) 和[旧出口合同](EXPORT_CONTRACT.md)。
