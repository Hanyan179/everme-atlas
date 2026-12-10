/**
 * Shared WebGL2 Optical Glass & Distortion-Wave Manager for Everme Atlas.
 *
 * Performance architecture:
 * - Shared `ResizeObserver` caches CSS dimensions per surface (0 `getBoundingClientRect` calls in RAF).
 * - On-demand sleep/wake loop automatically stops `requestAnimationFrame` when all surfaces settle.
 * - Static CSS `backdrop-filter` on `.dw-refract-ring` with lightweight opacity/mask updates (zero per-frame blur kernel thrashing).
 *
 * Domain-warped fluid caustic (`getCausticWave`), interactive fingertip displacement (`warpFluid`),
 * and traveling polar `borderBeam` math adapted from Denys Severyukov's MIT-licensed
 * `uixninja/tactile-glass-ui` (`TactileEngine.ts`).
 */

export type GlassTone = 'coral' | 'silver' | 'neutral';

export type WaveMode = 'click' | 'iris-enter' | 'state-flip' | 'sympathetic';

export interface WaveTriggerOptions {
  originX?: number;
  originY?: number;
  mode?: WaveMode;
  tone?: GlassTone;
  intensity?: number;
  durationMs?: number;
  delayMs?: number;
  refractBlur?: boolean;
}

export interface GlassSurfaceConfig {
  radius: number;
  tone: GlassTone;
  ambient: boolean;
}

interface TrackedSurface {
  id: number;
  surfaceKey?: string;
  parent: HTMLElement | null;
  canvas: HTMLCanvasElement;
  refractEl: HTMLDivElement | null;
  ctx: CanvasRenderingContext2D;
  getConfig: () => GlassSurfaceConfig;
  width: number;
  height: number;
  dpr: number;
  hoverTarget: number;
  hoverCurrent: number;
  pointerX: number;
  pointerY: number;
  pressTarget: number;
  pressCurrent: number;
  pressX: number;
  pressY: number;
  waveOriginX: number | null;
  waveOriginY: number | null;
  waveStartMs: number;
  waveDurationMs: number;
  waveStrength: number;
  waveMode: WaveMode;
  waveTone: GlassTone;
  waveRefractBlur: boolean;
  waveActiveDrawn: boolean;
  refractActive: boolean;
  needsStaticDraw: boolean;
}

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uSize;
uniform float uRadius;
uniform float uTime;
uniform float uHover;
uniform vec2 uPointer;
uniform float uTone;    // 0.0 = neutral, 1.0 = accent, 2.0 = silver
uniform float uAmbient; // 0.0 = standard, 1.0 = ambient wake

uniform float uPressing;
uniform vec2 uPressPos;
uniform vec2 uWaveOrigin;
uniform float uWaveAge;      // seconds since wave start (< 0 => inactive)
uniform float uWaveDuration; // seconds
uniform float uWaveStrength;
uniform float uWaveMode;     // 0.0 = click/state-flip, 1.0 = iris-enter, 2.0 = sympathetic
uniform float uWaveTone;     // 0.0 = neutral, 1.0 = accent, 2.0 = silver
uniform vec3 uAccentPrimary;
uniform vec3 uAccentSheen;
uniform vec3 uAccentHot;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// Adapted from MIT uixninja/tactile-glass-ui (getCausticWave)
float getCausticWave(vec2 p, float t, float frostAmt) {
  p *= 0.95;

  float w1 = sin(p.x * 1.85 + p.y * 0.55 + t * 0.62) * 0.62 +
             cos(p.y * 1.95 - p.x * 0.65 - t * 0.48) * 0.58;
  vec2 pWarp = p + vec2(
    cos(w1 * 2.25 + p.y * 1.15 + t * 0.45),
    sin(w1 * 2.25 - p.x * 1.15 - t * 0.35)
  ) * 0.56;

  float swirl = sin(pWarp.y * 1.75 - pWarp.x * 1.25 + t * 0.52) * 0.75;
  float w2 = sin(pWarp.x * 2.05 + pWarp.y * 1.35 - t * 0.58 + swirl) * 0.58 +
             cos(pWarp.y * 2.30 - pWarp.x * 0.95 + t * 0.50 - swirl * 0.6) * 0.42;

  float wAbs = sqrt(w2 * w2 + 0.022 + frostAmt * frostAmt * 0.045);
  float width = 0.11 + frostAmt * 0.16;
  float ridge = width / (pow(wAbs, 1.50) + width);
  float halo = exp(-wAbs * 1.65) * 0.50;
  return ridge * 0.68 + halo;
}

