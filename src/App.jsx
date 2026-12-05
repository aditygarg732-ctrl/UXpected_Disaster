import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Section1FullName from './components/Section1FullName';
import Section2Email from './components/Section2Email';
import Section3Captcha from './components/Section3Captcha';
import Section4PasswordRules from './components/Section4PasswordRules';
import Section6Submit from './components/Section6Submit';
import SolidBackground from './components/SolidBackground';
import PlatformWrapper from './components/PlatformWrapper';
import { getChaosFontBySeed } from './utils/chaos';

const INITIAL_DATA = {
  fullName: '',
  email: '',
  password: '',
  wheelPassword: '',
};

const PAGE_TRANSITIONS = [
  {
    initial: { opacity: 0, x: 90, rotateY: 45, skewX: -8 },
    animate: { opacity: 1, x: 0, rotateY: 0, skewX: 0 },
    exit: { opacity: 0, x: -90, rotateY: -45, skewX: 8 },
  },
  {
    initial: { opacity: 0, scale: 0.78, rotate: -8 },
    animate: { opacity: 1, scale: 1, rotate: 0 },
    exit: { opacity: 0, scale: 1.15, rotate: 8 },
  },
  {
    initial: { opacity: 0, y: 70, skewY: 6 },
    animate: { opacity: 1, y: 0, skewY: 0 },
    exit: { opacity: 0, y: -70, skewY: -6 },
  },
];

export default function App() {
  const [pageIndex, setPageIndex] = useState(0);
  const [formData, setFormData] = useState(INITIAL_DATA);
  const [chaosTick, setChaosTick] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [isPausedByDrag, setIsPausedByDrag] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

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

  // Mutate chaosTick every 800ms for font/label chaos
  useEffect(() => {
    const id = setInterval(() => {
      setChaosTick((t) => t + 1);
    }, 800);
    return () => clearInterval(id);
  }, []);

  const triggerChaos = useCallback(() => {
    setChaosTick((t) => t + 1);
  }, []);

  const handleUpdate = useCallback((patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePlatformInteractionChange = useCallback((active) => {
    setIsPausedByDrag(Boolean(active));
  }, []);

  const advanceNext = useCallback(() => {
    triggerChaos();
    setIsPausedByDrag(false);
    setPageIndex((idx) => Math.min(4, idx + 1));
  }, [triggerChaos]);

  const handleReset = useCallback(() => {
    triggerChaos();
    setIsPausedByDrag(false);
    setFormData(INITIAL_DATA);
    setPageIndex(0);
    setResetKey((k) => k + 1);
  }, [triggerChaos]);

  const titleFont = getChaosFontBySeed(chaosTick);
  const transitionVariant = PAGE_TRANSITIONS[pageIndex % PAGE_TRANSITIONS.length];

  const renderCurrentSection = () => {
    const commonProps = {
      data: formData,
      onUpdate: handleUpdate,
      onNext: advanceNext,
      chaosTick,
      triggerChaos,
      onPlatformInteractionChange: handlePlatformInteractionChange,
    };

    switch (pageIndex) {
      case 0:
        return <Section1FullName key="page-name" {...commonProps} />;
      case 1:
        return <Section2Email key="page-email" {...commonProps} />;
      case 2:
        return <Section4PasswordRules key="page-pass-rules" {...commonProps} />;
      case 3:
        return <Section3Captcha key="page-captcha" {...commonProps} />;
      case 4:
        return <Section6Submit key="page-loading" {...commonProps} onReset={handleReset} />;
      default:
        return <Section1FullName key="page-name" {...commonProps} />;
    }
  };

  return (
    <>
      <SolidBackground prefersReducedMotion={prefersReducedMotion} />

      <div className="min-h-dvh w-full flex flex-col items-center justify-center px-4 py-6 sm:px-6 overflow-x-hidden">
        <PlatformWrapper
          isPausedByDrag={isPausedByDrag}
          prefersReducedMotion={prefersReducedMotion}
        >
          <main key={resetKey} className="w-full max-w-xl space-y-4">
            <motion.div
              animate={{ rotate: chaosTick % 2 === 0 ? -1 : 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
              className="bg-black border-4 border-[#00FFFF] px-4 py-3 shadow-[7px_7px_0_#FF00AA] text-center"
            >
              <h1
                className={`${titleFont} rgb-glitch text-3xl sm:text-4xl text-[#39FF14] leading-tight`}
              >
                Create Account
              </h1>
              <p className="font-comic font-bold text-xs sm:text-sm text-[#FFFF00] mt-1 rgb-glitch-soft">
                Complete the required fields below to register.
              </p>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={pageIndex}
                initial={transitionVariant.initial}
                animate={transitionVariant.animate}
                exit={transitionVariant.exit}
                transition={{ type: 'spring', stiffness: 240, damping: 18 }}
              >
                {renderCurrentSection()}
              </motion.div>
            </AnimatePresence>
          </main>
        </PlatformWrapper>
      </div>
    </>
  );
}
