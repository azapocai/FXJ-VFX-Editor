# F0｜2D 手绘基础能力矩阵

`DESIGN_CANDIDATE / PLAN_ONLY / F1_NOT_AUTHORIZED` · 2026-11-21 · `develop@b45d1d971b632098301f242da87700a6d29c0e97`

从可独立编辑的二维形态开始。AI 可建路径、图元和贴图，逐项施加外观、形变、显现与动画。人工通过相同 ID 接管单个点、笔触或关键帧。UI 符纹和剑气条带验证同一合同。设计输入为[任务包基础规范](../review/F0_2D_HANDDRAWN_VFX_FOUNDATION_SPEC_DRAFT.md)。

## 1. PSD 独立证据

**`DIRECT_COMPOSITE_INSPECTED`**。从本地原始 `review/手绘练习.psd` 读取 85,979,840 字节。原字节 SHA-256 为 `b34fbacbff9a00aa88306184b7839ae3b5fb789d3c4078c4dea22006a0701f35`。文件头为 `8BPS` v1、3 通道、RGB 8 位、**6816×5122**。使用现有 Python Pillow 解码文件内嵌的 3 通道合成像素，并查看等比缩至 1550×1165 的合成图。核验范围为文件头和合成图，图层编辑结构、混合模式和透明区域语义未核验。上游草案写的是 6816×5740。当前证据以这一副本为准，如 Owner 另有版本，按原字节哈希区分。

| 合成图区域 | 独立观察 | 产品推导 | F0 候选与证据边界 |
|---|---|---|---|
| 左上「各角度立方体」 | 灰阶方体及红蓝轴线，角度改变时可见面和边线不同 | 形状应按面与边分别可编辑 | 闭合 `Shape2D` 分面、独立 `Stroke2D`，预览辅助线单独显示 |
| 「方体扩充×5」行 | 可见标签、格线与数字，对应格基本空白 | 分组和遮挡可取证于下一行的组合几何 | 该行无完整的多体组合实例，Boolean 运算另行验证 |
| 「几何体翻转×10」两行 | 柱、锥、棱锥、环状开口及多体组合，有分面明暗与遮挡 | 需要椭圆、复合轮廓、分面着色与叠层 | 用轮廓、渐变、遮罩和排序表达。环状图片能启发孔洞夹具，无法证明具体填充算法 |
| 「条带速写×10」两行 | 波形、折返、盘绕的开口条带，多个例子有前后遮挡、两侧边缘及亮暗变化 | 优先验证中心线、空间宽度、边缘和分面可编辑 | `Ribbon2D`、稳定 UV、分段遮挡。P0 自交报告，重叠表现可由多个有效片段组合 |
| 底部「不规则曲面体×5」 | 可见布面状弯曲、褶皱、明暗变化和遮挡 | 有局部形变与假透视需求 | 先做 2D 带状面法线偏移。可编辑 XY+UV 网格留给 P1 |

笔尖收锋算法、刷印分布、Alpha Mask、动画、粒子和 Spine 导出属于产品推导或技术候选。该 PSD 用于形态对照，实际工程导入优先 PNG，矢量导入边界见[数据与 API 草案](F0_2D_HANDDRAWN_DOMAIN_API_FORMAT_DRAFT.md)。

## 2. 对象词汇与所有权

本候选使用设计像素、右向 X、下向 Y。对象几何位于局部空间，`pivot` 是局部变换枢轴，`Stage.anchor` 是导出对齐点。稳定 ID 由 Core 保留，重排、换资源、移动控制点均保留未删除实体 ID。路径是工程数据，无 Draw Order。绘制对象出现在节点树及所属合成顺序内。

