# 验收矩阵

| Gate | 验收内容 | 本次状态 |
|---|---|---|
| M0-SOURCE | 八个关键文件与 Gamedesign merged main 的 Git blob SHA 相同，Ribbon 未重写 | 源码指纹测试已新增，CI 结果与实际视觉仍分别验收 |
| M0-MODULES | 注册器、参数 Schema、面板模型的数据合同，旧 renderer 不受影响 | 代码与 Node 测试已新增；真实 UI 替换属于 M1 |
| P0-BACKUP | Owner 真实参数原始字节备份并核对 manifest | **UNVERIFIED**，不能用默认参数替代 |
| P0-NODE | `npm test` Node 原版 + 新 UI 轮廓模块合同（6 组） | **box 已实跑 6/6 PASS；Owner Windows 仍可复验** |
| EDITOR-WEBGL | 本机浏览器 `/acceptance` 只读 GPU/Alpha/确定性采样，以及 `/editor` 与原游戏视觉对照 | **验收页及合同测试已实现，真实 Windows 浏览器结果 UNVERIFIED** |
| BAKE-ALPHA | PNG、Atlas、透明边缘、裁剪、首尾帧及导出状态回滚 | 模拟基线有证据，真实 WebGL2 仍 UNVERIFIED |
| UIEDGE-P0 | 透明 PNG 实际边缘跟随、辉光/流光/火焰、任意 PNG 输入、24 帧 RGBA ZIP | **box Chrome 9/9、ZIP/Alpha PASS；Owner 正式视觉与 Cocos 尚未验收** |
| UIEDGE-ATLAS | UI 特效透明帧 -> Cocos 2.4.11 .plist/atlas + 游戏侧按钮锚点、状态接入 | **NOT IMPLEMENTED** |
| COCOS-24 | Creator 2.4.11 加载 PNG/.plist、动画、图层、BlendFactor | **UNVERIFIED** |
| SEAMLESS | 4s×15 FPS 真周期接缝量化与人工循环验收 | **NOT IMPLEMENTED** |
| SPINE-SA | 序列+Linked Mesh 3.8 工程、真实 Cocos 导入 | **NOT IMPLEMENTED** |
| SPINE-SB | 贴图+路径重建 3.8 工程、真实 Cocos 导入 | **NOT IMPLEMENTED** |
| MOBILE | 微信/抖音实际设备性能、内存、发热 | **UNVERIFIED** |

GitHub 通用 Repository Validation PASS 不等于这里的专项 Gate PASS。只有有执行记录且与目标版本绑定的结果才能升级状态。
