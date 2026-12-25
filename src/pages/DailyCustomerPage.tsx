// ─────────────────────────────────────────────────────────────────────────────
// DailyCustomerPage.tsx — Customer of the Day.
//
// One customer, five moments, three lines each, one go. It ends in a price.
//
// ── WHY IT LOOKS LIKE THIS ──────────────────────────────────────────────────
// Read standing up, one thumb, with somebody about to walk past. So once you
// pick a line the other two go away and the screen turns into what just
// happened: what you said, what they did, why. Nothing to scroll back over.
//
// There is no running price on the way through. Telling a seller mid-demo that
// they are down to the voucher makes them play the number instead of the person,
// and it gives away the only thing worth waiting for, which is the end.
//
// The best line is shown the moment you miss it, not saved for a results page.
// This is training. The point is that they say it to somebody real an hour later.
// ─────────────────────────────────────────────────────────────────────────────

import { use, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, Minus, RotateCcw, Share2, X, type LucideIcon,
} from 'lucide-react';
import { beatsFor } from '../data/dailyBatches';
import { PLACES } from '../data/dailyPlaces';
import type { DailyBeat, DailyMove } from '../data/dailyScript';
import type { DailyCustomer } from '../data/dailyRoster';
import { SYRINGE_LADDER } from '../data/pricing';
import { getLessonMeta } from '../data/lessonMeta';
import { useDailyCustomer, type WeekDay } from '../hooks/useDailyCustomer';
import { useProgress } from '../hooks/useProgress';
import { useAuthContext } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { appLink } from '../utils/appLink';
import { useCurrency } from '../utils/currency';
import { haptic } from '../utils/haptics';
import {
  BEATS, bestPrice, challengeQuery, costliestBeat, firstName, hasWalked, isOver, moveOrder,
  isOwnChallenge, pricePaid, readChallenge, revealSteps, squares, xpFor, type Challenge, type Score,
} from '../utils/dailyCustomer';
import { ReminderOffer } from '../components/DailyReminder';
import RushCard from '../components/RushCard';
import XPToast from '../components/XPToast';
import ConfettiCelebration from '../components/ConfettiCelebration';