// Adapted from MIT uixninja/tactile-glass-ui (warpFluid)
vec2 warpFluid(
  vec2 p,
  vec2 pPhys,
  vec2 mouseNorm,
  float hoverAmt,
  vec2 waveNorm,
  float waveAge,
  float waveDur,
  float waveAmt
) {
  if (hoverAmt > 0.001) {
    vec2 dMouse = pPhys - mouseNorm;
    float rMouse = length(dMouse);
    float mouseInf = smoothstep(0.95, 0.0, rMouse);
    vec2 push = dMouse * (mouseInf * 0.68);
    vec2 swirl = vec2(-dMouse.y, dMouse.x) * (mouseInf * 0.42);
    p += (push + swirl) * hoverAmt;
  }

  if (waveAmt > 0.001 && waveAge >= 0.0 && waveAge < waveDur) {
    vec2 dWave = pPhys - waveNorm;
    float rWave = length(dWave);
    float tNorm = clamp(waveAge / max(waveDur, 0.05), 0.0, 1.0);
    float waveFront = tNorm * 2.6;
    float waveWidth = 0.42 + tNorm * 0.38;
    float ring = smoothstep(waveWidth, 0.0, abs(rWave - waveFront));
    float decay = (1.0 - tNorm) * exp(-tNorm * 1.35);
    vec2 waveDir = rWave > 1e-4 ? dWave / rWave : vec2(0.0);
    float splash = ring * sin((rWave - waveFront) * 7.2) * decay * (waveAmt * 0.56);
    p += waveDir * splash;
  }

  return p;
}

vec3 tonePrimary(float t) {
  if (t > 0.5 && t < 1.5) return uAccentPrimary;
  if (t > 1.5) return vec3(0.92, 0.94, 0.98);
  return vec3(0.86, 0.89, 0.94);
}

vec3 toneSheen(float t) {
  if (t > 0.5 && t < 1.5) return uAccentSheen;
  if (t > 1.5) return vec3(0.76, 0.82, 0.91);
  return vec3(0.92, 0.95, 0.98);
}

vec3 toneHot(float t) {
  if (t > 0.5 && t < 1.5) return uAccentHot;
  return vec3(1.00, 1.00, 1.00);
}

