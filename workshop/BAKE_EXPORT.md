# FXJ-001｜透明序列帧与 Cocos Creator 2.4 Sprite Atlas 烘焙

## 现状（2026-11-01）

本工具是**现有灵气 VFX 编辑器的独立导出扩展**，不是新的一套编辑器，也不是 Spine 骨骼转换器。保持当前 Ribbon 路径、雾丝、移动光头、Bloom、粒子、丹田、人物受光及单次突破编排；导出功能仅在本地开发工作台 `/editor` 加载，正式游戏 `/game` 和单文件 `build-demo.cjs` **不携带导出器**，不会扩大游戏包体。

源文件：

- `renderer-v2.2.1.html`：新增 `window.__FXJ_VFX_BAKE`，使用原渲染器按秒精确绘制，可快照/恢复编辑器状态（不增加撤销历史）。
- `vfx-bake-export.js`：界面、两遍扫描固定 Alpha 边界、逐帧 PNG 采集、ZIP、图集、Cocos2D `.plist`。
- `dev-server.cjs`：仅 `/editor` 加载该扩展；`/vfx/vfx-bake-export.js` 提供本地 JS。

## Windows 操作

1. 在本仓库根目录运行 `node projects/FXJ-001/prototype/html/vfx/dev-server.cjs`，或双击 `vfx/START_VFX_WORKSHOP.cmd`。
2. 用 Edge / Chrome 打开 `http://127.0.0.1:8787/editor`。确认 WebGL2 可用。默认拒绝 Canvas2D 降级导出；仅在勾选“允许 Canvas 2D 降级导出（仅验证格式）”时才会生成低画质测试 ZIP。
3. 调整并检查 VFX。展开 **「⑦ 透明序列帧 / Cocos 2.4 图集导出」**。
4. 选持续挂机 / 突破演示、导出形式、时长、FPS、分辨率和图层。第一次建议 **突破 3 秒、15 FPS、50%、前景+后景+丹田、Atlas 最大 2048**。
5. 点击 `开始导出 ZIP`。ZIP 会包含 `manifest.json`、`README.txt` 和 PNG 序列帧或图集 PNG+plist。导出结束编辑器恢复原曲线/参数/演示状态；不会修改 `published-config.json` 或自动发布。
6. 解压后先观察首尾帧、透明边缘与图层衔接，再导入 Cocos。

## 数据契约

- 输出采样在 `t=i/FPS`，`i=0..frameCount-1`，不取到结束后的重复端点。`frameCount=ceil(duration*FPS)`，**单次导出上限 240 帧**，且像素工作量上限为 2.4 亿像素（帧数×输出宽×输出高×图层数）。
- 4 个图层：`behind` 后景、`front` 前景、`core` 丹田、`actorlight` 角色遮罩受光（上传透明人物 PNG 才有有效像素）。不要烘焙人物或房间底图。
- 原始舞台 `750×1334`，默认 50% 资源为 `375×667`。整个动画同一图层统一裁剪矩形，保留 8px 软边 padding、帧间不跳动；绝对舞台位置与偏移记录在 `manifest.json`。
- `sequence/图层/fxj_图层_0000.png` 等为透明 PNG。`atlas/图层_00.png` 与匹配的 `图层_00.plist` 是 Cocos2d-x 风格 Atlas（无旋转、固定统一裁剪），每页最长 2048。帧名例如 `fxj_front_0000.png`。
- Cocos 2.4 官方导入：将同名 `.plist` 和 `.png` 一起拖入 Assets，展开 Atlas 可以查看 SpriteFrame 子资源。多页图集每页都要导入。导入后检查 **SpriteFrame 顺序、尺寸、原始偏移和图层 z-order**。
- `manifest.json` 提供 `fps`, `duration`, `frameCount`, `layers[layer].crop`, `frames`, `atlases` 等；脚本实例见 `Cocos24BakedVFXPlayer.ts.example`。
- `SpriteFrame` 可以由 cc.Sprite 动画播放，但它没有变成 Spine 3.8 的骨骼/网格动画。做真正可变形骨骼需要重新制作网格和权重；不要盲目把成百 PNG 放入 Spine。

## 导出后对比预览

- ZIP 成功生成后，编辑器会保留一组 160×285 的轻量透明合成预览帧（只在当前浏览器会话内存中，不加入 ZIP）。
- 可切换“并排对比：实时 Shader / 烘焙”、“仅实时 Shader”、“仅烘焙序列帧”；播放、拖动时间轴和预览循环都使用同一 FPS / 时间点。
- 实时预览调用确定性渲染接口，开始时快照原编辑器，点击“结束预览并恢复编辑器”或切换到仅烘焙模式时恢复曲线、参数、时间和播放状态。
- 预览帧使用按需解码与最多 4 帧的 ImageBitmap 缓存，避免把所有完整分辨率帧常驻 GPU 内存。对比预览缩略图不代替最终 PNG 像素级检查。

## 导入 Spine 3.8 的两条路线

**版本边界：FXJ 的 Cocos Creator 2.4.11 对应 Spine 3.8。不要把 Spine 4.1/4.2 的 Sequence 附件工作流当成 3.8 可用功能。** Spine 4.1 才加入 Region/Mesh 的 Sequence 附件；Spine 3.8 仍可通过 Slot Attachment Timeline 手动逐帧切换附件。

### 路线 A：将 PNG 序列作为 Spine 帧动画

