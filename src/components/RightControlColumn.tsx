import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  type ComputedTelemetry,
  type FocusScenario,
  getLocalizedScenarios,
  type LayerVisibility,
  type ScenarioIconKind,
} from '../data/evermeAtlasData';
import { type AtlasLocale, UI_COPY } from '../i18n/locale';
import type { AccentThemeSpec } from '../theme/accentTheme';

interface RightControlColumnProps {
  soloLayer: keyof LayerVisibility | null;
  telemetry: ComputedTelemetry;
  activeScenarioIds: ReadonlySet<string>;
  scenariosOpen: boolean;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onToggleScenariosOpen: () => void;
  onToggleSoloLayer: (key: keyof LayerVisibility) => void;
  onSelectScenario: (scenario: FocusScenario) => void;
}

function ScenarioIcon({ kind }: { kind: ScenarioIconKind }): React.ReactElement {
  switch (kind) {
    case 'home':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M2.2 6.6L7 2.4l4.8 4.2v4.9a.7.7 0 0 1-.7.7H2.9a.7.7 0 0 1-.7-.7V6.6z" strokeLinejoin="round" />
        </svg>
      );
    case 'comet':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <circle cx="9.6" cy="4.4" r="1.9" />
          <path d="M7.8 6.2L2.3 11.7M6.2 4.8L2.8 8.2M9.2 7.8L5.8 11.2" strokeLinecap="round" />
        </svg>
      );
    case 'seasons':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <circle cx="7" cy="7" r="4.6" />
          <path d="M7 2.4v9.2M2.4 7h9.2" strokeLinecap="round" />
        </svg>
      );
    case 'ai':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <circle cx="3.2" cy="7" r="1.4" />
          <circle cx="10.8" cy="3.8" r="1.4" />
          <circle cx="10.8" cy="10.2" r="1.4" />
          <path d="M4.5 6.4l4.9-2.1M4.5 7.6l4.9 2.1" strokeLinecap="round" />
        </svg>
      );
    case 'voyage':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M2.4 9.5C4.5 4.2 9.5 4.2 11.6 9.5" strokeLinecap="round" />
          <circle cx="2.4" cy="9.5" r="1.2" />
          <circle cx="11.6" cy="9.5" r="1.2" />
        </svg>
      );
    case 'shield':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M7 1.8l4.4 1.7v3.4c0 2.7-1.9 4.7-4.4 5.4-2.5-.7-4.4-2.7-4.4-5.4V3.5L7 1.8z" strokeLinejoin="round" />
          <path d="M5 7h4" strokeLinecap="round" />
        </svg>
      );
    case 'stars':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M7 1.8l1.2 3.6 3.8.2-3 2.3 1 3.7L7 9.5 4 11.6l1-3.7-3-2.3 3.8-.2L7 1.8z" strokeLinejoin="round" />
        </svg>
      );
    case 'pulse':
      return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M1.8 7.5h2.4l1.5-3.8 2.2 6.6 1.5-2.8h2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

const ROW_HEIGHT = 40;
const TRUNK_X = 7;
const BRANCH_END_X = 19;

