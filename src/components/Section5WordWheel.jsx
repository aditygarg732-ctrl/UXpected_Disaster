import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import ChaosLabel from '../utils/ChaosLabel';
import { CHAOS_FONTS, getChaosFontBySeed } from '../utils/chaos';

const LOWER_KEYS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const UPPER_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGIT_KEYS = '0123456789'.split('');
const SYMBOL_KEYS = ['!', '@', '#', '$', '%', '^', '&', '*', '?', '_', '-', '+', '='];
const STANDARD_TOKENS = [
  'B',
  'SEC',
  'KEY',
  'PIN',
  'AUTH',
  '99',
  'ID',
  'SYS',
  'NET',
  'PRO',
  'MAX',
  'VIP',
  '!@!',
  'AA',
];

const WHEEL_MODES = [
  { id: 'mix', label: 'All' },
  { id: 'lower', label: 'a-z' },
  { id: 'upper', label: 'A-Z' },
  { id: 'nums', label: '0-9 & Symbols' },
  { id: 'words', label: 'Tokens' },
];

const CHIP_COLORS = [
  { bg: '#FF00AA', text: '#FFFF00' },
  { bg: '#39FF14', text: '#000000' },
  { bg: '#00FFFF', text: '#000000' },
  { bg: '#FFFF00', text: '#FF00AA' },
  { bg: '#FF6600', text: '#000000' },
];

