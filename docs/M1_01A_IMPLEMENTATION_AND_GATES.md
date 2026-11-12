# M1-01A｜浏览器模块化工作台（只读候选）

STATUS: **IMPLEMENTED / INDEPENDENT_REVIEW_PENDING**
BASE: `azapocai/FXJ-VFX-Editor/main@a9b45177953f291f9eebf96bcb0a30fdabe00e4e`（M0 Owner 通过并已合并）
BRANCH: `develop`（后续继续沿用此长期开发分支）
GOAL: 验证 Vue 3 + TypeScript + Vite 能真正从原始 v3 profile 构建流束参数面板与状态栏，先不让第二套 UI 改动已认可美术数据。

## 使用说明

在仓库根目录：

```powershell
npm --prefix m1 ci
npm run build:m1
npm test
npm start
```

- `http://127.0.0.1:8787/editor` — 原版正式编辑器，保留全部设置、发布、导出能力和视觉基线。
- `http://127.0.0.1:8787/m1` — **新 M1 只读模块化工作台**：Vue 3/TS UI、按原始 v3 实际数据生成的流束参数面板、16 路选择、状态栏、0–10 秒固定时间预览、显式读取草稿/已发布参数。
- `http://127.0.0.1:8787/acceptance` — 原 M0 浏览器验收入口，无变化。

独立 `m1/package.json` 和 `m1/package-lock.json` 控制前端依赖；构建结果写到忽略跟踪的 `dist/m1`，不会把打包后的 JS 当作仓库源码真源。开发时可使用 `npm --prefix m1 run dev`，Vite 本地开发服务代理 `/acceptance/editor` 和 `/api/profile`；正式入口仍通过当前 Node loopback 本地服务提供。

## 新旧职责

| 组件 | 新位置 | 运行边界 |
|---|---|---|
| 参数合同 | `src/core/parameter-schema.mjs`、`src/ui/parameter-panel-model.mjs`（M0 已有） | 无 GPU/DOM，M1 复用 |
| 流束选择与真实参数映射 | `m1/src/model/legacy-profile.ts` | 读取 16 路 v3 结构；展示真实路由字段，没有新 profile 默认值回填 |
| 冻结 renderer 适配器 | `m1/src/adapter/legacy-iframe.ts` | 同源 iframe 注入 **原 `/acceptance/editor`**；拒绝加载自动发布脚本；通过既有公开 hooks 只读采样 |
| 参数面板 | `m1/src/components/ParameterPanel.vue` | Vue 数据驱动，旧版表单不重建、不写回 |
| UI 壳、时间轴与状态 | `m1/src/App.vue` | 控件、时间轴、状态栏，通过 `status-registry` 生成快照；无额外 Renderer |
| 产物供给 | `workshop/dev-server.cjs` 的 `/m1` 和固定路径 `/m1/assets/*` | GET-only；受同源/本机规则保护；不触及 `/api/publish` |

### 特别重要的安全和性能限制

1. 只读 M1 使用隔离 iframe。**不注入 `editor-publish.js`**，不会启用草稿自动保存，也不能点击发布到游戏。即便显式选择加载用户草稿/已发布参数，也只改变 iframe **内存态**。
2. **选中流束和拖动预览时间轴**只调用 `pickRoute()` 和 `renderAt(t)`。没有向原始 v3 配置提交修改；不需要抢先重写旧版 undo/redo。退出时调用原版 `restore(snapshot)`。
3. 这不是新独立 WebGL 引擎：GPU/Canvas 继续由已验收的旧版 v2.2.1 renderer 负责；M1 仅将当前三层 `behind/front/core` 的透明画布合成到新 UI 的展示 Canvas。**人物受光与真实角色素材尚未迁入此工作台**，原 /editor 保留所有完整能力。
4. UI 只读控件暂定包含路由 `width/intensity/echo`、存在时的材质 `mistStrength/silkStrength/highlightStrength`；其他参数未来逐组由 Schema 接入，**不改变原版默认值**。
5. `/m1` 必须先 build，否则只返回 503 和构建指引；生产构建无依赖 Web CDN。无新的桌面版、节点系统、Spine 自动转换。
6. 仍由原版 `/editor` 负责实际制作。M1-01A 可用于检查 UI 架构、参数关联和预览行为，不能被发布为可替代全部编辑器的正式版本。
7. 当前使用同源 iframe，因此按项目规模而言存在额外的浏览器渲染/合成开销；后续逐模块剥离后再去掉 iframe。**不得用 M1 当前 FPS 代替原版性能基线**。

## 可复验 Gate

box Linux Node v24 + Chrome v157：
- `npm test`：原 5 组 Node/迁移/导出契约 **PASS**（旧文件 Git blob 指纹仍保持 M0 冻结）。
- `npm --prefix m1 ci --ignore-scripts && npm run build:m1`：`vue-tsc --noEmit` 和 Vite 构建 **PASS**。
- `tests/m1-browser-smoke.cjs`：box Chrome DevTools 本地 9222 的独立标签页实跑 **10/10 PASS**：Vue 入口、16 路读取、只读控件、隔离渲染器、不注入自动发布、流束切换、时间轴 1.6s、生效后配置未改变、undo 栈未变化、无 JS 异常。
- box 仍只有 **Canvas2D 降级**，不代表 Windows WebGL2 GPU 通过。用户本地保存的真实配置、独立背景/人物、Cocos Creator 2.4.11 和微信/抖音实机不在本轮证据范围。
- `tests/standalone-contract.cjs` 对 `/m1` 和固定静态 assets 路由做 GET 合同，确保路径不穿越。Node 工具运行不读取用户的旧工作树。

## 进入 M1-01B 的条件

1. Owner/独立审查首先确认 M1-01A 的 UI 选择与时间轴含义、参数动态映射和后端隔离逻辑。
2. **M1-01B 才允许写参数**：先为一组真实字段建立 `read v3 -> mutate candidate -> validate -> apply in memory -> undo/redo -> serialize v3` 的无损合同、双向校验和快照恢复；不自动发布或覆盖已有母版。
3. 等读写/撤销/异常回滚通过后，才让 Vue 面板逐步替代原版 HTML 控件；旧 /editor 入口和导出不能提前删。
4. PR 需保留 Draft 直到独立验收；未经 Owner 同意不合并 main。
