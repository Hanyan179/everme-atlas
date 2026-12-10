import React, { useEffect, useMemo, useRef } from 'react';
import {
  type AtlasArc,
  type AtlasNode,
  localizeArc,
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
  severedArcIds: ReadonlySet<string>;
  hoveredNode: AtlasNode | null;
  hoveredArc: AtlasArc | null;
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
  severedArcIds,
  hoveredNode,
  hoveredArc,
  locale,
  onSelectNodeId,
}: SpatialCalloutLayerProps): React.ReactElement {
  const hoverRootRef = useRef<HTMLDivElement | null>(null);
  const copy = UI_COPY[locale];
  const firstIsolatedId = callouts.find((c) => c.kind === 'isolated')?.nodeId ?? null;
  const hoverAlreadyPinned = hoveredNode ? callouts.some((c) => c.nodeId === hoveredNode.id) : false;

  const showHoverNode = Boolean(hoveredNode && !hoverAlreadyPinned);
  const showHoverArc = Boolean(!hoveredNode && hoveredArc);

  useEffect(() => {
    if (!engine) return;
    if (showHoverNode || showHoverArc) {
      engine.registerHoverElement(hoverRootRef.current);
      return () => engine.registerHoverElement(null);
    }
    engine.registerHoverElement(null);
    return undefined;
  }, [engine, showHoverNode, showHoverArc, hoveredNode?.id, hoveredArc?.id]);

  const hoveredIsIsolated = hoveredNode ? isolatedNodeIds.has(hoveredNode.id) : false;
  const hoveredArcSevered = hoveredArc ? severedArcIds.has(hoveredArc.id) : false;
  const hoveredLocalized = useMemo(
    () => (hoveredNode ? localizeNode(hoveredNode, locale) : null),
    [hoveredNode, locale],
  );
  const hoveredArcLocalized = useMemo(
    () => (hoveredArc ? localizeArc(hoveredArc, locale) : null),
    [hoveredArc, locale],
  );

  return (
    <div
      className="spatial-callout-layer"
      aria-hidden={callouts.length === 0 && !showHoverNode && !showHoverArc}
    >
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

      {(showHoverNode || showHoverArc) && (
        <div
          key={hoveredNode ? `hover-node-${hoveredNode.id}` : `hover-arc-${hoveredArc?.id}`}
          ref={hoverRootRef}
          className="spatial-pin-wrapper hover-callout-root"
          style={{ opacity: 0 }}
        >
          <span
            className={`ui-signal-dot ${
              (showHoverNode ? hoveredIsIsolated : hoveredArcSevered) ? 'ui-signal-dot--fault' : ''
            }`}
            aria-hidden="true"
          />
          <svg className="node-callout-leader" viewBox="0 0 48 32" aria-hidden="true">
            <path d="M 3 29 L 24 8 L 48 8" pathLength={1} />
          </svg>
          <div className="node-callout-card-wrap">
            <OpticalGlassSurface
              radius={24}
              tone={(showHoverNode ? hoveredIsIsolated : hoveredArcSevered) ? 'silver' : 'coral'}
              surfaceKey="hover-callout"
              ambient
              enterWave
            >
              {showHoverNode && hoveredLocalized && hoveredNode ? (
                <div className="callout-trigger-btn--card" style={{ cursor: 'default' }}>
                  <div className="callout-card-head">
                    <span className="callout-card-title">{hoveredLocalized.name}</span>
                    <span
                      className={`callout-card-badge ${
                        hoveredIsIsolated ? 'callout-card-badge--fault' : ''
                      }`}
                    >
                      {hoveredIsIsolated ? copy.hoverBadgePrivate : hoveredNode.code}
                    </span>
                  </div>
                  <div className="callout-card-sub">{hoveredLocalized.subtitle}</div>
                  <div className="callout-card-foot">
                    <span className="callout-card-metric">
                      <strong>{hoveredNode.wordCountK.toFixed(1)}</strong>
                      <span>{copy.wordUnitShort}</span>
                    </span>
                    <span style={{ fontSize: 11.5, color: '#8e95a2' }}>
                      {copy.arcsCountLabel(hoveredNode.connectionsCount)}
                    </span>
                  </div>
                </div>
              ) : (
                hoveredArcLocalized &&
                hoveredArc && (
                  <div className="callout-trigger-btn--card" style={{ cursor: 'default' }}>
                    <div className="callout-card-head">
                      <span className="callout-card-title">{hoveredArcLocalized.label}</span>
                      <span
                        className={`callout-card-badge ${
                          hoveredArcSevered ? 'callout-card-badge--fault' : ''
                        }`}
                      >
                        {hoveredArcSevered ? copy.hoverBadgePrivate : copy.tagArc}
                      </span>
                    </div>
                    <div className="callout-card-sub">{copy.arcHoverTag}</div>
                    <div className="callout-card-foot">
                      <span className="callout-card-metric">
                        <strong>{hoveredArc.distanceKm.toLocaleString('en-US')}</strong>
                        <span>km</span>
                      </span>
                      <span style={{ fontSize: 11.5, color: '#8e95a2' }}>
                        {hoveredArcLocalized.readLabel}
                      </span>
                    </div>
                  </div>
                )
              )}
            </OpticalGlassSurface>
          </div>
        </div>
      )}
    </div>
  );
}
