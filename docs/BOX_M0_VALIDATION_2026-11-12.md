# BOX M0 验证记录｜2026-11-12

STATUS: **PARTIAL PASS — NODE CONTRACT ONLY / BROWSER WEBGL2 BLOCKED**
REPOSITORY: `azapocai/FXJ-VFX-Editor`
SOURCE_BRANCH: `review/m0-import-fxj-vfx-20261101`
SOURCE_SHA: `6abd569d88a5f13ff1406c8051916a951b4a07e0`
EXECUTION_ENVIRONMENT: 用户提供的 box `main`，Linux x86-64
SNAPSHOT_DIR: `/workspace/vfx-m0-validation-snapshot`（无 .git，仅必要测试文件）

## 执行范围与安全边界

- 使用连接的 GitHub 工具读取指定 SHA 中的 **24 个最小必要工程源码/测试文件**，传递至用户自己的 box 工作目录。不是完整 Git clone，不能把此快照当成能 `git pull` 的正式仓库。
- 未拷贝用户本地 `draft.local.json`、`published-config.json`、登录令牌、SSH key 或开发机工作树；未对主线、PR、已发布 VFX 资产进行修改。
- box 未配置该私有 GitHub 仓库的直接非交互读取权限。以后若长期跑自动化，需要单独设计安全的只读仓库授权或受控工件传递，不能在代码中硬编码凭据。

## 1. Node 回归（已实跑）

命令：`cd /workspace/vfx-m0-validation-snapshot && npm test`

实际结果：**5 PASS / 0 FAIL，进程退出码 0**。

| Check | box 实际结果 |
|---|---|
| `workshop/test-workflow.cjs` | PASS：v3 配置、原始字节备份/回滚、发布保护等 |
| `workshop/test-runtime.cjs` | PASS：3 个 runtime 子测试、暂停/生产态等 |
| `workshop/test-bake-contract.cjs` | PASS：导出钩子/ZIP-PLIST/预览源码契约 |
| `tests/standalone-contract.cjs` | PASS：本地 HTTP 路由、只读验收入口 |
| `tests/module-contract.cjs` | PASS：8 个源 Git blob 指纹、注册/参数/面板/状态数据契约 |

复核的 Git blob：
- `workshop/renderer-v2.2.1.html` — `1c5373dcf537231192bc44b1ddca278f7e388490`
- `workshop/vfx-bake-export.js` — `604fff72901e4289a0a9f8b9a85a4c0eefbf34df`

这说明 M0 的 Node/源码层在独立 Linux 环境复现通过，**不是**像素级 Shader、完整 ZIP 烘焙或游戏真机 PASS。

## 2. box 浏览器 / WebGL2（未通过 Gate）

- box 环境：Node `v24.21.0`、npm `11.19.0`、Chrome `157.0.8103.38`；`/dev/dri` 不存在，不能据此认为有物理 GPU。
- 本地 `npm start` 服务器的 `/acceptance` 和 `/acceptance/editor` 均返回 **HTTP 200**。
- 使用 box Chrome 打开 `http://127.0.0.1:8787/acceptance`：编辑器和参数控件出现，但内嵌渲染器明确显示 **`Canvas 2D · 3 FPS`**。这不是 WebGL2 Shader 画质验证。
- 通过单独 Chrome headless + SwiftShader flag 探针尝试输出 WebGL2 上下文报告，在 16 秒限制下超时、未生成有效结果。因此既不能证明 WebGL2 可用，也不能证明其在任何其他环境不可用。
- 没有输出可作为正式原版画质验收依据的 PNG/Atlas/视觉差异报告；没有对外声称相同配置的 Windows GPU 或 Cocos Creator 2.4.11 性能已通过。

## 3. Gate 判定与下一步

- **M0-SOURCE / P0-NODE：PASS**（对于此指定 SHA 的最小测试快照）。
- **M0-PROFILE：UNVERIFIED**（用户本地最终母版 SHA256 需在真实 Windows 工作树核对）。
- **EDITOR-WEBGL / BAKE-ALPHA / OLD-VS-NEW VISUAL：UNVERIFIED**；box 观察到 Canvas2D 降级，不满足硬件 WebGL2 Gate。
- **COCOS-24 / SPINE38 / MOBILE：UNVERIFIED**。
- PR #1 仍需保持 **Draft**。禁止将上述 Node PASS 推断成原版视觉完全等价或可直接合并新库主线。

**建议下一步**：用户 Windows Edge/Chrome 使用 `http://127.0.0.1:8787/acceptance`（本机启动 PR #1 的 `npm start`）；先确认母版已做原字节备份，再获得真实 WebGL2 的 PNG/JSON 结果与 `/editor` 导出 ZIP。符合 `docs/M0_BROWSER_ACCEPTANCE.md` 之后再由独立审查决定是否接收 PR #1，并开始 M1-01 UI/参数模块化。

## 当前产品路线（已定案）

浏览器优先：模块化 TypeScript + WebGL2 + Node loopback；Tauri/Electron 暂缓，Kaggle 不接入日常测试管线。box 负责低风险 Node/构建/契约验证，不能替代最终 Windows GPU 与手机实测。