function shuffleArray(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildWheelTokens(mode) {
  let pool;
  if (mode === 'lower') {
    pool = shuffleArray(LOWER_KEYS);
  } else if (mode === 'upper') {
    pool = shuffleArray(UPPER_KEYS);
  } else if (mode === 'nums') {
    pool = shuffleArray([...DIGIT_KEYS, ...SYMBOL_KEYS]);
  } else if (mode === 'words') {
    pool = shuffleArray(STANDARD_TOKENS);
  } else {
    pool = shuffleArray([
      ...shuffleArray(STANDARD_TOKENS).slice(0, 6),
      ...shuffleArray([...LOWER_KEYS, ...UPPER_KEYS]).slice(0, 8),
      ...shuffleArray(DIGIT_KEYS).slice(0, 4),
      ...shuffleArray(SYMBOL_KEYS).slice(0, 4),
    ]);
  }

  return pool.slice(0, 26).map((value, idx) => ({
    id: `${mode}-${idx}-${value}-${Math.random().toString(36).slice(2, 6)}`,
    value,
    color: CHIP_COLORS[idx % CHIP_COLORS.length],
    fontClass: CHAOS_FONTS[idx % CHAOS_FONTS.length],
  }));
}

function isInsideRect(x, y, rect, pad = 14) {
  if (!rect) return false;
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

export default function Section5WordWheel({
  data,
  onUpdate,
  onNext,
  chaosTick,
  triggerChaos,
}) {
  const [showPass, setShowPass] = useState(true);
  const [wheelMode, setWheelMode] = useState('mix');
  const [wheelTokens, setWheelTokens] = useState(() => buildWheelTokens('mix'));
  const [droppedWords, setDroppedWords] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  const [dragState, setDragState] = useState(null);
  const [overSlotArea, setOverSlotArea] = useState(false);
  const [hoverSlotIndex, setHoverSlotIndex] = useState(null);

  const slotAreaRef = useRef(null);
  const droppedChipRefs = useRef({});
  const dragRef = useRef(null);

  const wheelPassword = droppedWords.map((w) => w.value).join('');
  const isWheelComplete = droppedWords.length >= 3;
  const headingFont = getChaosFontBySeed(chaosTick + 4);

  useEffect(() => {
    if (wheelPassword && data.wheelPassword !== wheelPassword) {
      onUpdate({ wheelPassword });
    }
  }, [wheelPassword, data.wheelPassword, onUpdate]);

  useEffect(() => {
    if (!dragState) return undefined;

    const handlePointerMove = (e) => {
      const current = dragRef.current;
      if (!current) return;

      const x = e.clientX;
      const y = e.clientY;
      const moved =
        current.moved || Math.hypot(x - current.startX, y - current.startY) > 6;

      const updated = { ...current, x, y, moved };
      dragRef.current = updated;
      setDragState(updated);

      const slotRect = slotAreaRef.current?.getBoundingClientRect();
      const inside = isInsideRect(x, y, slotRect, 14);
      setOverSlotArea(inside);

      if (inside && current.source === 'slot') {
        let targetIdx = null;
        for (let i = 0; i < droppedWords.length; i += 1) {
          const item = droppedWords[i];
          const el = droppedChipRefs.current[item.uid];
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 10 && y <= r.bottom + 10) {
            targetIdx = i;
            break;
          }
        }
        setHoverSlotIndex(targetIdx);
      } else {
        setHoverSlotIndex(null);
      }
    };

    const handlePointerUp = (e) => {
      const current = dragRef.current;
      if (!current) return;

      const x = e.clientX;
      const y = e.clientY;
      const slotRect = slotAreaRef.current?.getBoundingClientRect();
      const inside = isInsideRect(x, y, slotRect, 14);
      const draggedEnough =
        current.moved || Math.hypot(x - current.startX, y - current.startY) > 6;

      if (current.source === 'wheel') {
        if (inside && draggedEnough) {
          triggerChaos();
          setDroppedWords((prev) => [
            ...prev,
            {
              uid: `drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              value: current.value,
            },
          ]);
          setWheelTokens(buildWheelTokens(wheelMode));
          setStatusMsg(`Added "${current.value}". Wheel order updated.`);
        } else if (!draggedEnough) {
          setStatusMsg('Drag a token from the wheel into the password area below.');
        }
      } else if (current.source === 'slot') {
        if (!inside && draggedEnough) {
          triggerChaos();
          setDroppedWords((prev) => prev.filter((item) => item.uid !== current.uid));
          setStatusMsg(`Removed "${current.value}".`);
        } else if (inside && draggedEnough) {
          let targetIdx = null;
          for (let i = 0; i < droppedWords.length; i += 1) {
            const item = droppedWords[i];
            const el = droppedChipRefs.current[item.uid];
            if (!el) continue;
            const r = el.getBoundingClientRect();
            if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 12 && y <= r.bottom + 12) {
              targetIdx = i;
              break;
            }
          }
          if (targetIdx !== null && targetIdx !== current.fromIndex) {
            triggerChaos();
            setDroppedWords((prev) => {
              const copy = [...prev];
              const [movedItem] = copy.splice(current.fromIndex, 1);
              copy.splice(targetIdx, 0, movedItem);
              return copy;
            });
            setStatusMsg(`Moved "${current.value}" to position ${targetIdx + 1}.`);
          }
        }
      }

      dragRef.current = null;
      setDragState(null);
      setOverSlotArea(false);
      setHoverSlotIndex(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState, droppedWords, wheelMode, triggerChaos]);

  const startWheelDrag = (e, token) => {
    e.preventDefault();
    triggerChaos();
    const initial = {
      source: 'wheel',
      value: token.value,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      color: token.color,
    };
    dragRef.current = initial;
    setDragState(initial);
  };

  const startSlotDrag = (e, item, index) => {
    e.preventDefault();
    triggerChaos();
    const initial = {
      source: 'slot',
      uid: item.uid,
      value: item.value,
      fromIndex: index,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      color: { bg: '#39FF14', text: '#000000' },
    };
    dragRef.current = initial;
    setDragState(initial);
    setOverSlotArea(true);
  };

  const outerRing = wheelTokens.slice(0, 16);
  const innerRing = wheelTokens.slice(16, 26);

  const dragGhost =
    dragState &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        style={{
          position: 'fixed',
          left: dragState.x,
          top: dragState.y,
          transform: 'translate(-50%, -50%) scale(1.15) rotate(-6deg)',
          backgroundColor:
            dragState.source === 'slot' && !overSlotArea ? '#FF0000' : dragState.color.bg,
          color:
            dragState.source === 'slot' && !overSlotArea ? '#FFFFFF' : dragState.color.text,
        }}
        className="pointer-events-none z-50 px-3 py-2 border-4 border-black font-impact text-base shadow-[5px_5px_0_#00FFFF]"
      >
        {dragState.source === 'slot' && !overSlotArea
          ? `Remove ${dragState.value}`
          : dragState.value}
      </div>,
      document.body
    );

  return (
    <section
      data-testid="section-word-wheel"
      className="chaos-section-card border-4 bg-[#39FF14] p-4 sm:p-5 space-y-4"
    >
      {dragGhost}

      <div className="bg-[#FF00AA] border-4 border-black p-3 shadow-[5px_5px_0_#FFFF00]">
        <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FFFF00]`}>
          Password Confirmation
        </h2>
        <p className="font-comic text-xs sm:text-sm text-white font-bold rgb-glitch-soft">
          Drag at least 3 tokens from the wheel into the password area below.
        </p>
      </div>

      {/* Mode tabs + shuffle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {WHEEL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                triggerChaos();
                setWheelMode(m.id);
                setWheelTokens(buildWheelTokens(m.id));
              }}
              className={`touch-btn px-2.5 py-1 text-xs font-bold border-2 border-black cursor-pointer ${
                wheelMode === m.id
                  ? 'bg-[#FF00AA] text-[#FFFF00] font-impact'
                  : 'bg-[#00FFFF] text-black font-comic'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            triggerChaos();
            setWheelTokens(buildWheelTokens(wheelMode));
          }}
          className="touch-btn px-2.5 py-1 bg-[#FFFF00] text-black font-comic font-bold text-xs border-2 border-black cursor-pointer"
        >
          Shuffle
        </button>
      </div>

      {/* Spinning Word Wheel */}
      <div className="flex justify-center py-1">
        <div className="relative w-[290px] h-[290px] sm:w-[360px] sm:h-[360px] rounded-full border-[6px] border-black bg-black shadow-[0_0_0_5px_#FF00AA,0_0_24px_#00FFFF] overflow-hidden">
          <motion.div
            animate={dragState ? undefined : { rotate: 360 }}
            transition={{ repeat: Infinity, ease: 'linear', duration: 24 }}
            style={{
              background:
                'conic-gradient(#ff00aa 0deg 45deg, #39ff14 45deg 90deg, #00ffff 90deg 135deg, #ffff00 135deg 180deg, #ff6600 180deg 225deg, #ff00aa 225deg 270deg, #39ff14 270deg 315deg, #00ffff 315deg 360deg)',
            }}
            className="relative w-full h-full rounded-full"
          >
            {outerRing.map((token, idx) => {
              const angle = (idx / outerRing.length) * Math.PI * 2;
              const left = 50 + 39 * Math.cos(angle);
              const top = 50 + 39 * Math.sin(angle);
              return (
                <div
                  key={token.id}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => startWheelDrag(e, token)}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: token.color.bg,
                    color: token.color.text,
                    touchAction: 'none',
                  }}
                  className={`absolute min-w-[34px] min-h-[34px] px-1.5 py-1 border-2 border-black shadow-[2px_2px_0_#000] flex items-center justify-center text-xs sm:text-sm font-bold select-none cursor-grab active:cursor-grabbing ${token.fontClass}`}
                >
                  {token.value}
                </div>
              );
            })}

            {innerRing.map((token, idx) => {
              const angle = (idx / innerRing.length) * Math.PI * 2 + 0.3;
              const left = 50 + 21 * Math.cos(angle);
              const top = 50 + 21 * Math.sin(angle);
              return (
                <div
                  key={token.id}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => startWheelDrag(e, token)}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: token.color.bg,
                    color: token.color.text,
                    touchAction: 'none',
                  }}
                  className={`absolute min-w-[30px] min-h-[30px] px-1.5 py-0.5 border-2 border-black shadow-[2px_2px_0_#000] flex items-center justify-center text-xs font-bold select-none cursor-grab active:cursor-grabbing ${token.fontClass}`}
                >
                  {token.value}
                </div>
              );
            })}
          </motion.div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black border-4 border-[#FFFF00] flex flex-col items-center justify-center text-center">
            <span className="font-impact text-[10px] sm:text-xs text-[#39FF14]">DRAG</span>
            <span className="font-comic text-[9px] text-[#FF00AA] font-bold">TOKENS</span>
          </div>
        </div>
      </div>

      {/* Password Slot Area */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ChaosLabel as="span" chaosTick={chaosTick + 5} className="text-xs sm:text-sm">
            Password Area ({droppedWords.length}/3 minimum)
          </ChaosLabel>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                triggerChaos();
                setShowPass((s) => !s);
              }}
              className="touch-btn px-2.5 py-1 bg-[#FFFF00] text-black font-comic font-bold text-xs border-2 border-black cursor-pointer"
            >
              {showPass ? 'Hide' : 'Show'}
            </button>
            {droppedWords.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  triggerChaos();
                  setDroppedWords([]);
                  setStatusMsg('Password area cleared.');
                }}
                className="touch-btn px-2.5 py-1 bg-[#FF6600] text-black font-comic font-bold text-xs border-2 border-black cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div
          ref={slotAreaRef}
          data-testid="password-slot-area"
          className={`min-h-[82px] p-3 border-4 border-dashed flex flex-wrap items-center gap-2 ${
            overSlotArea ? 'bg-[#FFFF00]/45 border-[#FF00AA]' : 'bg-black border-[#FF00AA]'
          }`}
        >
          {droppedWords.length === 0 ? (
            <span className="font-comic text-xs sm:text-sm text-[#00FFFF] font-bold">
              Drag tokens from the wheel above into this area. Drag items to reorder or drag
              outside to remove.
            </span>
          ) : (
            droppedWords.map((item, idx) => (
              <div
                key={item.uid}
                ref={(el) => {
                  droppedChipRefs.current[item.uid] = el;
                }}
                role="button"
                tabIndex={0}
                onPointerDown={(e) => startSlotDrag(e, item, idx)}
                style={{ touchAction: 'none' }}
                className={`min-h-[38px] px-2.5 py-1.5 border-2 border-black font-impact text-sm select-none cursor-grab active:cursor-grabbing ${
                  hoverSlotIndex === idx
                    ? 'bg-[#FFFF00] text-[#FF00AA] scale-110'
                    : 'bg-[#39FF14] text-black'
                }`}
              >
                {showPass ? item.value : '*'}
              </div>
            ))
          )}
        </div>

        <div className="bg-black text-[#00FFFF] px-3 py-1.5 border-2 border-[#FF00AA] font-comic text-xs">
          Password Sequence:{' '}
          <span className="font-impact text-[#FFFF00]">
            {wheelPassword ? (showPass ? wheelPassword : '*'.repeat(wheelPassword.length)) : '(empty)'}
          </span>
        </div>

        {statusMsg && (
          <p className="font-comic text-xs font-bold bg-[#FFFF00] text-black px-2 py-1 border-2 border-black">
            {statusMsg}
          </p>
        )}
      </div>

      <div className="flex justify-end pt-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          disabled={!isWheelComplete}
          onClick={onNext}
          data-testid="next-btn"
          className={`touch-btn px-5 py-3 border-4 border-black font-impact text-base sm:text-lg shadow-[5px_5px_0_#FF00AA] ${
            isWheelComplete
              ? 'bg-[#FFFF00] text-black hover:bg-[#00FFFF] cursor-pointer'
              : 'bg-[#FF6600]/80 text-[#FFFF00] cursor-not-allowed opacity-80'
          }`}
        >
          Continue
        </motion.button>
      </div>
    </section>
  );
}