void main() {
  vec2 halfSize = uSize * 0.5;
  float maxR = min(halfSize.x, halfSize.y);
  float r = min(uRadius, maxR);

  // Top-left pixel coords matching DOM events
  vec2 px = vec2(vUv.x * uSize.x, (1.0 - vUv.y) * uSize.y);
  vec2 p = px - halfSize;

  float sd = sdRoundedBox(p, halfSize, r);
  if (sd > 0.5) {
    fragColor = vec4(0.0);
    return;
  }

  // Analytical rounded-box outward normal
  vec2 q = abs(p) - halfSize + vec2(r);
  vec2 grad = sign(p) * max(q, vec2(0.0));
  if (length(grad) < 0.001) {
    grad = abs(q.x) > abs(q.y) ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y));
  }
  vec2 norm = normalize(grad);
  float insideDist = max(0.0, -sd);

  // Resting ultra-quiet matte obsidian edge rim + bevel
  float outerRim = exp(-pow(insideDist / 1.10, 2.0));
  float innerBevel = exp(-insideDist / 6.0) * 0.16;

  // Directional 24-deg key light
  vec2 lightDir = normalize(vec2(-0.40, -0.92));
  float dirSheen = pow(max(0.0, dot(norm, lightDir)), 2.2);
  float topArc = pow(max(0.0, dot(norm, vec2(0.0, -1.0))), 2.6);

  // Fluid coordinate field (adapted from TactileEngine.ts)
  float refHeight = max(min(uSize.y, 180.0), 32.0);
  vec2 pPhys = (p / refHeight) * 1.15;
  vec2 mouseNorm = ((uPointer - halfSize) / refHeight) * 1.15;
  vec2 waveNorm = ((uWaveOrigin - halfSize) / refHeight) * 1.15;
  vec2 pSurf = (p / refHeight) * 1.45;
  vec2 pWarped = warpFluid(
    pSurf,
    pPhys,
    mouseNorm,
    uHover,
    waveNorm,
    uWaveAge,
    uWaveDuration,
    uWaveStrength
  );

  float fluidT = uTime * 0.72;
  float causticField = getCausticWave(pWarped, fluidT, 0.14);
  float causticRim = causticField * exp(-insideDist / 11.0);

  // Subtle corner chromatic dispersion (wakes on hover/wave/ambient)
  float cornerFactor = smoothstep(0.20, 0.90, abs(norm.x * norm.y) * 2.0);
  vec3 prismEdge = vec3(
    exp(-pow((insideDist - 0.55) / 0.95, 2.0)),
    exp(-pow((insideDist - 1.05) / 0.95, 2.0)),
    exp(-pow((insideDist - 1.55) / 0.95, 2.0))
  );

  // Pointer cursor-coupled magnetic glow & rim excitation
  float ptrDist = length(px - uPointer);
  float ptrGlow = exp(-pow(ptrDist / 84.0, 2.0)) * uHover;
  float ptrRimBoost = exp(-pow(ptrDist / 112.0, 2.0)) * uHover * outerRim;

  // Localized pointerdown contact ignition directly beneath finger/cursor
  float pressGlow = 0.0;
  float pressRim = 0.0;
  if (uPressing > 0.005) {
    float pDist = length(px - uPressPos);
    pressGlow = exp(-pow(pDist / 54.0, 2.0)) * uPressing;
    pressRim = exp(-pow(pDist / 88.0, 2.0)) * uPressing * (outerRim * 0.85 + exp(-insideDist / 6.5) * 0.45);
  }

  // Active Distortion Wave + Perimeter Bevel Eruption
  vec3 waveCol = vec3(0.0);
  float wavePrismBoost = 0.0;
  if (uWaveAge >= 0.0 && uWaveAge < uWaveDuration && uWaveStrength > 0.005) {
    float t = clamp(uWaveAge / max(uWaveDuration, 0.05), 0.0, 1.0);
    float tEase = 1.0 - pow(1.0 - t, 2.15);
    float attack = smoothstep(0.0, 0.055, t);
    float bodyDecay = pow(1.0 - t, 1.15);
    float env = attack * bodyDecay * uWaveStrength;
    float rimHold = smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.26, 1.0, t)) * uWaveStrength;

    float dTL = length(uWaveOrigin);
    float dTR = length(uWaveOrigin - vec2(uSize.x, 0.0));
    float dBL = length(uWaveOrigin - vec2(0.0, uSize.y));
    float dBR = length(uWaveOrigin - uSize);
    float maxDist = max(max(dTL, dTR), max(dBL, dBR));

    vec3 wPrimary = tonePrimary(uWaveTone);
    vec3 wSheen = toneSheen(uWaveTone);
    vec3 wHot = toneHot(uWaveTone);

    // 1. Expanding radial caustic shockfront across the glass body
    if (uWaveMode < 1.5) {
      float waveR = tEase * maxDist * 1.16;
      float ringWidth = mix(28.0, 50.0, t);
      float radialDist = abs(length(px - uWaveOrigin) - waveR);
      float radialRing = exp(-pow(radialDist / ringWidth, 2.0));
      float innerGlow = radialRing * (0.28 + 0.72 * causticField);
      waveCol += mix(wPrimary, wSheen, 0.55) * innerGlow * env * 0.68;

      if (uWaveMode > 0.5) {
        float outerVeil = smoothstep(waveR - 36.0, waveR + 24.0, length(px - uWaveOrigin));
        waveCol += wSheen * outerVeil * (1.0 - t) * 0.22 * uWaveStrength;
      }
    }

    // 2. Polar border beam & liquid perimeter bevel shockwave
    float aspect = halfSize.x / max(halfSize.y, 1.0);
    float theta = atan(p.y * aspect, p.x);
    float clickAngle = atan((uWaveOrigin.y - halfSize.y) * aspect, uWaveOrigin.x - halfSize.x);
    float orbit = theta - clickAngle - t * 4.2;

    float beamSweep = 0.62 + 0.38 * cos(orbit) + 0.18 * sin(theta * 2.0 + uWaveAge * 6.5);
    float liquidPockets = mix(0.84, 0.32 + 0.92 * causticField, smoothstep(0.08, 0.55, t));

    float rimHaloDist = min(14.0, max(5.0, min(halfSize.x, halfSize.y) * 0.32));
    float bevelGlowBand = exp(-insideDist / rimHaloDist);
    float tightRim = exp(-pow(insideDist / 1.45, 2.0));

    float bevelPulse = bevelGlowBand * beamSweep * liquidPockets * rimHold;
    float rimPulse = tightRim * beamSweep * mix(0.95, causticField + 0.35, t) * rimHold;

    waveCol += wPrimary * bevelPulse * 0.78;
    waveCol += mix(wPrimary, wHot, 0.52) * rimPulse * 1.02;

    float cometCrest = pow(clamp(cos(orbit) * 0.5 + 0.5, 0.0, 1.0), 3.0);
    waveCol += wHot * tightRim * cometCrest * rimHold * 0.72;

    wavePrismBoost = rimHold * 0.45;
  }

  vec3 primaryTint = tonePrimary(uTone);
  vec3 secondaryTint = toneSheen(uTone);
  float toneMix = uTone > 0.5 ? 0.54 : 0.16;

  vec3 rimColor = mix(vec3(0.76, 0.81, 0.88), primaryTint, toneMix);
  vec3 sheenColor = mix(vec3(0.92, 0.94, 0.98), secondaryTint, toneMix * 0.85);

  vec3 col = vec3(0.0);
  col += rimColor * outerRim * (0.026 + 0.048 * dirSheen + 0.12 * topArc * uAmbient);
  col += sheenColor * innerBevel * (0.032 + 0.068 * dirSheen + 0.10 * topArc * uAmbient);
  col += primaryTint * causticRim * (0.022 + 0.095 * uAmbient + 0.11 * uHover);

  vec3 dispCol = prismEdge * cornerFactor * (0.03 + 0.16 * uHover + 0.08 * uAmbient + wavePrismBoost);
  col += dispCol * mix(vec3(1.0), primaryTint, 0.42);

  col += sheenColor * ptrGlow * 0.085;
  col += primaryTint * ptrRimBoost * 0.40;
  col += mix(primaryTint, toneHot(uTone), 0.65) * pressGlow * 0.42;
  col += toneHot(uTone) * pressRim * 0.72;
  col += waveCol;

  float edgeFade = 1.0 - smoothstep(-0.4, 0.4, sd);
  col *= edgeFade;

  fragColor = vec4(col, 1.0);
}
`;

class OpticalGlassManager {
  private glCanvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private surfaces = new Map<number, TrackedSurface>();
  private parentToSurface = new WeakMap<Element, TrackedSurface>();
  private resizeObserver: ResizeObserver | null = null;
  private nextId = 1;
  private rafId: number | null = null;
  private startTime = performance.now();
  private reducedMotion = false;
  private targetAccentPrimary: [number, number, number] = [1.0, 0.38, 0.41];
  private targetAccentSheen: [number, number, number] = [1.0, 0.65, 0.62];
  private targetAccentHot: [number, number, number] = [1.0, 0.93, 0.91];
  private curAccentPrimary: [number, number, number] = [1.0, 0.38, 0.41];
  private curAccentSheen: [number, number, number] = [1.0, 0.65, 0.62];
  private curAccentHot: [number, number, number] = [1.0, 0.93, 0.91];

  constructor() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const s = this.parentToSurface.get(entry.target);
          if (!s) continue;
          const w = Math.round(entry.contentRect.width);
          const h = Math.round(entry.contentRect.height);
          if (w > 0 && h > 0 && (w !== s.width || h !== s.height)) {
            s.width = w;
            s.height = h;
            s.needsStaticDraw = true;
            this.ensureLoop();
          }
        }
      });
    }
  }

  private ensureGL(): boolean {
    if (this.gl && this.program) return true;
    if (typeof document === 'undefined') return false;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl) return false;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('[OpticalGlassManager] shader error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('[OpticalGlassManager] link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return false;
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.useProgram(prog);
    const names = [
      'uSize',
      'uRadius',
      'uTime',
      'uHover',
      'uPointer',
      'uTone',
      'uAmbient',
      'uPressing',
      'uPressPos',
      'uWaveOrigin',
      'uWaveAge',
      'uWaveDuration',
      'uWaveStrength',
      'uWaveMode',
      'uWaveTone',
      'uAccentPrimary',
      'uAccentSheen',
      'uAccentHot',
    ];
    for (const name of names) {
      this.uniforms[name] = gl.getUniformLocation(prog, name);
    }

    this.glCanvas = canvas;
    this.gl = gl;
    this.program = prog;
    return true;
  }

  private fireSurfaceWave(s: TrackedSurface, opts: WaveTriggerOptions = {}): void {
    const cfg = s.getConfig();
    if (this.reducedMotion) {
      s.needsStaticDraw = true;
      this.ensureLoop();
      return;
    }
    const w = s.width > 0 ? s.width : s.parent ? s.parent.offsetWidth : 0;
    const h = s.height > 0 ? s.height : s.parent ? s.parent.offsetHeight : 0;

    s.waveOriginX =
      opts.originX !== undefined ? opts.originX : w > 0 ? w * 0.5 : null;
    s.waveOriginY =
      opts.originY !== undefined ? opts.originY : h > 0 ? h * 0.5 : null;
    s.waveStartMs = performance.now() + (opts.delayMs ?? 0);
    s.waveDurationMs = opts.durationMs ?? 640;
    s.waveStrength = opts.intensity ?? 1.0;
    s.waveMode = opts.mode ?? 'click';
    s.waveTone = opts.tone ?? cfg.tone;
    s.waveRefractBlur = opts.refractBlur ?? false;
    s.waveActiveDrawn = true;
    s.needsStaticDraw = true;
    this.ensureLoop();
  }

  public register(
    canvas: HTMLCanvasElement,
    refractEl: HTMLDivElement | null,
    getConfig: () => GlassSurfaceConfig,
    surfaceKey?: string,
  ): {
    unregister: () => void;
    setPointer: (localX: number, localY: number, hovering: boolean) => void;
    setPressing: (localX: number, localY: number, pressing: boolean) => void;
    triggerWave: (opts?: WaveTriggerOptions) => void;
    markDirty: () => void;
  } {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        unregister: () => {},
        setPointer: () => {},
        setPressing: () => {},
        triggerWave: () => {},
        markDirty: () => {},
      };
    }

    const parent = canvas.parentElement;
    const initW = parent ? Math.round(parent.offsetWidth) : 0;
    const initH = parent ? Math.round(parent.offsetHeight) : 0;

    const id = this.nextId;
    this.nextId += 1;

    const surface: TrackedSurface = {
      id,
      surfaceKey,
      parent,
      canvas,
      refractEl,
      ctx,
      getConfig,
      width: initW,
      height: initH,
      dpr: 1,
      hoverTarget: 0,
      hoverCurrent: 0,
      pointerX: 0,
      pointerY: 0,
      pressTarget: 0,
      pressCurrent: 0,
      pressX: 0,
      pressY: 0,
      waveOriginX: null,
      waveOriginY: null,
      waveStartMs: -99999,
      waveDurationMs: 640,
      waveStrength: 0,
      waveMode: 'click',
      waveTone: 'neutral',
      waveRefractBlur: false,
      waveActiveDrawn: false,
      refractActive: false,
      needsStaticDraw: true,
    };

    this.surfaces.set(id, surface);
    if (parent && this.resizeObserver) {
      this.parentToSurface.set(parent, surface);
      this.resizeObserver.observe(parent);
    }
    this.ensureLoop();

    return {
      unregister: () => {
        this.clearRefract(surface);
        if (parent && this.resizeObserver) {
          this.resizeObserver.unobserve(parent);
          this.parentToSurface.delete(parent);
        }
        this.surfaces.delete(id);
        if (this.surfaces.size === 0 && this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      },
      setPointer: (lx, ly, hovering) => {
        surface.pointerX = lx;
        surface.pointerY = ly;
        surface.hoverTarget = hovering ? 1 : 0;
        surface.needsStaticDraw = true;
        this.ensureLoop();
      },
      setPressing: (lx, ly, pressing) => {
        if (pressing) {
          surface.pressX = lx;
          surface.pressY = ly;
          surface.pressTarget = 1;
        } else {
          surface.pressTarget = 0;
        }
        surface.needsStaticDraw = true;
        this.ensureLoop();
      },
      triggerWave: (opts) => {
        this.fireSurfaceWave(surface, opts);
      },
      markDirty: () => {
        surface.needsStaticDraw = true;
        this.ensureLoop();
      },
    };
  }

  public setAccentColors(
    primary: [number, number, number],
    sheen: [number, number, number],
    hot: [number, number, number],
  ): void {
    this.targetAccentPrimary = [...primary];
    this.targetAccentSheen = [...sheen];
    this.targetAccentHot = [...hot];
    if (this.reducedMotion) {
      this.curAccentPrimary = [...primary];
      this.curAccentSheen = [...sheen];
      this.curAccentHot = [...hot];
    }
    for (const s of this.surfaces.values()) {
      s.needsStaticDraw = true;
    }
    this.ensureLoop();
  }

  public triggerSurfaceWave(surfaceKey: string, opts: WaveTriggerOptions = {}): void {
    for (const s of this.surfaces.values()) {
      if (s.surfaceKey === surfaceKey) {
        this.fireSurfaceWave(s, opts);
      }
    }
  }

  public triggerSympatheticWave(
    tone: GlassTone,
    opts?: { excludeKeys?: string[]; delayMs?: number; intensity?: number },
  ): void {
    const exclude = new Set(opts?.excludeKeys ?? []);
    const targetKeys = new Set([
      'search-bar',
      'camera-capsule',
      'reset-capsule',
      'fault-pill',
      'inspector',
      'lang-toggle',
      'theme-switcher',
    ]);

    for (const s of this.surfaces.values()) {
      if (!s.surfaceKey || !targetKeys.has(s.surfaceKey)) continue;
      if (exclude.has(s.surfaceKey)) continue;
      this.fireSurfaceWave(s, {
        mode: 'sympathetic',
        tone,
        intensity: opts?.intensity ?? 0.90,
        durationMs: 600,
        delayMs: opts?.delayMs ?? 25,
        refractBlur: false,
      });
    }
  }

  private clearRefract(s: TrackedSurface): void {
    if (!s.refractEl || !s.refractActive) return;
    s.refractEl.style.display = 'none';
    s.refractEl.style.maskImage = '';
    s.refractEl.style.setProperty('-webkit-mask-image', '');
    s.refractEl.style.opacity = '';
    s.refractActive = false;
  }

  private updateRefractOverlay(
    s: TrackedSurface,
    cssW: number,
    cssH: number,
    ox: number,
    oy: number,
    ageMs: number,
  ): void {
    const el = s.refractEl;
    if (!el) return;

    if (
      this.reducedMotion ||
      !s.waveRefractBlur ||
      ageMs < 0 ||
      ageMs >= s.waveDurationMs ||
      s.waveStrength <= 0.005
    ) {
      this.clearRefract(s);
      return;
    }

    const t = Math.max(0, Math.min(1, ageMs / s.waveDurationMs));
    const tEase = 1 - Math.pow(1 - t, 2.15);
    const maxDist = Math.max(
      Math.hypot(ox, oy),
      Math.hypot(cssW - ox, oy),
      Math.hypot(ox, cssH - oy),
      Math.hypot(cssW - ox, cssH - oy),
    );

    let maskStr = '';
    let opacity = 1;

    if (s.waveMode === 'iris-enter') {
      const innerClear = Math.max(0, tEase * maxDist * 1.12 - 42);
      const innerSoft = innerClear + 66;
      maskStr = `radial-gradient(circle at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, transparent ${innerClear.toFixed(1)}px, rgba(0,0,0,0.96) ${innerSoft.toFixed(1)}px, rgba(0,0,0,0.98) 100%)`;
      opacity = t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.55);
    } else {
      const ringR = tEase * maxDist * 1.14;
      const band = 32 + t * 24;
      const feather = 42 + t * 20;
      const r0 = Math.max(0, ringR - band - feather);
      const r1 = Math.max(0, ringR - band * 0.5);
      const r2 = ringR + band * 0.5;
      const r3 = ringR + band + feather;
      maskStr = `radial-gradient(circle at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, transparent ${r0.toFixed(1)}px, rgba(0,0,0,0.95) ${r1.toFixed(1)}px, rgba(0,0,0,0.95) ${r2.toFixed(1)}px, transparent ${r3.toFixed(1)}px)`;
      opacity = Math.sin(Math.pow(t, 0.85) * Math.PI) * Math.min(1, s.waveStrength);
    }

    // Static CSS backdrop-filter stays on `.dw-refract-ring`; only mask + opacity animate at 60fps
    el.style.display = 'block';
    el.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
    el.style.maskImage = maskStr;
    el.style.setProperty('-webkit-mask-image', maskStr);
    s.refractActive = true;
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.surfaces.size === 0) return;
    const step = () => {
      if (this.surfaces.size === 0) {
        this.rafId = null;
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) {
        this.rafId = requestAnimationFrame(step);
        return;
      }
      const keepAlive = this.renderAll();
      if (keepAlive) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private renderAll(): boolean {
    if (!this.ensureGL() || !this.gl || !this.glCanvas || !this.program) return false;

    const gl = this.gl;
    const glCanvas = this.glCanvas;
    const now = performance.now();
    const elapsedSec = this.reducedMotion ? 0 : (now - this.startTime) * 0.001;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const lerp3 = (
      cur: [number, number, number],
      tgt: [number, number, number],
      alpha: number,
    ) => {
      cur[0] += (tgt[0] - cur[0]) * alpha;
      cur[1] += (tgt[1] - cur[1]) * alpha;
      cur[2] += (tgt[2] - cur[2]) * alpha;
    };
    const accentDist =
      Math.abs(this.targetAccentPrimary[0] - this.curAccentPrimary[0]) +
      Math.abs(this.targetAccentPrimary[1] - this.curAccentPrimary[1]) +
      Math.abs(this.targetAccentPrimary[2] - this.curAccentPrimary[2]);
    const accentChanging = accentDist > 0.002;
    const accentRate = this.reducedMotion ? 1 : 0.22;
    lerp3(this.curAccentPrimary, this.targetAccentPrimary, accentRate);
    lerp3(this.curAccentSheen, this.targetAccentSheen, accentRate);
    lerp3(this.curAccentHot, this.targetAccentHot, accentRate);

    let anyAnimatedNextFrame = accentChanging;

    for (const s of this.surfaces.values()) {
      const parent = s.parent;
      if (!parent) continue;

      if (s.width <= 0 || s.height <= 0) {
        s.width = Math.round(parent.offsetWidth);
        s.height = Math.round(parent.offsetHeight);
      }
      if (s.width < 4 || s.height < 4) continue;

      const cssW = s.width;
      const cssH = s.height;
      const pxW = Math.max(1, Math.round(cssW * dpr));
      const pxH = Math.max(1, Math.round(cssH * dpr));

      if (s.canvas.width !== pxW || s.canvas.height !== pxH) {
        s.canvas.width = pxW;
        s.canvas.height = pxH;
        s.dpr = dpr;
        s.needsStaticDraw = true;
      }

      const ageMs = now - s.waveStartMs;
      const ox = s.waveOriginX !== null ? s.waveOriginX : cssW * 0.5;
      const oy = s.waveOriginY !== null ? s.waveOriginY : cssH * 0.5;

      this.updateRefractOverlay(s, cssW, cssH, ox, oy, ageMs);

      const wavePendingOrRunning = ageMs >= -150 && ageMs < s.waveDurationMs;
      const waveJustEnded = s.waveActiveDrawn && ageMs >= s.waveDurationMs;
      const hoverMoving = s.hoverTarget > 0 || s.hoverCurrent > 0.004;
      const pressMoving = s.pressTarget > 0 || s.pressCurrent > 0.004;
      const cfg = s.getConfig();
      const ambientRunning = !this.reducedMotion && cfg.ambient;

      const shouldDraw =
        s.needsStaticDraw ||
        accentChanging ||
        (!this.reducedMotion &&
          (wavePendingOrRunning || waveJustEnded || hoverMoving || pressMoving || ambientRunning));

      if (!shouldDraw) {
        continue;
      }

      s.needsStaticDraw = false;
      if (waveJustEnded) {
        s.waveActiveDrawn = false;
        s.waveStartMs = -99999;
      }

      if (glCanvas.width < pxW || glCanvas.height < pxH) {
        glCanvas.width = Math.max(glCanvas.width, pxW);
        glCanvas.height = Math.max(glCanvas.height, pxH);
      }

      s.hoverCurrent += (s.hoverTarget - s.hoverCurrent) * 0.18;
      if (s.hoverTarget === 0 && s.hoverCurrent <= 0.004) s.hoverCurrent = 0;

      const pressRate = s.pressTarget > s.pressCurrent ? 0.45 : 0.16;
      s.pressCurrent += (s.pressTarget - s.pressCurrent) * pressRate;
      if (s.pressTarget === 0 && s.pressCurrent <= 0.004) s.pressCurrent = 0;

      if (
        !this.reducedMotion &&
        (wavePendingOrRunning || s.hoverCurrent > 0 || s.hoverTarget > 0 || s.pressCurrent > 0 || s.pressTarget > 0 || cfg.ambient)
      ) {
        anyAnimatedNextFrame = true;
      }

      const toneToNum = (t: GlassTone): number => (t === 'coral' ? 1 : t === 'silver' ? 2 : 0);
      const modeToNum = (m: WaveMode): number =>
        m === 'iris-enter' ? 1 : m === 'sympathetic' ? 2 : 0;

      const waveAgeSec = ageMs >= 0 && ageMs < s.waveDurationMs ? ageMs * 0.001 : -1.0;

      gl.viewport(0, 0, pxW, pxH);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, pxW, pxH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(this.uniforms.uSize, cssW, cssH);
      gl.uniform1f(this.uniforms.uRadius, cfg.radius);
      gl.uniform1f(this.uniforms.uTime, elapsedSec + s.id * 1.37);
      gl.uniform1f(this.uniforms.uHover, s.hoverCurrent);
      gl.uniform2f(this.uniforms.uPointer, s.pointerX, s.pointerY);
      gl.uniform1f(this.uniforms.uTone, toneToNum(cfg.tone));
      gl.uniform1f(this.uniforms.uAmbient, cfg.ambient ? 1 : 0);

      gl.uniform1f(this.uniforms.uPressing, s.pressCurrent);
      gl.uniform2f(this.uniforms.uPressPos, s.pressX, s.pressY);
      gl.uniform2f(this.uniforms.uWaveOrigin, ox, oy);
      gl.uniform1f(this.uniforms.uWaveAge, waveAgeSec);
      gl.uniform1f(this.uniforms.uWaveDuration, Math.max(0.08, s.waveDurationMs * 0.001));
      gl.uniform1f(this.uniforms.uWaveStrength, s.waveStrength);
      gl.uniform1f(this.uniforms.uWaveMode, modeToNum(s.waveMode));
      gl.uniform1f(this.uniforms.uWaveTone, toneToNum(s.waveTone));
      gl.uniform3f(
        this.uniforms.uAccentPrimary,
        this.curAccentPrimary[0],
        this.curAccentPrimary[1],
        this.curAccentPrimary[2],
      );
      gl.uniform3f(
        this.uniforms.uAccentSheen,
        this.curAccentSheen[0],
        this.curAccentSheen[1],
        this.curAccentSheen[2],
      );
      gl.uniform3f(
        this.uniforms.uAccentHot,
        this.curAccentHot[0],
        this.curAccentHot[1],
        this.curAccentHot[2],
      );

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.SCISSOR_TEST);

      const srcY = glCanvas.height - pxH;
      s.ctx.clearRect(0, 0, pxW, pxH);
      s.ctx.drawImage(glCanvas, 0, srcY, pxW, pxH, 0, 0, pxW, pxH);
    }

    return anyAnimatedNextFrame;
  }
}

export const opticalGlassManager = new OpticalGlassManager();
