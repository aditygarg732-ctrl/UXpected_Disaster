export const CHAOS_FONTS = ['font-comic', 'font-impact', 'font-cursive'];

export const SOLID_BG_PALETTE = [
  '#DC2626', // red
  '#000000', // black
  '#FACC15', // yellow
  '#2563EB', // blue
  '#16A34A', // green
  '#F97316', // orange
  '#9333EA', // purple
  '#EC4899', // pink
  '#FFFFFF', // white
  '#06B6D4', // cyan
];

export const CHAOS_LABEL_STYLES = [
  { bg: '#FF00AA', text: '#FFFF00', border: '#00FFFF' },
  { bg: '#39FF14', text: '#000000', border: '#FF00AA' },
  { bg: '#00FFFF', text: '#FF00AA', border: '#FF6600' },
  { bg: '#FFFF00', text: '#FF6600', border: '#39FF14' },
  { bg: '#FF6600', text: '#00FFFF', border: '#FFFF00' },
  { bg: '#000000', text: '#39FF14', border: '#FF00AA' },
];

export function pickRandomFont(exclude) {
  const pool = exclude ? CHAOS_FONTS.filter((f) => f !== exclude) : CHAOS_FONTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getChaosFontBySeed(seed) {
  return CHAOS_FONTS[Math.abs(seed) % CHAOS_FONTS.length];
}
