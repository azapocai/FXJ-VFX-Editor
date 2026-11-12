# FXJ-VFX-Editor｜模块化架构合同 v0.1

STATUS: **ACTIVE ARCHITECTURE CONTRACT / M0+M1 ACCEPTED, UIEDGE-P0 CANDIDATE**  
SOURCE_OF_VISUAL_TRUTH: Gamedesign 已合并的 Ribbon v2.2.1  
TARGET: 先稳定 FXJ-001，再逐步支持不同 2D 特效类型。**不是立即开发一个通用节点式特效引擎。**

## 决策与约束

用户要求：随着特效类别、可编辑参数、时间轴、状态栏和导出选项增长，**禁止持续向一个 renderer HTML 堆叠业务代码**。此要求进入工程规则和 CI 合同。

采用“**稳定兼容适配层 + 模块化新增系统 + 分次无行为变化提取**”。现存 `workshop/renderer-v2.2.1.html` 是约 1900 行的历史母版；它在 M0 只读冻结，保留原视觉金标准。在拿到截图/配置/运行时等效证据之前，不作全量分割或重写。新特效不得直接复制这个文件再独立演化。

## 目标结构（逐步实施，未建目录不代表已完成）

```text
src/
  core/
    effect-registry.mjs             # 已建：typeId/schemaVersion/adapterKey 注册，无 DOM
    parameter-schema.mjs            # 已建：校验/默认值/显示条件，纯数据
    editor-state.mjs                # 待建：选择、撤销、播放、导出任务等可序列化状态
    timeline.mjs                    # 待建：固定时间采样/循环与事件，独立于 UI
    event-bus.mjs                   # 待建：状态变化事件，禁止组件互相直连
  effects/
    fxj-flow-ribbon/
      definition.mjs                # 已建：旧 Ribbon 的兼容身份，不伪造 v3 默认参数
      legacy-adapter.mjs            # 待建：冻结 renderer 的可控外部接口
    magic-ring/                     # 第二种效果的将来独立插件，不在 M0 开发
    ...
  renderer/
    geometry/                       # 曲线、网格、环形等几何
    materials/                      # 噪声、雾丝、亮芯、混合、Bloom
    particles/                      # 发射器/寿命
    compositing/                    # behind/front/core/actorlight
    adapters/webgl2/                # 运行时 WebGL2，不能把画布当作统一 API
  ui/
    parameter-panel-model.mjs       # 已建：Schema -> 表单数据模型；没有 DOM/Shader
    editor-shell.mjs                # 待建：工具栏、画布、导航、Dock 布局
    panels/                         # 参数/曲线/材质/时间轴/事件/资源/导出
    status-registry.mjs             # 已建：状态组件独立注册/槽位/优先级，纯数据
    status/                         # 待建：任务进度/设备档位/帧耗时/错误消息 DOM 呈现
  export/
    bake/                           # 逐帧确定性渲染/透明通道
    atlas/                          # PNG、Cocos .plist、纹理页
    spine38/                        # S-A/S-B 贴图/运动数据制作包，不伪装为原生 .skel
    manifest/                       # 来源、版本、锚点、能力、seamless 状态
  persistence/
    profiles/                       # v3 格式适配、校验、迁移、原字节备份
    presets/                        # 可审核的预设和版本
  adapters/
    fxj-html/                       # game state -> VFX visual events；游戏仓库是业务真源
    cocos-creator-2.4.11/           # SpriteAtlas/Spine3.8 输出契约
workshop/
  renderer-v2.2.1.html              # M0 保留原始单文件，逐模块提取并回归
  vfx-bake-export.js                # M0 保留源版本，未来抽成 export/*
```

### 模块隔离规则

1. **特效插件只管理自己的能力**：每种 `typeId` 有独立的 `definition`（参数/版本/能力），几何/材质/渲染由对应 `adapter` 实现，UI 面板通过 Schema 生成。不允许每增加一种特效就修改巨型 `renderer.html` 的多个 switch。
2. **参数由 Schema 声明**：数值/开关/枚举/颜色等类型具备 min/max/step/default/可见条件/校验。控件的显示、分组、搜索和折叠由 UI shell 处理，插件不得直接拼接 HTML 字符串进入全局状态栏。
3. **状态和事件独立**：运行态纳气、炼化、突破等通过游戏适配器转为视觉事件，renderer 仅消费视觉事件；编辑器选中状态、播放态、导出任务态集中存储。状态栏从可观察状态派生，而不是每个插件随意修改 DOM。
4. **统一固定时间与导出接口**：效果须声明 `renderAt(t)` / `snapshot()` / `restore()` 能力；导出器只按契约询问特效，不知道“有几条流束”或特殊 Shader 属性。旧版兼容 adapter 可暂时继续特化，不改变工作流。
5. **格式与运行时分离**：渲染适配器不解析 .plist，不持有写文件权限；导出器不改 gameplay 数据，不推送 GitHub，不隐式修改 approved profile；PNG/Atlas/Spine3.8 都是独立出口。
6. **单源数据**：已认可的 FXJ v3 profile 不由新 Schema 的示例默认值回填。与 v3 的字段对齐必须有明确映射、往返无损测试、Owner 签收及版本迁移策略。
7. **性能预算和延迟加载**：复杂面板只在展开时实例化；资源按效果类型和图层懒加载。插件不能持续注册多个 rAF 主循环；统一时钟与 GPU 生命周期。状态栏不许每帧大量重建 DOM。
8. **大文件治理**：一模块一个清晰职责，新增功能优先新增模块。单文件超过约 300–500 行、存在多组无关职责或重复参数映射时触发拆分评审；不是强制字数限制，绝不为了行数截断必要信息。

