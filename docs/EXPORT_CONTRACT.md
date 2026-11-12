# 资产出口契约

STATUS: BASE_EXPORT_CANDIDATE / SEAMLESS_AND_SPINE_NOT_IMPLEMENTED

## 当前候选实现（来自原 PR #52）

- `workshop/vfx-bake-export.js`：透明 PNG 序列帧、.plist / PNG Atlas、分层 ZIP 和 `manifest.json`。
- 类型：`behind`（后景）、`front`（前景）、`core`（丹田）、`actorlight`（角色专属动态受光）。
- 设计坐标：750 × 1334；导出比例 25%/50%/100% 候选；允许 12/15/20/24/30 FPS。
- 每层统一裁剪范围和锚点；发布/导出必须可恢复编辑器的原始参数。
- 现有挂机截段 **`seamless:false`**；不能当作无限循环通过。

## 当前导出对比功能

最新版 `workshop/vfx-bake-export.js` 已与旧仓库合并后的源码对齐，导出后支持实时 Shader / 预烘焙透明动画并排预览、同步时间轴及恢复编辑器状态。此对比预览还没有在 Owner 的真实 WebGL2 环境通过画质验收。后续导出逻辑拆分到 `src/export/**` 时必须保持 PNG、Atlas、manifest、裁剪/锚点和恢复行为不变，详见 `docs/MODULAR_ARCHITECTURE.md`。

## 拟议产物标识（未全部实现）

```json
{
  "assetId": "fxj.cultivation.qi.ribbon.v1",
  "sourceEditorCommit": "<source-commit>",
  "sourceConfigHash": "<sha256>",
  "target": "cocos-creator-2.4.11",
  "runtimeType": "atlas|spine38-pack|realtime",
  "layers": ["behind", "front", "core"],
  "fps": 15,
  "durationSec": 4,
  "loopPolicy": "off|periodic|crossfadeTest",
  "seamless": false,
  "seamVerified": false,
  "qualityTier": "candidate",
  "fallbackId": null
}
```

这只是未来资产契约示例，不是目前导出器自动输出的数据。现有 `FXJ_VFX_BAKED` v1 manifest 优先保持向后兼容，增量增加字段。

### 真正无限挂机下一步

先做一条亮芯 `T=4s, FPS=15` 的周期化时域技术验证（`F(0)` 与 `F(T)` 数值状态和边界像素对比），再决定多条流束和雾层如何分组烘焙；不会直接截取任意 4 秒并设置 seamless:true。不得把一次性突破 showcase 强行设置循环。

### 包体/纹理验证

要求记录图集页数、RGBA8 驻留尺寸、裁剪率、峰值显存、Draw Calls、CPU/GPU 和目标机实测。PNG ZIP 小不等于显存小。Spine 两条路线另见 `SPINE_3_8_TWO_ROUTES.md`。
