import { useCallback, useEffect, useRef } from 'react';

const VIEWPORT_MARGIN = 16;
const MAX_ROT_DEG = 6;

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function isTypingInput(el) {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    return !['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file'].includes(type);
  }
  return Boolean(el.isContentEditable);
}

function computeSafeBounds(anchorEl) {
  if (typeof window === 'undefined' || !anchorEl) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = anchorEl.getBoundingClientRect();

  // Extra padding so +/-6 deg rotation never clips inside the 16px margin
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
  const velRef = useRef({ vx: 0, vy: 0 });
  const targetVelRef = useRef({ vx: 0, vy: 0 });
  const targetRotRef = useRef(0);
  const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0 });
  const wasPausedRef = useRef(false);

  // Speed multiplier: 0.3 while typing in an input, restored 1s after blur
  const speedMultiplierRef = useRef(1);
  const typingRestoreTimerRef = useRef(null);

  const rafIdRef = useRef(null);
  const idleTimerRef = useRef(null);
  const segmentTimerRef = useRef(null);
  const subTimersRef = useRef([]);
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

  // Slow movement to 30% while typing in an input; restore 1s after losing focus
  useEffect(() => {
    const clearRestoreTimer = () => {
      if (typingRestoreTimerRef.current !== null) {
        clearTimeout(typingRestoreTimerRef.current);
        typingRestoreTimerRef.current = null;
      }
    };

    const handleFocusIn = (e) => {
      if (isTypingInput(e.target)) {
        clearRestoreTimer();
        speedMultiplierRef.current = 0.3;
      }
    };

    const handleFocusOut = (e) => {
      if (!isTypingInput(e.target)) return;
      clearRestoreTimer();
      typingRestoreTimerRef.current = setTimeout(() => {
        typingRestoreTimerRef.current = null;
        if (!isTypingInput(document.activeElement)) {
          speedMultiplierRef.current = 1;
        }
      }, 1000);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      clearRestoreTimer();
      speedMultiplierRef.current = 1;
    };
  }, []);

  // Chaotic burst/segment drift controller
  useEffect(() => {
    const clearSubTimers = () => {
      for (const id of subTimersRef.current) {
        clearTimeout(id);
      }
      subTimersRef.current = [];
    };

    const clearAllMotion = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      if (segmentTimerRef.current !== null) {
        clearTimeout(segmentTimerRef.current);
        segmentTimerRef.current = null;
      }
      if (resumeTimerRef.current !== null) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      clearSubTimers();
    };

    if (prefersReducedMotion) {
      clearAllMotion();
      posRef.current = { x: 0, y: 0, rot: 0 };
      velRef.current = { vx: 0, vy: 0 };
      targetVelRef.current = { vx: 0, vy: 0 };
      targetRotRef.current = 0;
      applyTransform();
      return clearAllMotion;
    }

    if (isPausedByDrag) {
      wasPausedRef.current = true;
      clearAllMotion();
      velRef.current = { vx: 0, vy: 0 };
      return clearAllMotion;
    }

    let cancelled = false;
    let lastTime = null;
    let currentAngle = randomInRange(0, Math.PI * 2);
    let currentBaseSpeed = randomInRange(90, 220);
    let segmentsLeft = 0;

    const addSubTimer = (fn, delayMs) => {
      const id = setTimeout(() => {
        subTimersRef.current = subTimersRef.current.filter((t) => t !== id);
        if (!cancelled) fn();
      }, delayMs);
      subTimersRef.current.push(id);
      return id;
    };

    const setDirectionAndSpeed = (angleRad, speedPxPerSec) => {
      const b = computeSafeBounds(anchorRef.current);
      boundsRef.current = b;
      const cur = posRef.current;

      let vx = Math.cos(angleRad) * speedPxPerSec;
      let vy = Math.sin(angleRad) * speedPxPerSec;

      // Ensure inward direction if starting right against an edge
      if (b.maxX > b.minX) {
        if (cur.x <= b.minX + 6 && vx < 0) vx = Math.abs(vx);
        if (cur.x >= b.maxX - 6 && vx > 0) vx = -Math.abs(vx);
      } else {
        vx = 0;
      }

      if (b.maxY > b.minY) {
        if (cur.y <= b.minY + 6 && vy < 0) vy = Math.abs(vy);
        if (cur.y >= b.maxY - 6 && vy > 0) vy = -Math.abs(vy);
      } else {
        vy = 0;
      }

      currentAngle = Math.atan2(vy, vx);
      targetVelRef.current = { vx, vy };
    };

    const stopMotionOnly = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (segmentTimerRef.current !== null) {
        clearTimeout(segmentTimerRef.current);
        segmentTimerRef.current = null;
      }
      clearSubTimers();
      velRef.current = { vx: 0, vy: 0 };
      targetVelRef.current = { vx: 0, vy: 0 };
      lastTime = null;
    };

    const enterIdle = () => {
      if (cancelled) return;
      stopMotionOnly();
      const idleMs = randomInRange(500, 3000);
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

      // Safety check: if a focused input unmounted without blur, restore speed
      if (
        speedMultiplierRef.current !== 1 &&
        typingRestoreTimerRef.current === null &&
        !isTypingInput(document.activeElement)
      ) {
        speedMultiplierRef.current = 1;
      }

      const b = boundsRef.current;
      const cur = posRef.current;
      const vel = velRef.current;
      const mult = speedMultiplierRef.current;

      // Smooth velocity interpolation (no teleporting)
      const alpha = 1 - Math.exp(-12 * dtSec);
      vel.vx += (targetVelRef.current.vx * mult - vel.vx) * alpha;
      vel.vy += (targetVelRef.current.vy * mult - vel.vy) * alpha;

      let nextX = cur.x + vel.vx * dtSec;
      let nextY = cur.y + vel.vy * dtSec;

      // Reflect inward smoothly near viewport edges (16px margin)
      if (b.maxX > b.minX) {
        if (nextX <= b.minX) {
          nextX = b.minX;
          vel.vx = Math.abs(vel.vx);
          targetVelRef.current.vx = Math.abs(targetVelRef.current.vx);
          currentAngle = Math.atan2(targetVelRef.current.vy, targetVelRef.current.vx);
        } else if (nextX >= b.maxX) {
          nextX = b.maxX;
          vel.vx = -Math.abs(vel.vx);
          targetVelRef.current.vx = -Math.abs(targetVelRef.current.vx);
          currentAngle = Math.atan2(targetVelRef.current.vy, targetVelRef.current.vx);
        }
      } else {
        nextX = b.minX;
        vel.vx = 0;
      }

      if (b.maxY > b.minY) {
        if (nextY <= b.minY) {
          nextY = b.minY;
          vel.vy = Math.abs(vel.vy);
          targetVelRef.current.vy = Math.abs(targetVelRef.current.vy);
          currentAngle = Math.atan2(targetVelRef.current.vy, targetVelRef.current.vx);
        } else if (nextY >= b.maxY) {
          nextY = b.maxY;
          vel.vy = -Math.abs(vel.vy);
          targetVelRef.current.vy = -Math.abs(targetVelRef.current.vy);
          currentAngle = Math.atan2(targetVelRef.current.vy, targetVelRef.current.vx);
        }
      } else {
        nextY = b.minY;
        vel.vy = 0;
      }

      cur.x = nextX;
      cur.y = nextY;

      // Gradual rotation up to +/-6 degrees
      const dRot = targetRotRef.current - cur.rot;
      const maxRotStep = 4.2 * dtSec * mult;
      cur.rot = clamp(
        cur.rot + (Math.abs(dRot) <= maxRotStep ? dRot : Math.sign(dRot) * maxRotStep),
        -MAX_ROT_DEG,
        MAX_ROT_DEG
      );

      applyTransform();
      rafIdRef.current = requestAnimationFrame(step);
    };

    const startNextSegment = (isFirst) => {
      if (cancelled) return;
      if (segmentTimerRef.current !== null) {
        clearTimeout(segmentTimerRef.current);
        segmentTimerRef.current = null;
      }
      clearSubTimers();

      if (segmentsLeft <= 0) {
        enterIdle();
        return;
      }
      segmentsLeft -= 1;

      if (isFirst) {
        currentAngle = randomInRange(0, Math.PI * 2);
      } else if (Math.random() < 0.78) {
        // Large abrupt turn (90-180 degrees)
        const turnSign = Math.random() < 0.5 ? -1 : 1;
        const turnRad = (randomInRange(90, 180) * Math.PI) / 180;
        currentAngle += turnSign * turnRad;
      } else {
        currentAngle = randomInRange(0, Math.PI * 2);
      }

      currentBaseSpeed = randomInRange(90, 220);
      targetRotRef.current = Number(randomInRange(-MAX_ROT_DEG, MAX_ROT_DEG).toFixed(2));
      const segMs = randomInRange(600, 2500);

      setDirectionAndSpeed(currentAngle, currentBaseSpeed);

      const roll = Math.random();
      if (roll < 0.35) {
        // ~35%: stop abruptly mid-segment at a random moment
        const stopAt = randomInRange(220, Math.max(260, segMs * 0.8));
        addSubTimer(() => enterIdle(), stopAt);
      } else if (roll < 0.55) {
        // ~20%: quick zig-zag (2-3 direction flips within ~1 second)
        const flips = Math.random() < 0.5 ? 2 : 3;
        const stepMs = Math.min(340, segMs / (flips + 0.5));
        for (let k = 1; k <= flips; k += 1) {
          addSubTimer(() => {
            const flipSign = k % 2 === 0 ? 1 : -1;
            const flipAngle = currentAngle + flipSign * ((randomInRange(100, 155) * Math.PI) / 180);
            setDirectionAndSpeed(flipAngle, currentBaseSpeed);
          }, stepMs * k);
        }
      } else if (roll < 0.7) {
        // ~15%: short fast dash (300-400 px/s for 0.3-0.5s), then slow down
        const dashSpeed = randomInRange(300, 400);
        const dashMs = Math.min(segMs * 0.75, randomInRange(300, 500));
        setDirectionAndSpeed(currentAngle, dashSpeed);
        addSubTimer(() => {
          setDirectionAndSpeed(currentAngle, currentBaseSpeed);
        }, dashMs);
      }

      segmentTimerRef.current = setTimeout(() => {
        segmentTimerRef.current = null;
        startNextSegment(false);
      }, segMs);
    };

    const startBurst = () => {
      if (cancelled) return;
      stopMotionOnly();
      segmentsLeft = 2 + Math.floor(Math.random() * 4); // 2 to 5 segments
      startNextSegment(true);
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
