import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { getChaosFontBySeed } from '../utils/chaos';

const BATCH_SIZE = 10;
const MOBILE_BOX_SIZE = 44;
const DESKTOP_BOX_SIZE = 52;
const MIN_BOX_SIZE = 36;
const SIZE_SHRINK_STEP = 2;
const BOX_GAP = 12;
const EDGE_PADDING = 12;
const MAX_PLACEMENT_ATTEMPTS = 200;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getBaseBoxSize(viewportWidth) {
  return viewportWidth < 640 ? MOBILE_BOX_SIZE : DESKTOP_BOX_SIZE;
}

function randomRotation() {
  return Number((Math.random() * 16 - 8).toFixed(1));
}

function getRotatedBoundingRect(x, y, size, rotateDeg) {
  const rad = (rotateDeg * Math.PI) / 180;
  const extent = size * (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)));
  const pad = (extent - size) / 2;
  return {
    left: x - pad,
    top: y - pad,
    right: x + size + pad,
    bottom: y + size + pad,
  };
}

function rectsOverlapWithGap(a, b, gap) {
  return !(
    a.right + gap <= b.left ||
    b.right + gap <= a.left ||
    a.bottom + gap <= b.top ||
    b.bottom + gap <= a.top
  );
}

function getObstacleRects(cardEl, viewportW, viewportH) {
  const obstacles = [];
  const mainEl = cardEl?.closest('main') || cardEl;
  const cardRect = mainEl?.getBoundingClientRect();

  if (cardRect && cardRect.width > 0 && cardRect.height > 0) {
    obstacles.push({
      left: cardRect.left,
      top: cardRect.top,
      right: cardRect.right,
      bottom: cardRect.bottom,
    });
  } else {
    obstacles.push({
      left: Math.max(0, viewportW / 2 - 280),
      top: Math.max(0, viewportH / 2 - 180),
      right: Math.min(viewportW, viewportW / 2 + 280),
      bottom: Math.min(viewportH, viewportH / 2 + 180),
    });
  }

  return obstacles;
}

function placeBoxesRandomly(rotations, size, viewportW, viewportH, obstacleRects) {
  const placedRects = [];
  const positions = new Array(rotations.length);

  // Shuffle placement order so previously filled boxes and new boxes interleave across the screen
  const order = Array.from({ length: rotations.length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  for (const idx of order) {
    const rotate = rotations[idx];
    const rad = (rotate * Math.PI) / 180;
    const extent = size * (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)));
    const pad = (extent - size) / 2;

    const minX = EDGE_PADDING + pad;
    const maxX = viewportW - EDGE_PADDING - size - pad;
    const minY = EDGE_PADDING + pad;
    const maxY = viewportH - EDGE_PADDING - size - pad;

    if (maxX < minX || maxY < minY) {
      return null;
    }

    let placed = false;
    for (let attempt = 0; attempt < MAX_PLACEMENT_ATTEMPTS; attempt += 1) {
      const x = minX + Math.random() * (maxX - minX);
      const y = minY + Math.random() * (maxY - minY);
      const candidate = getRotatedBoundingRect(x, y, size, rotate);

      let collides = false;
      for (const obs of obstacleRects) {
        if (rectsOverlapWithGap(candidate, obs, BOX_GAP)) {
          collides = true;
          break;
        }
      }
      if (!collides) {
        for (const other of placedRects) {
          if (rectsOverlapWithGap(candidate, other, BOX_GAP)) {
            collides = true;
            break;
          }
        }
      }

      if (!collides) {
        positions[idx] = { x: Math.round(x), y: Math.round(y) };
        placedRects.push(candidate);
        placed = true;
        break;
      }
    }

    if (!placed) {
      return null;
    }
  }

  return positions;
}

