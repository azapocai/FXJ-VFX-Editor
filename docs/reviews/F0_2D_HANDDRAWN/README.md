# F0｜2D 手绘 AI-First VFX 独立复核索引

**状态** `F0_R3_INDEPENDENT_REVIEW_ACCEPTED / OWNER_GOVERNANCE_APPROVED / GOVERNANCE_APPLIED` · 2026-11-24 · `F1_NOT_AUTHORIZED`

## 本轮被审材料

以 GitHub `develop` 上本次文档入库提交为被审版本。复核报告记录被审提交的完整 SHA。

- [Domain API、数据格式与求值合同](../../F0_2D_HANDDRAWN_DOMAIN_API_FORMAT_DRAFT.md)
- [案例、反例与验收 Gate](../../F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md)
- [R3 Review Handoff 与证据记录](../../F0_2D_HANDDRAWN_REVIEW_HANDOFF.md)
- [R2 基础能力矩阵](../../F0_2D_HANDDRAWN_CAPABILITY_MATRIX_DRAFT.md)与 [治理修订提案及 Owner 裁定记录](../../F0_2D_HANDDRAWN_GOVERNANCE_PROPOSAL.md)。能力矩阵沿用 R2；治理提案已于 2026-11-24 获 Owner 批准并应用。
- 历史输入包括 [PLAN_ONLY 任务合同](../../../review/TASK_FXJ_VFX_F0_2D_HANDDRAWN_AI_FIRST_PLAN_ONLY.md)、[F0 基础规范](../../../review/F0_2D_HANDDRAWN_VFX_FOUNDATION_SPEC_DRAFT.md)和 [Owner 治理决策记录](../../../review/F0_VFX_GOVERNANCE_OWNER_DECISION_PROPOSAL.md)。前两份文件随 R2 原文保存；Owner 治理决策文件已于 2026-11-24 更新为批准结果，其 R2 原文固定保存在 [R2 原始决策快照](https://github.com/azapocai/FXJ-VFX-Editor/blob/4158e58fe178f07459ba46e96565519202758b2f/review/F0_VFX_GOVERNANCE_OWNER_DECISION_PROPOSAL.md)。当前候选接口和实施顺序以 R3 的 Domain API 与案例/Gate 为准。
- [R2 独立复核结论](R2_INDEPENDENT_REVIEW.md)记录第一轮 `MODIFY`、G01–G10 裁定和三项 P1 要求。PSD 两份来源的完整哈希和各自的核验范围见 R3 Handoff。

## 版本记录与入库范围

- 入库前通过 GitHub 核验 `develop` 为 [`22e885a`](https://github.com/azapocai/FXJ-VFX-Editor/commit/22e885aed73c3b6d55ddad35ceca1bd9d4b8e213)，原生产与治理审核基线为 [`b45d1d9`](https://github.com/azapocai/FXJ-VFX-Editor/commit/b45d1d971b632098301f242da87700a6d29c0e97)。两者之间的唯一变化为原复核索引。
- 修订历史见 [R2 交审快照](https://github.com/azapocai/FXJ-VFX-Editor/commit/4158e58fe178f07459ba46e96565519202758b2f)和 [R3 草稿修订](https://github.com/azapocai/FXJ-VFX-Editor/commit/ca0991cb48421c53247ded9dc0c1ac03043b7db2)。本次将这些提交中的规划 Markdown 纳入 `develop`，保留原路径和证据。同步更新了交接状态，并统一 Reveal 字段写法。
- 2026-11-21 Owner 的定向授权覆盖 F0 规划文档入库。2026-11-24 Owner 进一步批准 A1–A3、M1–M2，并授权正式治理文件更新；`AGENTS.md` 与 [模块化架构合同](../../MODULAR_ARCHITECTURE.md)已在 `develop@8dfd9268f8e9c95833a1692ee4f32d893fefb338` 应用。治理变更进入 `main` 前仍须 Draft PR 独立复核。F1-0 及后续实施仍未授权。生效约束见 [AGENTS.md](../../../AGENTS.md) 和[发布 Gate](../../RELEASE_GATES.md)。

## 第二轮独立复核

| 复核项 | 核对范围 |
| --- | --- |
| P1-01 · G04 | 单次材质求值、UV 执行阶段、遮罩正投与逆采、父链/镜像/像素中心和组遮罩反例 |
| P1-02 · G06 | 无 GUI 的预览与烘焙合同、后端策略、失败降级、工件提交与取消 |
| P1-03 · G06 | F1-0 的最小版本化 Domain Core、稳定 ID、Revision、原子命令与 CLI |
| 证据与边界 | 三份 R3 草稿一致性、PSD 双来源记录、第一轮已审 Gate 是否受影响及 F1 授权状态 |

**第二轮结论：`ACCEPT`。** P1-01、P1-02、P1-03 关闭；G04、G06 通过。复核范围为 PLAN_ONLY 设计合同，不代表 F1 功能已实现或运行时验收通过，也不构成 Owner 的治理或实施授权。

- [R3 第二轮非作者独立复核报告](R3_INDEPENDENT_REVIEW.md)
- A1–A3、M1–M2 治理修订已获 Owner 批准并应用于 `develop`；F1-0 仍未授权。