export function RightControlColumn({
  soloLayer,
  telemetry,
  activeScenarioIds,
  scenariosOpen,
  locale,
  accentTheme,
  onToggleScenariosOpen,
  onToggleSoloLayer,
  onSelectScenario,
}: RightControlColumnProps): React.ReactElement {
  const [hoveredRowIdx, setHoveredRowIdx] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const copy = UI_COPY[locale];
  const scenarios = useMemo(() => getLocalizedScenarios(locale), [locale]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const triggerFlash = (key: string) => {
    setFlashKey(null);
    requestAnimationFrame(() => {
      setFlashKey(key);
    });
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashKey(null);
      flashTimerRef.current = null;
    }, 580);
  };

  const stats: Array<{
    key: keyof LayerVisibility;
    count: number;
    label: string;
    delta: number;
  }> = [
    { key: 'landscapes', count: 12, label: copy.layerLandscapes, delta: telemetry.layerDeltas.landscapes },
    { key: 'works', count: 24, label: copy.layerWorks, delta: telemetry.layerDeltas.works },
    { key: 'routes', count: 36, label: copy.layerRoutes, delta: telemetry.layerDeltas.routes },
    { key: 'notes', count: 148, label: copy.layerNotes, delta: telemetry.layerDeltas.notes },
  ];

  const litIndices = useMemo(() => {
    const indices = new Set<number>();
    scenarios.forEach((s, idx) => {
      if (activeScenarioIds.has(s.id)) {
        indices.add(idx);
      }
    });
    if (hoveredRowIdx !== null) {
      indices.add(hoveredRowIdx);
    }
    return [...indices].sort((a, b) => a - b);
  }, [scenarios, activeScenarioIds, hoveredRowIdx]);

  const maxLitIdx = litIndices.length > 0 ? litIndices[litIndices.length - 1] : -1;
  const totalHeight = scenarios.length * ROW_HEIGHT;
  const lastRowCenterY = (scenarios.length - 1) * ROW_HEIGHT + ROW_HEIGHT / 2;

  const makeElbowPath = (idx: number): string => {
    const cy = idx * ROW_HEIGHT + ROW_HEIGHT / 2;
    const r = 6;
    return `M ${TRUNK_X} ${cy - r} Q ${TRUNK_X} ${cy} ${TRUNK_X + r} ${cy} L ${BRANCH_END_X} ${cy}`;
  };

  const maxLitBottomY = maxLitIdx >= 0 ? maxLitIdx * ROW_HEIGHT + ROW_HEIGHT / 2 - 6 : 4;

  return (
    <aside className="right-control-column" aria-label={copy.rightColumnAria}>
      <div className="network-stats">
        {stats.map((item) => {
          const statId = `stat-${item.key}`;
          const isSolo = soloLayer === item.key;
          const isDimmed = soloLayer !== null && !isSolo;
          return (
            <button
              key={item.key}
              type="button"
              className={`network-stat-btn ${isSolo ? 'network-stat-btn--solo' : ''} ${
                isDimmed ? 'network-stat-btn--dimmed' : ''
              } ${flashKey === statId ? 'row-click-flash' : ''}`}
              aria-pressed={isSolo}
              onClick={() => {
                triggerFlash(statId);
                onToggleSoloLayer(item.key);
              }}
              title={copy.soloLayerHint(item.label)}
            >
              <span className="network-stat-top">
                <span className="network-stat-num">{item.count}</span>
                {item.delta !== 0 && (
                  <span
                    className={`network-stat-delta ${
                      item.delta > 0 ? 'network-stat-delta--pos' : 'network-stat-delta--neg'
                    }`}
                  >
                    {item.delta > 0 ? `+${item.delta}` : item.delta}
                  </span>
                )}
              </span>
              <span className="network-stat-label">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="scenarios-section">
        <button
          type="button"
          className="drawer-header-btn"
          onClick={onToggleScenariosOpen}
          aria-expanded={scenariosOpen}
        >
          <span className="drawer-header-left">
            <span>{copy.scenariosTitle}</span>
            <span className={`count-pill ${activeScenarioIds.size > 0 ? 'count-pill--active' : ''}`}>
              {activeScenarioIds.size > 0
                ? copy.activeScenariosCount(activeScenarioIds.size)
                : scenarios.length}
            </span>
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className={`chevron-icon ${scenariosOpen ? '' : 'chevron-icon--collapsed'}`}
          >
            <path d="M3.5 8.5L7 5l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className={`drawer-collapse ${scenariosOpen ? 'drawer-collapse--open' : ''}`}>
          <div className="drawer-collapse-inner">
            <div className="ui-scroll-fade-wrap">
              <div className="branched-menu-scroll">
                <div className="branched-menu" role="list">
                  <svg
                    className="branched-menu__lines"
                    height={totalHeight}
                    viewBox={`0 0 24 ${totalHeight}`}
                    aria-hidden="true"
                  >
                    {/* Base continuous vertical trunk */}
                    <line
                      x1={TRUNK_X}
                      y1={4}
                      x2={TRUNK_X}
                      y2={lastRowCenterY - 6}
                      stroke="#363c48"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />

                    {/* Curved elbow branches to each row */}
                    {scenarios.map((s, idx) => (
                      <path
                        key={s.id}
                        d={makeElbowPath(idx)}
                        fill="none"
                        stroke="#363c48"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Lit vertical trunk down to lowest active/hovered branch */}
                    {maxLitIdx >= 0 && (
                      <line
                        x1={TRUNK_X}
                        y1={4}
                        x2={TRUNK_X}
                        y2={Math.max(4, maxLitBottomY)}
                        stroke={accentTheme.ui}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Multi-branch illuminated curved elbows for ALL active scenarios + hover */}
                    {litIndices.map((idx) => (
                      <path
                        key={`reach-${idx}`}
                        d={makeElbowPath(idx)}
                        pathLength={1}
                        fill="none"
                        stroke={accentTheme.ui}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="branched-menu__reach"
                      />
                    ))}
                  </svg>

                  {scenarios.map((scenario, idx) => {
                    const active = activeScenarioIds.has(scenario.id);
                    const isReroute = scenario.isolatedNodeIds.length > 0;
                    const rowKey = `row-${scenario.id}`;
                    return (
                      <button
                        key={scenario.id}
                        type="button"
                        role="listitem"
                        className={`branched-menu__row ${
                          active ? 'branched-menu__row--active' : ''
                        } ${isReroute ? 'branched-menu__row--reroute' : ''} ${
                          flashKey === rowKey ? 'row-click-flash' : ''
                        }`}
                        onMouseEnter={() => setHoveredRowIdx(idx)}
                        onMouseLeave={() => setHoveredRowIdx(null)}
                        onClick={() => {
                          triggerFlash(rowKey);
                          onSelectScenario(scenario);
                        }}
                      >
                        <span className="tree-item-left">
                          <ScenarioIcon kind={scenario.icon} />
                          <span className="tree-item-title">{scenario.title}</span>
                        </span>
                        <span className="tree-item-meta">{scenario.meta}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
