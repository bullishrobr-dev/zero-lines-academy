// ─────────────────────────────────────────────────────────────
// RushCard.tsx — the way into Rush hour.
//
// Customer of the Day is over in a minute and there is no second go. This is
// what comes after it, so it sits right underneath and says the one thing worth
// saying: your own best, and that it is there to be beaten.
// ─────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Timer } from 'lucide-react';
import { useRush } from '../hooks/useRush';
import { useLanguage } from '../contexts/LanguageContext';
import { haptic } from '../utils/haptics';

const COPY = {
  en: {
    title: 'Rush hour',
    first: '60 seconds. Have the line ready or they walk.',
    best: (n: number) => `Your best is ${n}. Beat it.`,
  },
  es: {
    title: 'Hora punta',
    first: '60 segundos. O tienes la frase lista o se van.',
    best: (n: number) => `Tu récord es ${n}. Supéralo.`,
  },
} as const;

export default function RushCard() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const c = language === 'es' ? COPY.es : COPY.en;
  const { best } = useRush();
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => {
        haptic('light');
        navigate('/rush');
      }}
      className="surface-raised flex w-full items-center gap-4 p-4 text-left"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-coral-tint text-coral-strong">
        <Timer size={24} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-h4 text-ink">{c.title}</span>
        <span className="block text-caption text-ink-2">{best > 0 ? c.best(best) : c.first}</span>
      </span>
      <ArrowRight size={20} className="shrink-0 text-coral-strong" aria-hidden="true" />
    </motion.button>
  );
}
