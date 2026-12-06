# Cocos Creator 2.4.11 适配

`Cocos24BakedVFXPlayer.ts.example` 是从旧仓库 PR #52 迁来的 TypeScript **示例**，不是已在目标机运行的组件。

- 只使用 Creator **2.4.11**；PNG+.plist 图集和 `cc.SpriteFrame` 播放验证需要本地项目。
- Spine 必须使用 **3.8 格式**，通过 `sp.Skeleton` 导入，两个候选方法都保留。
- 实际 FXJ 的渲染层顺序和丹田/角色坐标由游戏仓库适配器决定；不要从新仓库直接修改游戏业务。
- 需要确认纹理边缘/BlendFactor、SpriteFrame 名称、尺寸/offset、循环端点、纹理峰值与真机性能。
