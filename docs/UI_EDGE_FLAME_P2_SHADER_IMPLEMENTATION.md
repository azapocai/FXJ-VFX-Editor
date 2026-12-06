# UI Edge Flame P2｜WebGL2 程序化灵焰场

STATUS: **P2_IMPLEMENTED_PENDING_OWNER_VISUAL_REVIEW**
DATE: 2026-11-13
REPO: `azapocai/FXJ-VFX-Editor`
LONG-LIVED BRANCH: `develop`
BASE: `9abdde9f212585413c476a44abdd773940e154ad`
SCOPE: 仅替换独立 `ui.edge-fx` 的 `fire` 主体生成方式；保留 glow/flow、原 FXJ Ribbon 与 UI Edge 参数/导出工作流。

## 1. 为什么从 P1 改路线

P1 的 Bézier 火舌即使改变数量、宽度与曲率，仍然容易形成规则尖刺。P2 的逐段纹理映射也出现了梳齿与断裂。问题不是参数，而是离散几何/切片映射本身容易暴露边界。

因此 P2 不再把火焰拆成一排独立几何体，也不再逐列旋转贴图，而是使用完整二维 Alpha 遮罩约束透明区域，并结合上缘距离场计算连续火焰密度。

## 2. 新技术结构

新增独立模块：

- `src/effects/ui-outline-fx/flame-shader.mjs`：WebGL2 fragment shader、Alpha 上缘映射纹理、噪声场和周期渲染。
- `src/effects/ui-outline-fx/flame-renderer.mjs`：上缘采样、Canvas2D 连续底流、WebGL2 火焰合成与火星。
  
工作流程：

1. 从 Alpha 主轮廓提取上缘路径，并对切线/法线做局部平滑。
2. 将图标主轮廓栅格化为 512×512 的二维 RGBA8 Alpha mask；采用 4 次纵向采样与横向覆盖率计算，保留边缘抗锯齿。
3. 同时生成 1D RGBA8 edge map，分别保存上缘 Y、边缘衰减及沿真实轮廓归一化的 U 坐标。
4. WebGL2 全屏 fragment shader 读取两张纹理：二维 Alpha mask 将火焰限制在图标外部；edge map 提供上缘距离及沿轮廓的采样坐标。
5. 使用多 octave value noise、周期 sin/cos、域扭曲和非均匀焰峰，生成连续火焰密度、宽度变化、卷曲与颜色温度。
6. WebGL2 离屏画布输出透明火焰主体，再合成到原 Canvas2D 特效层。
7. Canvas2D 继续绘制贴边金色底流与少量火星。
8. 现有烘焙器将实时结果烘焙成 24 帧透明 PNG；游戏运行时不需要 WebGL2。

**核心变化：火焰主体是连续噪声场；二维 Alpha mask 负责真实裁切，1D edge map 只负责定位上缘和轮廓方向。火焰峰数量按上缘实际宽度归一化，不再按整张画布计数。**

## 3. 参数默认值

| 参数 | 默认值 | 范围 | 用途 |
|---|---:|---:|---|
| 主焰峰数量 | 5 | 3–5 | 控制上缘宽波峰数量 |
| 主火舌高度 | 80 px | 8–80 px | 控制火焰场向外扩散距离 |
| 焰流厚度 | 16 px | 4–28 px | 控制连续底流宽度 |
| 卷曲扰动 | 64 | 0–100 | 控制噪声位移与火焰边缘扰动 |
| 边缘附着强度 | 82 | 0–100 | 控制根部贴边程度 |
| 连续焰流强度 | 78 | 0–100 | 控制主体火焰与底流强度 |
| 灵焰火星数量 | 14 | 0–60 | 独立火星点缀 |

仅在 `fire` 模式显示。glow/flow 不初始化 WebGL2 火焰上下文。

## 4. 验证结果

执行环境：box Linux / Node 24 / Chrome 157 / WebGL2 SwiftShader / Canvas2D。

- `npm test`：**7 PASS / 0 FAIL**。
- `npm run build:m1`：Vue TypeScript 检查与 Vite 构建 **PASS**。
- `tests/ui-edge-browser-smoke.cjs`：**18/18 checks PASS**。
- WebGL2 shader 实际执行并输出透明像素；不是仅检查 draw call。
- 512×512 二维 Alpha mask 实际上传到 WebGL2；测试确认图标内部为不透明区、外部为透明区，shader 火焰与不透明图标区域重叠像素 **0**。
- 上传新的透明 PNG 后会重建对应 Alpha mask；浏览器测试确认新遮罩与初始示例遮罩不同（19,845 个 Alpha 像素值不同）。
- 焰峰数量使用 edge map 的轮廓归一化 U 坐标，覆盖完整上缘，而不是按 512px 画布宽度计算。
- 火焰帧在 0s 与 3s 逐像素完全一致（diff = 0）。
- 0s 与 1.15s 有 32,839 个通道值发生变化，确认火焰动态不是静态叠图。
- 2.99s 与 0.01s 的近循环边界检查通过。
- 512² 特效层缩小至 256²、128² 后仍有可见像素。
- 测试星形 PNG 重新提取轮廓通过；无 JS/Console 错误、无 POST 请求。
- 24 帧透明 PNG ZIP 实际导出并校验通过：512×512 RGBA8、24 帧、CRC 正常、含透明像素；本次 ZIP 1,151,469 bytes。校验器标记 `loopCandidate=true`，但不声明 ZIP 首尾帧逐像素相同；实时渲染器的 0s/3s 端点已单独逐像素验证为相同。

以上是工程/浏览器验证，不代表正式美术验收或目标设备性能结论。

## 5. 降级与边界

- 编辑器预览的火焰主体要求 WebGL2；不可用时降级为柔和底流与火星，不伪造完整火焰效果。
- WebGL2 只用于编辑器实时预览与烘焙；导出的游戏资产仍是透明 PNG 序列。
- 当前 Alpha mask 与 edge map 采用最大闭合轮廓；多独立部件、内孔、复杂镂空及多个分离上缘策略仍未完整覆盖。
- 尚未使用 FXJ 正式突破按钮素材做 Owner 视觉验收。
- 尚未在 Cocos Creator 2.4.11、微信小游戏、抖音小游戏做导入、帧率、内存与真机测试。
- Cocos Atlas/.plist、SpriteFrame、AnimationClip 出口不在本轮范围。

## 6. 变更边界

- 新增 `src/effects/ui-outline-fx/flame-shader.mjs`。
- 重写 `src/effects/ui-outline-fx/flame-renderer.mjs`。
- 修改 `definition.mjs`、`renderer.mjs`、`m1/src/UiLab.vue`。
- 更新 `tests/ui-edge-flame.cjs`、`tests/ui-edge-core.cjs`、`tests/ui-edge-browser-smoke.cjs`。
- P1 历史文档标记为 superseded。
- 不改 M1 Ribbon shader、原 FXJ Ribbon、FXJ 游戏配置或任何用户真实素材。

**当前结论：P2 完整二维 Alpha mask + WebGL2 噪声火焰工程 Gate 通过；Owner 视觉 Gate 待验收。未合并 main，不宣称 Cocos/小游戏生产 Gate 通过。**
