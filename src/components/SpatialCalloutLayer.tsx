import React, { useEffect, useMemo, useRef } from 'react';
import {
  type AtlasNode,
  localizeNode,
  NODE_BY_ID,
  type SpatialCalloutSpec,
} from '../data/evermeAtlasData';
import type { EvermeGlobeEngine } from '../globe/EvermeGlobeEngine';
import { type AtlasLocale, UI_COPY } from '../i18n/locale';
import { OpticalGlassSurface } from './OpticalGlassSurface';

interface SpatialCalloutLayerProps {
  engine: EvermeGlobeEngine | null;
  callouts: SpatialCalloutSpec[];
  isolatedNodeIds: ReadonlySet<string>;
  hovered: { node: AtlasNode; x: number; y: number } | null;
  locale: AtlasLocale;
  onSelectNodeId: (nodeId: string) => void;
}

function SpatialPinItem({
  callout,
  isPrimaryIsolated,
  engine,
  locale,
  onSelect,
}: {
  callout: SpatialCalloutSpec;
  isPrimaryIsolated: boolean;
  engine: EvermeGlobeEngine | null;
  locale: AtlasLocale;
  onSelect: (nodeId: string) => void;
}): React.ReactElement | null {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const node = NODE_BY_ID.get(callout.nodeId);
  const copy = UI_COPY[locale];

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !engine || !node) return;

    return engine.registerSpatialPin({
      id: `pin-${callout.nodeId}`,
      lat: node.lat,
      lon: node.lon,
      altitude: 0.008,
      element: el,
    });
  }, [engine, callout.nodeId, node]);

  if (!node) return null;

  if (callout.kind === 'isolated') {
    if (isPrimaryIsolated) {
      return (
        <div ref={wrapperRef} className="spatial-pin-wrapper" style={{ opacity: 0 }}>
          <span className="ui-signal-dot ui-signal-dot--fault" aria-hidden="true" />
          <div className="fault-callout-pill-wrap">
            <OpticalGlassSurface
              radius={9999}
              tone="silver"
              surfaceKey="fault-pill"
              ambient
              enterWave
            >
              <button
                type="button"
                className="fault-callout-pill-btn"
                onClick={() => onSelect(callout.nodeId)}
                title={`${callout.label} — ${callout.subtitle}`}
              >
                <span>{callout.label}</span>
                <span style={{ color: '#8e95a2', fontSize: 11 }}>{callout.badgeText}</span>
              </button>
            </OpticalGlassSurface>
          </div>
        </div>
      );
    }

    return (
      <div ref={wrapperRef} className="spatial-pin-wrapper" style={{ opacity: 0 }}>
        <button
          type="button"
          className="fault-pin-btn"
          onClick={() => onSelect(callout.nodeId)}
          title={`${callout.label} · ${callout.badgeText}`}
          aria-label={copy.inspectIsolatedAria(callout.label)}
        >
          ×
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="spatial-pin-wrapper" style={{ opacity: 0 }}>
      <span className="ui-signal-dot" aria-hidden="true" />
      <svg className="node-callout-leader" viewBox="0 0 48 32" aria-hidden="true">
        <path d="M 3 29 L 24 8 L 48 8" pathLength={1} />
      </svg>
      <div className="node-callout-card-wrap">
        <OpticalGlassSurface
          radius={24}
          tone="coral"
          surfaceKey="callout"
          enterWave
        >
          <button
            type="button"
            className="callout-trigger-btn--card"
            onClick={() => onSelect(callout.nodeId)}
          >
            <div className="callout-card-head">
              <span className="callout-card-title">{callout.label}</span>
              <span className="callout-card-badge">{callout.badgeText}</span>
            </div>
            <div className="callout-card-sub">{callout.subtitle}</div>
            <div className="callout-card-foot">
              <span className="callout-card-metric">
                <strong>{node.wordCountK.toFixed(1)}</strong>
                <span>{copy.wordUnitShort}</span>
              </span>
              <span style={{ fontSize: 11.5, color: '#8e95a2' }}>
                {copy.arcsCountLabel(node.connectionsCount)}
              </span>
            </div>
          </button>
        </OpticalGlassSurface>
      </div>
    </div>
  );
}

export function SpatialCalloutLayer({
  engine,
  callouts,
  isolatedNodeIds,
  hovered,
  locale,
  onSelectNodeId,
}: SpatialCalloutLayerProps): React.ReactElement {
  const copy = UI_COPY[locale];
  const firstIsolatedId = callouts.find((c) => c.kind === 'isolated')?.nodeId ?? null;
  const hoverAlreadyPinned = hovered ? callouts.some((c) => c.nodeId === hovered.node.id) : false;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const hoverQuadX = hovered && hovered.x > vw * 0.56 ? 'left' : 'right';
  const hoverQuadY = hovered && hovered.y < 190 ? 'down' : 'up';
  const hoveredIsIsolated = hovered ? isolatedNodeIds.has(hovered.node.id) : false;
  const hoveredLocalized = useMemo(
    () => (hovered ? localizeNode(hovered.node, locale) : null),
    [hovered, locale],
  );

  return (
    <div className="spatial-callout-layer" aria-hidden={callouts.length === 0 && !hovered}>
      {callouts.map((c) => (
        <SpatialPinItem
          key={c.nodeId}
          callout={c}
          isPrimaryIsolated={c.nodeId === firstIsolatedId}
          engine={engine}
          locale={locale}
          onSelect={onSelectNodeId}
        />
      ))}

      {hovered && hoveredLocalized && !hoverAlreadyPinned && (
        <div
          key={`hover-${hovered.node.id}`}
          className="spatial-pin-wrapper hover-callout-root"
          data-quad-x={hoverQuadX}
          data-quad-y={hoverQuadY}
          style={{ transform: `translate3d(${hovered.x.toFixed(1)}px, ${hovered.y.toFixed(1)}px, 0)` }}
        >
          <span
            className={`ui-signal-dot ${hoveredIsIsolated ? 'ui-signal-dot--fault' : ''}`}
            aria-hidden="true"
          />
          <svg className="node-callout-leader" viewBox="0 0 48 32" aria-hidden="true">
            <path d="M 3 29 L 24 8 L 48 8" pathLength={1} />
          </svg>
          <div className="node-callout-card-wrap">
            <OpticalGlassSurface
              radius={24}
              tone={hoveredIsIsolated ? 'silver' : 'coral'}
              surfaceKey="hover-callout"
              ambient
              enterWave
            >
              <div className="callout-trigger-btn--card" style={{ cursor: 'default' }}>
                <div className="callout-card-head">
                  <span className="callout-card-title">{hoveredLocalized.name}</span>
                  <span
                    className={`callout-card-badge ${
                      hoveredIsIsolated ? 'callout-card-badge--fault' : ''
                    }`}
                  >
                    {hoveredIsIsolated ? copy.hoverBadgePrivate : hovered.node.code}
                  </span>
                </div>
                <div className="callout-card-sub">{hoveredLocalized.subtitle}</div>
                <div className="callout-card-foot">
                  <span className="callout-card-metric">
                    <strong>{hovered.node.wordCountK.toFixed(1)}</strong>
                    <span>{copy.wordUnitShort}</span>
                  </span>
                  <span style={{ fontSize: 11.5, color: '#8e95a2' }}>
                    {copy.arcsCountLabel(hovered.node.connectionsCount)}
                  </span>
                </div>
              </div>
            </OpticalGlassSurface>
          </div>
        </div>
      )}
    </div>
  );
}
