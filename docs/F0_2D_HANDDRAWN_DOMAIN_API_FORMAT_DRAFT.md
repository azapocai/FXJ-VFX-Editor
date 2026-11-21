# F0｜2D 手绘工程数据、求值与原子接口

`F0-R3 / DESIGN_CANDIDATE / PLAN_ONLY / F1_NOT_AUTHORIZED` · 2026-11-21

GUI、CLI、MCP、HTTP 调用同一版本化 Domain Core。以 `EffectDocument` 快照和细粒度命令为输入，输出可检查的求值结果、事务差异和透明候选资产。以下为类型与语义草案，正式 `schemaVersion`、文件扩展名和传输细节尚待冻结。

## 1. 数据模型与引用

每个持久记录带稳定 `id` 和该类型的 `version`，文档另带 `schemaVersion`。以下 `V<T>` 表示这两个公共字段，`Ref<K>` 表示有类型的稳定 ID。顶层集合按 ID 键控，ID 不从数组下标、显示名或内容哈希生成。同项目跨保存保持 ID，删除后不复用。路径点、线段、空间采样点和关键帧同样有 ID。`revision` 在版本化工作区封套内，与格式版本及内容哈希分开。

```text
EffectDocument (id/projectId, schemaVersion, requiredCapabilities, extensions)
  stage: V<Stage> (width, height, anchorXY, durationTicks, fps, seed, loopMode)
  assets: Map<AssetId, V<Asset>> (kind, contentHash, bytes, mime, dimensions)
  paths: Map<PathId, V<Path2D>>
    (closed, startPointId, ordered SegmentIds, points/segments keyed by id)
    Point (id, version, x, y)
    Segment (id, version, fromPointId, toPointId, line/quad/cubic, local controls)
  widthProfiles: Map<WidthId, V<ArcWidthProfile>> (ordered WidthKnotIds, knots {s, width})
  nodes: Map<NodeId, V<Shape2D | Stroke2D | Ribbon2D | Sprite2D | Group2D>>
    base (kind, label, role, pivotXY, transform, opacity, visible, blend)
    Shape2D (primitive OR pathRefs[], fillRule)
    Stroke2D (pathRef, optional widthProfileRef)
    Ribbon2D (centerPathRef, widthProfileRef, optional imageRef)
    Sprite2D (imageRef, displaySize)
    Group2D (isolated composition with its own RenderOrder)
  appearances: Map<AppearanceId, V<Fill | Stroke | Outline>> (ownerNodeRef, typed fields)
  modifiers: Map<ModifierId, V<UV | Reveal | NoiseDeform>> (ownerNodeRef, typed fields)
  tracks: Map<TrackId, V<Track>> (Target, typed keyframes {id, version, tick, value, interp})
  relations: Map<RelationId, V<Parent | Mask>>
    Parent (childRef, parentRef | root)
    Mask (targetRef, providerRef, inverted)
  renderOrder: Map<ScopeId, V<RenderOrder>> (root or groupRef, explicit direct childIds[])
  exportProfiles: Map<ProfileId, V<ExportProfile>> (target, viewportSize, fps, tickRange,
    clipMode, layerSelection, encoding, anchorPolicy, outputQuality)
```

