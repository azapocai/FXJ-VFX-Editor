# FXJ-001｜v9 HTML 灵气特效 · 一键发布与性能采样（审核候选）

**状态：LOCAL_PUBLISH_WORKFLOW_TESTED / GAME_FIXTURE_CANVAS2D_PASS / INTEGRATED_WEBGL2_UNVERIFIED / COCOS_NOT_VERIFIED / DO_NOT_MERGE_WITHOUT_OWNER_REVIEW**

完整操作说明见 [LOCAL_WORKFLOW.md](LOCAL_WORKFLOW.md)。

## 2026-10-31｜在正式 v9 游戏上增量接入

- 基线：`main@af8a4eb276d539554a36a4d6f782529bfa4d824a`，保留 P3 v9 已接受的玩法、存档与 P3 模块。PR #44 已经合并；此分支不从关闭的旧 PR 继续。
- `START_VFX_WORKSHOP.cmd` → `http://127.0.0.1:8787/editor`：原完整 16 流束编辑器，新增「发布到《符仙纪》游戏」和「在游戏中预览」。
- 编辑器自动把草稿写到 `draft.local.json`（Git 忽略）；只有用户显式点击发布，才将 v3 参数写入 `published-config.json`，不自动 git commit / push。
- `http://127.0.0.1:8787/game`：本机服务动态组装最新 v9 `index.html` 与已发布 VFX 配置，刷新即读取修改，不修改游戏核心或用户存档。
- `node build-demo.cjs`：正式单文件构建也自动内嵌同一已发布配置；保持原游戏所有源码脚本顺序；重新构建不会叠加第二份 VFX。
- `http://127.0.0.1:8787/perf`：5 个测试档（特效真实关闭、5/8/12/16 条），30/60 秒可重复采样并导出 CSV。game host 暴露 rAF 帧间隔、p95 和画布拷贝 CPU 耗时；VFX OFF 会暂停隐藏渲染器，而非仅设 opacity=0。
- 修复原集成状态切换覆盖用户亮度的问题：将已发布 profile 的材质基线单独缓存，纳气/周天等状态按该基线调整，不再使用初始编辑器默认值。
- `dev-server.cjs` 仅绑定 loopback 127.0.0.1，POST 校验同源、自定义请求头、配置 schema/16 槽位、650KB 上限，写入目标路径固定且使用临时文件替换。

### 证据和仍需完成的验证

- **PASS（本轮实际执行）**：Node 静态配置/构建测试；本机 HTTP draft / publish 成功写入及 403 拒绝未授权写入；使用真实编辑器脚本的浏览器内联测试实现自动草稿与发布按钮（无 JS 异常）；基于结构化游戏样板，已发布 `brightness=0.91` 在运行时正确加载，切换 12 条、VFX OFF 后后台画布拷贝暂停、再启用恢复，0 JS pageerror。
- **证据上限**：测试浏览器限制所有 HTTP 导航，使用了相同页面内容的 `set_content` 与 API 独立测试；游戏样板走 Canvas 2D 降级，**不是**最新完整 8.6MB v9 游戏 WebGL2/真实手机测量。其样板采样的 FPS 不能外推。
- **合并前检查**：本地最新 v9 项目 checkout 运行 `node .../vfx/test-build.cjs`、`node .../vfx/test-workflow.cjs`、全套 v9 游戏回归，并用 Edge/Chrome 打开完整 `/game` 复核 UI、特效、实际 WebGL2 和权限；正式小游戏真机基于未来 Cocos 2.4.11 专门验证。
- 本轮未修改 `CURRENT_STATE.md`、`GAME_DATA`、事件结算、世界模拟和正式游戏设计/生产 Gate。此工作流与性能样本只属于 HTML 阶段。

---


## Accepted v9 integration — 2026-10-31

Owner explicitly authorized integrating this HTML runtime candidate. It is reconciled with accepted P3 v9 (`5d9cf4b`) and Owner-directed system revision scope (`ba0a447`), rather than restoring v8. Build with the existing `node build-demo.cjs`; renderer and host are bundled after all 17 game modules. No manual insertion file is required. The historical candidate instructions below describe the earlier handoff only.

