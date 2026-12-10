# Everme 个人宇宙图谱 (`everme-atlas`)

[English](./README.md) | **简体中文**

基于 React 19、Three.js、自定义 GLSL 着色器与 Natural Earth 1:50m 公有领域矢量地形打造的 3D 黑曜石地球与无边框触感光学 HUD 原型 —— 支持 **中英文双语切换**、**4 套主题色调实时平滑渐变**、大洋航路路由、全卡折射模糊冲击波以及错峰运动模糊弹性数字滚轮。

---

## 核心特性

- **3D 黑曜石地球、日食星冕光晕与彗星闪耀头粒子**（[EvermeGlobeEngine.ts](src/globe/EvermeGlobeEngine.ts)）
  - 90% 视口完整地球构图与 12 点钟方向高能三层日食大气辉光、屏幕空间 `fwidth` 矢量海岸线/内陆湖/河网纤丝、约 920 个海岸微光粒与深空星海（不含任何政治国界线）。
  - 46 个航海节点图 + Dijkstra + 球面 Catmull-Rom 样条路由的五股立体灵感航路（[oceanCorridors.ts](src/globe/oceanCorridors.ts)），搭配 GPU 加色彗星闪耀星芒头粒子。
  - 支持直接点击 3D 坐标点与大洋航路弹出双态检视卡片（切换私有隔离与自动绕行），点击地球表面激发 3D 声呐脉冲扩散环，Hover 浮标通过 DOM 引擎零重绘 60fps 跟随。
- **60fps 液态光学玻璃冲击波 HUD**（[opticalGlassManager.ts](src/glass/opticalGlassManager.ts)、[OpticalGlassSurface.tsx](src/components/OpticalGlassSurface.tsx)）
  - 基于 `ResizeObserver` 缓存矩形与休眠/唤醒按需渲染循环，零逐帧模糊重分配，实现全卡片径向折射波、S 形焦散边缘光环与跨 HUD 协同脉冲。
- **零重绘弹簧数字滚轮与实时时间轴推演**（[RollingOdometer.tsx](src/components/RollingOdometer.tsx)）
  - 基于 DOM 直接变换的逐位错峰弹簧滚轮（`42ms` 级联），空闲时随 2022–2026 折线图光头自动推进同步滚动；支持 Hover 检视与点击/拖拽钉住任意月份。
- **图层独显过滤与多视角叠加分支树**
  - 右下角 2×2 拓扑指标支持一键独显过滤与再次点击恢复；叙事视角支持多场景自由叠加，左侧 SVG 树状连线自动照亮所有激活项的弯曲分支。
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
