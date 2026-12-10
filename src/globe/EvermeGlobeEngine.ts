import * as THREE from 'three';
import {
  ALL_ARCS,
  ALL_NODES,
  type AtlasArc,
  type AtlasNode,
  type LayerVisibility,
  NODE_BY_ID,
} from '../data/evermeAtlasData';
import { ACCENT_THEMES, type AccentThemeSpec } from '../theme/accentTheme';
import { buildOceanCorridorCurve } from './oceanCorridors';
import {
  buildVectorLandTexture,
  loadVectorEarthData,
  type VectorEarthData,
} from './vectorEarthLoader';

export interface SpatialPinBinding {
  id: string;
  lat: number;
  lon: number;
  altitude?: number;
  element: HTMLElement;
}

export interface EngineVisualState {
  visibility: LayerVisibility;
  focusedNodeIds: ReadonlySet<string>;
  isolatedNodeIds: ReadonlySet<string>;
  highlightedArcIds: ReadonlySet<string>;
  severedArcIds: ReadonlySet<string>;
  reroutedArcIds: ReadonlySet<string>;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  hasActiveFocus: boolean;
  focusCenter: { lat: number; lon: number } | null;
  pulseBoost: number;
}

export interface GlobeCallbacks {
  onHoverNode?: (node: AtlasNode | null, screenPos: { x: number; y: number } | null) => void;
  onSelectNode?: (node: AtlasNode | null) => void;
  onVectorEarthReady?: (data: VectorEarthData) => void;
  onCameraInteract?: () => void;
}

export function latLonToVec3(latDeg: number, lonDeg: number, radius = 1): THREE.Vector3 {
  const phi = ((lonDeg + 180) / 360) * Math.PI * 2;
  const theta = ((90 - latDeg) / 180) * Math.PI;
  const sinTheta = Math.sin(theta);
  return new THREE.Vector3(
    -radius * Math.cos(phi) * sinTheta,
    radius * Math.cos(theta),
    radius * Math.sin(phi) * sinTheta,
  );
}

const DEFAULT_CAM_LAT = 20;
const DEFAULT_CAM_LON = 114;
const DEFAULT_CAM_DISTANCE = 2.04;

const EARTH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uLandMap;
  uniform vec3 uKeyLightDir;
  uniform vec3 uRimInner;
  uniform vec3 uRimOuter;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    float landMask = texture2D(uLandMap, vUv).r;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    float fw = max(fwidth(landMask), 0.004);
    float landFill = smoothstep(0.5 - fw, 0.5 + fw, landMask);

    float keyLight = clamp(dot(N, normalize(uKeyLightDir)) * 0.4 + 0.6, 0.0, 1.0);

    // Pure obsidian ocean (#090a0d) & flat matte basalt landmasses (#181b22)
    vec3 oceanCol = vec3(0.032, 0.036, 0.046) * (0.94 + 0.08 * keyLight);
    vec3 landCol = vec3(0.094, 0.105, 0.132) * (0.90 + 0.14 * keyLight);

    vec3 col = mix(oceanCol, landCol, landFill);

    // Whisper-soft Fresnel upper-horizon warmth
    float fresnel = pow(1.0 - ndotv, 4.8);
    float upperBias = smoothstep(-0.25, 0.85, N.y);
    vec3 rimCol = mix(uRimOuter, uRimInner, upperBias);
    col += rimCol * fresnel * (0.14 + 0.18 * upperBias);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    // r=1.06 BackSide shell around r=1.00 Earth -> grazing angle ~0.332
    float rimAngle = clamp(dot(-N, V), 0.0, 1.0);
    float glow = smoothstep(0.03, 0.331, rimAngle);
    glow = pow(glow, 3.2);

    float upperFade = smoothstep(-0.25, 0.88, N.y);
    vec3 col = mix(uOuterColor, uInnerColor, glow);

    float intensity = glow * (0.04 + 0.18 * upperFade);
    gl_FragColor = vec4(col * intensity, intensity);
  }
`;

const STARFIELD_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    float twinkle = 0.56 + 0.44 * sin(uTime * 1.1 + aPhase);
    vAlpha = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / -mvPosition.z), 1.0, 3.6);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STARFIELD_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float radial = pow(1.0 - d * 2.0, 2.5);
    gl_FragColor = vec4(vColor, radial * vAlpha * 0.52);
  }
`;

