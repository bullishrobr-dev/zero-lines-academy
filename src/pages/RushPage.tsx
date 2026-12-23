// ─────────────────────────────────────────────────────────────────────────────
// RushPage.tsx — Rush hour.
//
// Sixty seconds, one customer after another, two lines each. Customer of the Day
// is one go a day; this is the one you can play again and again, and it trains
// one thing: having the line ready.
//
// ── WHY THE GAME TAKES THE WHOLE SCREEN ─────────────────────────────────────
// The two answers sit where the thumb is, and so does the bottom bar. Leave the
// bar there and somebody tapping fast ends up on their profile. So while the
// clock runs the game is drawn over everything, and the app underneath is inert.
//
// The same thumb is still tapping when the minute runs out. That is what the
// curtain is for: "Time is up" holds the screen for a beat, takes whatever taps
// were already on their way, and only then does the result come up.
//
// ── WHY A MISS STOPS EVERYTHING ─────────────────────────────────────────────
// It is the only moment in here where anybody learns anything. The clock stops,
// so reading the right line is free. It is the walkout that costs.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Check, Pause, RotateCcw, UserRound, UserRoundX, X } from 'lucide-react';
import { PLACES } from '../data/dailyPlaces';
import { RUSH_LINES, type RushLine, type RushMove } from '../data/rushLines';
import { getLessonMeta } from '../data/lessonMeta';
import { useRush, type RushResult } from '../hooks/useRush';
import { useProgress } from '../hooks/useProgress';
import { useCountUp } from '../hooks/useCountUp';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../utils/currency';
import { haptic } from '../utils/haptics';
import {
  GAME_MS, MISS_MS, RUSH_XP, WALKS, XP_FROM, answer, carryOn, hurtMost, newGame, pause, tick, timeLeft,
  type Ending, type RushGame,
} from '../utils/rush';
import XPToast from '../components/XPToast';
import ConfettiCelebration from '../components/ConfettiCelebration';

const COPY = {
  en: {
    title: 'Rush hour',
    home: 'Home',
    rules: '60 seconds. Tap the line you would say. Three walk and it is over.',
    best: 'Your best',
    noBest: 'Nothing on the board yet. Go and put a number there.',
    rivals: (n: number) => (n === 1 ? 'One line has your number. It is coming back.' : `${n} lines have your number. They are coming back.`),
    start: 'Start',
    stayed: (_n: number) => 'stayed',
    seconds: (n: number) => `${n} second${n === 1 ? '' : 's'} left`,
    walkedSoFar: (n: number) => `${n} of ${WALKS} walked`,
    pause: 'Pause',
    paused: 'Paused',
    pausedNote: 'Go and sell. This waits for you.',
    carryOn: 'Carry on',
    leave: 'Leave this game',
    theyWalked: 'They walked. Say this instead.',
    seeResult: 'See how you did',
    ending: { time: 'Time is up.', walked: 'Three walked.\nThe shop is empty.', cleared: 'You got through every one of them.' },
    nobody: 'Nobody stayed. It only gets better from here.',
    first: 'That is the number to beat.',
    beat: (was: number) => `New best. It was ${was}.`,
    level: 'Level with your best. One more and it is yours.',
    short: (was: number) => `Your best is ${was}.`,
    gotAway: 'The ones that got away',
    hurt: 'Where it hurt',
    again: 'Go again',
  },
  es: {
    title: 'Hora punta',
    home: 'Inicio',
    rules: '60 segundos. Toca la frase que dirías tú. Si se te van tres, se acabó.',
    best: 'Tu récord',
    noBest: 'Aquí todavía no hay nada. Venga, pon tú el número.',
    rivals: (n: number) => (n === 1 ? 'Hay una frase que te tiene tomada la medida. Va a volver.' : `Hay ${n} frases que te tienen tomada la medida. Van a volver.`),
    start: 'Empezar',
    stayed: (n: number) => (n === 1 ? 'se ha quedado' : 'se han quedado'),
    seconds: (n: number) => (n === 1 ? 'Queda 1 segundo' : `Quedan ${n} segundos`),
    walkedSoFar: (n: number) => (n === 1 ? `Se ha ido 1 de ${WALKS}` : `Se han ido ${n} de ${WALKS}`),
    pause: 'Pausa',
    paused: 'En pausa',
    pausedNote: 'Ve a vender. Esto te espera.',
    carryOn: 'Seguir',
    leave: 'Dejar esta partida',
    theyWalked: 'Se ha ido. Mejor di esto.',
    seeResult: 'Ver cómo te ha ido',
    ending: { time: 'Se acabó el tiempo.', walked: 'Se te han ido tres.\nLa tienda, vacía.', cleared: 'Te las has hecho todas.' },
    nobody: 'No se ha quedado nadie. De aquí solo se puede ir a mejor.',
    first: 'Ese es el número que tienes que superar.',
    beat: (was: number) => `Récord nuevo. El de antes era ${was}.`,
    level: 'Igualas tu récord. Una más y lo rompes.',
    short: (was: number) => `Tu récord es ${was}.`,
    gotAway: 'Las que se te han escapado',
    hurt: 'Dónde te ha dolido',
    again: 'Otra vez',
  },
} as const;
type Copy = (typeof COPY)['en'] | (typeof COPY)['es'];

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** The green blink. Under a fifth of a second, or it stops feeling fast. */
const BLINK_MS = 170;
/** How long a miss stays up when nobody taps: two short sentences, standing up. */
const READ_MS = 4_000;
/** A tap this soon after a miss is the tail of the last one, not "carry on". */
const ARM_MS = 300;
/** "Time is up" holds the screen this long. See the top of the file. */
const CURTAIN_MS = 1_000;
/** From here on the clock is red. */
const LAST_SECONDS = 10;