- 引用方向为 `Stroke/Shape/Ribbon → Path`（Ribbon/Stroke 可同时指向 `WidthProfile`），`Sprite/Ribbon → Asset`，`Appearance/Modifier → OwnerNode`，`Track → 记录内允许动画的属性`，`Child → Parent`、`Target → MaskProvider`，`RenderOrder → 合成域直属可绘制成员`，`ExportProfile → 舞台及待输出 FX 图层`。外观所有权的反向查询用索引生成。P0 每节点只允许一个启用的 Fill/Stroke/Outline（各自类型上限），条带分面是单个 Fill 的有序区间。每节点每种 UV、Reveal、Deform 至多一个。Transform、Visibility、Blend 直接存节点字段，Mask 存 Relation，编辑器仍在对应能力面板展示。
- `role` 为 `effect`、`maskProvider` 或 `referenceOnly`。遮罩供体只接受 Shape 或 Sprite，具有父关系/可编辑本地变换，且不占绘制顺序，不接受作为目标的遮罩、外观或其他 Modifier。辅助参考限定为 Sprite，只能在编辑器参考通道绘制。组和这些节点的逻辑父链用于求变换。每个 `effect` 节点恰好出现在其直属域顺序一次。删除仍有引用的对象必须先解绑，或在同一变更集中给出明确替代；禁止隐式级联。保存前检查引用存在、类型、成员完整性与父/遮罩联合依赖无环，报出涉及 ID 的边链。
- ID 寻址示例 `/paths/p1/points/k2/x`、`/appearances/a17/color`、`/relations/m1/providerRef`。诊断、编辑历史、变更差异均用稳定 ID，数组排序的变更记录到整个成员顺序字段。单次重排保持父关系和各稳定 ID。`set_parent` 原子改变原/新域成员和顺序，P0 保持本地值，世界位置允许变化。调用方要保留世界位置可显式提交相应局部矩阵成分并一并校验。
- 设舞台左上为原点，右向 X、下向 Y，局部长度为设计像素。`pivotXY` 与资源/节点原点独立，位置字段是 pivot 在父域的位置。局部矩阵按 `T(position) · R(clockwiseRadians) · S(scaleXY) · T(-pivot)` 计算，允许镜像，比例须可逆且有限。父链、遮罩和采样使用同一时刻的矩阵。Stage anchor 为归一化 `(ax,ay)` 基准，统一导出全幅。若以后启用固定裁剪 `(x0,y0,w,h)`，清单须存原舞台、偏移和原锚点，并以 `(ax*W-x0, ay*H-y0)` 像素表示裁后锚点，目标端归一化与 Y 轴转换由目标适配器负责。逐帧自动裁切留在后置。显示 DPR 与导出设计尺寸独立。
- 画布、像素、派生轮廓/网格、缓存、播放头、选中状态和渲染器句柄由运行时或 UI 持有。工程保存源参数、版本化 Preset 引用（P1）与资产标识。新 Core 的 `Path2D` 指领域数据类型，浏览器同名 API 只是潜在后端实现。

| 子类型 | P0 持久负载与校验 |
|---|---|
| `Fill` | `solid(RGBA)`、`linear(start,end,stops)`、`radial(center,radius,stops)`，条带可用 `facets([{vStart,vEnd,paint}])`。空间参数为局部设计像素，RGBA 为四个 `[0,1]` 分量，颜色持久化为 sRGB、插值前转线性。渐变点按归一化位置递增且覆盖两端；同一分面可调用已有三种 paint |
| `Stroke` | `color, baseWidth, cap, join, miterLimit`。无 Width Profile 则 `baseWidth` 为全宽；存在 Profile 时全宽取 Profile 样本，`baseWidth` 留作该笔的静态后备值，可动画的 `widthMultiplier` 单独缩放。Profile 节点 `s` 严格递增并含 0 和 1，闭合/开放端点规则不同 |
| `Outline` | `color, width, placement, outlineTarget`，Sprite Alpha 边界另带 `alphaThreshold`。`placement` 枚举 `inside/outside/center`。有非恒等 Sprite UV 时不允许启用该记录。Outline 记录始终独立可关停 |
| `UV` | `offsetUV, scaleUV, rotationRadians, wrap`，有限二维值与可逆比例，`wrap` 枚举 `clamp/repeat`。字段默认值和采样能力由 `get_schema` 返回 |
| `Reveal` / `NoiseDeform` | `startS,endS`；或 `amplitudePx, spatialFrequency, temporalFrequency, algorithmVersion`。Noise 幅度非负且有界，各频率为已声明的周期单位（每条路径、每秒）。零幅值为恒等操作 |
| `Track` / `Mask` | Track 的 Target 带写入值的类型（标量、向量、角度、颜色、布尔或 Reveal 区间）；不同类型的曲线不能互换。Mask 的 provider 通过 `maskProvider` 角色读取，供体轨道限 Transform，PNG 采原始 Alpha，Shape 采源几何覆盖率 |

### 格式与往返

