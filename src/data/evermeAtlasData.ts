import type { AtlasLocale } from '../i18n/locale';
import {
  BASE_GLOBAL_TELEMETRY_EN,
  NAMED_NOTE_TRANSLATIONS_EN,
  NODE_TRANSLATIONS_EN,
  SCENARIO_TRANSLATIONS_EN,
} from './evermeAtlasDataEn';

export type NodeKind = 'landscape' | 'work' | 'note';

export interface AtlasNode {
  id: string;
  code: string;
  kind: NodeKind;
  name: string;
  subtitle: string;
  categoryLabel: string;
  lat: number;
  lon: number;
  summary: string;
  wordCountK: number;
  connectionsCount: number;
  updatedAt: string;
  visibility: 'public' | 'private';
  monthlyActivity: number[];
  tags: string[];
  metricLabel: string;
  metricValue: string;
}

export interface AtlasArc {
  id: string;
  kind: 'primary' | 'feeder';
  fromId: string;
  toId: string;
  label: string;
  distanceKm: number;
  readLabel: string;
  monthlyActivity: number[];
  bypassToId?: string;
}

export type ScenarioIconKind =
  | 'home'
  | 'comet'
  | 'seasons'
  | 'ai'
  | 'voyage'
  | 'shield'
  | 'stars'
  | 'pulse';

export interface SpatialCalloutSpec {
  nodeId: string;
  kind: 'focus' | 'isolated';
  label: string;
  subtitle: string;
  badgeText: string;
}

export interface FocusScenario {
  id: string;
  title: string;
  meta: string;
  icon: ScenarioIconKind;
  camera: { lat: number; lon: number; distance: number };
  heroValue: string;
  heroUnit: string;
  heroDelta: string;
  heroDeltaPositive: boolean;
  subtitle: string;
  timelineSeries: number[];
  baselineSeries?: number[];
  detourSummary?: string;
  pinnedArcId: string;
  focusedNodeIds: string[];
  highlightedArcIds: string[];
  isolatedNodeIds: string[];
  reroutedArcIds: string[];
  layerDeltas: {
    landscapes?: number;
    works?: number;
    routes?: number;
    notes?: number;
  };
  shockMetrics: Array<{
    label: string;
    value: string;
    tone: 'coral' | 'silver' | 'neutral';
  }>;
  coverageBars: Array<{
    label: string;
    percent: number;
    tone: 'coral' | 'silver';
  }>;
  relatedNodeIds: string[];
  callouts: SpatialCalloutSpec[];
}

export interface FleetMixItem {
  id: string;
  label: string;
  percent: string;
  sharePercent: number;
  icon: 'docs' | 'works' | 'notes' | 'private';
  series: number[];
}

export const TIMELINE_LABELS = ['2022.01', '2024.06', '2026.12'] as const;

export const BASE_TIMELINE_SERIES: number[] = [
  42, 46, 38, 54, 62, 51, 58, 74, 68, 59, 66, 71, 63, 55, 64, 72, 61, 53, 68, 76, 65, 58, 69, 78,
];

export const BASE_GLOBAL_TELEMETRY = {
  heroValue: '428.6',
  heroUnit: 'k字',
  subtitle: '2026年12月 · 12 处景观 · 24 件作品 · 148 篇切片',
  pinnedArcId: 'arc-home-sunset',
  mixLabel: '内容构成',
  mixCountLabel: '184 条正式记录',
  mixItems: [
    {
      id: 'docs',
      label: '深度文档',
      percent: '34.2%',
      sharePercent: 34.2,
      icon: 'docs',
      series: [44, 49, 41, 52, 58, 48, 54, 63, 57, 51, 56, 61],
    },
    {
      id: 'works',
      label: '交互作品',
      percent: '26.8%',
      sharePercent: 26.8,
      icon: 'works',
      series: [36, 42, 39, 48, 53, 46, 51, 59, 54, 49, 55, 60],
    },
    {
      id: 'notes',
      label: '生活随笔',
      percent: '22.5%',
      sharePercent: 22.5,
      icon: 'notes',
      series: [48, 45, 52, 47, 54, 59, 51, 46, 53, 57, 52, 56],
    },
    {
      id: 'private',
      label: '私有沉淀',
      percent: '16.5%',
      sharePercent: 16.5,
      icon: 'private',
      series: [41, 46, 43, 49, 45, 51, 55, 48, 52, 49, 53, 50],
    },
  ] satisfies FleetMixItem[],
};

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function makeSeries(seed: number, base: number, slope: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < 24; i += 1) {
    const wave =
      Math.sin(i * 0.62 + seed) * 14 +
      Math.cos(i * 0.31 + seed * 1.9) * 9 +
      Math.sin(i * 1.15 + seed * 0.5) * 4;
    const val = Math.max(12, Math.min(96, Math.round(base + i * slope * 0.42 + wave)));
    out.push(val);
  }
  return out;
}

const NODE_CODES: Record<string, string> = {
  'home-cabin': 'HOME',
  'spring-valley': 'SPVL',
  'summer-meadow': 'SMMD',
  'alpine-ridge': 'ALPN',
  'quiet-lighthouse': 'LGHT',
  'aurora-station': 'AURO',
  'archive-loft': 'ARCH',
  'sunset-bay': 'SNST',
  'rainforest-canopy': 'RAIN',
  'star-camp': 'STAR',
  'glacier-fjord': 'GLAC',
  'winter-coast': 'WNTR',
  'work-everme-space': 'SPCE',
  'work-liquid-glass': 'GLAS',
  'work-comet-fleet': 'COMT',
  'work-mdx-studio': 'MDXS',
  'work-ai-writer': 'AIWR',
  'work-x-sync': 'XSYN',
  'work-obsidian-shader': 'OBSD',
  'work-knowledge-graph': 'GRPH',
  'work-audio-memory': 'AUDI',
  'work-color-pipeline': 'COLR',
  'work-home-journey': 'JRNY',
  'work-feishu-bridge': 'FEIS',
  'work-mcp-gateway': 'MCPG',
  'work-brand-system': 'BRND',
  'work-vault-backup': 'VAUL',
  'work-sandbox-bundle': 'SBOX',
  'work-horizon-sky': 'HRZN',
  'work-reading-surface': 'READ',
  'work-telemetry-hud': 'THUD',
  'work-route-planner': 'ROUT',
  'work-private-vault': 'ENVP',
  'work-orbit-toc': 'OTOC',
  'work-seasonal-palette': 'SEAS',
  'work-story-weaver': 'WEAV',
};

const LANDSCAPE_NODES_RAW: Array<Omit<AtlasNode, 'code'>> = [
  {
    id: 'home-cabin',
    kind: 'landscape',
    name: '家园小屋',
    subtitle: '东海湾 · 个人自述锚点',
    categoryLabel: '自然景观 · 家园',
    lat: 31.2,
    lon: 121.5,
    summary: '个人数字世界的原点。从书桌前的台灯、旧手机与纪事书页出发，窗外是潮汐与海平面上的星光。',
    wordCountK: 42.8,
    connectionsCount: 8,
    updatedAt: '2026-12-08',
    visibility: 'public',
    monthlyActivity: makeSeries(1.1, 38, 2.1),
    tags: ['自述', '家园', '生活物件'],
    metricLabel: '驻留访问',
    metricValue: '18.4k 次',
  },
  {
    id: 'spring-valley',
    kind: 'landscape',
    name: '春日溪谷',
    subtitle: '岚山雾岸 · 方法论研究',
    categoryLabel: '自然景观 · 春季',
    lat: 35.0,
    lon: 135.7,
    summary: '承载系统设计与研究笔记的春日溪流，林间薄雾里沉淀着关于交互质感与信息架构的长文。',
    wordCountK: 36.4,
    connectionsCount: 6,
    updatedAt: '2026-12-03',
    visibility: 'public',
    monthlyActivity: makeSeries(2.3, 30, 1.8),
    tags: ['研究', '春季', '交互架构'],
    metricLabel: '关联长文',
    metricValue: '14 篇',
  },
  {
    id: 'summer-meadow',
    kind: 'landscape',
    name: '夏日草原',
    subtitle: '河西走廊 · 想象力实验',
    categoryLabel: '自然景观 · 夏季',
    lat: 38.9,
    lon: 100.4,
    summary: '盛夏高空风吹过的无垠草甸，用于安放尚未设限的交互草图、AI 实验和异想天开的原野。',
    wordCountK: 28.1,
    connectionsCount: 5,
    updatedAt: '2026-11-26',
    visibility: 'public',
    monthlyActivity: makeSeries(3.1, 24, 1.9),
    tags: ['想象', '实验', '草图'],
    metricLabel: '原型实验',
    metricValue: '9 组',
  },
  {
    id: 'alpine-ridge',
    kind: 'landscape',
    name: '雪山步道',
    subtitle: '阿尔卑斯脊 · 长期记录',
    categoryLabel: '自然景观 · 冬季',
    lat: 46.5,
    lon: 7.9,
    summary: '高海拔雪线上的清晰路标，按时间顺序沉淀周报、月报以及关键技术决策与复盘记录。',
    wordCountK: 39.2,
    connectionsCount: 5,
    updatedAt: '2026-12-06',
    visibility: 'public',
    monthlyActivity: makeSeries(4.4, 34, 1.5),
    tags: ['记录', '决策日志', '周月报'],
    metricLabel: '决策快照',
    metricValue: '32 条',
  },
  {
    id: 'quiet-lighthouse',
    kind: 'landscape',
    name: '静海灯塔',
    subtitle: '太平洋孤岛 · 深夜随笔',
    categoryLabel: '自然景观 · 海洋',
    lat: 21.3,
    lon: -157.8,
    summary: '孤悬大洋中央的白色灯塔，只在夜深人静时点亮，用来收藏零碎想法、长信与声音片段。',
    wordCountK: 21.5,
    connectionsCount: 4,
    updatedAt: '2026-11-29',
    visibility: 'public',
    monthlyActivity: makeSeries(5.2, 22, 1.4),
    tags: ['深夜随笔', '海洋', '安静'],
    metricLabel: '灯塔日志',
    metricValue: '27 篇',
  },
  {
    id: 'aurora-station',
    kind: 'landscape',
    name: '极光观测站',
    subtitle: '雷克雅未克北 · 光影图库',
    categoryLabel: '自然景观 · 极夜',
    lat: 64.1,
    lon: -21.9,
    summary: '高纬度观测穹顶，聚焦色彩科学、RAW 影调管理以及 HDR 摄影与 WebGL 着色器的交叉实验。',
    wordCountK: 19.7,
    connectionsCount: 4,
    updatedAt: '2026-11-18',
    visibility: 'public',
    monthlyActivity: makeSeries(6.1, 20, 1.7),
    tags: ['摄影', 'Shader', '极夜'],
    metricLabel: '光影样本',
    metricValue: '64 组',
  },
  {
    id: 'archive-loft',
    kind: 'landscape',
    name: '旧书阁',
    subtitle: '维港南岸 · 知识索引库',
    categoryLabel: '自然景观 · 书房',
    lat: 22.3,
    lon: 114.2,
    summary: '连接历史摘录、外部来源文档与书籍批注的安静书阁；部分高敏私有研究资料在此实行静默隔离。',
    wordCountK: 48.9,
    connectionsCount: 7,
    updatedAt: '2026-12-09',
    visibility: 'public',
    monthlyActivity: makeSeries(7.3, 40, 1.8),
    tags: ['知识库', '外部同步', '批注'],
    metricLabel: '索引词条',
    metricValue: '1,240 条',
  },
  {
    id: 'sunset-bay',
    kind: 'landscape',
    name: '落日海湾',
    subtitle: '金门雾岸 · 技术漫游',
    categoryLabel: '自然景观 · 海岸',
    lat: 37.8,
    lon: -122.4,
    summary: '太平洋彼岸的海雾与斜阳，对应跨洋灵感航路的终点，汇集工程体系、工具链与开源观察。',
    wordCountK: 33.6,
    connectionsCount: 6,
    updatedAt: '2026-12-01',
    visibility: 'public',
    monthlyActivity: makeSeries(8.2, 31, 1.6),
    tags: ['工程观察', '海岸', '工具链'],
    metricLabel: '跨海连线',
    metricValue: '9 条',
  },
  {
    id: 'rainforest-canopy',
    kind: 'landscape',
    name: '雨林秘境',
    subtitle: '婆罗洲南 · 语料生长区',
    categoryLabel: '自然景观 · 雨林',
    lat: 1.5,
    lon: 110.3,
    summary: '高密度生态演替带，象征个人剪藏、灵感碎片与对话语料的持续发酵与自然生长。',
    wordCountK: 17.3,
    connectionsCount: 4,
    updatedAt: '2026-11-22',
    visibility: 'public',
    monthlyActivity: makeSeries(9.0, 18, 1.5),
    tags: ['语料', '剪藏', '灵感'],
    metricLabel: '每日切片',
    metricValue: '3.8 篇/日',
  },
  {
    id: 'star-camp',
    kind: 'landscape',
    name: '星空营地',
    subtitle: '阿塔卡马高原 · 深空视野',
    categoryLabel: '自然景观 · 星空',
    lat: -23.0,
    lon: -67.8,
    summary: '南半球最清澈的观测夜空，将个人作品化作天体与星点，与黑洞、土星和彗星同处一片星海。',
    wordCountK: 24.4,
    connectionsCount: 4,
    updatedAt: '2026-12-04',
    visibility: 'public',
    monthlyActivity: makeSeries(10.1, 22, 1.8),
    tags: ['星空', '彗星', '宇宙观'],
    metricLabel: '天体锚点',
    metricValue: '4 座',
  },
  {
    id: 'glacier-fjord',
    kind: 'landscape',
    name: '冰川峡湾',
    subtitle: '南岛深湾 · 私有冷存储',
    categoryLabel: '自然景观 · 冰川',
    lat: -45.4,
    lon: 167.7,
    summary: '远离喧嚣的南半球深湾，专为站长私有基础设施文档、域名与服务器凭据引用保留的静默区。',
    wordCountK: 29.5,
    connectionsCount: 5,
    updatedAt: '2026-12-07',
    visibility: 'private',
    monthlyActivity: makeSeries(11.4, 26, 1.4),
    tags: ['私有档案', '服务器', '隔离区'],
    metricLabel: '隔离权限',
    metricValue: '仅 Owner',
  },
  {
    id: 'winter-coast',
    kind: 'landscape',
    name: '暖冬海岸',
    subtitle: '爱琴海崖 · 个人感悟',
    categoryLabel: '自然景观 · 海岸',
    lat: 36.4,
    lon: 25.4,
    summary: '冬日午后仍然温暖的白色悬崖，用来写关于时间、选择与自我延续的年度长序。',
    wordCountK: 26.8,
    connectionsCount: 5,
    updatedAt: '2026-12-02',
    visibility: 'public',
    monthlyActivity: makeSeries(12.2, 25, 1.5),
    tags: ['年度序言', '哲学', '海岸'],
    metricLabel: '慢读时长',
    metricValue: '12 分钟',
  },
];

