# FXJ-VFX-Editor

《符仙纪》（FXJ-001）专属灵气 VFX 制作与资产导出工具。独立 Git 仓库，目标为 **Cocos Creator 2.4.11 + TypeScript**、微信/抖音小游戏。

## 当前状态

**BOOTSTRAP / MIGRATION REVIEW，非生产可用发布。**

原版编辑器来自 `azapocai/Gamedesign` 的 `projects/FXJ-001/prototype/html/vfx/`。
正在导入的源代码候选包含：
- 主线已集成的 WebGL2 Ribbon 编辑器、16 条灵气流束、粒子、时间轴和游戏桥接；
- Draft PR #53 的 P0 配置保护/校验/隐藏画布性能修复；
- Draft PR #52 的透明 PNG、Cocos 2.4 Atlas 导出。

**来源 PR 仍未在 Gamedesign 主线验收合并。** 新仓库的迁移工作先在独立审核分支进行。

### 严格边界

- 不从头重做已认可的灵气视觉，不自动用默认 v3 配置替换本地调好的参数。
- 正式无缝循环烘焙尚未实现；Spine 3.8 两条制作路线只是待验证方案。
- 未完成真实 WebGL2/Cocos 2.4.11/微信小游戏验收前，不宣布 production-ready。
- FXJ 游戏玩法、存档和生产资源仍由原游戏项目独立维护。

后续参考迁移审核分支里的 `AGENTS.md`、`docs/MIGRATION.md` 和 `docs/SPINE_3_8_TWO_ROUTES.md`。

