import React, { useMemo, useState } from 'react';
import {
  type ComputedTelemetry,
  type FleetMixItem,
  type FocusScenario,
  getBaseGlobalTelemetry,
  localizeNode,
  localizeScenario,
  NODE_BY_ID,
  TIMELINE_LABELS,
} from '../data/evermeAtlasData';
import { type AtlasLocale, formatMonthByIndex, UI_COPY } from '../i18n/locale';
import type { AccentThemeSpec } from '../theme/accentTheme';
import { GlowSparkline, PercentageRailSparkline } from './GlowSparkline';
import { RollingOdometer } from './RollingOdometer';

interface TelemetryDockProps {
  telemetry: ComputedTelemetry;
  activeScenario: FocusScenario | null;
  manualIsolatedCount: number;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onClickPinnedArc: () => void;
  onSelectNodeId: (nodeId: string) => void;
}

function MixIcon({ icon }: { icon: FleetMixItem['icon'] }): React.ReactElement {
  switch (icon) {
    case 'docs':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <rect x="2.5" y="1.8" width="9" height="10.4" rx="1.6" />
          <path d="M4.8 5h4.4M4.8 7.4h4.4M4.8 9.8h2.8" strokeLinecap="round" />
        </svg>
      );
    case 'works':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M7 1.7L12 4.5v5L7 12.3 2 9.5v-5L7 1.7z" strokeLinejoin="round" />
          <path d="M7 7v5.3M7 7l5-2.5M7 7L2 4.5" strokeLinejoin="round" />
        </svg>
      );
    case 'notes':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M7 2.2c2.2 0 4 1.6 4 3.7 0 1.4-.7 2.6-1.8 3.2v1.6a1 1 0 0 1-1 1H5.8a1 1 0 0 1-1-1V9.1C3.7 8.5 3 7.3 3 5.9c0-2.1 1.8-3.7 4-3.7z" />
          <path d="M5.6 12.5h2.8" strokeLinecap="round" />
        </svg>
      );
    case 'private':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <rect x="3" y="6.2" width="8" height="5.8" rx="1.5" />
          <path d="M4.8 6.2V4.4a2.2 2.2 0 0 1 4.4 0v1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export function TelemetryDock({
  telemetry,
  activeScenario,
  manualIsolatedCount,
  locale,
  accentTheme,
  onClickPinnedArc,
  onSelectNodeId,
}: TelemetryDockProps): React.ReactElement {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [scrubbed, setScrubbed] = useState<{ index: number; value: number } | null>(null);

  const copy = UI_COPY[locale];
  const baseGlobal = getBaseGlobalTelemetry(locale);
  const localizedScenario = useMemo(
    () => (activeScenario ? localizeScenario(activeScenario, locale) : null),
    [activeScenario, locale],
  );

  const isIsolationView =
    activeScenario?.id === 'private-isolation' || (!activeScenario && manualIsolatedCount > 0);
  const showShockBreakdown = Boolean(activeScenario) || manualIsolatedCount > 0;

  const shockMetrics = localizedScenario?.shockMetrics ?? [
    {
      label: copy.defaultShockMetrics[0].label,
      value: copy.defaultShockMetrics[0].value,
      tone: 'coral' as const,
    },
    {
      label: copy.defaultShockMetrics[1].label,
      value: `${telemetry.isolatedNodeIds.size} ${copy.defaultShockMetrics[1].unitSuffix}`,
      tone: 'neutral' as const,
    },
    {
      label: copy.defaultShockMetrics[2].label,
      value: `${telemetry.severedArcIds.size} ${copy.defaultShockMetrics[2].unitSuffix}`,
      tone: 'neutral' as const,
    },
  ];

  const coverageBars = localizedScenario?.coverageBars ?? [...copy.defaultCoverageBars];
  const relatedIds = activeScenario?.relatedNodeIds ?? [...telemetry.isolatedNodeIds].slice(0, 5);
  const subtitleBody = telemetry.subtitle.replace(/^(2026年12月|Dec 2026) · /, '');

  return (
    <section className="telemetry-dock" aria-label={copy.telemetryAria}>
      <div className="hero-metric-row">
        <RollingOdometer value={telemetry.heroValue} />
        <span className="hero-unit">{telemetry.heroUnit}</span>
        {telemetry.heroDelta && (
          <span className="hero-delta-inline">{telemetry.heroDelta}</span>
        )}
      </div>

      <div className="telemetry-subtitle">
        {scrubbed ? (
          <>
            <strong>{formatMonthByIndex(scrubbed.index, locale)}</strong>
            <span>·</span>
            <span>
              {copy.monthlyActivityPrefix} {scrubbed.value}
            </span>
          </>
        ) : showShockBreakdown ? (
          <div className="shock-inline-strip">
            {shockMetrics.map((m, idx) => (
              <React.Fragment key={m.label}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className="shock-inline-item">
                  <span>{m.label}</span>
                  <span
                    className={`shock-inline-val ${
                      idx === 0 ? 'shock-inline-val--coral' : ''
                    }`}
                  >
                    {m.value}
                  </span>
                </span>
              </React.Fragment>
            ))}
          </div>
        ) : (
          <>
            <strong>{copy.currentMonthLabel}</strong>
            <span>·</span>
            <span>{subtitleBody}</span>
          </>
        )}
      </div>

      <GlowSparkline
        values={telemetry.timelineSeries}
        baselineValues={telemetry.baselineSeries ?? undefined}
        splitIndex={isIsolationView ? 12 : undefined}
        width={332}
        height={54}
        tone="coral"
        accentHex={accentTheme.ui}
        sheenHex={accentTheme.sheen}
        accentRgb={accentTheme.uiRgb}
        interactive
        onHoverSample={(idx, val) => {
          if (idx !== null && val !== null) {
            setScrubbed({ index: idx, value: val });
          } else {
            setScrubbed(null);
          }
        }}
      />

      <div className="sparkline-axis" aria-hidden="true">
        <span>{TIMELINE_LABELS[0]}</span>
        <span>
          {isIsolationView ? copy.detourAxisLabel : TIMELINE_LABELS[1]}
        </span>
        <span>{TIMELINE_LABELS[2]}</span>
      </div>

      <button
        type="button"
        className="pinned-strip"
        onClick={onClickPinnedArc}
        title={copy.pinnedArcTooltip}
      >
        <span className="pinned-strip-left">
          <span className="pinned-strip-wave" aria-hidden="true">
            ~
          </span>
          <span className="pinned-strip-title">
            {telemetry.detourSummary ?? telemetry.pinnedArc.label}
          </span>
        </span>
        <span className="pinned-strip-meta">
          {telemetry.pinnedArc.distanceKm.toLocaleString('en-US')} km · {telemetry.pinnedArc.readLabel}
        </span>
      </button>

      <div>
        <button
          type="button"
          className="drawer-header-btn"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
        >
          <span className="drawer-header-left">
            <span>{showShockBreakdown ? copy.scenarioImpactHeader : baseGlobal.mixLabel}</span>
            <span
              className="count-pill"
              style={
                isIsolationView
                  ? {
                      background: `rgba(${accentTheme.uiRgb}, 0.14)`,
                      color: accentTheme.ui,
                    }
                  : undefined
              }
            >
              {showShockBreakdown
                ? localizedScenario
                  ? localizedScenario.meta
                  : copy.manualIsolatedMeta(manualIsolatedCount)
                : baseGlobal.mixCountLabel}
            </span>
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={`chevron-icon ${drawerOpen ? '' : 'chevron-icon--collapsed'}`}
          >
            <path d="M3.5 8.5L7 5l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {drawerOpen && !showShockBreakdown && (
          <div className="fleet-mix-grid">
            {baseGlobal.mixItems.map((item) => (
              <div key={item.id} className="fleet-mix-cell">
                <div className="fleet-mix-row">
                  <span className="fleet-mix-name">
                    <MixIcon icon={item.icon} />
                    <span>{item.label}</span>
                  </span>
                  <span className="fleet-mix-pct">{item.percent}</span>
                </div>
                <PercentageRailSparkline
                  values={item.series}
                  percent={item.sharePercent}
                  accentHex={accentTheme.ui}
                  sheenHex={accentTheme.sheen}
                  accentRgb={accentTheme.uiRgb}
                />
              </div>
            ))}
          </div>
        )}

        {drawerOpen && showShockBreakdown && (
          <div className="shock-panel" style={{ marginTop: 8 }}>
            <div className="coverage-list">
              {coverageBars.map((bar) => (
                <div key={bar.label} className="coverage-row">
                  <div className="coverage-label-row">
                    <span>{bar.label}</span>
                    <span>{bar.percent}%</span>
                  </div>
                  <div className="coverage-track">
                    <div
                      className={`coverage-fill ${
                        bar.tone === 'silver' ? 'coverage-fill--silver' : 'coverage-fill--coral'
                      }`}
                      style={{ width: `${bar.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {relatedIds.length > 0 && (
              <div className="exposed-list" aria-label={copy.relatedNodesAria}>
                {relatedIds.map((id, idx) => {
                  const raw = NODE_BY_ID.get(id);
                  if (!raw) return null;
                  const node = localizeNode(raw, locale);
                  const isIso = telemetry.isolatedNodeIds.has(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className="exposed-row"
                      style={{ '--item-idx': idx } as React.CSSProperties}
                      onClick={() => onSelectNodeId(id)}
                    >
                      <span className="exposed-row-left">
                        <span className="ui-code-badge">{node.code}</span>
                        <span className="exposed-row-name">{node.name}</span>
                      </span>
                      <span className="exposed-row-val">
                        {isIso ? copy.tagIsolatedShort : `${node.wordCountK.toFixed(1)}k`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