export const LANDSCAPE_NODES: AtlasNode[] = LANDSCAPE_NODES_RAW.map((n) => ({
  ...n,
  code: NODE_CODES[n.id] ?? 'LAND',
}));

const WORK_NODES_RAW: Array<Omit<AtlasNode, 'code'>> = [
  {
    id: 'work-everme-space',
    kind: 'work',
    name: 'Everme 空间引擎',
    subtitle: 'Three.js r187 · 地球与星空转场核心',
    categoryLabel: '公开作品 · 空间交互',
    lat: 33.8,
    lon: 127.6,
    summary: '用程序化代码构建地球、彗星与家园之间的连续镜头转场，不依赖厚重贴图堆砌，强调空间呼吸感。',
    wordCountK: 14.2,
    connectionsCount: 5,
    updatedAt: '2026-12-09',
    visibility: 'public',
    monthlyActivity: makeSeries(1.7, 32, 2.3),
    tags: ['Three.js', 'WebGL', '镜头系统'],
    metricLabel: '帧率预算',
    metricValue: '60 fps',
  },
  {
    id: 'work-liquid-glass',
    kind: 'work',
    name: 'Liquid Glass 管理台',
    subtitle: '光学折射与暗色玻璃控件体系',
    categoryLabel: '公开作品 · 设计系统',
    lat: 37.5,
    lon: 126.9,
    summary: '沉淀按钮、页签、选择器与浮层通知的物理折射与边缘高光体系，确保高对比度阅读与操作效率。',
    wordCountK: 11.8,
    connectionsCount: 4,
    updatedAt: '2026-12-05',
    visibility: 'public',
    monthlyActivity: makeSeries(2.5, 28, 2.1),
    tags: ['Liquid Glass', '组件库', 'Admin UI'],
    metricLabel: '受控组件',
    metricValue: '28 个',
  },
  {
    id: 'work-comet-fleet',
    kind: 'work',
    name: '彗星游梭编队',
    subtitle: '公开项目动态伴飞轨道渲染器',
    categoryLabel: '公开作品 · 程序生成',
    lat: 26.2,
    lon: 127.7,
    summary: '每个公开项目化作一艘绕彗星双尾伴飞的流光游梭，按数量自动编组并保留独立点击视角。',
    wordCountK: 9.6,
    connectionsCount: 4,
    updatedAt: '2026-12-01',
    visibility: 'public',
    monthlyActivity: makeSeries(3.3, 21, 2.2),
    tags: ['彗星', '粒子轨迹', '项目编队'],
    metricLabel: '编队上限',
    metricValue: '24 艘',
  },
  {
    id: 'work-mdx-studio',
    kind: 'work',
    name: 'MDX 交互渲染器',
    subtitle: '受控正文图表与可执行组件容器',
    categoryLabel: '公开作品 · 内容引擎',
    lat: 25.0,
    lon: 121.5,
    summary: '让文档不仅包含文本与代码，还能在正文里直接嵌入折线图、对比滑块与独立沙箱交互模型。',
    wordCountK: 15.6,
    connectionsCount: 5,
    updatedAt: '2026-12-08',
    visibility: 'public',
    monthlyActivity: makeSeries(4.1, 35, 1.9),
    tags: ['MDX', '交互正文', '安全沙箱'],
    metricLabel: '注册组件',
    metricValue: '19 类',
  },
  {
    id: 'work-ai-writer',
    kind: 'work',
    name: '站内 AI 写作工坊',
    subtitle: '精品模式对话起草与版本采纳',
    categoryLabel: '公开作品 · AI 协同',
    lat: 39.9,
    lon: 116.4,
    summary: '由 AI 起草、多轮审阅并回写至同一内容服务层，具备版本冲突防护与结构化正文组件输出。',
    wordCountK: 18.3,
    connectionsCount: 5,
    updatedAt: '2026-12-09',
    visibility: 'public',
    monthlyActivity: makeSeries(5.0, 38, 2.2),
    tags: ['AI 写作', 'MCP', '版本守卫'],
    metricLabel: '模型协议',
    metricValue: '5 种',
  },
  {
    id: 'work-x-sync',
    kind: 'work',
    name: 'X 私有同步管线',
    subtitle: '外部原帖去重接入与动态沉淀',
    categoryLabel: '公开作品 · 数据聚合',
    lat: 34.0,
    lon: -118.2,
    summary: '从授权账号定期采回短帖与独立长文章，按原帖编号去重写入私有动态与文档草稿。',
    wordCountK: 8.7,
    connectionsCount: 3,
    updatedAt: '2026-11-28',
    visibility: 'public',
    monthlyActivity: makeSeries(5.8, 19, 1.8),
    tags: ['X Sync', '去重', '私有动态'],
    metricLabel: '累计归档',
    metricValue: '412 条',
  },
  {
    id: 'work-obsidian-shader',
    kind: 'work',
    name: '黑曜石地球着色器',
    subtitle: 'GLSL 海岸线抗锯齿与边缘大气辉光',
    categoryLabel: '公开作品 · 图形学',
    lat: 51.5,
    lon: -0.1,
    summary: '基于 fwidth 屏幕空间导数渲染锐利矢量海岸轮廓与珊瑚红 Fresnel 大气边缘光晕。',
    wordCountK: 10.4,
    connectionsCount: 4,
    updatedAt: '2026-12-07',
    visibility: 'public',
    monthlyActivity: makeSeries(6.5, 25, 2.0),
    tags: ['GLSL', 'Fresnel', '海岸线'],
    metricLabel: 'Draw Call',
    metricValue: '5 次',
  },
  {
    id: 'work-knowledge-graph',
    kind: 'work',
    name: '知识星网检索器',
    subtitle: '主分类树与标签库联合索引',
    categoryLabel: '公开作品 · 信息检索',
    lat: 48.8,
    lon: 2.3,
    summary: '打通文档与动态记录的全局快速检索，支持快捷键唤醒、类型过滤与出处溯源。',
    wordCountK: 12.1,
    connectionsCount: 4,
    updatedAt: '2026-12-03',
    visibility: 'public',
    monthlyActivity: makeSeries(7.1, 29, 1.7),
    tags: ['检索', '分类树', '标签'],
    metricLabel: '检索延迟',
    metricValue: '< 4 ms',
  },
  {
    id: 'work-audio-memory',
    kind: 'work',
    name: '音频记忆索引器',
    subtitle: '外部录音转写来源预留接口',
    categoryLabel: '公开作品 · 声音归档',
    lat: 40.7,
    lon: -74.0,
    summary: '保留原始声学记录与文本摘要的双向映射，不在站内重造转写工具，专注沉淀可检索记忆。',
    wordCountK: 7.9,
    connectionsCount: 3,
    updatedAt: '2026-11-20',
    visibility: 'public',
    monthlyActivity: makeSeries(7.9, 16, 1.5),
    tags: ['音频', '记忆来源', '归档'],
    metricLabel: '接入规范',
    metricValue: 'v1.2',
  },
  {
    id: 'work-color-pipeline',
    kind: 'work',
    name: '胶片色彩管线',
    subtitle: 'ThumbHash 预览与暗房色调映射',
    categoryLabel: '公开作品 · 影像工程',
    lat: 59.3,
    lon: 18.0,
    summary: '为摄影作品生成极小体积占位模糊码并匹配暗色观片界面的低眩光对比度曲线。',
    wordCountK: 9.2,
    connectionsCount: 3,
    updatedAt: '2026-11-25',
    visibility: 'public',
    monthlyActivity: makeSeries(8.7, 22, 1.4),
    tags: ['ThumbHash', '影像', '色彩'],
    metricLabel: '首屏占位',
    metricValue: '24 bytes',
  },
  {
    id: 'work-home-journey',
    kind: 'work',
    name: '家园路径漫游器',
    subtitle: '随正文滚动推近的自然镜头脚本',
    categoryLabel: '公开作品 · 叙事体验',
    lat: 30.2,
    lon: 120.2,
    summary: '把自述段落绑定至空间节点，读到窗前文字时镜头同步望向船窗外的星空。',
    wordCountK: 10.9,
    connectionsCount: 4,
    updatedAt: '2026-12-06',
    visibility: 'public',
    monthlyActivity: makeSeries(9.4, 27, 1.9),
    tags: ['滚动叙事', '家园', '镜头'],
    metricLabel: '关键帧数',
    metricValue: '7 段',
  },
  {
    id: 'work-feishu-bridge',
    kind: 'work',
    name: '飞书文档同步桥',
    subtitle: '个人授权文档拉取与批注分离保存',
    categoryLabel: '公开作品 · 外部接入',
    lat: 1.3,
    lon: 103.8,
    summary: '保留外部文档的出处与修订历史，在正文更新时绝不覆盖站长私下留存的批注卡片。',
    wordCountK: 8.5,
    connectionsCount: 4,
    updatedAt: '2026-11-30',
    visibility: 'public',
    monthlyActivity: makeSeries(10.2, 20, 1.6),
    tags: ['飞书', '版本合并', '批注'],
    metricLabel: '同步策略',
    metricValue: '增量保护',
  },
  {
    id: 'work-mcp-gateway',
    kind: 'work',
    name: '受限内容 MCP 网关',
    subtitle: '面向外部 Agent 的权限可控读写口',
    categoryLabel: '公开作品 · Agent 接口',
    lat: 47.6,
    lon: -122.3,
    summary: '让外部 Codex 与本地工具遵守与后台完全一致的权限、公开范围和乐观锁版本号规则。',
    wordCountK: 13.7,
    connectionsCount: 4,
    updatedAt: '2026-12-09',
    visibility: 'public',
    monthlyActivity: makeSeries(10.9, 31, 2.0),
    tags: ['MCP', '权限边界', 'Rust'],
    metricLabel: '权限粒度',
    metricValue: '项目级',
  },
  {
    id: 'work-brand-system',
    kind: 'work',
    name: '双弧品牌标识系统',
    subtitle: 'Logo、页签图标与站长身份解耦规范',
    categoryLabel: '公开作品 · 品牌规范',
    lat: 52.5,
    lon: 13.4,
    summary: '把产品默认品牌 Everme 与用户自己的站点名称、作者签名彻底分开维护。',
    wordCountK: 6.4,
    connectionsCount: 3,
    updatedAt: '2026-11-15',
    visibility: 'public',
    monthlyActivity: makeSeries(11.6, 17, 1.3),
    tags: ['品牌', 'SVG', '配置可移植'],
    metricLabel: '主题强调色',
    metricValue: '6 色',
  },
  {
    id: 'work-vault-backup',
    kind: 'work',
    name: 'SQLite 与附件快照器',
    subtitle: '数据库、加密密钥与媒体卷联合归档',
    categoryLabel: '公开作品 · 运维基座',
    lat: -33.8,
    lon: 151.2,
    summary: '保证单机部署下数据库与附件的一致性冷备和跨机无缝迁移恢复。',
    wordCountK: 9.1,
    connectionsCount: 3,
    updatedAt: '2026-12-04',
    visibility: 'private',
    monthlyActivity: makeSeries(12.4, 24, 1.4),
    tags: ['SQLite', '备份恢复', '加密密钥'],
    metricLabel: '恢复耗时',
    metricValue: '< 15 s',
  },
  {
    id: 'work-sandbox-bundle',
    kind: 'work',
    name: '独立交互作品沙箱',
    subtitle: '预构建 HTML/JS 隔离域预览与回滚',
    categoryLabel: '公开作品 · 运行时隔离',
    lat: 45.5,
    lon: -73.6,
    summary: '让自由创作的前端交互作品在独立源中安全运行，发布失败也绝不破坏已上线版本。',
    wordCountK: 11.3,
    connectionsCount: 3,
    updatedAt: '2026-12-02',
    visibility: 'public',
    monthlyActivity: makeSeries(13.1, 22, 1.7),
    tags: ['沙箱', '版本切换', '作品包'],
    metricLabel: '回滚速度',
    metricValue: '瞬时',
  },
  {
    id: 'work-horizon-sky',
    kind: 'work',
    name: '地平线晨昏天穹',
    subtitle: '四季光照与低开销程序化云雾',
    categoryLabel: '公开作品 · 环境光效',
    lat: 35.7,
    lon: 139.7,
    summary: '随场景主题平滑切换春夏秋冬的天空散射参数，并在减弱动态效果偏好时保持静美构图。',
    wordCountK: 8.8,
    connectionsCount: 4,
    updatedAt: '2026-11-27',
    visibility: 'public',
    monthlyActivity: makeSeries(13.8, 21, 1.6),
    tags: ['四季', '程序天空', 'a11y'],
    metricLabel: '着色器开销',
    metricValue: '0.4 ms',
  },
  {
    id: 'work-reading-surface',
    kind: 'work',
    name: '浅色高对比阅读纸面',
    subtitle: '从暗色星海落入清爽正文的阅读切换',
    categoryLabel: '公开作品 · 阅读排版',
    lat: 55.6,
    lon: 12.5,
    summary: '宇宙场景采用深邃夜空，一旦打开正文便切换至干净纸面，兼顾探索氛围与长时间阅读舒适度。',
    wordCountK: 7.6,
    connectionsCount: 3,
    updatedAt: '2026-11-23',
    visibility: 'public',
    monthlyActivity: makeSeries(14.5, 20, 1.3),
    tags: ['阅读体验', 'OpenAI Docs 参考', '排版'],
    metricLabel: '可读对比度',
    metricValue: '14.2:1',
  },
  {
    id: 'work-telemetry-hud',
    kind: 'work',
    name: '零框悬浮仪表板',
    subtitle: '滚轮数字仪与空间坐标投影层',
    categoryLabel: '公开作品 · 交互界面',
    lat: 34.7,
    lon: 135.5,
    summary: '去掉多余卡片盒子，把关键读数、发光走势图与 3D 空间锚点直接悬浮在黑曜石地球四周。',
    wordCountK: 10.2,
    connectionsCount: 4,
    updatedAt: '2026-12-10',
    visibility: 'public',
    monthlyActivity: makeSeries(15.2, 26, 2.4),
    tags: ['HUD', '滚轮数字', '空间交互'],
    metricLabel: '交互质感',
    metricValue: '99.2 分',
  },
  {
    id: 'work-route-planner',
    kind: 'work',
    name: '大圆航路计算核',
    subtitle: '球面测地线与平滑飞镜插值器',
    categoryLabel: '公开作品 · 空间数学',
    lat: -36.8,
    lon: 174.7,
    summary: '通过球面向量插值与阻尼轨道控制，让全球节点之间的切换如呼吸般顺滑自然。',
    wordCountK: 6.9,
    connectionsCount: 3,
    updatedAt: '2026-11-19',
    visibility: 'public',
    monthlyActivity: makeSeries(16.0, 18, 1.6),
    tags: ['测地线', '飞镜', '数学'],
    metricLabel: '轨迹采样',
    metricValue: '48 段/弧',
  },
  {
    id: 'work-private-vault',
    kind: 'work',
    name: '私有密钥信封库',
    subtitle: '独立部署密钥加密与零回显校验',
    categoryLabel: '公开作品 · 安全底座',
    lat: -41.3,
    lon: 174.8,
    summary: '所有 AI 供应商凭据均在服务端落盘加密，前端与接口只见配置状态而不回传明文。',
    wordCountK: 7.4,
    connectionsCount: 3,
    updatedAt: '2026-12-04',
    visibility: 'private',
    monthlyActivity: makeSeries(16.7, 19, 1.5),
    tags: ['安全', '加密信封', '隔离'],
    metricLabel: '密钥策略',
    metricValue: '零明文回显',
  },
  {
    id: 'work-orbit-toc',
    kind: 'work',
    name: '轨道目录导航',
    subtitle: '随正文章节滑动的轻量悬浮索引',
    categoryLabel: '公开作品 · 阅读导航',
    lat: 41.9,
    lon: 12.5,
    summary: '在长篇研究文章左侧以极细刻度线呈现当前章节位置，减少阅读时的空间迷失感。',
    wordCountK: 5.8,
    connectionsCount: 3,
    updatedAt: '2026-11-16',
    visibility: 'public',
    monthlyActivity: makeSeries(17.4, 15, 1.4),
    tags: ['目录', '阅读定位', '微交互'],
    metricLabel: '目录层级',
    metricValue: '3 级',
  },
  {
    id: 'work-seasonal-palette',
    kind: 'work',
    name: '四季色温映射表',
    subtitle: '从春日浅青到深冬黑曜石的光影曲线',
    categoryLabel: '公开作品 · 视觉系统',
    lat: -34.6,
    lon: -58.4,
    summary: '为地球不同经纬度地点设计独立季节光色，同时保持全站一致的界面交互语义。',
    wordCountK: 6.7,
    connectionsCount: 3,
    updatedAt: '2026-11-29',
    visibility: 'public',
    monthlyActivity: makeSeries(18.1, 17, 1.5),
    tags: ['色温', '四季', '视觉一致性'],
    metricLabel: '调色预设',
    metricValue: '4 季',
  },
  {
    id: 'work-story-weaver',
    kind: 'work',
    name: '叙事切片编织器',
    subtitle: '零散动态按项目脉络自动聚拢',
    categoryLabel: '公开作品 · 内容整理',
    lat: 13.7,
    lon: 100.5,
    summary: '把平时随手记下的短想法按时间与关联项目编织成可回溯的完整成长线。',
    wordCountK: 11.4,
    connectionsCount: 4,
    updatedAt: '2026-12-07',
    visibility: 'public',
    monthlyActivity: makeSeries(18.9, 24, 1.8),
    tags: ['时间线', '项目归档', '随笔'],
    metricLabel: '聚拢切片',
    metricValue: '148 篇',
  },
];

