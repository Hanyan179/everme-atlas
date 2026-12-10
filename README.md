# Everme Personal Atlas (`everme-atlas`)

**English** | [简体中文](./README.zh-CN.md)

An interactive 3D obsidian globe and borderless WebGL2 tactile HUD prototype built with React 19, Three.js, GLSL shaders, and Natural Earth 1:50m vector cartography — featuring full **ZH / EN bilingual switching**, **4 live accent color themes**, oceanic corridor routing, refractive distortion waves, and a staggered motion-blurred spring odometer.

---

## Key Features

- **3D Obsidian Earth, Solar-Eclipse Corona & Comet Flares** ([EvermeGlobeEngine.ts](src/globe/EvermeGlobeEngine.ts))
  - Full-sphere obsidian presentation with bright 3-layer atmospheric eclipse rim, screen-space `fwidth` vector coastlines/lakes/rivers, ~920 illuminated coastal pinpoint sparks, and deep-space starfield (zero political boundaries).
  - Multi-strand 3D curved ocean corridors routed across 46 navigable waypoints via Dijkstra + spherical Catmull-Rom splines ([oceanCorridors.ts](src/globe/oceanCorridors.ts)), topped with blazing additive GPU comet-head star flares.
  - Direct 3D clicking on both nodes and ocean corridors (opening Node/Route Inspector Cards with isolated detour rerouting and 3D sonar ripple rings), plus 60fps DOM-tracked hover tooltips.
- **60fps Tactile WebGL2 Distortion-Wave Glass HUD** ([opticalGlassManager.ts](src/glass/opticalGlassManager.ts), [OpticalGlassSurface.tsx](src/components/OpticalGlassSurface.tsx))
  - Sleep/wake WebGL2 glass loop (`ResizeObserver`-cached rects, zero per-frame blur kernel allocations) delivering fluid interaction with radial refractive blur sweeps, S-curl fluid caustics, and coupled cross-HUD sympathetic pulses.
- **Zero-Rerender Staggered Spring Odometer** ([RollingOdometer.tsx](src/components/RollingOdometer.tsx))
  - Direct DOM spring-damped rolling digits (`42ms` column stagger) with zero React state churn at 60fps.
- **Live Timeline Scrubbing, Solo Layer Filters & Multi-Scenario Stacking**
  - Idle sparkline auto-plays smoothly across 2022–2026 in sync with the hero odometer (`Hover` to inspect, `Click/Drag` to scrub & pin, `×` to resume).
  - Stack multiple narrative views with multi-branch SVG connector trees, solo-filter any topology layer (`Landscapes / Public works / Inspiration arcs / Thought notes`), and inspect/block ocean corridors directly from the HUD or 3D globe.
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
