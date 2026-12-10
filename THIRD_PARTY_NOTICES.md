# Third-Party Notices & Attributions

This project includes adapted mathematical functions and public-domain cartographic assets from the following sources:

---

## 1. `uixninja/tactile-glass-ui` (MIT License)

Parts of `src/glass/opticalGlassManager.ts` (specifically the domain-warped caustic function `getCausticWave`, the pointer/splash distortion helper `warpFluid`, and polar `borderBeam` rim math) were adapted from [uixninja/tactile-glass-ui](https://github.com/uixninja/tactile-glass-ui).

```text
MIT License

Copyright (c) 2026 uixNinja

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. Natural Earth 1:50m Vector Cartography (Public Domain)

`public/geo/earth-50m.json` was compiled using `scripts/build-geo.mjs` from [nvkelso/natural-earth-vector](https://github.com/nvkelso/natural-earth-vector) (`ne_50m_land`, `ne_50m_lakes`, and `ne_50m_rivers_lake_centerlines` — Natural Earth Public Domain / CC0, with no political country boundaries).

---

## 3. Interaction & Aesthetic Inspiration

The tactile HUD interaction pacing and optical wave design were inspired by Denys Severyukov (`uixNinja`)'s spatial UI exploration at `gtc.uixninja.com` and `kit.uixninja.com`. All domain models, 3D globe rendering, ocean corridor routing, odometer physics, bilingual localization, and UI components in this repository were newly authored for Everme Atlas.