function placeBoxesFallbackGrid(rotations, size, viewportW, viewportH, obstacleRects) {
  const step = 6;
  const gapsToTry = [BOX_GAP, 6, 2, 0];

  for (const gap of gapsToTry) {
    const placedRects = [];
    const positions = new Array(rotations.length);
    let allPlaced = true;

    for (let idx = 0; idx < rotations.length; idx += 1) {
      const rotate = rotations[idx];
      const rad = (rotate * Math.PI) / 180;
      const extent = size * (Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad)));
      const pad = (extent - size) / 2;

      const minX = EDGE_PADDING + pad;
      const maxX = Math.max(minX, viewportW - EDGE_PADDING - size - pad);
      const minY = EDGE_PADDING + pad;
      const maxY = Math.max(minY, viewportH - EDGE_PADDING - size - pad);

      const candidates = [];
      for (let y = minY; y <= maxY; y += step) {
        for (let x = minX; x <= maxX; x += step) {
          candidates.push({ x, y });
        }
      }
      for (let i = candidates.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }

      let found = false;
      for (const pt of candidates) {
        const rect = getRotatedBoundingRect(pt.x, pt.y, size, rotate);
        const hitsObstacle = obstacleRects.some((obs) => rectsOverlapWithGap(rect, obs, gap));
        if (hitsObstacle) continue;
        const hitsBox = placedRects.some((other) => rectsOverlapWithGap(rect, other, gap));
        if (hitsBox) continue;

        positions[idx] = { x: Math.round(pt.x), y: Math.round(pt.y) };
        placedRects.push(rect);
        found = true;
        break;
      }

      if (!found) {
        allPlaced = false;
        break;
      }
    }

    if (allPlaced) {
      return positions;
    }
  }

  return rotations.map((_, idx) => ({
    x: EDGE_PADDING + (idx % 5) * (size + 4),
    y: 110 + Math.floor(idx / 5) * (size + 4),
  }));
}

function computeNonOverlappingLayout(
  rotations,
  viewportW,
  viewportH,
  obstacleRects,
  preferredMaxSize = null
) {
  const baseSize = getBaseBoxSize(viewportW);
  const startSize =
    preferredMaxSize !== null
      ? Math.max(MIN_BOX_SIZE, Math.min(baseSize, preferredMaxSize))
      : baseSize;

  for (let size = startSize; size >= MIN_BOX_SIZE; size -= SIZE_SHRINK_STEP) {
    for (let pass = 0; pass < 3; pass += 1) {
      const positions = placeBoxesRandomly(
        rotations,
        size,
        viewportW,
        viewportH,
        obstacleRects
      );
      if (positions) {
        return { size, positions };
      }
    }
  }

  return {
    size: MIN_BOX_SIZE,
    positions: placeBoxesFallbackGrid(
      rotations,
      MIN_BOX_SIZE,
      viewportW,
      viewportH,
      obstacleRects
    ),
  };
}

