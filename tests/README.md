# 测试范围

`npm test` 执行：`workshop/test-workflow.cjs`、`workshop/test-runtime.cjs`、`workshop/test-bake-contract.cjs` 及新仓库独立工作台入口静态/HTTP 测试。测试都不需要真实 FXJ 游戏源码，不会修改用户本地配置。

`workshop/test-build.cjs` 是原 Gamedesign 的游戏侧构建测试，依赖兄弟文件 `game-app.js` 与 `build-demo.cjs`；本仓库保留作为历史原样证据但不纳入独立默认测试。

**未覆盖**：完整编辑器 WebGL2 GPU 像素一致性、真实背景/角色导入、小游戏设备表现、无缝烘焙质量、Spine 工程导入。要单独创建证据，不能因为 npm test PASS 就宣布产出可用于生产。
