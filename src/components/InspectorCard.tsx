import React, { useId, useMemo, useRef } from 'react';
import {
  ALL_ARCS,
  type AtlasArc,
  type AtlasNode,
  localizeArc,
  localizeNode,
  NODE_BY_ID,
  PRIMARY_ARCS,
  TIMELINE_LABELS,
} from '../data/evermeAtlasData';
import { opticalGlassManager } from '../glass/opticalGlassManager';
import { buildOceanCorridorCurve } from '../globe/oceanCorridors';
import {
  extractVectorMiniMap,
  extractVectorRouteMiniMap,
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
  node: AtlasNode | null;
  arc: AtlasArc | null;
  vectorEarth: VectorEarthData | null;
  isIsolated: boolean;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onClose: () => void;
  onToggleIsolate: (nodeId: string) => void;
  onToggleIsolateArc: (arcId: string) => void;
  onFlyToNode: (node: AtlasNode) => void;
  onFlyToArc: (arc: AtlasArc) => void;
}

const SORTED_PRIMARY_ARC_IDS = [...PRIMARY_ARCS]
  .sort((a, b) => b.distanceKm - a.distanceKm)
  .map((a) => a.id);

function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${ns} · ${Math.abs(lon).toFixed(1)}°${ew}`;
}

function projectPointToMiniMap(
  lat: number,
  lon: number,
  centerLat: number,
  centerLon: number,
  spanLat: number,
  spanLon: number,
): { x: number; y: number } {
  const dLon = ((((lon - centerLon + 540) % 360) + 360) % 360) - 180;
  return {
    x: 50 + (dLon / Math.max(1, spanLon)) * 100,
    y: 33 - ((lat - centerLat) / Math.max(1, spanLat)) * 66,
  };
}

export function InspectorCard({
  node,
  arc,
  vectorEarth,
  isIsolated,
  locale,
  accentTheme,
  onClose,
  onToggleIsolate,
  onToggleIsolateArc,
  onFlyToNode,
  onFlyToArc,
}: InspectorCardProps): React.ReactElement | null {
  const uid = useId().replace(/:/g, '');
  const cardGlassRef = useRef<OpticalGlassSurfaceHandle | null>(null);
  const copy = UI_COPY[locale];

  const isRouteMode = Boolean(arc && !node);
  const localizedNode = useMemo(() => (node ? localizeNode(node, locale) : null), [node, locale]);
  const localizedArc = useMemo(() => (arc ? localizeArc(arc, locale) : null), [arc, locale]);

  const routeEndpoints = useMemo(() => {
    if (!arc) return null;
    const rawFrom = NODE_BY_ID.get(arc.fromId);
    const rawTo = NODE_BY_ID.get(arc.toId);
    if (!rawFrom || !rawTo) return null;
    return {
      from: localizeNode(rawFrom, locale),
      to: localizeNode(rawTo, locale),
    };
  }, [arc, locale]);

  const miniMap = useMemo(() => {
    if (isRouteMode && routeEndpoints) {
      return extractVectorRouteMiniMap(
        vectorEarth,
        routeEndpoints.from.lat,
        routeEndpoints.from.lon,
        routeEndpoints.to.lat,
        routeEndpoints.to.lon,
      );
    }
    if (node) {
      return extractVectorMiniMap(vectorEarth, node.lat, node.lon, 15);
    }
    return { landPath: '', coastPath: '', riversPath: '', centerLat: 0, centerLon: 0, spanLat: 30, spanLon: 42 };
  }, [isRouteMode, routeEndpoints, vectorEarth, node]);

  // Project true ocean-routed corridor segments onto the 100 x 66 SVG mini-map
  const localArcs = useMemo(() => {
    if (isRouteMode && arc && routeEndpoints) {
      const { points } = buildOceanCorridorCurve(
        routeEndpoints.from.lat,
        routeEndpoints.from.lon,
        routeEndpoints.to.lat,
        routeEndpoints.to.lon,
        0,
        36,
        arc.kind === 'primary',
      );
      let d = '';
      for (let i = 0; i < points.length; i += 1) {
        const p = points[i].clone().normalize();
        const lat = 90 - (Math.acos(Math.max(-1, Math.min(1, p.y))) * 180) / Math.PI;
        const phi = Math.atan2(p.z, -p.x);
        let lon = (phi / (Math.PI * 2)) * 360 - 180;
        lon = ((((lon + 180) % 360) + 360) % 360) - 180;
        const pt = projectPointToMiniMap(
          lat,
          lon,
          miniMap.centerLat,
          miniMap.centerLon,
          miniMap.spanLat,
          miniMap.spanLon,
        );
        d += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
      return [{ id: arc.id, kind: arc.kind, d }];
    }

    if (!node) return [];
    return ALL_ARCS.filter((a) => a.fromId === node.id || a.toId === node.id)
      .slice(0, 7)
      .map((itemArc) => {
        const otherId = itemArc.fromId === node.id ? itemArc.toId : itemArc.fromId;
        const other = NODE_BY_ID.get(otherId);
        if (!other) return null;

        const { points } = buildOceanCorridorCurve(
          node.lat,
          node.lon,
          other.lat,
          other.lon,
          0,
          28,
          itemArc.kind === 'primary',
        );

        let d = '';
        for (let i = 0; i < points.length; i += 1) {
          const p = points[i].clone().normalize();
          const lat = 90 - (Math.acos(Math.max(-1, Math.min(1, p.y))) * 180) / Math.PI;
          const phi = Math.atan2(p.z, -p.x);
          let lon = (phi / (Math.PI * 2)) * 360 - 180;
          lon = ((((lon + 180) % 360) + 360) % 360) - 180;
          const pt = projectPointToMiniMap(lat, lon, node.lat, node.lon, miniMap.spanLat, miniMap.spanLon);
          d += `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
        }

        return {
          id: itemArc.id,
          kind: itemArc.kind,
          d,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [isRouteMode, arc, routeEndpoints, node, miniMap]);

  const routeMarkers = useMemo(() => {
    if (!isRouteMode || !routeEndpoints) return null;
    return {
      from: projectPointToMiniMap(
        routeEndpoints.from.lat,
        routeEndpoints.from.lon,
        miniMap.centerLat,
        miniMap.centerLon,
        miniMap.spanLat,
        miniMap.spanLon,
      ),
      to: projectPointToMiniMap(
        routeEndpoints.to.lat,
        routeEndpoints.to.lon,
        miniMap.centerLat,
        miniMap.centerLon,
        miniMap.spanLat,
        miniMap.spanLon,
      ),
    };
  }, [isRouteMode, routeEndpoints, miniMap]);

  if (!node && !arc) return null;

  const activeSeries = (isRouteMode ? arc?.monthlyActivity : node?.monthlyActivity) ?? [];
  const peakActivity = activeSeries.length > 0 ? Math.max(...activeSeries) : 0;

  const triggerToggleRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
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
    if (isRouteMode && arc) {
      onToggleIsolateArc(arc.id);
    } else if (node) {
      onToggleIsolate(node.id);
    }
    cardGlassRef.current?.triggerWave({
      originX,
      originY,
      mode: 'state-flip',
      tone: nextTone,
      intensity: 1.48,
      durationMs: 700,
      refractBlur: true,
    });
    opticalGlassManager.triggerSympatheticWave(nextTone, {
      excludeKeys: ['inspector'],
      delayMs: 42,
      intensity: 0.92,
    });
  };

  let routeRankMain = 'top 10%';
  let routeRankSub: string = copy.routeRankLabel;
  let routeLinksCount = '12';
  if (isRouteMode && arc) {
    const rankIdx = SORTED_PRIMARY_ARC_IDS.indexOf(arc.id);
    const total = SORTED_PRIMARY_ARC_IDS.length;
    const rank = rankIdx >= 0 ? rankIdx + 1 : total;
    const pct = Math.max(3, Math.round((rank / Math.max(1, total)) * 100));
    routeRankMain = locale === 'en' ? `top ${pct}%` : `前 ${pct}%`;
    routeRankSub = `${copy.routeRankLabel} · #${rank}/${total}`;
    const match = /(\d+)/.exec(arc.readLabel);
    routeLinksCount = match ? match[1] : '8';
  }

  const kindLabel = node
    ? node.kind === 'landscape'
      ? copy.kindLandscape
      : node.kind === 'work'
        ? copy.kindWork
        : copy.kindNote
    : copy.routeKind;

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

              {isRouteMode && routeMarkers ? (
                <>
                  <circle cx={routeMarkers.from.x} cy={routeMarkers.from.y} r="7.5" fill={`url(#node-halo-${uid})`} />
                  <circle
                    cx={routeMarkers.from.x}
                    cy={routeMarkers.from.y}
                    r="2.0"
                    fill={isIsolated ? '#eef1f6' : '#f8fbff'}
                  />
                  <circle cx={routeMarkers.to.x} cy={routeMarkers.to.y} r="7.5" fill={`url(#node-halo-${uid})`} />
                  <circle
                    cx={routeMarkers.to.x}
                    cy={routeMarkers.to.y}
                    r="2.0"
                    fill={isIsolated ? '#eef1f6' : '#f8fbff'}
                  />
                </>
              ) : (
                <>
                  <circle cx="50" cy="33" r="8.5" fill={`url(#node-halo-${uid})`} />
                  <circle
                    cx="50"
                    cy="33"
                    r="2.0"
                    fill={isIsolated ? '#eef1f6' : '#f8fbff'}
                  />
                </>
              )}
            </svg>

            <div className="maritime-minimap-scrim">
              <div className="minimap-tile-row">
                <span className="minimap-tile">{kindLabel}</span>
                <span className="minimap-tile minimap-tile--muted">
                  {isRouteMode && routeEndpoints
                    ? `${routeEndpoints.from.code} → ${routeEndpoints.to.code}`
                    : node?.code}
                </span>
              </div>
              <span className="minimap-tile minimap-tile--muted">
                {isRouteMode && arc
                  ? `${arc.distanceKm.toLocaleString()} km`
                  : node
                    ? formatCoords(node.lat, node.lon)
                    : ''}
              </span>
            </div>
          </div>

          <div className="maritime-popup-content">
            <div>
              <h2 className="inspector-title">
                {isRouteMode ? localizedArc?.label : localizedNode?.name}
              </h2>
              <div className="inspector-meta-line">
                <span
                  className={`inspector-meta-status ${
                    isIsolated ? 'inspector-meta-status--isolated' : ''
                  }`}
                >
                  {isRouteMode
                    ? isIsolated
                      ? copy.routeStatusBlocked
                      : copy.routeStatusOpen
                    : isIsolated
                      ? copy.statusPrivate
                      : copy.statusPublic}
                </span>
                <span>·</span>
                <span>{isRouteMode ? localizedArc?.readLabel : node?.updatedAt}</span>
              </div>
            </div>

            {isRouteMode && arc ? (
              <div className="inspector-metric-strip">
                <div className="inspector-metric-cell">
                  <span className="inspector-metric-val">{arc.distanceKm.toLocaleString()}</span>
                  <span className="inspector-metric-label">{copy.routeLengthLabel}</span>
                </div>
                <div className="inspector-divider-v" />
                <div className="inspector-metric-cell">
                  <span className="inspector-metric-val">{routeLinksCount}</span>
                  <span className="inspector-metric-label">{copy.routeLinksLabel}</span>
                </div>
                <div className="inspector-divider-v" />
                <div className="inspector-metric-cell">
                  <span
                    className={`inspector-metric-val inspector-metric-val--compact ${
                      isIsolated ? '' : 'inspector-metric-val--coral'
                    }`}
                  >
                    {routeRankMain}
                  </span>
                  <span className="inspector-metric-label">{routeRankSub}</span>
                </div>
              </div>
            ) : (
              node &&
              localizedNode && (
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
              )
            )}

            <div>
              <div className="coverage-label-row" style={{ marginBottom: 4 }}>
                <span>{copy.monthlyActivityTitle}</span>
                <span>Peak {peakActivity}</span>
              </div>
              <GlowSparkline
                values={activeSeries}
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
                onClick={triggerToggleRipple}
              >
                {isRouteMode
                  ? isIsolated
                    ? copy.ctaRestoreRoute
                    : copy.ctaBlockRoute
                  : isIsolated
                    ? copy.ctaRestore
                    : copy.ctaIsolate}
              </button>
              <button
                type="button"
                className="cta-icon-pill"
                onClick={() => {
                  if (isRouteMode && arc) {
                    onFlyToArc(arc);
                  } else if (node) {
                    onFlyToNode(node);
                  }
                }}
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
