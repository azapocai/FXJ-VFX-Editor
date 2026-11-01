# FXJ-VFX-Editor — 工程执行规则

## 本仓库的唯一职责

开发《符仙纪》FXJ-001 专属的灵气特效制作、预览、配置保存、性能测试与资产导出工具。目标环境为 Windows/浏览器本地工作台和 Cocos Creator **2.4.11 + TypeScript** 的微信/抖音小游戏。禁止将 3.x Cocos 接口或 Spine 4.x 数据误当成兼容实现。

## 技术路线锁定

- 保留已认可的 16 条 Ribbon 流束、角色受光、Shader/粒子层、丹田及突破表现；迁移阶段不无理由重构核心渲染器。
- 资源出口必须保留：透明 PNG/Atlas、真实无缝序列帧候选、Spine 3.8 两条制作路线（A: 局部序列+Linked Mesh/Attachment; B: 导出纹理与运动数据在 Spine 重做）、实时渲染运行时。
- Spine 不是一键 Shader 转换器；序列、Linked Mesh、Spine Professional 功能、Cocos 2.4.11 导入都需要独立验证。
- 原始实时效果是视觉金标准；任何烘焙/重制不得在没有对比的情况下宣布等效。
- AI Skill 未来只通过安全、版本化的 CLI/API 操作编辑器；自动生成候选可以，禁止未经 Owner 审核自动覆盖已发布母版或游戏资源。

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
3. `main` 只接纳验收过的稳定版本。新功能、原始迁移和导出实验放独立 review 分支；没有实测不能取消 Draft。
4. 若原始 FXJ 源 PR #52/#53 还未合并，本仓库相应导入只能标 `MIGRATION_CANDIDATE`。不要同时在两仓库修改同一个编辑器源码。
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
