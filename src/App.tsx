import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CameraControls } from './components/CameraControls';
import { InspectorCard } from './components/InspectorCard';
import { OpticalGlassSurface } from './components/OpticalGlassSurface';
import { RightControlColumn } from './components/RightControlColumn';
import { type SearchItem, SearchOverlay } from './components/SearchOverlay';
import { SpatialCalloutLayer } from './components/SpatialCalloutLayer';
import { TelemetryDock } from './components/TelemetryDock';
import {
  ARC_BY_ID,
  type AtlasNode,
  computeAtlasState,
  type FocusScenario,
  type LayerVisibility,
  NODE_BY_ID,
  SCENARIO_BY_ID,
} from './data/evermeAtlasData';
import { opticalGlassManager } from './glass/opticalGlassManager';
import { EvermeGlobeEngine } from './globe/EvermeGlobeEngine';
import type { VectorEarthData } from './globe/vectorEarthLoader';
import {
  type AtlasLocale,
  getInitialLocale,
  persistLocale,
  UI_COPY,
} from './i18n/locale';
import {
  ACCENT_THEME_LIST,
  ACCENT_THEMES,
  type AccentThemeId,
  applyAccentThemeToDocument,
  getInitialTheme,
} from './theme/accentTheme';

const DEFAULT_VISIBILITY: LayerVisibility = {
  landscapes: true,
  works: true,
  routes: true,
  notes: true,
};