1. 在本编辑器选择“透明 PNG 序列帧”，导出需要的层（例如 front），解压 ZIP，取 `sequence/front/` 下的连续 PNG。**不要把 Cocos 图集的 `.plist` 当成 Spine atlas**；它们格式不同。
2. 建立 Spine 3.8 项目，将解压出的 PNG 放入项目图片目录，在 Tree 的 Images 节点设置 Images path。
3. 创建一个根骨骼和一个 Slot。将每帧 PNG 从 Images 节点拖入同一个 Slot，生成多个 Region Attachments；确认它们位置、尺寸和 pivot 对齐。
4. 在 Animate 模式下，按导出 FPS（例如 15 FPS）逐帧设置 Slot 的 Attachment key：第 0 帧显示 `fxj_front_0000`，第 1 帧显示 `fxj_front_0001`，依此类推。45 帧即约 45 个附件切换键。
5. 在 Spine Texture Packer 中将这些图片打成 Spine 自己的 atlas；导出 Spine 3.8 的 JSON（先用 JSON 便于排查）+ `.atlas` + PNG。
6. 将 JSON、atlas 文本和 PNG 一起导入 Cocos Creator 2.4.11，添加 Spine Skeleton 组件，把 SkeletonData 指向导入的 Spine 资源。

适用：短时突破、爆炸、闪光等对像素级还原要求高的动画。缺点：每帧一个 Attachment，时间线和资源数量会明显增加；三层 45 帧就可能达到 135 张图片/附件。不要用这种方式做 16 条长期循环灵气。

### 路线 B：单张灵气纹理 + Spine 网格变形（更推荐做挂机流束）

1. 从 VFX 视觉中准备一张干净的透明 Ribbon 纹理：保留雾丝软边、亮芯和必要的纵向纹理，不带人物、背景、丹田 UI 或完整舞台。当前 PNG 序列可以用于挑选基准帧做概念验证；正式资产最好单独制作稳定的基础纹理，不要直接把整段帧序列塞进网格。
2. 在 Spine 3.8 中把 PNG 作为 Region Attachment 导入，选中附件启用 Mesh。
3. 沿光带长度布置少量顶点和三角面，优先使用低密度网格；添加约 3–5 根沿流束分布的骨骼，让相邻骨骼影响相邻顶点。
4. 绑定权重并清理影响骨骼数量，再通过骨骼旋转/平移和少量 Deform keys 做流动、摆动、收束、丹田汇聚。尽量用权重驱动，避免大量逐顶点 Deform keys。
5. 对形状相近、只需换纹理的流束，使用 Linked Mesh 复用源 Mesh 的顶点、UV、权重和可继承的 Deform 时间线；Linked Mesh 不是序列帧播放，也不会自动复现原 Shader 粒子。
6. 导出 Spine 3.8 JSON + Spine `.atlas` + PNG，按上述方式导入 Cocos。

适用：持续挂机的少量主光带、法阵边缘、环绕灵气。优点：运行时可变形、骨骼和纹理可复用；缺点：需要重新设计网格/权重，程序化噪声、Bloom、动态粒子和复杂体积雾不会被自动转换。Mesh 附件需要 Spine Professional，Spine Essential 不提供 Mesh。

### Spine 与当前 Cocos 图集的区别

| 资源 | Cocos Sprite Atlas 导出 | Spine 3.8 导出 |
|---|---|---|
| 动画数据 | `manifest.json` + 帧序号 | `.json/.skel` 骨骼与动画 |
| 图集描述 | `.plist` | `.atlas` 文本 |
| 纹理 | PNG | PNG |
| 运行时 | SpriteFrame 播放器 | Spine Skeleton 组件 |
| 网格变形 | 不支持 | Mesh + bones/weights |

**当前导出器没有一键生成 Spine 工程/JSON/Atlas 的功能。** 它输出的透明 PNG 是 Spine 的源素材；Spine 的骨骼、Slot、Mesh、权重、动画和自己的 Atlas 仍需在 Spine Editor 中制作和导出。

## 质量与性能注意

- 当前程序化效果使用 WebGL2 RGBA、`preserveDrawingBuffer`，采样层内联透明 PNG，不采用浏览器录屏与抠黑底。
- Glow/Bloom 可能出现 Alpha 预乘/未预乘混合差异；导出后须在深色与浅色背景各检查一次。若光晕被黑边包裹，检查 WebGL2 画布 Alpha 与 Cocos 材质 BlendFactor，而不是简单扩大光带。
- **挂机无限运动不等于无缝循环序列帧**：首次烘焙仅提供固定时间截段，manifest 的 `seamless:false`，需要后续闭环运动或跨周期交叉淡化之后才能认定无缝。
- 单页 2048² RGBA8 理论显存约 16MiB，若有 10 页约 160MiB，帧动画并不天然省显存。减少分层数量、画质与帧数，合理分档；Atlas 总页数应当纳入性能预算。
- 这仍是 **HTML / 编辑器产物**：Cocos Creator 2.4.11 导入与微信/抖音真机尚未执行，不能称为移动端性能通过。

## 验证记录

- 本轮运行浏览器模拟编辑器：Atlas 12 帧×3 层的 PNG、plist、ZIP 校验通过；序列帧 6 帧×3 层 PNG 与透明像素校验通过；`plistlib` 解析通过；导出后原编辑器模式恢复；浏览器没有 JS 异常。
- **证据限制**：模拟渲染器是合成的透明圆形，用于验证导出算法与容器格式，并非实际灵气 WebGL2 画质验收。当前自动化 Chromium 未提供 WebGL2，必须在 Owner 本地实际编辑器检查 15 FPS/20 FPS 和低端性能档的画质。
- 下一阶段按用户审核结果决定是否开发：真正无缝循环导出、Sequence Frame 融合降采样、素材自动裁剪 Cocos Node 自动布局、Spine mesh 模板（不做自动骨骼转换）。
