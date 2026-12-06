# FXJ-VFX-Editor｜2D AI-First 通用编辑器方向治理冲突与 Owner 裁定候选

- **状态**：`GOVERNANCE_CHANGE_PROPOSAL / OWNER_APPROVED / APPLIED / F1_NOT_AUTHORIZED`
- **审查基线**：`develop @ 7f08c7d2462e6ff8f83049a5c4310c4a3d737e27`
- **治理应用提交**：`8dfd9268f8e9c95833a1692ee4f32d893fefb338`
- **权威入口**：`AGENTS.md`、`docs/MODULAR_ARCHITECTURE.md`、`docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md`、`docs/SPINE_3_8_TWO_ROUTES.md`
- **说明**：Owner 于 2026-11-24 批准 A1–A3、M1–M2，并授权更新正式治理文件。本文件保留审批依据；正式规则已应用于 `develop`，待 Draft PR 独立复核后进入 `main`。F1-0 及后续实施仍未授权。

## 一、具体冲突

| 真源 | 现行约束 | 与新方向的关系 | 建议 |
|---|---|---|---|
| `AGENTS.md` 开头“本仓库的唯一职责” | 限于《符仙纪》所需的灵气、UI 边缘 2D 特效 | 与跨项目通用 2D VFX 基础库不完全一致 | 改为通用生产工具，FXJ 仍是第一验收场景 |
| `docs/MODULAR_ARCHITECTURE.md` TARGET | “先稳定 FXJ-001，再逐步支持不同 2D 特效类型。不是立即开发一个通用节点式特效引擎。” | 新方向需要基础 Shape/Appearance/Modifier 的复用内核；**但并不要求节点图编辑器** | 保留不提前开发 DAG 的限制；明确允许组合式非节点图内核 |
| `AGENTS.md` 模块化约束 | 每新增一种特效要独立 `typeId`、Schema、适配器 | 不覆盖通用基础元素及 modifier 应有的模块化类型系统 | 在不废弃 Effect Plugin 的前提下，增设共享基础能力层 |
| `AGENTS.md` AI Skill | 未来仅通过安全、版本化 CLI/API 操作 | 与 AI-First 一致但入口描述不完整 | 扩展为 Domain API 同时支撑 MCP、CLI、HTTP、GUI |
| `ADR-001` 与 Spine 合同 | 浏览器优先；Cocos Creator 2.4.11、Spine 3.8；旧 Ribbon 为视觉真源 | 与新方向一致，**无须推翻** | 原样保留，并单独做目标端 Gate |

## 二、Owner 已批准的最小修订范围

**拟调整项目职责**：

> 本仓库建设面向 AI Agent 主导、人工可接管的通用 2D VFX 创作与生产编辑器，优先覆盖 UI 与技能特效及可编辑手绘形态。《符仙纪》FXJ-001 是首个正式垂直生产与回归场景，但不限定底层功能只能用于 FXJ。核心以基础形状、笔迹、外观、可组合操作、动画、图层合成及安全导出为基础，不以一次性生成完整特效作为主要编辑模式。

**拟补充 2D 边界**：

> 不建设通用 3D 场景或模型引擎。允许 XY+UV 二维网格、假透视、带状面及二维曲面变形，以表达具有立体观感的手绘 VFX。

**拟补充 AI / 人工接口**：

> GUI、MCP、CLI、HTTP 仅为同一 Domain Core 的调用适配层。AI 通过版本化原子操作创建、修改、组合、预览与导出草稿；人工可导入后局部微调、保存并重新交给 AI。对正式资源的发布、覆盖、治理修改及权限扩大仍需 Owner 授权。

**拟补充基础能力扩展的治理要求**：

> 新建共享的 Shape、Appearance、Modifier、Animation、Composition 层，遵守类型约束、可检查的执行顺序、确定性输出和安全导入。Effect Plugin 保留，但不得将通用能力重复硬编码到各独立特效。未经批准不得新增通用 DAG / node editor。

## 三、必须继续保留的硬约束

- 已认可的 FXJ Ribbon、受光、Shader、v3 存档与本地发布配置不得自动覆盖或重写。
- 浏览器版 + TypeScript/WebGL2 + 受约束的本地 Node 服务；不自动启动 Tauri/Electron/Qt。
- Cocos Creator 2.4.11、微信/抖音小游戏与 Spine 3.8 S-A/S-B 双出口单独验证。
- 保留透明 PNG/Atlas、锚点与循环真实性 Gate；无证据不得标 `seamless:true`。
- GitHub `develop` 为长期研发分支；`main` 仅吸收 Owner 已验收成果。
- 不引入未经许可的素材、脚本、外部代码，也不执行 AI 生成工程中的任意代码。

## 四、Owner 裁定结果

1. **项目职责 A1**：**已批准**。仓库定位为跨项目通用 2D VFX 创作与资产生产工具，FXJ-001 为首个正式生产与回归场景。
2. **共享能力 A3 / 架构 M1**：**已批准**。采用 Path / Shape / Stroke、Appearance / Modifier / Animation / Composition 等共享类型化能力；Effect Plugin 保留公开合同；不默认建设通用 DAG / Node Editor。
3. **2D 边界**：**已批准**。允许 XY+UV、带状面、二维投影/假透视和二维曲面形变；真实 3D 场景/模型系统另行立项。
4. **AI 与人工协作 A2 / 职责 M2**：**已批准**。GUI、MCP、CLI、HTTP 共用同一 Domain Core；保留原子命令、Revision、冲突、幂等、回退和 Owner 发布授权边界。
5. **治理文件落盘授权**：**已批准并执行**。`AGENTS.md` 与 `docs/MODULAR_ARCHITECTURE.md` 已在 `develop@8dfd9268f8e9c95833a1692ee4f32d893fefb338` 更新；进入 `main` 前仍须 Draft PR 独立复核。
6. **F1 实施授权**：**未批准 / NOT_AUTHORIZED**。F1-0 必须另行申请，不因治理规则更新自动启动。

**当前后续流程**：完成治理文件静态核验 → Draft PR → 独立复核 → Owner 决定是否合并。F1-0 继续等待单独授权。