- `.vfxproj` 候选是 UTF-8 JSON 工程快照，资产引用绑定在授权工作区，按 `assetId + sha256` 验证内容。`.vfxpack` 候选是带清单、工程 JSON 和内容寻址资产 `assets/<sha256>.<ext>` 的封装，供人工与 AI 离线交接；PNG 序列 ZIP 是另一类渲染产物。格式 magic、主/次版本和 required capabilities 由读取端先检查。版本 0 的上游演示 JSON 只是概念示例。
- 对支持的主版本，JSON-safe 未知非必需字段按记录和键原样保留其值与关联 ID（键序和空白可变）。受支持字段写入走 Schema 白名单，未知字段/扩展不参加求值，大小/深度同样受限；有未知语义标记的必需能力、未知记录类型或不兼容主版本，以只读原包保留并禁止求值、保存覆盖和导出，给出缺失能力。显式删除一条已知记录时才随记录删除其附带未知元数据；差异应显示这项删除。重复键、非法数字、冲突 ID 拒绝。
- 语义往返用规范化结构比较，并为每个资源核对哈希。有序点链、帧键和 RenderOrder 按原有顺序保存。已知迁移仅在独立草稿副本上显式运行并验证前后差异，保留旧字节。文件外部导入生成新工作区 revision 链并保留工程/实体身份；历史和冲突令牌是工作区元数据，跨工作区陈旧令牌无效。相同工作区 reopen 使用其已持久化 revision。
- 新工作区和编解码器独立于 FXJ `FXJ_VFX_CONFIG` v3、`draft.local.json`、`published-config.json`、`local-backups/`，拒绝以 v3 作为新工程或保存目的地。v3 继续适用原校验、legacy adapter 和原字节备份规则。如后续要读 v3 生成新工程，使用单独获批的显式映射与往返报告。

## 2. 固定执行阶段

渲染请求以同一已校验快照及 `tick` 求 Track，再编译以下流水。动画在所有阶段之前给出值；变换矩阵可提前求取供坐标比较，图层像素仍在其所属阶段变换。阶段由类型决定，面板排序不能改变执行含义。

| 阶段 | 输入 → 输出 | 顺序与冲突处理 |
|---|---|---|
| 1 源 | 图元、路径、贴图、空间宽度 → 稳定源弧长参数/源 UV/轮廓 | 检查拓扑、有限值、资产引用。来源点和控制柄只经命令改动。弧长近似容差由几何版本固定 |
| 2 局部几何形变 | 源弧长 `s`、中心线、法线与宽度 → 条带样本及边界 | `NoiseDeform` 在中心线叠加版本化的有界法线位移，再重求切线并生成左右边。保留同一源 `s` 标记用于宽度、Reveal 和 UV，避免位移时纹理游移。总偏移和拐角策略可检验。三角带自交、翻面或内段退化给位置诊断 |
| 3 外观计划 | 面、Stroke 源弧长、Shape 边界、Sprite 源 Alpha 引用与外观记录 → 有序绘制描述 | 生成基础覆盖率描述、Fill/Stroke paint、纹理引用及 Outline 覆盖率描述。此阶段无着色图层输出。Outline 使用未遮罩的 Shape 边界或 Sprite 源 Alpha，固定在基础描绘之后，`maskedBoundary` 返回 `UNSUPPORTED_CAPABILITY` |
| 4 UV / 材质求值 | 绘制描述、局部样本、源 UV → 一份节点局部 PMA 图层 | 按下文唯一流程求覆盖率、分面 paint、变换贴图坐标及纹理，合成基础描绘和独立 Outline 后输出 PMA。UV 只影响基础纹理坐标。对无 UV 类型，或同一 Sprite 启用 Outline 与非恒等 UV，报告 `UNSUPPORTED_CAPABILITY` |
| 5 Reveal / 局部 Alpha | 外观 + `s` 区间 → 限定覆盖率 | 对 Stroke/Ribbon 裁到真实沿线区间，保持 UV 与源数据。再乘节点 opacity，visible=false 使覆盖率为 0。组 opacity 在直属子项合成后统一乘 |
| 6 Mask | 局部已处理图层与注册的 Mask 供体 → Alpha 裁切 | 按下文用目标采样点反查供体局部坐标，取得 Shape 覆盖率或 Sprite 源 Alpha，反相后同乘 P/A。基础描绘与 Outline 一起裁切 |
| 7 Transform | 局部已裁图层 → 父域图层 | 以当前局部矩阵落入父域。采样位置/滤波策略在 renderer contract 固定。导出尺寸缩放在同一输出变换中应用 |
| 8 合成 | 子项图层、RenderOrder、Blend → 合成域像素 | 从底到顶合成。Group 的直属子项先各自求值、裁切并落入组坐标，再按组内 Draw Order 合成隔离图层。整组结果依次应用组 opacity/visible、组遮罩及组 Transform，最后作为父域中的一项参与 Blend。空组透明 |
| 9 透明输出 | 线性空间 PMA 结果 → RGBA8 PNG 帧及元数据 | 舞台初始为透明黑。预览棋盘、路径辅助、PSD 参考或 UI 底图独立叠显；导出只取 effect 图层。透明像素 `A=0` 时清零 RGB，避免透明色污染 |

