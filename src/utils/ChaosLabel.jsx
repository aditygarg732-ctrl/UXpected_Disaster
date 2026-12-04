import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CHAOS_FONTS, CHAOS_LABEL_STYLES } from './chaos';

/**
 * Label wrapper that always renders with chaotic neon colors, random font, and rotation from first load.
 */
export default function ChaosLabel({
  children,
  htmlFor,
  chaosTick = 0,
  className = '',
  as = 'label',
}) {
  const [instanceSeed] = useState(() => Math.floor(Math.random() * 997));

  const styleState = useMemo(() => {
    const hash = Math.abs(Math.imul(chaosTick + instanceSeed + 1, 2654435761));
    const paletteIdx = hash % CHAOS_LABEL_STYLES.length;
    const fontIdx = (hash >> 4) % CHAOS_FONTS.length;
    const rotate = Number((((hash >> 8) % 120) / 10 - 6).toFixed(1));
    return { paletteIdx, fontIdx, rotate };
  }, [chaosTick, instanceSeed]);

  const palette = CHAOS_LABEL_STYLES[styleState.paletteIdx];
  const fontClass = CHAOS_FONTS[styleState.fontIdx];
  const MotionTag = as === 'span' ? motion.span : motion.label;

  return (
    <MotionTag
      htmlFor={as === 'label' ? htmlFor : undefined}
      animate={{ rotate: styleState.rotate }}
      transition={{ type: 'spring', stiffness: 320, damping: 16 }}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        borderColor: palette.border,
      }}
      className={`inline-block px-2.5 py-1 border-3 font-bold rgb-glitch-soft ${fontClass} ${className}`}
    >
      {children}
    </MotionTag>
  );
}
