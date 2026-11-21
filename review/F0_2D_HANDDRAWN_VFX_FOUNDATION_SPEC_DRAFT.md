# FXJ-VFX-Editor｜F0 2D 手绘 VFX 基础元素与操作体系规范

- 状态：`DESIGN_DRAFT / PLAN_ONLY / OWNER_REVIEW_REQUIRED`
- 日期：2026-11-21
- 仓库：`azapocai/FXJ-VFX-Editor`
- 本次核验分支/HEAD：`develop @ b45d1d971b632098301f242da87700a6d29c0e97`
- 任务边界：只做设计，不改变生产代码、不修改 `AGENTS.md`、不提交或推送 GitHub、不启动 F1
- 优先使用场景：**2D UI 特效、2D 技能特效、带手绘造型感的可编辑效果**
- 首要用户：AI Agent；人工用户负责导入、局部调整、审核、导出
- 第一份造型参考：用户上传的 `手绘练习.psd`（6816×5740；以合成预览和局部截图核对实际内容）

> 本文区分 **[源图可观察]**、**[需求推导]**、**[设计候选]**。PSD 反映的是透视结构、形体翻转、条带与不规则曲面练习，不等于已验证的 VFX 材质或笔刷系统。

## 0. 结论与非目标

**产品边界：2D-First，且现阶段仅构建 2D 特效编辑器。** 不建设 3D 场景树、三维摄像机、真实 3D 灯光、体积模拟、通用模型导入、3D 粒子物理。允许二维 XY 网格、UV、梯度明暗、透视投影的预设变形，形成具有立体观感的 2D 表面或条带；所有可导出内容仍归属于 2D 渲染平面。

核心理念：**先生成基础形状，再添加可撤销的操作，并逐项预览；最后组合成完整特效。** 基础对象不等于预制的「火焰 / 闪电 / 爆炸」特效。预设是基础对象、操作、动画和合成关系的可复用组合。

**本轮不做：**直接制作一个成品火焰、不创建完整 BoneGyre 复刻、不重写 Ribbon、不给插件接入运行时代码、不提出已验证的性能结论。

## 1. 来自手绘 PSD 的可观察形态

| 练习项 | [源图可观察] 视觉构成 | 可转化的 2D 表达 [设计推导] | 注意 |
|---|---|---|---|
| 各角度立方体 | 多种方向的方体，边与轴线指示透视关系 | 多边形、分面填充、顶点编辑、透视四边形 | 不是必须生成真 3D 盒子 |
| 方体扩充 | 多体组合与遮挡关系 | 多形状分组、局部层级、局部遮罩、分区着色 | PSD 对布尔运算没有直接证明 |
| 几何体翻转 | 柱、锥、棱锥、环状及组合形体 | 椭圆、扇形、自由多边形、投影形变、局部光暗 | 避免将阴影分区理解为 PBR 光照 |
| 条带速写 | 弯折、绕圈、螺旋、前后遮挡与明暗差异的带状体 | 中心曲线、宽度曲线、2D Ribbon、分段遮挡、UV | 是第一优先验证对象 |
| 不规则曲面体 | 布面似的弯曲、折叠、起伏、局部遮挡 | 可编辑轮廓 + 2D 网格顶点形变 + 纹理 | 大面积柔性形变先限定网格尺寸 |

**源图不包含的直接证据：**动漫手绘特效的笔尖收锋算法、笔刷散点分布、描边生成算法、Alpha 遮罩规则、动画曲线、粒子模拟和 Spine 导出机制。下文涉及这些均为产品设计需求/技术候选，后续须以 PoC 验证。

## 2. 对象模型：分清载体、外观、操作、动画、合成

一个工程的逻辑骨架建议为：

```
EffectDocument
  Stage (size, fps, transparentBackground, seed)
  Assets[] (texture / brush / masks)
  Nodes[] (Shape | Sprite | ParticleEmitter | Group)
    Geometry/Source (Path | Primitive | Ribbon | Mesh2D | Image)
    Appearance[] (Fill | Stroke | Brush | Outline | Glow)
    Modifiers[] (Transform | UV | Deform | Mask | Reveal | Repeat...)
    Tracks[] (targetProperty -> keyframes/curve)
    Relations[] (parent, mask, follow, attachment)
  RenderOrder[] / Compositing / ExportProfile
```

