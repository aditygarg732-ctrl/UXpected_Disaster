import { useCallback, useEffect, useRef } from 'react';

const VIEWPORT_MARGIN = 16;
const MAX_ROT_DEG = 3;

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function computeSafeBounds(anchorEl) {
  if (typeof window === 'undefined' || !anchorEl) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = anchorEl.getBoundingClientRect();

  // Extra padding so +/-3 deg rotation never clips inside the 16px margin
  const maxRad = (MAX_ROT_DEG * Math.PI) / 180;
  const rotPadX = (rect.height * Math.sin(maxRad)) / 2;
  const rotPadY = (rect.width * Math.sin(maxRad)) / 2;

  let minX = VIEWPORT_MARGIN + rotPadX - rect.left;
  let maxX = vw - VIEWPORT_MARGIN - rotPadX - rect.right;
  if (maxX < minX) {
    minX = 0;
    maxX = 0;
  }

  let minY = VIEWPORT_MARGIN + rotPadY - rect.top;
  let maxY = vh - VIEWPORT_MARGIN - rotPadY - rect.bottom;
  if (maxY < minY) {
    minY = 0;
    maxY = 0;
  }

  return { minX, maxX, minY, maxY };
}

export default function PlatformWrapper({
  children,
  isPausedByDrag = false,
  prefersReducedMotion = false,
}) {
  const anchorRef = useRef(null);
  const movingRef = useRef(null);

  const posRef = useRef({ x: 0, y: 0, rot: 0 });
  const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0 });
  const wasPausedRef = useRef(false);

  const rafIdRef = useRef(null);
  const idleTimerRef = useRef(null);
  const burstTimerRef = useRef(null);
  const midwayTimerRef = useRef(null);
  const resumeTimerRef = useRef(null);

  const applyTransform = useCallback(() => {
    const el = movingRef.current;
    if (!el) return;
    const { x, y, rot } = posRef.current;
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  }, []);

  const refreshBoundsAndClamp = useCallback(() => {
    const bounds = computeSafeBounds(anchorRef.current);
    boundsRef.current = bounds;
    posRef.current.x = clamp(posRef.current.x, bounds.minX, bounds.maxX);
    posRef.current.y = clamp(posRef.current.y, bounds.minY, bounds.maxY);
    posRef.current.rot = clamp(posRef.current.rot, -MAX_ROT_DEG, MAX_ROT_DEG);
    applyTransform();
  }, [applyTransform]);

  // Recalculate viewport bounds on resize, orientation change, and card size changes
  useEffect(() => {
    refreshBoundsAndClamp();

    let orientTimer = null;
    const handleResize = () => {
      refreshBoundsAndClamp();
    };
    const handleOrientation = () => {
      refreshBoundsAndClamp();
      if (orientTimer !== null) clearTimeout(orientTimer);
      orientTimer = setTimeout(refreshBoundsAndClamp, 120);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientation);

    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && anchorRef.current) {
      observer = new ResizeObserver(refreshBoundsAndClamp);
      observer.observe(anchorRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientation);
      if (orientTimer !== null) clearTimeout(orientTimer);
      if (observer) observer.disconnect();
    };
  }, [refreshBoundsAndClamp]);

  // Random burst drift controller (pauses on drag, resumes 1s after release, disabled for reduced motion)
  useEffect(() => {
    const clearAllMotion = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      if (burstTimerRef.current !== null) {
        clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
      if (midwayTimerRef.current !== null) {
        clearTimeout(midwayTimerRef.current);
        midwayTimerRef.current = null;
      }
      if (resumeTimerRef.current !== null) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };

    if (prefersReducedMotion) {
      clearAllMotion();
      posRef.current = { x: 0, y: 0, rot: 0 };
      applyTransform();
      return clearAllMotion;
    }

    if (isPausedByDrag) {
      wasPausedRef.current = true;
      clearAllMotion();
      return clearAllMotion;
    }

    let cancelled = false;
    let lastTime = null;
    let target = { x: posRef.current.x, y: posRef.current.y, rot: posRef.current.rot };
    let speed = 35;

    const pickTarget = () => {
      const b = computeSafeBounds(anchorRef.current);
      boundsRef.current = b;

      let tx = randomInRange(b.minX, b.maxX);
      let ty = randomInRange(b.minY, b.maxY);

      // Bias away from current position so movement is noticeable when space permits
      const spanX = b.maxX - b.minX;
      const spanY = b.maxY - b.minY;
      if (Math.hypot(tx - posRef.current.x, ty - posRef.current.y) < 35 && (spanX > 60 || spanY > 60)) {
        tx = posRef.current.x < (b.minX + b.maxX) / 2 ? randomInRange((b.minX + b.maxX) / 2, b.maxX) : randomInRange(b.minX, (b.minX + b.maxX) / 2);
        ty = posRef.current.y < (b.minY + b.maxY) / 2 ? randomInRange((b.minY + b.maxY) / 2, b.maxY) : randomInRange(b.minY, (b.minY + b.maxY) / 2);
      }

      target = {
        x: clamp(tx, b.minX, b.maxX),
        y: clamp(ty, b.minY, b.maxY),
        rot: Number(randomInRange(-MAX_ROT_DEG, MAX_ROT_DEG).toFixed(2)),
      };
      speed = randomInRange(20, 60);
    };

    const stopMotionTimers = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (burstTimerRef.current !== null) {
        clearTimeout(burstTimerRef.current);
        burstTimerRef.current = null;
      }
      if (midwayTimerRef.current !== null) {
        clearTimeout(midwayTimerRef.current);
        midwayTimerRef.current = null;
      }
      lastTime = null;
    };

    const enterIdle = () => {
      if (cancelled) return;
      stopMotionTimers();
      const idleMs = randomInRange(1000, 6000);
      idleTimerRef.current = setTimeout(() => {
        idleTimerRef.current = null;
        startBurst();
      }, idleMs);
    };

    const step = (now) => {
      if (cancelled) return;
      if (lastTime === null) {
        lastTime = now;
      }
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const b = boundsRef.current;
      const cur = posRef.current;

      const clampedTargetX = clamp(target.x, b.minX, b.maxX);
      const clampedTargetY = clamp(target.y, b.minY, b.maxY);

      const dx = clampedTargetX - cur.x;
      const dy = clampedTargetY - cur.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.5) {
        const easedSpeed = dist < 24 ? Math.max(10, speed * (dist / 24)) : speed;
        const move = Math.min(dist, easedSpeed * dtSec);
        cur.x = clamp(cur.x + (dx / dist) * move, b.minX, b.maxX);
        cur.y = clamp(cur.y + (dy / dist) * move, b.minY, b.maxY);
      } else {
        // Reached target smoothly; pick a continuing target during remaining burst time
        pickTarget();
      }

      const dRot = target.rot - cur.rot;
      const maxRotStep = 1.6 * dtSec;
      cur.rot = clamp(
        cur.rot + (Math.abs(dRot) <= maxRotStep ? dRot : Math.sign(dRot) * maxRotStep),
        -MAX_ROT_DEG,
        MAX_ROT_DEG
      );

      applyTransform();
      rafIdRef.current = requestAnimationFrame(step);
    };

    const startBurst = () => {
      if (cancelled) return;
      stopMotionTimers();
      pickTarget();

      const burstMs = randomInRange(2000, 7000);
      const roll = Math.random();

      if (roll < 0.3) {
        // ~30% chance: stop abruptly mid-movement at a random moment
        const stopAt = randomInRange(450, Math.max(600, burstMs * 0.78));
        midwayTimerRef.current = setTimeout(() => {
          midwayTimerRef.current = null;
          enterIdle();
        }, stopAt);
      } else if (roll < 0.65) {
        // Sometimes change direction mid-way
        const turnAt = randomInRange(550, Math.max(700, burstMs * 0.72));
        midwayTimerRef.current = setTimeout(() => {
          midwayTimerRef.current = null;
          if (!cancelled) {
            pickTarget();
          }
        }, turnAt);
      }

      burstTimerRef.current = setTimeout(() => {
        burstTimerRef.current = null;
        enterIdle();
      }, burstMs);

      lastTime = null;
      rafIdRef.current = requestAnimationFrame(step);
    };

    if (wasPausedRef.current) {
      wasPausedRef.current = false;
      resumeTimerRef.current = setTimeout(() => {
        resumeTimerRef.current = null;
        startBurst();
      }, 1000);
    } else {
      enterIdle();
    }

    return () => {
      cancelled = true;
      clearAllMotion();
    };
  }, [isPausedByDrag, prefersReducedMotion, applyTransform]);

  return (
    <div ref={anchorRef} className="w-full max-w-xl">
      <div
        ref={movingRef}
        data-testid="platform-wrapper"
        style={{
          transform: 'translate3d(0px, 0px, 0) rotate(0deg)',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