export const WORK_NODES: AtlasNode[] = WORK_NODES_RAW.map((n) => ({
  ...n,
  code: NODE_CODES[n.id] ?? 'WORK',
}));

const NAMED_NOTES_SEEDS: Array<{
  name: string;
  anchorId: string;
  dLat: number;
  dLon: number;
  summary: string;
}> = [
  { name: '清晨窗口的光比手记', anchorId: 'home-cabin', dLat: -1.4, dLon: 1.8, summary: '记录桌面台灯与朝霞交界时的色温平衡，成为家园场景的初始光线灵感。' },
  { name: '关于“零边框 HUD”的草稿', anchorId: 'work-telemetry-hud', dLat: 1.6, dLon: -2.1, summary: '如果把卡片边框拿掉，只靠字体层级、微弱边缘暗角与光点引导视线，界面会轻盈很多。' },
  { name: '岚山竹影里的交互节奏', anchorId: 'spring-valley', dLat: -1.2, dLon: 2.4, summary: '动画不是越炫越好，真正高级的阻尼曲线应当像风吹竹叶那样自然停驻。' },
  { name: '为什么不做国家政治分区', anchorId: 'home-cabin', dLat: 2.7, dLon: -3.2, summary: '地球承载的是个人的山川、海岸与记忆坐标，而不是冷冰冰的行政边界线。' },
  { name: '乐观锁版本号的踩坑记录', anchorId: 'work-ai-writer', dLat: -2.1, dLon: 1.9, summary: '人工编辑与 AI 后台同步并发修改同一篇文章时，必须靠版本校验拒绝静默覆盖。' },
  { name: 'Fresnel 边缘高光参数笔记', anchorId: 'work-obsidian-shader', dLat: 1.9, dLon: -2.5, summary: 'pow(1.0 - max(dot(N, V), 0.0), 3.4) 搭配珊瑚暖橙色，暗夜地球瞬间就有了呼吸感。' },
  { name: '南岛深湾的离线备份演练', anchorId: 'glacier-fjord', dLat: 1.5, dLon: -2.2, summary: '完整验证 SQLite 数据库、加密主密钥与本地媒体附件的一键冷备与异地恢复。' },
  { name: '好望角绕行式的航路降级', anchorId: 'archive-loft', dLat: -1.8, dLon: 2.1, summary: '当某个公开节点转为私有隔离时，知识图谱航路会自动切换为公开绕行通道。' },
  { name: 'DM Sans 与中文混排的等宽对齐', anchorId: 'work-reading-surface', dLat: -2.2, dLon: 2.7, summary: '开启 tabular-nums 让数字滚轮在切换瞬间的字符宽度保持绝对稳定。' },
  { name: '旧手机相册里的 2019 时刻', anchorId: 'work-home-journey', dLat: -1.5, dLon: -2.3, summary: '把旧物件化作家园页面的三维交互锚点，阅读故事的同时可以亲手翻转查看。' },
  { name: '极光下的 WebGL2 粒子衰减', anchorId: 'aurora-station', dLat: -1.8, dLon: 3.1, summary: '用片元着色器替代数百个 DOM 节点来渲染流星彗尾，帧耗时稳定在半毫秒以内。' },
  { name: '海岸线 Marching Squares 轮廓提取', anchorId: 'sunset-bay', dLat: 1.4, dLon: -1.9, summary: '直接从地球掩膜纹理抽取出任意经纬窗口的矢量海岸线，实时画进浮层小地图。' },
  { name: '阿塔卡马夜空的彗星双尾', anchorId: 'star-camp', dLat: 2.1, dLon: 1.7, summary: '离子尾指向背离太阳的方向，尘埃尾略带弯曲——这让每艘伴飞游梭都有物理依据。' },
  { name: '雨林语料库每日修剪习惯', anchorId: 'rainforest-canopy', dLat: 1.7, dLon: -1.6, summary: '不盲目囤积网页剪藏，每周由外部 Agent 提炼核心摘要并保留原始链接出处。' },
  { name: '雪山步道的季度复盘模板', anchorId: 'alpine-ridge', dLat: -1.9, dLon: 2.2, summary: '只回答三个问题：做成了什么、推翻了什么假设、下个季度放弃什么。' },
  { name: '爱琴海崖边的慢读体验', anchorId: 'winter-coast', dLat: 1.6, dLon: -2.0, summary: '好文章值得干净的纸面与克制的留白，不必强行套进千篇一律的科技面板。' },
  { name: '太平洋灯塔的无网写作夜', anchorId: 'quiet-lighthouse', dLat: -1.5, dLon: 2.6, summary: '断网三小时写完架构反思，本地草稿与版本树一样安全可靠。' },
  { name: '河西走廊的夏日风声采样', anchorId: 'summer-meadow', dLat: 2.0, dLon: -2.4, summary: '尝试用极简波形线配合随笔文字，探索后续录音项目接入后的轻量化呈现。' },
  { name: '飞书批注分离存储的边界', anchorId: 'work-feishu-bridge', dLat: 2.3, dLon: -1.5, summary: '原文来自外部同步，但自己在思考过程中写的批注必须牢牢留在 Everme 本地库。' },
  { name: '沙箱作品包 CSP 隔离要点', anchorId: 'work-sandbox-bundle', dLat: -2.0, dLon: 1.9, summary: '交互作品必须跑在独立源的 iframe 沙箱，绝不让第三方脚本污染主站身份态。' },
  { name: '双弧品牌图形的几何比例', anchorId: 'work-brand-system', dLat: 1.4, dLon: 2.2, summary: '两条同心偏转弧线象征个人内核与外部世界的交汇，小至 16px 依然清晰可辨。' },
  { name: '减少动态效果偏好降级方案', anchorId: 'work-horizon-sky', dLat: -1.7, dLon: -2.6, summary: '检测到 prefers-reduced-motion 时立刻停掉地球自转与粒子脉冲，只保留精准焦点切换。' },
  { name: '滚轮数字仪的位移动画曲线', anchorId: 'work-telemetry-hud', dLat: -2.3, dLon: 2.4, summary: 'cubic-bezier(0.22, 1, 0.36, 1) 的快速起步与温柔刹车，让数值跃迁既干脆又不刺眼。' },
  { name: '从私有动态筛选到公开文稿', anchorId: 'work-story-weaver', dLat: 1.9, dLon: -1.8, summary: 'X 同步进来的短思考默认保持私有，经过打磨与串联后再显式发布到公开目录。' },
];