### 外观计划与材质的唯一路径（P1-01）

1. 阶段 3 固定绘制描述的顺序。`Shape2D` 绑定 Fill，`Stroke2D` 绑定 Stroke，`Sprite2D` 的基础 paint 为单位白色和全不透明，颜色和 Alpha 来自源纹理。`Ribbon2D` 可同时绑定 Fill 与纹理，材质固定为两者逐分量调制。仅用其中一项时，缺省因子为单位白色和全不透明；两者均缺时无基础可见贡献。
2. 阶段 4 对局部样本求几何覆盖率 `c`、局部 XY 与未经 UV 操作的带面 `(u,v)`。Ribbon 保留 `u=s`、`v` 为横跨条带的比例。用原 `v` 选唯一分面区间 `[vStart,vEnd)`，末段含 `v=1`；在局部 XY 求该分面的 paint，得到直通线性 RGB `Cf` 和 Alpha `Af`。UV 动画只改变纹理采样，分面边界及 Reveal 的 `s` 仍跟随几何。
3. 用同一 tick 的 UV 参数与中心 `k=(0.5,0.5)` 计算 `uv' = k + R·S·(uv−k) + offset`。按声明的 clamp/repeat 在线性预乘空间双线性取样，再解预乘得到直通线性 RGB `Ct` 和 Alpha `At`；`At=0` 时 `Ct=0`。基础层唯一写色公式为 `A=c·Af·At`、`P=(Cf⊙Ct)·A`，无纹理以单位因子代替。颜色在线性空间计算，Alpha 始终线性。
4. 启用 Outline 时，用 Shape 覆盖边界或未施加 UV 的 Sprite 源 Alpha 阈值边界求边带，在同一阶段以 Normal 叠在基础描绘之上。以合成后的节点 PMA 进入阶段 5–6；Reveal、opacity 和 Mask 不重采材质、不重建 Outline，裁切也不会形成新描边。相同描述与求值语义用于所支持的预览和导出后端。

### Mask 坐标与取样（P1-01）

- 用列向量与齐次坐标，`W_provider` 和 `W_target` 均从各自局部空间映射到舞台设计空间，包含完整父链、pivot、旋转、缩放和镜像，按同一 tick 求值。正向投影供体局部点 `q` 到目标局部空间（例如显示遮罩辅助线）用 `p = inverse(W_target) · W_provider · q`。从目标局部样本 `p` 读取供体时用逆映射 `q = inverse(W_provider) · W_target · p`。二式互逆；世界坐标或输出像素不能直接当成供体局部坐标。
- 以目标采样网格中心取样；对于输出像素 `(i,j)`，先从中心 `(i+0.5,j+0.5)` 逆变换到舞台设计空间，再用 `inverse(W_target)` 得到 `p`。在组的局部离屏缓冲中，则按该缓冲的像素到组局部映射取得 `p`。Shape 查询 `q` 处的填充覆盖率，边界使用同一采样网格的抗锯齿策略。Sprite 从 `q` 和 `displaySize` 算归一化坐标，每轴向右或向下；源像素中心位于 `(i+0.5,j+0.5)`。在矩形内双线性读取源 Alpha、边缘使用 clamp，矩形外取 0；忽略供体的材质、UV、颜色与画层顺序。反相对取样后的 `m` 执行 `1−m`，包含原域外的 0。
- 对当前目标样本执行 `(P,A)←(P·m,A·m)`。组遮罩的 `W_target` 是组世界矩阵，处理已按组内顺序合成的像素；子层自己的 Mask 在进组前生效。两层重叠时，提前把组 Mask 分发给每个子层会改变结果。任一所需矩阵非有限或不可逆，返回 `INVALID_TRANSFORM` 和节点/关系 ID、tick，拒绝受影响帧和完整导出。负行列式的可逆镜像合法。

### 边界几何与 Alpha