const COPY = {
  en: {
    title: 'Customer of the day',
    home: 'Home',
    rules: 'One go. Two bad lines and the chair is empty.',
    of: 'of',
    verdict: { 100: 'That is the one.', 50: 'Not wrong, but it costs you.', 0: 'That line loses the sale.' },
    say: 'Say this instead',
    lastLife: (n: string) => `On the street that was it. You get ${n} back this once, and it costs you.`,
    saved: 'That nearly lost it. A colleague stepped in and saved the sale, but not at your price.',
    gone: (n: string) => `One weak line too many. ${n} is gone.`,
    next: 'Next',
    finish: 'What did they pay?',
    paid: (n: string) => `${n} paid`,
    walked: (n: string) => `${n} walked`,
    forTwo: 'for two',
    perfect: (n: string) => `Nobody gets more than that out of ${n}. Clean game.`,
    left: (left: string, n: string, best: string) => `You left ${left} on the table. ${n} was good for ${best}.`,
    manager: 'And you had to fetch the manager to get it.',
    wasGood: (n: string, best: string) => `${n} was good for ${best}. The next one starts at zero again, so go and get them.`,
    handover: (n: string) => `Now pass ${n} to the upseller. Your job ends at the syringe.`,
    slipped: 'Where it slipped',
    week: 'Your week',
    lastWeek: 'Last week',
    tomorrow: 'New customer tomorrow',
    share: 'Send it to the group',
    copied: 'Copied',
    again: 'Practise this one again',
    practice: 'Practice',
    practiceNote: 'This one does not count. Your score today stays as it is.',
    practiceDone: 'Back to today',
    shareAsk: 'Beat that.',
    shareWalk: 'Walked out on me. Go on then, do better.',
    theyGot: (who: string, got: string, n: string) => `${who} got ${got} out of ${n}. Your turn.`,
    theyLost: (who: string, n: string) => `${n} walked out on ${who}. Show them how it is done.`,
    you: 'You',
    beat: (who: string) => `You win. Send it back to ${who}.`,
    lost: (who: string) => `${who} has you today. Tomorrow is another customer.`,
    level: 'Level. Neither of you is buying the coffee.',
    days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    xpMsg: 'Customer of the day',
  },
  es: {
    title: 'Cliente del día',
    home: 'Inicio',
    rules: 'Una oportunidad. Dos frases malas y te quedas con la silla vacía.',
    of: 'de',
    verdict: { 100: 'Esa es.', 50: 'No está mal, pero te cuesta.', 0: 'Con esa frase pierdes la venta.' },
    say: 'Mejor di esto',
    lastLife: (n: string) => `En la calle ya se habría acabado. Aquí ${n} te da otra oportunidad, solo una, y te cuesta.`,
    saved: 'Casi se te escapa. Alguien del equipo ha salvado la venta, pero no a tu precio.',
    gone: (n: string) => `Una frase floja de más. ${n} se ha ido.`,
    next: 'Siguiente',
    finish: '¿Cuánto ha pagado?',
    paid: (n: string) => `${n} ha pagado`,
    walked: (n: string) => `${n} se ha ido`,
    forTwo: 'por dos',
    perfect: (n: string) => `Nadie le saca más que eso a ${n}. Partida limpia.`,
    left: (left: string, n: string, best: string) => `Te has dejado ${left} por el camino. ${n} daba para ${best}.`,
    manager: 'Y encima has tenido que llamar al encargado.',
    wasGood: (n: string, best: string) => `${n} daba para ${best}. Con quien venga ahora empiezas de cero, así que a por ello.`,
    handover: (n: string) => `Ahora pasa a ${n} al upseller. Tu trabajo acaba en la jeringa.`,
    slipped: 'Dónde se te ha ido',
    week: 'Tu semana',
    lastWeek: 'La semana pasada',
    tomorrow: 'Mañana, cliente nuevo',
    share: 'Mándalo al grupo',
    copied: 'Copiado',
    again: 'Practicar con este cliente',
    practice: 'Práctica',
    practiceNote: 'Esta no cuenta. Tu resultado de hoy se queda como está.',
    practiceDone: 'Volver a lo de hoy',
    shareAsk: 'A ver si lo superas.',
    shareWalk: 'Se me ha ido. A ver si tú lo haces mejor.',
    theyGot: (who: string, got: string, n: string) => `${who} le ha sacado ${got} a ${n}. Te toca.`,
    theyLost: (who: string, n: string) => `A ${who} se le ha ido ${n}. Enséñale cómo se hace.`,
    you: 'Tú',
    beat: (who: string) => `Ganas tú. Mándaselo de vuelta a ${who}.`,
    lost: (who: string) => `Hoy te gana ${who}. Mañana, otro cliente.`,
    level: 'Empate. Aquí nadie paga el café.',
    days: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    xpMsg: 'Cliente del día',
  },
} as const;

const TONE: Record<Score, { bar: string; box: string; ink: string; icon: LucideIcon }> = {
  100: { bar: 'bg-success', box: 'bg-success-tint border-success/40', ink: 'text-success', icon: Check },
  50: { bar: 'bg-warning', box: 'bg-warning-tint border-warning/40', ink: 'text-warning', icon: Minus },
  0: { bar: 'bg-danger', box: 'bg-danger-tint border-danger/40', ink: 'text-danger', icon: X },
};

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** Straight quotes in the data, proper ones on the screen. */
const curl = (s: string) => s.replace(/"([^"]*)"/g, '“$1”');

type Copy = (typeof COPY)['en'] | (typeof COPY)['es'];

/* ─── The five moments ─── */

