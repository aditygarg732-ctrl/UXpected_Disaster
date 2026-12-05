import { useEffect, useRef, useState } from 'react';
import { SOLID_BG_PALETTE } from '../utils/chaos';

function pickDifferentColor(currentColor) {
  const candidates = SOLID_BG_PALETTE.filter((c) => c !== currentColor);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function SolidBackground({ prefersReducedMotion = false }) {
  const [color, setColor] = useState(
    () => SOLID_BG_PALETTE[Math.floor(Math.random() * SOLID_BG_PALETTE.length)]
  );
  const colorRef = useRef(color);

  useEffect(() => {
    colorRef.current = color;
  }, [color]);

  useEffect(() => {
    let timerId = null;

    const scheduleNext = () => {
      const minDelay = prefersReducedMotion ? 5000 : 2000;
      const maxDelay = prefersReducedMotion ? 9000 : 5000;
      const delay = minDelay + Math.random() * (maxDelay - minDelay);

      timerId = setTimeout(() => {
        const next = pickDifferentColor(colorRef.current);
        colorRef.current = next;
        setColor(next);
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };
  }, [prefersReducedMotion]);

  return (
    <div
      data-testid="global-solid-bg"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        minHeight: '100dvh',
        backgroundColor: color,
        transition: 'background-color 600ms ease',
        pointerEvents: 'none',
      }}
    />
  );
}
