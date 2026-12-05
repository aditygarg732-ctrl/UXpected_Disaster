import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import ChaosLabel from '../utils/ChaosLabel';
import { getChaosFontBySeed } from '../utils/chaos';

const IDLE_GLITCH = {
  burstActive: false,
  strong: false,
  rgbOffset: 0,
  jitterX: 0,
  jitterY: 0,
  skewDeg: 0,
  hueDeg: 0,
  invert: false,
  slices: [],
  noiseBoost: false,
  reducedFlicker: false,
};

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function getZoneIndex(value) {
  if (value < 40) return 0;
  if (value < 75) return 1;
  return 2;
}

function pickZoneSpeed(value) {
  if (value < 40) return randomInRange(12, 20);
  if (value < 75) return randomInRange(5, 10);
  return randomInRange(1.5, 4);
}

function pickRandomEffects(count) {
  const pool = ['rgb', 'slices', 'jitter', 'hue'];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function createGlitchSlices(count, maxShift) {
  const slices = [];
  for (let i = 0; i < count; i += 1) {
    const topPct = Math.round(randomInRange(4, 82));
    const heightPct = Math.round(randomInRange(4, 14));
    const bottomPct = Math.max(0, 100 - topPct - heightPct);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const shiftPx = Math.round(randomInRange(10, maxShift)) * dir;
    slices.push({
      id: i,
      clipPath: `inset(${topPct}% 0% ${bottomPct}% 0%)`,
      shiftPx,
      tint:
        i % 2 === 0
          ? 'rgba(0, 255, 255, 0.16)'
          : 'rgba(255, 0, 85, 0.16)',
    });
  }
  return slices;
}

export default function Section6Submit({
  data,
  onReset,
  chaosTick,
  triggerChaos,
  onPlatformInteractionChange,
}) {
  const [stage, setStage] = useState('loading'); // 'loading' | 'complete'
  const [progress, setProgress] = useState(1);
  const [loopPhase, setLoopPhase] = useState('forward'); // 'forward' | 'pause99' | 'reset'
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [glitch, setGlitch] = useState(IDLE_GLITCH);

  const barRef = useRef(null);
  const lastXRef = useRef(null);
  const progressRef = useRef(1);
  const isDraggingRef = useRef(false);

  // Auto-movement loop refs
  const phaseRef = useRef('forward');
  const rafIdRef = useRef(null);
  const pauseTimerRef = useRef(null);
  const lastFrameTimeRef = useRef(null);
  const currentZoneRef = useRef(0);
  const currentSpeedRef = useRef(pickZoneSpeed(1));
  const nextSpeedChangeRef = useRef(0);
  const resetStartTimeRef = useRef(0);
  const resetStartProgressRef = useRef(99);
  const resetDurationRef = useRef(500);

  // Glitch timeout chain refs
  const burstStartTimerRef = useRef(null);
  const burstEndTimerRef = useRef(null);
  const hueFlashTimerRef = useRef(null);
  const triggerGlitchBurstRef = useRef(null);

  const headingFont = getChaosFontBySeed(chaosTick + 6);

  useEffect(() => {
    isDraggingRef.current = isDragging;
    onPlatformInteractionChange?.(isDragging && stage === 'loading');
    return () => {
      onPlatformInteractionChange?.(false);
    };
  }, [isDragging, stage, onPlatformInteractionChange]);

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => {
      setPrefersReducedMotion(e.matches);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const clearGlitchTimers = useCallback(() => {
    if (burstStartTimerRef.current !== null) {
      clearTimeout(burstStartTimerRef.current);
      burstStartTimerRef.current = null;
    }
    if (burstEndTimerRef.current !== null) {
      clearTimeout(burstEndTimerRef.current);
      burstEndTimerRef.current = null;
    }
    if (hueFlashTimerRef.current !== null) {
      clearTimeout(hueFlashTimerRef.current);
      hueFlashTimerRef.current = null;
    }
  }, []);

  const triggerGlitchBurst = useCallback(
    (isSnapBack = false) => {
      if (burstEndTimerRef.current !== null) {
        clearTimeout(burstEndTimerRef.current);
        burstEndTimerRef.current = null;
      }
      if (hueFlashTimerRef.current !== null) {
        clearTimeout(hueFlashTimerRef.current);
        hueFlashTimerRef.current = null;
      }

      const scheduleNext = (minDelay, maxDelay) => {
        const nextDelay = randomInRange(minDelay, maxDelay);
        burstStartTimerRef.current = setTimeout(() => {
          triggerGlitchBurstRef.current?.(false);
        }, nextDelay);
      };

      if (prefersReducedMotion) {
        setGlitch({ ...IDLE_GLITCH, burstActive: true, reducedFlicker: true });
        burstEndTimerRef.current = setTimeout(() => {
          setGlitch(IDLE_GLITCH);
          scheduleNext(600, 1800);
        }, 180);
        return;
      }

      const nearEndBoost = progressRef.current >= 85;
      const durationMs = isSnapBack ? 300 : randomInRange(100, 300);
      const selected = isSnapBack
        ? ['rgb', 'slices', 'jitter', 'hue']
        : pickRandomEffects(Math.random() < 0.5 ? 2 : 3);

      const useRgb = selected.includes('rgb');
      const useSlices = selected.includes('slices') && !isDraggingRef.current;
      const useJitter = selected.includes('jitter') && !isDraggingRef.current;
      const useHue = selected.includes('hue') && !isDraggingRef.current;

      const rgbOffset = useRgb
        ? Math.round(randomInRange(isSnapBack || nearEndBoost ? 4 : 3, 6))
        : 0;

      const jitterX = useJitter
        ? Number(randomInRange(-4, 4).toFixed(1))
        : 0;
      const jitterY = useJitter
        ? Number(randomInRange(-2, 2).toFixed(1))
        : 0;
      const skewDeg = useJitter
        ? Number(randomInRange(-2, 2).toFixed(2))
        : 0;

      const slices = useSlices
        ? createGlitchSlices(isSnapBack ? 4 : nearEndBoost ? 3 : 2, 20)
        : [];

      const hueDeg = useHue ? Math.round(randomInRange(90, 180)) : 0;
      const invert = useHue && (isSnapBack || Math.random() < 0.35);

      setGlitch({
        burstActive: true,
        strong: isSnapBack,
        rgbOffset,
        jitterX,
        jitterY,
        skewDeg,
        hueDeg,
        invert,
        slices,
        noiseBoost: true,
        reducedFlicker: false,
      });

      // Keep hue-rotate / inversion flash brief (1-2 frames)
      if (useHue) {
        hueFlashTimerRef.current = setTimeout(() => {
          setGlitch((prev) =>
            prev.burstActive ? { ...prev, hueDeg: 0, invert: false } : prev
          );
        }, 50);
      }

      burstEndTimerRef.current = setTimeout(() => {
        setGlitch(IDLE_GLITCH);
        const minDelay = progressRef.current >= 85 ? 400 : 500;
        const maxDelay = progressRef.current >= 85 ? 1400 : 2000;
        scheduleNext(minDelay, maxDelay);
      }, durationMs);
    },
    [prefersReducedMotion]
  );

  useEffect(() => {
    triggerGlitchBurstRef.current = triggerGlitchBurst;
  }, [triggerGlitchBurst]);

  // Start/stop glitch setTimeout chain based on loading stage & reduced motion
  useEffect(() => {
    if (stage !== 'loading') {
      clearGlitchTimers();
      return undefined;
    }

    const initialDelay = randomInRange(350, 1100);
    burstStartTimerRef.current = setTimeout(() => {
      triggerGlitchBurstRef.current?.(false);
    }, initialDelay);

    return () => {
      clearGlitchTimers();
    };
  }, [stage, prefersReducedMotion, clearGlitchTimers]);

  // Automatic chaos movement loop using requestAnimationFrame (pauses while dragging)
  useEffect(() => {
    if (stage !== 'loading' || isDragging) return undefined;

    const clearLoopResources = () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (pauseTimerRef.current !== null) {
        clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      lastFrameTimeRef.current = null;
    };

    const startResetPhase = () => {
      pauseTimerRef.current = null;
      phaseRef.current = 'reset';
      setLoopPhase('reset');
      resetStartTimeRef.current = performance.now();
      resetStartProgressRef.current = progressRef.current;
      resetDurationRef.current = randomInRange(400, 600);
      lastFrameTimeRef.current = performance.now();

      // System-error glitch burst (~300ms) at snap-back
      if (burstStartTimerRef.current !== null) {
        clearTimeout(burstStartTimerRef.current);
        burstStartTimerRef.current = null;
      }
      triggerGlitchBurstRef.current?.(true);

      rafIdRef.current = requestAnimationFrame(step);
    };

    function step(now) {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dtMs = Math.min(100, Math.max(0, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      if (phaseRef.current === 'forward') {
        const zone = getZoneIndex(progressRef.current);
        if (zone !== currentZoneRef.current || now >= nextSpeedChangeRef.current) {
          currentZoneRef.current = zone;
          currentSpeedRef.current = pickZoneSpeed(progressRef.current);
          nextSpeedChangeRef.current = now + randomInRange(300, 700);
        }

        const next = progressRef.current + (currentSpeedRef.current * dtMs) / 1000;
        if (next >= 99) {
          progressRef.current = 99;
          setProgress(99);
          phaseRef.current = 'pause99';
          setLoopPhase('pause99');
          rafIdRef.current = null;
          pauseTimerRef.current = setTimeout(startResetPhase, 300);
          return;
        }

        progressRef.current = next;
        setProgress(next);
        rafIdRef.current = requestAnimationFrame(step);
        return;
      }

      if (phaseRef.current === 'reset') {
        const elapsed = now - resetStartTimeRef.current;
        const t = Math.min(1, elapsed / resetDurationRef.current);
        const eased = 1 - (1 - t) * (1 - t); // ease-out snap back
        const next =
          resetStartProgressRef.current + (1 - resetStartProgressRef.current) * eased;

        if (t >= 1) {
          progressRef.current = 1;
          setProgress(1);
          phaseRef.current = 'forward';
          setLoopPhase('forward');
          currentZoneRef.current = 0;
          currentSpeedRef.current = pickZoneSpeed(1);
          nextSpeedChangeRef.current = now + randomInRange(300, 700);
          rafIdRef.current = requestAnimationFrame(step);
          return;
        }

        progressRef.current = next;
        setProgress(next);
        rafIdRef.current = requestAnimationFrame(step);
      }
    }

    // Resume from current value when starting or after user releases drag
    if (progressRef.current >= 99) {
      progressRef.current = 99;
      setProgress(99);
      phaseRef.current = 'pause99';
      setLoopPhase('pause99');
      pauseTimerRef.current = setTimeout(startResetPhase, 300);
    } else {
      phaseRef.current = 'forward';
      setLoopPhase('forward');
      currentZoneRef.current = getZoneIndex(progressRef.current);
      currentSpeedRef.current = pickZoneSpeed(progressRef.current);
      nextSpeedChangeRef.current = performance.now() + randomInRange(300, 700);
      lastFrameTimeRef.current = null;
      rafIdRef.current = requestAnimationFrame(step);
    }

    return clearLoopResources;
  }, [stage, isDragging]);

  // Global drag listeners (mouse + mobile touch)
  useEffect(() => {
    if (!isDragging || stage !== 'loading') return undefined;

    const handlePointerMove = (e) => {
      const rect = barRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;

      const x = e.clientX;
      const prevX = lastXRef.current ?? x;
      const deltaX = x - prevX;
      lastXRef.current = x;

      if (deltaX > 0) {
        const gain = (deltaX / rect.width) * 115;
        const next = Math.min(100, progressRef.current + gain);
        progressRef.current = next;
        setProgress(next);

        if (next >= 100) {
          triggerChaos();
          clearGlitchTimers();
          setGlitch(IDLE_GLITCH);
          setIsDragging(false);
          setStage('complete');
        }
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      lastXRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, stage, triggerChaos, clearGlitchTimers]);

  const handleBarPointerDown = (e) => {
    e.preventDefault();
    triggerChaos();
    onPlatformInteractionChange?.(true);
    setIsDragging(true);
    lastXRef.current = e.clientX;
  };

  if (stage === 'complete') {
    return (
      <section
        data-testid="section-submit"
        className="chaos-section-card border-4 bg-[#FF00AA] p-5 space-y-4 text-center"
      >
        <motion.div
          animate={{ rotate: [0, -2, 2, -2, 0] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
          className="bg-[#FFFF00] border-4 border-black p-4 shadow-[6px_6px_0_#39FF14]"
        >
          <h2 className="font-impact text-3xl sm:text-4xl text-[#FF00AA]">
            Your account has been created successfully.
          </h2>
          <p className="font-comic font-bold text-black text-sm sm:text-base mt-2">
            Registration complete for {data.fullName || 'New User'}. Please log out and sign in
            again to continue.
          </p>
        </motion.div>

        <div className="bg-black text-[#00FFFF] border-4 border-[#39FF14] p-3 text-left font-comic text-xs sm:text-sm space-y-1">
          <p className="font-impact text-[#FFFF00] text-base">Account Summary</p>
          <p>
            <strong>Full Name:</strong> {data.fullName || 'Not provided'}
          </p>
          <p>
            <strong>Email Address:</strong> {data.email || 'Not provided'}
          </p>
          <p>
            <strong>Password Length:</strong> {(data.wheelPassword || '').length} characters
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerChaos();
            onReset();
          }}
          className="touch-btn px-6 py-3 bg-[#39FF14] text-black font-impact text-lg border-4 border-black cursor-pointer shadow-[5px_5px_0_#00FFFF]"
        >
          Log Out and Sign In
        </button>
      </section>
    );
  }

  const rounded = Math.round(progress);
  const nearEnd = progress >= 85;
  const statusText = isDragging
    ? 'Completing account registration...'
    : loopPhase === 'reset'
    ? 'Synchronizing account data. Please wait.'
    : loopPhase === 'pause99'
    ? 'Finalizing verification checks...'
    : 'Creating your account...';

  // Compute glitch styles (reduced during drag, gentle flicker if prefers-reduced-motion)
  const effectiveRgb = prefersReducedMotion
    ? 0
    : isDragging
    ? glitch.rgbOffset > 0
      ? 2
      : 0
    : glitch.rgbOffset;

  const rgbTextShadow =
    effectiveRgb > 0
      ? `${effectiveRgb}px 0 #ff003c, ${-effectiveRgb}px 0 #00ffff`
      : undefined;

  const rgbDropFilter =
    effectiveRgb > 0
      ? `drop-shadow(${effectiveRgb}px 0 0 rgba(255, 0, 60, 0.8)) drop-shadow(${-effectiveRgb}px 0 0 rgba(0, 255, 255, 0.8))`
      : undefined;

  const wrapperTransform =
    !isDragging && !prefersReducedMotion && glitch.burstActive
      ? `translate(${glitch.jitterX}px, ${glitch.jitterY}px) skewX(${glitch.skewDeg}deg)`
      : undefined;

  const wrapperFilterParts = [];
  if (!isDragging && !prefersReducedMotion && glitch.hueDeg > 0) {
    wrapperFilterParts.push(`hue-rotate(${glitch.hueDeg}deg)`);
  }
  if (!isDragging && !prefersReducedMotion && glitch.invert) {
    wrapperFilterParts.push('invert(0.85)');
  }
  const wrapperFilter = wrapperFilterParts.length > 0 ? wrapperFilterParts.join(' ') : undefined;

  const scanlineOpacity = prefersReducedMotion
    ? glitch.reducedFlicker
      ? 0.14
      : 0.08
    : isDragging
    ? glitch.burstActive
      ? 0.16
      : 0.09
    : glitch.burstActive
    ? glitch.strong
      ? 0.38
      : 0.28
    : nearEnd
    ? 0.22
    : 0.14;

  const noiseOpacity = prefersReducedMotion
    ? 0
    : isDragging
    ? glitch.noiseBoost
      ? 0.1
      : 0.03
    : glitch.noiseBoost
    ? glitch.strong
      ? 0.28
      : 0.2
    : nearEnd
    ? 0.1
    : 0.05;

  return (
    <section
      data-testid="section-submit"
      style={{
        opacity: prefersReducedMotion && glitch.reducedFlicker ? 0.92 : 1,
      }}
      className="relative chaos-section-card border-4 bg-[#FFFF00] p-4 sm:p-5 space-y-4 text-center overflow-hidden"
    >
      <style>{`
        @keyframes loadingScanFlicker {
          0%, 100% { opacity: 0.85; }
          45% { opacity: 1; }
          75% { opacity: 0.72; }
        }
        .loading-scanlines-flicker {
          animation: loadingScanFlicker 0.22s steps(2, end) infinite;
        }
      `}</style>

      {/* Visual wrapper receives displacement/hue glitch so drag bar hit area never shifts while dragging */}
      <div
        data-testid="loading-glitch-wrapper"
        style={{
          transform: wrapperTransform,
          filter: wrapperFilter,
        }}
        className="space-y-4 transition-none"
      >
        <div className="bg-[#00FFFF] border-4 border-black p-3 shadow-[5px_5px_0_#FF00AA]">
          <h2
            style={{ textShadow: rgbTextShadow }}
            className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FF00AA]`}
          >
            Creating your account...
          </h2>
          <p
            style={{ textShadow: rgbTextShadow }}
            className="font-comic text-xs sm:text-sm text-black font-bold mt-1 rgb-glitch-soft"
          >
            {statusText}
          </p>
        </div>

        <div className="bg-black border-4 border-[#39FF14] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-impact text-lg sm:text-2xl">
            <ChaosLabel as="span" chaosTick={chaosTick} className="text-xs sm:text-sm">
              Registration Progress
            </ChaosLabel>
            <span
              data-testid="loading-percent"
              style={{ textShadow: rgbTextShadow }}
              className="text-[#39FF14] rgb-glitch"
            >
              {rounded}%
            </span>
          </div>

          <div
            ref={barRef}
            data-testid="chaos-loading-bar"
            onPointerDown={handleBarPointerDown}
            style={{
              touchAction: 'none',
              filter: rgbDropFilter,
            }}
            className="relative w-full h-14 bg-[#FF00AA]/25 border-4 border-[#FF00AA] overflow-hidden cursor-ew-resize select-none"
          >
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-[#FF00AA] via-[#FFFF00] to-[#39FF14] flex items-center justify-end pr-2"
            />

            <div
              style={{ textShadow: rgbTextShadow }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center font-comic font-bold text-xs sm:text-sm text-white drop-shadow-[0_2px_2px_#000]"
            >
              {isDragging ? 'Dragging...' : 'Drag from left to right to complete'}
            </div>
          </div>

          <p
            style={{ textShadow: rgbTextShadow }}
            className="font-comic text-xs text-[#FFFF00] font-bold"
          >
            Hold and drag across the bar to finalize registration.
          </p>
        </div>
      </div>

      {/* Pointer-events-none glitch overlays */}
      <div
        data-testid="glitch-scanlines"
        aria-hidden="true"
        style={{
          opacity: scanlineOpacity,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.5) 0px, rgba(0, 0, 0, 0.5) 1px, transparent 1px, transparent 3px)',
        }}
        className={`pointer-events-none absolute inset-0 z-20 ${
          prefersReducedMotion ? '' : 'loading-scanlines-flicker'
        }`}
      />

      {!prefersReducedMotion && (
        <div
          data-testid="glitch-noise"
          aria-hidden="true"
          style={{
            opacity: noiseOpacity,
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(0,255,255,0.18) 2px, rgba(255,0,170,0.18) 4px, transparent 6px)',
          }}
          className="pointer-events-none absolute inset-0 z-20"
        />
      )}

      {!prefersReducedMotion && !isDragging && glitch.slices.length > 0 && (
        <div
          data-testid="glitch-slices"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        >
          {glitch.slices.map((slice) => (
            <div
              key={slice.id}
              style={{
                clipPath: slice.clipPath,
                transform: `translateX(${slice.shiftPx}px)`,
                backgroundColor: slice.tint,
                backdropFilter: 'hue-rotate(110deg) contrast(1.35)',
              }}
              className="absolute inset-0 border-y border-white/30"
            />
          ))}
        </div>
      )}
    </section>
  );
}