- 开放 Stroke 的端帽选择 Round/Butt/Square，连接选择 Round/Miter/Bevel，miter 需有限制并明确回退 Bevel；端点宽为 0 的尖锋由拓扑合并端点，避免退化三角形。闭合 Stroke 全显时没有端帽，首尾 Join 连续。Reveal 参数为 `startS,endS` 且有限、各在 `[0,1]`；开放须 `startS≤endS`。闭合 `startS>endS` 表示跨起点拼接，接缝仅在实际可见边界带端帽，`[0,1]` 完整，`startS=endS` 为空。未闭合的 Shape 引用报 `PATH_NOT_CLOSED`。
- P0 合法复合轮廓支持互不相交的闭合轮廓或嵌套孔，显式使用 even-odd 填充。失败报告交叉轮廓及段 ID。P1 Boolean 若启用，Union/Intersection/Subtraction 必须产出已区分多组件与孔的正规复合轮廓、在几何阶段完成，Outline 消费其外边和孔边；退化、开口或未保留孔的输出拒绝渲染导出，不隐式改写源路径。
- Outline 以有符号边界距离和宽度生成覆盖率，`inside` 仅向实心内扩，`outside` 顺外扩（孔内也属外），`center` 每侧半宽。宽度大到内边覆盖薄区时保留源底层，返回 `OUTLINE_COVERS_THIN_REGION` 及可视区域诊断，允许缩宽或切到外描边。数据无损，视觉 Gate 需要细节仍可辨。
- 线性 sRGB 取样并用预乘覆盖率 `P=RGB_linear·A`。Opacity 与 Mask 同乘 P 和 A。Normal 用 `P=Ps+Pd·(1−As)`、`A=As+Ad·(1−As)`；Additive 候选用 `A=min(1,As+Ad)`、逐通道 `P=min(A,Ps+Pd)`。两种混合均维持 `0≤P≤A≤1`。PNG 先按最终未量化 Alpha 解预乘、转 sRGB、再量化；量化后 `A=0` 的 RGB 强制为 0。目标运行时需另验解码上传、混合因子和与独立底图的配合。PNG 可保存已扁平化的 FX 内部混合，依赖外部底图的加色效果需要分层及目标混合能力，否则 `EXPORT_BLEND_UNSUPPORTED` 或显式保真降级报告。

### 统一动画

- 候选 120,000 tick/s，时刻、关键帧与导出坐标均使用非负整数 tick，内部 `t` 统一由它派生。P0 选择 `12/15/20/24/30/60` fps，输出步长为 `tickRate/fps`；导出时段 `[start,end)` 须为步长整数倍，端点另用于循环诊断。交互播放 rAF 只计算 tick，单对象、合成与导出调用同一个求值器。循环模式 `once` 采样到区间边界后保持末态，`periodic` 按周期求余；检查接缝时同时报告周期左极限和右邻近帧，用同表达式的未折返端点检查，避免取模隐藏接缝。
- Track 以 `{kind,id,propertyKey}` 寻址，选择白名单上的 position/rotation/scale、opacity/visible、Reveal 区间、UV、Noise 幅度、可支持的外观颜色/宽度等。路径控制点、关系、排序、复合拓扑和整个宽度曲线在 P0 静态。每地址一条轨道、tick 严增、类型一致，布尔 Step，有限数值/向量/线性颜色 Step 或 Linear；角度按键值未折回差值插值，便于显式表示整圈。首键前取静态基值，末键后持有末值。可为 Ribbon 整体宽度加乘数轨道，`ArcWidthProfile(s)` 仍保持独立且线性采样。静态可预知的非法插值（如比例跨零、开放 Reveal 反序）在提交时拒绝，动态几何按帧预检。
- 噪声输入固定为 stage seed、node/modifier ID、算法版本、源 `s` 和 tick，采用确定性局部函数或确定性整数哈希，避免全局随机游标、墙钟和播放历史。缓存键包含快照内容、tick、尺寸和实际后端配置。CPU 几何结果同环境严格可重复，同一个浏览器/后端/尺寸的预览与 PNG 解码后 RGBA 比较。异构 GPU、驱动与降级渲染分别记录差异，不承诺逐字节一致。

## 3. 原子接口和人工接管

四种调用面共享命令 Schema、能力/权限校验及提交序列。GUI 菜单和手势在释放时提交同样的原子命令，手势中的拖动只改临时交互预览。CLI/MCP/HTTP 映射相同的 `operation + args`；HTTP 由本机已授权工作区服务接收。多步组合通过受限的 `apply_changeset`，每条命令提供单项诊断。非 GUI 像素请求由下文定义的本地渲染服务接收。

