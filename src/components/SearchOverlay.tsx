import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type AtlasArc,
  type AtlasNode,
  type FocusScenario,
  getLocalizedNodes,
  getLocalizedPrimaryArcs,
  getLocalizedScenarios,
} from '../data/evermeAtlasData';
import { type AtlasLocale, UI_COPY } from '../i18n/locale';
import type { AccentThemeSpec } from '../theme/accentTheme';
import {
  OpticalGlassSurface,
  type OpticalGlassSurfaceHandle,
} from './OpticalGlassSurface';

export type SearchItem =
  | { type: 'node'; id: string; code: string; title: string; subtitle: string; tag: string; node: AtlasNode }
  | { type: 'arc'; id: string; code: string; title: string; subtitle: string; tag: string; arc: AtlasArc }
  | { type: 'scenario'; id: string; code: string; title: string; subtitle: string; tag: string; scenario: FocusScenario };

type FilterCategory = 'all' | 'landscape' | 'work' | 'arc' | 'scenario' | 'isolated';

interface SearchOverlayProps {
  open: boolean;
  isolatedNodeIds: ReadonlySet<string>;
  selectedNodeId: string | null;
  selectedArcId: string | null;
  activeScenarioIds: ReadonlySet<string>;
  locale: AtlasLocale;
  accentTheme: AccentThemeSpec;
  onOpen: () => void;
  onClose: () => void;
  onSelectItem: (item: SearchItem) => void;
}

