# A0｜单条 FXJ 灵气的真周期时间域原理实验

STATUS: MATH_AND_CANVAS_POC / NOT WEBGL2 VISUAL / NOT PRODUCTION BAKE

## 为什么单独做这个实验

当前 \`workshop/renderer-v2.2.1.html\` 的 \`idle\` 是无限时间模拟，多条流束具有不同的真实周期，Ribbon Shader 的噪声 UV、Bloom、微粒和丹田强度仍含有非整周期时间项。简单取 \`time % 4\` 会在 4 秒边界跳变；现有 PR #52 导出器仍正确标注 \`seamless:false\`。

这个 A0 **不修改** \`workshop/renderer-v2.2.1.html\`、发布配置、游戏状态和正式导出器。

## 本轮已实现

- \`core.js\`：可在 Node 和浏览器复用的**单条流束**整数谐波周期时间域；开曲线移动光头在跳回起点前后做透明度渐隐，几何小幅摆动、亮度呼吸和示例粒子按照 T 的整数周期运行。
- \`crossfadeLinearPremult\`：可供未来**柔和雾层补缝**使用的线性光、预乘 Alpha 混合原语，避免透明黑边和暗边；不宣称适用于亮芯。
- \`seamReport\`：对帧 RGBA 做线性光预乘 RGB 均值绝对差，比较 \`F(T-1/fps)\` 到 \`F(0)\` 的差异与正常相邻帧分布，并单独计算 \`F(T)\` 和 \`F(0)\` 的虚拟闭环误差。
- \`/a0\` 页面：优先**只读**当前本地 \`draft.local.json\` 或 \`published-config.json\` 的 16 条流束路径，可选择一条做 4 秒×15 FPS 实验；如果不存在则使用原渲染器的默认 \`rear-breath\` 几何并明显标注。显示循环预览、接缝三帧、导出 PNG 诊断图及 JSON 指标，不向服务器提交或发布配置。
- Node 测试：0/T/2T 数值状态严格闭环、非法周期拒绝、原配置只读、透明色边安全、严重接缝报警、报告不自动宣称 \`seamless:true\`。

## 不能误报的局限

- A0 的 Catmull–Rom 曲线和 Canvas2D 只是**时间/几何/透明度原理样机**，不等于 FXJ 现有 WebGL2 190 段 Ribbon 网格、光噪声、Bloom 或受光画质。
- 即使 \`F(0)=F(T)\` 数值一致，\`F(T-\u0394)\` 与 \`F(0)\` 的速度/亮度变化也可能不自然，不能用闭环数学取代 1–3 分钟的视觉审稿。
- 接缝门槛 \`ratio <= 1.25\` 是探索性数值初值，不能自动升级为正式量产 QA；报告始终 \`visuallyVerified:false, seamless:false\`。
- 目前**没有生成经过 Cocos 2.4.11 验证的 PNG/Atlas**，没有对真实 Shader 做逐帧无缝烘焙，也未进行手机性能测试。
- Spine 两条路线 S-A / S-B 均保留，但与 A0 数学实验不同，不需要在这一步扩大任务。

## 下一步 A1（需要真实浏览器 WebGL2）

在不改变原版实时 \`idle\` 的情况下，为原渲染器添加**仅导出模式**的 \`periodicIdle\` 时间域，覆盖 \`routeMotion\`、Shader uTime/噪声纹理、粒子位置及生命周期、丹田呼吸、角色受光层。固定 seed、统一层裁剪/锚点，按 N=T×FPS 生成帧且虚拟 F(T) 只用于测试。优先单条亮芯再三层；只有接缝数值与视觉双验收，才能标记真正 \`seamless:true\` 并进入小游戏包体性能评审。

调用：启动 \`npm start\`，打开 \`http://127.0.0.1:8787/a0\`。独立 Node 运行 \`npm test\`。
