import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import ChaosLabel from '../utils/ChaosLabel';
import { getChaosFontBySeed } from '../utils/chaos';
import {
  CALC_OPERATORS,
  generateCalcQuestion,
  shuffleArray,
} from '../utils/calculator';
import ShufflingCalculator from './ShufflingCalculator';

const TEXT_PROMPTS = ['X7k!9', 'Qw#4z', 'B9@m2', 'Z!8pQ'];
const TOTAL_CALC_ROUNDS = 3;

export default function Section3Captcha({
  onNext,
  chaosTick,
  triggerChaos,
  onPlatformInteractionChange,
}) {
  // 1. Text Verification
  const [promptIdx, setPromptIdx] = useState(0);
  const [textInput, setTextInput] = useState('');

  // 2. Slider Verification
  const [sliderVal, setSliderVal] = useState(15);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [isHoldingKeypad, setIsHoldingKeypad] = useState(false);
  const sliderTarget = 73;

  const isInteracting = isDraggingSlider || isHoldingKeypad;
  useEffect(() => {
    onPlatformInteractionChange?.(isInteracting);
    return () => {
      onPlatformInteractionChange?.(false);
    };
  }, [isInteracting, onPlatformInteractionChange]);

  useEffect(() => {
    if (!isDraggingSlider) return undefined;
    const stopSlider = () => setIsDraggingSlider(false);
    window.addEventListener('pointerup', stopSlider);
    window.addEventListener('pointercancel', stopSlider);
    return () => {
      window.removeEventListener('pointerup', stopSlider);
      window.removeEventListener('pointercancel', stopSlider);
    };
  }, [isDraggingSlider]);

  const handleKeypadHoldChange = useCallback(
    (active) => {
      if (active) onPlatformInteractionChange?.(true);
      setIsHoldingKeypad(active);
    },
    [onPlatformInteractionChange]
  );

  // 3. Arithmetic Check with Shuffling Keypad (3 rounds)
  const [calcState, setCalcState] = useState(() => {
    const roundOps = shuffleArray(CALC_OPERATORS);
    const firstQ = generateCalcQuestion(roundOps[0], []);
    return {
      roundOps,
      round: 0,
      solved: false,
      error: '',
      question: firstQ,
      usedQuestions: [firstQ.text],
    };
  });

  // 4. Moving Confirmation Button
  const [dodgeCount, setDodgeCount] = useState(0);
  const [buttonCaught, setButtonCaught] = useState(false);

  const currentPrompt = TEXT_PROMPTS[promptIdx];
  const textSolved = textInput.trim() === currentPrompt;
  const sliderSolved = Math.abs(sliderVal - sliderTarget) <= 3;
  const allSolved = textSolved && sliderSolved && calcState.solved && buttonCaught;

  const headingFont = getChaosFontBySeed(chaosTick + 2);

  const handleTextChange = (e) => {
    triggerChaos();
    setTextInput(e.target.value);
  };

  const handleSliderChange = (e) => {
    triggerChaos();
    setSliderVal(Number(e.target.value));
  };

  const handleCalcRoundSolved = () => {
    triggerChaos();
    setCalcState((prev) => {
      if (prev.round + 1 >= TOTAL_CALC_ROUNDS) {
        return { ...prev, solved: true, error: '' };
      }
      const nextRound = prev.round + 1;
      const nextQ = generateCalcQuestion(prev.roundOps[nextRound], prev.usedQuestions);
      return {
        ...prev,
        round: nextRound,
        error: '',
        question: nextQ,
        usedQuestions: [...prev.usedQuestions, nextQ.text],
      };
    });
  };

  const handleCalcWrong = () => {
    triggerChaos();
    setCalcState((prev) => {
      const nextQ = generateCalcQuestion(null, prev.usedQuestions);
      return {
        ...prev,
        error: 'Incorrect answer. Please try again.',
        question: nextQ,
        usedQuestions: [...prev.usedQuestions, nextQ.text],
      };
    });
  };

  const handleClearCalcError = () => {
    setCalcState((prev) => (prev.error ? { ...prev, error: '' } : prev));
  };

  const handleRunaway = (isHover = false) => {
    triggerChaos();
    if (buttonCaught) return;
    if (dodgeCount < 2) {
      setDodgeCount((c) => c + 1);
      return;
    }
    if (!isHover) {
      setButtonCaught(true);
    }
  };

  const dodgeOffsets = [
    { x: 0, y: 0 },
    { x: 52, y: -12 },
    { x: -46, y: 10 },
  ];
  const currentOffset = buttonCaught
    ? { x: 0, y: 0 }
    : dodgeOffsets[dodgeCount] || { x: 0, y: 0 };

  return (
    <section
      data-testid="section-captcha"
      className="chaos-section-card border-4 bg-[#FF00AA] p-4 sm:p-5 space-y-4"
    >
      <div className="bg-[#FFFF00] border-4 border-black p-3 shadow-[5px_5px_0_#00FFFF]">
        <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FF00AA]`}>
          Account Verification
        </h2>
        <p className="font-comic text-xs sm:text-sm text-black font-bold rgb-glitch-soft">
          Complete all verification checks below to continue.
        </p>
      </div>

      {/* 1. Text Verification */}
      <div className="bg-[#FFFF00] border-4 border-black p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ChaosLabel as="span" chaosTick={chaosTick} className="text-xs sm:text-sm">
            Verification Code: {currentPrompt}
          </ChaosLabel>
          <button
            type="button"
            onClick={() => {
              triggerChaos();
              setPromptIdx((i) => (i + 1) % TEXT_PROMPTS.length);
              setTextInput('');
            }}
            className="touch-btn px-2.5 py-1 bg-[#00FFFF] text-black font-comic font-bold text-xs border-2 border-black cursor-pointer"
          >
            Refresh
          </button>
        </div>
        <input
          type="text"
          value={textInput}
          onChange={handleTextChange}
          placeholder="Enter the verification code shown above"
          className="w-full bg-black text-[#39FF14] placeholder-[#39FF14]/60 font-impact text-base px-3 py-2.5 border-4 border-[#FF00AA] focus:outline-none"
        />
        <p className="font-comic text-xs font-bold text-black">
          {textSolved ? 'Verification code matched.' : 'Enter the exact verification code.'}
        </p>
      </div>

      {/* 2. Slider Verification */}
      <div className="bg-[#00FFFF] border-4 border-black p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-comic font-bold text-xs sm:text-sm text-black rgb-glitch-soft">
            Align slider to {sliderTarget}% (Current: {sliderVal}%)
          </span>
          <span className="font-impact text-xs bg-[#FFFF00] text-[#FF00AA] px-2 py-0.5 border-2 border-black">
            {sliderSolved ? 'Aligned' : 'Pending'}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={sliderVal}
          onPointerDown={() => {
            onPlatformInteractionChange?.(true);
            setIsDraggingSlider(true);
          }}
          onChange={handleSliderChange}
          className="w-full h-4 accent-[#FF00AA] cursor-pointer"
        />
      </div>

      {/* 3. Arithmetic Check with Shuffling Keypad (3 rounds, no counter) */}
      <div className="bg-[#39FF14] border-4 border-black p-3 space-y-2">
        {calcState.solved ? (
          <div
            data-testid="calculator-complete"
            className="bg-black text-[#39FF14] font-comic text-xs sm:text-sm font-bold px-3 py-2 border-2 border-[#FF00AA]"
          >
            Arithmetic verification completed.
          </div>
        ) : (
          <ShufflingCalculator
            key={calcState.round}
            question={calcState.question}
            errorMsg={calcState.error}
            onClearError={handleClearCalcError}
            onCorrect={handleCalcRoundSolved}
            onWrong={handleCalcWrong}
            triggerChaos={triggerChaos}
            onKeypadHoldChange={handleKeypadHoldChange}
          />
        )}
      </div>

      {/* 4. Interactive Confirmation Button */}
      <div className="bg-black border-4 border-[#FFFF00] p-3 flex flex-col items-center justify-center space-y-2 overflow-hidden">
        <span className="font-cursive text-base text-[#00FFFF]">
          Click the button below to confirm:
        </span>
        <motion.button
          type="button"
          animate={currentOffset}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          onMouseEnter={() => {
            if (dodgeCount < 2) handleRunaway(true);
          }}
          onClick={() => handleRunaway(false)}
          className={`touch-btn px-5 py-2.5 border-3 border-black font-comic font-bold text-sm cursor-pointer ${
            buttonCaught ? 'bg-[#39FF14] text-black' : 'bg-[#FFFF00] text-[#FF00AA]'
          }`}
        >
          {buttonCaught ? 'Confirmed' : 'Confirm Action'}
        </motion.button>
      </div>

      <div className="flex justify-end pt-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          disabled={!allSolved}
          onClick={onNext}
          data-testid="next-btn"
          className={`touch-btn px-5 py-3 border-4 border-black font-impact text-base sm:text-lg shadow-[5px_5px_0_#00FFFF] ${
            allSolved
              ? 'bg-[#39FF14] text-black hover:bg-[#FFFF00] cursor-pointer'
              : 'bg-[#FF6600]/80 text-[#FFFF00] cursor-not-allowed opacity-80'
          }`}
        >
          Continue
        </motion.button>
      </div>
    </section>
  );
}
