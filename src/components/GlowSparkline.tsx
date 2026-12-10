import React, { useId, useMemo, useRef, useState } from 'react';

interface GlowSparklineProps {
  values: number[];
  baselineValues?: number[];
  splitIndex?: number;
  playheadIndex?: number;
  areaFade?: boolean;
  width?: number;
  height?: number;
  tone?: 'coral' | 'silver' | 'alabaster';
  accentHex?: string;
  sheenHex?: string;
  accentRgb?: string;
  interactive?: boolean;
  onHoverSample?: (index: number | null, value: number | null) => void;
  onScrub?: (index: number, value: number) => void;
}

function buildSmoothCurve(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;

  let d = `M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

export function GlowSparkline({
  values,
  baselineValues,
  splitIndex,
  playheadIndex,
  areaFade = false,
  width = 332,
  height = 54,
  tone = 'coral',
  accentHex = '#ff6b6b',
  sheenHex = '#ffa69e',
  accentRgb = '255, 107, 107',
  interactive = false,
  onHoverSample,
  onScrub,
}: GlowSparklineProps): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const draggingRef = useRef(false);

  const effectiveSplit = splitIndex !== undefined ? splitIndex : playheadIndex;
  const isLiveSplit = splitIndex === undefined && playheadIndex !== undefined;

  const { leftPath, rightPath, fullPath, areaPath, splitRightAreaPath, baselinePath, points, pivotIdx } =
    useMemo(() => {
      if (values.length === 0) {
        return {
          leftPath: '',
          rightPath: '',
          fullPath: '',
          areaPath: '',
          splitRightAreaPath: '',
          baselinePath: '',
          points: [] as Array<[number, number]>,
          pivotIdx: 0,
        };
      }

      const combined =
        baselineValues && baselineValues.length > 0 ? [...values, ...baselineValues] : values;
      const min = Math.min(...combined);
      const max = Math.max(...combined);
      const span = Math.max(1, max - min);
      const padX = 8;
      const padY = 8;
      const usableW = width - padX * 2;
      const usableH = height - padY * 2;

      const mapPts = (arr: number[]): Array<[number, number]> =>
        arr.map((val, idx) => {
          const x = padX + (arr.length === 1 ? usableW : (idx / (arr.length - 1)) * usableW);
          const y = padY + usableH - ((val - min) / span) * usableH;
          return [x, y];
        });

      const pts = mapPts(values);
      const basePts = baselineValues && baselineValues.length > 1 ? mapPts(baselineValues) : [];
      const full = buildSmoothCurve(pts);

      const hasSplit =
        effectiveSplit !== undefined && effectiveSplit >= 1 && effectiveSplit < pts.length - 1;
      const pIdx = hasSplit
        ? effectiveSplit!
        : effectiveSplit === 0
          ? 0
          : pts.length - 1;

      const leftPts = effectiveSplit !== undefined && effectiveSplit < pts.length - 1
        ? pts.slice(0, pIdx + 1)
        : pts;
      const rightPts = effectiveSplit !== undefined && effectiveSplit < pts.length - 1
        ? pts.slice(pIdx)
        : [];

      const left = leftPts.length > 1 ? buildSmoothCurve(leftPts) : '';
      const right = rightPts.length > 1 ? buildSmoothCurve(rightPts) : '';

      const last = pts[pts.length - 1];
      const first = pts[0];
      const area = `${full} L ${last[0].toFixed(2)} ${height} L ${first[0].toFixed(2)} ${height} Z`;

      const rightArea =
        !isLiveSplit && rightPts.length > 1
          ? `${right} L ${rightPts[rightPts.length - 1][0].toFixed(2)} ${height} L ${rightPts[0][0].toFixed(2)} ${height} Z`
          : '';

      return {
        leftPath: left,
        rightPath: right,
        fullPath: full,
        areaPath: area,
        splitRightAreaPath: rightArea,
        baselinePath: basePts.length > 0 ? buildSmoothCurve(basePts) : '',
        points: pts,
        pivotIdx: pIdx,
      };
    }, [values, baselineValues, effectiveSplit, isLiveSplit, width, height]);

  const activeIdx = hoverIdx !== null && points[hoverIdx] ? hoverIdx : pivotIdx;
  const activePt = points[activeIdx] ?? [width - 8, height / 2];

  const strokeStart =
    tone === 'alabaster'
      ? 'rgba(238, 241, 246, 0.48)'
      : tone === 'silver'
        ? 'rgba(142, 149, 162, 0.45)'
        : `rgba(${accentRgb}, 0.36)`;
  const strokeMid =
    tone === 'alabaster' ? 'rgba(238, 241, 246, 0.85)' : tone === 'silver' ? '#eef1f6' : accentHex;
  const strokeEnd =
    tone === 'alabaster' ? '#ffffff' : tone === 'silver' ? '#ffffff' : sheenHex;
  const glowColor = tone === 'alabaster' || tone === 'silver' ? '#eef1f6' : accentHex;

  const resolveClosestIndex = (e: React.PointerEvent<SVGSVGElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
    let closest = 0;
    let bestD = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const d = Math.abs(points[i][0] - relX);
      if (d < bestD) {
        bestD = d;
        closest = i;
      }
    }
    return closest;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || points.length === 0) return;
    draggingRef.current = true;
    const closest = resolveClosestIndex(e);
    setHoverIdx(closest);
    onScrub?.(closest, values[closest]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || points.length === 0) return;
    const closest = resolveClosestIndex(e);
    setHoverIdx(closest);
    if (draggingRef.current) {
      onScrub?.(closest, values[closest]);
    } else {
      onHoverSample?.(closest, values[closest]);
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handlePointerLeave = () => {
    if (!interactive) return;
    draggingRef.current = false;
    setHoverIdx(null);
    onHoverSample?.(null, null);
  };

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${width} ${height}`}
      style={{
        display: 'block',
        overflow: 'visible',
        cursor: interactive ? 'pointer' : 'default',
        userSelect: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`stroke-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={strokeStart} />
          <stop offset="68%" stopColor={strokeMid} />
          <stop offset="100%" stopColor={strokeEnd} />
        </linearGradient>
        <linearGradient id={`area-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.16" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`split-area-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#eef1f6" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#eef1f6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`tip-${uid}`}>
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="32%" stopColor={glowColor} stopOpacity="0.72" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
        <filter id={`glow-${uid}`} x="-20%" y="-45%" width="140%" height="190%">
          <feGaussianBlur stdDeviation="2.0" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {areaFade && areaPath && <path d={areaPath} fill={`url(#area-${uid})`} />}

      {splitRightAreaPath && (
        <path d={splitRightAreaPath} fill={`url(#split-area-${uid})`} />
      )}

      {baselinePath && !rightPath && (
        <path
          d={baselinePath}
          fill="none"
          stroke="#eef1f6"
          strokeOpacity="0.30"
          strokeWidth="1.15"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      )}

      {rightPath && (
        <path
          d={rightPath}
          fill="none"
          stroke="#eef1f6"
          strokeOpacity={isLiveSplit ? '0.24' : '0.52'}
          strokeWidth={isLiveSplit ? '1.15' : '1.35'}
          strokeDasharray={isLiveSplit ? undefined : '3 3'}
          strokeLinecap="round"
        />
      )}

      {(rightPath ? leftPath : fullPath) && (
        <path
          d={rightPath ? leftPath : fullPath}
          fill="none"
          stroke={`url(#stroke-${uid})`}
          strokeWidth={interactive ? 1.6 : 1.35}
          strokeLinecap="round"
          filter={`url(#glow-${uid})`}
        />
      )}

      {interactive && hoverIdx !== null && (
        <line
          x1={activePt[0]}
          x2={activePt[0]}
          y1={4}
          y2={height - 4}
          stroke="rgba(238, 241, 246, 0.16)"
          strokeDasharray="2 2"
        />
      )}

      <circle cx={activePt[0]} cy={activePt[1]} r={interactive ? 8.2 : 6.0} fill={`url(#tip-${uid})`} />
      <circle cx={activePt[0]} cy={activePt[1]} r={interactive ? 2.1 : 1.75} fill="#fff8f5" />
    </svg>
  );
}