export default function Section2Email({ data, onUpdate, onNext, chaosTick, triggerChaos }) {
  const initialChars = (() => {
    const existing = data.email || '';
    if (!existing) return Array(BATCH_SIZE).fill('');
    const total = Math.ceil(Math.max(BATCH_SIZE, existing.length) / BATCH_SIZE) * BATCH_SIZE;
    return Array.from({ length: total }, (_, idx) => existing[idx] || '');
  })();

  const [chars, setChars] = useState(initialChars);
  const [rotations, setRotations] = useState(() =>
    Array.from({ length: initialChars.length }, randomRotation)
  );
  const [focusedIndex, setFocusedIndex] = useState(null);
  const [layout, setLayout] = useState(null);

  const cardRef = useRef(null);
  const inputRefs = useRef([]);
  const rotationsRef = useRef(rotations);

  useEffect(() => {
    rotationsRef.current = rotations;
  }, [rotations]);

  const assembledEmail = chars.join('');
  const isValidEmail = EMAIL_REGEX.test(assembledEmail);
  const headingFont = getChaosFontBySeed(chaosTick + 1);

  const recomputeLayout = useCallback((targetRotations, preferredMaxSize = null) => {
    if (typeof window === 'undefined') return;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const obstacles = getObstacleRects(cardRef.current, viewportW, viewportH);
    const nextLayout = computeNonOverlappingLayout(
      targetRotations,
      viewportW,
      viewportH,
      obstacles,
      preferredMaxSize
    );
    setLayout(nextLayout);
  }, []);

  useLayoutEffect(() => {
    recomputeLayout(rotationsRef.current, null);
  }, [recomputeLayout]);

  useEffect(() => {
    let rafId = null;
    let timerId = null;

    const handleViewportChange = () => {
      recomputeLayout(rotationsRef.current, null);
    };

    const handleOrientationChange = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      rafId = requestAnimationFrame(() => {
        recomputeLayout(rotationsRef.current, null);
      });
      timerId = setTimeout(() => {
        recomputeLayout(rotationsRef.current, null);
      }, 100);
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', handleOrientationChange);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [recomputeLayout]);

  const applyCharacterUpdate = (index, nextChar) => {
    if (focusedIndex !== index) return;

    const normalized = nextChar ? nextChar.slice(0, 1) : '';
    const nextChars = [...chars];
    nextChars[index] = normalized;

    const nextEmail = nextChars.join('');
    onUpdate({ email: nextEmail });
    triggerChaos();

    const allFilled = normalized !== '' && nextChars.every((ch) => ch !== '');
    if (allFilled) {
      const expandedChars = [...nextChars, ...Array(BATCH_SIZE).fill('')];
      const nextRotations = [
        ...rotations,
        ...Array.from({ length: BATCH_SIZE }, randomRotation),
      ];
      setChars(expandedChars);
      rotationsRef.current = nextRotations;
      setRotations(nextRotations);
      setFocusedIndex(null);
      inputRefs.current[index]?.blur();
      recomputeLayout(nextRotations, layout?.size ?? null);
    } else {
      setChars(nextChars);
    }
  };

  const handleBoxFocus = (index, el) => {
    setFocusedIndex(index);
    if (el && el.value) {
      requestAnimationFrame(() => {
        try {
          el.setSelectionRange(0, el.value.length);
        } catch {
          // Ignore selection errors on unsupported input states
        }
      });
    }
  };

  const handleBoxBlur = (index) => {
    setFocusedIndex((prev) => (prev === index ? null : prev));
  };

  const handleBoxKeyDown = (index, e) => {
    if (focusedIndex !== index) {
      e.preventDefault();
      return;
    }
    if (e.nativeEvent?.isComposing || e.key === 'Process' || e.key === 'Dead') {
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      applyCharacterUpdate(index, '');
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      applyCharacterUpdate(index, e.key);
    }
  };

  const handleBoxBeforeInput = (index, e) => {
    if (focusedIndex !== index) {
      e.preventDefault();
      return;
    }
    if (e.data && e.data.length >= 1) {
      const el = e.currentTarget;
      if (el.value.length >= 1 && el.selectionStart === el.selectionEnd) {
        e.preventDefault();
        applyCharacterUpdate(index, e.data.slice(0, 1));
      }
    }
  };

  const handleBoxChange = (index, rawValue) => {
    if (focusedIndex !== index) return;

    if (!rawValue) {
      applyCharacterUpdate(index, '');
      return;
    }
    if (rawValue.length === 1) {
      applyCharacterUpdate(index, rawValue);
      return;
    }

    const prev = chars[index] || '';
    if (prev && rawValue.startsWith(prev)) {
      applyCharacterUpdate(index, rawValue.slice(-1));
    } else if (prev && rawValue.endsWith(prev)) {
      applyCharacterUpdate(index, rawValue.slice(0, 1));
    } else {
      applyCharacterUpdate(index, rawValue.slice(0, 1));
    }
  };

  useEffect(() => {
    const handleOutsidePointerDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-testid^="email-box-"]')) {
        return;
      }
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setFocusedIndex(null);
    };

    window.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => window.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, []);

  const boxesPortal =
    layout && (
      <div
        data-testid="email-boxes-portal"
        className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden"
      >
        {chars.map((char, index) => {
          const pos = layout.positions[index];
          const rotate = rotations[index] ?? 0;
          if (!pos) return null;
          const isFocused = focusedIndex === index;

          return (
            <motion.div
              key={index}
              initial={false}
              animate={{ left: pos.x, top: pos.y, rotate }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              style={{
                position: 'fixed',
                width: `${layout.size}px`,
                height: `${layout.size}px`,
              }}
              className={`pointer-events-auto ${isFocused ? 'z-40' : 'z-30'}`}
            >
              <div
                onClick={() => inputRefs.current[index]?.focus()}
                className={`relative w-full h-full rounded-md bg-[#E5E7EB] transition-shadow ${
                  isFocused
                    ? 'border-[3px] border-[#2563EB] ring-4 ring-[#60A5FA]/80 shadow-[0_0_0_2px_#FFFFFF,4px_4px_0_#000000]'
                    : 'border-2 border-[#6B7280] shadow-[3px_3px_0_rgba(0,0,0,0.65)]'
                }`}
              >
                <span className="pointer-events-none select-none absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-mono font-bold text-gray-600 leading-none">
                  #{index + 1}
                </span>

                <input
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="email"
                  maxLength={1}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-label={`Email character #${index + 1}`}
                  data-testid={`email-box-${index + 1}`}
                  value={char}
                  onFocus={(e) => handleBoxFocus(index, e.currentTarget)}
                  onBlur={() => handleBoxBlur(index)}
                  onKeyDown={(e) => handleBoxKeyDown(index, e)}
                  onBeforeInput={(e) => handleBoxBeforeInput(index, e)}
                  onChange={(e) => handleBoxChange(index, e.target.value)}
                  className="w-full h-full bg-transparent text-center text-gray-900 font-bold text-base sm:text-lg pt-2.5 px-0.5 focus:outline-none caret-[#2563EB] touch-manipulation"
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    );

  return (
    <>
      <section
        ref={cardRef}
        data-testid="section-email"
        className="chaos-section-card border-4 bg-[#39FF14] p-4 sm:p-5 space-y-4 text-center"
      >
        <div className="bg-[#FFFF00] border-4 border-black p-3 shadow-[5px_5px_0_#FF00AA]">
          <h2 className={`${headingFont} rgb-glitch text-2xl sm:text-3xl text-[#FF00AA] leading-tight`}>
            Contact Information
          </h2>
          <p className="font-comic text-xs sm:text-sm text-black font-bold mt-1 leading-snug">
            Tap a box to enter 1 character per box (#1, #2, #3... order).
          </p>
        </div>

        <div className="min-h-[34px] flex items-center justify-center">
          {!isValidEmail ? (
            <p
              role="alert"
              data-testid="email-error"
              className="bg-white text-[#DC2626] border-2 border-black px-3 py-1 rounded text-xs sm:text-sm font-semibold shadow-[3px_3px_0_#000] text-center"
            >
              Please enter a valid email address.
            </p>
          ) : (
            <p className="bg-black text-[#39FF14] border-2 border-[#00FFFF] px-3 py-1 rounded text-xs sm:text-sm font-bold">
              Email address format verified.
            </p>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={!isValidEmail}
            onClick={onNext}
            data-testid="next-btn"
            className={`touch-btn px-7 py-3 border-4 border-black font-impact text-base sm:text-lg shadow-[5px_5px_0_#FF00AA] ${
              isValidEmail
                ? 'bg-[#00FFFF] text-black hover:bg-[#FFFF00] cursor-pointer'
                : 'bg-[#FF6600]/80 text-[#FFFF00] cursor-not-allowed opacity-80'
            }`}
          >
            Continue
          </motion.button>
        </div>
      </section>

      {typeof document !== 'undefined' && boxesPortal
        ? createPortal(boxesPortal, document.body)
        : boxesPortal}
    </>
  );
}
