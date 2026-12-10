export type AccentThemeId = 'coral' | 'azure' | 'emerald' | 'amber';

export type RgbTuple = [number, number, number];

export interface AccentThemeSpec {
  id: AccentThemeId;
  labelZh: string;
  labelEn: string;
  swatchHex: string;
  // CSS & SVG hex tokens
  ui: string;
  lane: string;
  rose: string;
  sheen: string;
  // CSS RGB comma strings for rgba(var(--signal-...), a)
  uiRgb: string;
  sheenRgb: string;
  outerRgb: string;
  horizonRgb: string;
  // WebGL2 optical glass shader uniforms (0..1)
  glassPrimary: RgbTuple;
  glassSheen: RgbTuple;
  glassHot: RgbTuple;
  // Three.js 3D globe shader uniforms (0..1)
  rimInner: RgbTuple;
  rimOuter: RgbTuple;
  atmosInner: RgbTuple;
  atmosOuter: RgbTuple;
  sparkGlow: RgbTuple;
  sparkCore: RgbTuple;
  arcBasePrimary: RgbTuple;
  arcBaseFeeder: RgbTuple;
  arcFocus: RgbTuple;
  arcReroute: RgbTuple;
  arcTailStart: RgbTuple;
  arcTailEnd: RgbTuple;
  arcDim: RgbTuple;
  arcWaveCrest: RgbTuple;
  nodeGlow: RgbTuple;
  nodeFocusGlow: RgbTuple;
  nodeCore: RgbTuple;
}

export const ACCENT_THEMES: Record<AccentThemeId, AccentThemeSpec> = {
  coral: {
    id: 'coral',
    labelZh: '珊瑚赤',
    labelEn: 'Coral',
    swatchHex: '#ff6b6b',
    ui: '#ff6b6b',
    lane: '#ff7a45',
    rose: '#ff4d6d',
    sheen: '#ffa69e',
    uiRgb: '255, 107, 107',
    sheenRgb: '255, 166, 158',
    outerRgb: '164, 42, 54',
    horizonRgb: '255, 92, 78',
    glassPrimary: [1.0, 0.38, 0.41],
    glassSheen: [1.0, 0.65, 0.62],
    glassHot: [1.0, 0.93, 0.91],
    rimInner: [0.92, 0.36, 0.32],
    rimOuter: [0.24, 0.08, 0.11],
    atmosInner: [1.0, 0.43, 0.38],
    atmosOuter: [0.62, 0.15, 0.22],
    sparkGlow: [1.0, 0.56, 0.36],
    sparkCore: [1.0, 0.94, 0.88],
    arcBasePrimary: [0.54, 0.24, 0.16],
    arcBaseFeeder: [0.38, 0.17, 0.12],
    arcFocus: [0.92, 0.42, 0.27],
    arcReroute: [1.0, 0.48, 0.26],
    arcTailStart: [1.0, 0.50, 0.28],
    arcTailEnd: [1.0, 0.74, 0.55],
    arcDim: [0.55, 0.26, 0.20],
    arcWaveCrest: [1.0, 0.88, 0.78],
    nodeGlow: [1.0, 0.50, 0.34],
    nodeFocusGlow: [1.0, 0.48, 0.38],
    nodeCore: [1.0, 0.96, 0.92],
  },
  azure: {
    id: 'azure',
    labelZh: '深海蓝',
    labelEn: 'Azure',
    swatchHex: '#4da6ff',
    ui: '#4da6ff',
    lane: '#38bdf8',
    rose: '#2563eb',
    sheen: '#9bd4ff',
    uiRgb: '77, 166, 255',
    sheenRgb: '155, 212, 255',
    outerRgb: '26, 78, 168',
    horizonRgb: '56, 152, 255',
    glassPrimary: [0.30, 0.65, 1.0],
    glassSheen: [0.61, 0.83, 1.0],
    glassHot: [0.91, 0.97, 1.0],
    rimInner: [0.32, 0.68, 1.0],
    rimOuter: [0.08, 0.17, 0.34],
    atmosInner: [0.38, 0.76, 1.0],
    atmosOuter: [0.14, 0.34, 0.72],
    sparkGlow: [0.36, 0.74, 1.0],
    sparkCore: [0.90, 0.97, 1.0],
    arcBasePrimary: [0.16, 0.40, 0.68],
    arcBaseFeeder: [0.12, 0.28, 0.48],
    arcFocus: [0.30, 0.66, 1.0],
    arcReroute: [0.36, 0.80, 1.0],
    arcTailStart: [0.28, 0.66, 1.0],
    arcTailEnd: [0.62, 0.88, 1.0],
    arcDim: [0.18, 0.36, 0.58],
    arcWaveCrest: [0.84, 0.95, 1.0],
    nodeGlow: [0.32, 0.68, 1.0],
    nodeFocusGlow: [0.42, 0.78, 1.0],
    nodeCore: [0.92, 0.97, 1.0],
  },
  emerald: {
    id: 'emerald',
    labelZh: '极光青',
    labelEn: 'Aurora',
    swatchHex: '#34d399',
    ui: '#34d399',
    lane: '#2dd4bf',
    rose: '#059669',
    sheen: '#99f6e4',
    uiRgb: '52, 211, 153',
    sheenRgb: '153, 246, 228',
    outerRgb: '16, 118, 92',
    horizonRgb: '45, 212, 191',
    glassPrimary: [0.20, 0.83, 0.60],
    glassSheen: [0.60, 0.96, 0.89],
    glassHot: [0.90, 1.0, 0.97],
    rimInner: [0.22, 0.86, 0.68],
    rimOuter: [0.06, 0.24, 0.20],
    atmosInner: [0.26, 0.90, 0.74],
    atmosOuter: [0.08, 0.42, 0.36],
    sparkGlow: [0.24, 0.88, 0.68],
    sparkCore: [0.88, 1.0, 0.96],
    arcBasePrimary: [0.14, 0.46, 0.36],
    arcBaseFeeder: [0.10, 0.32, 0.25],
    arcFocus: [0.22, 0.82, 0.64],
    arcReroute: [0.28, 0.90, 0.74],
    arcTailStart: [0.20, 0.80, 0.62],
    arcTailEnd: [0.58, 0.96, 0.86],
    arcDim: [0.15, 0.38, 0.31],
    arcWaveCrest: [0.82, 1.0, 0.94],
    nodeGlow: [0.24, 0.84, 0.64],
    nodeFocusGlow: [0.34, 0.92, 0.74],
    nodeCore: [0.92, 1.0, 0.97],
  },
  amber: {
    id: 'amber',
    labelZh: '琥珀金',
    labelEn: 'Amber',
    swatchHex: '#f59e0b',
    ui: '#f59e0b',
    lane: '#fb923c',
    rose: '#d97706',
    sheen: '#fde68a',
    uiRgb: '245, 158, 11',
    sheenRgb: '253, 230, 138',
    outerRgb: '146, 78, 14',
    horizonRgb: '251, 168, 52',
    glassPrimary: [0.96, 0.64, 0.14],
    glassSheen: [0.99, 0.86, 0.48],
    glassHot: [1.0, 0.97, 0.88],
    rimInner: [0.96, 0.66, 0.22],
    rimOuter: [0.26, 0.15, 0.05],
    atmosInner: [1.0, 0.72, 0.26],
    atmosOuter: [0.58, 0.30, 0.07],
    sparkGlow: [1.0, 0.70, 0.24],
    sparkCore: [1.0, 0.96, 0.86],
    arcBasePrimary: [0.54, 0.34, 0.10],
    arcBaseFeeder: [0.38, 0.24, 0.08],
    arcFocus: [0.96, 0.64, 0.18],
    arcReroute: [1.0, 0.72, 0.22],
    arcTailStart: [0.96, 0.64, 0.18],
    arcTailEnd: [1.0, 0.86, 0.50],
    arcDim: [0.46, 0.30, 0.12],
    arcWaveCrest: [1.0, 0.94, 0.76],
    nodeGlow: [0.98, 0.66, 0.20],
    nodeFocusGlow: [1.0, 0.74, 0.28],
    nodeCore: [1.0, 0.97, 0.88],
  },
};

