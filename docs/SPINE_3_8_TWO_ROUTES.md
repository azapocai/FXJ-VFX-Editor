# FXJ｜Spine 3.8 两条资产制作路线（均保留）

STATUS: DESIGN_LOCKED / TECH_POC_UNVERIFIED

## 统一前提

- 只使用 **Spine 3.8 导出格式 + Cocos Creator 2.4.11** 验证。
- 原 WebGL2 灵气效果是画质基线，双方使用同一条代表性流束、相同角色/分辨率/帧率/平台和性能记录。
- 不把 Spine 当作 WebGL2 Shader、Bloom、动态噪声、粒子受光的自动转换器。
- 合法 Spine Professional Mesh 功能授权是网格 PoC 的先决条件；没有许可时不能谎称 Mesh 产物已验证。
- Spine 3.8 可使用 Linked Mesh、Attachment 切换和 Deform 机制；**不使用 Spine 4.1+ Sequence Attachment**。

## S-A｜短序列帧 + Linked Mesh / Attachment

1. 从编辑器指定一条单独流束，仅烘焙透明内部变化图层；先尝试 8–16 帧，同一裁剪框与对齐锚点。
2. Spine 3.8 建一个主 Mesh，使用 Linked Mesh 或相应附件/切换时间轴，保持网格和变形的复用关系。
3. 通过骨骼或 Deform 完成整体移动、摆动、缩放、旋转，同时逐帧更新流束纹理；校验变形继承与帧过渡。
4. 导出 3.8 `.json/.skel` + `.atlas` + `.png`，用 `sp.Skeleton` 在 Cocos 2.4.11 播放。
5. 记录透明边缘、锚点、帧率、纹理显存、图集页数、Draw Calls、CPU/GPU 成本。短序列仍有多张图，不能以为 Spine 能自动节省显存。

## S-B｜提取素材 + 路径数据重建

1. 从同一条原版流束导出雾丝、飘带体、亮芯、可选遮罩透明 PNG；每层纹理需有稳定透明边缘和尺寸。
2. 输出路径控制点、depth、宽度、锚点、颜色、相位/速度、渐隐区和参考时间轴（JSON），附上原始动画对照帧。
3. Spine 建立轻量骨骼和 Mesh 权重/关键帧，复现流束形变、亮芯运动和循环节奏；不能承诺完全复制 Bloom/噪声。
4. 以合法 3.8 格式导入 Cocos，实测循环、表现、制作时间和性能。

## 选型规则

| 条件 | 先验证 |
|---|---|
| 保留复杂的内部光头、纹理变化 | S-A |
| 长期重复柔和飘带、希望少贴图和多种形变 | S-B |
| 短爆发 / 简单原版还原 | 直接 PNG/Atlas，未必需要 Spine |
| 角色受光 / 动态粒子 | Shader/局部 Sprite 后处理候选，不能强行归入 Spine |

两种路线在 PoC 前并列开放，不能因为一条成功就删除另一条；不能因缺少真机对照就宣布 Spine 更轻量。

## 验收交付

S-A: 原始短序列 PNG + Spine 3.8 工程/导出文件 + 视频对照 + 性能数据。

S-B: 透明贴图 + 路径/时间 JSON + Spine 3.8 工程/导出文件 + 视频对照 + 性能数据。

共同：在 Creator 2.4.11 中可打开/播放，记录 Spine 3.8 runtime 兼容与真实混合模式/网格形变结果。
