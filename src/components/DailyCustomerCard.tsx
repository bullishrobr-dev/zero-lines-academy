// ─────────────────────────────────────────────────────────────
// DailyCustomerCard.tsx — today's customer, on the home screen.
//
// Three states: nobody has spoken to them yet, half way through, and done. Done
// still says something worth a look (what they paid, and the week so far),
// because a finished card that only says "finished" is a dead square until
// midnight.
//
// Reads dailyRoster.ts and never dailyCustomers.ts, so the home screen does not
// download seventy scenes to show one name.
// ─────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useDailyCustomer } from '../hooks/useDailyCustomer';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../utils/currency';
import { haptic } from '../utils/haptics';
import { BEATS, type Score } from '../utils/dailyCustomer';

const COPY = {
  en: {
    title: 'Customer of the day',
    meta: 'One go · 1 minute',
    toBeat: (who: string, got: string) => `${who} got ${got}`,
    go: 'Go and get them',
    half: (n: string) => `${n} is still standing there.`,
    carryOn: 'Carry on',
    paid: (n: string) => `${n} paid`,
    walked: (n: string) => `${n} walked`,
    walkedSub: 'It happens. New one tomorrow.',
    week: 'This week',
    tomorrow: 'New one tomorrow',
  },
  es: {
    title: 'Cliente del día',
    meta: 'Una oportunidad · 1 minuto',
    toBeat: (who: string, got: string) => `${who}: ${got}`,
    go: 'A por la venta',
    half: (n: string) => `${n} sigue ahí esperándote.`,
    carryOn: 'Seguir',
    paid: (n: string) => `${n} ha pagado`,
    walked: (n: string) => `${n} se ha ido`,
    walkedSub: 'Cosas que pasan. Mañana, otro.',
    week: 'Esta semana',
    tomorrow: 'Mañana, otro',
  },
} as const;

const BAR: Record<Score, string> = { 100: 'bg-success', 50: 'bg-warning', 0: 'bg-danger' };

export default function DailyCustomerCard() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isEs = language === 'es';
  const c = isEs ? COPY.es : COPY.en;
  const { price } = useCurrency();
  const { customer, day, scores, isDone, paid, weekTotal, challenge } = useDailyCustomer();
  const started = scores.length > 0;

  const open = () => {
    haptic('light');
    navigate('/customer');
  };

  const bars = (
    <span className="flex w-28 items-center gap-1" aria-hidden="true">
      {Array.from({ length: BEATS }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${i < scores.length ? BAR[scores[i]] : 'bg-line'}`}
        />
      ))}
    </span>
  );

  if (isDone) {
    return (
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={open}
        className="surface-feature block w-full p-5 text-left"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-overline text-teal-strong">{c.title} · {day}</span>
          <ArrowRight size={20} className="shrink-0 text-teal-strong" aria-hidden="true" />
        </span>
        <span className="mt-2 flex items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block text-h4 text-ink">
              {paid === null ? c.walked(customer.name) : c.paid(customer.name)}
            </span>
            <span className="mt-2 block">{bars}</span>
          </span>
          {paid !== null && <span className="shrink-0 text-display-xl tabular-nums text-ink">{price(paid)}</span>}
        </span>
        <span className="mt-3 block text-caption text-ink-2">
          {weekTotal > 0 ? `${c.week}: ${price(weekTotal)} · ${c.tomorrow}` : c.walkedSub}
        </span>
      </motion.button>
    );
  }

  return (
    <div className="surface-feature p-5">
      <p className="text-overline text-teal-strong">{c.title} · {day}</p>
      <h2 className="mt-1 text-h1 text-ink">{customer.name}</h2>
      <p className="text-caption text-ink-2">{isEs ? customer.fromEs : customer.from}</p>
      <p className="mt-3 text-body text-ink">
        {started ? c.half(customer.name) : isEs ? customer.storyEs : customer.story}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {started ? bars : (
          <span className="text-caption text-ink-2">
            {challenge?.paid ? c.toBeat(challenge.by, price(challenge.paid)) : c.meta}
          </span>
        )}
        <button onClick={open} className="btn-primary text-button">
          {started ? c.carryOn : c.go}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
