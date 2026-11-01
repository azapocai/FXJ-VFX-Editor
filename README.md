# FXJ-VFX-Editor

FXJ-001《符仙纪》专属灵气特效编辑器；独立于 `azapocai/Gamedesign` 的工具工程，服务 Cocos Creator **2.4.11 + TypeScript** 和小游戏资产制作。

## 当前状态

**M0 / 迁移候选，尚未验收发布。** 代码在 `review/m0-import-fxj-vfx-20261101`，原 Gamedesign 的 [PR #53](https://github.com/azapocai/Gamedesign/pull/53)（P0）与 [PR #52](https://github.com/azapocai/Gamedesign/pull/52)（资产导出）在迁移时均为 Draft。原始 Ribbon 渲染器保持来源版本，不重做美术。

## 本地运行（Node 18+）

```powershell
npm test
npm start
```

- [编辑器](http://127.0.0.1:8787/editor)：Ribbon 编辑与 PNG / Atlas 导出
- [独立调试页](http://127.0.0.1:8787/game)：**NOT FXJ GAME**，只用于测试视觉桥接
- [性能页面](http://127.0.0.1:8787/perf)：原本的性能比较工具
- [A0 周期化单流束实验](http://127.0.0.1:8787/a0)：只读本地路径，在 Canvas2D 原理样机中生成 4s×15fps 的闭环接缝诊断；**不是原版 Shader 画质**

也可双击 `workshop/START_VFX_WORKSHOP.cmd`。默认运行时不需要完整 FXJ 游戏。

将 `FXJ_GAME_HTML` 环境变量设置为实际 FXJ HTML 构建文件的绝对路径，可在 `/game` 查看真实游戏画面；本工具不会修改源游戏文件。

## 资源与代码边界

```text
workshop/                       原版 Ribbon 编辑器 / Server / 发布与导出器
integrations/html/              独立预览夹具与实际 FXJ 接入边界
integrations/cocos-creator-2.4.11/  PNG/Atlas 播放示例（未真机验收）
docs/                           迁移、Spine 双路线、资产契约与验证 Gate
tests/                          独立仓库专项回归测试
```

用户真实调参文件 `draft.local.json` / `published-config.json` **不在 GitHub**，需要用户在原工作树进行原字节备份后再迁移。仓库示例配置不可当作人工认可母版。

## 已锁定的资产路线

1. 透明 PNG/Atlas：已有候选导出功能，实际 WebGL2/Cocos 导入仍需验证。
2. 挂机无缝循环：待研发原生周期化和有限柔雾补缝，未实现真正无缝。
3. Spine 3.8 **S-A**：局部灵气短序列 + Linked Mesh/Attachment/Deform。
4. Spine 3.8 **S-B**：雾丝/亮芯等贴图 + 轨迹/运动参数，在 Spine 中重建。
5. 实时 WebGL2 渲染运行时：作为视觉基线及按设备选用的候选出口。

Skill/Agent 未来通过 CLI/API 生成候选参数与资源；不能自动越过验证发布生产资产。

参阅 `AGENTS.md`、`docs/MIGRATION.md`、`docs/SPINE_3_8_TWO_ROUTES.md`、`docs/RELEASE_GATES.md`。
