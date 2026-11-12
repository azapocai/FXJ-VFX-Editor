# M1-01B｜隔离参数编辑 / v3 往返 / 撤销重做

STATUS: **IMPLEMENTED_PENDING_INDEPENDENT_REVIEW**
DATE: 2026-11-12
REPOSITORY: `azapocai/FXJ-VFX-Editor`
BASE: M1-01A Owner reviewed and merged via PR #3 `601db303c5b9968246800ebc75003e5e292455c9`
WORK_BRANCH: `develop` (reuse; no new project branch)
OWNER DECISION: Browser-first, no Tauri/Electron/Kaggle, no renderer/Shader rewrite.

## 本次实现与限定范围

在已有 `/m1` Vue 3 + TS 工作台中，开放选中流束的**三个**数值参数：

| 字段 | 约束 | 行为 |
|---|---|---|
| `routes[i].width` | 2..110，步长 0.5 | 拖动释放（change）后应用 |
| `routes[i].intensity` | 0..3，步长 0.05 | 拖动释放后应用 |
| `routes[i].echo` | 0..2，步长 0.05 | 拖动释放后应用 |

其他材质、粒子、受光、动画及控制点字段尚未开放写入，避免未验证的 Schema/旧版控件冲突。当前滑块**在 change（松开/提交）后**触发实际 GPU/Canvas 重采样；未宣称拖动过程中每一像素都即时渲染。旧 `/editor` 仍可执行完整的原版编辑、导出与发布，M1 不替代它。

新增 `m1/src/core/profile-edit-history.ts`：
- `createRouteCandidate` 限定白名单字段、有限数值、范围与步长。对现有完整 v3 profile 进行结构化克隆，只改变目标 `routes[i].field`；不向其他字段填预设。
- `ProfileEditHistory` 维护**工作台独有的** undo/redo 栈（最多 60 次），按每次更改形成一个事务。通过原 `__FXJ_VFX_EDITOR.loadConfig()` 将候选写入**隔离 iframe 内存**，立即 `getConfig()` 回读，按全量稳定对象结构（忽略键遍历顺序）确认严格一致，否则 rollback。
- 若写入失败或回读不等，尝试用之前的**整个 v3 profile**恢复；如果连恢复都无法验证，则设置 `blocked=true`，停止继续编辑，防止在状态不确定时操作。
- Undo、Redo、恢复载入版本都通过相同全量往返与回滚合同，不与原版 undoStack 混作一份历史；旧版只是隔离帧执行器。
- 显式读取本地 Draft/Published 时，先读取只读 `GET /api/profile`，且同样检验加载后的**全量 v3 无损往返**；无法恢复时锁定隔离工作台。
- 配置未写入浏览器自动保存 / localStorage / `/api/draft` / `/api/publish`；`editor-publish.js` 在 M1 iframe 仍被严格禁止。仅用户按下「下载未发布候选 JSON」才会由浏览器下载本机文件，文件名注明 UNPUBLISHED，**不是发布到游戏**。
- 工作台退出/重置时恢复原版 Renderer 快照；在本隔离预览中暂停遗留后台 rAF (`__FXJ_BENCHMARK_SUSPENDED`)，只使用显式 `renderAt(t)` 采样，并在 dispose 时恢复原来的暂停标志。原 `/editor` 完全不受影响。

## 本次验证（box Linux / Chrome 157 / Canvas2D 降级）

```bash
npm test
npm --prefix m1 ci --ignore-scripts
npm run test:m1
npm run build:m1
npm start
node tests/m1-browser-smoke.cjs
node tests/m1-01b-browser-smoke.cjs
```

证据：
1. 原 Node 回归仍为 **5 PASS / 0 FAIL**；冻结的 8 个 M0 Git blob 指纹仍必须一致。
2. `npm run test:m1`（通过 esbuild 仅加载类型脚本作独立 Node 单测）PASS：字段范围、非法/非步长输入、原值不变、多个编辑事务、撤销/重做、重置、失败回滚、回滚失效后的编辑锁定。
3. `npm run build:m1` 完成 `vue-tsc --noEmit` + Vite production build PASS。
4. box Chrome `tests/m1-browser-smoke.cjs` **10/10**：16 流束真实读取、切换、时间轴、恰好 3 个可写字段、不保存配置、无 JS 异常。
5. box Chrome `tests/m1-01b-browser-smoke.cjs` **9/9**：真实 0 号流束宽度 `46 → 46.5 → 撤销 46 → 重做 46.5 → 重置 46`；各阶段完整 `JSON.stringify(getConfig())` 等同于对应快照；无 UI/JS 异常；拦截到 POST 请求数 0；无游戏发布按钮。

**保留限制**：box 没有实用的硬件 WebGL2（降级 Canvas2D），故这些只证明隔离浏览器事务和格式合同；Windows 本地保存的用户母版、原版 Shader 画质、Cocos Creator 2.4.11、Spine 3.8、微信/抖音真机没有在本轮证据中验证。M1-01B **不具备正式替换 /editor** 的资格。真实个人 profile 不得复制到 box 或上传仓库。

## 本地复核与交付 Gate

在 Windows 取得 `develop` 最新版：

```powershell
git fetch origin
git switch develop
git pull --ff-only
npm --prefix m1 ci
npm run test:m1
npm run build:m1
npm test
npm start
```

浏览 `http://127.0.0.1:8787/m1`，并核对：
1. 使用**已备份**的真实用户草稿/已发布 v3 数据，确认严格加载、三个字段可编辑；拖动完成后视觉更新、16 条流束选中状态正确。
2. 编辑多个流束和不同字段后连续撤销/重做；下载 UNPUBLISHED JSON 与当前完整 v3 内存配置一致，未覆盖任何本地已保存参数。
3. 对相同用户配置，原 `/editor` 与新 `/m1` 在同设备 WebGL2 下对比 Shader 轨迹、Bloom、核心/前景合成；角色受光/导出仍由旧版独立验证。
4. 非法值、取消切换、丢失恢复、发布接口不触发等安全边界通过；观察实际 GPU 性能，不用 box 帧率替代。
5. 有独立审查结论与 Owner 放行才将本阶段合入 `main`。之前 PR 保持 Draft。

## 下一次可选任务

**M1-01C**：从原版 v3 读取并建模下一组 `visual.material / visual.particles / visual.absorb` 参数；先合同校验，后解锁 UI；补一条带真实人物受光的视口叠加、取样性能对照。不要直接在此阶段拆解 Ribbon Shader 或大规模扩展特效。
