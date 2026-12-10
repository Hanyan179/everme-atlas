import React, { useEffect, useMemo, useRef } from 'react';

interface RollingOdometerProps {
  value: string;
}

interface SpinDigitColumnProps {
  digit: number;
  colIdx: number;
  directionHint: -1 | 0 | 1;
}

const STIFFNESS = 185;
const DAMPING = 22.0;

/**
 * Spring-damped mechanical digit column mutating 3 persistent DOM spans directly in RAF
 * (0 React re-renders per frame while rolling).
 */
function SpinDigitColumn({
  digit,
  colIdx,
  directionHint,
}: SpinDigitColumnProps): React.ReactElement {
  const colRef = useRef<HTMLSpanElement | null>(null);
  const prevSpanRef = useRef<HTMLSpanElement | null>(null);
  const curSpanRef = useRef<HTMLSpanElement | null>(null);
  const nextSpanRef = useRef<HTMLSpanElement | null>(null);

  const posRef = useRef<number>(digit);
  const velRef = useRef<number>(0);
  const targetRef = useRef<number>(digit);
  const lastDigitRef = useRef<number>(digit);
  const startAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const paintSettled = (finalDigit: number) => {
    const col = colRef.current;
    const prevEl = prevSpanRef.current;
    const curEl = curSpanRef.current;
    const nextEl = nextSpanRef.current;
    if (!col || !prevEl || !curEl || !nextEl) return;

    col.classList.remove('spin-col--rolling');
    prevEl.style.display = 'none';
    nextEl.style.display = 'none';

    curEl.textContent = String(finalDigit);
    curEl.style.display = 'flex';
    curEl.style.transform = 'none';
    curEl.style.opacity = '1';
    curEl.style.filter = 'none';
    curEl.style.zIndex = '200';
  };

  const paintFrame = (pos: number, vel: number) => {
    const col = colRef.current;
    const refs = [prevSpanRef.current, curSpanRef.current, nextSpanRef.current];
    if (!col || !refs[0] || !refs[1] || !refs[2]) return;

    col.classList.add('spin-col--rolling');
    const base = Math.floor(pos);
    const frac = pos - base;
    const offsets = [-1, 0, 1] as const;

    for (let i = 0; i < 3; i += 1) {
      const el = refs[i]!;
      const rel = offsets[i] - frac;
      if (Math.abs(rel) > 1.08) {
        el.style.display = 'none';
        continue;
      }
      const val = (((base + offsets[i]) % 10) + 10) % 10;
      const yPx = rel * 44;
      const depthScale = Math.max(0.84, 1 - Math.abs(rel) * 0.14);
      const opacity = Math.max(0, 1 - Math.abs(rel) * 1.45);
      const blurPx = Math.min(1.65, Math.abs(vel) * 0.12 + Math.abs(rel) * 0.55);

      el.textContent = String(val);
      el.style.display = 'flex';
      el.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0) scale(${depthScale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.filter = blurPx > 0.10 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      el.style.zIndex = String(Math.round(200 - Math.abs(rel) * 100));
    }
  };

  useEffect(() => {
    paintSettled(digit);
  }, []);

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
      paintSettled(digit);
      return;
    }

    let delta = digit - prevDigit;
    if (directionHint < 0 && delta > 0) {
      delta -= 10;
    } else if (directionHint > 0 && delta < 0) {
      delta += 10;
    }

    targetRef.current = targetRef.current + delta;
    startAtRef.current = performance.now() + colIdx * 30;

    if (rafRef.current !== null) return;

    let lastMs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastMs) * 0.001));
      lastMs = now;

      if (now < startAtRef.current) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      const diff = targetRef.current - posRef.current;
      const accel = STIFFNESS * diff - DAMPING * velRef.current;
      velRef.current += accel * dt;
      posRef.current += velRef.current * dt;

      const settled =
        Math.abs(targetRef.current - posRef.current) < 0.005 &&
        Math.abs(velRef.current) < 0.03;

      if (settled) {
        posRef.current = digit;
        targetRef.current = digit;
        velRef.current = 0;
        rafRef.current = null;
        paintSettled(digit);
        return;
      }

      paintFrame(posRef.current, velRef.current);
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

  return (
    <span ref={colRef} className="spin-col" aria-hidden="true">
      <span ref={prevSpanRef} className="spin-digit" style={{ display: 'none' }} />
      <span ref={curSpanRef} className="spin-digit spin-digit--settled">
        {digit}
      </span>
      <span ref={nextSpanRef} className="spin-digit" style={{ display: 'none' }} />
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
