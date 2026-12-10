import React, { useEffect, useMemo, useRef, useState } from 'react';

interface RollingOdometerProps {
  value: string;
}

interface SpinDigitColumnProps {
  digit: number;
  colIdx: number;
  directionHint: -1 | 0 | 1;
}

const STIFFNESS = 82;
const DAMPING = 14.8;

function SpinDigitColumn({
  digit,
  colIdx,
  directionHint,
}: SpinDigitColumnProps): React.ReactElement {
  const posRef = useRef<number>(digit);
  const velRef = useRef<number>(0);
  const targetRef = useRef<number>(digit);
  const lastDigitRef = useRef<number>(digit);
  const startAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const [renderState, setRenderState] = useState<{
    pos: number;
    vel: number;
    settled: boolean;
  }>({ pos: digit, vel: 0, settled: true });

  useEffect(() => {
    if (digit === lastDigitRef.current) return;

    const prevDigit = lastDigitRef.current;
    lastDigitRef.current = digit;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      posRef.current = digit;
      velRef.current = 0;
      targetRef.current = digit;
      setRenderState({ pos: digit, vel: 0, settled: true });
      return;
    }

    let delta = digit - prevDigit;
    if (directionHint < 0 && delta > 0) {
      delta -= 10;
    } else if (directionHint > 0 && delta < 0) {
      delta += 10;
    }

    targetRef.current = targetRef.current + delta;
    startAtRef.current = performance.now() + colIdx * 55;

    if (rafRef.current !== null) return;

    let lastMs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastMs) * 0.001));
      lastMs = now;

      if (now < startAtRef.current) {
        setRenderState({ pos: posRef.current, vel: velRef.current, settled: false });
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      const diff = targetRef.current - posRef.current;
      const accel = STIFFNESS * diff - DAMPING * velRef.current;
      velRef.current += accel * dt;
      posRef.current += velRef.current * dt;

      const settled =
        Math.abs(targetRef.current - posRef.current) < 0.004 &&
        Math.abs(velRef.current) < 0.025;

      if (settled) {
        posRef.current = digit;
        targetRef.current = digit;
        velRef.current = 0;
        rafRef.current = null;
        setRenderState({ pos: digit, vel: 0, settled: true });
        return;
      }

      setRenderState({ pos: posRef.current, vel: velRef.current, settled: false });
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [digit, colIdx, directionHint]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  if (renderState.settled) {
    return (
      <span className="spin-col" aria-hidden="true">
        <span className="spin-digit spin-digit--settled">{digit}</span>
      </span>
    );
  }

  const base = Math.floor(renderState.pos);
  const frac = renderState.pos - base;
  const offsets = [-1, 0, 1, 2];

  return (
    <span className="spin-col spin-col--rolling" aria-hidden="true">
      {offsets.map((dOff) => {
        const rel = dOff - frac;
        if (Math.abs(rel) > 1.08) return null;
        const val = (((base + dOff) % 10) + 10) % 10;
        const yPx = rel * 24;
        const depthScale = Math.max(0.84, 1 - Math.abs(rel) * 0.14);
        const opacity = Math.max(0, 1 - Math.abs(rel) * 1.15);
        const blurPx = Math.min(2.4, Math.abs(renderState.vel) * 0.22 + Math.abs(rel) * 0.72);
        const zIndex = Math.round(200 - Math.abs(rel) * 100);

        return (
          <span
            key={dOff}
            className="spin-digit"
            style={{
              transform: `translate3d(0, ${yPx.toFixed(2)}px, 0) scale(${depthScale.toFixed(3)})`,
              opacity: Number(opacity.toFixed(3)),
              filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
              zIndex,
            }}
          >
            {val}
          </span>
        );
      })}
    </span>
  );
}

export function RollingOdometer({ value }: RollingOdometerProps): React.ReactElement {
  const prevNumericRef = useRef<number | null>(null);
  const numericVal = useMemo(() => {
    const parsed = Number.parseFloat(value.replace(/[^\d.-]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }, [value]);

  let directionHint: -1 | 0 | 1 = 0;
  if (prevNumericRef.current !== null && Math.abs(numericVal - prevNumericRef.current) > 1e-4) {
    directionHint = numericVal > prevNumericRef.current ? 1 : -1;
  }

  useEffect(() => {
    prevNumericRef.current = numericVal;
  }, [numericVal]);

  const chars = value.split('');
  let numericIdx = 0;

  return (
    <span className="odometer" aria-label={value}>
      {chars.map((char, idx) => {
        const digit = Number(char);
        if (char >= '0' && char <= '9' && Number.isInteger(digit)) {
          const curCol = numericIdx;
          numericIdx += 1;
          return (
            <SpinDigitColumn
              key={`col-${chars.length - idx}`}
              digit={digit}
              colIdx={curCol}
              directionHint={directionHint}
            />
          );
        }
        return (
          <span key={`sep-${chars.length - idx}-${char}`} className="odometer-sep" aria-hidden="true">
            {char}
          </span>
        );
      })}
    </span>
  );
}