export const ACCENT_THEME_LIST: AccentThemeSpec[] = [
  ACCENT_THEMES.coral,
  ACCENT_THEMES.azure,
  ACCENT_THEMES.emerald,
  ACCENT_THEMES.amber,
];

const THEME_STORAGE_KEY = 'everme-atlas-theme';

export function getInitialTheme(): AccentThemeId {
  if (typeof window === 'undefined') return 'coral';
  const params = new URLSearchParams(window.location.search);
  const q = params.get('theme');
  if (q && q in ACCENT_THEMES) {
    return q as AccentThemeId;
  }
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved && saved in ACCENT_THEMES) {
    return saved as AccentThemeId;
  }
  return 'coral';
}

export function applyAccentThemeToDocument(themeId: AccentThemeId): void {
  if (typeof document === 'undefined') return;
  const spec = ACCENT_THEMES[themeId];
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--signal-ui', spec.ui);
  rootStyle.setProperty('--signal-lane', spec.lane);
  rootStyle.setProperty('--signal-rose', spec.rose);
  rootStyle.setProperty('--signal-sheen', spec.sheen);
  rootStyle.setProperty('--signal-ui-rgb', spec.uiRgb);
  rootStyle.setProperty('--signal-sheen-rgb', spec.sheenRgb);
  rootStyle.setProperty('--signal-outer-rgb', spec.outerRgb);
  rootStyle.setProperty('--signal-horizon-rgb', spec.horizonRgb);
  document.documentElement.dataset.theme = spec.id;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(THEME_STORAGE_KEY, spec.id);
  }
}