这是**数据域的概念结构**，不是当前仓库已存在的文件格式或 API。版本、字段、顺序应通过 F0 后续审查锁定。

### 2.1 基础对象（Node）分类

| 对象 | 是什么 | 首轮能力 | 优先级 |
|---|---|---|---|
| `Path2D` | 由直线/二次/三次 Bézier 组成的开放/闭合路径 | 编辑控制点，闭合判断，长度/切线采样 | P0 |
| `Shape2D` | 闭合轮廓/规则形状 | 圆、椭圆、矩形、多边形、填充 | P0 |
| `Stroke2D` | 附着路径的笔迹表现 | 宽度、收尖、Cap/Join、颜色与路径显现 | P0 |
| `Ribbon2D` | 中心路径生成的可变宽度带状面 | 两侧边缘、分段形变、内外侧着色 | P0 |
| `Sprite2D` | 图像面片 | PNG、锚点、UV 基础操作 | P0 |
| `Group2D` | 变换与关系容器 | 父子层级、局部坐标、排序 | P0 |
| `Mesh2D` | 拥有 XY+UV 的二维三角网格 | 局部顶点偏移、图像映射 | P1 |
| `ParticleEmitter2D` | 粒子生成行为源而非静态几何 | 使用 Shape/Sprite 作为粒子外观，数量/寿命 | P1 |

**类型约束：**路径为数据对象，可被 Stroke、Ribbon、MaskPath 等引用；`ParticleEmitter2D` 不是「平面」的一种；`Mesh2D` 不意味着进入三维场景。

### 2.2 Appearance：手绘特效外观

| 能力 | 最小定义 | 约束与验收重点 | 优先级 |
|---|---|---|---|
| Fill | 单色、线性/径向渐变、分面填充 | 颜色与 Alpha 可序列化 | P0 |
| Stroke | 路径描边、线宽、端点、拐角 | Round/Butt/Square；Miter/Bevel/Round | P0 |
| Width Profile | 宽度沿路径弧长变化 | 独立于动画时间曲线，支持两端收尖 | P0 |
| Outline | 从形状或 Sprite Alpha 边界提取 | 内/外/居中位置，边缘抗锯齿与可重复性 | P0 |
| Brush Preset | 印章笔刷、笔触纹理、压感模拟 | 使用固定随机种子；不能依赖真实压感设备 | P1 |
| Double Outline | 双线/多层描边 | 分别调宽度、颜色和顺序 | P1 |
| Handdraw Roughness | 沿弧长扰动形状边缘、疏密变化 | 不等于每帧纯随机噪声；需时间稳定 | P1 |
| Glow | 可选泛光/亮芯 | 可关闭，以便低端平台用烘焙替代 | P1 |

重点区分：**宽度曲线（空间弧长 s）≠ 属性关键帧（时间 t）**。例如可变宽度剑气在 t 时整体缩放，但笔锋形状仍由 s 上的宽度函数定义。

### 2.3 Modifier：与对象分离的可组合操作

| 操作 | 输入 | 输出 | P0 最小行为 |
|---|---|---|---|
| Transform | 所有可绘制节点 | 变换后节点 | 平移、旋转、缩放、锚点、父子坐标 |
| UV Transform | 具有 UV 的 Sprite/Ribbon/Mesh | UV 映射 | Offset/Scale/Rotate，定义 Wrap/Clamp |
| Path Reveal | Stroke/Ribbon/Path | 可见路径区间 | Start/End 沿弧长逐段显现 |
| Mask Alpha | Raster/Vector Node + Mask | 裁切结果 | 单一 Alpha 遮罩，支持反相 |
| Outline Extract | Shape/Sprite 的 Alpha | 路径或描边缓存 | 内/外/居中描边，不污染原始纹理 |
| Deform | Ribbon/Mesh2D | 变形几何 | 控制点偏移、沿法线波动，确定性 |
| Visibility | 任意节点 | 显示状态 | 透明度曲线和显隐开关 |
| Blend | 相邻图层/目标层 | 合成层 | Normal / Additive，明确预乘 Alpha |
| Repeat | Node | 多个实例 | 延迟加入，需确定实例数量与随机种子 |
| Boolean Shape | 闭合 Path/Shape | 合成轮廓 | P1，Union/Intersect/Subtract 后单测 |
| Distortion | UV/网格/区域图 | 扭曲场 | P1，独立采样与边界规则 |
| Particle Forces | 粒子模拟状态 | 新的粒子状态 | P1，独立于形状/笔刷 |