export function SearchOverlay({
  open,
  isolatedNodeIds,
  selectedNodeId,
  selectedArcId,
  activeScenarioIds,
  locale,
  accentTheme,
  onOpen,
  onClose,
  onSelectItem,
}: SearchOverlayProps): React.ReactElement {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const popoverGlassRef = useRef<OpticalGlassSurfaceHandle | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorRect, setIndicatorRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, ready: false });

  const copy = UI_COPY[locale];

  const allItems = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = [];
    for (const n of getLocalizedNodes(locale)) {
      if (n.kind === 'note' && n.name.includes('#')) continue;
      items.push({
        type: 'node',
        id: n.id,
        code: n.code,
        title: n.name,
        subtitle: `${n.subtitle} · ${n.tags.join(' / ')}`,
        tag:
          n.kind === 'landscape'
            ? copy.tagLandscape
            : n.kind === 'work'
              ? copy.tagWork
              : copy.tagNote,
        node: n,
      });
    }
    for (const s of getLocalizedScenarios(locale)) {
      items.push({
        type: 'scenario',
        id: s.id,
        code: 'VIEW',
        title: s.title,
        subtitle: s.subtitle,
        tag: s.meta,
        scenario: s,
      });
    }
    for (const a of getLocalizedPrimaryArcs(locale)) {
      items.push({
        type: 'arc',
        id: a.id,
        code: 'ARC',
        title: a.label,
        subtitle: `${a.distanceKm.toLocaleString('en-US')} km · ${a.readLabel}`,
        tag: copy.tagArc,
        arc: a,
      });
    }
    return items;
  }, [locale, copy]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const isItemActive = (item: SearchItem) =>
      (item.type === 'node' && selectedNodeId === item.id) ||
      (item.type === 'arc' && selectedArcId === item.id) ||
      (item.type === 'scenario' && activeScenarioIds.has(item.id));

    const matched = allItems.filter((item) => {
      if (filter === 'landscape' && !(item.type === 'node' && item.node.kind === 'landscape')) {
        return false;
      }
      if (filter === 'work' && !(item.type === 'node' && item.node.kind === 'work')) {
        return false;
      }
      if (filter === 'arc' && item.type !== 'arc') return false;
      if (filter === 'scenario' && item.type !== 'scenario') return false;
      if (filter === 'isolated' && !(item.type === 'node' && isolatedNodeIds.has(item.id))) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
      );
    });

    if (!q && filter === 'all') {
      matched.sort((a, b) => Number(isItemActive(b)) - Number(isItemActive(a)));
    }
    return matched.slice(0, 20);
  }, [allItems, filter, query, isolatedNodeIds, selectedNodeId, selectedArcId, activeScenarioIds]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else {
      setQuery('');
      inputRef.current?.blur();
    }
  }, [open]);

  useEffect(() => {
    if (filter === 'isolated' && isolatedNodeIds.size === 0) {
      setFilter('all');
    }
  }, [filter, isolatedNodeIds.size]);

  useLayoutEffect(() => {
    if (!open) {
      setIndicatorRect((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const chipEl = chipRefs.current[filter];
    if (!chipEl) return;
    setIndicatorRect({
      left: chipEl.offsetLeft,
      top: chipEl.offsetTop,
      width: chipEl.offsetWidth,
      height: chipEl.offsetHeight,
      ready: true,
    });
  }, [open, filter, isolatedNodeIds.size, locale]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filter]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      onSelectItem(filtered[activeIndex]);
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const filterChips: Array<{ key: FilterCategory; label: string; count?: number }> = [
    { key: 'all', label: copy.chipAll },
    { key: 'landscape', label: copy.chipLandscape },
    { key: 'work', label: copy.chipWork },
    { key: 'arc', label: copy.chipArc },
    { key: 'scenario', label: copy.chipScenario },
  ];

  if (isolatedNodeIds.size > 0) {
    filterChips.push({
      key: 'isolated',
      label: copy.chipIsolated,
      count: isolatedNodeIds.size,
    });
  }

  return (
    <div ref={anchorRef} className="atlas-search-anchor" onKeyDown={handleKeyDown}>
      <OpticalGlassSurface
        radius={9999}
        tone={open ? 'coral' : 'neutral'}
        surfaceKey="search-bar"
        className={`atlas-search-bar ${open ? 'atlas-search-bar--open' : ''}`}
        onClick={() => {
          if (!open) onOpen();
          inputRef.current?.focus();
        }}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke={open ? accentTheme.ui : '#8e95a2'}
          strokeWidth="1.5"
          style={{ flexShrink: 0, transition: 'stroke 160ms ease' }}
        >
          <circle cx="7" cy="7" r="4.8" />
          <path d="M10.8 10.8L14 14" strokeLinecap="round" />
        </svg>

        <input
          ref={inputRef}
          type="text"
          className="atlas-search-input"
          value={query}
          onFocus={() => {
            if (!open) onOpen();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) onOpen();
          }}
          placeholder={copy.searchPlaceholder}
          aria-label={copy.searchAriaLabel}
        />

        <button
          type="button"
          className="hotkey-badge"
          onClick={(e) => {
            e.stopPropagation();
            if (open) {
              onClose();
            } else {
              onOpen();
            }
          }}
          aria-label={open ? copy.searchCloseAria : copy.searchOpenAria}
        >
          {open ? 'Esc' : '/'}
        </button>
      </OpticalGlassSurface>

      {open && (
        <OpticalGlassSurface
          ref={popoverGlassRef}
          radius={24}
          tone="coral"
          surfaceKey="search-popover"
          enterWave
          clickRefract
          className="atlas-search-popover"
          role="dialog"
          aria-label={copy.searchDialogLabel}
        >
          <div className="atlas-search-filters" role="tablist" aria-label={copy.searchFilterLabel}>
            {indicatorRect.ready && (
              <span
                className="ui-chip-indicator"
                aria-hidden="true"
                style={{
                  width: indicatorRect.width,
                  height: indicatorRect.height,
                  transform: `translate3d(${indicatorRect.left}px, ${indicatorRect.top}px, 0)`,
                }}
              />
            )}
            {filterChips.map((opt) => (
              <button
                key={opt.key}
                ref={(el) => {
                  chipRefs.current[opt.key] = el;
                }}
                type="button"
                role="tab"
                aria-selected={filter === opt.key}
                className={`ui-chip ${filter === opt.key ? 'ui-chip--active' : ''}`}
                onClick={(e) => {
                  setFilter(opt.key);
                  const popRoot = popoverGlassRef.current?.getRootElement();
                  const chipRect = e.currentTarget.getBoundingClientRect();
                  let originX: number | undefined;
                  let originY: number | undefined;
                  if (popRoot) {
                    const popRect = popRoot.getBoundingClientRect();
                    originX =
                      e.clientX > 0
                        ? e.clientX - popRect.left
                        : chipRect.left - popRect.left + chipRect.width * 0.5;
                    originY =
                      e.clientY > 0
                        ? e.clientY - popRect.top
                        : chipRect.top - popRect.top + chipRect.height * 0.5;
                  }
                  popoverGlassRef.current?.triggerWave({
                    originX,
                    originY,
                    mode: 'iris-enter',
                    tone: opt.key === 'isolated' ? 'silver' : 'coral',
                    intensity: 1.42,
                    durationMs: 680,
                    refractBlur: true,
                  });
                }}
              >
                <span>{opt.label}</span>
                {opt.count !== undefined && (
                  <span className="ui-chip-count">{opt.count}</span>
                )}
              </button>
            ))}
          </div>

          <div className="ui-scroll-fade-wrap">
            <div className="atlas-search-list" role="listbox">
              {filtered.length === 0 ? (
                <div className="search-empty">{copy.searchEmpty(query)}</div>
              ) : (
                filtered.map((item, idx) => {
                  const isIso = item.type === 'node' && isolatedNodeIds.has(item.id);
                  const isSelected =
                    (item.type === 'node' && selectedNodeId === item.id) ||
                    (item.type === 'arc' && selectedArcId === item.id) ||
                    (item.type === 'scenario' && activeScenarioIds.has(item.id));
                  return (
                    <button
                      key={`${item.type}-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      className={`ui-list-item ${
                        idx === activeIndex ? 'ui-list-item--active' : ''
                      } ${isSelected ? 'ui-list-item--checked' : ''}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectItem(item);
                        onClose();
                      }}
                    >
                      <span
                        className={`ui-code-badge ${isIso ? 'ui-code-badge--isolated' : ''}`}
                      >
                        {item.code}
                      </span>
                      <span className="search-result-body">
                        <span className="search-result-title" style={{ display: 'block' }}>
                          {item.title}
                        </span>
                        <span className="search-result-sub" style={{ display: 'block' }}>
                          {item.subtitle}
                        </span>
                      </span>
                      <span className="search-result-meta-col">
                        {isSelected && (
                          <span
                            className="search-active-check"
                            aria-label={copy.searchActiveCheckAria}
                          >
                            ✓
                          </span>
                        )}
                        <span className="search-result-tag">
                          {isIso ? copy.tagIsolatedShort : item.tag}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </OpticalGlassSurface>
      )}
    </div>
  );
}
