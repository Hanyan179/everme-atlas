import React, { useEffect, useRef } from 'react';
import { opticalGlassManager } from '../glass/opticalGlassManager';
import { type AtlasLocale, UI_COPY } from '../i18n/locale';
import {
  OpticalGlassSurface,
  type OpticalGlassSurfaceHandle,
} from './OpticalGlassSurface';

interface CameraControlsProps {
  activeChangeCount: number;
  locale: AtlasLocale;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onResetView: () => void;
  onResetAll: () => void;
}

export function CameraControls({
  activeChangeCount,
  locale,
  onZoomOut,
  onZoomIn,
  onResetView,
  onResetAll,
}: CameraControlsProps): React.ReactElement {
  const resetGlassRef = useRef<OpticalGlassSurfaceHandle | null>(null);
  const prevCountRef = useRef<number>(activeChangeCount);
  const copy = UI_COPY[locale];

  useEffect(() => {
    const prev = prevCountRef.current;
    prevCountRef.current = activeChangeCount;
    if (activeChangeCount > 0 && prev > 0 && prev !== activeChangeCount) {
      resetGlassRef.current?.triggerWave({
        mode: 'state-flip',
        tone: 'coral',
        intensity: 1.28,
        durationMs: 820,
        refractBlur: false,
      });
    }
  }, [activeChangeCount]);

  return (
    <div className="camera-dock" aria-label={copy.cameraAria}>
      <OpticalGlassSurface
        radius={9999}
        tone="neutral"
        surfaceKey="camera-capsule"
        className="camera-capsule"
      >
        <button
          type="button"
          className="camera-btn"
          onClick={onZoomOut}
          title={copy.zoomOutTitle}
          aria-label={copy.zoomOutAria}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 7h8" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          className="camera-btn"
          onClick={onZoomIn}
          title={copy.zoomInTitle}
          aria-label={copy.zoomInAria}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M7 3v8M3 7h8" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          className="camera-btn"
          onClick={onResetView}
          title={copy.resetViewTitle}
          aria-label={copy.resetViewAria}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.45">
            <path d="M2.6 6.8a4.5 4.5 0 1 1 1.2 3.1" strokeLinecap="round" />
            <path d="M2.2 4.3v2.7h2.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </OpticalGlassSurface>

      {activeChangeCount > 0 && (
        <OpticalGlassSurface
          ref={resetGlassRef}
          radius={9999}
          tone="neutral"
          surfaceKey="reset-capsule"
          enterWave
          className="reset-capsule-shell"
        >
          <button
            type="button"
            className="reset-capsule"
            onClick={() => {
              onResetAll();
              opticalGlassManager.triggerSympatheticWave('neutral', {
                excludeKeys: ['reset-capsule'],
                delayMs: 35,
                intensity: 0.82,
              });
            }}
            title={copy.resetAllTitle}
          >
            <span>{copy.resetAllText}</span>
            <span className="reset-count-badge">{activeChangeCount}</span>
          </button>
        </OpticalGlassSurface>
      )}
    </div>
  );
}
