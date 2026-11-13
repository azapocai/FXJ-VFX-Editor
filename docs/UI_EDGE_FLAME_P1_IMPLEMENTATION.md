# UI Edge Flame P1｜真实火舌渲染器

STATUS: **SUPERSEDED_BY_P2_WEBGL2_ALPHA_MASK_FLAME**

> Historical record: P1's independent Bézier tongues were visually rejected by Owner feedback. P2 replaces the active `fire` renderer with a full-Alpha-mask-clipped WebGL2 noise field; retain this document only as the record of the P1 experiment.
DATE: 2026-11-13
REPO: `azapocai/FXJ-VFX-Editor`
LONG-LIVED BRANCH: `develop`
BASE: `9954d9a97887b7ce2c973730fb4a9cffbecb499f`
SCOPE: 仅强化独立 `ui.edge-fx` 的 `fire` 模式；不改原 FXJ Ribbon、游戏配置、其他效果模式或游戏运行逻辑。

## 1. 本轮解决的问题

P0 的火焰实际是沿轮廓散布的椭圆径向渐变粒子。它能表现能量飘散，但没有可辨识的火舌轮廓，继续调粒子参数无法达到“火焰燃烧”的视觉要求。

P1 新增独立模块：

`src/effects/ui-outline-fx/flame-renderer.mjs`

主 Renderer 只负责模式分发，火焰几何、层次与火星绘制全部留在该模块，避免将火焰专用逻辑继续堆进通用 Renderer。

## 2. 火焰生成方式

- **根部定位**：沿 Alpha 外轮廓弧长采样，根部直接锚定轮廓，不使用矩形框。
- **分布权重**：上缘高密度、两侧辅助、下缘稀疏且降低高度/透明度。
- **火舌轮廓**：使用两段三次 Bézier 曲线构成封闭的收尖形状，具有根部宽度、收窄尖端与非对称弯曲。
- **内部层次**：外焰使用橙金渐变，内焰使用浅金/近白核心；根部增加小范围热亮点。
- **动态扰动**：由确定性 hash 与周期正弦函数驱动，不使用 `Math.random`；同一时间戳可重放，3 秒端点一致。
- **火星**：独立粒子层从轮廓附近向上漂移，使用生命周期、短尾与亮点淡出。
- **边缘关系**：火焰模式下轮廓辉光主动减弱，避免边框光带压过火舌。

## 3. 新增可编辑参数

| 参数 | 默认值 | 范围 | 用途 |
|---|---:|---:|---|
| 火舌数量 | 22 | 4–48 | 控制可见火舌数量 |
| 火焰高度 | 26 | 8–80 | 控制火舌伸展距离 |
| 火舌宽度 | 12 | 4–28 | 控制根部宽度 |
| 卷曲扰动 | 52 | 0–100 | 控制摆动与弯曲幅度 |
| 边缘附着强度 | 82 | 0–100 | 控制火焰方向与轮廓法线的贴合 |
| 火星数量 | 38 | 0–100 | 控制独立火星数量 |

所有火焰参数只在 `fire` 模式显示。参数仍由现有 Registry/Schema 校验；不新增游戏存档字段或 Ribbon 参数。

## 4. 验证结果

执行环境：box Linux / Node 24 / Chrome 157 / Canvas2D。

- `npm test`：**7 PASS / 0 FAIL**。
- `npm run build:m1`：Vue TypeScript 检查与 Vite 构建 **PASS**。
- `tests/ui-edge-browser-smoke.cjs`：**14 PASS / 0 FAIL**。
- 验证了真实 Bézier 火舌绘制、火焰参数可见、PNG 上传轮廓、火舌不越出 UI 画布主体、图标中心文字区域不被火焰覆盖。
- 将 512² 特效层缩小到 256² 与 128² 后仍有可见 Alpha 像素（本次示例分别约 5,146 与 1,271 个）。
- 0 秒与 3 秒画布像素完全一致；相同时间戳渲染指令一致；2.99s 与 0.01s 的边界采样仅 99 个像素 Alpha 差异超过 64，平均 Alpha 差约 0.13。
- 24 帧透明 PNG ZIP 已实际导出，标准库校验通过：24 张 512×512 RGBA PNG、CRC 正常、含透明像素、不含源图标。
- 浏览器网络监测：无 POST 请求；无 JS/Console 错误。

本次示例测得 24 帧 ZIP 约 1.26 MB；只代表默认演示按钮与当前参数，不代表正式资源压缩率或目标设备性能。

## 5. 未通过/未执行的 Gate

1. **Owner 视觉 Gate**：尚未由 Owner 判断火舌的造型、密度、颜色与动势是否达到预期；自动化测试不能代替视觉验收。
2. **真实素材 Gate**：当前仍用编辑器内置演示突破按钮和测试星形 PNG；尚未用 FXJ 正式 UI 资源验收。
3. **复杂 Alpha Gate**：仍按最大闭合轮廓渲染；多独立部件、镂空内边界、洞口火焰策略尚未实现。
4. **尺寸/设备 Gate**：本轮只验证 512² 渲染结果缩放至 256/128 的可见性；未在真实 Cocos Creator 2.4.11 或微信/抖音小游戏运行时测试。
5. **性能 Gate**：box Chrome 的 Canvas2D 结果不代表目标设备 CPU/GPU 性能；尚未进行真机帧率、内存、纹理图集和粒子上限测试。
6. **Cocos 出口 Gate**：当前仍是透明 PNG 序列 ZIP；没有宣称已交付 Cocos Atlas/.plist、SpriteFrame 或 AnimationClip。

## 6. 本轮变更边界

- 新增 `src/effects/ui-outline-fx/flame-renderer.mjs`。
- 修改 `definition.mjs`、`renderer.mjs`、`m1/src/UiLab.vue`。
- 新增 `tests/ui-edge-flame.cjs`，并接入 `tests/run.cjs`。
- 扩展 `tests/ui-edge-browser-smoke.cjs`。
- 不改 `workshop/renderer-v2.2.1.html`、M1 Ribbon shader、FXJ 游戏配置或任何用户真实素材。

**当前结论：P1 工程实现与自动化验证通过，等待 Owner 视觉验收；不得据此宣称 Cocos/小游戏生产 Gate 通过。**