const ALL_CORE_NODES = [...LANDSCAPE_NODES, ...WORK_NODES];
const CORE_NODE_MAP = new Map(ALL_CORE_NODES.map((n) => [n.id, n]));

function buildNoteNodes(): AtlasNode[] {
  const notes: AtlasNode[] = [];

  for (let i = 0; i < NAMED_NOTES_SEEDS.length; i += 1) {
    const seed = NAMED_NOTES_SEEDS[i];
    const anchor = CORE_NODE_MAP.get(seed.anchorId) ?? LANDSCAPE_NODES[0];
    notes.push({
      id: `note-${i + 1}`,
      code: `N${String(i + 1).padStart(3, '0')}`,
      kind: 'note',
      name: seed.name,
      subtitle: `思想切片 · 锚定 ${anchor.name}`,
      categoryLabel: '思想切片 · 随笔记录',
      lat: Math.max(-72, Math.min(72, anchor.lat + seed.dLat)),
      lon: ((anchor.lon + seed.dLon + 540) % 360) - 180,
      summary: seed.summary,
      wordCountK: Number((1.4 + ((i * 7) % 19) * 0.25).toFixed(1)),
      connectionsCount: 2 + (i % 3),
      updatedAt: `2026-11-${String(10 + (i % 20)).padStart(2, '0')}`,
      visibility: i === 6 || i === 7 ? 'private' : 'public',
      monthlyActivity: makeSeries(i * 0.9 + 3, 16, 1.4),
      tags: ['切片', anchor.name, '思考'],
      metricLabel: '阅读耗时',
      metricValue: `${2 + (i % 5)} 分钟`,
    });
  }

  for (let i = NAMED_NOTES_SEEDS.length; i < 148; i += 1) {
    const anchor = ALL_CORE_NODES[i % ALL_CORE_NODES.length];
    const angle = ((i * 137.5) * Math.PI) / 180;
    const radiusDeg = 2.4 + ((i * 17) % 10) * 0.85;
    const lat = Math.max(-68, Math.min(74, anchor.lat + Math.sin(angle) * radiusDeg * 0.68));
    const lon = ((anchor.lon + Math.cos(angle) * radiusDeg + 540) % 360) - 180;
    notes.push({
      id: `note-${i + 1}`,
      code: `S${String(i + 1).padStart(3, '0')}`,
      kind: 'note',
      name: `${anchor.name} · 灵感片段 #${String(i - NAMED_NOTES_SEEDS.length + 1).padStart(3, '0')}`,
      subtitle: `区域切片 · 围绕 ${anchor.name}`,
      categoryLabel: '思想切片 · 星尘笔记',
      lat: Number(lat.toFixed(2)),
      lon: Number(lon.toFixed(2)),
      summary: `围绕「${anchor.name}」沉淀的日常思考与技术备忘，可随时被整理成正式长文或纳入项目时间线。`,
      wordCountK: Number((0.6 + (i % 12) * 0.18).toFixed(1)),
      connectionsCount: 1 + (i % 2),
      updatedAt: `2026-10-${String(1 + (i % 28)).padStart(2, '0')}`,
      visibility: anchor.visibility,
      monthlyActivity: makeSeries(i * 0.43, 12, 1.1),
      tags: ['星尘笔记', anchor.name],
      metricLabel: '字数规模',
      metricValue: `${420 + (i % 9) * 140} 字`,
    });
  }

  return notes;
}

export const NOTE_NODES: AtlasNode[] = buildNoteNodes();
export const ALL_NODES: AtlasNode[] = [...LANDSCAPE_NODES, ...WORK_NODES, ...NOTE_NODES];
export const NODE_BY_ID = new Map<string, AtlasNode>(ALL_NODES.map((n) => [n.id, n]));

