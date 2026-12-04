export const CHAOS_FONTS = ['font-comic', 'font-impact', 'font-cursive'];

export const CLASHING_GRADIENTS = [
  'linear-gradient(115deg, #ff00aa 0%, #ffff00 35%, #39ff14 68%, #00ffff 100%)',
  'linear-gradient(240deg, #39ff14 0%, #ff6600 30%, #ff00aa 65%, #ffff00 100%)',
  'conic-gradient(from 45deg at 50% 50%, #00ffff, #ff00aa, #ffff00, #ff6600, #39ff14, #00ffff)',
  'linear-gradient(45deg, #ff6600 0%, #00ffff 33%, #ff00aa 66%, #39ff14 100%)',
  'radial-gradient(circle at 20% 30%, #ffff00 0%, #ff00aa 38%, #00ffff 70%, #ff6600 100%)',
  'linear-gradient(170deg, #00ffff 0%, #39ff14 28%, #ff00aa 62%, #ffff00 100%)',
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
