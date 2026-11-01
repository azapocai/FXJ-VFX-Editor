# M0｜FXJ VFX 源码迁移说明

STATUS: MIGRATION_CANDIDATE — 未合并新仓库 main，未确认原 FXJ 本地参数已备份

## 来源与冻结点

| 来源 | Source SHA | 迁入内容 | 验收状态 |
|---|---|---|---|
| azapocai/Gamedesign/main | `bf236c7bb9212763e9732b7c64d7c62fd5a99c1e` | 已集成 v2.2.1 Ribbon、16 条流束、游戏 HTML 桥接和发布工具 | 已在源 main，不代表真实 WebGL2/真机验收 |
| Draft PR #53 | `b7d2109658cc49a5e9455e4a731710e42f6a6d42` | P0 配置校验、原始字节备份、暂停复制优化、对应测试 | 源 PR 未合并，真实 Owner 本地配置未备份 |
| Draft PR #52 | `f4a8865cf1917b7a814a00721f9b570516b9bced` | 透明 PNG/Atlas 导出脚本、WebGL2 按时间采样钩子、Cocos 2.4 播放示例 | 源 PR 未合并，无缝循环、真实 Cocos 导入仍未验证 |

本仓库的 `workshop/` 用 **P0 提供的其他文件** + **PR #52 提供的 `renderer-v2.2.1.html`、`dev-server.cjs` 和新增导出文件** 组成。修改过程不包含 FXJ 整体 HTML Demo、游戏业务或同源库的其他项目目录。

### 源码校验原则

- `renderer-v2.2.1.html` 按 PR #52 源 SHA 原样导入，保留原 WebGL2 视觉基线。
- P0 的 v3 校验器、游戏运行时、工作流测试与本地原字节备份脚本原样导入。
- 唯一必要的迁移期适配是在 `dev-server.cjs` 中将 `/game` 改为**新仓库独立调试夹具**，或由 `FXJ_GAME_HTML` 指向真实游戏构建；这不更改渲染参数。
- 原 `workshop/test-build.cjs` 是检查原 FXJ 游戏源码与旧路径的遗留测试，**新仓库默认不运行**；`npm test` 运行独立可执行测试，实际 FXJ 集成须在其游戏仓库/专用工作树中复测。
- `workshop/README.md`、`LOCAL_WORKFLOW.md` 为原仓库历史使用说明；独立仓库入口以根 README、AGENTS.md 与此文档为准。

## 迁移后命令

```text
npm test
npm start
# http://127.0.0.1:8787/editor    当前编辑器和导出器
# http://127.0.0.1:8787/game      独立调试夹具（非真实 FXJ）
# http://127.0.0.1:8787/perf      原有性能页
```

真 FXJ HTML 测试时，设置 `FXJ_GAME_HTML` 为**已存在的**构建文件绝对路径，再运行 `npm start`。这只是本地读取游戏 HTML 作视觉测试，不影响原项目源文件。

## 真源切换 Gate

1. 用户在 **实际持有调参文件** 的目录核实并备份 `draft.local.json`、`published-config.json` 的 SHA256；任何默认预设都不是 Owner 已认可的母版。
2. 原仓库两项 PR 或其协调后的等效合并版本通过完整测试，保留源提交与分支身份。
3. 新仓库 `npm test` PASS，实际浏览器 WebGL2 原版效果和导出画质与旧版一致。
4. 旧 FXJ 游戏接入通过（不影响玩法/存档），本仓库固定发布版本和资源清单。
5. **之后**才将 FXJ 游戏原目录的编辑器标记为 LEGACY/READ_ONLY，避免双仓库并行写入同一功能。

正式序列帧/Spine 开发属于 M1+；迁移期间不开发 MagicRing、节点系统或其他通用特效。