| 对象 | 输入 → 输出和预览 | 坐标、锚点与可编辑项 | 依赖、无效状态及序列化 | 优先级 |
|---|---|---|---|---|
| `Path2D` | 直线、二次或三次 Bézier → 已定向曲线、弧长位置与切线。辅助预览显示点、手柄和法线 | 路径局部 XY。点、段、闭合、方向及闭合起点可编辑 | 独立 `pathId`、稳定 `pointId/segmentId`，保存拓扑、手柄和顺序。空路径、零总长或非有限坐标拒绝提交。未使用的合法路径可独立保存 | P0 · F1-0 |
| `Shape2D` | 规则图元或一组闭合轮廓 → 2D 面与覆盖率。预览面、孔和轮廓 | 节点局部 XY + pivot。圆/椭圆、矩形、顶点或 `pathRef` 可编辑。圆环可用两条闭合轮廓 | `nodeId` + 有序 `pathId` 列表和填充规则。开放、退化或不合法的自交轮廓拒绝；双色分面用多个面和 Fill。缓存不入盘 | P0 · F1-0 |
| `Stroke2D` | `Path2D` + 一个启用的 `Stroke` 外观 → 笔迹覆盖率及每段弧长位置。预览 Cap/Join 和显现区间 | 节点局部 XY + pivot。颜色、宽度、收尖、接缝和端帽可改 | `nodeId`、`pathRef`、`appearanceId`、可选 `widthProfileRef`。零宽或未绑定有效 Stroke 拒绝。完整闭合笔迹无端帽。P0 无 UV | P0 · F1-0/F1-1 |
| `Ribbon2D` | 曲线中心线 + 空间宽度 → 左/右边界与 XY+UV 条带。预览中心线、边界、网格和自交定位 | 局部 XY + pivot，`u` 沿中心线，`v` 跨两侧。可改中心线、宽度节点、分面填充、确定性法线偏移 | `nodeId`、`pathRef`、`widthProfileRef`、外观/操作 ID。P0 只接受开放且可求切线的中心线；自交/翻面规则见 Gate。持久化源参数，不持久化三角形缓存 | P0 · F1-1 |
| `Sprite2D` | 已验证纹理 → UV 四边形或经授权的 Alpha 轮廓来源。预览纹理、轮廓与透明网格 | 局部 XY + pivot，原图像素尺寸与显示尺寸独立。换贴图、改尺寸、UV 参数 | `nodeId`、`assetId`、尺寸及角色。缺图或尺寸无效阻断导出。透明 PNG 可作绘制/遮罩/参考源，具体角色受约束 | P0 · F1-2 |
| `Group2D` | 父子关系和直属绘制顺序 → 隔离子合成。可独立查看组内、组遮罩、整体结果 | 局部 XY + pivot。可改子关系、顺序、组 Transform/Alpha/Mask/Blend | `nodeId`、唯一父关系及独立 RenderOrder；空组呈透明；循环和成员不一致拒绝提交 | P0 · 变换 F1-0，隔离合成 F1-2 |
| `Mesh2D` | XY、UV 和三角索引 → 可贴图面片。预览二维网格和纹理 | 局部 XY + pivot，顶点、UV、索引可编辑 | 未来保留顶点/面 ID 与拓扑，非法索引或翻面需诊断。P0 内部条带网格是派生缓存 | P1 候选 |
| `ParticleEmitter2D` | 发射率、寿命、seed、外观引用 → 随时间生成的绘制样本。预览发射区、实例和寿命 | 发射位于局部 XY，粒子坐标策略在后续合同明确 | 未来保存 `nodeId`、发射参数、外观引用和模拟版本。无效外观/寿命须诊断，瞬时实例作为求值结果 | P1 候选 |

## 3. 外观、操作、时间与合成