interface PercentageRailSparklineProps {
  values: number[];
  percent: number;
  playheadProgress?: number;
  width?: number;
  height?: number;
  accentHex?: string;
  sheenHex?: string;
  accentRgb?: string;
}

export function PercentageRailSparkline({
  values,
  percent,
  playheadProgress,
  width = 148,
  height = 22,
  accentHex = '#ff6b6b',
  sheenHex = '#ffa69e',
  accentRgb = '255, 107, 107',
}: PercentageRailSparklineProps): React.ReactElement {
  const uid = useId().replace(/:/g, '');

  const { fullPath, flarePt, railY } = useMemo(() => {
    const padX = 5;
    const rail = height - 6;
    const usableW = width - padX * 2;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = Math.max(1, max - min);

    const pts: Array<[number, number]> = values.map((v, idx) => {
      const x = padX + (values.length === 1 ? usableW : (idx / (values.length - 1)) * usableW);
      // Subtle shallow wave riding cleanly above the bottom rail
      const y = rail - 1 - ((v - min) / span) * 7.5;
      return [x, y];
    });

    const drift = playheadProgress !== undefined ? (playheadProgress - 0.5) * 6 : 0;
    const clampedPct = Math.max(8, Math.min(92, percent + drift));
    const fx = padX + (clampedPct / 100) * usableW;

    return {
      fullPath: buildSmoothCurve(pts),
      flarePt: [fx, rail] as [number, number],
      railY: rail,
    };
  }, [values, percent, playheadProgress, width, height]);

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id={`rail-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={`rgba(${accentRgb}, 0.25)`} />
          <stop offset="100%" stopColor={sheenHex} />
        </linearGradient>
        <radialGradient id={`flare-${uid}`}>
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="35%" stopColor={accentHex} stopOpacity="0.82" />
          <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
        </radialGradient>
      </defs>

      {fullPath && (
        <path
          d={fullPath}
          fill="none"
          stroke="rgba(238, 241, 246, 0.10)"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      )}

      <line
        x1="5"
        y1={railY}
        x2={width - 5}
        y2={railY}
        stroke="#20242d"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      <line
        x1="5"
        y1={railY}
        x2={flarePt[0]}
        y2={railY}
        stroke={`url(#rail-${uid})`}
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      <circle cx={flarePt[0]} cy={flarePt[1]} r="6.8" fill={`url(#flare-${uid})`} />
      <circle cx={flarePt[0]} cy={flarePt[1]} r="1.85" fill="#ffffff" />
    </svg>
  );
}