**操作顺序原则：**不允许任意类型操作「拖动即可生效」。先做固定执行阶段，再在同类阶段内调整顺序。候选顺序：

```
1 取得基础几何 / 资源（source）
2 几何形状操作（path edits / local deformation）
3 外观构建（fill / brush / stroke / outline）
4 UV / 材质采样与程序纹理
5 路径显现、局部透明度
6 Mask / Clip（区分局部和组级遮罩）
7 节点局部和父级 Transform
8 图层排序 / Blend / 可选后处理
9 透明帧输出
```

**需要在后续合同明确的例外：**局部遮罩与组级遮罩处于不同阶段；Stroke 沿路径采样可能在几何阶段生成轮廓；Outline 用于 Mask 前或 Mask 后产生不同效果，必须通过明确的 `outlineTarget` 策略而不是隐式交换处理顺序。

## 3. 手绘关键能力合同（PoC 候选）

### 3.1 Path2D + Stroke2D

- `Path2D` 提供稳定点 ID、闭合标记、控制点坐标、合法性验证、路径弧长采样和法线。
- `Stroke2D` 通过 `pathRef` 引用路径；支持前后收尖、空间宽度曲线、笔刷采样间距、边缘抖动种子。
- 开放路径：Cap、Join、折线尖角；闭合路径：默认无端帽，Join 与首尾连接连续。
- 默认抗锯齿；必须在 64/128/256/512 图标尺寸下看形体是否完整，不能只在大图好看。
- 路径显现的作用域在 Stroke 轮廓上，不能把显示进度偷换成均匀擦除包围矩形。

### 3.2 Ribbon2D（从 PSD 的条带验证）

- 输入为中心线和空间宽度曲线，输出二维带状网格（XY+UV）。
- 支持弧长采样、曲率自适应采样、左右边缘、颜色渐变、局部反转/交错的图层排序。
- 「扭转 / 折叠 / 前后绕圈」第一版通过 **二维切分、遮罩与分面明暗** 表达；不实现三维透视矩阵堆栈。
- 防止急转弯、路径回折时网格自交导致的闪断；先明确失败报告，再决定自动修复策略。

### 3.3 Outline 与 Mask

- Outline 从 Vector Shape 或 Sprite Alpha 输出**单独的可编辑外观/图层**；原图保持不变。
- Mask 支持单层 Alpha、反相和对象层级的局部/组级范围。
- 输入贴图透明像素与选区遮罩不能混为一谈；导入图像本身可以有 Alpha，也可以再叠加 Mask。
- 边缘质量验证：透明输出不带背景；内描边不越界，外描边不误侵入主体；缩放不会严重锯齿、漏光或抹去薄笔锋。

### 3.4 时序与动画

- 每个可动画属性都有语义与类型；定义 `timeSeconds` 或帧坐标，不能两套时钟。
- Transform、Alpha、Mask Reveal、UV Offset、Stroke Width 的关键帧可独立寻址。
- 指定时间直接求值时不依赖「从第 0 帧手动播放到该时刻」的 UI 动作。
- 同一工程/seed/time 输入应产生一致输出；循环端点相同和视觉无缝要分别验证。

## 4. AI-First 统一业务接口（设计候选，非现有接口）

不允许 AI 通过操作 DOM 或直接改编辑器内部 JS 对象绕过 Schema。GUI、CLI、MCP、HTTP 共享一个 Domain Core，支持工作副本和事务。

| 操作族 | 候选语义 | 必备约束 |
|---|---|---|
| Discovery | `list_capabilities`, `get_schema` | 可发现类型、版本、参数与兼容性 |
| Project | `create_project`, `open_project`, `validate_project` | 版本、工作区限制、数据完整性 |
| Node | `add_node`, `remove_node`, `set_parent`, `reorder_node` | 类型、引用、循环依赖检查 |
| Path | `create_path`, `edit_path_points` | 稳定点 ID；曲线/闭合约束 |
| Appearance | `apply_stroke`, `apply_fill`, `apply_outline` | 材质类型/参数校验 |
| Modifier | `add_modifier`, `patch_modifier`, `set_mask` | 输入输出类型约束、作用域 |
| Animation | `set_keyframes`, `set_curve` | 目标属性路径、固定时钟 |
| Preview | `render_node_at`, `render_composite_at` | 节点隔离、时间、透明背景 |
| Export | `validate_export`, `export_sequence` | 锚点、尺寸、Alpha、manifest |
| Revision | `get_diff`, `apply_changeset` | `expectedRevision`、dry-run、幂等键 |