| 类别 | 能力 | 输入 → 输出 | 约束与导出边界 |
|---|---|---|---|
| Appearance | Fill | 有效闭合面 → 单色或线性/径向渐变。条带可用固定 `v` 区间划分明暗面 | 开放路径须显式闭合或生成合法条带后才有面；同一面内分区范围连续且无交叠 |
| Appearance | Stroke、Width Profile 与收尖 | 路径 → 可编辑笔迹。空间Profile `s ∈ [0,1]` → 全宽 | 开放 Cap/Join、闭合 Join、显式尖角限制。仅允许开放端点宽为 0，闭合端点宽度一致且正。整体宽度随时间可用独立时间轨道 |
| Appearance | Outline + Outline Extract | Shape 边界或 Sprite Alpha → 内/外/居中边带，具独立 ID、宽度与颜色 | 由 Outline 隐式调用其类型专用 `Outline Extract` 阶段。在遮罩前用源边界，Alpha 失败只影响相关外观与诊断。P0 PNG 烘焙；裁后再描边为后续语义 |
| Appearance | Brush Preset、手绘不规则边缘 | 版本化纹理/间距/压力曲线 → 印章笔迹；种子与 `s` → 稳定边界扰动 | P1，叠刷、边缘抖动、纹理授权和采样独立验证。P0 手绘条带由收尖、分面和受控 Noise Deform 表达 |
| Appearance | Glow | 已绘覆盖率 → 可选光晕 | P1，需定义扩边与输出预算。现有 `ui.edge-fx` Glow 保持插件局部实现 |
| Modifier | Transform、Visibility | 节点局部覆盖率 → 变换与 opacity/visible | Transform 通过父链求世界矩阵；隐藏不会删除任何对象字段。源 `Path2D` 通过点编辑改变局部坐标 |
| Modifier | UV Offset/Scale/Rotate | `Ribbon2D` / `Sprite2D` 的 UV → 材质采样坐标 | UV 有固定同阶段顺序及 wrap/clamp；无 UV 的节点给出类型错误。可烘焙；实时导出须有对应能力 |
| Modifier | Path Reveal | Stroke 或 Ribbon 的 `s` → 可见覆盖区间 | 开放/闭合规则见合同，可独立关键帧。不会更改源曲线、重铺 UV 或以矩形擦除 |
| Modifier | Mask Alpha | 目标图层或组 + 局部 Alpha 源 → 裁切后覆盖率 | 限单目标单遮罩、反相可用；组遮罩裁整组，导出透明输出；素材自带 Alpha 与遮罩均参与计算 |
| Modifier | Deform | Ribbon 中心样本、法线和确定性噪声 → 变形中心与边界 | 局部法线偏移为 P0，版号固定。P1 可扩展显式 2D 网格形变。编辑 Path 控制点走原子点命令 |
| Modifier | Blend | 节点/组及同合成空间下面的目标 → 合成覆盖率 | 单一枚举 `Normal/Additive`，属合成阶段。参考图与导出层分离。目标端叠加等效性单独验收 |
| Animation | Track / Keyframe | 时间 `t` + 允许寻址的属性 → 单时刻属性值 | 整数 tick、稳定实体/属性 ID、确定性 seed。独立于宽度空间曲线。动画采样结果可烘焙，轨道数据的目标端支持另验 |
| Compositing | Group、RenderOrder、PMA | 父链/组内成员及顺序 → 预乘覆盖率 → 透明 PNG | 固定组局部隔离，Normal/Additive 的数学和 PNG 出口由统一 Core/Renderer 合同定义 |
| 后置 | Repeat、Boolean、Distortion、粒子力场 | 有界实例、闭合复合面、有效 UV、粒子状态各有专用输入 | P1 分开立项。Repeat 数量和 seed 必须明确；Boolean 实现前定义孔、面和交叠；Distortion 定义采样边界；粒子力场有自己的状态验收 |

### 可组合性（P0）

✓ 表示直接支持。`源` 指通过下游可绘制对象消费，`供` 指可作遮罩供体。空格用「—」标明当前候选范围之外。`Outline Extract` 仅由有效 Outline 消费。

| 对象 | Fill | Stroke | 宽度/收尖 | Outline | UV | Reveal | Noise Deform | Mask Alpha | Transform/Visibility/Blend | 动画目标 |
|---|---|---|---|---|---|---|---|---|---|---|
| `Path2D` | 源，闭合 | 源 | 源 | — | — | 源 | 源 | 经 Shape 供 | — | P0 静态源 |
| `Shape2D` | ✓ | 经独立 Stroke | 经独立 Stroke | ✓ | — | — | — | ✓ / 供 | ✓ | Transform/Alpha/显隐/外观数值 |
| `Stroke2D` | — | ✓ | ✓ | — | — | ✓ | — | ✓ | ✓ | Transform/Alpha/显隐/Reveal/整体线宽 |
| `Ribbon2D` | ✓ | 经独立 Stroke | ✓ | — | ✓ | ✓ | ✓ | ✓ | ✓ | Transform/Alpha/显隐/Reveal/UV/形变幅度/外观数值 |
| `Sprite2D` | — | — | — | ✓ | ✓ | — | — | ✓ / 供 | ✓ | Transform/Alpha/显隐/UV/外观数值 |
| `Group2D` | — | — | — | — | — | — | — | ✓（整组） | ✓ | Transform/Alpha/显隐 |

## 4. 当前代码审计及复用入口

