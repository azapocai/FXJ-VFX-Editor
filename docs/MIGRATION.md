# M0-01｜FXJ VFX 迁移基线对齐与验收

STATUS: **MIGRATION_CANDIDATE / REVIEW** — 新仓库 PR #1 未合并，新旧 WebGL2 和真实本地配置仍需验收。
SOURCE_REPOSITORY: `azapocai/Gamedesign`
SOURCE_MAIN_SNAPSHOT: `1ff53746b0dc2f2ecceb42fc850443e9e3e39724`（2026-11-03；迁移基线，无自动跟随）
SOURCE_DIR: `projects/FXJ-001/prototype/html/vfx/`
TARGET_DIR: `workshop/`
SOURCE_PRS: #52 已合并 `19b2bb1bd6d0be0c57d74bf1db7e5053cac1b878`; #53 已合并 `ba97fc5ee677d12cc3625923b24af7c4b5586111`

## 原样迁移的 source blob 锁

下列文件在 M0 中与已合并的 Gamedesign main **字节一致**。运行 `npm test` 的 `tests/module-contract.cjs` 会计算本地 Git blob SHA 校验：

| 目标文件（均在 workshop 下） | 来源 Git blob SHA |
|---|---|
| `renderer-v2.2.1.html` | `1c5373dcf537231192bc44b1ddca278f7e388490` |
| `profile-store.cjs` | `fca6819a2ff18937ab39ac12d7e83fee84a4b159` |
| `game-vfx-runtime.js` | `df60778377993c4e932fb01d1855d311ec291ea1` |
| `vfx-bake-export.js` | `604fff72901e4289a0a9f8b9a85a4c0eefbf34df` |
| `BAKE_EXPORT.md` | `a5592736314729a3b941ea5a13829d9474e621ed` |
| `test-bake-contract.cjs` | `c7e153fec8e5164f899cf6e4a63f96df34bc20e4` |
| `editor-publish.js` | `52a80f7db91acb428e6995b4764229adbd6ff221` |
| `bundle.cjs` | `6ca9a6bac597117bf4e014304d11236a775295d1` |

**唯一明确的迁移期运行改动**是 `workshop/dev-server.cjs` 的 `/game` 来源：默认使用 `integrations/html/preview-fixture.html`，或由显式 `FXJ_GAME_HTML` 环境变量指向真实游戏 HTML，绝不默认拷贝整套 FXJ 游戏。其服务端安全限制和路径不应放宽。

先前迁移分支误用了 #52 的较早源码；本次已补齐最新导出后实时/烘焙对比预览，以及同步的 BAKE_EXPORT 文档与测试。旧游戏仓库中的 `published-config.json` 虽是已追踪文件，**并不代表所有 Owner 本机最终草稿**；本新仓库 `.gitignore` 仍忽略 `published-config.json`，不会自动提交或复制实际用户配置。

## 新增模块合同（不改变原版运行）

M0 内新增 `src/core/parameter-schema.mjs`、`src/core/effect-registry.mjs`、`src/ui/parameter-panel-model.mjs`、`src/ui/status-registry.mjs` 和 `src/effects/fxj-flow-ribbon/definition.mjs`，为不同特效类型、参数与侧栏控制建立隔离的 ESM 数据接口。现阶段**没有**把这些模块插入旧 renderer 或修改旧 v3 profile，也没有新增真实特效。

下一阶段的文件拆分和公共 UI 接入顺序见 `docs/MODULAR_ARCHITECTURE.md`。不要在 M0 一次性重写 1900 行 HTML；使用逐个模块移出、前后对照的方式验证。

## 命令与 Gate

```powershell
npm test
npm start
# /editor -> 当前编辑器+导出器
# /game   -> 独立测试夹具 (NOT FXJ GAME)；真实 FXJ 需设置 FXJ_GAME_HTML
# /perf   -> 浏览器性能采样（不是 Creator 真机指标）
```

`npm test` 包括迁移代码配置/运行时/烘焙契约、独立 HTTP 路由和新模块/源指纹合同。**Node CI PASS 不等于真机/Shader 像素等效。**

验收必须区分：
1. Owner 确认本地有效草稿/正式参数及其原字节 SHA256 备份；不得用默认 v3 配置替换。
2. Windows Edge/Chrome 实际 WebGL2 打开原 FXJ 编辑器与独立仓库 `/editor`，同一调参配置对比渲染；并验证“⑦” PNG/Atlas 透明与对比预览、取消时恢复。
3. 独立仓库 `npm test` PASS，并对 `/game` 夹具和指定 FXJ_GAME_HTML 运行桥接/发布/暂停冒烟。
4. 新仓库获得经过验收的版本化发布产物之后，才启动 M1 **唯一源码真源**迁移；旧 Gamedesign 编辑器标记 LEGACY/READ_ONLY，而非立即删除。
5. Cocos Creator 2.4.11、Spine 3.8、小游戏真机均是独立 Gate。PR #2 的 /a0 只是一条 Canvas2D 周期化 PoC，不能代替真实无缝烘焙验收。

原 `workshop/README.md` 与 `REPOSITORY_EXTRACTION_HANDOFF_20261101.md` 是历史快照，可能保留过去 Draft 状态；当前状态以本文件、新仓库 PR 和 `docs/RELEASE_GATES.md` 为准。
