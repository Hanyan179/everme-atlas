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
  type AtlasArc,
  type AtlasNode,
  computeAtlasState,
  type FocusScenario,
  type LayerVisibility,
  localizeArc,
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

function computeArcMidpoint(arc: AtlasArc): { lat: number; lon: number } | null {
  const from = NODE_BY_ID.get(arc.fromId);
  const to = NODE_BY_ID.get(arc.toId);
  if (!from || !to) return null;

  const toRad = Math.PI / 180;
  const fLat = from.lat * toRad;
  const fLon = from.lon * toRad;
  const tLat = to.lat * toRad;
  const tLon = to.lon * toRad;

  const fx = Math.cos(fLat) * Math.cos(fLon);
  const fy = Math.sin(fLat);
  const fz = Math.cos(fLat) * Math.sin(fLon);
  const tx = Math.cos(tLat) * Math.cos(tLon);
  const ty = Math.sin(tLat);
  const tz = Math.cos(tLat) * Math.sin(tLon);

  const mx = fx + tx;
  const my = fy + ty;
  const mz = fz + tz;
  const len = Math.hypot(mx, my, mz);
  if (len < 1e-4) {
    return { lat: (from.lat + to.lat) * 0.5, lon: (from.lon + to.lon) * 0.5 };
  }
  const lat = (Math.asin(Math.max(-1, Math.min(1, my / len))) * 180) / Math.PI;
  const lon = (Math.atan2(mz, mx) * 180) / Math.PI;
  return { lat, lon };
}