必须支持一次**只修改一个元素或一个操作**，而不是提交「生成完整特效」大指令。所有写操作要返回 revision、changedPaths、warnings、可回滚标识；发布正式素材另获授权。

### 候选最小工程片段（不是已锁定格式）

```json
{
  "format": "VFX_COMPOSITION_DRAFT",
  "schemaVersion": 0,
  "stage": { "width": 512, "height": 512, "fps": 30, "seed": 1042 },
  "nodes": [
    {
      "id": "slash-main",
      "type": "Ribbon2D",
      "geometry": { "pathRef": "slash-path", "widthProfileRef": "taper-01" },
      "appearance": [{ "type": "Fill", "color": "#fff4c5" }],
      "modifiers": [
        { "type": "PathReveal", "start": 0, "end": 1 },
        { "type": "MaskAlpha", "maskRef": "slash-mask" }
      ],
      "tracks": ["slash-reveal", "slash-fade"]
    }
  ]
}
```

**不可依据此示例直接编写正式序列化器。** 必须先冻结 ID、引用、动画属性路径、资源包、未知字段往返和迁移策略。

## 5. 用两个案例验证复用，不以完整视觉成品作为 F0 成功条件

### 案例 A：UI 符纹 / 边缘激活（UI）

**组成：**若干闭合路径 + 圆环/几何纹样 + Stroke/Outline + Alpha Mask + Path Reveal + Loop + Additive。

**最小验收：**
1. 以 AI 接口创建一个圆环和四段装饰曲线。
2. Stroke 宽度和颜色独立可改，关闭/开启 Outline 后其他对象保持不变。
3. 遮罩只显示指定弧长或区域，其他元素不受误裁切。
4. 关键帧控制路径显现与渐隐；可暂停并直接跳到任意帧。
5. 导出透明 PNG 和序列帧候选；尺寸/锚点稳定；小尺寸仍可识别主要轮廓。

### 案例 B：手绘剑气 / 条带（Skill）

**组成：**一条 Bezier 中心线 + Ribbon2D + 两端收尖 Width Profile + 分面明暗 / 填充 + Noise Deform + 速度 / Scale / Alpha 动画 + 少量独立划痕线（不要求 F0 做粒子）。

**最小验收：**
1. 改变中心线后，Ribbon 左右边缘跟随更新，UV 不明显断裂。
2. 仅改变 Width Profile 能产生不同刀锋，不重建整个特效。
3. 仅改变 Deform 强度可比较前后结果，并可撤销。
4. 导出相同尺寸/锚点的透明序列，指定 seed/time 可重放。
5. GUI 导入 AI 生成的工程，只改一条曲线后保存；AI 再读取时能保留其他参数。

### 两案例必须证明的共用能力

- 复用同一套 Path2D、Stroke/Outline、Mask、Transform、Track、Blend、Save/Load 和 AI API。
- 允许不同 Geometry（符纹 Path 与剑气 Ribbon）通过同一个 Inspector/时间轴接口修改。
- 分别提供**原子级预览、单对象预览、整体验收预览**。
- 若两个案例要复制大段专用代码，应判定「通用性 Gate 未通过」。

## 6. 分阶段建议（仅锁顺序，不等于授权实施）

| Gate | 目标 | 核验方法 |
|---|---|---|
| F0-A | PSD 证据与基础元素分类 | 源图对照表，不混淆观察与推断 |
| F0-B | 类型系统、操作顺序、API、文件草案 | 静态审查 + 反例矩阵 |
| F1-0 | Path2D/Stroke2D/Shape2D 基础引擎 | Node 单测 + 浏览器截图与几何反例 |
| F1-1 | Ribbon2D、Width Profile、基本变形 | 条带宽度与连续性测试 |
| F1-2 | MaskAlpha / Outline / UV / Blend | 透明度、锚点、缩放与遮罩回归 |
| F1-3 | Timeline / Revision / AI 操作适配 | 任意时间、往返、冲突、失败回滚 |
| F1-4 | UI 符纹 + 手绘剑气组合案例 | 两案例共用核心与独立可编辑性 |
| 后续 | 笔刷纹理、粒子、力场、复杂形变、Atlas/Spine 路线 | 单独授权、独立 Gate |