| 候选操作 | 输入 → 返回与约束 |
|---|---|
| `list_capabilities` / `get_schema` | Core/API/目标能力过滤，或精确类型/命令键和版本 → Schema、支持矩阵、可动画字段、默认值与限制。能力查询区分已支持的服务/后端模式和当前探测可用性。只读 |
| `create_project` | 授权工作区与舞台参数，`expectedRevision:null` → 新工程/初始 revision；同目标已存在拒绝覆盖。无隐式导入或发布 |
| `open_project` / `validate_project` | 已授权工程句柄与精确 revision/候选快照 → 快照、只读原因或诊断汇总。包导入落盘属于单独的写命令 `import_project`，按新工作区 `expectedRevision:null` 处理 |
| `create_path` / `edit_path_points` | 曲段结构或 `{pathId, point/segment edits}` → 分配/保持稳定 ID、归一化数据及受影响引用。增删段与重新闭合显式提交 |
| `add_node` / `set_parent` / `reorder_node` | 类型及源引用、目标父域和邻接节点 ID → 节点/父关系/直属顺序。索引由 Core 推导，全局拖动不跳过合成域 |
| `apply_stroke` / `apply_fill` / `apply_outline` | 目标 ID、外观 ID（创建时可省略）和合法类型字段 → 新建或细粒度更新。Stroke 目标为 Stroke2D。路径转笔迹用 `add_node`，外观随后同一 changeset 绑定 |
| `add_modifier` / `patch_modifier` / `set_mask` | 节点 ID、操作类型或 ID、受限参数 → 接受或提供原因。`set_mask` 显式设置/清除 Mask Relation。Transform/Visibility/Blend 由 `patch_node_properties` 修改同名节点字段 |
| `set_keyframes` / `set_curve` | `set_keyframes(trackTarget, entries)` 更新按 ID 的时域键。`set_curve(widthProfileId?, knots)` 新建/更新独立弧长宽度曲线，绑定或替换 `widthProfileRef` 走节点命令。任何维护排序所需变动均进入 diff |
| `inspect_geometry_at` | `{projectId, revision, nodeId, tick}` → 同一 Core 样本的路径、顶点、坐标域及诊断。F1-0 提供的非 GUI 单对象检查，无需 GPU |
| `render_node_at` / `render_composite_at` | `{projectId, revision, tick, targetSize, backendPolicy, allowGeometryFallback?, scope?}`，单节点另带 `nodeId`。返回下文 job 与结果。单节点用完整父链定位到舞台，保留节点自身的剪裁、opacity 和组内结果。祖先组遮罩/opacity 及兄弟混合由合成预览检验 |
| `get_diff` / `apply_changeset` | 两个授权 revision → 按 ID 的字段差异。写集以一组类型化命令提交，一次成功只产生一个 revision；引用和相互依赖的外观在组提交末尾验证。调用方可用同命令生成选中字段的反向变更、再按当前 revision 审核提交 |
| `undo_change` / `redo_change` / `save_project` | 撤销/重做传预期 revision 及 history ID，走普通校验并生成新 revision。P0 历史为当前线性操作栈，撤销/重做只针对允许的栈顶；越过他人更新的回退需显式审查差异。`save_project` 写已授权草稿槽位，按槽位和快照 revision 冲突校验，并返回持久化状态 |
| `validate_export` / `export_sequence` | 固定 `{projectId, revision, profileId, backendPolicy, destinationHandle?}`。预检分别报告采样计划、保真限制及后端 `ready/unavailable/unchecked`。正式导出须提供授权目标句柄并通过启动预检，返回 job。工件 `changedPaths` 仅含授权位置下相对项，工程 revision 保持原值。正式发布走独立 Owner 授权工作流 |

### 无 GUI 渲染、预览与导出（P1-02）

