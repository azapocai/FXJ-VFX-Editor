# F0｜2D 手绘 AI-First VFX 独立复核索引

**状态：** `R3_SOURCE_PENDING_IN_REPOSITORY / F1_NOT_AUTHORIZED`  
**基线：** `develop @ b45d1d971b632098301f242da87700a6d29c0e97`（R3 文档入库后以新 HEAD 再核验）  
**性质：** 审查材料索引；不修改产品治理、实施授权或发布 Gate。

## 文档入口

F0-R3 的三份规划草稿由 Codex 在 Windows 本地生成。此前 PLAN_ONLY 合同禁止提交，故远端仓库目前没有 R3 原文。Owner 现要求改为**仓库文档直接交接**，不再反复通过聊天下载和上传 ZIP。

建议保留原有正式草稿路径，文档入库后以 GitHub 内容为复核真源：

- `docs/F0_2D_HANDDRAWN_DOMAIN_API_FORMAT_DRAFT.md` — G04 材质/UV/Mask 与 G06 无 GUI 服务
- `docs/F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md` — F1-0 顺序、两案例和反例/Gate
- `docs/F0_2D_HANDDRAWN_REVIEW_HANDOFF.md` — R3 差异摘要、复核入口和证据

其余两份 R2 草稿如未改变，不必为第二轮复核重复提交；可在交接中给出其内容身份（Blob/SHA-256）。

## R3 第二轮独立复核范围

- **P1-01 / G04：** 单次材质求值、UV 变换执行阶段、Mask 正投/逆采、父链/镜像/像素中心反例。
- **P1-02 / G06：** 无人工 GUI 的预览和烘焙服务合同、硬件/软件后端、失败降级、导出原子性和回滚。
- **P1-03 / G06：** F1-0 最小版本化 Domain Core、稳定 ID、Revision、原子命令和 CLI 入口，防止先建 GUI 私有逻辑。
- **交叉检查：** Domain API、案例/Gate 与交接文档相互一致；保留 PSD 两份来源身份差异，不无依据宣称图像完全一致。

以上属于**待审核项目**，不表示已经独立验收通过。

## 入库和复核边界

1. Codex 先重新核验当前 `develop` HEAD，并检查本地受跟踪文件、索引和未跟踪文件。
2. **仅提交 R3 规划 Markdown**；不提交 PSD、用户私有文件、生产代码或正式治理文档。
3. 推送 `develop` 后提供 Commit SHA 和文件列表，作为独立复核入口。
4. ChatGPT 直接读取 GitHub 对应提交中的三份 R3 原文，在本目录增补独立复核报告，例如 `R3_INDEPENDENT_REVIEW.md`，并附被审 Commit SHA。
5. 审核状态严格区分 `ACCEPT`、`MODIFY`、`NOT_EXECUTED`；F1 必须另行取得 Owner 实施授权。

**特别说明：** 本索引本身不是对 R3 草稿的读取或复核结论。