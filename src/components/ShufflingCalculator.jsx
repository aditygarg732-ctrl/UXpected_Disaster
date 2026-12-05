import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  evaluateExpression,
  KEYPAD_LABELS,
  shuffleArray,
  shuffleDifferentOrder,
} from '../utils/calculator';

const OPERATORS = new Set(['+', '-', 'x']);

function getKeyButtonStyle(label) {
  if (label === '=') {
    return 'bg-[#FF00AA] text-[#FFFF00] font-impact text-lg';
  }
  if (label === 'Clear') {
    return 'bg-[#FF6600] text-black font-comic font-bold text-xs sm:text-sm';
  }
  if (OPERATORS.has(label)) {
    return 'bg-[#00FFFF] text-black font-impact text-lg';
  }
  return 'bg-[#FFFF00] text-[#FF00AA] font-impact text-lg';
}

export default function ShufflingCalculator({
  question,
  errorMsg,
  onClearError,
  onCorrect,
  onWrong,
  triggerChaos,
  onKeypadHoldChange,
}) {
  const [calcInput, setCalcInput] = useState('');
  const [keyOrder, setKeyOrder] = useState(() => shuffleArray(KEYPAD_LABELS));
  const [isHoldingKeypad, setIsHoldingKeypad] = useState(false);

  // Notify parent when keypad pointer is held/released and on unmount
  useEffect(() => {
    onKeypadHoldChange?.(isHoldingKeypad);
    return () => {
      onKeypadHoldChange?.(false);
    };
  }, [isHoldingKeypad, onKeypadHoldChange]);

  useEffect(() => {
    if (!isHoldingKeypad) return undefined;
    const stopHold = () => setIsHoldingKeypad(false);
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);
    return () => {
      window.removeEventListener('pointerup', stopHold);
      window.removeEventListener('pointercancel', stopHold);
    };
  }, [isHoldingKeypad]);

  // Shuffle keypad button positions every 1.5 seconds with cleanup on unmount
  useEffect(() => {
    const intervalId = setInterval(() => {
      setKeyOrder((prev) => shuffleDifferentOrder(prev));
    }, 1500);

    return () => clearInterval(intervalId);
  }, []);

  const handleEvaluateSubmit = () => {
    triggerChaos();
    const evaluated = evaluateExpression(calcInput);
    if (evaluated !== null && evaluated === question.answer) {
      setCalcInput('');
      onCorrect();
    } else {
      setCalcInput('');
      onWrong();
    }
  };

  const handleKeyPress = (label) => {
    if (label === '=') {
      handleEvaluateSubmit();
      return;
    }

    triggerChaos();
    if (errorMsg) {
      onClearError();
    }

    if (label === 'Clear') {
      setCalcInput('');
      return;
    }

    if (OPERATORS.has(label)) {
      setCalcInput((prev) => {
        if (!prev) {
          return label === '-' ? '-' : '';
        }
        const lastChar = prev[prev.length - 1];
        if (OPERATORS.has(lastChar)) {
          if (prev === '-' && label !== '-') {
            return prev;
          }
          return prev.slice(0, -1) + label;
        }
        return prev.length < 16 ? prev + label : prev;
      });
      return;
    }

    setCalcInput((prev) => (prev.length < 16 ? prev + label : prev));
  };

  return (
    <motion.div
      data-testid="calculator-captcha"
      initial={{ opacity: 0, scale: 0.94, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          data-testid="calculator-question"
          className="font-impact text-base sm:text-lg text-black"
        >
          {question.text}
        </span>

        <button
          type="button"
          onPointerDown={() => {
            onKeypadHoldChange?.(true);
            setIsHoldingKeypad(true);
          }}
          onClick={handleEvaluateSubmit}
          data-testid="calculator-submit-btn"
          className="touch-btn min-h-[50px] min-w-[50px] px-4 py-2 bg-[#FF00AA] text-[#FFFF00] font-impact text-sm border-2 border-black cursor-pointer"
        >
          Submit
        </button>
      </div>

      <div
        data-testid="calculator-display"
        aria-live="polite"
        className="w-full min-h-[48px] bg-black text-[#39FF14] font-impact text-xl px-3 py-2 border-4 border-[#FF00AA] flex items-center justify-end tracking-wider break-all"
      >
        {calcInput || '?'}
      </div>

      <div
        data-testid="calculator-keypad"
        onPointerDown={() => {
          onKeypadHoldChange?.(true);
          setIsHoldingKeypad(true);
        }}
        className="grid grid-cols-4 sm:grid-cols-5 gap-2"
      >
        {keyOrder.map((label) => (
          <motion.button
            key={label}
            layout="position"
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            type="button"
            onClick={() => handleKeyPress(label)}
            data-testid={`calculator-key-${label}`}
            className={`touch-btn min-h-[50px] min-w-[50px] w-full px-1 py-2 border-2 border-black cursor-pointer flex items-center justify-center ${getKeyButtonStyle(
              label
            )}`}
          >
            <span className="pointer-events-none">{label}</span>
          </motion.button>
        ))}
      </div>

      {errorMsg && (
        <p
          role="alert"
          data-testid="calculator-error"
          className="font-comic text-xs sm:text-sm font-bold bg-black text-[#FF6600] px-3 py-1.5 border-2 border-[#FF00AA]"
        >
          {errorMsg}
        </p>
      )}
    </motion.div>
  );
}