跨阶段保留原版 Ribbon 视觉金标准、v3 配置保护、模块化边界、浏览器优先，以及 Cocos Creator 2.4.11 与 Spine 3.8 双路线（S-A / S-B）；这些属于现有仓库正式合同，不能因新设计直接改写。

## 7. 风险及必须写明的反例

| 反例 | 预期行为 |
|---|---|
| 对未闭合 Path 施加 Fill/布尔 | 明确错误或显式自动闭合选项，不能偷偷改变原始路径 |
| 对无 UV 的 Stroke 执行 UV Offset | 类型错误，指示先使用支持 UV 的 Brush/Sprite/Ribbon |
| Ribbon 曲率过大导致自交 | 标注非法区域和诊断，不得静默闪断 |
| 内描边作用于极细形状 | 合法裁切并报告可能消失，不得污染其他层 |
| 多层 Mask 互相引用成环 | 拒绝提交，保持旧 revision |
| 开启显隐状态后丢失素材属性 | 禁止；显隐不得破坏源对象 |
| AI 使用旧 revision 覆盖人工新修改 | 冲突拒绝，提供 diff |
| 导入未知文件执行脚本 | 拒绝脚本执行；安全验证纹理/路径/资源引用 |
| SVG Path 巨量控制点、复杂布尔导致卡死 | 容量和耗时预算，报告失败或可取消 |
| 预览与导出不同一时钟 | Gate FAIL，保持候选状态 |
| 连续循环端点相同但运动有跳变 | 不得标 seamless:true，需邻近采样与人工验收 |
| Shader 与 Spine 资产被声称自动等价 | Gate FAIL，二路线单独对比 |

## 8. 必须先报 Owner 的治理冲突

当前 `AGENTS.md` 与 `docs/MODULAR_ARCHITECTURE.md` 仍将本仓库目标限定在 FXJ-001 特效，通用 2D VFX 与 AI-First 方向需要正式治理规则变更。**本草案只列修订建议，不改写原规则。** 建议保持 FXJ 作为首个垂直验证工程、旧视觉/存档不回归，但允许在规则审核通过后建设通用 Shape/Modifier 内核。

## 9. 可直接交给 Codex 的下一轮 F0（只读 / PLAN_ONLY）

1. 在本地核验当前 `develop` HEAD、工作树、`AGENTS.md`、架构合同；如果仓库已变化，重列审查基线。
2. 对 `手绘练习.psd` 做源图证据对照（必须由 Owner 提供可读副本，不能声称 Codex 已有该文件）。
3. 检查现有 effect registry、schema、renderer、UI-lab 与导出接口，按需读取代码；**不要**重写旧 Ribbon。
4. 形成 `ElementType`、`Appearance`、`Modifier`、`Track`、`Composition` 的候选接口和可组合性矩阵，注明未通过的反例。
5. 给出两个案例的最小 demo 设计与数据流、测试/回归列表、阶段依赖。
6. 明确 `.vfxproj`/`.vfxpack` 与 FXJ v3 profile 的隔离、导入导出和撤销冲突规则。
7. 独立列出 `AGENTS.md` 与架构合同的变更候选，等待 Owner 单独批准。
8. 交付文档候选及静态审核报告；**不执行 F1，不修改生产代码，不提交/推送**。

## 10. 本轮验证状态

- `手绘练习.psd` 及已有预览/放大图：**已在当前会话检查**。
- GitHub `develop HEAD` 与 `AGENTS.md`、README、`docs/MODULAR_ARCHITECTURE.md`、ADR-001、Spine 3.8 双路线：**已只读核验**。
- 新规范：**本会话设计候选**，不是仓库正式治理规则。
- Node / 浏览器 / 真实 GPU / Cocos / Spine / 小游戏：**本轮未执行**。
- GitHub 修改、commit、push：**本轮未执行**。

**推荐后续状态：`F0_FOUNDATION_SPEC_DRAFT_READY / GOVERNANCE_REVIEW_REQUIRED / F1_NOT_AUTHORIZED`**。
