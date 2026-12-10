import React, { useId, useMemo, useRef } from 'react';
import {
  ALL_ARCS,
  type AtlasNode,
  localizeNode,
  NODE_BY_ID,
  TIMELINE_LABELS,
} from '../data/evermeAtlasData';
import { opticalGlassManager } from '../glass/opticalGlassManager';
import { buildOceanCorridorCurve } from '../globe/oceanCorridors';
import {
  extractVectorMiniMap,
  type VectorEarthData,
} from '../globe/vectorEarthLoader';
import { type AtlasLocale, UI_COPY } from '../i18n/locale';
import type { AccentThemeSpec } from '../theme/accentTheme';
import { GlowSparkline } from './GlowSparkline';
import {
  OpticalGlassSurface,
  type OpticalGlassSurfaceHandle,
} from './OpticalGlassSurface';

interface InspectorCardProps {
  node: AtlasNode;
  vectorEarth: VectorEarthData | null;
  isIsolated: boolean;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onClose: () => void;
  onToggleIsolate: (nodeId: string) => void;
  onFlyToNode: (node: AtlasNode) => void;
}

function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${ns} · ${Math.abs(lon).toFixed(1)}°${ew}`;
}

export function InspectorCard({
  node,
  vectorEarth,
  isIsolated,
  locale,
  accentTheme,
  onClose,
  onToggleIsolate,
  onFlyToNode,
}: InspectorCardProps): React.ReactElement {
  const uid = useId().replace(/:/g, '');
  const cardGlassRef = useRef<OpticalGlassSurfaceHandle | null>(null);
  const copy = UI_COPY[locale];
  const localizedNode = useMemo(() => localizeNode(node, locale), [node, locale]);

  const miniMap = useMemo(
    () => extractVectorMiniMap(vectorEarth, node.lat, node.lon, 15),
    [vectorEarth, node.lat, node.lon],
  );

  // Project true ocean-routed corridor segments onto the 100 x 66 SVG mini-map
  const localArcs = useMemo(() => {
    return ALL_ARCS.filter((a) => a.fromId === node.id || a.toId === node.id)
      .slice(0, 7)
      .map((arc) => {
        const otherId = arc.fromId === node.id ? arc.toId : arc.fromId;
        const other = NODE_BY_ID.get(otherId);
        if (!other) return null;

        const { points } = buildOceanCorridorCurve(
          node.lat,
          node.lon,
          other.lat,
          other.lon,
          0,
          28,
          arc.kind === 'primary',
        );

        let d = '';
        for (let i = 0; i < points.length; i += 1) {
          const p = points[i].clone().normalize();
          const lat = 90 - (Math.acos(Math.max(-1, Math.min(1, p.y))) * 180) / Math.PI;
          const phi = Math.atan2(p.z, -p.x);
          let lon = (phi / (Math.PI * 2)) * 360 - 180;
          lon = ((((lon + 180) % 360) + 360) % 360) - 180;

          const dLon = ((((lon - node.lon + 540) % 360) + 360) % 360) - 180;
          const x = 50 + (dLon / miniMap.spanLon) * 100;
          const y = 33 - ((lat - node.lat) / miniMap.spanLat) * 66;
          d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
        }

        return {
          id: arc.id,
          kind: arc.kind,
          d,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [node, miniMap]);

  const peakActivity = Math.max(...node.monthlyActivity);
  const kindLabel =
    node.kind === 'landscape'
      ? copy.kindLandscape
      : node.kind === 'work'
        ? copy.kindWork
        : copy.kindNote;

  return (
    <aside className="inspector-card-shell" aria-label={copy.inspectorAria}>
      <OpticalGlassSurface
        ref={cardGlassRef}
        radius={24}
        tone={isIsolated ? 'silver' : 'coral'}
        surfaceKey="inspector"
        enterWave
        clickRefract
      >
        <div className="inspector-card-scroll">
          <div className="maritime-minimap">
            <button
              type="button"
              className="minimap-close-btn"
              onClick={onClose}
              aria-label={copy.inspectorCloseAria}
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" strokeLinecap="round" />
              </svg>
            </button>

            <svg width="100%" height="100%" viewBox="0 0 100 66" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id={`land-fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1f232c" stopOpacity="1" />
                  <stop offset="65%" stopColor="#1f232c" stopOpacity="0.92" />
                  <stop offset="90%" stopColor="#1f232c" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#1f232c" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`node-halo-${uid}`}>
                  <stop offset="0%" stopColor={isIsolated ? '#ffffff' : accentTheme.sheen} stopOpacity="0.95" />
                  <stop offset="42%" stopColor={isIsolated ? '#eef1f6' : accentTheme.ui} stopOpacity="0.45" />
                  <stop offset="100%" stopColor={isIsolated ? '#eef1f6' : accentTheme.ui} stopOpacity="0" />
                </radialGradient>
                <filter id={`route-glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="1.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect width="100" height="66" fill="#0b0c10" />

              {miniMap.landPath && (
                <path d={miniMap.landPath} fill={`url(#land-fade-${uid})`} />
              )}
              {miniMap.riversPath && (
                <path
                  d={miniMap.riversPath}
                  fill="none"
                  stroke="#272c38"
                  strokeWidth="0.36"
                  strokeLinecap="round"
                />
              )}
              {miniMap.coastPath && (
                <path
                  d={miniMap.coastPath}
                  fill="none"
                  stroke="#363c48"
                  strokeWidth="0.48"
                  strokeLinecap="round"
                />
              )}

              {localArcs.map((arc) => (
                <g key={arc.id}>
                  <path
                    d={arc.d}
                    fill="none"
                    stroke="#eef1f6"
                    strokeOpacity={isIsolated ? 0.50 : 0.22}
                    strokeWidth={0.42}
                    strokeDasharray="1.8 1.8"
                    style={{ transition: 'stroke-opacity 560ms var(--ease-out)' }}
                  />
                  <g
                    filter={`url(#route-glow-${uid})`}
                    style={{
                      opacity: isIsolated ? 0 : 1,
                      transition: 'opacity 560ms var(--ease-out)',
                    }}
                  >
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={accentTheme.ui}
                      strokeOpacity={arc.kind === 'primary' ? 0.85 : 0.45}
                      strokeWidth={arc.kind === 'primary' ? 1.15 : 0.65}
                    />
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={accentTheme.sheen}
                      strokeOpacity={0.92}
                      strokeWidth={0.42}
                    />
                  </g>
                </g>
              ))}

              <circle cx="50" cy="33" r="8.5" fill={`url(#node-halo-${uid})`} />
              <circle
                cx="50"
                cy="33"
                r="2.0"
                fill={isIsolated ? '#eef1f6' : '#f8fbff'}
              />
            </svg>

            <div className="maritime-minimap-scrim">
              <div className="minimap-tile-row">
                <span className="minimap-tile">{kindLabel}</span>
                <span className="minimap-tile minimap-tile--muted">{node.code}</span>
              </div>
              <span className="minimap-tile minimap-tile--muted">
                {formatCoords(node.lat, node.lon)}
              </span>
            </div>
          </div>

          <div className="maritime-popup-content">
            <div>
              <h2 className="inspector-title">{localizedNode.name}</h2>
              <div className="inspector-meta-line">
                <span
                  className={`inspector-meta-status ${
                    isIsolated ? 'inspector-meta-status--isolated' : ''
                  }`}
                >
                  {isIsolated ? copy.statusPrivate : copy.statusPublic}
                </span>
                <span>·</span>
                <span>{node.updatedAt}</span>
              </div>
            </div>

            <div className="inspector-metric-strip">
              <div className="inspector-metric-cell">
                <span className="inspector-metric-val">{node.wordCountK.toFixed(1)}k</span>
                <span className="inspector-metric-label">{copy.metricWordScale}</span>
              </div>
              <div className="inspector-divider-v" />
              <div className="inspector-metric-cell">
                <span className="inspector-metric-val">{node.connectionsCount}</span>
                <span className="inspector-metric-label">{copy.metricArcs}</span>
              </div>
              <div className="inspector-divider-v" />
              <div className="inspector-metric-cell">
                <span
                  className={`inspector-metric-val ${
                    isIsolated ? '' : 'inspector-metric-val--coral'
                  }`}
                >
                  {localizedNode.metricValue}
                </span>
                <span className="inspector-metric-label">{localizedNode.metricLabel}</span>
              </div>
            </div>

            <div>
              <div className="coverage-label-row" style={{ marginBottom: 4 }}>
                <span>{copy.monthlyActivityTitle}</span>
                <span>Peak {peakActivity}</span>
              </div>
              <GlowSparkline
                values={node.monthlyActivity}
                width={308}
                height={34}
                tone={isIsolated ? 'alabaster' : 'coral'}
                accentHex={accentTheme.ui}
                sheenHex={accentTheme.sheen}
                accentRgb={accentTheme.uiRgb}
                areaFade
              />
              <div className="sparkline-axis" style={{ marginTop: 2 }}>
                <span>{TIMELINE_LABELS[0]}</span>
                <span>Peak {peakActivity}</span>
                <span>{TIMELINE_LABELS[2]}</span>
              </div>
            </div>

            <div className="inspector-cta-row">
              <button
                type="button"
                className={isIsolated ? 'cta-primary-pill' : 'cta-obsidian-pill'}
                onClick={(e) => {
                  const cardRoot = cardGlassRef.current?.getRootElement();
                  const btnRect = e.currentTarget.getBoundingClientRect();
                  let originX: number | undefined;
                  let originY: number | undefined;
                  if (cardRoot) {
                    const cardRect = cardRoot.getBoundingClientRect();
                    originX =
                      e.clientX > 0
                        ? e.clientX - cardRect.left
                        : btnRect.left - cardRect.left + btnRect.width * 0.5;
                    originY =
                      e.clientY > 0
                        ? e.clientY - cardRect.top
                        : btnRect.top - cardRect.top + btnRect.height * 0.5;
                  }
                  const nextTone = isIsolated ? 'coral' : 'silver';
                  onToggleIsolate(node.id);
                  cardGlassRef.current?.triggerWave({
                    originX,
                    originY,
                    mode: 'state-flip',
                    tone: nextTone,
                    intensity: 1.48,
                    durationMs: 920,
                    refractBlur: true,
                  });
                  opticalGlassManager.triggerSympatheticWave(nextTone, {
                    excludeKeys: ['inspector'],
                    delayMs: 45,
                    intensity: 0.92,
                  });
                }}
              >
                {isIsolated ? copy.ctaRestore : copy.ctaIsolate}
              </button>
              <button
                type="button"
                className="cta-icon-pill"
                onClick={() => onFlyToNode(node)}
                title={copy.ctaFlyTitle}
                aria-label={copy.ctaFlyTitle}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45">
                  <circle cx="8" cy="8" r="5.5" />
                  <circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </OpticalGlassSurface>
    </aside>
  );
}