/* The column the page fills, clear of the docked bar. Same values Layout.tsx
   reserves, read and never re-typed. */
const COLUMN_HEIGHT = 'calc(100dvh - var(--nav-h) - 1.25rem - env(safe-area-inset-bottom, 0px))';

const LINE_IDS = RUSH_LINES.map((l) => l.id);
const LINES = new Map(RUSH_LINES.map((l) => [l.id, l]));

/** Straight quotes in the data, proper ones on the screen. */
const curl = (s: string) => s.replace(/"([^"]*)"/g, '“$1”');

const goodMove = (l: RushLine) => l.moves.find((m) => m.score === 100) as RushMove;

/** Picks the language, fills in the shop, fixes the quotes. */
function useSay() {
  const { language } = useLanguage();
  const { sub } = useCurrency();
  return (en: string, es: string) => curl(sub(language === 'es' ? es : en));
}

/* ─── While it runs ─── */

function Clock({ game, c, onTick }: { game: RushGame; c: Copy; onTick: () => void }) {
  const still = useReducedMotion();
  const [now, setNow] = useState(() => performance.now());
  const beat = useEffectEvent(() => {
    setNow(performance.now());
    onTick();
  });
  const running = game.since !== null;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(beat, 100);
    return () => window.clearInterval(id);
  }, [running]);

  const left = timeLeft(game, now);
  const seconds = Math.ceil(left / 1000);
  const late = seconds <= LAST_SECONDS;
  return (
    <>
      <div className="col-start-3 flex items-baseline justify-end gap-2" role="timer" aria-label={c.seconds(seconds)}>
        {game.phase === 'missed' && (
          <motion.span
            initial={still ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="text-h4 text-danger"
            aria-hidden="true"
          >
            −{MISS_MS / 1000}
          </motion.span>
        )}
        <motion.span
          key={late && running ? seconds : 'steady'}
          initial={late && running && !still ? { scale: 1.18 } : false}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3, ease: EASE }}
          className={`text-display tabular-nums ${late ? 'text-danger' : 'text-ink'}`}
          aria-hidden="true"
        >
          {seconds}
        </motion.span>
      </div>
      <div className="col-span-3 h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-transform duration-100 ease-linear ${late ? 'bg-danger' : 'bg-teal'}`}
          style={{ transform: `translateX(-${100 - (100 * left) / GAME_MS}%)` }}
        />
      </div>
    </>
  );
}

type Look = 'open' | 'right' | 'wrong' | 'blink' | 'aside';

const LOOK: Record<Look, string> = {
  open: 'surface-raised text-ink active:scale-[0.98]',
  right: 'rounded-card border border-success/40 bg-success-tint text-ink',
  wrong: 'rounded-card border border-danger/40 bg-danger-tint text-ink max-[359px]:text-caption',
  blink: 'rounded-card border border-success bg-success text-on-success',
  aside: 'surface-raised text-ink opacity-40',
};