- 受约束的本地 Node 服务接收 CLI/MCP/HTTP 请求，在已授权工作区内按需启动专用无头浏览器 WebGL2 执行器。使用编辑器同版的 Core 求值、渲染模块与帧计划，以数据协议传入单帧或采样列表；启动和求值均不依赖用户浏览器标签页、可见 GUI、DOM 操作或交互播放。执行器只能读取固定快照及本次所需的已验证素材，由服务管工件暂存与发布到授权草稿目标。无头宿主、GPU 枚举和实际平台可行性由案例 P11 的 F1 Gate 验证。
- 按 §4 校验工作区、调用能力、资源及目标。预览固定显式 `revision`，导出另核对 `expectedRevision` 与当前草稿，预检通过后固定 `revision`、asset hashes、Renderer 版本、profile/尺寸、tick 或完整采样表。在请求与队列入口按公布的像素/帧数、工作量和时限检查，限制一个本地执行器顺序处理。像素后端可按需启动并探测；仅完成静态校验时后端状态为 `unchecked`，探测确认所需能力与策略后才是 `ready`。选定一个后端处理完整 job。后续人工编辑、预览播放头及资源 UI 不改变已固定输入。
- 接受请求后提供 `jobId` 与 `queued/running/succeeded/failed/cancelled` 状态。`get_render_job(jobId)` 在授权工作区返回进度、诊断及结果，成功结果含 `resultKind: rgba_preview | geometry_only | sequence`、请求策略、实际 backend/版本和硬件或软件标识、revision、采样 tick 及输出范围。像素工件通过同授权范围内的结果句柄读取，导出另含 manifest，几何降级只含结构化预览数据。`cancel_render_job(jobId)` 取消未完成作业；已完成结果按原状态返回。导出重试对同一请求幂等键返回同一 job 与最终结果。

| 条件 | 合同行为 |
|---|---|
| 可用且满足能力的硬件 WebGL2 | `backendPolicy: requireHardware` 为默认，使用该后端输出候选，记录实际 renderer 标识及版本。硬件身份无法确认时视为未满足该策略 |
| 硬件不可用，但存在支持所需能力的软件 WebGL2 | 仅当请求声明 `backendPolicy: allowSoftwareWebGL2` 才可选择。标为 `software` 的预览或草稿序列可读取，硬件/真机验收单列 |
| 无合格像素后端 | 返回 `RENDER_BACKEND_UNAVAILABLE`。仅预览显式 `allowGeometryFallback:true` 时可返回 `geometry_only` 和降级原因；结构化结果不含像素及材质/遮罩/合成效果证明。导出返回失败且无产物，数据读写与几何检查仍可用 |
| 快照能力不受支持，或授权/请求不合法 | 预检返回可定位错误，例如 `UNSUPPORTED_CAPABILITY`。不通过降级绕过校验、缺少素材或写入权限 |
| 执行超时、后端上下文丢失/中断或取消 | 分别返回 `RENDER_TIMEOUT`、`RENDER_EXECUTION_FAILED` 或 `cancelled`。丢弃未完成帧及暂存工件，保护工程和已有工件；用户可用新请求重试，单次 job 不切换后端或把部分序列标成功 |

### 最小非 GUI 入口与阶段依赖（P1-03）

