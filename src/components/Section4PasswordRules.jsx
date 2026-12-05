import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';
import CharacterWheel from './CharacterWheel';
import { getChaosFontBySeed } from '../utils/chaos';

const PASSWORD_RULES = [
  {
    id: 'start-end-b',
    label: 'Password must start and end with the letter B',
    check: (p) => p.length > 0 && p[0] === 'B' && p[p.length - 1] === 'B',
  },
  {
    id: 'palindrome',
    label: 'Password must be a palindrome',
    check: (p) => p.length > 0 && p === p.split('').reverse().join(''),
  },
  {
    id: 'min-10',
    label: 'Password must be at least 10 characters long',
    check: (p) => p.length >= 10,
  },
  {
    id: 'vowels-4',
    label: 'Password must contain at least 4 vowels',
    check: (p) => (p.match(/[aeiou]/gi) || []).length >= 4,
  },
  {
    id: 'special-2',
    label: 'Password must contain at least 2 special characters',
    check: (p) => (p.match(/[^a-zA-Z0-9]/g) || []).length >= 2,
  },
];

const SYSTEM_FONT_STYLE = {
  fontFamily: 'Arial, Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  fontWeight: 400,
};

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleDifferentOrder(prevOrder) {
  let next = shuffleArray(prevOrder);
  if (next.every((id, idx) => id === prevOrder[idx]) && next.length > 1) {
    [next[0], next[1]] = [next[1], next[0]];
  }
  return next;
}

function isInsideRect(x, y, rect, pad = 10) {
  if (!rect) return false;
  return (
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad
  );
}

function computeInsertIndex(x, y, items, tileRefs, excludeUid = null) {
  const candidates = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (excludeUid && item.uid === excludeUid) continue;
    const el = tileRefs[item.uid];
    if (!el) continue;
    candidates.push({ index: candidates.length, rect: el.getBoundingClientRect() });
  }

  if (candidates.length === 0) return 0;

  let bestRowY = candidates[0].rect.top + candidates[0].rect.height / 2;
  let minRowDist = Math.abs(y - bestRowY);
  for (const c of candidates) {
    const cy = c.rect.top + c.rect.height / 2;
    const dist = Math.abs(y - cy);
    if (dist < minRowDist) {
      minRowDist = dist;
      bestRowY = cy;
    }
  }

  const rowItems = candidates.filter(
    (c) => Math.abs(c.rect.top + c.rect.height / 2 - bestRowY) <= 22
  );

  for (const c of rowItems) {
    const midX = c.rect.left + c.rect.width / 2;
    if (x < midX) {
      return c.index;
    }
  }

  return rowItems[rowItems.length - 1].index + 1;
}

