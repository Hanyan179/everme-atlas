import React, { useEffect, useImperativeHandle, useRef } from 'react';
import {
  type GlassTone,
  opticalGlassManager,
  type WaveTriggerOptions,
} from '../glass/opticalGlassManager';

export interface OpticalGlassSurfaceHandle {
  triggerWave: (opts?: WaveTriggerOptions) => void;
  getRootElement: () => HTMLDivElement | null;
}

interface OpticalGlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: GlassTone;
  radius?: number;
  ambient?: boolean;
  surfaceKey?: string;
  enterWave?: boolean;
  clickRefract?: boolean;
  children: React.ReactNode;
}

export const OpticalGlassSurface = React.forwardRef<
  OpticalGlassSurfaceHandle,
  OpticalGlassSurfaceProps
>(function OpticalGlassSurface(
  {
    tone = 'neutral',
    radius = 24,
    ambient = false,
    surfaceKey,
    enterWave = false,
    clickRefract = false,
    className = '',
    style,
    children,
    onPointerMove,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    ...rest
  },
  ref,
): React.ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const refractRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef({ tone, radius, ambient });
  const handleRef = useRef<ReturnType<typeof opticalGlassManager.register> | null>(null);

  configRef.current = { tone, radius, ambient };

  useImperativeHandle(
    ref,
    () => ({
      triggerWave: (opts) => {
        handleRef.current?.triggerWave(opts);
      },
      getRootElement: () => rootRef.current,
    }),
    [],
  );

  useEffect(() => {
    handleRef.current?.markDirty();
  }, [tone, radius, ambient]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handle = opticalGlassManager.register(
      canvas,
      refractRef.current,
      () => configRef.current,
      surfaceKey,
    );
    handleRef.current = handle;

    if (enterWave) {
      handle.triggerWave({
        mode: 'iris-enter',
        tone: configRef.current.tone,
        intensity: 1.25,
        durationMs: 760,
        refractBlur: true,
      });
    }

    return () => {
      handleRef.current = null;
      handle.unregister();
    };
  }, [surfaceKey, enterWave]);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (root && handleRef.current) {
      const rect = root.getBoundingClientRect();
      handleRef.current.setPointer(e.clientX - rect.left, e.clientY - rect.top, true);
    }
    onPointerMove?.(e);
  };

  const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    handleRef.current?.setPointer(0, 0, false);
    handleRef.current?.setPressing(0, 0, false);
    onPointerLeave?.(e);
  };

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (root && handleRef.current) {
      const rect = root.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      handleRef.current.setPressing(lx, ly, true);
      handleRef.current.triggerWave({
        originX: lx,
        originY: ly,
        mode: 'click',
        tone: configRef.current.tone === 'neutral' ? 'coral' : configRef.current.tone,
        intensity: 1.15,
        durationMs: 740,
        refractBlur: clickRefract,
      });
    }
    onPointerDown?.(e);
  };

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    handleRef.current?.setPressing(0, 0, false);
    onPointerUp?.(e);
  };

  const handleCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    handleRef.current?.setPressing(0, 0, false);
    onPointerCancel?.(e);
  };

  return (
    <div
      ref={rootRef}
      className={`dw-root ${className}`.trim()}
      style={{ borderRadius: radius >= 999 ? 9999 : radius, ...style }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      {...rest}
    >
      {children}
      <div ref={refractRef} className="dw-refract-ring" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className={`dw-canvas ${ambient ? 'dw-canvas--ambient' : ''}`.trim()}
        aria-hidden="true"
      />
    </div>
  );
});