F1-0 从版本化的工作区快照封套、稳定 ID、Path/Shape/Stroke 和命令 Schema 开始。至少用本地 CLI 直调同一 Core 提供 `list_capabilities`、`get_schema`、`create_project`、`open_project`、`validate_project`、`create_path`、`edit_path_points`、`add_node`、`apply_fill`、`apply_stroke`、`apply_changeset`、`get_diff` 和 `inspect_geometry_at`。工作区需要能跨调用打开同一草稿与 revision。创建给初始 revision，有效原子写集只推进一次，预检、冲突、失败和精确重试按下文合同处理。已有纯几何/单对象预览从同一快照读取，GUI 如提前接入也调用相同命令。后续 Ribbon、材质和动画扩展命令类型及能力，沿用同一工作区和修订链。完整时间轴、MCP/HTTP 适配器与工程包互换按[阶段 Gate](F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md#5-阶段顺序与回退)完成。

### 写入请求及回退

- 每个写操作使用 `apiVersion, workspaceId, projectId（创建前由授权会话确定目标工作区）, expectedRevision, dryRun, idempotencyKey, operation, args`。显式创建/导入使用 `null` 以及目标不存在前置条件。保存与导出使用当前（或发起时核验当前的）revision，并在执行期间固定快照。协议令牌含工作区身份；值不可比较的过期/跨区令牌返回结构化错误。
- 响应区分 `ok`、冲突或失败。返回 `baseRevision, revision, changedPaths, warnings, errors[{code, path, entityId, detail}], historyId/rollbackRef?`。校验失败可按 `BAD_REFERENCE`、`REFERENCE_CYCLE`、`UNSUPPORTED_CAPABILITY`、`STALE_REVISION`、`INVALID_GEOMETRY` 或权限/资源/导出错误定位。`dryRun` 执行同一参数、引用、权限与预检，返回预计 diff 和临时 ID；不消耗正式 revision、历史、资产写入、导出文件或正式幂等键。需要稳定串联的新对象在 changeset 内使用局部别名。
- 单个本地授权工作区由一个提交者序列化。查同一工作区/调用身份的 `idempotencyKey` 和原请求摘要，完全相同的正式重试返回原结果；同键异请求报 `IDEMPOTENCY_KEY_REUSE`。成功收据和提交一起记录，当历史/键超过已声明保留范围时要求客户端先刷新状态，禁止把未确认的旧操作直接重投。保存和导出各自有独立收据与目的地冲突保护。无需分布式锁或自动合并。
- 无已知收据时对照 `expectedRevision`。例：AI 读 `r7` 后人工移动 `k2` 产生 `r8`；AI 递交预期 `r7` 的 Reveal 或点编辑仍返回 `STALE_REVISION`、当前 `r8` 和授权差异入口，零写入。AI 重新读取后以最小 diff 重新提案，可保留人工改动；覆盖同一字段需人工决定。GUI 与所有适配器遵循同一规则。
- 阶段为校验 → 候选快照 → 原子提交。引用错误/取消/落盘失败时丢弃候选与临时产物，保持原快照、revision、现有资产和可撤销历史。显式保存的快照封套作为一次替换提交，资源先验证并留在授权工作区，目标句柄不允许指向正式资源。导出先写同目的地的暂存区，全部成功才返回可见产物。回退通过新的已验证操作完成。导出期间人工可以继续编辑，导出仍记录启动快照来源，结束不得回写编辑状态。

## 4. 导入、权限和目标出口

- P0 使用授权本地文件句柄或显式选择，GUI、CLI、MCP、HTTP 以工作区和读/预览/编辑草稿/导出草稿能力授权。服务仅 loopback，检查 Origin/Host，拒绝未授权请求和跨源访问；MCP/CLI 使用宿主签发的工作区会话。请求资源引用只允许工程内 manifest 的内容 ID。禁止自动上传、访问任意外部路径、任意网络 URL、读取既有 v3 用户配置或写入正式目录；不存在隐式发布权限。
- 容量在读取/解码之前检查文件数、JSON 字节和深度、路径段/点数、PNG 尺寸与解码后像素、逐项和合计解包量，始终由 `get_schema` 返回具体限制。候选暂沿用现有边界为起点（PNG 5 MB，单边 4096，单资源最多 4,194,304 像素；包最多 200 项、解包总计 60 MB），其余数值用最小夹具和性能测量后冻结。这是输入预算，真实 FPS 或显存另测。超限或取消不会留下可用工程或覆盖旧资产。
- `.vfxpack` 先枚举目录与清单，拒绝绝对/盘符/UNC、分隔符变体、点段、别名重名或大小写冲突、链接项、超量、声明与实际长度不一致及清单哈希不符。读取到内存/受控暂存区域，严格使用安全清单键生成目的地，不按不可信条目路径解包文件系统。接受 JSON、静态 PNG 等明确白名单，媒体签名、长度和像素/哈希校验。未知类型或任意脚本无执行入口。
- P0 拒绝原始 SVG 放入工程序列化或 DOM，需先将图形转为静态 PNG 或由可信来源提供 Path 点数据。后续若支持 SVG，只解析有限静态 geometry 白名单，经预算和转换后进入 Path/Shape；拒绝脚本/事件、链接、外部样式及资源、动态内容，原输入禁止作为可执行 DOM。PSD 独立证据读取与工程产品导入分开。
- 默认出口为透明 RGBA PNG 序列候选，manifest 记录源快照、生成器和后端版号、资源哈希、tick 映射、尺寸/锚点、颜色与 Alpha、层选择、是否依赖运行时混合、诊断及 `seamless:false`。单张 PNG 用同采样。Atlas / Cocos Creator 2.4.11 `.plist` 与 SpriteFrame/AnimationClip 适配单独验收，现有旧出口保留。保留实时适配路径；Spine 3.8 S-A 输出短序列/统一锚点供 Linked Mesh/Attachment 制作，S-B 输出纹理 + 路径/运动数据供手工重建。工程包和两个制作包需各自声明 `candidate` 与验证状态。

验收输入与可观察结果见[案例与 Gate](F0_2D_HANDDRAWN_CASES_AND_GATES_DRAFT.md)。