| 当前路径 | 证据状态与边界 | 候选复用 |
|---|---|---|
| [`src/core/effect-registry.mjs`](../src/core/effect-registry.mjs) | **已实现** Effect Plugin 元数据注册、唯一 `typeId`、正版本、`adapterKey`、参数映射。无文档模型、操作分派或 renderer 注入 | 保持现有插件入口。新增能力版本与类型由 Domain Core 公开，插件可引用同一能力；能力发现复用元数据模式 |
| [`src/core/parameter-schema.mjs`](../src/core/parameter-schema.mjs)、[`src/ui/parameter-panel-model.mjs`](../src/ui/parameter-panel-model.mjs) | **已实现** 标量校验/默认值/可见条件，未知覆写字段报错，面板输出纯数据；数值 `step` 是声明，通用值检查只看范围；颜色是 `#RRGGBB` | 复用标量面板和可见条件。复合路径、RGBA、曲线、结构化诊断由新文档 Schema 定义，格式往返另有保留策略 |
| [`src/effects/fxj-flow-ribbon/definition.mjs`](../src/effects/fxj-flow-ribbon/definition.mjs)、[`workshop/renderer-v2.2.1.html`](../workshop/renderer-v2.2.1.html) | **已实现的旧入口** 有冻结 renderer、16 路 v3 视觉链与 bake facade。插件 definition 参数组为空，只登记兼容身份 | 通过 legacy adapter 继续采样，避免重写 Shader 或将旧路由假设移入 `Ribbon2D` |
| [`src/effects/ui-outline-fx/contours.mjs`](../src/effects/ui-outline-fx/contours.mjs)、[`src/effects/ui-outline-fx/renderer.mjs`](../src/effects/ui-outline-fx/renderer.mjs)、`flame-renderer.mjs` / `flame-shader.mjs` | **运行 PoC** 阈值提取轮廓、多轮廓列表与主轮廓、闭合折线弧长采样；`/ui-lab` 选最大轮廓。glow/flow 为 Canvas2D，P2 fire 为 2D Alpha/上缘图辅助的 WebGL2 噪声场加 Canvas2D 合成，支持降级。通用开口 Bézier、孔/多组件选择和可编辑遮罩域仍缺 | 复用或对照测试阈值、闭环弧长、Alpha 输入及固定采样。新开放曲线和拓扑需要独立合同。P2 火焰字段保持插件所有权 |
| [`m1/src/UiLab.vue`](../m1/src/UiLab.vue)、[`mask-loader.ts`](../m1/src/ui-edge/mask-loader.ts) | **运行 PoC** 浏览器本地 PNG 读取、Alpha 检查、256 编辑输入适配 512 舞台、双画布与本页播放/export，未有可保存的组合工程 | 复用选材/对照交互、底图与 FX 分层；未来一个工作台时钟，无跨插件 rAF |
| [`m1/src/App.vue`](../m1/src/App.vue)、[`legacy-iframe.ts`](../m1/src/adapter/legacy-iframe.ts)、[`profile-edit-history.ts`](../m1/src/core/profile-edit-history.ts)、[`legacy-profile.ts`](../m1/src/model/legacy-profile.ts) | **已实现的限定范围** `/m1` 显式加载 v3，隔离 iframe 内存编辑 `width/intensity/echo`，全对象回读校验、失败恢复、撤销与候选 JSON 下载；无跨端 Revision、通用命令或发布 | 复用校验→候选→回读/失败收口的经验及 Inspector/状态呈现。新 Core 管自己的快照与原子事务 |
| [`src/export/zip-store.mjs`](../src/export/zip-store.mjs)、[`ui-edge-sequence.mjs`](../src/export/ui-edge-sequence.mjs)、[`workshop/vfx-bake-export.js`](../workshop/vfx-bake-export.js) | **已实现的候选出口** 通用 STORED ZIP 写入；UI Edge 固定 512 舞台、默认 24 帧 / 3 秒、`renderAt` 同源和端点像素检查，`seamless:false`；旧 exporter 独立具 PNG、分层 ZIP、PNG/`.plist` Atlas 和实时对比 | 可复用 ZIP 写入和 PNG 编码入口，通用帧时间/锚点/尺寸/manifest 来自新工程。ZIP 写器不能用作导入校验；旧出口保留格式与测试 |
| `docs/MODULAR_ARCHITECTURE.md`、`docs/ADR-001_EDITOR_TECH_STACK_2026-11-11.md` | **合同/规划** 可序列化 editor state、统一时轴、分层 renderer 和导出器均有规划。已落地范围以该 HEAD 源码为准 | 浏览器 + TS/WebGL2 + 本地 Node 受限服务；保持模块所有权和旧渲染视效金标准 |
| `src/` 与 `m1/src/` 审计范围 | **尚未发现通用实现** `EffectDocument`、`Path2D` 对象库、事务 Revision、共享求值器、组遮罩、AI 原子 API 或通用工程导入 | 这些是 F1 评审项。现有代码提供有限可复用能力和回归基线 |

两案例的共用实现判定与反例见[案例与 Gate](F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md)。各来源 Blob、现有测试及证据层级见[复核交接](F0_2D_HANDDRAWN_REVIEW_HANDOFF.md)。
