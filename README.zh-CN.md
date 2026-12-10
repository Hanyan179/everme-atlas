# Everme 个人宇宙图谱 (`everme-atlas`)

[English](./README.md) | **简体中文**

基于 React 19、Three.js、自定义 GLSL 着色器与 Natural Earth 1:50m 公有领域矢量地形打造的 3D 黑曜石地球与无边框触感光学 HUD 原型 —— 支持 **中英文双语切换**、**4 套主题色调实时平滑渐变**、大洋航路路由、全卡折射模糊冲击波以及错峰运动模糊弹性数字滚轮。

---

## 核心特性

- **3D 黑曜石地球与 Fresnel 大气光晕**（[EvermeGlobeEngine.ts](src/globe/EvermeGlobeEngine.ts)）
  - 基于屏幕空间导数 `fwidth` 的矢量海岸线、内陆湖泊与河网纤丝（不含任何政治国界线），配合海岸微光粒与深空星海。
  - 46 个航海节点图 + Dijkstra + 球面 Catmull-Rom 样条路由的多股立体灵感航路（[oceanCorridors.ts](src/globe/oceanCorridors.ts)）。
  - 切换场景或私有隔离状态时，3D 航线按路径进度播送光峰传播波。
- **WebGL2 折射冲击波与触感光学玻璃**（[opticalGlassManager.ts](src/glass/opticalGlassManager.ts)、[OpticalGlassSurface.tsx](src/components/OpticalGlassSurface.tsx)）
  - 保持点击按钮 DOM 几何 0 偏移，以光学波纹代替传统廉价缩放回弹。
  - 支持按下局部接触焦散点亮、全卡片径向折射模糊扫波、S 形涡流焦散边缘光环，以及跨 HUD 控件的协同共振脉冲。
- **错峰弹簧运动模糊滚轮**（[RollingOdometer.tsx](src/components/RollingOdometer.tsx)）
  - 逐位错峰 `55ms` 启动弹簧物理滚轮，运动过程中叠加深度缩放与速度动态模糊，到位后瞬间切回无滤镜锐利态。
- **4 套实时主题色调**（[accentTheme.ts](src/theme/accentTheme.ts)）
  - 顶部一键切换 **珊瑚赤（Coral）**、**深海蓝（Azure）**、**极光青（Aurora）**、**琥珀金（Amber）**，3D 大气边缘辉光、航路彗尾、微光折线图与玻璃冲击波同步丝滑渐变（支持 URL 参数 `?theme=azure`）。
- **完整中英文双语体验**（[locale.ts](src/i18n/locale.ts)、[evermeAtlasDataEn.ts](src/data/evermeAtlasDataEn.ts)）
  - 左上角 `中 / EN` 切换按钮实时同步全部界面文案、检索索引、184 条节点数据、8 套叙事视角与空间浮标（支持 `?lang=en`）。

---

## 本地运行

```bash
npm install
npm run dev
```

浏览器访问 `http://127.0.0.1:14100/` 即可体验。

```bash
# 类型检查与生产构建
npm run typecheck
npm run build
```

---

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `/` | 打开右上角全局空间检索 |
| `Esc` | 依次关闭检索浮层、检视卡片或当前视角焦点 |
| `+` / `-` | 拉近 / 拉远地球镜头 |
| `0` | 复位地球默认视角 |

---

## 开源协议与致谢

- 本项目基于 [MIT License](./LICENSE) 开源 —— Copyright (c) 2026 Hansen (`Hanyan179`)。
- 适配自 `uixninja/tactile-glass-ui`（MIT）的着色器数学声明与 Natural Earth 公有领域矢量数据来源详见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
