import React, { useEffect, useState } from 'react';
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
  activeScenarios: FocusScenario[];
  manualIsolatedCount: number;
  manualSeveredCount: number;
  pinnedArcSelected: boolean;
  resetToken: number;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onTogglePinnedInspector: () => void;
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
  activeScenarios,
  manualIsolatedCount,
  manualSeveredCount,
  pinnedArcSelected,
  resetToken,
  locale,
  accentTheme,
  onTogglePinnedInspector,
  onSelectNodeId,
}: TelemetryDockProps): React.ReactElement {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [hoverScrub, setHoverScrub] = useState<{ index: number; value: number } | null>(null);
  const [pinnedScrub, setPinnedScrub] = useState<{ index: number; value: number } | null>(null);
  const [playIdx, setPlayIdx] = useState<number>(15);

  const copy = UI_COPY[locale];
  const baseGlobal = getBaseGlobalTelemetry(locale);

  const hasShockState =
    telemetry.activeScenarioCount > 0 || manualIsolatedCount > 0 || manualSeveredCount > 0;
  const isIsolationView =
    activeScenarios.some((s) => s.id === 'private-isolation') ||
    (!telemetry.activeScenarioCount && (manualIsolatedCount > 0 || manualSeveredCount > 0));

  useEffect(() => {
    setPinnedScrub(null);
    setHoverScrub(null);
    setPlayIdx(15);
  }, [resetToken]);

  useEffect(() => {
    if (hasShockState || pinnedScrub !== null || hoverScrub !== null) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlayIdx(Math.max(0, telemetry.timelineSeries.length - 1));
      return;
    }
    const seriesLen = Math.max(1, telemetry.timelineSeries.length);
    const id = window.setInterval(() => {
      setPlayIdx((prev) => (prev + 1) % seriesLen);
    }, 840);
    return () => window.clearInterval(id);
  }, [hasShockState, pinnedScrub, hoverScrub, telemetry.timelineSeries.length]);

  const shockMetrics =
    telemetry.shockMetrics.length > 0
      ? telemetry.shockMetrics
      : [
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

  const coverageBars =
    telemetry.coverageBars.length > 0 ? telemetry.coverageBars : [...copy.defaultCoverageBars];
  const relatedIds = telemetry.relatedNodeIds;
  const subtitleBody = telemetry.subtitle.replace(/^(2026年12月|Dec 2026) · /, '');

  const activeTimeIdx = hasShockState
    ? telemetry.timelineSeries.length - 1
    : hoverScrub?.index ?? pinnedScrub?.index ?? playIdx;

  const displayedHeroValue = (() => {
    if (hasShockState) return telemetry.heroValue;
    const sample = telemetry.timelineSeries[activeTimeIdx] ?? 78;
    const baseNum = Number.parseFloat(telemetry.heroValue);
    if (!Number.isFinite(baseNum)) return telemetry.heroValue;
    const ratio = sample / 78;
    return Math.max(290, baseNum * (0.86 + ratio * 0.14)).toFixed(1);
  })();

  const displayedMonth = hasShockState
    ? copy.currentMonthLabel
    : formatMonthByIndex(activeTimeIdx, locale);
  const displayScrub = hoverScrub ?? pinnedScrub;
  const playheadProgress =
    telemetry.timelineSeries.length > 1
      ? activeTimeIdx / (telemetry.timelineSeries.length - 1)
      : 1;

  const pillCountLabel = (() => {
    if (!hasShockState) return baseGlobal.mixCountLabel;
    if (telemetry.activeScenarioCount >= 2) {
      return copy.activeScenariosCount(telemetry.activeScenarioCount);
    }
    if (activeScenarios.length === 1) {
      return localizeScenario(activeScenarios[0], locale).meta;
    }
    if (manualSeveredCount > 0 && manualIsolatedCount === 0) {
      return `${manualSeveredCount} ${locale === 'en' ? 'routes' : '条航路'}`;
    }
    return copy.manualIsolatedMeta(manualIsolatedCount);
  })();

  return (
    <section className="telemetry-dock" aria-label={copy.telemetryAria}>
      <div className="hero-metric-row">
        <RollingOdometer value={displayedHeroValue} />
        <span className="hero-unit">{telemetry.heroUnit}</span>
        {telemetry.heroDelta && (
          <span className="hero-delta-inline">{telemetry.heroDelta}</span>
        )}
      </div>

      <div className="telemetry-subtitle">
        {displayScrub ? (
          <>
            <strong style={{ color: 'var(--signal-ui)' }}>
              {formatMonthByIndex(displayScrub.index, locale)}
            </strong>
            <span>·</span>
            <span>
              {copy.monthlyActivityPrefix} {displayScrub.value}
            </span>
            {pinnedScrub && (
              <button
                type="button"
                className="scrub-clear-btn"
                onClick={() => setPinnedScrub(null)}
                title={locale === 'en' ? 'Resume live timeline playback' : '恢复自动播放'}
                aria-label={locale === 'en' ? 'Resume timeline playback' : '恢复自动播放'}
              >
                ×
              </button>
            )}
          </>
        ) : hasShockState ? (
          <div className="shock-inline-strip">
            {shockMetrics.map((m, idx) => (
              <React.Fragment key={`${m.label}-${idx}`}>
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
            <strong style={{ color: 'var(--signal-ui)' }}>{displayedMonth}</strong>
            <span>·</span>
            <span>{subtitleBody}</span>
          </>
        )}
      </div>

      <GlowSparkline
        values={telemetry.timelineSeries}
        baselineValues={telemetry.baselineSeries ?? undefined}
        splitIndex={isIsolationView ? 12 : undefined}
        playheadIndex={hasShockState ? undefined : (pinnedScrub?.index ?? playIdx)}
        width={332}
        height={54}
        tone="coral"
        accentHex={accentTheme.ui}
        sheenHex={accentTheme.sheen}
        accentRgb={accentTheme.uiRgb}
        interactive
        onHoverSample={(idx, val) => {
          if (idx !== null && val !== null) {
            setHoverScrub({ index: idx, value: val });
          } else {
            setHoverScrub(null);
          }
        }}
        onScrub={(idx, val) => {
          setPinnedScrub({ index: idx, value: val });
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
        className={`pinned-strip ${pinnedArcSelected ? 'pinned-strip--active' : ''}`}
        onClick={onTogglePinnedInspector}
        title={copy.pinnedInspectorAria}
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
            <span>{hasShockState ? copy.scenarioImpactHeader : baseGlobal.mixLabel}</span>
            <span
              className="count-pill"
              style={
                isIsolationView || telemetry.activeScenarioCount >= 2
                  ? {
                      background: `rgba(${accentTheme.uiRgb}, 0.14)`,
                      color: accentTheme.ui,
                    }
                  : undefined
              }
            >
              {pillCountLabel}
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

        <div className={`drawer-collapse ${drawerOpen ? 'drawer-collapse--open' : ''}`}>
          <div className="drawer-collapse-inner">
            {!hasShockState ? (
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
                      playheadProgress={playheadProgress}
                      accentHex={accentTheme.ui}
                      sheenHex={accentTheme.sheen}
                      accentRgb={accentTheme.uiRgb}
                    />
                  </div>
                ))}
              </div>
            ) : (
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
        </div>
      </div>
    </section>
  );
}