The host now reads v9 `simulation.pending` and `lifeControl.ended`, hides VFX during production/pause/pending/crisis and non-home surfaces, and observes actual breakthrough realm changes. Repeated builds remove the prior VFX style before reinjection. Added executable bridge tests use detached state snapshots; they do not certify pixels or WebGL.

Current verification: P3 suite 281 pass / 0 fail / 5 skip; two bridge tests PASS; build contract PASS; rebuild output and all 18 embedded JS modules verified. Browser bridge is unavailable in this session, so integrated WebGL/visual/device acceptance remains UNVERIFIED. Source renderer software-WebGL evidence is historical, not a new integrated-game result. See [receipt](../../../reviews/html-vfx-integration-20261031/REVIEW.md).

This module wraps the Owner-approved v2.2.1 visual effect as a first-screen HTML integration with separate renderer and host bridge.

* `renderer-v2.2.1.html` is the standalone VFX editor's headless runtime snapshot, preserving original shaders and procedural geometry.
* `game-vfx-runtime.js` is loaded after game-app.js; it adds four pointer-transparent layers behind, on, and in front of the character and synchronizes the mode with FXJDemo.getState().
* `build-integration-snippet.cjs` is the proposed insertion immediately before `fs.writeFileSync(target,html)` in `prototype/html/build-demo.cjs` (with strict markers).

## How to run in a checkout

1. Place the `vfx/` folder under `projects/FXJ-001/prototype/html/`.
2. Add `build-integration-snippet.cjs` content just before the final `fs.writeFileSync(target,html)` in `build-demo.cjs`, or use the updated build script from the review PR.
3. Run `node projects/FXJ-001/prototype/html/build-demo.cjs` from any working directory.
4. Open the generated `index.html` in Edge/Chrome. For test controls, add `?fxjVfxDebug=1` to the URL.

### Safety and performance

- Original player simulation, actions, save schema, source character, cushion, background and UI are not modified.
- Shaders currently run inside an invisible iframe and are copied into four scene canvases at ~20 FPS, as in the already accepted preview. This is **not** the final Cocos render component and not a mobile performance pass.
- If VFX fails to initialize, base game remains playable; inspect console and `window.FXJGameVFX.status`.
- The game exposes `window.FXJGameVFX` for visual QA: `enable(bool)`, `playBreakthrough(success)`, `getConfig()`, `loadConfig(v3_json)`.
- The quality bar on the 16-stream renderer remains unchanged. A custom config can be loaded by setting `window.FXJ_VFX_PRESET` before the game VFX module, or via `loadConfig` once initialized.
- VFX plays on the first-screen cultivation state, stays under modal/screen UI and responds to button breakthrough success/failure inferred from the actual realm change.
- Knowledge status: MANUAL_WITH_DISCLOSURE; browser screenshot alone is not Cocos/WeChat/Douyin verification.

## Integration review (2026-10-31)

- Baseline: `main@c54aac4f6fde72f2327c0706f4568144b39ffdc4`, current FXJ HTML v8.0.
- Dependency provenance: visuals derived from unmerged VFX PR #40 with local v2.2.1 preview controls; copied approved runtime snapshot into this isolated HTML integration branch. Do **not** merge PR #40 over this integration without reconciling VFX runtime copies.
- The build script now includes this module automatically; run the original `node build-demo.cjs` workflow from a checked-out branch. No hand-made preview generation step.
- QA fixture (outside repository) rendered four transparent VFX layers, ran the approved renderer and game-state bridge; no browser JS errors. The available test browser disallowed WebGL2, so only its Canvas2D fallback was tested for this integration. WebGL2 visual shader was previously tested in the standalone VFX workstream, **not** on the newly combined main game HTML.
- Production status: `HTML_INTEGRATION_CANDIDATE / VISUAL_OWNER_APPROVED_IN_PREVIEW / WEBGL2_INTEGRATED_UNVERIFIED / GAME_V8_REGRESSION_UNVERIFIED / COCOS_NOT_VERIFIED`. Game formal regression suite must run in checkout before merge. `CURRENT_STATE.md` not modified, production gate not promoted.