export function App(): React.ReactElement {
  const globeHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EvermeGlobeEngine | null>(null);

  const [engine, setEngine] = useState<EvermeGlobeEngine | null>(null);
  const [vectorEarth, setVectorEarth] = useState<VectorEarthData | null>(null);

  const [locale, setLocale] = useState<AtlasLocale>(() => getInitialLocale());
  const [themeId, setThemeId] = useState<AccentThemeId>(() => getInitialTheme());

  const [activeScenarioIds, setActiveScenarioIds] = useState<Set<string>>(() => new Set());
  const [manualIsolatedIds, setManualIsolatedIds] = useState<Set<string>>(() => new Set());
  const [manualRestoredIds, setManualRestoredIds] = useState<Set<string>>(() => new Set());
  const [manualSeveredArcIds, setManualSeveredArcIds] = useState<Set<string>>(() => new Set());
  const [manualRestoredArcIds, setManualRestoredArcIds] = useState<Set<string>>(() => new Set());
  const [soloLayer, setSoloLayer] = useState<keyof LayerVisibility | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedArcId, setSelectedArcId] = useState<string | null>(null);
  const [pinnedArcOverrideId, setPinnedArcOverrideId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<AtlasNode | null>(null);
  const [hoveredArc, setHoveredArc] = useState<AtlasArc | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(true);
  const [resetToken, setResetToken] = useState(0);

  const accentTheme = ACCENT_THEMES[themeId];
  const copy = UI_COPY[locale];

  const visibility = useMemo<LayerVisibility>(
    () =>
      soloLayer === null
        ? DEFAULT_VISIBILITY
        : {
            landscapes: soloLayer === 'landscapes',
            works: soloLayer === 'works',
            routes: soloLayer === 'routes',
            notes: soloLayer === 'notes',
          },
    [soloLayer],
  );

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

  const activeScenarios = useMemo(() => {
    const list: FocusScenario[] = [];
    for (const id of activeScenarioIds) {
      const sc = SCENARIO_BY_ID.get(id);
      if (sc) list.push(sc);
    }
    return list;
  }, [activeScenarioIds]);

  const primaryScenario =
    activeScenarios.length > 0 ? activeScenarios[activeScenarios.length - 1] : null;

  const baseTelemetry = useMemo(
    () =>
      computeAtlasState(
        activeScenarios,
        manualIsolatedIds,
        manualRestoredIds,
        locale,
        manualSeveredArcIds,
        manualRestoredArcIds,
      ),
    [
      activeScenarios,
      manualIsolatedIds,
      manualRestoredIds,
      locale,
      manualSeveredArcIds,
      manualRestoredArcIds,
    ],
  );

  const telemetry = useMemo(() => {
    if (!pinnedArcOverrideId) return baseTelemetry;
    const override = ARC_BY_ID.get(pinnedArcOverrideId);
    if (!override) return baseTelemetry;
    return { ...baseTelemetry, pinnedArc: localizeArc(override, locale) };
  }, [baseTelemetry, pinnedArcOverrideId, locale]);

  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;

  const selectedNode = useMemo(
    () => (selectedNodeId ? NODE_BY_ID.get(selectedNodeId) ?? null : null),
    [selectedNodeId],
  );

  const selectedArc = useMemo(
    () => (selectedArcId ? ARC_BY_ID.get(selectedArcId) ?? null : null),
    [selectedArcId],
  );

  const handleSelectNode = useCallback((node: AtlasNode | null) => {
    setSelectedNodeId(node ? node.id : null);
    if (node) {
      setSelectedArcId(null);
      setSearchOpen(false);
      setScenariosOpen(false);
      const isIso = telemetryRef.current.isolatedNodeIds.has(node.id);
      engineRef.current?.triggerSurfacePulse(node.lat, node.lon, isIso);
      engineRef.current?.flyTo(node.lat, node.lon, 1.88, 640);
    } else {
      setScenariosOpen(true);
    }
  }, []);

  const handleSelectArc = useCallback((arc: AtlasArc | null) => {
    setSelectedArcId(arc ? arc.id : null);
    if (arc) {
      setSelectedNodeId(null);
      setSearchOpen(false);
      setScenariosOpen(false);
      const mid = computeArcMidpoint(arc);
      if (mid) {
        const isSev = telemetryRef.current.severedArcIds.has(arc.id);
        engineRef.current?.triggerSurfacePulse(mid.lat, mid.lon, isSev);
        engineRef.current?.flyTo(mid.lat, mid.lon, 2.38, 640);
      }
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
      onHoverNode: (node) => {
        setHoveredNode(node);
        if (node) setHoveredArc(null);
      },
      onHoverArc: (arc) => {
        setHoveredArc(arc);
      },
      onSelectNode: (node) => {
        handleSelectNode(node);
      },
      onSelectArc: (arc) => {
        handleSelectArc(arc);
      },
    });

    engineRef.current = instance;
    setEngine(instance);

    return () => {
      engineRef.current = null;
      setEngine(null);
      instance.destroy();
    };
  }, [handleSelectNode, handleSelectArc]);

  // Synchronize reactive HUD state to 3D shaders & attribute buffers
  useEffect(() => {
    if (!engine) return;

    const focusedNodeIds = new Set<string>(telemetry.focusedNodeIds);
    const highlightedArcIds = new Set<string>(telemetry.highlightedArcIds);
    if (selectedNode) {
      focusedNodeIds.add(selectedNode.id);
    }
    if (selectedArc) {
      highlightedArcIds.add(selectedArc.id);
      focusedNodeIds.add(selectedArc.fromId);
      focusedNodeIds.add(selectedArc.toId);
    }

    const focusCenter = selectedNode
      ? { lat: selectedNode.lat, lon: selectedNode.lon }
      : selectedArc
        ? computeArcMidpoint(selectedArc)
        : primaryScenario
          ? { lat: primaryScenario.camera.lat, lon: primaryScenario.camera.lon }
          : null;

    const hasPulseBoost =
      activeScenarioIds.has('comet-fleet') || activeScenarioIds.has('year-2026-pulse');

    engine.setVisualState({
      visibility,
      focusedNodeIds,
      isolatedNodeIds: telemetry.isolatedNodeIds,
      highlightedArcIds,
      severedArcIds: telemetry.severedArcIds,
      reroutedArcIds: telemetry.reroutedArcIds,
      selectedNodeId,
      selectedArcId,
      hoveredNodeId: hoveredNode?.id ?? null,
      hoveredArcId: hoveredArc?.id ?? null,
      hasActiveFocus:
        activeScenarioIds.size > 0 ||
        manualIsolatedIds.size > 0 ||
        manualSeveredArcIds.size > 0 ||
        Boolean(selectedArc),
      focusCenter,
      pulseBoost: hasPulseBoost ? 1.55 : 1,
    });
  }, [
    engine,
    visibility,
    telemetry,
    selectedNode,
    selectedArc,
    hoveredNode,
    hoveredArc,
    primaryScenario,
    activeScenarioIds,
    selectedNodeId,
    selectedArcId,
    manualIsolatedIds.size,
    manualSeveredArcIds.size,
  ]);

  const handleToggleSoloLayer = useCallback((key: keyof LayerVisibility) => {
    setSoloLayer((prev) => (prev === key ? null : key));
    opticalGlassManager.triggerSympatheticWave('neutral', {
      delayMs: 28,
      intensity: 0.65,
    });
  }, []);

  const activeScenarioIdsRef = useRef(activeScenarioIds);
  activeScenarioIdsRef.current = activeScenarioIds;

  const handleSelectScenario = useCallback(
    (scenario: FocusScenario) => {
      setPinnedArcOverrideId(null);
      setManualRestoredIds(new Set());
      setManualRestoredArcIds(new Set());

      const prev = activeScenarioIdsRef.current;
      const next = new Set(prev);

      if (next.has(scenario.id)) {
        next.delete(scenario.id);
        setActiveScenarioIds(next);
        if (next.size === 0) {
          engineRef.current?.resetCamera();
          opticalGlassManager.triggerSympatheticWave('neutral', {
            delayMs: 32,
            intensity: 0.72,
          });
        } else {
          const lastId = [...next][next.size - 1];
          const fallbackSc = SCENARIO_BY_ID.get(lastId);
          if (fallbackSc) {
            engineRef.current?.flyTo(
              fallbackSc.camera.lat,
              fallbackSc.camera.lon,
              fallbackSc.camera.distance,
              660,
            );
          }
        }
        return;
      }

      next.add(scenario.id);
      setActiveScenarioIds(next);
      setSelectedNodeId(null);
      setSelectedArcId(null);
      setScenariosOpen(true);
      const tone = scenario.isolatedNodeIds.length > 0 ? 'silver' : 'coral';
      engineRef.current?.flyTo(
        scenario.camera.lat,
        scenario.camera.lon,
        scenario.camera.distance,
        680,
      );
      opticalGlassManager.triggerSympatheticWave(tone, {
        delayMs: 36,
        intensity: 0.92,
      });
    },
    [],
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

  const handleToggleIsolateArc = useCallback(
    (arcId: string) => {
      const currentlySevered = telemetry.severedArcIds.has(arcId);
      if (currentlySevered) {
        setManualSeveredArcIds((prev) => {
          const next = new Set(prev);
          next.delete(arcId);
          return next;
        });
        setManualRestoredArcIds((prev) => {
          const next = new Set(prev);
          next.add(arcId);
          return next;
        });
      } else {
        setManualRestoredArcIds((prev) => {
          const next = new Set(prev);
          next.delete(arcId);
          return next;
        });
        setManualSeveredArcIds((prev) => {
          const next = new Set(prev);
          next.add(arcId);
          return next;
        });
      }
    },
    [telemetry.severedArcIds],
  );

  const handleTogglePinnedInspector = useCallback(() => {
    const targetArc = telemetry.pinnedArc;
    if (selectedArcId === targetArc.id) {
      handleSelectArc(null);
    } else {
      handleSelectArc(targetArc);
    }
  }, [telemetry.pinnedArc, selectedArcId, handleSelectArc]);

  const handleSearchSelect = useCallback(
    (item: SearchItem) => {
      if (item.type === 'scenario') {
        handleSelectScenario(item.scenario);
      } else if (item.type === 'node') {
        handleSelectNode(item.node);
      } else if (item.type === 'arc') {
        setPinnedArcOverrideId(item.arc.id);
        handleSelectArc(item.arc);
      }
    },
    [handleSelectScenario, handleSelectNode, handleSelectArc],
  );

  const handleResetAll = useCallback(() => {
    setActiveScenarioIds(new Set());
    setManualIsolatedIds(new Set());
    setManualRestoredIds(new Set());
    setManualSeveredArcIds(new Set());
    setManualRestoredArcIds(new Set());
    setSelectedNodeId(null);
    setSelectedArcId(null);
    setScenariosOpen(true);
    setPinnedArcOverrideId(null);
    setSoloLayer(null);
    setResetToken((prev) => prev + 1);
    engineRef.current?.resetCamera();
  }, []);

  const handleToggleScenariosOpen = useCallback(() => {
    setScenariosOpen((prev) => {
      const next = !prev;
      if (next) {
        setSelectedNodeId(null);
        setSelectedArcId(null);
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
        setSelectedArcId(null);
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
        } else if (selectedNodeId || selectedArcId) {
          setSelectedNodeId(null);
          setSelectedArcId(null);
          setScenariosOpen(true);
        } else if (activeScenarioIds.size > 0) {
          setActiveScenarioIds(new Set());
          engineRef.current?.resetCamera();
        } else if (soloLayer !== null) {
          setSoloLayer(null);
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
  }, [searchOpen, selectedNodeId, selectedArcId, activeScenarioIds.size, soloLayer]);

  const activeChangeCount =
    activeScenarioIds.size +
    manualIsolatedIds.size +
    manualRestoredIds.size +
    manualSeveredArcIds.size +
    manualRestoredArcIds.size +
    (soloLayer !== null ? 1 : 0) +
    (pinnedArcOverrideId ? 1 : 0);

  return (
    <main className="app-shell">
      <div className="ambient-wash" aria-hidden="true" />

      <div ref={globeHostRef} className="globe-world-shell" />

      <SpatialCalloutLayer
        engine={engine}
        callouts={telemetry.callouts}
        isolatedNodeIds={telemetry.isolatedNodeIds}
        severedArcIds={telemetry.severedArcIds}
        hoveredNode={hoveredNode}
        hoveredArc={hoveredArc}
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
          selectedNodeId={selectedNodeId}
          selectedArcId={selectedArcId}
          activeScenarioIds={activeScenarioIds}
          locale={locale}
          accentTheme={accentTheme}
          onOpen={() => {
            setSelectedNodeId(null);
            setSelectedArcId(null);
            setSearchOpen(true);
          }}
          onClose={() => setSearchOpen(false)}
          onSelectItem={handleSearchSelect}
        />

        {(selectedNode || selectedArc) && (
          <InspectorCard
            node={selectedNode}
            arc={selectedArc}
            vectorEarth={vectorEarth}
            isIsolated={
              selectedNode
                ? telemetry.isolatedNodeIds.has(selectedNode.id)
                : selectedArc
                  ? telemetry.severedArcIds.has(selectedArc.id)
                  : false
            }
            locale={locale}
            accentTheme={accentTheme}
            onClose={() => {
              setSelectedNodeId(null);
              setSelectedArcId(null);
              setScenariosOpen(true);
            }}
            onToggleIsolate={handleToggleIsolate}
            onToggleIsolateArc={handleToggleIsolateArc}
            onFlyToNode={(n) => {
              engineRef.current?.triggerSurfacePulse(
                n.lat,
                n.lon,
                telemetry.isolatedNodeIds.has(n.id),
              );
              engineRef.current?.flyTo(n.lat, n.lon, 1.76, 640);
            }}
            onFlyToArc={(a) => {
              const mid = computeArcMidpoint(a);
              if (mid) {
                engineRef.current?.triggerSurfacePulse(
                  mid.lat,
                  mid.lon,
                  telemetry.severedArcIds.has(a.id),
                );
                engineRef.current?.flyTo(mid.lat, mid.lon, 2.25, 640);
              }
            }}
          />
        )}

        <TelemetryDock
          telemetry={telemetry}
          activeScenarios={activeScenarios}
          manualIsolatedCount={manualIsolatedIds.size}
          manualSeveredCount={manualSeveredArcIds.size}
          pinnedArcSelected={selectedArcId === telemetry.pinnedArc.id}
          resetToken={resetToken}
          locale={locale}
          accentTheme={accentTheme}
          onTogglePinnedInspector={handleTogglePinnedInspector}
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
          soloLayer={soloLayer}
          telemetry={telemetry}
          activeScenarioIds={activeScenarioIds}
          scenariosOpen={scenariosOpen}
          locale={locale}
          accentTheme={accentTheme}
          onToggleScenariosOpen={handleToggleScenariosOpen}
          onToggleSoloLayer={handleToggleSoloLayer}
          onSelectScenario={handleSelectScenario}
        />
      </div>
    </main>
  );
}
