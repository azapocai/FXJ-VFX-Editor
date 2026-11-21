# F0-R3｜第二轮非作者复核交接

**状态 `F0_R3_INDEPENDENT_REVIEW_ACCEPTED`** · 2026-11-21 · `OWNER_DECISION_REQUIRED / F1_NOT_AUTHORIZED`

**项目** `azapocai/FXJ-VFX-Editor` · `READ_ONLY_AUDIT / PLAN_ONLY_DOCUMENTATION`

## 1. 真源与工作树

本次文档入库重新核验 GitHub `develop` 为 `22e885aed73c3b6d55ddad35ceca1bd9d4b8e213`，本地 `main` 与 GitHub `main` 同为 `38dae1e7fa13e5e31ad40cb19ef2f05a95084e8b`，本地工作树与索引干净。与原生产审计基线相比，入库前的 `develop` 只增加了原复核索引。下列记录为 R3 修订时使用的历史基线。入库权限以 [F0 复核索引](reviews/F0_2D_HANDDRAWN/README.md)记录的 Owner 定向授权为准。

- R3 开始前经 GitHub connector 重新读取 `develop`，实际 HEAD 为 `b45d1d971b632098301f242da87700a6d29c0e97`，与指定审核基线及本地 `origin/develop` 一致。[GitHub 提交](https://github.com/azapocai/FXJ-VFX-Editor/commit/b45d1d971b632098301f242da87700a6d29c0e97)
- R3 工作树起点为 `review/m0-import-fxj-vfx-20261101 @ 4158e58fe178f07459ba46e96565519202758b2f`，开始时工作树干净。该提交在 `develop` 基线上只加入 R2 五份交审文档及 `review/` 四份输入。读取复核会话的 `docs.zip`，五份交审文档原字节与此提交的 Git Blob 全部一致。R3 增量仅在工程/API、案例/Gate 和本交接三份草稿中，正式治理、基础分类文档、治理候选与两案例复用矩阵沿用 R2。
- R3 输入为 ChatGPT 同名报告的会话正文，第一轮整体裁定 `MODIFY`，P1-01 至 P1-03 为本次唯一修订项。会话名为「调整火焰效果 siunners?」。交审 `docs.zip` 的 SHA-256 为 `054dcb1e81e5ed97d10581eaf941417418df64dc5fedc76315362c318501c64e`。[仓库内 R2 独立复核结论](reviews/F0_2D_HANDDRAWN/R2_INDEPENDENT_REVIEW.md) · [原始复核会话](https://chatgpt.com/c/6af676cf-9e70-83ea-b509-095c150818dc)

### 核心审计文件 Git Blob SHA

可用 `git ls-tree b45d1d971b632098301f242da87700a6d29c0e97 -- <path>` 读取提交记录，或用 `git show <SHA>:<path>` 检查该版内容。以下均为提交的 Git Blob SHA-1；本地 CRLF checkout 在保留原字节测试与比较时要区分。

| 路径 | Blob SHA-1 |
|---|---|
| `AGENTS.md` | `4e0db363778e1b6834f717a73d7d4ce469b79329` |
| `docs/MODULAR_ARCHITECTURE.md` | `5c3f29b7f02394818692257aa00cca66094e2a1e` |
| `docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md` | `b2731b3d2ff6689f14eebd285a9ab316f694e92b` |
| `docs/RELEASE_GATES.md` | `3fd93bc839c7d71e2de06631117d217167ffb040` |
| `docs/SPINE_3_8_TWO_ROUTES.md` | `f81bcf12d538bd29de7b537d9202559057cf3cf4` |
| `docs/MIGRATION.md` | `7ed5da6a73fa33289b1569e8075f91bdb74603f1` |
| `docs/EXPORT_CONTRACT.md` | `8418b105c943e5e254677eb9620406e6678403f5` |
| `README.md` | `1f03a2e59d97494bf806eba11a8c6a771dcea657` |
| `docs/M1_01A_IMPLEMENTATION_AND_GATES.md` | `165ffeccfcdf13f633163fd96eac1fdb262d73f7` |
| `docs/UI_EDGE_FX_P0_AND_GATES.md` | `b5aafbf408b9a692990246f15283236d83a0a8a0` |
| `docs/UI_EDGE_FLAME_P2_SHADER_IMPLEMENTATION.md` | `9c36cbc68305a1c0573288103381db1c9e6839f9` |
| `src/core/effect-registry.mjs` | `aedcb82fd0a1aa176c2012ac39caa5e02d703248` |
| `src/core/parameter-schema.mjs` | `2909b2607ebce244ff64d76cf61bb54c35b3b29b` |
| `src/ui/parameter-panel-model.mjs` | `58dd75f7ab19b7f8c4e0503a81060b0d17d5e78b` |
| `src/effects/fxj-flow-ribbon/definition.mjs` | `992ae44348e01f02fda3265ca37df3c81b6c5394` |
| `src/effects/ui-outline-fx/definition.mjs` | `70bf548293c882ab2fccc6d24ac2358b6d051d5d` |
| `src/effects/ui-outline-fx/contours.mjs` | `ea0ad72f4ae2c1c9f2542dc5fba96bbc398edc1e` |
| `src/effects/ui-outline-fx/renderer.mjs` | `5cf808051a17275f766bbd214a57d63ce0c86b19` |
| `src/effects/ui-outline-fx/flame-renderer.mjs` | `bbbe2e2a7dfa71c7f204d490f21a3ff6dcb2051c` |
| `src/effects/ui-outline-fx/flame-shader.mjs` | `c9a694b7dbf985c9b9bc624d0da72a3c90714fd5` |
| `m1/src/UiLab.vue` | `c3cc2e783f12acb92518c48d2d8dd69b5db3e191` |
| `m1/src/App.vue` | `0df6b864cc17b2147ac8a42b7744da5f5e8868ee` |
| `m1/src/ui-edge/mask-loader.ts` | `c908755c72daf65ea35a9fad92d3e1fa1fef3c73` |
| `m1/src/core/profile-edit-history.ts` | `bef626349d24e1a8e15ea91364f7960edef91649` |
| `m1/src/model/legacy-profile.ts` | `8bf0593c21e7e38044ddb2f0bbc0b9edfe4ece9b` |
| `m1/src/adapter/legacy-iframe.ts` | `6587446c015f0322a65f1fb1072080dd8e1397f7` |
| `src/export/ui-edge-sequence.mjs` | `4b0318cd93450bf77678625032808328516edf38` |
| `src/export/zip-store.mjs` | `810ccf2a523fea871c236b6af5ca170caed289f5` |
| `workshop/renderer-v2.2.1.html` | `1c5373dcf537231192bc44b1ddca278f7e388490` |
| `workshop/vfx-bake-export.js` | `604fff72901e4289a0a9f8b9a85a4c0eefbf34df` |
| `workshop/profile-store.cjs` | `fca6819a2ff18937ab39ac12d7e83fee84a4b159` |

| 本地输入 | 原字节 SHA-256 |
|---|---|
| `review/TASK_FXJ_VFX_F0_2D_HANDDRAWN_AI_FIRST_PLAN_ONLY.md` | `5d49ad4a1ba57ceb5577cc24e7dfd6397971d377bed179505eae3bc7602fa39a` |
| `review/F0_2D_HANDDRAWN_VFX_FOUNDATION_SPEC_DRAFT.md` | `9764ff89f9946c513cf8b4b3519f782b0c6cfed63588319053884d88cef6d224` |
| `review/F0_VFX_GOVERNANCE_OWNER_DECISION_PROPOSAL.md` | `db1843bc761e70b0ccb98ec060933fd7f66bf467160585a45dc6851a885a6ef1` |
| `review/手绘练习.psd` | `b34fbacbff9a00aa88306184b7839ae3b5fb789d3c4078c4dea22006a0701f35` |

## 2. 证据、执行结果与限制

### 两份同名 PSD 各自的来源

| 来源 | 尺寸 / 字节数 | SHA-256 与核验层级 |
|---|---|---|
| Codex 工作树 `review/手绘练习.psd` | 6816×5122 / 85,979,840 | `b34fbacbff9a00aa88306184b7839ae3b5fb789d3c4078c4dea22006a0701f35`。R2 直接解码内嵌合成图，基础能力矩阵的独立观察取自此副本 |
| ChatGPT R2 复核会话上传附件 `手绘练习.psd` | 6816×5740 / 86,610,025 | `64d84aee10b78d0505436be3c30e0cfee8fb36aaa7e6bc7bedfb323713bbedf9`。ChatGPT 复核报告记录对该附件合成图的独立观察 |

R3 直接复核了两份原字节的 SHA-256 和 PSD 文件头（均为 `8BPS` v1、3 通道、8 位 RGB），确认来源分别对应上述记录。两份文件的具体画面差异、图层结构及其相互关系未核验。G02 保留第一轮 `PASS*` 及双来源边界。

### R2 运行记录与 R3 静态核对

| 层级 | 结果 | 可支持的结论 |
|---|---|---|
| R2 Node v22.23.3 工作树 | `node tests/ui-edge-core.cjs`、`node tests/ui-edge-flame.cjs`、`node workshop/test-bake-contract.cjs`、`node workshop/test-runtime.cjs` 均 exit 0。R3 `NOT_RUN` | 现有 Alpha 轮廓、参数、ZIP、P2 渲染调用、旧出口 hook 和 HTML host 行为。Flame 用 mock Canvas/WebGL，Bake 用源文本与 VM |
| R2 Node v22.23.3 M0 模块合同 | `node tests/module-contract.cjs` 在 Windows CRLF 工作树 exit 1，首项实际 `402d8e3a063c1f30163852fb4435838b41992774`，预期 `1c5373dcf537231192bc44b1ddca278f7e388490`。全部 8 项过滤后的工作树哈希与冻结值一致，以提交原字节隔离重跑 exit 0（8/8 + registry/schema/panel/status）。R3 `NOT_RUN` | Windows 直接 checkout FAIL 与 Blob 隔离复测 PASS 分开保留 |
| R3 静态核对 | 核对 R2 交审文件身份、三份草稿差异与互引、门槛编号、P09 材质和 P10 遮罩算例。未安装依赖、构建或启动服务 | 静态自检结果，实际 F1、受控无头 WebGL2、像素和工件交付仍为 `NOT_RUN` |
| 既有整套 Node/HTTP、构建、浏览器、真实 Windows GPU 与用户 profile、Cocos 2.4.11、Spine 3.8、微信/抖音 | R3 均 `NOT_RUN`。P2 历史 box/SwiftShader 结果仍见现行文档 | 目标端及实际性能各自待验收 |

复核可重现 M0 源码锁核对。先查 `git ls-files --eol`，再对每个冻结路径用 `git hash-object --path=<path> <path>`（不带 `-w`）。若需重跑原字节测试，以 `git cat-file blob <SHA>:<path>` 的二进制输出写入临时目录，按相同相对路径放 `tests/module-contract.cjs`、其定义的 8 项冻结输入及 5 个 ESM import，执行原测试脚本。该方式保留工作树、索引和用户配置。

## 3. 第一轮裁定与本次变更摘要

第一轮 `MODIFY` 中，G01、G03、G05、G07、G08、G10 为 `PASS`，G02、G09 为 `PASS*`（PSD 双来源、治理待 Owner 裁定），G04、G06 为 `NEEDS_CHANGES`。R3 为这两个 Gate 提交候选修复，第二轮独立裁定为 `ACCEPT`。

| 复核意见 | R3 变更 | 第二轮裁定建议检查点 |
|---|---|---|
| P1-01 · G04 | Domain §2 固定外观描述、单次材质求值、线性预乘合成，区分 Mask 供体正投和目标逆采，并明确组裁切顺序 | 案例 A/B 的附加对照、P09/P10、N17/N18。复算矩阵、UV 动画、P/A 及组重叠的预期值 |
| P1-02 · G06 | Domain §3 增加受控本地无头 WebGL2 作业。锁定输入、后端策略、成功工件与失败/取消处理 | P11、N19/N20。核查无已登记 GUI 会话即可冷启动、软件需显式允许、几何降级限预览、导出失败无部分工件 |
| P1-03 · G06 | 最小版本化 Domain Core、稳定 ID、原子命令、Revision、工作区与 CLI 提前到 F1-0。后续阶段复用并扩展该链路 | Domain §3 最小非 GUI 入口、案例 §5，P12、N11/N21。审查 F1-0 可独立验建/改/查和冲突拒绝，F1-3 增量与既有入口职责清晰 |

## 4. 交付与第二轮复核顺序

1. [工程与 API 草案](F0_2D_HANDDRAWN_DOMAIN_API_FORMAT_DRAFT.md) · 核对 P1-01 至 P1-03 的合同。
2. [案例与 Gate 草案](F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md) · 核对案例算例、失败处理与阶段依赖。
3. [基础能力矩阵草案](F0_2D_HANDDRAWN_CAPABILITY_MATRIX_DRAFT.md) 与[治理修订提案](F0_2D_HANDDRAWN_GOVERNANCE_PROPOSAL.md) · 作为 R2 已审输入。治理状态维持 `OWNER_DECISION_REQUIRED`。

请非作者复核人员以 GitHub `develop` 的本次文档入库提交为被审版本，以 `4158e58` 中的交审草稿为差异起点。原生产与治理审核基线为 `b45d1d9`，本次已复查其与入库前 `develop` 的差异。对 P1-01、P1-02、P1-03 分别给出关闭或保留结论，复开 G04/G06，记录任何影响先前通过 Gate 的差异，最后给整体 `ACCEPT`、`MODIFY` 或 `REJECT`。独立复核与 Owner 的治理和实施授权分别记录。

当前交付为 `PLAN_ONLY` 草稿。本次入库统一了 Reveal 的字段写法 `startS/endS`，并静态核对文件引用、G01–G10 与 P1-01–P1-03 的映射、F1 阶段顺序、P09/P10 数值和两案例帧计划。执行器选型与 GPU 能力、A/B 实际像素、真实项目与设备验收仍待 F1 或既有专项 Gate，状态为 `NOT_RUN`。


## 5. 第二轮非作者独立复核结果

- 被审版本：GitHub `develop @ 3f5720ff06e392f0b98a00b4aeb23bc0c29f8a82`。
- 总体裁定：`ACCEPT`。这是 F0 设计合同的独立复核接受，不是 Owner 治理签收、F1 实施授权或运行时验收。
- P1-01：`CLOSED`；G04：`PASS`。材质求值、UV/分面坐标、Mask 正逆映射、父链/镜像/像素中心及组遮罩顺序均有明确合同和可复算夹具。
- P1-02：`CLOSED`；G06：`PASS`。无 GUI 渲染作业、固定快照、硬件/软件后端策略、几何降级边界、取消与失败清理均已定义。
- P1-03：`CLOSED`；G06：`PASS`。F1-0 已包含版本化 Domain Core、工作区、稳定 ID、原子命令、Revision 和本地 CLI；MCP/HTTP 适配器后续复用同一 Core。
- G01、G03、G05、G07、G08、G10 沿用第一轮 PASS；G02、G09 维持 PASS*。G02 的 PSD 双来源及视觉差异边界未在本轮重新解码；G09 治理修订仍待 Owner 裁定。
- 非阻断后续澄清：F1-2 前应在 renderer contract 明确不同输出尺寸/裁剪下的输出像素到 Stage 设计坐标映射，并扩展遮罩像素中心测试；F1-3 前应将 `import_project`、渲染 Job 查询/取消及工件读取列为明确版本化操作。当前正文已有相关行为描述，不构成本轮 P1 阻断。
- 本轮只做 GitHub 文档与规则静态复核。R3 Node、构建、浏览器、无头 WebGL2、Windows GPU、Cocos、Spine 和小游戏真机均未执行；F1 保持 `NOT_AUTHORIZED`。

正式报告：[R3 第二轮非作者独立复核报告](reviews/F0_2D_HANDDRAWN/R3_INDEPENDENT_REVIEW.md)。
