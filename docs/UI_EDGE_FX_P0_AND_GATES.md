# UI 轮廓特效 P0｜FXJ 突破按钮概念与真实浏览器验证

STATUS: **P0_IMPLEMENTED_PENDING_INDEPENDENT_REVIEW**
DATE: 2026-11-12
OWNER_INPUT: 下一个特效方向为 UI 图标/按钮边缘的光、火、流动等效果；先验证能否做到。
REPO: `azapocai/FXJ-VFX-Editor`, long-lived `develop`.
BASE: M1-01B Owner PASS / main merge `f66c15bdfde74284dfcbdbe434e0ddb28e4b0c99`.
NO IMPLICIT GATE: 不宣称已导入真正 FXJ 游戏、不宣称小游戏资产已达到正式效果要求。

## 产品判断

**可行，且已经实现浏览器 PoC。** 一张真正带透明通道的 UI PNG，经过 Alpha 轮廓提取，能够生成与实际外形一致的光效，而不是只能沿矩形外框闪烁。

本次以原创的「突破」按钮示意图作为默认占位测试素材，并用另一张临时生成的非矩形星形 PNG 验证泛用轮廓识别。默认按钮 **不是 FXJ 项目已认可美术资产**；正式视觉、边框结构、大小、锚点须以 Owner 在 FXJ 中实际使用的按钮/图标为准。

## 体验与可做的三种效果

| 模式 | 效果 | 适合 FXJ 的状态 |
|---|---|---|
| **glow / 轮廓辉光** | 贴合图标边缘的持续光带，亮度与发光范围呈周期变化 | 可突破、资源已充足 |
| **flow / 沿边流光** | 多个高光头携带拖尾，绕真实外轮廓移动 | 待操作提醒、法阵/按钮充能 |
| **fire / 边缘灵焰** | 贴边光晕 + 随轮廓采样的火焰/粒子向上飘散 | 突破点击时能量升腾、重要奖励 |

下一阶段建议把 FXJ「突破」按钮进一步拆成三个**不同的触发状态**：
- `ready`：沿边流光 / 低频呼吸，无动作占用
- `press`：火焰与外扩冲击，一次性触发（不是当前 P0 的 3s 循环）
- `success/failure`：成功外扩光圈/失败湮灭或熄灭的两个独立一次性特效

上面三个 FXJ 运行状态仅是**场景设计候选**，还未接入游戏，不应成为已定玩法规则。

## 实现边界与模块图

```text
src/effects/ui-outline-fx/
  definition.mjs    # ui.edge-fx，版本、Schema、模式/颜色/宽度/光晕/粒子/Alpha 阈值
  contours.mjs      # 从 RGBA Alpha 提取多条闭合轮廓、选主轮廓、弧长采样
  renderer.mjs      # 透明 Canvas2D，确定性 renderAt(t)，独立辉光/流光/火焰
  sample-icon.mjs   # 仅演示用原创「突破」图标，不是已批准游戏美术
src/export/
  zip-store.mjs     # 纯 JS 无依赖 ZIP STORE 通用封装；文件名/数量/大小保护
  ui-edge-sequence.mjs  # 24 帧/3 秒/512² RGBA 烘焙与 manifest
m1/src/
  UiLab.vue           # UI 实验控制台，调用能力 API；不复制 Ribbon renderer
  ui-edge/mask-loader.ts # 浏览器本地 PNG Alpha 校验/居中/尺寸规整
  ui-lab-main.ts + ui-lab.css
m1/ui-lab.html         # Vite 第二入口，生产构建挂载 /ui-lab
tests/
  ui-edge-core.cjs    # 纯 Node 轮廓/环形空洞/参数/ZIP 合同
  ui-edge-browser-smoke.cjs  # box Chrome 原始图标与模拟上传 PNG 交互
tools/
  validate-ui-edge-zip.py # 标准库校验 24 帧真实 RGBA/Alpha/manifest/CRC
```

**严格隔离**：原 `workshop/renderer-v2.2.1.html` / M1 Ribbon / FXJ 游戏 v3 配置没有更改。UI 特效有独立 `typeId`、参数 Schema、渲染与导出模块，符合 Owner 先前要求的模块化硬约束。

## 实际使用（Windows 或 box 本地 Chrome）

```powershell
git fetch origin
git switch develop
git pull --ff-only
npm --prefix m1 ci
npm run build:m1
npm test
npm start
```

浏览器：`http://127.0.0.1:8787/ui-lab`