function BeatBar({ scores, at }: { scores: readonly Score[]; at: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {Array.from({ length: BEATS }, (_, i) => (
        <div
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
            i < scores.length ? TONE[scores[i]].bar : i === at ? 'bg-ink/30' : 'bg-surface-sunken'
          }`}
        />
      ))}
    </div>
  );
}

function Beat({
  beat, order, picked, isEs, c, name, walked, isLast, onPick, onNext,
}: {
  beat: DailyBeat;
  order: readonly number[];
  picked: DailyMove | null;
  isEs: boolean;
  c: Copy;
  name: string;
  walked: boolean;
  isLast: boolean;
  onPick: (m: DailyMove) => void;
  onNext: () => void;
}) {
  const { sub } = useCurrency();
  const say = (en: string, es: string) => curl(sub(isEs ? es : en));
  const best = beat.moves.find((m) => m.score === 100) as DailyMove;
  const nextRef = useRef<HTMLButtonElement>(null);

  // On a small phone the reaction can end below the fold. Bring the way forward
  // into view, and put the keyboard and the screen reader on it too.
  useEffect(() => {
    if (!picked) return;
    const id = window.setTimeout(() => {
      nextRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      nextRef.current?.focus({ preventScroll: true });
    }, 350);
    return () => window.clearTimeout(id);
  }, [picked]);

  return (
    <>
      <p className="mt-3 text-body text-ink-2">{say(beat.scene, beat.sceneEs)}</p>
      {beat.question && (
        <p className="mt-3 font-brand text-h2 italic text-ink">
          {say(beat.question, beat.questionEs ?? beat.question)}
        </p>
      )}

      {!picked ? (
        <div className="mt-6 space-y-3">
          {order.map((i) => {
            const m = beat.moves[i];
            return (
              <motion.button
                key={i}
                whileTap={{ scale: 0.98 }}
                onClick={() => onPick(m)}
                data-move={m.score}
                className="surface-raised block w-full min-h-touch p-4 text-left text-body-small font-medium text-ink"
              >
                {say(m.text, m.textEs)}
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 space-y-4" role="status">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className={`flex items-start gap-3 rounded-card border p-4 ${TONE[picked.score].box}`}
          >
            <PickIcon score={picked.score} />
            <p className="min-w-0 flex-1 text-body-small font-medium text-ink">
              {say(picked.text, picked.textEs)}
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.12, ease: EASE }}
            className="text-body text-ink"
          >
            {say(picked.reply, picked.replyEs)}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.24, ease: EASE }}
            className="space-y-4"
          >
            <div>
              <p className={`text-body-small font-semibold ${TONE[picked.score].ink}`}>
                {c.verdict[picked.score]}
              </p>
              <p className="text-body-small text-ink-2">{say(picked.feedback, picked.feedbackEs)}</p>
            </div>

            {picked.score !== 100 && (
              <div className="surface-flat p-4">
                <p className="text-overline text-success">{c.say}</p>
                <p className="mt-1.5 text-body-small font-medium text-ink">{say(best.text, best.textEs)}</p>
              </div>
            )}

            {(walked || picked.score === 0) && (
              <p className="text-body-small font-semibold text-ink">
                {walked ? c.gone(name) : isLast ? c.saved : c.lastLife(name)}
              </p>
            )}

            {/* The scroll margin is the docked bar. Without it "in view" means
                underneath the nav. */}
            <button
              ref={nextRef}
              onClick={onNext}
              className="btn-primary w-full scroll-mb-[calc(var(--nav-h)+1rem+env(safe-area-inset-bottom,0px))]"
            >
              {walked || isLast ? c.finish : c.next}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </motion.div>
        </div>
      )}
    </>
  );
}

function PickIcon({ score }: { score: Score }) {
  const Icon = TONE[score].icon;
  return <Icon size={18} strokeWidth={2.5} className={`mt-0.5 shrink-0 ${TONE[score].ink}`} aria-hidden="true" />;
}

/* ─── The reveal ─── */

/**
 * The price falling down the ladder until it stops where they stopped it.
 *
 * `live` only straight after a game. Opening the screen again later shows the
 * number, not the show.
 */
function PriceReveal({
  customer, paid, live, onSettled, walkedLabel,
}: {
  customer: DailyCustomer;
  paid: number | null;
  live: boolean;
  onSettled: () => void;
  walkedLabel: string;
}) {
  const { price } = useCurrency();
  const still = useReducedMotion();
  const rungs = revealSteps(customer, paid);
  const last = paid === null ? rungs.length : rungs.length - 1;
  const [at, setAt] = useState(live && !still ? 0 : last);
  const settled = at >= last;

  useEffect(() => {
    if (settled) {
      onSettled();
      return;
    }
    const id = window.setTimeout(() => {
      haptic(at + 1 >= last ? 'heavy' : 'light');
      setAt(at + 1);
    }, 420);
    return () => window.clearTimeout(id);
  }, [at, last, settled, onSettled]);

  const label = at < rungs.length ? price(rungs[at]) : walkedLabel;
  return (
    <div className="flex h-[72px] items-center" aria-live="off">
      <motion.p
        key={at}
        initial={live && !still ? { opacity: 0, y: -14 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE }}
        className={at < rungs.length
          ? `text-score ${settled ? 'text-ink' : 'text-ink-3'}`
          : 'text-display-xl text-danger'}
      >
        {label}
      </motion.p>
    </div>
  );
}

/* ─── The week ─── */

function Week({ days, total, last, c }: { days: WeekDay[]; total: number; last: number; c: Copy }) {
  const { price } = useCurrency();
  return (
    <section className="surface-flat p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-overline text-ink-2">{c.week}</h2>
        <p className="text-h3 text-ink">{price(total)}</p>
      </div>
      <ol className="mt-3 grid grid-cols-7 gap-1">
        {days.map((d, i) => (
          <li
            key={d.key}
            className={`flex min-w-0 flex-col items-center gap-1 rounded-chip py-2 ${d.isToday ? 'bg-teal-tint' : ''}`}
          >
            <span className="text-caption text-ink-3">{c.days[i]}</span>
            <span className={`text-caption tabular-nums ${d.paid ? 'font-semibold text-ink' : 'text-ink-3'}`}>
              {d.paid === undefined ? '·' : d.paid === null ? '0' : d.paid}
            </span>
          </li>
        ))}
      </ol>
      {last > 0 && (
        <p className="mt-2 text-caption text-ink-3">
          {c.lastWeek}: {price(last)}
        </p>
      )}
    </section>
  );
}

/* ─── The page ─── */

export default function DailyCustomerPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isEs = language === 'es';
  const c: Copy = isEs ? COPY.es : COPY.en;
  const { price } = useCurrency();
  const progress = useProgress();
  const game = useDailyCustomer();
  const { customer, day, challenge, takeOn } = game;
  const beats = use(beatsFor(customer.id));
  const { user } = useAuthContext();
  const me = firstName(user?.name ?? '');

  // Opened from a colleague's link. Your own link is not a challenge.
  const { search } = useLocation();
  useEffect(() => {
    const sent = readChallenge(search, day, customer);
    if (sent && !isOwnChallenge(search, user?.id ?? '')) takeOn(sent);
  }, [search, day, customer, user?.id, takeOn]);

  /* Practice runs on its own scores and never touches the saved ones. `round`
     reshuffles the lines, so it is the words you remember and not the position. */
  const [practice, setPractice] = useState<{ round: number; scores: Score[] } | null>(null);
  const scores: readonly Score[] = practice ? practice.scores : game.scores;

  const [picked, setPicked] = useState<DailyMove | null>(null);
  const [showResult, setShowResult] = useState(game.isDone);
  const [live, setLive] = useState(false);
  const [settled, setSettled] = useState(game.isDone);
  const [toast, setToast] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [copied, setCopied] = useState(false);
  const owedXP = useRef(0);

  // The beat on screen: the one just answered while its reaction is up.
  const at = picked ? scores.length - 1 : Math.min(scores.length, BEATS - 1);
  const beat = beats[at];
  const place = PLACES[beat.place];
  const from = isEs ? customer.fromEs : customer.from;

  const pick = (m: DailyMove) => {
    if (picked) return;
    haptic(m.score === 100 ? 'light' : m.score === 50 ? 'medium' : 'heavy');
    setPicked(m);
    if (practice) {
      setPractice({ ...practice, scores: [...practice.scores, m.score] });
      return;
    }
    const next = game.play(m.score);
    /* Paid the moment the last line is said, not when the result is looked at:
       a real customer walks up, the phone goes in the pocket, and the XP has to
       be there anyway. The toast waits for the reveal. */
    if (isOver(next)) {
      const xp = xpFor(customer, pricePaid(customer, next));
      if (progress.awardXP('customer', xp, 'Customer of the Day', game.today)) owedXP.current = xp;
    }
  };

  const next = () => {
    haptic('light');
    setPicked(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (isOver(scores)) {
      setLive(true);
      setSettled(false);
      setShowResult(true);
    }
  };

  const paid = pricePaid(customer, scores);
  const best = bestPrice(customer);
  const isPerfect = paid === best;

  const onSettled = useCallback(() => {
    setSettled(true);
    if (owedXP.current > 0) {
      setToast(owedXP.current);
      owedXP.current = 0;
      if (isPerfect) setCelebrate(true);
    }
  }, [isPerfect]);

  const startPractice = () => {
    haptic('light');
    setPractice((p) => ({ round: (p?.round ?? 0) + 1, scores: [] }));
    setShowResult(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };
  const leavePractice = () => {
    setPractice(null);
    setLive(false);
    setSettled(true);
    setShowResult(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const share = async () => {
    haptic('light');
    const text = [
      `Zero Lines · ${c.title} ${isEs ? 'n.º ' : '#'}${day}`,
      `${customer.name}, ${from}. ${isEs ? customer.storyEs : customer.story}`,
      `${squares(scores)} ${paid === null ? c.shareWalk : `${price(paid)}. ${c.shareAsk}`}`,
      appLink(`/customer?${challengeQuery(day, me, paid, user?.id)}`),
    ].join('\n\n');
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // They closed the share sheet. That is an answer, not an error.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  };

  const slip = costliestBeat(scores);
  const slipPlace = slip >= 0 ? PLACES[beats[slip].place] : null;
  const slipLesson =
    slipPlace && progress.isLessonUnlocked(slipPlace.lesson) ? getLessonMeta(slipPlace.lesson) : undefined;

  return (
    <div className="flex min-h-full flex-col px-5 pt-4">
      <XPToast visible={toast !== null} amount={toast ?? 0} message={c.xpMsg} onDismiss={() => setToast(null)} />
      <ConfettiCelebration trigger={celebrate} onComplete={() => setCelebrate(false)} />

      <div className="mb-1 flex items-center justify-between gap-3">
        <button
          onClick={() => navigate('/home')}
          className="-ml-2 flex min-h-touch items-center gap-1.5 px-2 text-ink-2 transition-colors active:text-ink"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span className="text-body-small">{c.home}</span>
        </button>
        <span className="text-overline text-ink-2">{practice ? c.practice : `${c.title} · ${day}`}</span>
      </div>

      {!showResult ? (
        <>
          <header className="mb-4">
            <h1 className="text-display text-ink">{customer.name}</h1>
            <p className="mt-0.5 text-body-small text-ink-2">{from}</p>
          </header>
          <BeatBar scores={scores} at={at} />
          {/* It arrives, it never leaves: no exit animation, so the next moment
              is on screen the instant they tap. Same reasoning as Layout.tsx. */}
          <motion.div
            key={`${practice?.round ?? 0}-${at}`}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18, ease: EASE }}
          >
            <p className="mt-4 text-overline text-teal-strong">
              {at + 1} {c.of} {BEATS} · {isEs ? place.es : place.en}
            </p>
            {at === 0 && !picked && (
              <>
                {challenge && !practice && (
                  <p className="mt-3 surface-flat px-4 py-3 text-body-small font-semibold text-ink">
                    {challenge.paid === null
                      ? c.theyLost(challenge.by, customer.name)
                      : c.theyGot(challenge.by, price(challenge.paid), customer.name)}
                  </p>
                )}
                <p className="mt-3 text-body text-ink">{isEs ? customer.storyEs : customer.story}</p>
              </>
            )}
            <Beat
              beat={beat}
              order={moveOrder(day, at, practice?.round ?? 0)}
              picked={picked}
              isEs={isEs}
              c={c}
              name={customer.name}
              walked={hasWalked(scores)}
              isLast={at === BEATS - 1}
              onPick={pick}
              onNext={next}
            />
            {at === 0 && !picked && (
              <p className="mt-4 text-caption text-ink-3">{practice ? c.practiceNote : c.rules}</p>
            )}
          </motion.div>
        </>
      ) : (
        <div className="space-y-5">
          <section
            className={`surface-feature p-5 ${isPerfect ? 'feature-gold' : paid === null ? 'feature-coral' : ''}`}
          >
            <h1 className="text-h3 text-ink">{paid === null && settled ? customer.name : c.paid(customer.name)}</h1>
            <PriceReveal
              key={`${practice?.round ?? 0}-${scores.join()}`}
              customer={customer}
              paid={paid}
              live={live}
              onSettled={onSettled}
              walkedLabel={c.walked('').trim()}
            />
            <div className={`transition-opacity duration-500 ${settled ? 'opacity-100' : 'opacity-0'}`}>
              <div className="mb-3 max-w-[180px]">
                <BeatBar scores={scores} at={-1} />
              </div>
              <p className="text-body-small text-ink">
                {paid === null
                  ? c.wasGood(customer.name, price(best))
                  : isPerfect
                    ? c.perfect(customer.name)
                    : c.left(price(best - paid), customer.name, price(best))}
                {paid === SYRINGE_LADDER.floor && ` ${c.manager}`}
              </p>
              {paid !== null && (
                <p className="mt-2 text-body-small text-ink-2">{c.handover(customer.name)}</p>
              )}
            </div>
          </section>

          {challenge && !practice && settled && <HeadToHead challenge={challenge} paid={paid} c={c} />}

          <div className={`space-y-5 transition-opacity duration-500 ${settled ? 'opacity-100' : 'opacity-0'}`}>
            {slipPlace && (
              <SlipCard
                label={c.slipped}
                place={isEs ? slipPlace.es : slipPlace.en}
                lesson={slipLesson ? { id: slipLesson.id, title: (isEs && slipLesson.titleEs) || slipLesson.title } : null}
                onOpen={(id) => navigate(`/lesson/${id}`)}
              />
            )}

            {practice ? (
              <div className="space-y-3">
                <button onClick={leavePractice} className="btn-primary w-full">{c.practiceDone}</button>
                <button onClick={startPractice} className="btn-quiet w-full">
                  <RotateCcw size={18} aria-hidden="true" />
                  {c.again}
                </button>
              </div>
            ) : (
              <>
                <Week days={game.week} total={game.weekTotal} last={game.lastWeekTotal} c={c} />
                <div className="space-y-3">
                  <button onClick={share} className="btn-primary w-full">
                    {copied ? <Check size={18} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
                    {copied ? c.copied : c.share}
                  </button>
                  <button onClick={startPractice} className="btn-quiet w-full">
                    <RotateCcw size={18} aria-hidden="true" />
                    {c.again}
                  </button>
                </div>
                <ReminderOffer />
                <RushCard />
                <p className="text-center text-caption text-ink-3">{c.tomorrow}</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** You against whoever sent the link. Between the two of you, and nobody else. */
function HeadToHead({ challenge, paid, c }: { challenge: Challenge; paid: number | null; c: Copy }) {
  const { price } = useCurrency();
  const mine = paid ?? 0;
  const theirs = challenge.paid ?? 0;
  const side = (label: string, n: number, up: boolean) => (
    <div className="min-w-0 flex-1 text-center">
      <p className="truncate text-caption text-ink-2">{label}</p>
      <p className={`text-display tabular-nums ${up ? 'text-ink' : 'text-ink-3'}`}>{price(n)}</p>
    </div>
  );
  return (
    <section className="surface-raised p-4">
      <div className="flex items-center gap-3">
        {side(c.you, mine, mine >= theirs)}
        <span className="h-10 w-px bg-line" aria-hidden="true" />
        {side(challenge.by, theirs, theirs >= mine)}
      </div>
      <p className="mt-2 text-center text-body-small font-semibold text-ink">
        {mine > theirs ? c.beat(challenge.by) : mine < theirs ? c.lost(challenge.by) : c.level}
      </p>
    </section>
  );
}

function SlipCard({
  label, place, lesson, onOpen,
}: {
  label: string;
  place: string;
  lesson: { id: string; title: string } | null;
  onOpen: (id: string) => void;
}) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-overline text-ink-2">{label}</span>
        <span className="mt-0.5 block text-h4 text-ink">{place}</span>
        {lesson && (
          <span className="mt-0.5 flex items-center gap-1.5 text-caption text-teal-strong">
            <BookOpen size={14} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0">{lesson.title}</span>
          </span>
        )}
      </span>
      {lesson && <ArrowRight size={20} className="shrink-0 text-teal-strong" aria-hidden="true" />}
    </>
  );
  return lesson ? (
    <button onClick={() => onOpen(lesson.id)} className="surface-raised flex w-full items-center gap-3 p-4 text-left">
      {body}
    </button>
  ) : (
    <div className="surface-flat flex items-center gap-3 p-4">{body}</div>
  );
}
