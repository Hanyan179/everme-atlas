export type AtlasLocale = 'zh' | 'en';

const LOCALE_STORAGE_KEY = 'everme-atlas-locale';

const EN_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getInitialLocale(): AtlasLocale {
  if (typeof window === 'undefined') return 'zh';
  const params = new URLSearchParams(window.location.search);
  const q = params.get('lang');
  if (q === 'en' || q === 'zh') return q;
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  if (saved === 'en' || saved === 'zh') return saved;
  return 'zh';
}

export function persistLocale(locale: AtlasLocale): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title =
      locale === 'zh'
        ? 'Everme 个人宇宙图谱 — 交互式空间原型'
        : 'Everme Personal Atlas — Interactive Spatial Prototype';
  }
}

export function formatMonthByIndex(index: number, locale: AtlasLocale): string {
  const totalMonths = 2022 * 12 + index * 2.55;
  const year = Math.floor(totalMonths / 12);
  const monthIdx = Math.min(11, Math.max(0, Math.round(totalMonths % 12)));
  if (locale === 'zh') {
    return `${year}年${String(monthIdx + 1).padStart(2, '0')}月`;
  }
  return `${EN_MONTH_NAMES[monthIdx]} ${year}`;
}

export const UI_COPY = {
  zh: {
    brandSubtitle: '个人宇宙图谱',
    themeToolbarLabel: '切换视觉色调',
    langToolbarLabel: '切换界面语言',
    searchPlaceholder: '搜索坐标、作品、航路或视角',
    searchAriaLabel: '搜索坐标、作品、航路或视角',
    searchDialogLabel: '空间检索结果',
    searchFilterLabel: '检索分类过滤',
    searchCloseAria: '关闭检索 (Esc)',
    searchOpenAria: '打开检索 (/)',
    searchEmpty: (q: string) => `未找到匹配「${q}」的坐标或记录`,
    chipAll: '全部',
    chipLandscape: '景观',
    chipWork: '作品',
    chipArc: '航路',
    chipScenario: '视角',
    chipIsolated: '已隔离',
    tagLandscape: '景观',
    tagWork: '作品',
    tagNote: '切片',
    tagArc: '航路',
    tagIsolatedShort: '⊘ 隔离',
    telemetryAria: '全球内容遥测',
    currentMonthLabel: '2026年12月',
    monthlyActivityPrefix: '月度活跃指数',
    detourAxisLabel: '绕行路径与隔离延迟',
    pinnedArcTooltip: '点击飞往当前聚焦航路',
    scenarioImpactHeader: '视角影响与节点',
    manualIsolatedMeta: (n: number) => `${n} 处隔离`,
    relatedNodesAria: '关联坐标',
    defaultShockMetrics: [
      { label: '零泄露校验', value: '100% 阻断', tone: 'coral' as const },
      { label: '隐匿节点', unitSuffix: '处', tone: 'neutral' as const },
      { label: '降级航路', unitSuffix: '条', tone: 'neutral' as const },
    ],
    defaultCoverageBars: [
      { label: '私有数据访问隔离', percent: 100, tone: 'silver' as const },
      { label: '公开绕行替代可达率', percent: 89, tone: 'coral' as const },
    ],
    rightColumnAria: '拓扑图层与叙事视角',
    layerLandscapes: '景观坐标',
    layerWorks: '公开作品',
    layerRoutes: '灵感航路',
    layerNotes: '思想切片',
    layerToggleTitle: (label: string) => `点击显示或隐藏${label}`,
    scenariosTitle: '叙事视角',
    inspectorAria: '节点空间检视',
    inspectorCloseAria: '关闭检视浮层',
    kindLandscape: '景观坐标',
    kindWork: '项目作品',
    kindNote: '思想切片',
    statusPrivate: '私有隔离 · 仅站长',
    statusPublic: '正式内容源 · 公开',
    metricWordScale: '字数规模',
    metricArcs: '关联航路',
    monthlyActivityTitle: '月度活跃趋势',
    ctaRestore: '恢复公开展示',
    ctaIsolate: '切换私有隔离',
    ctaFlyTitle: '飞往并拉近当前坐标',
    cameraAria: '相机控制',
    zoomOutTitle: '拉远视角 (-)',
    zoomOutAria: '拉远视角',
    zoomInTitle: '拉近视角 (+)',
    zoomInAria: '拉近视角',
    resetViewTitle: '复位地球视角 (0)',
    resetViewAria: '复位地球视角',
    resetAllText: '重置',
    resetAllTitle: '清除所有焦点、隔离与隐藏图层',
    inspectIsolatedAria: (label: string) => `检视隔离节点 ${label}`,
    hoverBadgePrivate: '私有隔离',
    wordUnitShort: 'k字',
    arcsCountLabel: (n: number) => `${n} 条航路`,
    routeKind: '灵感航路',
    routeLengthLabel: '航路跨度',
    routeLinksLabel: '关联文档',
    routeRankLabel: '全球排序',
    routePctFmt: (pct: number, rank: number, total: number) => `前 ${pct}% · ${rank}/${total}`,
    ctaBlockRoute: '隔离此航路',
    ctaRestoreRoute: '恢复此航路',
    routeStatusOpen: '公开航路 · 畅通',
    routeStatusBlocked: '私有隔离 · 已降级',
    activeScenariosCount: (n: number) => `${n} 项激活`,
    soloLayerHint: (label: string) => `独显 ${label}（再点恢复全部）`,
    arcHoverTag: '点击检视航路',
    searchActiveCheckAria: '当前已激活',
    pinnedInspectorAria: '点击展开或收起当前聚焦航路检视',
  },
  en: {
    brandSubtitle: 'Personal Universe Atlas',
    themeToolbarLabel: 'Switch color palette',
    langToolbarLabel: 'Switch interface language',
    searchPlaceholder: 'Search coordinates, works, arcs, or views',
    searchAriaLabel: 'Search coordinates, works, arcs, or views',
    searchDialogLabel: 'Spatial search results',
    searchFilterLabel: 'Filter search results',
    searchCloseAria: 'Close search (Esc)',
    searchOpenAria: 'Open search (/)',
    searchEmpty: (q: string) => `No coordinates or entries matching "${q}"`,
    chipAll: 'All',
    chipLandscape: 'Landscapes',
    chipWork: 'Works',
    chipArc: 'Arcs',
    chipScenario: 'Views',
    chipIsolated: 'Isolated',
    tagLandscape: 'Landscape',
    tagWork: 'Work',
    tagNote: 'Note',
    tagArc: 'Arc',
    tagIsolatedShort: '⊘ Isolated',
    telemetryAria: 'Global content telemetry',
    currentMonthLabel: 'Dec 2026',
    monthlyActivityPrefix: 'Monthly activity index',
    detourAxisLabel: 'Detour routes & isolation lag',
    pinnedArcTooltip: 'Click to fly to active corridor',
    scenarioImpactHeader: 'Impact & nodes',
    manualIsolatedMeta: (n: number) => `${n} isolated`,
    relatedNodesAria: 'Related coordinates',
    defaultShockMetrics: [
      { label: 'Zero-leak guard', value: '100% blocked', tone: 'coral' as const },
      { label: 'Hidden nodes', unitSuffix: 'nodes', tone: 'neutral' as const },
      { label: 'Downgraded arcs', unitSuffix: 'arcs', tone: 'neutral' as const },
    ],
    defaultCoverageBars: [
      { label: 'Private data isolation', percent: 100, tone: 'silver' as const },
      { label: 'Public detour reachability', percent: 89, tone: 'coral' as const },
    ],
    rightColumnAria: 'Topology layers & narrative views',
    layerLandscapes: 'Landscapes',
    layerWorks: 'Public works',
    layerRoutes: 'Inspiration arcs',
    layerNotes: 'Thought notes',
    layerToggleTitle: (label: string) => `Click to toggle ${label}`,
    scenariosTitle: 'Narrative views',
    inspectorAria: 'Node spatial inspector',
    inspectorCloseAria: 'Close inspector card',
    kindLandscape: 'Landscape',
    kindWork: 'Project work',
    kindNote: 'Thought note',
    statusPrivate: 'Private · Owner only',
    statusPublic: 'Canonical source · Public',
    metricWordScale: 'Word volume',
    metricArcs: 'Linked arcs',
    monthlyActivityTitle: 'Monthly activity trend',
    ctaRestore: 'Restore public view',
    ctaIsolate: 'Isolate privately',
    ctaFlyTitle: 'Fly to and zoom on coordinate',
    cameraAria: 'Camera controls',
    zoomOutTitle: 'Zoom out (-)',
    zoomOutAria: 'Zoom out',
    zoomInTitle: 'Zoom in (+)',
    zoomInAria: 'Zoom in',
    resetViewTitle: 'Reset globe camera (0)',
    resetViewAria: 'Reset globe camera',
    resetAllText: 'Reset',
    resetAllTitle: 'Clear active views, isolations, and hidden layers',
    inspectIsolatedAria: (label: string) => `Inspect isolated node ${label}`,
    hoverBadgePrivate: 'Private',
    wordUnitShort: 'k words',
    arcsCountLabel: (n: number) => `${n} arcs`,
    routeKind: 'Ocean corridor',
    routeLengthLabel: 'Length',
    routeLinksLabel: 'Linked docs',
    routeRankLabel: 'Global scale',
    routePctFmt: (pct: number, rank: number, total: number) => `top ${pct}% · #${rank}/${total}`,
    ctaBlockRoute: 'Block route',
    ctaRestoreRoute: 'Restore route',
    routeStatusOpen: 'Open corridor · Public',
    routeStatusBlocked: 'Blocked corridor · Isolated',
    activeScenariosCount: (n: number) => `${n} active`,
    soloLayerHint: (label: string) => `Solo ${label} (click again to reset)`,
    arcHoverTag: 'Click to inspect route',
    searchActiveCheckAria: 'Currently active',
    pinnedInspectorAria: 'Click to toggle focused route inspector',
  },
} as const;