const PRIMARY_PAIRS: Array<{
  id: string;
  fromId: string;
  toId: string;
  readLabel: string;
  bypassToId?: string;
}> = [
  { id: 'arc-home-sunset', fromId: 'home-cabin', toId: 'sunset-bay', readLabel: '6 篇关联' },
  { id: 'arc-home-spring', fromId: 'home-cabin', toId: 'spring-valley', readLabel: '8 篇关联' },
  { id: 'arc-home-archive', fromId: 'home-cabin', toId: 'archive-loft', readLabel: '9 篇关联', bypassToId: 'spring-valley' },
  { id: 'arc-spring-summer', fromId: 'spring-valley', toId: 'summer-meadow', readLabel: '5 篇关联' },
  { id: 'arc-summer-alpine', fromId: 'summer-meadow', toId: 'alpine-ridge', readLabel: '4 篇关联' },
  { id: 'arc-alpine-winter', fromId: 'alpine-ridge', toId: 'winter-coast', readLabel: '6 篇关联' },
  { id: 'arc-winter-aurora', fromId: 'winter-coast', toId: 'aurora-station', readLabel: '4 篇关联' },
  { id: 'arc-aurora-sunset', fromId: 'aurora-station', toId: 'sunset-bay', readLabel: '5 篇关联' },
  { id: 'arc-sunset-lighthouse', fromId: 'sunset-bay', toId: 'quiet-lighthouse', readLabel: '7 篇关联' },
  { id: 'arc-lighthouse-home', fromId: 'quiet-lighthouse', toId: 'home-cabin', readLabel: '5 篇关联' },
  { id: 'arc-archive-rainforest', fromId: 'archive-loft', toId: 'rainforest-canopy', readLabel: '6 篇关联', bypassToId: 'work-feishu-bridge' },
  { id: 'arc-rainforest-glacier', fromId: 'rainforest-canopy', toId: 'glacier-fjord', readLabel: '4 篇关联', bypassToId: 'work-route-planner' },
  { id: 'arc-glacier-star', fromId: 'glacier-fjord', toId: 'star-camp', readLabel: '5 篇关联', bypassToId: 'quiet-lighthouse' },
  { id: 'arc-star-winter', fromId: 'star-camp', toId: 'winter-coast', readLabel: '4 篇关联' },
  { id: 'arc-everme-comet', fromId: 'work-everme-space', toId: 'work-comet-fleet', readLabel: '11 篇关联' },
  { id: 'arc-comet-lighthouse', fromId: 'work-comet-fleet', toId: 'quiet-lighthouse', readLabel: '6 篇关联' },
  { id: 'arc-everme-glass', fromId: 'work-everme-space', toId: 'work-liquid-glass', readLabel: '7 篇关联' },
  { id: 'arc-glass-hud', fromId: 'work-liquid-glass', toId: 'work-telemetry-hud', readLabel: '9 篇关联' },
  { id: 'arc-hud-horizon', fromId: 'work-telemetry-hud', toId: 'work-horizon-sky', readLabel: '5 篇关联' },
  { id: 'arc-horizon-route', fromId: 'work-horizon-sky', toId: 'work-route-planner', readLabel: '4 篇关联' },
  { id: 'arc-mdx-ai', fromId: 'work-mdx-studio', toId: 'work-ai-writer', readLabel: '12 篇关联' },
  { id: 'arc-ai-graph', fromId: 'work-ai-writer', toId: 'work-knowledge-graph', readLabel: '8 篇关联' },
  { id: 'arc-graph-reading', fromId: 'work-knowledge-graph', toId: 'work-reading-surface', readLabel: '6 篇关联' },
  { id: 'arc-reading-toc', fromId: 'work-reading-surface', toId: 'work-orbit-toc', readLabel: '5 篇关联' },
  { id: 'arc-toc-winter', fromId: 'work-orbit-toc', toId: 'winter-coast', readLabel: '4 篇关联' },
  { id: 'arc-mcp-ai', fromId: 'work-mcp-gateway', toId: 'work-ai-writer', readLabel: '7 篇关联' },
  { id: 'arc-mcp-xsync', fromId: 'work-mcp-gateway', toId: 'work-x-sync', readLabel: '5 篇关联' },
  { id: 'arc-xsync-audio', fromId: 'work-x-sync', toId: 'work-audio-memory', readLabel: '4 篇关联' },
  { id: 'arc-audio-sandbox', fromId: 'work-audio-memory', toId: 'work-sandbox-bundle', readLabel: '5 篇关联' },
  { id: 'arc-sandbox-obsidian', fromId: 'work-sandbox-bundle', toId: 'work-obsidian-shader', readLabel: '6 篇关联' },
  { id: 'arc-obsidian-color', fromId: 'work-obsidian-shader', toId: 'work-color-pipeline', readLabel: '5 篇关联' },
  { id: 'arc-color-aurora', fromId: 'work-color-pipeline', toId: 'aurora-station', readLabel: '7 篇关联' },
  { id: 'arc-feishu-weaver', fromId: 'work-feishu-bridge', toId: 'work-story-weaver', readLabel: '6 篇关联' },
  { id: 'arc-weaver-home', fromId: 'work-story-weaver', toId: 'work-home-journey', readLabel: '8 篇关联' },
  { id: 'arc-glacier-vault', fromId: 'glacier-fjord', toId: 'work-vault-backup', readLabel: '3 篇关联', bypassToId: 'work-everme-space' },
  { id: 'arc-vault-envelope', fromId: 'work-vault-backup', toId: 'work-private-vault', readLabel: '4 篇关联', bypassToId: 'star-camp' },
];

function buildAllArcs(): AtlasArc[] {
  const arcs: AtlasArc[] = [];

  for (let i = 0; i < PRIMARY_PAIRS.length; i += 1) {
    const p = PRIMARY_PAIRS[i];
    const from = NODE_BY_ID.get(p.fromId)!;
    const to = NODE_BY_ID.get(p.toId)!;
    arcs.push({
      id: p.id,
      kind: 'primary',
      fromId: p.fromId,
      toId: p.toId,
      label: `${from.name} → ${to.name}`,
      distanceKm: haversineKm(from.lat, from.lon, to.lat, to.lon),
      readLabel: p.readLabel,
      monthlyActivity: makeSeries(i * 0.8 + 1.2, 30, 1.8),
      bypassToId: p.bypassToId,
    });
  }

  for (let i = 0; i < 48; i += 1) {
    const a = ALL_CORE_NODES[i % ALL_CORE_NODES.length];
    const b = ALL_CORE_NODES[(i * 7 + 5) % ALL_CORE_NODES.length];
    if (a.id === b.id) continue;
    arcs.push({
      id: `feeder-${i + 1}`,
      kind: 'feeder',
      fromId: a.id,
      toId: b.id,
      label: `${a.name} · 支线 → ${b.name}`,
      distanceKm: haversineKm(a.lat, a.lon, b.lat, b.lon),
      readLabel: `${1 + (i % 3)} 篇引用`,
      monthlyActivity: makeSeries(i * 0.5 + 4.1, 18, 1.3),
    });
  }

  return arcs;
}

export const ALL_ARCS: AtlasArc[] = buildAllArcs();
export const PRIMARY_ARCS: AtlasArc[] = ALL_ARCS.filter((a) => a.kind === 'primary');
export const FEEDER_ARCS: AtlasArc[] = ALL_ARCS.filter((a) => a.kind === 'feeder');
export const ARC_BY_ID = new Map<string, AtlasArc>(ALL_ARCS.map((a) => [a.id, a]));

