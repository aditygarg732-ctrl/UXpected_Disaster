import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import ChaosLabel from '../utils/ChaosLabel';
import { getChaosFontBySeed } from '../utils/chaos';

export default function Section6Submit({ data, onReset, chaosTick, triggerChaos }) {
  const [stage, setStage] = useState('loading'); // 'loading' | 'complete'
  const [progress, setProgress] = useState(12);
  const [loopDir, setLoopDir] = useState(1);
  const [hasManualControl, setHasManualControl] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const barRef = useRef(null);
  const lastXRef = useRef(null);
  const progressRef = useRef(12);
  const loopDirRef = useRef(1);

  const headingFont = getChaosFontBySeed(chaosTick + 6);

  // Endless loop: 1% -> 99% -> 1% forever until user manually drags
  useEffect(() => {
    if (stage !== 'loading' || hasManualControl) return undefined;

    const id = setInterval(() => {
      let next = progressRef.current + (loopDirRef.current === 1 ? 3 : -3);
      if (loopDirRef.current === 1 && next >= 99) {
        next = 99;
        loopDirRef.current = -1;
        setLoopDir(-1);
      } else if (loopDirRef.current === -1 && next <= 1) {
        next = 1;
        loopDirRef.current = 1;
        setLoopDir(1);
      }
      progressRef.current = next;
      setProgress(next);
    }, 50);

    return () => clearInterval(id);
  }, [stage, hasManualControl]);

  // Slowly drain if user lifted finger/mouse before reaching 100%
  useEffect(() => {
    if (stage !== 'loading' || !hasManualControl || isDragging) return undefined;

    const id = setInterval(() => {
      const next = Math.max(1, Number((progressRef.current - 0.7).toFixed(1)));
      progressRef.current = next;
      setProgress(next);
    }, 70);

    return () => clearInterval(id);
  }, [stage, hasManualControl, isDragging]);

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
  }, [isDragging, stage, triggerChaos]);

  const handleBarPointerDown = (e) => {
    e.preventDefault();
    triggerChaos();
    setHasManualControl(true);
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
          <h2 className="font-impact rgb-glitch text-3xl sm:text-4xl text-[#FF00AA]">
            Your account has been created successfully.
          </h2>
          <p className="font-comic font-bold text-black text-sm sm:text-base mt-2 rgb-glitch-soft">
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
  const statusText = isDragging
    ? 'Completing account registration...'
    : hasManualControl
    ? 'Registration paused. Drag the progress bar from left to right to complete.'
    : loopDir === 1
    ? 'Creating your account...'
    : 'Synchronizing account data. Please wait.';

  return (
    <section
      data-testid="section-submit"
      className="chaos-section-card border-4 bg-[#FFFF00] p-4 sm:p-5 space-y-4 text-center"
    >
      <div className="bg-[#00FFFF] border-4 border-black p-3 shadow-[5px_5px_0_#FF00AA]">
        <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FF00AA]`}>
          Creating your account...
        </h2>
        <p className="font-comic text-xs sm:text-sm text-black font-bold mt-1 rgb-glitch-soft">
          {statusText}
        </p>
      </div>

      <div className="bg-black border-4 border-[#39FF14] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-impact text-lg sm:text-2xl">
          <ChaosLabel as="span" chaosTick={chaosTick} className="text-xs sm:text-sm">
            Registration Progress
          </ChaosLabel>
          <span data-testid="loading-percent" className="text-[#39FF14] rgb-glitch">
            {rounded}%
          </span>
        </div>

        <div
          ref={barRef}
          data-testid="chaos-loading-bar"
          onPointerDown={handleBarPointerDown}
          style={{ touchAction: 'none' }}
          className="relative w-full h-14 bg-[#FF00AA]/25 border-4 border-[#FF00AA] overflow-hidden cursor-ew-resize select-none"
        >
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-[#FF00AA] via-[#FFFF00] to-[#39FF14] flex items-center justify-end pr-2"
          />

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-comic font-bold text-xs sm:text-sm text-white drop-shadow-[0_2px_2px_#000]">
            {isDragging ? 'Dragging...' : 'Drag from left to right to complete'}
          </div>
        </div>

        <p className="font-comic text-xs text-[#FFFF00] font-bold">
          Hold and drag across the bar to finalize registration.
        </p>
      </div>
    </section>
  );
}
