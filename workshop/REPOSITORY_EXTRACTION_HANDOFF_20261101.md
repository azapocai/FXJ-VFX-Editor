# FXJ-VFX-Editor｜从 Gamedesign 独立迁移的工程交接（2026-11-01）

STATUS: APPROVED_DIRECTION / IMPLEMENTATION_PENDING
OWNER DECISION: 将现有 FXJ 专属编辑器单独建库；先保留稳定视觉母版、修复 P0、验证导出基线；不创建通用 VFX 引擎或节点系统。
SOURCE_REPOSITORY: azapocai/Gamedesign
SOURCE_MAIN_AT_REVIEW: bf236c7bb9212763e9732b7c64d7c62fd5a99c1e
BASE_DIR: projects/FXJ-001/prototype/html/vfx/
P0_REVIEW: PR #53, review/project-FXJ-001-vfx-p0-stability-20261101 @ 3683b0ba35b27f9978c708652fc33e03ec8081b6 (at initial handoff, see PR for newer SHA)
BAKE_REVIEW: PR #52, review/project-FXJ-001-vfx-sequence-atlas-export-20261101 @ f4a8865cf1917b7a814a00721f9b570516b9bced
OWNER_LOCAL_PROFILES: NEVER SEEN / NOT BACKED UP BY REMOTE AGENT
MAIN_INTEGRATION: NOT DONE; two Draft PRs remain unmerged at this writing
SPEC_BOUNDARY: 仅制定独立项目迁移和资产交付路线；不代表 Seamless、Spine 工程已实现。

## 0. 一句话交接

**FXJ-VFX-Editor 是《符仙纪》专属视觉制作工具；独立的工程真源负责编辑、预览、参数和资产出口，FXJ 游戏仓库只接收已发布、带版本的资源与少量游戏状态桥接。**

这不等于把整个编辑器改造成 Agent Skill。编辑器是执行工具；后续 Skill 调用参数、预览、验证、导出命令，不越过人工确认直接发布。

## 1. 旧 FXJ 中已经实现 / 等待验证 / 不应留在旧仓库继续扩展

| 内容 | 仓库状态 | 后续负责人 |
|---|---|---|
| Ribbon v2.2.1 编辑器、16 条可编辑流束、逐条材质、时间轴 | main 已集成 | 新仓库继承 |
| 游戏侧运行时、接口、效果叠层 | main 已集成，WebGL2 视觉仍未独立实测 | FXJ 游戏继续维护适配器 |
| 草稿/发布和性能工具 | main 已集成 | 新仓库继承 |
| 可靠配置校验、发布前本地备份、非播放态停止重复 Canvas 复制 | PR #53 Draft | 旧 FXJ 的最后 P0 验证后合并；新仓库吸收已验证版本 |
| PNG 序列帧、透明层、Atlas .plist、manifest | PR #52 Draft | 先审核和合并基础功能，再迁入新仓库 |
| 挂机真正的有限时间无缝周期 | 尚未实现 | 新仓库 A0/A1 |
| Spine 3.8 方案 A/B、性能真机测量、Agent Skill | 尚未实现 | 新仓库独立迭代 |

**不要把 PR #52 已能导出固定时间截段理解成无缝挂机。** 原版实时 VFX 是视觉金标准。

## 2. 两条 Spine 3.8 路线均保留（Owner 明确要求）

### S-A：局部短序列 + Linked Mesh / Attachment 时间轴

编辑器只选**一条**代表性灵气流束，烘焙透明、相同裁剪框/锚点的短序列（PoC 8–16 帧），在 Spine 3.8 中使用附件切换，同时通过 Mesh 或骨骼做整体位移与形变；可使用 Linked Mesh 共用变形结构和可选继承 Deform 时间轴。Spine 3.8 不提供 4.1 的 Sequence Attachment，不使用 4.x 格式冒充兼容。评估：亮芯/雾丝的原版画质保留、帧切换稳定性、UV/Alpha 接缝、纹理页数、CPU/GPU。

### S-B：分层提取原始视觉素材 + Spine 重新制作

编辑器从**已调好的特效**提取/烘焙雾丝、柔光飘带、亮芯、遮罩等透明贴图；同时输出路径控制点、宽度、深度、锚点、速度、相位、透明渐变/参考时间轴及视频或 PNG 对照。Spine 3.8 使用网格骨骼、贴图和时间轴重新制作可复用的流束循环。程序化 Bloom、噪声、粒子与人物受光不保证完整还原；不能声称零编辑自动生成 Spine 可用工程。评估：制作时间、视觉保真、显存、批次、长期挂机稳定性。

两个方案使用**同一条流束、同一角色与场景、同一目标机**对比；仅在合法 Spine Professional 功能许可和 Creator 2.4.11 真机测试条件下最终选型。没有性能数据不锁定胜者。

## 3. 独立仓库建议

建议由 Owner 在 GitHub 创建 **private 空仓库**：`FXJ-VFX-Editor`，不必现在建立 README/.gitignore（后续通过新项目初始化一次性纳入）。新仓库不从现有 Gamedesign Git 历史整体 fork，也不搬走 FXJ 当前玩法、设计规范、NPC、经济或 9MB 整页 Demo。

建议模块布局（**目标结构，不是已创建目录**）：