可执行：
1. 在示例突破按钮上切换 glow / flow / fire，调颜色、轮廓宽度、光晕、速度、粒子数量、火焰高度和透明阈值；
2. 上传**小于 5MB 的透明 PNG**，只在本机浏览器读入，不 POST 网络、不存仓库；将图标规整到中心 256px 区域，并选择外部主轮廓。不能用无透明背景的 JPG/不透明 PNG 伪造「自动抠图」；
3. 切换只看 VFX 透明叠层、查看识别轮廓、播放与时间轴取样；
4. 导出某一帧**仅包含透明特效层**的 PNG，或 3 秒 24 帧/8 FPS/512×512 的 PNG ZIP + `manifest.json`，**不包含原图标素材**。

`manifest` 明确记录 anchor `0.5,0.5`、iconPlacement `128,128,256,256`、配置、PNG 文件名、sourceKind/Name、`transparent:true`。已实测同样参数下 `renderAt(0)` 与 `renderAt(3)` 像素一致；`loopCandidate:true` 但正式 `seamless:false`，因为还没进行目标设备的完整循环观感、采样密度与锚点验收。

## 已跑证据（box，Linux Chrome 157，Canvas2D）

- 旧 6 组 Node 合同：**6 PASS / 0 FAIL**（含原 Ribbon 冻结源指纹、UI 轮廓/环与 ZIP 单测）。
- M1 v3 事务 Node 单测 + Vue/TS/Vite 构建：**PASS**。
- `tests/ui-edge-browser-smoke.cjs`：**9 PASS / 0 FAIL**。确认真实页面、示例轮廓非矩形、透明画布、三个模式、用户 PNG 文件通道（用真实由 Canvas 编码的透明星形 PNG）、3 秒首尾像素完全相同、ZIP 实际下载、无 JS 错误、无 POST。
- 浏览器在星形 PNG 上实际导出 fire 的 ZIP；`tools/validate-ui-edge-zip.py` 验证：**24 PNG，512×512 RGBA8，ZIP CRC 通过，包含可见与透明 Alpha，无图标素材混入，sourceKind=local-png**。已测约 1.54 MB，本数字仅对特定测试素材/效果有效。
- box 不是 WebGL2 硬件性能设备，P0 当前是透明 Canvas2D 效果演示，**不允许用 box 的绘制帧耗时评估微信/抖音性能**。
- 不曾使用用户真正的 FXJ 突破按钮素材、没有验证有洞/多个独立部件/动态形变 UI 的正确排序，也没实际导入 Cocos。

## 验收 Gate 与风险

1. **G-P0 技术可行**：Alpha 边缘跟随/三模式/独立透明帧与 ZIP/无网络写入；可由独立审核复现，Owner 决定是否认可当前视觉方向。
2. **G-P1 真实图标**：用 FXJ 正式突破按钮与其他不规则 UI 图标测试，确认描边紧贴真实外形、字号缩小仍可分辨、粒子不会越出交互反馈区域；复杂镂空、多独立轮廓应先补分量/洞选择能力（P0 仅使用最大闭合轮廓）。
3. **G-P2 输出适配**：验证 128/256/512 分辨率、导出 Cocos Creator 2.4.11 Atlas/.plist 与 SpriteFrame/AnimationClip 播放；图标锚点、透明预乘/非预乘 Alpha 混合、动效层级和裁切；还未实现。
4. **G-P3 状态接入**：FXJ 的 `ready/press/success/failure` 明确事件触发、循环/一次性区分；法术按钮、底部导航图标等 UI 特效扩展。先做视觉组件，不改变游戏决策。
5. **G-PERF**：在目标 Windows Edge/Cocos 小游戏真实设备测 CPU/GPU、内存、纹理图集、帧率和粒子上限；云端 Canvas2D 数据不能替代。

### Cocos 2.4.11 入口选择

- **首推烘焙输出**：UI 图标底图 + 相同锚点的透明 FX Sprite 动画，避免原图标与特效耦合，兼容按钮视觉层级和素材复用。当前只导出了透明 PNG 序列 ZIP，**不等于已交付 Cocos .plist**。
- **可选实时 UI 材质**：官方文档允许 2.4 的 Sprite UI Custom Material，用于外发光或溶解。需要 `cc-sprite-texture` 并注意 Sprite 单个自定义材质、动态纹理 UV、混合与批次；这只是备选，不是本阶段已实现。
- 参考官方：https://docs.cocos.com/creator/2.4/manual/en/ui-system/components/engine/ui-material.html
- 纹理与预乘 Alpha：https://docs.cocos.com/creator/2.4/manual/en/asset-workflow/sprite.html

**验收用语**：P0 技术可行 ≠ 符仙纪现有 UI 图标正式效果已批准 ≠ Cocos 运行版本可生产使用。