function Playing({
  game, line, c, isEs, onSay, onStep, onLeave,
}: {
  game: RushGame;
  line: RushLine;
  c: Copy;
  isEs: boolean;
  onSay: (right: boolean) => void;
  onStep: (fn: (g: RushGame, now: number) => RushGame) => void;
  onLeave: () => void;
}) {
  const say = useSay();
  const still = useReducedMotion();
  const { phase, at } = game;
  const card = game.deck[at];
  const good = goodMove(line);
  const moves = card.goodFirst ? [good, ...line.moves.filter((m) => m !== good)] : [...line.moves.filter((m) => m !== good), good];
  const place = PLACES[line.place];
  const isLast = game.missed.length >= WALKS;

  const [picked, setPicked] = useState<RushMove | null>(null);
  /* Both hold the number of the card they are about, so moving on clears them. */
  const [armedAt, setArmedAt] = useState(-1);
  const [holdAt, setHoldAt] = useState(-1);
  const armed = armedAt === at;
  const holds = holdAt === at;
  const questionRef = useRef<HTMLParagraphElement>(null);
  const onwardRef = useRef<HTMLButtonElement>(null);

  // Nothing underneath can be tapped, tabbed to or read out while this is up.
  useEffect(() => {
    const root = document.getElementById('root');
    root?.setAttribute('inert', '');
    return () => root?.removeAttribute('inert');
  }, []);

  const step = useEffectEvent(onStep);

  useEffect(() => {
    if (phase !== 'kept') return;
    const id = window.setTimeout(() => step(carryOn), BLINK_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'missed') return;
    const arm = window.setTimeout(() => {
      setArmedAt(at);
      onwardRef.current?.focus({ preventScroll: true });
    }, ARM_MS);
    return () => window.clearTimeout(arm);
  }, [phase, at]);
  useEffect(() => {
    if (phase !== 'missed' || holds) return;
    const id = window.setTimeout(() => step(carryOn), READ_MS);
    return () => window.clearTimeout(id);
  }, [phase, holds]);

  /* A real customer. The clock stops, except on a miss, where it has already
     stopped: that one stays up until they are back and tap it away. */
  const onHide = useEffectEvent(() => {
    if (!document.hidden) return;
    if (phase === 'missed') setHoldAt(at);
    else onStep(pause);
  });
  useEffect(() => {
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  /* Between answers the focus stays on the button they used. When that button
     has gone, after a miss or a pause, put it on the customer. */
  useEffect(() => {
    if (phase !== 'playing') return;
    if (!document.activeElement || document.activeElement === document.body) {
      questionRef.current?.focus({ preventScroll: true });
    }
  }, [phase, at]);

  const pick = (m: RushMove, e: MouseEvent) => {
    if (phase !== 'playing') return;
    setPicked(m);
    /* A click with no pointer behind it is a keyboard or a screen reader, and
       four seconds is not long enough to be read two sentences. Theirs waits. */
    if (e.detail === 0) setHoldAt(at);
    onSay(m.score === 100);
  };

  const look = (m: RushMove): Look => {
    if (phase === 'kept') return m === picked ? 'blink' : 'aside';
    if (phase === 'missed') return m === good ? 'right' : 'wrong';
    return 'open';
  };

  const question = say(line.question, line.questionEs);
  const kept = (
    <span className="flex items-baseline gap-2">
      <motion.span
        key={game.kept}
        initial={game.kept > 0 && !still ? { scale: 1.35 } : false}
        animate={{ scale: 1 }}
        transition={{ duration: 0.28, ease: EASE }}
        className={`text-display tabular-nums ${phase === 'kept' ? 'text-success' : 'text-ink'}`}
      >
        {game.kept}
      </motion.span>
      <span className="text-caption text-ink-2">{c.stayed(game.kept)}</span>
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-center bg-background text-ink"
      role="dialog"
      aria-modal="true"
      aria-label={c.title}
    >
      <div
        className="flex h-full w-full max-w-app flex-col overflow-y-auto overscroll-contain px-5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] min-[360px]:pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] pt-[max(0.75rem,env(safe-area-inset-top,0px))]"
        onClick={() => {
          if (phase === 'missed' && armed) onStep(carryOn);
        }}
      >
        {phase === 'over' ? (
          <div className="flex flex-1 items-center justify-center">
            <motion.p
              initial={still ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="whitespace-pre-line text-balance text-center text-display text-ink"
              role="status"
            >
              {c.ending[game.ending as Ending]}
            </motion.p>
          </div>
        ) : phase === 'paused' ? (
          <>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <h1 className="text-display text-ink">{c.paused}</h1>
              <p className="mt-2 text-body text-ink-2">{c.pausedNote}</p>
              <p className="mt-6 text-h4 text-ink">{game.kept} {c.stayed(game.kept)}</p>
              <p className="text-body-small text-ink-2">{c.seconds(Math.ceil(game.left / 1000))}</p>
            </div>
            <div className="space-y-3">
              <button autoFocus onClick={() => onStep(carryOn)} className="btn-primary w-full">{c.carryOn}</button>
              <button onClick={onLeave} className="btn-quiet w-full">{c.leave}</button>
            </div>
          </>
        ) : (
          <>
            <div className="grid shrink-0 grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 min-[360px]:gap-y-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStep(pause);
                }}
                className="btn-icon"
                aria-label={c.pause}
              >
                <Pause size={18} aria-hidden="true" />
              </button>
              {kept}
              <Clock game={game} c={c} onTick={() => onStep(tick)} />
            </div>

            {/* One card is one customer. It comes in from the side like the next
                person in the queue, and never animates out. */}
            <motion.div
              key={at}
              initial={still ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16, ease: EASE }}
              className={`surface-feature my-2 flex flex-1 flex-col p-4 min-[360px]:my-4 min-[360px]:p-5 ${phase === 'missed' ? 'feature-coral' : ''}`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className={`text-overline ${phase === 'missed' ? 'text-danger' : 'text-teal-strong'}`}>
                  {curl(isEs ? place.es : place.en)}
                </p>
                <div className="flex shrink-0 gap-1" role="img" aria-label={c.walkedSoFar(game.missed.length)}>
                  {Array.from({ length: WALKS }, (_, i) =>
                    i < WALKS - game.missed.length ? (
                      <UserRound key={i} size={18} className="text-ink-2" aria-hidden="true" />
                    ) : (
                      <UserRoundX key={i} size={18} className="text-danger" aria-hidden="true" />
                    )
                  )}
                </div>
              </div>
              <p
                ref={questionRef}
                tabIndex={-1}
                className={`my-auto text-balance font-brand italic text-ink outline-none min-[360px]:py-2 min-[360px]:text-display ${
                  phase === 'missed' ? 'pt-2 text-h4' : 'py-2 text-h2'
                }`}
              >
                {question}
              </p>
            </motion.div>

            {/* The two buttons stay put from one customer to the next, so the
                keyboard keeps its place. Only the words in them change. */}
            <div className="shrink-0 space-y-2.5 min-[360px]:space-y-3">
              {moves.map((m, i) => {
                const as = look(m);
                const Mark = as === 'wrong' ? X : Check;
                return (
                  <button
                    key={i}
                    onClick={(e) => pick(m, e)}
                    data-rush={phase === 'playing' ? m.score : undefined}
                    aria-disabled={phase !== 'playing'}
                    className={`block w-full min-h-[64px] p-3 text-left text-body-small font-medium transition-transform min-[360px]:p-4 ${LOOK[as]}`}
                  >
                    <span className="flex items-start gap-3">
                      {(as === 'right' || as === 'wrong') && (
                        <Mark
                          size={18}
                          strokeWidth={2.5}
                          className={`mt-[3px] shrink-0 ${as === 'right' ? 'text-success' : 'text-danger'}`}
                          aria-hidden="true"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        {say(m.text, m.textEs)}
                        {as === 'right' && (
                          <span className="mt-1.5 block text-caption text-ink-2">{say(line.why, line.whyEs)}</span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}
              {phase === 'missed' && (
                <button ref={onwardRef} aria-disabled={!armed} className="btn-quiet relative w-full overflow-hidden">
                  {!holds && !still && (
                    <motion.span
                      initial={{ x: '0%' }}
                      animate={{ x: '-100%' }}
                      transition={{ duration: READ_MS / 1000, ease: 'linear' }}
                      className="absolute inset-0 bg-ink/10"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">{isLast ? c.seeResult : c.carryOn}</span>
                  <ArrowRight size={18} className="relative" aria-hidden="true" />
                </button>
              )}
            </div>

            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {phase === 'missed'
                ? `${c.theyWalked} ${say(good.text, good.textEs)} ${say(line.why, line.whyEs)}`
                : question}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── After ─── */

function Result({
  game, result, c, isEs, onAgain, onLesson, isUnlocked,
}: {
  game: RushGame;
  result: RushResult & { xp: boolean };
  c: Copy;
  isEs: boolean;
  onAgain: () => void;
  onLesson: (id: string) => void;
  isUnlocked: (id: string) => boolean;
}) {
  const say = useSay();
  const still = useReducedMotion();
  const counted = useCountUp(result.kept, 900);
  const isBest = !result.isFirst && result.kept > result.was;
  const [toast, setToast] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);

  // The noise waits for the number to land.
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
    const id = window.setTimeout(() => {
      haptic(isBest ? 'heavy' : 'light');
      setToast(result.xp);
      setCelebrate(isBest);
    }, 950);
    return () => window.clearTimeout(id);
  }, [isBest, result.xp]);

  const lost = game.missed.map((id) => LINES.get(id)).filter((l) => l !== undefined);
  const worst = hurtMost(lost.map((l) => l.place));
  const lesson = worst && isUnlocked(PLACES[worst].lesson) ? getLessonMeta(PLACES[worst].lesson) : undefined;

  const verdict =
    result.kept === 0 ? c.nobody
      : result.isFirst ? c.first
        : isBest ? c.beat(result.was)
          : result.kept === result.was ? c.level
            : c.short(result.was);

  return (
    /* The bottom padding is the docked button. */
    <div className="space-y-5 pb-[68px]">
      <XPToast visible={toast} amount={RUSH_XP} message={c.title} onDismiss={() => setToast(false)} />
      <ConfettiCelebration trigger={celebrate} onComplete={() => setCelebrate(false)} />

      <section
        className={`surface-feature p-5 ${isBest ? 'feature-gold' : game.ending === 'walked' ? 'feature-coral' : ''}`}
      >
        <h1 ref={headRef} tabIndex={-1} className="whitespace-pre-line text-balance text-h3 text-ink outline-none">{c.ending[game.ending as Ending]}</h1>
        <p className="mt-2 flex items-baseline gap-2.5" data-rush-kept={result.kept}>
          <span className="sr-only">{result.kept}</span>
          <span className="text-score text-ink" aria-hidden="true">{still ? result.kept : counted}</span>
          <span className="text-h4 text-ink-2">{c.stayed(result.kept)}</span>
        </p>
        <p className={`mt-2 text-body-small ${isBest ? 'font-semibold text-gold-strong' : 'text-ink'}`}>{verdict}</p>
      </section>

      {lost.length > 0 && (
        <section>
          <h2 className="mb-2 text-overline text-ink-2">{c.gotAway}</h2>
          <ul className="space-y-3">
            {lost.map((l) => {
              const good = goodMove(l);
              return (
                <li key={l.id} className="surface-flat p-4">
                  <p className="font-brand text-h4 italic text-ink">{say(l.question, l.questionEs)}</p>
                  <p className="mt-2 flex items-start gap-2 text-body-small font-medium text-ink">
                    <Check size={18} strokeWidth={2.5} className="mt-[3px] shrink-0 text-success" aria-hidden="true" />
                    <span className="min-w-0">{say(good.text, good.textEs)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {worst && lesson && (
        <button
          onClick={() => onLesson(lesson.id)}
          className="surface-raised flex w-full items-center gap-3 p-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-overline text-ink-2">{c.hurt}</span>
            <span className="mt-0.5 block text-h4 text-ink">{curl(isEs ? PLACES[worst].es : PLACES[worst].en)}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-caption text-teal-strong">
              <BookOpen size={14} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0">{(isEs && lesson.titleEs) || lesson.title}</span>
            </span>
          </span>
          <ArrowRight size={20} className="shrink-0 text-teal-strong" aria-hidden="true" />
        </button>
      )}

      {/* Docked on the bottom bar like the journal's quick-log buttons, so going
          again is under the thumb however long the list above it is. */}
      <div
        className="fixed inset-x-0 z-30 border-t border-line bg-surface"
        style={{ bottom: 'calc(var(--nav-h) + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto max-w-app px-5 py-3">
          <button onClick={onAgain} className="btn-primary w-full">
            <RotateCcw size={18} aria-hidden="true" />
            {c.again}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── The page ─── */

export default function RushPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isEs = language === 'es';
  const c: Copy = isEs ? COPY.es : COPY.en;
  const progress = useProgress();
  const rush = useRush();

  /* The ref is the game. The state is a picture of it to draw: two taps can land
     between two renders, and the second one has to see what the first one did. */
  const live = useRef<RushGame | null>(null);
  const [game, setGame] = useState<RushGame | null>(null);
  const [result, setResult] = useState<(RushResult & { xp: boolean }) | null>(null);
  const [curtain, setCurtain] = useState(false);

  const show = (next: RushGame | null) => {
    if (next === live.current) return;
    live.current = next;
    setGame(next);
    if (next?.phase !== 'over') return;
    haptic('heavy');
    // Paid here and not when the result is looked at. The phone may be in a pocket by then.
    const xp = next.kept >= XP_FROM && progress.awardXP('rush', RUSH_XP, 'Rush hour');
    setResult({ ...rush.finish(next.kept), xp });
    setCurtain(true);
  };

  useEffect(() => {
    if (!curtain) return;
    const id = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setCurtain(false);
    }, CURTAIN_MS);
    return () => window.clearTimeout(id);
  }, [curtain]);

  const start = () => {
    haptic('light');
    show(newGame(rush.newDeck(LINE_IDS), performance.now()));
  };
  const step = (fn: (g: RushGame, now: number) => RushGame) => {
    if (live.current) show(fn(live.current, performance.now()));
  };
  const onSay = (right: boolean) => {
    const g = live.current;
    if (!g) return;
    const next = answer(g, right, performance.now());
    if (next === g) return;
    if (next.phase === 'kept' || next.phase === 'missed') {
      haptic(right ? 'light' : 'heavy');
      rush.record(g.deck[g.at].id, right);
    }
    show(next);
  };

  const line = game && LINES.get(game.deck[game.at].id);
  const done = game?.phase === 'over' && !curtain;
  if (game && line && !done) {
    return createPortal(
      <Playing game={game} line={line} c={c} isEs={isEs} onSay={onSay} onStep={step} onLeave={() => show(null)} />,
      document.body
    );
  }

  return (
    <div className="flex flex-col px-5 pt-4" style={{ minHeight: COLUMN_HEIGHT }}>
      <div className="mb-1 flex items-center justify-between gap-3">
        <button
          onClick={() => navigate('/home')}
          className="-ml-2 flex min-h-touch items-center gap-1.5 px-2 text-ink-2 transition-colors active:text-ink"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span className="text-body-small">{c.home}</span>
        </button>
        {done && <span className="text-overline text-ink-2">{c.title}</span>}
      </div>

      {done && result ? (
        <Result
          game={game}
          result={result}
          c={c}
          isEs={isEs}
          onAgain={start}
          onLesson={(id) => navigate(`/lesson/${id}`)}
          isUnlocked={progress.isLessonUnlocked}
        />
      ) : (
        <>
          <h1 className="text-display text-ink">{c.title}</h1>
          <p className="mt-2 text-body text-ink-2">{c.rules}</p>
          <section className="surface-feature my-4 flex flex-1 flex-col p-5">
            <h2 className="text-overline text-teal-strong">{c.best}</h2>
            <div className="my-auto py-4">
              {rush.best > 0 ? (
                <>
                  <p className="flex items-baseline gap-2.5">
                    <span className="text-score text-ink min-[360px]:text-[96px]">{rush.best}</span>
                    <span className="text-h4 text-ink-2">{c.stayed(rush.best)}</span>
                  </p>
                  {rush.bestAt > 0 && (
                    <p className="mt-1 text-caption text-ink-3">
                      {new Date(rush.bestAt).toLocaleDateString(isEs ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long' })}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-balance text-h2 text-ink">{c.noBest}</p>
              )}
            </div>
            {rush.rivals > 0 && <p className="text-body-small text-ink-2">{c.rivals(rush.rivals)}</p>}
          </section>
          <button onClick={start} className="btn-primary w-full">{c.start}</button>
        </>
      )}
    </div>
  );
}