```text
FXJ-VFX-Editor/
  AGENTS.md                     # 开发/真源/安全规则，严禁未经审核自动发布
  README.md
  package.json                  # Node 工作台和回归测试
  src/
    editor/                     # 原编辑器 UI + 16 路 Ribbon（迁移时先逐字节对齐）
    renderer/                   # WebGL2 Renderer, Bloom, deterministic bake hooks
    profiles/                   # v3 校验/版本备份/预设
    export/                     # PNG / Atlas / manifest / 未来 Seamless
    runtime/                    # 可被 FXJ 构建消费的版本化浏览器运行时
  tools/                        # 本地服务、构建、手动配置备份
  presets/
    FXJ-001/approved.v3.json    # Owner 确认后才提交，不能从默认值伪造
  integrations/
    html/                       # FXJ HTML Demo 消费示例，不引入完整游戏源码
    cocos-creator-2.4.11/       # cc.SpriteFrame 与 sp.Skeleton 3.8 真实适配
  tests/                        # Node 基线、浏览器 WebGL2、出口格式/质量
  docs/
    MIGRATION.md
    EXPORT_CONTRACT.md
    SPINE_3_8_TWO_ROUTES.md
    PERF_ACCEPTANCE.md
```

### 迁移必须分两个提交窗口

- **M0：无行为改变的源代码迁移**：从已批准的两个 PR 整合结果拿到明确 SHA，复制编辑器源码、工作台、参数校验器、导出器及测试到独立仓库。先在临时兼容目录保持原相对路径及打包方式，运行同等测试并对比 WebGL2 画面。此时**FXJ 游戏本身仍按原运行时播放**，避免中途双源写入。
- **M1：唯一编辑器真源切换**：独立仓库打出明确版本，如 `fxj-vfx-editor-v0.1.0`；构建产物包含渲染运行时/配置、manifest（source commit、schema、asset hash、目标引擎、性能档）。FXJ 的工具编辑源码停止维护，仅留游戏状态适配、发布产物固定版本引入说明。不要用 unpinned main 自动拉取。
- **M2：正式资产出口**：透明 PNG/Atlas + 无限实时 fallback；补充真周期序列、Spine 制作素材包（S-A 和 S-B 均保留）、统一层/锚点/循环/版本校验；通过目标手机测试才允许宣布生产可用。

## 4. 最小输出契约

```text
FXJ game states (qi / refine / cycle / stopped, breakthrough result)
    ↓  only read; never mutate gameplay values
FXJ visual adapter (placed in Gamedesign, Cocos 2.4.11 TS when ported)
    ↓
versioned artifact from FXJ-VFX-Editor
    ├─ realtime runtime (HTML/Shader)
    ├─ baked sequence + Cocos 2.4 atlas / manifest
    └─ Spine 3.8 authoring pack (A sequence+Linked Mesh / B asset+motion data)
```

- Layer keys: behind / front / core / actorlight; actorlight needs current character Alpha; not reusable as generic asset across changed characters.
- Asset metadata: assetId, sourceConfigHash, editorVersion, fxjAdapterVersion, layer, stageAnchor, fps, duration, loopPolicy, verifiedSeam, texturePages, runtimeType, fallbackId.
- Original profile v3 remains immutable during baking; all temporary state restored in finally; rejected or cancelled outputs must not replace the approved version.
- No output should claim `seamless:true` without quantitative seam check and Owner visual acceptance.
- No Spine 4.x exported data in FXJ 2.4.11 target.

## 5. Owner 局部验证与可开新仓库的判断

**可以现在创建独立仓库的空工程壳和迁移计划，不必等待 P0/P52 完成实际 WebGL2 验收。** 但不可把 PR #52/#53 的 unverified HEAD 当作已正式发布版本，也不要在旧 FXJ 与新仓库两个位置同时编辑同一功能。

旧仓库需要在最后验证与合并前满足：

1. 从**真正包含调参文件**的本地 FXJ worktree 运行 `backup-local-config.cjs`（必要时传第二 worktree 的实际 vfx 路径），确认备份存在和 manifest SHA256；GitHub 无法读取本地未提交文件。
2. 在隔离的 P0 和导出分支上实际运行 `test-workflow.cjs`、`test-runtime.cjs`、`test-build.cjs`、`test-bake-contract.cjs`。当前通用 GitHub Repository Validation workflow 成功**不等于**这些专项测试都曾运行。
3. Chrome/Edge 本地 WebGL2：/editor 原参数重载、保存/发布无损、/game 视觉对照、/perf OFF/5/8/12/16、导出 PNG/Atlas + Cocos 2.4.11 SpriteFrame 导入验证。
4. 两 PR 主线集成：先 P0，再对齐 PR #52 的最新 main，复跑两套测试；如存在冲突必须先解，再经过 Owner 审核正常合并。不可自动快进 Owner 当前本机工作树。
5. 在新仓库完成复测之后才宣布编辑器真源迁移关闭。Gamedesign 可留历史文件但标注 READ_ONLY/LEGACY，禁止把新修复写回旧编辑器树。

## 6. 新仓库创建后给 Agent 的第一条指令

> 当前唯一工作目标是建立 private `azapocai/FXJ-VFX-Editor` 独立工程，迁移 `Gamedesign` 中 FXJ 已验收的 VFX 编辑器及资产导出代码。先读取新仓库 `AGENTS.md` 与本交接文件；确认 PR #52/#53 的实际集成 SHA 与用户本地参数备份，分离游戏适配器和编辑器唯一真源。不要从头重写 Ribbon，不新增通用特效类别，不改 FXJ 游戏玩法；保留原版作为视觉金标准，保留 Spine 3.8 S-A（序列+Linked Mesh）和 S-B（贴图+路径重建）两套独立验证路线。先达到 M0 无行为差异，再实现无限挂机无缝烘焙和真实 Cocos 资源验收。所有未实测的功能标记 UNVERIFIED。