export function App(): React.ReactElement {
  const globeHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EvermeGlobeEngine | null>(null);

  const [engine, setEngine] = useState<EvermeGlobeEngine | null>(null);
  const [vectorEarth, setVectorEarth] = useState<VectorEarthData | null>(null);

  const [locale, setLocale] = useState<AtlasLocale>(() => getInitialLocale());
  const [themeId, setThemeId] = useState<AccentThemeId>(() => getInitialTheme());

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [manualIsolatedIds, setManualIsolatedIds] = useState<Set<string>>(() => new Set());
  const [manualRestoredIds, setManualRestoredIds] = useState<Set<string>>(() => new Set());
  const [visibility, setVisibility] = useState<LayerVisibility>(DEFAULT_VISIBILITY);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [pinnedArcOverrideId, setPinnedArcOverrideId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ node: AtlasNode; x: number; y: number } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(true);

  const accentTheme = ACCENT_THEMES[themeId];
  const copy = UI_COPY[locale];

  useEffect(() => {
    persistLocale(locale);
  }, [locale]);

  useEffect(() => {
    const theme = ACCENT_THEMES[themeId];
    applyAccentThemeToDocument(themeId);
    opticalGlassManager.setAccentColors(
      theme.glassPrimary,
      theme.glassSheen,
      theme.glassHot,
    );
    engineRef.current?.setAccentTheme(theme);
  }, [themeId, engine]);

  const activeScenario = useMemo(
    () => (activeScenarioId ? SCENARIO_BY_ID.get(activeScenarioId) ?? null : null),
    [activeScenarioId],
  );

  const baseTelemetry = useMemo(
    () => computeAtlasState(activeScenario, manualIsolatedIds, manualRestoredIds, locale),
    [activeScenario, manualIsolatedIds, manualRestoredIds, locale],
  );

  const telemetry = useMemo(() => {
    if (!pinnedArcOverrideId) return baseTelemetry;
    const override = ARC_BY_ID.get(pinnedArcOverrideId);
    if (!override) return baseTelemetry;
    return { ...baseTelemetry, pinnedArc: override };
  }, [baseTelemetry, pinnedArcOverrideId]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? NODE_BY_ID.get(selectedNodeId) ?? null : null),
    [selectedNodeId],
  );

  const handleSelectNode = useCallback((node: AtlasNode | null) => {
    setSelectedNodeId(node ? node.id : null);
    if (node) {
      setSearchOpen(false);
      setScenariosOpen(false);
      engineRef.current?.flyTo(node.lat, node.lon, 1.88, 820);
    } else {
      setScenariosOpen(true);
    }
  }, []);

  const handleSelectNodeById = useCallback(
    (nodeId: string) => {
      const node = NODE_BY_ID.get(nodeId) ?? null;
      handleSelectNode(node);
    },
    [handleSelectNode],
  );

  // Initialize Three.js WebGL Globe Engine once
  useEffect(() => {
    const host = globeHostRef.current;
    if (!host) return;

    const instance = new EvermeGlobeEngine(host, {
      onVectorEarthReady: (data) => setVectorEarth(data),
      onHoverNode: (node, pos) => {
        if (node && pos) {
          setHovered({ node, x: pos.x, y: pos.y });
        } else {
          setHovered(null);
        }
      },
      onSelectNode: (node) => {
        handleSelectNode(node);
      },
    });

    engineRef.current = instance;
    setEngine(instance);

    return () => {
      engineRef.current = null;
      setEngine(null);
      instance.destroy();
    };
  }, [handleSelectNode]);

  // Synchronize reactive HUD state to 3D shaders & attribute buffers
  useEffect(() => {
    if (!engine) return;

    const focusedNodeIds = new Set<string>(telemetry.focusedNodeIds);
    const highlightedArcIds = new Set<string>(telemetry.highlightedArcIds);
    if (selectedNode) {
      focusedNodeIds.add(selectedNode.id);
    }

    const focusCenter = selectedNode
      ? { lat: selectedNode.lat, lon: selectedNode.lon }
      : activeScenario
        ? { lat: activeScenario.camera.lat, lon: activeScenario.camera.lon }
        : null;

    engine.setVisualState({
      visibility,
      focusedNodeIds,
      isolatedNodeIds: telemetry.isolatedNodeIds,
      highlightedArcIds,
      severedArcIds: telemetry.severedArcIds,
      reroutedArcIds: telemetry.reroutedArcIds,
      selectedNodeId,
      hoveredNodeId: hovered?.node.id ?? null,
      hasActiveFocus: Boolean(activeScenario) || manualIsolatedIds.size > 0,
      focusCenter,
      pulseBoost: activeScenario?.id === 'comet-fleet' || activeScenario?.id === 'year-2026-pulse' ? 1.55 : 1,
    });
  }, [
    engine,
    visibility,
    telemetry,
    selectedNode,
    hovered,
    activeScenario,
    manualIsolatedIds.size,
  ]);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
    opticalGlassManager.triggerSympatheticWave('neutral', {
      delayMs: 30,
      intensity: 0.65,
    });
  }, []);

  const handleSelectScenario = useCallback(
    (scenario: FocusScenario) => {
      setPinnedArcOverrideId(null);
      setManualRestoredIds(new Set());
      const tone = scenario.isolatedNodeIds.length > 0 ? 'silver' : 'coral';
      if (activeScenarioId === scenario.id) {
        setActiveScenarioId(null);
        engineRef.current?.resetCamera();
        opticalGlassManager.triggerSympatheticWave('neutral', {
          delayMs: 35,
          intensity: 0.72,
        });
        return;
      }
      setActiveScenarioId(scenario.id);
      setSelectedNodeId(null);
      setScenariosOpen(true);
      engineRef.current?.flyTo(
        scenario.camera.lat,
        scenario.camera.lon,
        scenario.camera.distance,
        920,
      );
      opticalGlassManager.triggerSympatheticWave(tone, {
        delayMs: 40,
        intensity: 0.92,
      });
    },
    [activeScenarioId],
  );

  const handleToggleIsolate = useCallback(
    (nodeId: string) => {
      const currentlyIsolated = telemetry.isolatedNodeIds.has(nodeId);
      if (currentlyIsolated) {
        setManualIsolatedIds((prev) => {
          const next = new Set(prev);
          next.delete(nodeId);
          return next;
        });
        setManualRestoredIds((prev) => {
          const next = new Set(prev);
          next.add(nodeId);
          return next;
        });
      } else {
        setManualRestoredIds((prev) => {
          const next = new Set(prev);
          next.delete(nodeId);
          return next;
        });
        setManualIsolatedIds((prev) => {
          const next = new Set(prev);
          next.add(nodeId);
          return next;
        });
      }
    },
    [telemetry.isolatedNodeIds],
  );

  const handleClickPinnedArc = useCallback(() => {
    const targetNode = NODE_BY_ID.get(telemetry.pinnedArc.fromId);
    if (targetNode) {
      handleSelectNode(targetNode);
    }
  }, [telemetry.pinnedArc.fromId, handleSelectNode]);

  const handleSearchSelect = useCallback(
    (item: SearchItem) => {
      if (item.type === 'scenario') {
        handleSelectScenario(item.scenario);
      } else if (item.type === 'node') {
        handleSelectNode(item.node);
      } else if (item.type === 'arc') {
        setPinnedArcOverrideId(item.arc.id);
        const startNode = NODE_BY_ID.get(item.arc.fromId);
        if (startNode) {
          handleSelectNode(startNode);
        }
      }
    },
    [handleSelectScenario, handleSelectNode],
  );

  const handleResetAll = useCallback(() => {
    setActiveScenarioId(null);
    setManualIsolatedIds(new Set());
    setManualRestoredIds(new Set());
    setSelectedNodeId(null);
    setScenariosOpen(true);
    setPinnedArcOverrideId(null);
    setVisibility(DEFAULT_VISIBILITY);
    engineRef.current?.resetCamera();
  }, []);

  const handleToggleScenariosOpen = useCallback(() => {
    setScenariosOpen((prev) => {
      const next = !prev;
      if (next) {
        setSelectedNodeId(null);
      }
      return next;
    });
  }, []);

  // Global keyboard shortcuts (/, Escape, +, -, 0)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !inInput && !searchOpen) {
        e.preventDefault();
        setSelectedNodeId(null);
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
        } else if (selectedNodeId) {
          setSelectedNodeId(null);
          setScenariosOpen(true);
        } else if (activeScenarioId) {
          setActiveScenarioId(null);
          engineRef.current?.resetCamera();
        }
        return;
      }

      if (inInput || searchOpen) return;

      if (e.key === '+' || e.key === '=') {
        engineRef.current?.zoomIn();
      } else if (e.key === '-' || e.key === '_') {
        engineRef.current?.zoomOut();
      } else if (e.key === '0') {
        engineRef.current?.resetCamera();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, selectedNodeId, activeScenarioId]);

  const hiddenLayersCount = Object.values(visibility).filter((v) => !v).length;
  const activeChangeCount =
    (activeScenarioId ? 1 : 0) +
    manualIsolatedIds.size +
    manualRestoredIds.size +
    hiddenLayersCount +
    (pinnedArcOverrideId ? 1 : 0);

  return (
    <main className="app-shell">
      <div className="ambient-wash" aria-hidden="true" />

      <div ref={globeHostRef} className="globe-world-shell" />

      <SpatialCalloutLayer
        engine={engine}
        callouts={telemetry.callouts}
        isolatedNodeIds={telemetry.isolatedNodeIds}
        hovered={hovered}
        locale={locale}
        onSelectNodeId={handleSelectNodeById}
      />

      <div className="hud-layer">
        <header className="brand-header">
          <h1 className="brand-title">Everme</h1>
          <span className="brand-subtitle">{copy.brandSubtitle}</span>

          <div className="brand-controls-row">
            <OpticalGlassSurface
              radius={9999}
              tone="neutral"
              surfaceKey="theme-switcher"
              className="theme-pill"
              role="group"
              aria-label={copy.themeToolbarLabel}
            >
              {ACCENT_THEME_LIST.map((t) => {
                const active = themeId === t.id;
                const label = locale === 'en' ? t.labelEn : t.labelZh;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-swatch-btn ${active ? 'theme-swatch-btn--active' : ''}`}
                    aria-pressed={active}
                    aria-label={label}
                    title={label}
                    onClick={() => {
                      setThemeId(t.id);
                      opticalGlassManager.setAccentColors(
                        t.glassPrimary,
                        t.glassSheen,
                        t.glassHot,
                      );
                      opticalGlassManager.triggerSympatheticWave('coral', {
                        excludeKeys: ['theme-switcher'],
                        delayMs: 20,
                        intensity: 1.05,
                      });
                    }}
                  >
                    <span
                      className="theme-swatch-dot"
                      style={{
                        backgroundColor: t.swatchHex,
                        boxShadow: active ? `0 0 10px ${t.swatchHex}` : undefined,
                      }}
                    />
                  </button>
                );
              })}
            </OpticalGlassSurface>

            <OpticalGlassSurface
              radius={9999}
              tone="neutral"
              surfaceKey="lang-toggle"
              className="lang-pill"
              role="group"
              aria-label={copy.langToolbarLabel}
            >
              {(['zh', 'en'] as const).map((lang) => {
                const active = locale === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    className={`lang-btn ${active ? 'lang-btn--active' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      if (locale === lang) return;
                      setLocale(lang);
                      opticalGlassManager.triggerSympatheticWave('coral', {
                        excludeKeys: ['lang-toggle'],
                        delayMs: 25,
                        intensity: 0.65,
                      });
                    }}
                  >
                    {lang === 'zh' ? '中' : 'EN'}
                  </button>
                );
              })}
            </OpticalGlassSurface>
          </div>
        </header>

        <SearchOverlay
          open={searchOpen}
          isolatedNodeIds={telemetry.isolatedNodeIds}
          locale={locale}
          accentTheme={accentTheme}
          onOpen={() => {
            setSelectedNodeId(null);
            setSearchOpen(true);
          }}
          onClose={() => setSearchOpen(false)}
          onSelectItem={handleSearchSelect}
        />

        {selectedNode && (
          <InspectorCard
            node={selectedNode}
            vectorEarth={vectorEarth}
            isIsolated={telemetry.isolatedNodeIds.has(selectedNode.id)}
            locale={locale}
            accentTheme={accentTheme}
            onClose={() => {
              setSelectedNodeId(null);
              setScenariosOpen(true);
            }}
            onToggleIsolate={handleToggleIsolate}
            onFlyToNode={(n) => engineRef.current?.flyTo(n.lat, n.lon, 1.76, 760)}
          />
        )}

        <TelemetryDock
          telemetry={telemetry}
          activeScenario={activeScenario}
          manualIsolatedCount={manualIsolatedIds.size}
          locale={locale}
          accentTheme={accentTheme}
          onClickPinnedArc={handleClickPinnedArc}
          onSelectNodeId={handleSelectNodeById}
        />

        <CameraControls
          activeChangeCount={activeChangeCount}
          locale={locale}
          onZoomOut={() => engineRef.current?.zoomOut()}
          onZoomIn={() => engineRef.current?.zoomIn()}
          onResetView={() => engineRef.current?.resetCamera()}
          onResetAll={handleResetAll}
        />

        <RightControlColumn
          visibility={visibility}
          telemetry={telemetry}
          activeScenarioId={activeScenarioId}
          scenariosOpen={scenariosOpen}
          locale={locale}
          accentTheme={accentTheme}
          onToggleScenariosOpen={handleToggleScenariosOpen}
          onToggleLayer={handleToggleLayer}
          onSelectScenario={handleSelectScenario}
        />
      </div>
    </main>
  );
}
