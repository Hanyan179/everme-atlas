# Everme Personal Atlas (`everme-atlas`)

**English** | [简体中文](./README.zh-CN.md)

An interactive 3D obsidian globe and borderless WebGL2 tactile HUD prototype built with React 19, Three.js, GLSL shaders, and Natural Earth 1:50m vector cartography — featuring full **ZH / EN bilingual switching**, **4 live accent color themes**, oceanic corridor routing, refractive distortion waves, and a staggered motion-blurred spring odometer.

---

## Key Features

- **3D Obsidian Earth & Fresnel Atmosphere** ([EvermeGlobeEngine.ts](src/globe/EvermeGlobeEngine.ts))
  - Screen-space `fwidth` vector landmass/coastline rendering with inland lakes, river filigree, coastal pinpoint sparks, and deep-space starfield (zero political boundaries).
  - Multi-strand 3D curved ocean corridors routed across 46 navigable waypoints via Dijkstra + spherical Catmull-Rom splines ([oceanCorridors.ts](src/globe/oceanCorridors.ts)).
  - Animated per-arc propagation waves when focusing scenarios or isolating nodes.
- **Tactile WebGL2 Distortion-Wave Glass HUD** ([opticalGlassManager.ts](src/glass/opticalGlassManager.ts), [OpticalGlassSurface.tsx](src/components/OpticalGlassSurface.tsx))
  - Sub-pixel DOM stability (zero cheap `scale(0.95)` bounce on glass controls).
  - Pointer contact hotspots, radial `backdrop-filter` refractive blur sweeps, S-curl fluid caustics, and coupled cross-HUD sympathetic rim pulses.
- **Staggered Spring Odometer** ([RollingOdometer.tsx](src/components/RollingOdometer.tsx))
  - Per-column spring-damped rolling digits (`55ms` column stagger) with depth scaling and velocity-coupled motion blur that settles crystal-sharp.
- **4 Live Obsidian Accent Themes** ([accentTheme.ts](src/theme/accentTheme.ts))
  - Switch cleanly between **Coral (`珊瑚赤`)**, **Azure (`深海蓝`)**, **Aurora (`极光青`)**, and **Amber (`琥珀金`)** — smoothly interpolating the 3D globe atmosphere, comet corridors, coastal sparks, SVG sparklines, and WebGL2 glass waves (`?theme=azure`).
- **Full ZH / EN Bilingual Mode** ([locale.ts](src/i18n/locale.ts), [evermeAtlasDataEn.ts](src/data/evermeAtlasDataEn.ts))
  - Top-left `中 / EN` pill switches every HUD label, metric unit, search index, scenario, and spatial callout (`?lang=en`).

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:14100/` in your browser.

```bash
# Type-check & production build
npm run typecheck
npm run build
```

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `/` | Open global spatial search popover |
| `Esc` | Close search popover, Inspector card, or active scenario |
| `+` / `-` | Zoom camera in / out |
| `0` | Reset globe camera orientation |

---

## License & Credits

- Licensed under the [MIT License](./LICENSE) — Copyright (c) 2026 Hansen (`Hanyan179`).
- See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for MIT attribution to `uixninja/tactile-glass-ui` shader math and Public Domain attribution for Natural Earth 1:50m datasets.