const COASTAL_SPARKS_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  uniform float uPixelRatio;
  uniform float uTime;

  varying float vFacing;
  varying float vTwinkle;

  void main() {
    vec3 worldNormal = normalize(mat3(modelMatrix) * position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec3 viewDir = normalize(cameraPosition - wp.xyz);
    vFacing = smoothstep(-0.02, 0.22, dot(worldNormal, viewDir));
    vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);

    vec4 mvPosition = viewMatrix * wp;
    gl_PointSize = clamp(aSize * uPixelRatio * (1.9 / max(1.0, -mvPosition.z)), 1.5, 6.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const COASTAL_SPARKS_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSparkGlow;
  uniform vec3 uSparkCore;

  varying float vFacing;
  varying float vTwinkle;

  void main() {
    if (vFacing < 0.02) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    float core = exp(-d * d * 16.0);
    float halo = exp(-d * d * 4.5) * 0.42;
    vec3 col = mix(uSparkGlow, uSparkCore, core);
    float alpha = (core + halo) * vFacing * vTwinkle * 0.72;
    gl_FragColor = vec4(col, alpha);
  }
`;

const ARCS_VERTEX_SHADER = /* glsl */ `
  attribute float aProgress;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aState;
  attribute float aPrevState;
  attribute float aTransStart;
  attribute float aLayer;
  attribute float aArcLen;

  varying float vProgress;
  varying float vSpeed;
  varying float vPhase;
  varying float vState;
  varying float vPrevState;
  varying float vTransStart;
  varying float vLayer;
  varying float vArcLen;

  void main() {
    vProgress = aProgress;
    vSpeed = aSpeed;
    vPhase = aPhase;
    vState = aState;
    vPrevState = aPrevState;
    vTransStart = aTransStart;
    vLayer = aLayer;
    vArcLen = aArcLen;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ARCS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPrimaryOpacity;
  uniform float uFeederOpacity;
  uniform float uPulseBoost;
  uniform vec3 uBasePrimary;
  uniform vec3 uBaseFeeder;
  uniform vec3 uFocusColor;
  uniform vec3 uRerouteColor;
  uniform vec3 uTailStart;
  uniform vec3 uTailEnd;
  uniform vec3 uDimColor;
  uniform vec3 uWaveCrestColor;

  varying float vProgress;
  varying float vSpeed;
  varying float vPhase;
  varying float vState;
  varying float vPrevState;
  varying float vTransStart;
  varying float vLayer;
  varying float vArcLen;

  vec4 evalArcVisual(float st, float layerAlpha) {
    // Isolated / severed state -> sleek continuous muted silver-grey ribbon
    if (st > 2.5 && st < 3.5) {
      float shimmer = 0.78 + 0.22 * sin(vProgress * 18.0 - uTime * 1.1);
      vec3 silver = vec3(0.68, 0.73, 0.81);
      return vec4(silver, 0.34 * shimmer * layerAlpha);
    }

    // Dimmed background corridors during focus/hover
    if (st > 1.5 && st < 2.5) {
      float baseAlpha = (vLayer < 0.5 ? 0.08 : 0.03) * layerAlpha;
      return vec4(uDimColor, baseAlpha);
    }

    float isFocused = (st > 0.5 && st < 1.5) ? 1.0 : 0.0;
    float isRerouted = (st > 3.5) ? 1.0 : 0.0;

    float speedMult = (1.0 + isFocused * 0.5 + isRerouted * 0.65) * uPulseBoost;
    float pulseHead = fract(uTime * vSpeed * speedMult + vPhase);
    float distBehind = fract(pulseHead - vProgress);

    float tailLen = mix(0.20, 0.30, max(isFocused, isRerouted));
    float comet = distBehind < tailLen ? pow(1.0 - distBehind / tailLen, 3.0) : 0.0;
    float headSpark = pow(comet, 3.6);

    vec3 baseThread = vLayer < 0.5 ? uBasePrimary : uBaseFeeder;
    if (isFocused > 0.5) baseThread = uFocusColor;
    if (isRerouted > 0.5) baseThread = uRerouteColor;

    vec3 tailColor = mix(uTailStart, uTailEnd, comet * 0.6);
    vec3 headColor = vec3(0.98, 0.99, 1.0);
    vec3 pulseColor = mix(tailColor, headColor, headSpark);
    vec3 finalCol = mix(baseThread, pulseColor, clamp(comet * 1.25, 0.0, 1.0));

    float baseAlpha = vLayer < 0.5 ? 0.28 : 0.12;
    if (isFocused > 0.5) baseAlpha = 0.62;
    if (isRerouted > 0.5) baseAlpha = 0.78;

    float alpha = clamp(baseAlpha + comet * 0.78, 0.0, 1.0) * layerAlpha;
    return vec4(finalCol, alpha);
  }

  void main() {
    float layerAlpha = vLayer < 0.5 ? uPrimaryOpacity : uFeederOpacity;
    if (layerAlpha < 0.01) discard;

    vec4 nextCol = evalArcVisual(vState, layerAlpha);
    float transAge = uTime - vTransStart;

    if (transAge >= 0.0 && transAge < 0.92 && abs(vState - vPrevState) > 0.1) {
      vec4 prevCol = evalArcVisual(vPrevState, layerAlpha);
      float prog = clamp(transAge / 0.88, 0.0, 1.0);
      float wavePos = prog * 1.32 - 0.14;
      float blend = 1.0 - smoothstep(wavePos - 0.14, wavePos + 0.08, vProgress);
      float crest = exp(-pow((vProgress - wavePos) / 0.075, 2.0)) * (1.0 - prog) * 0.95;
      vec4 mixed = mix(prevCol, nextCol, blend);
      vec3 crestCol = (vState > 2.5 && vState < 3.5) ? vec3(0.95, 0.97, 1.0) : uWaveCrestColor;
      mixed.rgb = mix(mixed.rgb, crestCol, clamp(crest, 0.0, 1.0));
      mixed.a = clamp(mixed.a + crest * 0.46 * layerAlpha, 0.0, 1.0);
      gl_FragColor = mixed;
      return;
    }

    gl_FragColor = nextCol;
  }
`;

const NODES_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aKind;
  attribute float aState;
  attribute float aSeed;

  uniform float uPixelRatio;
  uniform float uLandscapesOpacity;
  uniform float uWorksOpacity;
  uniform float uNotesOpacity;
  uniform float uTime;

  varying float vKind;
  varying float vState;
  varying float vSeed;
  varying float vLayerAlpha;
  varying float vFacing;

  void main() {
    vKind = aKind;
    vState = aState;
    vSeed = aSeed;

    float layerAlpha = uLandscapesOpacity;
    if (aKind > 0.5 && aKind < 1.5) layerAlpha = uWorksOpacity;
    if (aKind > 1.5) layerAlpha = uNotesOpacity;
    vLayerAlpha = layerAlpha;

    vec3 worldNormal = normalize(mat3(modelMatrix) * position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec3 viewDir = normalize(cameraPosition - wp.xyz);
    vFacing = smoothstep(-0.04, 0.18, dot(worldNormal, viewDir));

    float pulse = 1.0;
    if (aState > 3.5) {
      pulse = 1.0 + 0.12 * sin(uTime * 2.6 + aSeed * 6.2831);
    }

    float stateScale = 1.0;
    if (aState > 0.5 && aState < 1.5) stateScale = 1.25;
    else if (aState > 1.5 && aState < 2.5) stateScale = 0.75;
    else if (aState > 2.5 && aState < 3.5) stateScale = 1.18;
    else if (aState > 3.5) stateScale = 1.75;

    vec4 mvPosition = viewMatrix * wp;
    float perspectiveSize = aSize * stateScale * pulse * uPixelRatio * (1.9 / max(1.0, -mvPosition.z));
    gl_PointSize = layerAlpha > 0.01 ? clamp(perspectiveSize, 2.0, 24.0) : 0.0;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const NODES_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uGlowColor;
  uniform vec3 uFocusGlowColor;
  uniform vec3 uCoreColor;

  varying float vKind;
  varying float vState;
  varying float vSeed;
  varying float vLayerAlpha;
  varying float vFacing;

  void main() {
    if (vLayerAlpha < 0.01 || vFacing < 0.01) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Crisp pinpoint light core + gentle tight halo (no cartoon resting bullseye circles)
    float core = exp(-d * d * 24.0);
    float halo = exp(-d * d * 6.0) * 0.44;

    float ring = 0.0;
    if (vState > 3.5) {
      ring = exp(-pow((d - 0.72) * 10.5, 2.0)) * 0.42;
    }

    vec3 coreColor = uCoreColor;
    vec3 glowColor = uGlowColor;

    if (vState > 2.5 && vState < 3.5) {
      coreColor = vec3(0.92, 0.94, 0.98);
      glowColor = vec3(0.68, 0.74, 0.84);
    } else if (vState > 3.5) {
      coreColor = vec3(0.98, 0.99, 1.0);
      glowColor = uFocusGlowColor;
    }

    float dimMult = (vState > 1.5 && vState < 2.5) ? 0.28 : 1.0;
    float alpha = clamp((core + halo + ring) * vLayerAlpha * vFacing * dimMult, 0.0, 1.0);
    vec3 col = mix(glowColor, coreColor, clamp(core * 1.15, 0.0, 1.0));

    gl_FragColor = vec4(col, alpha);
  }
`;

interface ArcVertexSpan {
  arc: AtlasArc;
  startVert: number;
  vertCount: number;
}

export class EvermeGlobeEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: GlobeCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly startTimeMs = performance.now();
  private lastFrameMs = performance.now();
  private currentShaderTime = 0;

  private earthMaterial!: THREE.ShaderMaterial;
  private atmosMaterial!: THREE.ShaderMaterial;
  private arcsGeometry!: THREE.BufferGeometry;
  private arcsMaterial!: THREE.ShaderMaterial;
  private arcsAttrState!: THREE.BufferAttribute;
  private arcsAttrPrevState!: THREE.BufferAttribute;
  private arcsAttrTransStart!: THREE.BufferAttribute;
  private arcSpans: ArcVertexSpan[] = [];

  private nodesGeometry!: THREE.BufferGeometry;
  private nodesMaterial!: THREE.ShaderMaterial;
  private nodesAttrState!: THREE.BufferAttribute;
  private coastalSparksMaterial: THREE.ShaderMaterial | null = null;

  private rafId: number | null = null;
  private destroyed = false;

  private camLat = DEFAULT_CAM_LAT;
  private camLon = DEFAULT_CAM_LON;
  private camDistance = DEFAULT_CAM_DISTANCE;
  private velLat = 0;
  private velLon = 0;
  private velDist = 0;
  private isDragging = false;
  private dragMoved = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private reducedMotion = false;

  private flyTween: {
    startTime: number;
    duration: number;
    fromLat: number;
    fromLon: number;
    fromDist: number;
    toLat: number;
    toLon: number;
    toDist: number;
  } | null = null;

  private targetVisibility: LayerVisibility = {
    landscapes: true,
    works: true,
    routes: true,
    notes: true,
  };
  private curLandscapesOp = 1;
  private curWorksOp = 1;
  private curRoutesOp = 1;
  private curNotesOp = 1;
  private targetPulseBoost = 1;

  private targetTheme: AccentThemeSpec = ACCENT_THEMES.coral;
  private curThemeVecs = {
    rimInner: new THREE.Vector3(...ACCENT_THEMES.coral.rimInner),
    rimOuter: new THREE.Vector3(...ACCENT_THEMES.coral.rimOuter),
    atmosInner: new THREE.Vector3(...ACCENT_THEMES.coral.atmosInner),
    atmosOuter: new THREE.Vector3(...ACCENT_THEMES.coral.atmosOuter),
    sparkGlow: new THREE.Vector3(...ACCENT_THEMES.coral.sparkGlow),
    sparkCore: new THREE.Vector3(...ACCENT_THEMES.coral.sparkCore),
    arcBasePrimary: new THREE.Vector3(...ACCENT_THEMES.coral.arcBasePrimary),
    arcBaseFeeder: new THREE.Vector3(...ACCENT_THEMES.coral.arcBaseFeeder),
    arcFocus: new THREE.Vector3(...ACCENT_THEMES.coral.arcFocus),
    arcReroute: new THREE.Vector3(...ACCENT_THEMES.coral.arcReroute),
    arcTailStart: new THREE.Vector3(...ACCENT_THEMES.coral.arcTailStart),
    arcTailEnd: new THREE.Vector3(...ACCENT_THEMES.coral.arcTailEnd),
    arcDim: new THREE.Vector3(...ACCENT_THEMES.coral.arcDim),
    arcWaveCrest: new THREE.Vector3(...ACCENT_THEMES.coral.arcWaveCrest),
    nodeGlow: new THREE.Vector3(...ACCENT_THEMES.coral.nodeGlow),
    nodeFocusGlow: new THREE.Vector3(...ACCENT_THEMES.coral.nodeFocusGlow),
    nodeCore: new THREE.Vector3(...ACCENT_THEMES.coral.nodeCore),
  };

  private spatialPins = new Map<string, SpatialPinBinding>();
  private currentHoveredId: string | null = null;
  private lastVisualState: EngineVisualState | null = null;

  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpCamDir = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: GlobeCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x0a0b0d, 0);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-engine', `three.js r${THREE.REVISION}`);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    this.updateCameraTransform();

    this.buildStarfield();
    this.buildEarthAndAtmosphere();
    this.buildArcs();
    this.buildNodes();

    this.bindEvents();
    this.startVectorEarthLoad();
    this.startLoop();
  }

  private buildStarfield(): void {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const s2 = Math.sin(i * 93.9898 + 19.133) * 24634.6345;
      const s3 = Math.sin(i * 45.332 + 91.771) * 19534.231;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);

      const theta = Math.acos(2 * u - 1);
      const phi = v * Math.PI * 2;
      const r = 22 + w * 14;

      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);

      sizes[i] = 0.9 + w * 2.0;
      phases[i] = u * Math.PI * 2;

      const warm = w > 0.8 ? 1 : 0;
      colors[i * 3] = warm ? 1.0 : 0.85;
      colors[i * 3 + 1] = warm ? 0.84 : 0.89;
      colors[i * 3 + 2] = warm ? 0.78 : 0.96;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: STARFIELD_VERTEX_SHADER,
      fragmentShader: STARFIELD_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(geo, mat);
    stars.name = 'starfield';
    this.scene.add(stars);
  }

  private buildEarthAndAtmosphere(): void {
    const placeholderTex = new THREE.DataTexture(
      new Uint8Array([0, 0, 0, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    placeholderTex.needsUpdate = true;

    const earthGeo = new THREE.SphereGeometry(1, 128, 96);
    this.earthMaterial = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: EARTH_FRAGMENT_SHADER,
      uniforms: {
        uLandMap: { value: placeholderTex },
        uKeyLightDir: { value: new THREE.Vector3(-0.45, 0.65, 0.85) },
        uRimInner: { value: this.curThemeVecs.rimInner },
        uRimOuter: { value: this.curThemeVecs.rimOuter },
      },
    });
    const earthMesh = new THREE.Mesh(earthGeo, this.earthMaterial);
    earthMesh.name = 'obsidian-earth';
    this.scene.add(earthMesh);

    const atmosGeo = new THREE.SphereGeometry(1.06, 96, 64);
    this.atmosMaterial = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERTEX_SHADER,
      fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
      uniforms: {
        uInnerColor: { value: this.curThemeVecs.atmosInner },
        uOuterColor: { value: this.curThemeVecs.atmosOuter },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, this.atmosMaterial);
    atmosMesh.name = 'fresnel-atmosphere';
    this.scene.add(atmosMesh);
  }

  private buildVectorLineMesh(
    polylines: Array<Array<[number, number]>>,
    radius: number,
    colorHex: number,
    opacity: number,
    name: string,
  ): THREE.LineSegments {
    const verts: number[] = [];
    for (const line of polylines) {
      for (let i = 1; i < line.length; i += 1) {
        const a = line[i - 1];
        const b = line[i];
        if (Math.abs(b[0] - a[0]) > 120) continue;
        const va = latLonToVec3(a[1], a[0], radius);
        const vb = latLonToVec3(b[1], b[0], radius);
        verts.push(va.x, va.y, va.z, vb.x, vb.y, vb.z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.LineSegments(geo, mat);
    mesh.name = name;
    return mesh;
  }

  private buildCoastalSparksMesh(sparks: Array<[number, number]>): THREE.Points {
    const count = sparks.length;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const [lon, lat] = sparks[i];
      const v = latLonToVec3(lat, lon, 1.002);
      positions[i * 3] = v.x;
      positions[i * 3 + 1] = v.y;
      positions[i * 3 + 2] = v.z;
      sizes[i] = 2.6 + (i % 4) * 0.45;
      phases[i] = (i * 0.67) % (Math.PI * 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.coastalSparksMaterial = new THREE.ShaderMaterial({
      vertexShader: COASTAL_SPARKS_VERTEX_SHADER,
      fragmentShader: COASTAL_SPARKS_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTime: { value: 0 },
        uSparkGlow: { value: this.curThemeVecs.sparkGlow },
        uSparkCore: { value: this.curThemeVecs.sparkCore },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const pts = new THREE.Points(geo, this.coastalSparksMaterial);
    pts.name = 'coastal-sparks';
    return pts;
  }

  private async startVectorEarthLoad(): Promise<void> {
    try {
      const data = await loadVectorEarthData('/geo/earth-50m.json');
      if (this.destroyed) return;

      const landTex = buildVectorLandTexture(data);
      const prevTex = this.earthMaterial.uniforms.uLandMap.value as THREE.Texture | undefined;
      this.earthMaterial.uniforms.uLandMap.value = landTex;
      this.earthMaterial.needsUpdate = true;
      prevTex?.dispose();

      // Crisp 3D vector coastlines + inland lakes + delicate river filigree (no political borders)
      const coastlinesMesh = this.buildVectorLineMesh(
        [...data.land, ...data.lakes],
        1.0008,
        0x363d4d,
        0.74,
        'vector-coastlines',
      );
      this.scene.add(coastlinesMesh);

      const riversMesh = this.buildVectorLineMesh(
        data.rivers,
        1.0006,
        0x2a303d,
        0.42,
        'vector-rivers',
      );
      this.scene.add(riversMesh);

      const sparksMesh = this.buildCoastalSparksMesh(data.coastalSparks);
      this.scene.add(sparksMesh);

      this.callbacks.onVectorEarthReady?.(data);
    } catch (err) {
      console.error('Vector earth load error:', err);
    }
  }

  private buildArcs(): void {
    const validArcs = ALL_ARCS.filter(
      (a) => NODE_BY_ID.has(a.fromId) && NODE_BY_ID.has(a.toId),
    );

    const strands: Array<{
      arc: AtlasArc;
      points: THREE.Vector3[];
      arcLen: number;
      speed: number;
      phase: number;
      layer: number;
    }> = [];

    for (let aIdx = 0; aIdx < validArcs.length; aIdx += 1) {
      const arc = validArcs[aIdx];
      const fromNode = NODE_BY_ID.get(arc.fromId)!;
      const toNode = NODE_BY_ID.get(arc.toId)!;

      const isPrimary = arc.kind === 'primary';
      const strandOffsets = isPrimary ? [-0.0038, 0, 0.0038] : [0];
      const segCount = isPrimary ? 72 : 44;
      const baseSpeed = (isPrimary ? 0.125 : 0.09) + ((aIdx * 13) % 7) * 0.012;
      const basePhase = (aIdx * 0.6180339887) % 1;

      for (let sIdx = 0; sIdx < strandOffsets.length; sIdx += 1) {
        const { points, arcLengthRad } = buildOceanCorridorCurve(
          fromNode.lat,
          fromNode.lon,
          toNode.lat,
          toNode.lon,
          strandOffsets[sIdx],
          segCount,
          isPrimary,
        );
        strands.push({
          arc,
          points,
          arcLen: arcLengthRad,
          speed: baseSpeed * (1 + sIdx * 0.06),
          phase: (basePhase + sIdx * 0.24) % 1,
          layer: isPrimary ? 0 : 1,
        });
      }
    }

    const totalVerts = strands.reduce((sum, s) => sum + (s.points.length - 1) * 2, 0);
    const positions = new Float32Array(totalVerts * 3);
    const progresses = new Float32Array(totalVerts);
    const speeds = new Float32Array(totalVerts);
    const phases = new Float32Array(totalVerts);
    const states = new Float32Array(totalVerts);
    const prevStates = new Float32Array(totalVerts);
    const transStarts = new Float32Array(totalVerts);
    transStarts.fill(-10);
    const layers = new Float32Array(totalVerts);
    const arcLens = new Float32Array(totalVerts);

    const spanMap = new Map<string, { arc: AtlasArc; indices: Array<[number, number]> }>();
    let cursor = 0;

    for (const st of strands) {
      const startVert = cursor;
      const segs = st.points.length - 1;
      for (let i = 0; i < segs; i += 1) {
        const p0 = st.points[i];
        const p1 = st.points[i + 1];
        const t0 = i / segs;
        const t1 = (i + 1) / segs;

        positions[cursor * 3] = p0.x;
        positions[cursor * 3 + 1] = p0.y;
        positions[cursor * 3 + 2] = p0.z;
        progresses[cursor] = t0;
        speeds[cursor] = st.speed;
        phases[cursor] = st.phase;
        states[cursor] = 0;
        layers[cursor] = st.layer;
        arcLens[cursor] = st.arcLen;
        cursor += 1;

        positions[cursor * 3] = p1.x;
        positions[cursor * 3 + 1] = p1.y;
        positions[cursor * 3 + 2] = p1.z;
        progresses[cursor] = t1;
        speeds[cursor] = st.speed;
        phases[cursor] = st.phase;
        states[cursor] = 0;
        layers[cursor] = st.layer;
        arcLens[cursor] = st.arcLen;
        cursor += 1;
      }

      let entry = spanMap.get(st.arc.id);
      if (!entry) {
        entry = { arc: st.arc, indices: [] };
        spanMap.set(st.arc.id, entry);
      }
      entry.indices.push([startVert, cursor - startVert]);
    }

    this.arcSpans = [];
    for (const entry of spanMap.values()) {
      for (const [startVert, vertCount] of entry.indices) {
        this.arcSpans.push({ arc: entry.arc, startVert, vertCount });
      }
    }

    this.arcsGeometry = new THREE.BufferGeometry();
    this.arcsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.arcsGeometry.setAttribute('aProgress', new THREE.BufferAttribute(progresses, 1));
    this.arcsGeometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    this.arcsGeometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.arcsAttrState = new THREE.BufferAttribute(states, 1);
    this.arcsAttrPrevState = new THREE.BufferAttribute(prevStates, 1);
    this.arcsAttrTransStart = new THREE.BufferAttribute(transStarts, 1);
    this.arcsGeometry.setAttribute('aState', this.arcsAttrState);
    this.arcsGeometry.setAttribute('aPrevState', this.arcsAttrPrevState);
    this.arcsGeometry.setAttribute('aTransStart', this.arcsAttrTransStart);
    this.arcsGeometry.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
    this.arcsGeometry.setAttribute('aArcLen', new THREE.BufferAttribute(arcLens, 1));
    this.arcsGeometry.setDrawRange(0, cursor);

    this.arcsMaterial = new THREE.ShaderMaterial({
      vertexShader: ARCS_VERTEX_SHADER,
      fragmentShader: ARCS_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPrimaryOpacity: { value: 1 },
        uFeederOpacity: { value: 1 },
        uPulseBoost: { value: 1 },
        uBasePrimary: { value: this.curThemeVecs.arcBasePrimary },
        uBaseFeeder: { value: this.curThemeVecs.arcBaseFeeder },
        uFocusColor: { value: this.curThemeVecs.arcFocus },
        uRerouteColor: { value: this.curThemeVecs.arcReroute },
        uTailStart: { value: this.curThemeVecs.arcTailStart },
        uTailEnd: { value: this.curThemeVecs.arcTailEnd },
        uDimColor: { value: this.curThemeVecs.arcDim },
        uWaveCrestColor: { value: this.curThemeVecs.arcWaveCrest },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const lines = new THREE.LineSegments(this.arcsGeometry, this.arcsMaterial);
    lines.name = 'inspiration-arcs';
    this.scene.add(lines);
  }

  private buildNodes(): void {
    const count = ALL_NODES.length;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const kinds = new Float32Array(count);
    const states = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const node = ALL_NODES[i];
      const pos = latLonToVec3(node.lat, node.lon, 1.003);
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;

      if (node.kind === 'landscape') {
        kinds[i] = 0;
        sizes[i] = 9.5;
      } else if (node.kind === 'work') {
        kinds[i] = 1;
        sizes[i] = 6.8;
      } else {
        kinds[i] = 2;
        sizes[i] = 4.2;
      }
      states[i] = node.visibility === 'private' ? 3 : 0;
      seeds[i] = (i * 0.37) % 1;
    }

    this.nodesGeometry = new THREE.BufferGeometry();
    this.nodesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.nodesGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.nodesGeometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
    this.nodesAttrState = new THREE.BufferAttribute(states, 1);
    this.nodesGeometry.setAttribute('aState', this.nodesAttrState);
    this.nodesGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.nodesMaterial = new THREE.ShaderMaterial({
      vertexShader: NODES_VERTEX_SHADER,
      fragmentShader: NODES_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uLandscapesOpacity: { value: 1 },
        uWorksOpacity: { value: 1 },
        uNotesOpacity: { value: 1 },
        uTime: { value: 0 },
        uGlowColor: { value: this.curThemeVecs.nodeGlow },
        uFocusGlowColor: { value: this.curThemeVecs.nodeFocusGlow },
        uCoreColor: { value: this.curThemeVecs.nodeCore },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const pts = new THREE.Points(this.nodesGeometry, this.nodesMaterial);
    pts.name = 'atlas-nodes';
    this.scene.add(pts);
  }

  public setAccentTheme(theme: AccentThemeSpec): void {
    this.targetTheme = theme;
    if (this.reducedMotion) {
      this.lerpThemeColors(1);
    }
  }

  private lerpThemeColors(alpha: number): void {
    const t = this.targetTheme;
    const c = this.curThemeVecs;
    const lerpVec = (v: THREE.Vector3, rgb: [number, number, number]) => {
      v.x += (rgb[0] - v.x) * alpha;
      v.y += (rgb[1] - v.y) * alpha;
      v.z += (rgb[2] - v.z) * alpha;
    };
    lerpVec(c.rimInner, t.rimInner);
    lerpVec(c.rimOuter, t.rimOuter);
    lerpVec(c.atmosInner, t.atmosInner);
    lerpVec(c.atmosOuter, t.atmosOuter);
    lerpVec(c.sparkGlow, t.sparkGlow);
    lerpVec(c.sparkCore, t.sparkCore);
    lerpVec(c.arcBasePrimary, t.arcBasePrimary);
    lerpVec(c.arcBaseFeeder, t.arcBaseFeeder);
    lerpVec(c.arcFocus, t.arcFocus);
    lerpVec(c.arcReroute, t.arcReroute);
    lerpVec(c.arcTailStart, t.arcTailStart);
    lerpVec(c.arcTailEnd, t.arcTailEnd);
    lerpVec(c.arcDim, t.arcDim);
    lerpVec(c.arcWaveCrest, t.arcWaveCrest);
    lerpVec(c.nodeGlow, t.nodeGlow);
    lerpVec(c.nodeFocusGlow, t.nodeFocusGlow);
    lerpVec(c.nodeCore, t.nodeCore);
  }

  public setVisualState(state: EngineVisualState): void {
    this.lastVisualState = state;
    this.targetVisibility = state.visibility;
    this.targetPulseBoost = state.pulseBoost;

    const hoverHighlightNodes = new Set<string>();
    const hoverHighlightArcs = new Set<string>();

    if (state.hoveredNodeId) {
      hoverHighlightNodes.add(state.hoveredNodeId);
      for (const span of this.arcSpans) {
        if (span.arc.fromId === state.hoveredNodeId || span.arc.toId === state.hoveredNodeId) {
          hoverHighlightArcs.add(span.arc.id);
          hoverHighlightNodes.add(span.arc.fromId);
          hoverHighlightNodes.add(span.arc.toId);
        }
      }
    }

    const dimRest = state.hasActiveFocus || Boolean(state.hoveredNodeId);

    const nodeArr = this.nodesAttrState.array as Float32Array;
    for (let i = 0; i < ALL_NODES.length; i += 1) {
      const node = ALL_NODES[i];
      if (state.selectedNodeId === node.id || state.hoveredNodeId === node.id) {
        nodeArr[i] = 4;
      } else if (state.isolatedNodeIds.has(node.id)) {
        nodeArr[i] = 3;
      } else if (state.focusedNodeIds.has(node.id) || hoverHighlightNodes.has(node.id)) {
        nodeArr[i] = 1;
      } else if (dimRest) {
        nodeArr[i] = 2;
      } else {
        nodeArr[i] = 0;
      }
    }
    this.nodesAttrState.needsUpdate = true;

    const arcArr = this.arcsAttrState.array as Float32Array;
    const arcPrevArr = this.arcsAttrPrevState.array as Float32Array;
    const arcTransArr = this.arcsAttrTransStart.array as Float32Array;
    const nowShaderTime = this.currentShaderTime;
    let transDirty = false;

    for (const span of this.arcSpans) {
      let arcState = 0;
      if (state.severedArcIds.has(span.arc.id)) {
        arcState = 3;
      } else if (state.reroutedArcIds.has(span.arc.id)) {
        arcState = 4;
      } else if (
        state.highlightedArcIds.has(span.arc.id) ||
        hoverHighlightArcs.has(span.arc.id)
      ) {
        arcState = 1;
      } else if (dimRest) {
        arcState = 2;
      }

      const prevState = arcArr[span.startVert];
      const changed = Math.abs(prevState - arcState) > 0.1;
      const end = span.startVert + span.vertCount;
      for (let k = span.startVert; k < end; k += 1) {
        if (changed) {
          arcPrevArr[k] = prevState;
          arcTransArr[k] = nowShaderTime;
        }
        arcArr[k] = arcState;
      }
      if (changed) {
        transDirty = true;
      }
    }
    this.arcsAttrState.needsUpdate = true;
    if (transDirty) {
      this.arcsAttrPrevState.needsUpdate = true;
      this.arcsAttrTransStart.needsUpdate = true;
    }
  }

  public registerSpatialPin(binding: SpatialPinBinding): () => void {
    this.spatialPins.set(binding.id, binding);
    return () => {
      const existing = this.spatialPins.get(binding.id);
      if (existing === binding) {
        this.spatialPins.delete(binding.id);
      }
    };
  }

  public flyTo(lat: number, lon: number, distance = 1.72, durationMs = 900): void {
    if (this.reducedMotion || durationMs <= 0) {
      this.flyTween = null;
      this.camLat = Math.max(-78, Math.min(78, lat));
      this.camLon = lon;
      this.camDistance = Math.max(1.28, Math.min(3.25, distance));
      this.velLat = 0;
      this.velLon = 0;
      this.velDist = 0;
      this.updateCameraTransform();
      return;
    }

    const normCurrentLon = ((((this.camLon + 180) % 360) + 360) % 360) - 180;
    const shortestDeltaLon = ((((lon - normCurrentLon + 540) % 360) + 360) % 360) - 180;

    this.camLon = normCurrentLon;
    this.velLat = 0;
    this.velLon = 0;
    this.velDist = 0;

    this.flyTween = {
      startTime: performance.now(),
      duration: durationMs,
      fromLat: this.camLat,
      fromLon: normCurrentLon,
      fromDist: this.camDistance,
      toLat: Math.max(-78, Math.min(78, lat)),
      toLon: normCurrentLon + shortestDeltaLon,
      toDist: Math.max(1.28, Math.min(3.25, distance)),
    };
  }

  public zoomIn(): void {
    this.flyTween = null;
    this.velDist -= 0.04;
  }

  public zoomOut(): void {
    this.flyTween = null;
    this.velDist += 0.04;
  }

  public resetCamera(): void {
    this.flyTo(DEFAULT_CAM_LAT, DEFAULT_CAM_LON, DEFAULT_CAM_DISTANCE, 860);
  }

  private updateCameraTransform(): void {
    const pos = latLonToVec3(this.camLat, this.camLon, this.camDistance);
    this.camera.position.copy(pos);
    this.camera.lookAt(0, 0, 0);
  }

  private pickNodeAtClientPos(clientX: number, clientY: number): {
    node: AtlasNode;
    screenPos: { x: number; y: number };
  } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const vis = this.targetVisibility;

    this.tmpCamDir.copy(this.camera.position).normalize();

    let bestNode: AtlasNode | null = null;
    let bestDistSq = 20 * 20;
    let bestScreen = { x: 0, y: 0 };

    for (let i = 0; i < ALL_NODES.length; i += 1) {
      const node = ALL_NODES[i];
      if (node.kind === 'landscape' && !vis.landscapes) continue;
      if (node.kind === 'work' && !vis.works) continue;
      if (node.kind === 'note' && !vis.notes) continue;

      const worldPos = latLonToVec3(node.lat, node.lon, 1.003);
      if (worldPos.dot(this.tmpCamDir) < 0.14) continue;

      this.tmpVec.copy(worldPos).project(this.camera);
      if (this.tmpVec.z > 1) continue;

      const sx = (this.tmpVec.x * 0.5 + 0.5) * rect.width;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * rect.height;

      const dx = sx - px;
      const dy = sy - py;
      const kindBias = node.kind === 'note' ? 42 : 0;
      const dSq = dx * dx + dy * dy + kindBias;

      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestNode = node;
        bestScreen = { x: sx, y: sy };
      }
    }

    return bestNode ? { node: bestNode, screenPos: bestScreen } : null;
  }

  private updateSpatialPins(): void {
    if (this.spatialPins.size === 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.tmpCamDir.copy(this.camera.position).normalize();

    for (const pin of this.spatialPins.values()) {
      const worldPos = latLonToVec3(pin.lat, pin.lon, 1 + (pin.altitude ?? 0.005));
      const facing = worldPos.dot(this.tmpCamDir);

      if (facing < 0.08) {
        pin.element.style.opacity = '0';
        pin.element.style.pointerEvents = 'none';
        continue;
      }

      this.tmpVec.copy(worldPos).project(this.camera);
      const sx = (this.tmpVec.x * 0.5 + 0.5) * rect.width;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * rect.height;

      const horizonFade = Math.max(0, Math.min(1, (facing - 0.08) / 0.16));
      const inBounds = sx > -120 && sx < rect.width + 120 && sy > -90 && sy < rect.height + 90;

      if (!inBounds || horizonFade <= 0.02) {
        pin.element.style.opacity = '0';
        pin.element.style.pointerEvents = 'none';
      } else {
        pin.element.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        pin.element.style.opacity = horizonFade.toFixed(3);
        pin.element.style.pointerEvents = horizonFade > 0.35 ? 'auto' : 'none';
        pin.element.dataset.quadX = sx > rect.width * 0.56 ? 'left' : 'right';
        pin.element.dataset.quadY = sy < 190 ? 'down' : 'up';
      }
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.flyTween = null;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointerPos = { x: e.clientX, y: e.clientY };
      dom.setPointerCapture(e.pointerId);
      dom.style.cursor = 'grabbing';
      this.callbacks.onCameraInteract?.();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastPointerPos.x;
        const dy = e.clientY - this.lastPointerPos.y;
        this.lastPointerPos = { x: e.clientX, y: e.clientY };

        const totalMoved = Math.hypot(
          e.clientX - this.pointerDownPos.x,
          e.clientY - this.pointerDownPos.y,
        );
        if (totalMoved > 5) {
          this.dragMoved = true;
        }

        const scale = (this.camDistance - 0.8) * 0.14;
        this.velLon = -dx * scale * 0.48;
        this.velLat = dy * scale * 0.42;
        this.camLon += this.velLon;
        this.camLat = Math.max(-78, Math.min(78, this.camLat + this.velLat));
        return;
      }

      const hit = this.pickNodeAtClientPos(e.clientX, e.clientY);
      const nextId = hit ? hit.node.id : null;
      if (nextId !== this.currentHoveredId || hit) {
        this.currentHoveredId = nextId;
        dom.style.cursor = hit ? 'pointer' : 'grab';
        this.callbacks.onHoverNode?.(hit ? hit.node : null, hit ? hit.screenPos : null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }

      if (!this.dragMoved) {
        const hit = this.pickNodeAtClientPos(e.clientX, e.clientY);
        this.callbacks.onSelectNode?.(hit ? hit.node : null);
      }
      dom.style.cursor = this.currentHoveredId ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      if (this.currentHoveredId) {
        this.currentHoveredId = null;
        this.callbacks.onHoverNode?.(null, null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.flyTween = null;
      this.velDist += Math.sign(e.deltaY) * Math.min(0.10, Math.abs(e.deltaY) * 0.0005);
      this.callbacks.onCameraInteract?.();
    };

    const onResize = () => {
      if (this.destroyed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);

    this.unbindEvents = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
    };
  }

  private unbindEvents: () => void = () => {};

  private startLoop(): void {
    const tick = () => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(tick);

      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) * 0.001));
      this.lastFrameMs = nowMs;
      const elapsed = (nowMs - this.startTimeMs) * 0.001;
      const shaderTime = this.reducedMotion ? 0 : elapsed;
      this.currentShaderTime = shaderTime;

      this.arcsMaterial.uniforms.uTime.value = shaderTime;
      this.nodesMaterial.uniforms.uTime.value = shaderTime;
      if (this.coastalSparksMaterial) {
        this.coastalSparksMaterial.uniforms.uTime.value = shaderTime;
      }

      const starObj = this.scene.getObjectByName('starfield') as THREE.Points | undefined;
      if (starObj && starObj.material instanceof THREE.ShaderMaterial) {
        starObj.material.uniforms.uTime.value = shaderTime;
      }

      const damp = 1 - Math.exp(-10 * dt);
      this.lerpThemeColors(this.reducedMotion ? 1 : 1 - Math.exp(-8 * dt));
      this.curLandscapesOp += ((this.targetVisibility.landscapes ? 1 : 0) - this.curLandscapesOp) * damp;
      this.curWorksOp += ((this.targetVisibility.works ? 1 : 0) - this.curWorksOp) * damp;
      this.curRoutesOp += ((this.targetVisibility.routes ? 1 : 0) - this.curRoutesOp) * damp;
      this.curNotesOp += ((this.targetVisibility.notes ? 1 : 0) - this.curNotesOp) * damp;

      this.nodesMaterial.uniforms.uLandscapesOpacity.value = this.curLandscapesOp;
      this.nodesMaterial.uniforms.uWorksOpacity.value = this.curWorksOp;
      this.nodesMaterial.uniforms.uNotesOpacity.value = this.curNotesOp;

      this.arcsMaterial.uniforms.uPrimaryOpacity.value = this.curRoutesOp;
      this.arcsMaterial.uniforms.uFeederOpacity.value = this.curNotesOp;
      const curBoost = this.arcsMaterial.uniforms.uPulseBoost.value as number;
      this.arcsMaterial.uniforms.uPulseBoost.value =
        curBoost + (this.targetPulseBoost - curBoost) * damp;

      if (this.flyTween) {
        const progress = Math.min(
          1,
          (performance.now() - this.flyTween.startTime) / this.flyTween.duration,
        );
        const ease =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        this.camLat =
          this.flyTween.fromLat + (this.flyTween.toLat - this.flyTween.fromLat) * ease;
        this.camLon =
          this.flyTween.fromLon + (this.flyTween.toLon - this.flyTween.fromLon) * ease;
        this.camDistance =
          this.flyTween.fromDist + (this.flyTween.toDist - this.flyTween.fromDist) * ease;

        if (progress >= 1) {
          this.flyTween = null;
        }
      } else {
        if (!this.isDragging) {
          const damping = Math.exp(-6.5 * dt);
          this.velLat *= damping;
          this.velLon *= damping;

          const idleDrift =
            !this.reducedMotion &&
            !this.lastVisualState?.hasActiveFocus &&
            !this.lastVisualState?.selectedNodeId &&
            !this.currentHoveredId &&
            Math.abs(this.velLon) < 0.03
              ? 0.45 * dt
              : 0;

          this.camLon += this.velLon + idleDrift;
          this.camLat = Math.max(-78, Math.min(78, this.camLat + this.velLat));
        }

        const distDamping = Math.exp(-9 * dt);
        this.camDistance = Math.max(1.28, Math.min(3.25, this.camDistance + this.velDist));
        this.velDist *= distDamping;
      }

      this.updateCameraTransform();
      this.updateSpatialPins();
      this.renderer.render(this.scene, this.camera);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.unbindEvents();
    this.spatialPins.clear();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
