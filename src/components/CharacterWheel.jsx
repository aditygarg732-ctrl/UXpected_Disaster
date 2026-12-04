import { useEffect, useRef, useState } from 'react';

const UPPER_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const LOWER_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const DIGITS = '0123456789'.split('');
const SPECIAL_CHARS = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '-', '_', '+', '=', '?', '.', ',', ';'];
const VOWELS = ['a', 'e', 'i', 'o', 'u', 'A', 'E', 'I', 'O', 'U'];
const FULL_POOL = [...UPPER_LETTERS, ...LOWER_LETTERS, ...DIGITS, ...SPECIAL_CHARS];

const TOTAL_TILES = 40;
const OUTER_COUNT = 22;
const MIDDLE_COUNT = 14;
const INNER_COUNT = 4;
const TILE_SIZE = 36;

const TILE_PALETTES = [
  { bg: '#FF00AA', text: '#FFFFFF' },
  { bg: '#39FF14', text: '#000000' },
  { bg: '#00FFFF', text: '#000000' },
  { bg: '#FFFF00', text: '#000000' },
  { bg: '#FF6600', text: '#000000' },
  { bg: '#A855F7', text: '#FFFFFF' },
  { bg: '#38BDF8', text: '#000000' },
  { bg: '#FB7185', text: '#000000' },
];

const SYSTEM_FONT_STYLE = {
  fontFamily: 'Arial, Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  fontWeight: 400,
};

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffleInPlace(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildCharacterBatch() {
  const chars = [];

  // At least 6 copies of uppercase "B"
  for (let i = 0; i < 6; i += 1) {
    chars.push('B');
  }

  // At least 8 vowels (a, e, i, o, u in both cases)
  for (let i = 0; i < 8; i += 1) {
    chars.push(pickRandom(VOWELS));
  }

  // At least 6 special characters
  for (let i = 0; i < 6; i += 1) {
    chars.push(pickRandom(SPECIAL_CHARS));
  }

  // Fill remaining tiles randomly from keyboard character pool
  while (chars.length < TOTAL_TILES) {
    chars.push(pickRandom(FULL_POOL));
  }

  return shuffleInPlace(chars).map((char, idx) => ({
    char,
    color: TILE_PALETTES[idx % TILE_PALETTES.length],
  }));
}

export default function CharacterWheel({ onTilePointerDown }) {
  const [tiles, setTiles] = useState(() => buildCharacterBatch());
  const [innerSize, setInnerSize] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 640 ? 412 : 312
  );
  const wheelRef = useRef(null);

  // Reshuffle tile characters every 5 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setTiles(buildCharacterBatch());
    }, 5000);
    return () => clearInterval(id);
  }, []);

  // Keep polar coordinates matched to rendered wheel inner dimensions
  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return undefined;

    const updateSize = () => {
      const clientW = el.clientWidth;
      if (clientW > 0) {
        setInnerSize(clientW);
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const cx = innerSize / 2;
  const cy = innerSize / 2;
  const rOuter = innerSize * 0.442;
  const rMiddle = innerSize * 0.301;
  const rInner = innerSize * 0.16;
  const halfTile = TILE_SIZE / 2;

  const outerTiles = tiles.slice(0, OUTER_COUNT);
  const middleTiles = tiles.slice(OUTER_COUNT, OUTER_COUNT + MIDDLE_COUNT);
  const innerTiles = tiles.slice(OUTER_COUNT + MIDDLE_COUNT, TOTAL_TILES);

  const renderTile = (tile, idx, ringIndex, ringCount, radius) => {
    const angleDeg = ringIndex * (360 / ringCount);
    const angleRad = (angleDeg * Math.PI) / 180;
    const x = cx + radius * Math.cos(angleRad);
    const y = cy + radius * Math.sin(angleRad);

    return (
      <div
        key={idx}
        role="button"
        tabIndex={0}
        aria-label={`Character ${tile.char}`}
        data-testid={`wheel-tile-${idx}`}
        data-char={tile.char}
        onPointerDown={(e) => onTilePointerDown(e, tile)}
        style={{
          position: 'absolute',
          left: `${x - halfTile}px`,
          top: `${y - halfTile}px`,
          width: `${TILE_SIZE}px`,
          height: `${TILE_SIZE}px`,
          backgroundColor: tile.color.bg,
          color: tile.color.text,
          touchAction: 'none',
          animation: 'characterWheelCounterSpin 20s linear infinite',
          ...SYSTEM_FONT_STYLE,
        }}
        className="rounded-md border-2 border-black shadow-[2px_2px_0_#000] flex items-center justify-center text-base leading-none select-none cursor-grab active:cursor-grabbing"
      >
        {tile.char}
      </div>
    );
  };

  return (
    <div className="flex justify-center w-full py-2">
      <style>{`
        @keyframes characterWheelSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes characterWheelCounterSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
      `}</style>

      <div
        ref={wheelRef}
        data-testid="character-wheel"
        style={{
          position: 'relative',
          background:
            'conic-gradient(#ff00aa 0deg 45deg, #39ff14 45deg 90deg, #00ffff 90deg 135deg, #ffff00 135deg 180deg, #ff6600 180deg 225deg, #ff00aa 225deg 270deg, #39ff14 270deg 315deg, #00ffff 315deg 360deg)',
        }}
        className="relative mx-auto w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] shrink-0 rounded-full border-4 border-black shadow-[0_0_0_4px_#00FFFF,0_0_24px_#FF00AA]"
      >
        <div
          data-testid="character-wheel-spinner"
          style={{
            animation: 'characterWheelSpin 20s linear infinite',
          }}
          className="relative w-full h-full rounded-full"
        >
          {outerTiles.map((tile, ringIdx) =>
            renderTile(tile, ringIdx, ringIdx, OUTER_COUNT, rOuter)
          )}
          {middleTiles.map((tile, ringIdx) =>
            renderTile(tile, OUTER_COUNT + ringIdx, ringIdx, MIDDLE_COUNT, rMiddle)
          )}
          {innerTiles.map((tile, ringIdx) =>
            renderTile(
              tile,
              OUTER_COUNT + MIDDLE_COUNT + ringIdx,
              ringIdx,
              INNER_COUNT,
              rInner
            )
          )}
        </div>

        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black border-3 border-[#FFFF00] flex items-center justify-center text-center">
          <span
            style={SYSTEM_FONT_STYLE}
            className="text-[10px] sm:text-[11px] text-white font-semibold tracking-wide"
          >
            DRAG
          </span>
        </div>
      </div>
    </div>
  );
}