### 现已建立的最小接口

```js
// 只示意接口形状：这些类型定义和字段并不代表已接管真实 FXJ 参数。
import {createEffectRegistry} from './src/core/effect-registry.mjs';
import {buildParameterPanels} from './src/ui/parameter-panel-model.mjs';
const registry=createEffectRegistry();
registry.register({
  typeId:'example.pulse',
  schemaVersion:1,
  label:'Pulse',
  adapterKey:'example.webgl2',
  parameterGroups:[{
    id:'appearance',label:'Appearance',
    fields:[{id:'speed',kind:'number',label:'Speed',min:0,max:5,step:0.1,default:1}]
  }]
});
const panel=buildParameterPanels(registry.get('example.pulse'),{speed:2});
```

当前 `src/effects/fxj-flow-ribbon/definition.mjs` 仅提供冻结的旧版身份和空参数组，**不会被加载到原版 renderer**，也不会覆盖 `published-config.json`。上述 `example.pulse` 不在仓库注册，不是可播放的特效。

## 拆分顺序与验收门槛

| 阶段 | 目标 | 必须保留 |
|---|---|---|
| **M0-01（本 PR）** | 补齐旧 main 的导出对比预览；建立插件注册/Schema/面板数据模型；来源指纹测试 | legacy renderer、游戏桥接、v3 profile、透明导出行为不变 |
| **M1-01** | 先把编辑器状态、各参数面板与状态栏从 HTML 提到独立模块；使用 legacy adapter 读写旧 v3 | schema round-trip、撤销/重做、已发布参数、视觉回归一致 |
| **M1-02** | 把 PNG/ZIP/Atlas/预览实现逐块移入 `src/export/**`，旧入口委托给新模块 | PNG 像素、plist/XML、manifest、anchor、取消/恢复等价 |
| **M1-03** | 将 Ribbon 几何、材质、粒子和 WebGL2 生命周期分别隔离 | 真实同参数截图比较；16条流束/突破效果一致 |
| **M2** | 用第二种几何差异显著的效果验证插件可扩展性（可选 MagicRing） | 不允许编辑器外壳或公共 renderer 随每个新特效扩张 |
| **A0/A1** | 保留现有独立周期化实验，待适配后开发真正无缝烘焙 | 不把 arbitrary clip 标 `seamless:true` |
| **Spine S-A/S-B** | 分别做短序列附件+网格、基础贴图+骨骼重建 | Spine 3.8 / Creator 2.4.11；可对比图集预算 |

### 禁止提前发布的事项

- M0 的模块化基础只有 **Node 合同验证**；尚无真实 UI 动态面板、替换 Ribbon、统一时钟或第二特效渲染。
- 新仓库 PR #2 的 /a0 是 Canvas2D 周期化原理实验，不是原版 WebGL2 Shader 无缝烘焙。
- 不得从“源码指纹一致”推断 Win Edge/Chrome 的实际动态效果已经人工验收。
- 在实际本地配置和新旧 WebGL2 对比验收前，旧 Gamedesign 编辑器不得被删除或自动标记为完全迁移完成。

## 已实做的第二特效验证（2026-11-12）

`ui.edge-fx` 是与 `fxj.flow-ribbon` 显著不同的第二种效果：输入为 PNG Alpha Mask，几何是闭合轮廓与弧长采样，渲染使用独立 Canvas2D 适配器，导出为透明 PNG ZIP。代码分别属于 `src/effects/ui-outline-fx/**`、`src/export/**` 与 `m1/src/UiLab.vue`；共享 `effect-registry`、`parameter-schema`、`parameter-panel-model`。未修改冻结的 Ribbon renderer。

当前为 P0 技术验证，不代表所有按钮形状都已支持（多组件和内部空洞仍需补选路能力），也不代表 Cocos 2.4.11 真机已通过。详细 Gate 见 `docs/UI_EDGE_FX_P0_AND_GATES.md`。