export const FOCUS_SCENARIOS: FocusScenario[] = [
  {
    id: 'home-journey',
    title: '回到家园 · 自述之旅',
    meta: '3 坐标',
    icon: 'home',
    camera: { lat: 29.5, lon: 122.0, distance: 1.92 },
    heroValue: '128.1',
    heroUnit: 'k字',
    heroDelta: '+18.4%',
    heroDeltaPositive: true,
    subtitle: '个人主航线 · 家园小屋 ↔ 春日溪谷 ↔ 旧书阁',
    timelineSeries: [16, 19, 23, 25, 29, 34, 38, 44, 49, 53, 58, 61, 64, 69, 73, 76, 80, 84, 88, 90, 92, 95, 97, 99],
    pinnedArcId: 'arc-home-spring',
    focusedNodeIds: ['home-cabin', 'spring-valley', 'archive-loft', 'work-home-journey', 'work-mdx-studio'],
    highlightedArcIds: ['arc-home-spring', 'arc-home-archive', 'arc-weaver-home', 'arc-mdx-ai'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { landscapes: 3, works: 2, routes: 4, notes: 18 },
    shockMetrics: [
      { label: '叙事连续性', value: '98.4%', tone: 'coral' },
      { label: '关联文档', value: '24 篇', tone: 'neutral' },
      { label: '平均慢读', value: '8.5 min', tone: 'neutral' },
    ],
    coverageBars: [
      { label: '家园自述锚点', percent: 94, tone: 'coral' },
      { label: '东亚海湾航路', percent: 82, tone: 'coral' },
      { label: '跨洋延续连线', percent: 61, tone: 'coral' },
    ],
    relatedNodeIds: ['home-cabin', 'spring-valley', 'archive-loft', 'work-home-journey', 'work-mdx-studio'],
    callouts: [
      { nodeId: 'home-cabin', kind: 'focus', label: '家园小屋', subtitle: '个人数字空间原点', badgeText: '探索 ↗' },
      { nodeId: 'spring-valley', kind: 'focus', label: '春日溪谷', subtitle: '方法论研究长文', badgeText: '锚点' },
    ],
  },
  {
    id: 'comet-fleet',
    title: '彗星编队 · 创造航路',
    meta: '5 作品',
    icon: 'comet',
    camera: { lat: 30.0, lon: 145.0, distance: 2.15 },
    heroValue: '24',
    heroUnit: '件作品',
    heroDelta: '+6 今年上线',
    heroDeltaPositive: true,
    subtitle: '轨道伴飞编队 · 太平洋光迹高速脉冲',
    timelineSeries: [10, 12, 15, 19, 22, 27, 32, 39, 44, 48, 55, 61, 65, 70, 74, 79, 83, 86, 89, 91, 94, 96, 98, 100],
    pinnedArcId: 'arc-everme-comet',
    focusedNodeIds: ['work-everme-space', 'work-comet-fleet', 'work-liquid-glass', 'work-telemetry-hud', 'quiet-lighthouse'],
    highlightedArcIds: ['arc-everme-comet', 'arc-comet-lighthouse', 'arc-everme-glass', 'arc-glass-hud', 'arc-hud-horizon'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { works: 6, routes: 5, notes: 22 },
    shockMetrics: [
      { label: '沙箱隔离率', value: '100%', tone: 'coral' },
      { label: '渲染帧预算', value: '60 fps', tone: 'neutral' },
      { label: '编队游梭', value: '24 艘', tone: 'coral' },
    ],
    coverageBars: [
      { label: '三维空间实验', percent: 91, tone: 'coral' },
      { label: '光学玻璃控件', percent: 87, tone: 'coral' },
      { label: '独立交互沙箱', percent: 76, tone: 'coral' },
    ],
    relatedNodeIds: ['work-everme-space', 'work-comet-fleet', 'work-liquid-glass', 'work-telemetry-hud', 'work-horizon-sky'],
    callouts: [
      { nodeId: 'work-everme-space', kind: 'focus', label: 'Everme 空间引擎', subtitle: 'Three.js r187 核心', badgeText: '编队领航' },
      { nodeId: 'work-comet-fleet', kind: 'focus', label: '彗星游梭编队', subtitle: '伴飞轨迹高亮', badgeText: '60 fps' },
    ],
  },
  {
    id: 'four-seasons',
    title: '四季流转 · 自然行迹',
    meta: '4 季节',
    icon: 'seasons',
    camera: { lat: 41.0, lon: 68.0, distance: 2.38 },
    heroValue: '132.7',
    heroUnit: 'k字',
    heroDelta: '横跨欧亚大陆',
    heroDeltaPositive: true,
    subtitle: '春日溪谷 → 夏日草原 → 雪山步道 → 暖冬海岸',
    timelineSeries: [22, 24, 28, 32, 35, 39, 41, 46, 51, 53, 57, 60, 62, 65, 68, 72, 74, 77, 81, 84, 87, 89, 92, 94],
    pinnedArcId: 'arc-spring-summer',
    focusedNodeIds: ['spring-valley', 'summer-meadow', 'alpine-ridge', 'winter-coast', 'work-seasonal-palette'],
    highlightedArcIds: ['arc-spring-summer', 'arc-summer-alpine', 'arc-alpine-winter', 'arc-toc-winter'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { landscapes: 4, routes: 4, notes: 29 },
    shockMetrics: [
      { label: '轨迹跨度', value: '11,420 km', tone: 'coral' },
      { label: '自然站点', value: '4 季', tone: 'neutral' },
      { label: '光色预设', value: '4 套', tone: 'neutral' },
    ],
    coverageBars: [
      { label: '春 · 研究长文', percent: 88, tone: 'coral' },
      { label: '夏 · 想象原野', percent: 72, tone: 'coral' },
      { label: '冬 · 决策复盘', percent: 84, tone: 'coral' },
    ],
    relatedNodeIds: ['spring-valley', 'summer-meadow', 'alpine-ridge', 'winter-coast', 'work-seasonal-palette'],
    callouts: [
      { nodeId: 'summer-meadow', kind: 'focus', label: '夏日草原', subtitle: '河西走廊实验区', badgeText: '夏季' },
      { nodeId: 'alpine-ridge', kind: 'focus', label: '雪山步道', subtitle: '阿尔卑斯决策链', badgeText: '冬季' },
    ],
  },
  {
    id: 'ai-knowledge-net',
    title: '知识星网 · AI 写作流',
    meta: '6 节点',
    icon: 'ai',
    camera: { lat: 44.0, lon: 62.0, distance: 2.35 },
    heroValue: '68.9',
    heroUnit: 'k字',
    heroDelta: '+31.2% AI 辅助',
    heroDeltaPositive: true,
    subtitle: 'AI 写作工坊 · MDX 渲染 · MCP 受限内容网关',
    timelineSeries: [12, 14, 18, 21, 26, 30, 36, 43, 49, 56, 61, 67, 72, 76, 81, 84, 88, 91, 93, 95, 96, 97, 98, 99],
    pinnedArcId: 'arc-mdx-ai',
    focusedNodeIds: ['work-mdx-studio', 'work-ai-writer', 'work-knowledge-graph', 'work-mcp-gateway', 'work-reading-surface', 'archive-loft'],
    highlightedArcIds: ['arc-mdx-ai', 'arc-ai-graph', 'arc-graph-reading', 'arc-mcp-ai'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { works: 5, routes: 4, notes: 34 },
    shockMetrics: [
      { label: '受控 MCP', value: '项目级鉴权', tone: 'coral' },
      { label: '版本冲突', value: '0 覆盖', tone: 'neutral' },
      { label: '检索响应', value: '< 4 ms', tone: 'coral' },
    ],
    coverageBars: [
      { label: '人工与 AI 共治率', percent: 96, tone: 'coral' },
      { label: 'MDX 组件覆盖', percent: 83, tone: 'coral' },
      { label: '外部来源溯源', percent: 79, tone: 'coral' },
    ],
    relatedNodeIds: ['work-ai-writer', 'work-mdx-studio', 'work-mcp-gateway', 'work-knowledge-graph', 'archive-loft'],
    callouts: [
      { nodeId: 'work-ai-writer', kind: 'focus', label: '站内 AI 写作工坊', subtitle: '正式内容源单一写入', badgeText: 'MCP 协同' },
      { nodeId: 'work-knowledge-graph', kind: 'focus', label: '知识星网检索器', subtitle: '分类树 × 标签索引', badgeText: '<4ms' },
    ],
  },
  {
    id: 'pacific-voyage',
    title: '跨海灵感 · 漫游轨迹',
    meta: '9,890 km',
    icon: 'voyage',
    camera: { lat: 30.0, lon: -168.0, distance: 2.32 },
    heroValue: '9,890',
    heroUnit: 'km',
    heroDelta: '3 跳跨洋大圆',
    heroDeltaPositive: true,
    subtitle: '家园小屋 → 静海灯塔 → 落日海湾',
    timelineSeries: [20, 23, 25, 29, 31, 35, 38, 42, 46, 51, 54, 58, 63, 66, 70, 74, 77, 81, 84, 86, 89, 91, 93, 96],
    pinnedArcId: 'arc-sunset-lighthouse',
    focusedNodeIds: ['home-cabin', 'quiet-lighthouse', 'sunset-bay', 'work-x-sync', 'work-mcp-gateway'],
    highlightedArcIds: ['arc-home-sunset', 'arc-sunset-lighthouse', 'arc-lighthouse-home', 'arc-mcp-xsync'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { landscapes: 3, works: 2, routes: 4 },
    shockMetrics: [
      { label: '大圆跨度', value: '9,890 km', tone: 'coral' },
      { label: '跨区延迟', value: '18 ms', tone: 'neutral' },
      { label: '伴飞切片', value: '27 篇', tone: 'coral' },
    ],
    coverageBars: [
      { label: '太平洋航线密度', percent: 89, tone: 'coral' },
      { label: '深夜灯塔随笔', percent: 74, tone: 'coral' },
      { label: '硅谷工程观察', percent: 81, tone: 'coral' },
    ],
    relatedNodeIds: ['quiet-lighthouse', 'sunset-bay', 'home-cabin', 'work-x-sync', 'work-mcp-gateway'],
    callouts: [
      { nodeId: 'quiet-lighthouse', kind: 'focus', label: '静海灯塔', subtitle: '太平洋深夜随笔坐标', badgeText: '锚点' },
      { nodeId: 'sunset-bay', kind: 'focus', label: '落日海湾', subtitle: '跨海航路彼岸', badgeText: '9,890km' },
    ],
  },
  {
    id: 'private-isolation',
    title: '私有档案 · 静默隔离',
    meta: '3 隔离',
    icon: 'shield',
    camera: { lat: -14.0, lon: 142.0, distance: 2.32 },
    heroValue: '350.2',
    heroUnit: 'k字',
    heroDelta: '−78.4k 私有隔离',
    heroDeltaPositive: false,
    subtitle: '未公开航路已降级为银白虚线 · 访客视图仅绕行公开路径',
    timelineSeries: [72, 76, 68, 81, 86, 77, 83, 91, 85, 76, 82, 87, 78, 56, 49, 54, 47, 44, 51, 48, 45, 50, 46, 48],
    baselineSeries: [72, 76, 68, 81, 86, 77, 83, 91, 85, 76, 82, 87, 80, 74, 81, 88, 79, 73, 84, 91, 82, 77, 86, 92],
    detourSummary: '公开绕行通道 · 旧书阁 → 春日溪谷',
    pinnedArcId: 'arc-glacier-vault',
    focusedNodeIds: ['glacier-fjord', 'archive-loft', 'work-vault-backup', 'work-private-vault', 'rainforest-canopy'],
    highlightedArcIds: ['arc-rainforest-glacier', 'arc-glacier-star', 'arc-home-archive', 'arc-archive-rainforest'],
    isolatedNodeIds: ['glacier-fjord', 'work-vault-backup', 'work-private-vault'],
    reroutedArcIds: ['arc-rainforest-glacier', 'arc-glacier-star', 'arc-home-archive'],
    layerDeltas: { landscapes: -1, works: -2, routes: -5, notes: -19 },
    shockMetrics: [
      { label: '零泄露校验', value: '100% 阻断', tone: 'silver' },
      { label: '隐匿节点', value: '3 处坐标', tone: 'silver' },
      { label: '绕行路径', value: '3 条公开', tone: 'coral' },
    ],
    coverageBars: [
      { label: '静态页 / API 隔离', percent: 100, tone: 'silver' },
      { label: '搜索与附件过滤', percent: 98, tone: 'silver' },
      { label: '公开替代连通率', percent: 91, tone: 'coral' },
    ],
    relatedNodeIds: ['glacier-fjord', 'work-vault-backup', 'work-private-vault', 'archive-loft', 'rainforest-canopy'],
    callouts: [
      { nodeId: 'glacier-fjord', kind: 'isolated', label: '冰川峡湾', subtitle: '私有冷存储区 · 访客不可见', badgeText: '⊘ 私有隔离' },
      { nodeId: 'work-vault-backup', kind: 'isolated', label: 'SQLite 快照器', subtitle: '凭据与备份已隐匿', badgeText: '⊘ 隔离' },
      { nodeId: 'archive-loft', kind: 'focus', label: '旧书阁', subtitle: '已切换公开绕行路由', badgeText: '绕行中 ↗' },
    ],
  },
  {
    id: 'deep-space-stars',
    title: '极夜观星 · 深空视角',
    meta: '全轨道',
    icon: 'stars',
    camera: { lat: 18.0, lon: -38.0, distance: 3.15 },
    heroValue: '428.6',
    heroUnit: 'k字',
    heroDelta: '全地球全景视图',
    heroDeltaPositive: true,
    subtitle: '观测珊瑚红大气边缘辉光、星空背景与全球作品连线全貌',
    timelineSeries: [32, 34, 38, 41, 45, 48, 52, 56, 61, 64, 68, 72, 74, 78, 81, 83, 86, 89, 91, 93, 94, 96, 97, 99],
    pinnedArcId: 'arc-aurora-sunset',
    focusedNodeIds: ['aurora-station', 'star-camp', 'work-obsidian-shader', 'work-color-pipeline'],
    highlightedArcIds: ['arc-aurora-sunset', 'arc-winter-aurora', 'arc-color-aurora', 'arc-obsidian-color', 'arc-star-winter'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { landscapes: 4, works: 3, routes: 5 },
    shockMetrics: [
      { label: '轨道半径', value: '3.15 R⊕', tone: 'coral' },
      { label: '背景星点', value: '1,400 颗', tone: 'neutral' },
      { label: '大气散射', value: 'Fresnel 3.4', tone: 'coral' },
    ],
    coverageBars: [
      { label: '极光观测穹顶', percent: 86, tone: 'coral' },
      { label: '南半球星点营地', percent: 78, tone: 'coral' },
      { label: '跨半球主干连线', percent: 92, tone: 'coral' },
    ],
    relatedNodeIds: ['aurora-station', 'star-camp', 'work-obsidian-shader', 'work-color-pipeline'],
    callouts: [
      { nodeId: 'aurora-station', kind: 'focus', label: '极光观测站', subtitle: '北纬 64.1° 极夜穹顶', badgeText: '深空' },
      { nodeId: 'star-camp', kind: 'focus', label: '星空营地', subtitle: '阿塔卡马南半球视野', badgeText: '天体锚点' },
    ],
  },
  {
    id: 'year-2026-pulse',
    title: '年度脉络 · 2026 切片',
    meta: '148 切片',
    icon: 'pulse',
    camera: { lat: 24.0, lon: 108.0, distance: 2.1 },
    heroValue: '148',
    heroUnit: '篇切片',
    heroDelta: '+42% 年度跃迁',
    heroDeltaPositive: true,
    subtitle: '聚焦 2026 年高频迭代节点与最新沉淀的思想切片',
    timelineSeries: [18, 20, 22, 24, 27, 30, 34, 38, 44, 50, 56, 62, 68, 74, 79, 83, 87, 90, 93, 95, 97, 98, 99, 100],
    pinnedArcId: 'arc-feishu-weaver',
    focusedNodeIds: ['work-story-weaver', 'rainforest-canopy', 'home-cabin', 'work-ai-writer', 'work-telemetry-hud'],
    highlightedArcIds: ['arc-feishu-weaver', 'arc-weaver-home', 'arc-archive-rainforest', 'arc-mdx-ai'],
    isolatedNodeIds: [],
    reroutedArcIds: [],
    layerDeltas: { works: 4, routes: 4, notes: 46 },
    shockMetrics: [
      { label: '近三月新增', value: '+38 篇', tone: 'coral' },
      { label: '外部同步源', value: 'X + 飞书', tone: 'neutral' },
      { label: '归档完整度', value: '96.5%', tone: 'coral' },
    ],
    coverageBars: [
      { label: '2026 Q4 活跃度', percent: 97, tone: 'coral' },
      { label: '随笔转长文比例', percent: 68, tone: 'coral' },
      { label: '多模态内容占比', percent: 79, tone: 'coral' },
    ],
    relatedNodeIds: ['work-story-weaver', 'rainforest-canopy', 'work-telemetry-hud', 'work-ai-writer', 'home-cabin'],
    callouts: [
      { nodeId: 'work-story-weaver', kind: 'focus', label: '叙事切片编织器', subtitle: '148 篇年度脉冲汇流', badgeText: '2026' },
      { nodeId: 'rainforest-canopy', kind: 'focus', label: '雨林秘境', subtitle: '灵感语料生长核心', badgeText: '3.8 篇/日' },
    ],
  },
];

export const SCENARIO_BY_ID = new Map<string, FocusScenario>(
  FOCUS_SCENARIOS.map((s) => [s.id, s]),
);

export interface LayerVisibility {
  landscapes: boolean;
  works: boolean;
  routes: boolean;
  notes: boolean;
}

export interface ComputedTelemetry {
  heroValue: string;
  heroUnit: string;
  heroDelta: string | null;
  heroDeltaPositive: boolean;
  subtitle: string;
  activeScenarioCount: number;
  timelineSeries: number[];
  baselineSeries: number[] | null;
  detourSummary: string | null;
  pinnedArc: AtlasArc;
  layerDeltas: {
    landscapes: number;
    works: number;
    routes: number;
    notes: number;
  };
  shockMetrics: FocusScenario['shockMetrics'];
  coverageBars: FocusScenario['coverageBars'];
  relatedNodeIds: string[];
  isolatedNodeIds: Set<string>;
  severedArcIds: Set<string>;
  reroutedArcIds: Set<string>;
  highlightedArcIds: Set<string>;
  focusedNodeIds: Set<string>;
  callouts: SpatialCalloutSpec[];
}

export function getBaseGlobalTelemetry(locale: AtlasLocale) {
  return locale === 'en' ? BASE_GLOBAL_TELEMETRY_EN : BASE_GLOBAL_TELEMETRY;
}

export function localizeNode(node: AtlasNode, locale: AtlasLocale): AtlasNode {
  if (locale === 'zh') return node;

  const direct = NODE_TRANSLATIONS_EN[node.id];
  if (direct) {
    return {
      ...node,
      ...direct,
    };
  }

  if (node.kind === 'note' && node.id.startsWith('note-')) {
    const idx = Number.parseInt(node.id.slice(5), 10) - 1;
    if (idx >= 0 && idx < NAMED_NOTE_TRANSLATIONS_EN.length) {
      const named = NAMED_NOTE_TRANSLATIONS_EN[idx];
      const anchorNameZh = node.subtitle.replace(/^思想切片 · 锚定 /, '');
      const anchorMatch = ALL_CORE_NODES.find((c) => c.name === anchorNameZh);
      const anchorNameEn = anchorMatch ? NODE_TRANSLATIONS_EN[anchorMatch.id]?.name ?? anchorMatch.name : anchorNameZh;
      const minsMatch = /(\d+)/.exec(node.metricValue);
      const mins = minsMatch ? minsMatch[1] : '3';
      return {
        ...node,
        name: named.name,
        subtitle: `Thought note · anchored at ${anchorNameEn}`,
        categoryLabel: 'Thought Note · Journal',
        summary: named.summary,
        tags: ['Note', anchorNameEn, 'Reflection'],
        metricLabel: 'Read time',
        metricValue: `${mins} min`,
      };
    }

    const sepIdx = node.name.indexOf(' · 灵感片段 #');
    const anchorNameZh = sepIdx >= 0 ? node.name.slice(0, sepIdx) : node.name;
    const hashSuffix = sepIdx >= 0 ? node.name.slice(sepIdx + ' · 灵感片段 '.length) : `#${idx + 1}`;
    const anchorMatch = ALL_CORE_NODES.find((c) => c.name === anchorNameZh);
    const anchorNameEn = anchorMatch ? NODE_TRANSLATIONS_EN[anchorMatch.id]?.name ?? anchorMatch.name : anchorNameZh;
    const wordsNum = 420 + (idx % 9) * 140;
    return {
      ...node,
      name: `${anchorNameEn} · Spark ${hashSuffix}`,
      subtitle: `Regional spark · around ${anchorNameEn}`,
      categoryLabel: 'Thought Note · Stardust',
      summary: `Everyday thoughts and technical memos orbiting "${anchorNameEn}", ready to mature into full essays or project timelines.`,
      tags: ['Stardust', anchorNameEn],
      metricLabel: 'Word volume',
      metricValue: `${wordsNum} words`,
    };
  }

  return node;
}

export function getLocalizedNodes(locale: AtlasLocale): AtlasNode[] {
  if (locale === 'zh') return ALL_NODES;
  return ALL_NODES.map((n) => localizeNode(n, 'en'));
}

export function localizeArc(arc: AtlasArc, locale: AtlasLocale): AtlasArc {
  if (locale === 'zh') return arc;
  const from = NODE_BY_ID.get(arc.fromId);
  const to = NODE_BY_ID.get(arc.toId);
  const fromName = from ? localizeNode(from, 'en').name : arc.fromId;
  const toName = to ? localizeNode(to, 'en').name : arc.toId;
  const countMatch = /(\d+)/.exec(arc.readLabel);
  const count = countMatch ? countMatch[1] : '1';
  return {
    ...arc,
    label: arc.kind === 'feeder' ? `${fromName} · Feeder → ${toName}` : `${fromName} → ${toName}`,
    readLabel: arc.kind === 'feeder' ? `${count} refs` : `${count} linked`,
  };
}

export function getLocalizedPrimaryArcs(locale: AtlasLocale): AtlasArc[] {
  if (locale === 'zh') return PRIMARY_ARCS;
  return PRIMARY_ARCS.map((a) => localizeArc(a, 'en'));
}

export function localizeScenario(scenario: FocusScenario, locale: AtlasLocale): FocusScenario {
  if (locale === 'zh') return scenario;
  const tr = SCENARIO_TRANSLATIONS_EN[scenario.id];
  if (!tr) return scenario;
  return {
    ...scenario,
    ...tr,
  };
}

export function getLocalizedScenarios(locale: AtlasLocale): FocusScenario[] {
  if (locale === 'zh') return FOCUS_SCENARIOS;
  return FOCUS_SCENARIOS.map((s) => localizeScenario(s, 'en'));
}

export function computeAtlasState(
  activeScenarioOrList: FocusScenario | readonly FocusScenario[] | null,
  manualIsolatedIds: ReadonlySet<string>,
  manualRestoredIds: ReadonlySet<string> = new Set(),
  locale: AtlasLocale = 'zh',
  manualSeveredArcIds: ReadonlySet<string> = new Set(),
  manualRestoredArcIds: ReadonlySet<string> = new Set(),
): ComputedTelemetry {
  const isEn = locale === 'en';
  const baseTel = getBaseGlobalTelemetry(locale);
  const scenarios: readonly FocusScenario[] = !activeScenarioOrList
    ? []
    : Array.isArray(activeScenarioOrList)
      ? activeScenarioOrList
      : [activeScenarioOrList as FocusScenario];
  const localizedScenarios = scenarios.map((s) => localizeScenario(s, locale));
  const primaryRaw = scenarios.length > 0 ? scenarios[scenarios.length - 1] : null;
  const primaryLoc = localizedScenarios.length > 0 ? localizedScenarios[localizedScenarios.length - 1] : null;

  const scenarioIsolatedSet = new Set<string>();
  const highlightedArcIds = new Set<string>();
  const focusedNodeIds = new Set<string>();
  const reroutedArcIds = new Set<string>();

  for (const sc of scenarios) {
    for (const id of sc.isolatedNodeIds) scenarioIsolatedSet.add(id);
    for (const id of sc.highlightedArcIds) highlightedArcIds.add(id);
    for (const id of sc.focusedNodeIds) focusedNodeIds.add(id);
    for (const id of sc.reroutedArcIds) reroutedArcIds.add(id);
  }

  const isolatedNodeIds = new Set<string>();
  for (const id of manualIsolatedIds) {
    if (!manualRestoredIds.has(id)) {
      isolatedNodeIds.add(id);
    }
  }
  for (const id of scenarioIsolatedSet) {
    if (!manualRestoredIds.has(id)) {
      isolatedNodeIds.add(id);
    }
  }

  const severedArcIds = new Set<string>();
  for (const arc of ALL_ARCS) {
    const autoSevered = isolatedNodeIds.has(arc.fromId) || isolatedNodeIds.has(arc.toId);
    const manuallySevered = manualSeveredArcIds.has(arc.id);
    const manuallyRestored = manualRestoredArcIds.has(arc.id);
    if ((autoSevered || manuallySevered) && !manuallyRestored) {
      severedArcIds.add(arc.id);
      if (arc.bypassToId && !isolatedNodeIds.has(arc.bypassToId)) {
        reroutedArcIds.add(arc.id);
      }
    }
  }

  const extraManualIds = [...manualIsolatedIds].filter((id) => !scenarioIsolatedSet.has(id));
  const restoredScenarioIds = [...scenarioIsolatedSet].filter((id) => manualRestoredIds.has(id));

  let heroValue = primaryLoc ? primaryLoc.heroValue : baseTel.heroValue;
  let heroUnit = primaryLoc ? primaryLoc.heroUnit : baseTel.heroUnit;
  let heroDelta = primaryLoc ? primaryLoc.heroDelta : null;
  let heroDeltaPositive = primaryRaw ? primaryRaw.heroDeltaPositive : true;
  let subtitle = primaryLoc ? primaryLoc.subtitle : baseTel.subtitle;

  if (localizedScenarios.length >= 2) {
    heroDelta = isEn
      ? `${localizedScenarios.length} views stacked · ${highlightedArcIds.size} corridors`
      : `${localizedScenarios.length} 视角叠加 · ${highlightedArcIds.size} 条航路`;
    heroDeltaPositive = isolatedNodeIds.size === 0 && manualSeveredArcIds.size === 0;
    subtitle = localizedScenarios
      .map((s) => s.title.split(' · ')[0])
      .join(' + ');
    const wordScenarios = scenarios.filter((s) => s.heroUnit === 'k字');
    if (wordScenarios.length > 0 && primaryRaw?.heroUnit === 'k字') {
      const avgWords =
        wordScenarios.reduce((sum, s) => sum + (Number.parseFloat(s.heroValue) || 0), 0) /
        wordScenarios.length;
      const clamped = Math.min(428.6, Math.max(24, avgWords + (wordScenarios.length - 1) * 14.2));
      heroValue = clamped.toFixed(1);
    }
  }

  if ((extraManualIds.length > 0 || manualSeveredArcIds.size > 0) && scenarios.length === 0) {
    const isolatedWords = extraManualIds.reduce((sum, id) => {
      const node = NODE_BY_ID.get(id);
      return sum + (node ? node.wordCountK : 0);
    }, 0);
    const routePenalty = manualSeveredArcIds.size * 4.8;
    const remaining = Math.max(42, 428.6 - isolatedWords - routePenalty);
    heroValue = remaining.toFixed(1);
    heroUnit = isEn ? 'k words' : 'k字';
    if (extraManualIds.length > 0 && manualSeveredArcIds.size > 0) {
      heroDelta = isEn
        ? `−${isolatedWords.toFixed(1)}k · ${manualSeveredArcIds.size} routes blocked`
        : `−${isolatedWords.toFixed(1)}k · ${manualSeveredArcIds.size} 条航路隔离`;
      subtitle = isEn
        ? `${extraManualIds.length} nodes & ${manualSeveredArcIds.size} routes privately isolated`
        : `已手动隔离 ${extraManualIds.length} 处节点与 ${manualSeveredArcIds.size} 条航路`;
    } else if (manualSeveredArcIds.size > 0) {
      heroDelta = isEn
        ? `−${manualSeveredArcIds.size} route${manualSeveredArcIds.size > 1 ? 's' : ''} blocked`
        : `−${manualSeveredArcIds.size} 条航路已隔离`;
      subtitle = isEn
        ? `Manually blocked ${manualSeveredArcIds.size} corridor${manualSeveredArcIds.size > 1 ? 's' : ''} · ${reroutedArcIds.size} detours active`
        : `已手动隔离 ${manualSeveredArcIds.size} 条公开航路 · ${reroutedArcIds.size} 条已自动绕行`;
    } else {
      heroDelta = isEn ? `−${isolatedWords.toFixed(1)}k isolated` : `−${isolatedWords.toFixed(1)}k 私有隔离`;
      subtitle = isEn
        ? `Manually isolated ${extraManualIds.length} nodes · ${severedArcIds.size} linked arcs downgraded`
        : `已手动隔离 ${extraManualIds.length} 处节点 · ${severedArcIds.size} 条关联航路已降级`;
    }
    heroDeltaPositive = false;
  } else if (
    (extraManualIds.length > 0 || restoredScenarioIds.length > 0 || manualSeveredArcIds.size > 0) &&
    primaryRaw &&
    primaryLoc
  ) {
    const numeric = Number.parseFloat(heroValue);
    if (Number.isFinite(numeric) && primaryRaw.heroUnit === 'k字') {
      const extraWords = extraManualIds.reduce(
        (sum, id) => sum + (NODE_BY_ID.get(id)?.wordCountK ?? 0),
        0,
      );
      const restoredWords = restoredScenarioIds.reduce(
        (sum, id) => sum + (NODE_BY_ID.get(id)?.wordCountK ?? 0),
        0,
      );
      const routePenalty = manualSeveredArcIds.size * 4.8;
      const netWords = Math.min(428.6, Math.max(24, numeric - extraWords - routePenalty + restoredWords));
      heroValue = netWords.toFixed(1);
      if (
        localizedScenarios.length === 1 &&
        isolatedNodeIds.size === 0 &&
        manualSeveredArcIds.size === 0 &&
        scenarioIsolatedSet.size > 0
      ) {
        heroDelta = isEn ? 'All isolated nodes restored public' : '所有隔离节点已恢复公开';
        heroDeltaPositive = true;
      } else if (
        localizedScenarios.length === 1 &&
        restoredWords > 0 &&
        extraWords === 0 &&
        manualSeveredArcIds.size === 0
      ) {
        heroDelta = isEn
          ? `${restoredScenarioIds.length} restored · ${isolatedNodeIds.size} still sealed`
          : `已恢复 ${restoredScenarioIds.length} 处 · 仍隔离 ${isolatedNodeIds.size} 处`;
        heroDeltaPositive = false;
      } else if (localizedScenarios.length === 1) {
        heroDelta = isEn
          ? `${primaryLoc.heroDelta} · extra −${(extraWords + routePenalty).toFixed(1)}k`
          : `${primaryLoc.heroDelta} · 额外 −${(extraWords + routePenalty).toFixed(1)}k`;
        heroDeltaPositive = false;
      }
    }
  }

  const extraLandscapes = extraManualIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'landscape',
  ).length;
  const extraWorks = extraManualIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'work',
  ).length;
  const extraNotes = extraManualIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'note',
  ).length;

  const restoredLandscapes = restoredScenarioIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'landscape',
  ).length;
  const restoredWorks = restoredScenarioIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'work',
  ).length;
  const restoredNotes = restoredScenarioIds.filter(
    (id) => NODE_BY_ID.get(id)?.kind === 'note',
  ).length;

  const extraPrimarySevered = extraManualIds.length > 0
    ? PRIMARY_ARCS.filter(
        (a) =>
          (extraManualIds.includes(a.fromId) || extraManualIds.includes(a.toId)) &&
          !(scenarioIsolatedSet.has(a.fromId) || scenarioIsolatedSet.has(a.toId)),
      ).length
    : 0;

  const manualRouteDelta = PRIMARY_ARCS.reduce((acc, a) => {
    const autoSevered = isolatedNodeIds.has(a.fromId) || isolatedNodeIds.has(a.toId);
    if (manualSeveredArcIds.has(a.id) && !autoSevered) return acc - 1;
    if (manualRestoredArcIds.has(a.id) && autoSevered) return acc + 1;
    return acc;
  }, 0);

  const restoredPrimarySevered = restoredScenarioIds.length > 0
    ? PRIMARY_ARCS.filter(
        (a) =>
          (restoredScenarioIds.includes(a.fromId) || restoredScenarioIds.includes(a.toId)) &&
          !isolatedNodeIds.has(a.fromId) &&
          !isolatedNodeIds.has(a.toId),
      ).length
    : 0;

  const summedScenarioDeltas = scenarios.reduce(
    (acc, sc) => ({
      landscapes: acc.landscapes + (sc.layerDeltas.landscapes ?? 0),
      works: acc.works + (sc.layerDeltas.works ?? 0),
      routes: acc.routes + (sc.layerDeltas.routes ?? 0),
      notes: acc.notes + (sc.layerDeltas.notes ?? 0),
    }),
    { landscapes: 0, works: 0, routes: 0, notes: 0 },
  );

  const layerDeltas = {
    landscapes: summedScenarioDeltas.landscapes - extraLandscapes + restoredLandscapes,
    works: summedScenarioDeltas.works - extraWorks + restoredWorks,
    routes: summedScenarioDeltas.routes - extraPrimarySevered + restoredPrimarySevered + manualRouteDelta,
    notes:
      summedScenarioDeltas.notes -
      extraNotes -
      extraLandscapes * 4 -
      extraWorks * 2 +
      restoredNotes +
      restoredLandscapes * 4 +
      restoredWorks * 2,
  };

  const seenCalloutIds = new Set<string>();
  const callouts: SpatialCalloutSpec[] = [];
  for (const scLoc of localizedScenarios) {
    for (const c of scLoc.callouts) {
      if (c.kind === 'isolated' && manualRestoredIds.has(c.nodeId)) continue;
      if (seenCalloutIds.has(c.nodeId)) continue;
      seenCalloutIds.add(c.nodeId);
      callouts.push({ ...c });
    }
  }

  for (const id of extraManualIds) {
    if (seenCalloutIds.has(id)) continue;
    const rawNode = NODE_BY_ID.get(id);
    if (!rawNode) continue;
    const node = localizeNode(rawNode, locale);
    seenCalloutIds.add(id);
    callouts.push({
      nodeId: id,
      kind: 'isolated',
      label: node.name,
      subtitle: isEn ? 'Switched to private isolation' : '已切换私有隔离态',
      badgeText: isEn ? '⊘ Private' : '⊘ 私有隔离',
    });
  }

  const trimmedCallouts = callouts.slice(0, 5);

  const rawPinnedArc =
    ARC_BY_ID.get(primaryRaw?.pinnedArcId ?? BASE_GLOBAL_TELEMETRY.pinnedArcId) ??
    PRIMARY_ARCS[0];
  const pinnedArc = localizeArc(rawPinnedArc, locale);

  const detourSummary = primaryLoc?.detourSummary
    ?? (isolatedNodeIds.size > 0 || manualSeveredArcIds.size > 0
      ? isEn
        ? `Rerouted via ${reroutedArcIds.size} open corridors`
        : `已自动绕行 ${reroutedArcIds.size} 条公开走廊`
      : null);

  let timelineSeries = BASE_TIMELINE_SERIES;
  if (scenarios.length === 1) {
    timelineSeries = scenarios[0].timelineSeries;
  } else if (scenarios.length >= 2) {
    timelineSeries = BASE_TIMELINE_SERIES.map((_, idx) => {
      const avg =
        scenarios.reduce((sum, sc) => sum + (sc.timelineSeries[idx] ?? 50), 0) / scenarios.length;
      return Math.round(avg);
    });
  }

  const baselineSeries =
    scenarios.find((s) => s.baselineSeries)?.baselineSeries ??
    (isolatedNodeIds.size > 0 || manualSeveredArcIds.size > 0 ? BASE_TIMELINE_SERIES : null);

  let shockMetrics: FocusScenario['shockMetrics'] = [];
  if (localizedScenarios.length === 1) {
    shockMetrics = localizedScenarios[0].shockMetrics;
  } else if (localizedScenarios.length >= 2) {
    const first = localizedScenarios[0].shockMetrics[0];
    const second = localizedScenarios[localizedScenarios.length - 1].shockMetrics[1]
      ?? localizedScenarios[localizedScenarios.length - 1].shockMetrics[0];
    const stackedThird = isolatedNodeIds.size > 0
      ? {
          label: isEn ? 'Sealed / detours' : '隔离与绕行',
          value: `${isolatedNodeIds.size} / ${reroutedArcIds.size}`,
          tone: 'coral' as const,
        }
      : {
          label: isEn ? 'Active links' : '激活通道',
          value: `${highlightedArcIds.size}`,
          tone: 'coral' as const,
        };
    shockMetrics = [first, second, stackedThird].filter(Boolean);
  }

  let coverageBars: FocusScenario['coverageBars'] = [];
  if (localizedScenarios.length === 1) {
    coverageBars = localizedScenarios[0].coverageBars;
  } else if (localizedScenarios.length >= 2) {
    const mergedBars: FocusScenario['coverageBars'] = [];
    const seenLabels = new Set<string>();
    for (let i = localizedScenarios.length - 1; i >= 0; i--) {
      for (const bar of localizedScenarios[i].coverageBars) {
        if (!seenLabels.has(bar.label)) {
          seenLabels.add(bar.label);
          mergedBars.push(bar);
        }
        if (mergedBars.length >= 3) break;
      }
      if (mergedBars.length >= 3) break;
    }
    coverageBars = mergedBars;
  }

  const relatedSet = new Set<string>();
  for (let i = scenarios.length - 1; i >= 0; i--) {
    for (const id of scenarios[i].relatedNodeIds) {
      relatedSet.add(id);
    }
  }
  for (const id of isolatedNodeIds) {
    relatedSet.add(id);
  }
  const relatedNodeIds = [...relatedSet].slice(0, 5);

  return {
    heroValue,
    heroUnit,
    heroDelta,
    heroDeltaPositive,
    subtitle,
    activeScenarioCount: scenarios.length,
    timelineSeries,
    baselineSeries,
    detourSummary,
    pinnedArc,
    layerDeltas,
    shockMetrics,
    coverageBars,
    relatedNodeIds,
    isolatedNodeIds,
    severedArcIds,
    reroutedArcIds,
    highlightedArcIds,
    focusedNodeIds,
    callouts: trimmedCallouts,
  };
}