function buildInitialItems(existingPassword) {
  if (!existingPassword) return [];
  return existingPassword.split('').map((char, idx) => ({
    uid: `init-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    char,
  }));
}

export default function Section4PasswordRules({
  data,
  onUpdate,
  onNext,
  chaosTick,
  triggerChaos,
  onPlatformInteractionChange,
}) {
  const [passwordItems, setPasswordItems] = useState(() =>
    buildInitialItems(data.password || '')
  );
  const [ruleOrder, setRuleOrder] = useState(() => PASSWORD_RULES.map((r) => r.id));
  const [hiddenRuleIds, setHiddenRuleIds] = useState([]);
  const [dragState, setDragState] = useState(null);
  const [isHoldingWheel, setIsHoldingWheel] = useState(false);
  const [overSlotArea, setOverSlotArea] = useState(false);

  const slotAreaRef = useRef(null);
  const slotTileRefs = useRef({});
  const dragRef = useRef(null);
  const passwordItemsRef = useRef(passwordItems);

  useEffect(() => {
    passwordItemsRef.current = passwordItems;
  }, [passwordItems]);

  const password = useMemo(
    () => passwordItems.map((item) => item.char).join(''),
    [passwordItems]
  );

  useEffect(() => {
    if (data.password !== password || data.wheelPassword !== password) {
      onUpdate({ password, wheelPassword: password });
    }
  }, [password, data.password, data.wheelPassword, onUpdate]);

  // Rule Chaos 1: Reshuffle the order of the 5 rules every 4 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setRuleOrder((prev) => shuffleDifferentOrder(prev));
    }, 4000);
    return () => clearInterval(id);
  }, []);

  // Rule Chaos 2: Every 10 seconds, hide 1-3 rules for 3 seconds, then reappear at random positions
  useEffect(() => {
    let revealTimeout = null;
    const intervalId = setInterval(() => {
      const hideCount = 1 + Math.floor(Math.random() * 3);
      const idsToHide = shuffleArray(PASSWORD_RULES.map((r) => r.id)).slice(0, hideCount);
      setHiddenRuleIds(idsToHide);

      if (revealTimeout) clearTimeout(revealTimeout);
      revealTimeout = setTimeout(() => {
        setHiddenRuleIds([]);
        setRuleOrder((prev) => shuffleDifferentOrder(prev));
      }, 3000);
    }, 10000);

    return () => {
      clearInterval(intervalId);
      if (revealTimeout) clearTimeout(revealTimeout);
    };
  }, []);

  // Pause platform movement while holding/dragging on the character wheel or tiles
  const isInteractingWithWheel = Boolean(dragState) || isHoldingWheel;
  useEffect(() => {
    onPlatformInteractionChange?.(isInteractingWithWheel);
    return () => {
      onPlatformInteractionChange?.(false);
    };
  }, [isInteractingWithWheel, onPlatformInteractionChange]);

  useEffect(() => {
    if (!isHoldingWheel) return undefined;
    const stopHold = () => {
      setIsHoldingWheel(false);
      onPlatformInteractionChange?.(false);
    };
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);
    return () => {
      window.removeEventListener('pointerup', stopHold);
      window.removeEventListener('pointercancel', stopHold);
    };
  }, [isHoldingWheel, onPlatformInteractionChange]);

  // Pointer-event drag handling (mouse + touch)
  useEffect(() => {
    if (!dragState) return undefined;

    const handlePointerMove = (e) => {
      const current = dragRef.current;
      if (!current) return;

      const x = e.clientX;
      const y = e.clientY;
      const moved =
        current.moved || Math.hypot(x - current.startX, y - current.startY) > 4;

      const updated = { ...current, x, y, moved };
      dragRef.current = updated;
      setDragState(updated);

      const slotRect = slotAreaRef.current?.getBoundingClientRect();
      setOverSlotArea(isInsideRect(x, y, slotRect, 10));
    };

    const handlePointerUp = (e) => {
      const current = dragRef.current;
      if (!current) return;

      const x = e.clientX;
      const y = e.clientY;
      const slotRect = slotAreaRef.current?.getBoundingClientRect();
      const inside = isInsideRect(x, y, slotRect, 10);
      const movedEnough =
        current.moved || Math.hypot(x - current.startX, y - current.startY) > 4;

      if (current.source === 'wheel') {
        if (inside && movedEnough) {
          const items = passwordItemsRef.current;
          const insertIdx = computeInsertIndex(x, y, items, slotTileRefs.current);
          const nextItem = {
            uid: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            char: current.char,
          };
          const nextItems = [...items];
          nextItems.splice(insertIdx, 0, nextItem);
          setPasswordItems(nextItems);
          triggerChaos();
        }
      } else if (current.source === 'slot') {
        if (!inside && movedEnough) {
          setPasswordItems((prev) => prev.filter((item) => item.uid !== current.uid));
          triggerChaos();
        } else if (inside && movedEnough) {
          const items = passwordItemsRef.current;
          const insertIdx = computeInsertIndex(
            x,
            y,
            items,
            slotTileRefs.current,
            current.uid
          );
          setPasswordItems((prev) => {
            const fromIdx = prev.findIndex((item) => item.uid === current.uid);
            if (fromIdx === -1) return prev;
            const remaining = prev.filter((item) => item.uid !== current.uid);
            const boundedIdx = Math.max(0, Math.min(remaining.length, insertIdx));
            remaining.splice(boundedIdx, 0, prev[fromIdx]);
            return remaining;
          });
          triggerChaos();
        }
      }

      dragRef.current = null;
      setDragState(null);
      setOverSlotArea(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState, triggerChaos]);

  const startWheelDrag = (e, tile) => {
    e.preventDefault();
    onPlatformInteractionChange?.(true);
    const initial = {
      source: 'wheel',
      char: tile.char,
      color: tile.color,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    dragRef.current = initial;
    setDragState(initial);
  };

  const startSlotDrag = (e, item) => {
    e.preventDefault();
    onPlatformInteractionChange?.(true);
    const initial = {
      source: 'slot',
      uid: item.uid,
      char: item.char,
      color: { bg: '#E5E7EB', text: '#111827' },
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
    dragRef.current = initial;
    setDragState(initial);
    setOverSlotArea(true);
  };

  // Validate ALL 5 rules (including hidden ones)
  const ruleResultsMap = useMemo(() => {
    const map = {};
    for (const rule of PASSWORD_RULES) {
      map[rule.id] = { ...rule, ok: rule.check(password) };
    }
    return map;
  }, [password]);

  const allValid = PASSWORD_RULES.every((rule) => ruleResultsMap[rule.id].ok);

  const visibleRules = ruleOrder
    .filter((id) => !hiddenRuleIds.includes(id))
    .map((id) => ruleResultsMap[id])
    .filter(Boolean);

  const headingFont = getChaosFontBySeed(chaosTick + 3);

  const dragGhost =
    dragState &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        data-testid="drag-ghost"
        style={{
          position: 'fixed',
          left: dragState.x,
          top: dragState.y,
          width: '36px',
          height: '36px',
          transform: 'translate(-50%, -50%) scale(1.12)',
          backgroundColor:
            dragState.source === 'slot' && !overSlotArea ? '#EF4444' : dragState.color.bg,
          color:
            dragState.source === 'slot' && !overSlotArea ? '#FFFFFF' : dragState.color.text,
          zIndex: 9999,
          ...SYSTEM_FONT_STYLE,
        }}
        className="pointer-events-none rounded-md border-2 border-black shadow-[3px_3px_0_#000] flex items-center justify-center text-base leading-none select-none"
      >
        {dragState.char}
      </div>,
      document.body
    );

  return (
    <section
      data-testid="section-password-rules"
      className="chaos-section-card border-4 bg-[#FFFF00] px-2 py-4 sm:p-5 space-y-4 overflow-visible"
    >
      {dragGhost}

      <div className="bg-[#FF6600] border-4 border-black p-3 shadow-[5px_5px_0_#39FF14]">
        <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FFFF00]`}>
          Password Setup
        </h2>
        <p className="font-sans text-xs sm:text-sm text-black font-semibold mt-0.5">
          Drag characters from the wheel into the password slot to satisfy all requirements.
        </p>
      </div>

      {/* 1. Rules list (5 rules with chaos reordering & periodic hiding) */}
      <div data-testid="password-rules-list" className="space-y-1.5">
        <AnimatePresence mode="popLayout">
          {visibleRules.map((rule) => (
            <motion.div
              key={rule.id}
              data-testid={`password-rule-${rule.id}`}
              layout
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className={`flex items-center gap-2.5 px-3 py-2 border-2 border-black rounded-md text-xs sm:text-sm font-medium ${
                rule.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-white text-gray-900'
              }`}
            >
              {rule.ok ? (
                <CheckCircle2
                  aria-label="Passed"
                  className="w-4 h-4 shrink-0 text-[#16A34A]"
                />
              ) : (
                <XCircle
                  aria-label="Not met"
                  className="w-4 h-4 shrink-0 text-[#DC2626]"
                />
              )}
              <span>{rule.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 2. Password slot area (drop zone) */}
      <div
        ref={slotAreaRef}
        data-testid="password-slot-area"
        style={{ touchAction: 'none' }}
        className={`min-h-[64px] w-full p-2.5 border-4 rounded-md flex flex-wrap items-center gap-2 transition-colors ${
          overSlotArea
            ? 'bg-[#E0F2FE] border-[#2563EB]'
            : 'bg-white border-black'
        }`}
      >
        {passwordItems.length === 0 ? (
          <span
            style={SYSTEM_FONT_STYLE}
            className="text-sm text-gray-500 select-none pointer-events-none"
          >
            Drag characters here
          </span>
        ) : (
          passwordItems.map((item) => {
            const isBeingDragged = dragState?.source === 'slot' && dragState?.uid === item.uid;
            return (
              <div
                key={item.uid}
                ref={(el) => {
                  slotTileRefs.current[item.uid] = el;
                }}
                role="button"
                tabIndex={0}
                data-testid="slot-char-tile"
                onPointerDown={(e) => startSlotDrag(e, item)}
                style={{
                  width: '36px',
                  height: '36px',
                  touchAction: 'none',
                  ...SYSTEM_FONT_STYLE,
                }}
                className={`rounded-md border-2 border-black bg-[#E5E7EB] text-gray-900 shadow-[2px_2px_0_#000] flex items-center justify-center text-base leading-none select-none cursor-grab active:cursor-grabbing ${
                  isBeingDragged ? 'opacity-40' : 'opacity-100'
                }`}
              >
                {item.char}
              </div>
            );
          })
        )}
      </div>

      {/* 3. Spinning character wheel (always visible, no overflow:hidden parent) */}
      <div
        className="overflow-visible"
        onPointerDown={() => {
          onPlatformInteractionChange?.(true);
          setIsHoldingWheel(true);
        }}
      >
        <CharacterWheel onTilePointerDown={startWheelDrag} />
      </div>

      {/* 4. Submit button */}
      <div className="flex justify-end pt-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          disabled={!allValid}
          onClick={onNext}
          data-testid="next-btn"
          className={`touch-btn px-6 py-3 border-4 border-black font-impact text-base sm:text-lg shadow-[5px_5px_0_#00FFFF] ${
            allValid
              ? 'bg-[#39FF14] text-black hover:bg-[#00FFFF] cursor-pointer'
              : 'bg-gray-300 text-gray-600 cursor-not-allowed opacity-85'
          }`}
        >
          Submit
        </motion.button>
      </div>
    </section>
  );
}
