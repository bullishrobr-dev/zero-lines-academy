// ─────────────────────────────────────────────────────────────
// HomeDashboard.tsx — the landing screen
//
// Rebuilt around a single question: "what should I do right now?"
//
//  · A full-bleed, time-of-day hero carries the greeting, the streak and the
//    one action that matters at this hour.
//  · Everything below is a weighted feed — feature surfaces for the things
//    worth doing today, raised cards for interactive shortcuts, flat cards for
//    reference. The old screen was nine identical rows in one column.
//  · Cheat Sheets and the Leaderboard are surfaced here; the Leaderboard had
//    no inbound link anywhere in the app and Cheat Sheets sat at the bottom of
//    a 2,200px scroll despite being the screen sellers need mid-sale.
//  · The name comes from the auth context, not a raw localStorage read.
// ─────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Brain,
  Users,
  Hand,
  Sparkles,
  BookOpen,
  Flame,
  Zap,
  FileText,
  Dumbbell,
  BrainCircuit,
  Award,
  ChevronRight,
  ArrowRight,
  Quote as QuoteIcon,
  Sunrise,
  Moon,
  Trophy,
  Layers,
  NotebookPen,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, useCallback, useRef } from 'react';
import { getLessonMeta, getCategory } from '../data/lessonMeta';
import { getRandomQuote, type Quote } from '../data/quotes';
import { useProgress } from '../hooks/useProgress';
import BiggestLeak from '../components/BiggestLeak';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuthContext } from '../contexts/AuthContext';
import DailyChallengeCard from '../components/DailyChallengeCard';
import DailyCustomerCard from '../components/DailyCustomerCard';
import RushCard from '../components/RushCard';
import DailyDose, { DailyDoseModal } from '../components/DailyDose';
import XPToast from '../components/XPToast';
import ConfettiCelebration from '../components/ConfettiCelebration';
import { useDailyFlow } from '../hooks/useDailyFlow';
import { useCountUp } from '../hooks/useCountUp';
import { haptic } from '../utils/haptics';

/* ─── Copy ───
   These strings have no key in data/translations.ts (owned elsewhere), so they
   live here rather than shipping as hardcoded English. Spanish is European,
   informal "tú". */
const COPY = {
  en: {
    signIn: 'Sign in for the admin & manager dashboard',
    dayStreak: 'day streak',
    checkIn: 'Shift check-in',
    checkInSub: 'How are you feeling? What is today’s goal?',
    endShift: 'End of shift',
    endShiftSub: 'Reflect on your day and keep your streak alive',
    keepGoing: 'Pick up where you left off',
    keepGoingSub: 'Your next lesson is waiting',
    startTraining: 'Start training',
    startTrainingSub: 'Six paths, 51 lessons — begin with the basics',
    nowLabel: 'Right now',
    onTheFloor: 'On the floor',
    onTheFloorSub: 'The two things you open with a customer there',
    cheatSheets: 'Cheat sheets',
    cheatSheetsSub: 'Prices, scripts and closes — open mid-sale',
    journal: 'Journal',
    journalSub: 'Who came in, who bought, why the rest walked',
    logSale: 'Log a sale',
    logSaleSub: 'Track stops, brings and revenue',
    leaderboard: 'Leaderboard',
    leaderboardSub: 'Andorra vs Gibraltar',
    quizzes: 'Quizzes',
    exercises: 'Exercises',
    flashcards: 'Flashcards',
    quickPractice: 'Quick practice',
    quickPracticeSub: 'Got a few minutes? Sharpen your skills.',
    streakNone: 'No streak',
    flashcardSprint: 'Flashcard sprint',
    flashcardSprintSub: '1 min · 5 cards',
    newHere: 'First day here?',
    newHereSub: 'Your first two weeks in six screens. Read it before you go out.',
    firstOne: 'Your first customer is waiting. No lessons first, just have a go.',
    streakMilestone: 'streak — keep it going!',
    challengeDone: 'Challenge complete',
    doseDone: 'Daily dose read',
  },
  es: {
    signIn: 'Inicia sesión para el panel de admin y manager',
    dayStreak: 'días de racha',
    checkIn: 'Check-in de turno',
    checkInSub: '¿Cómo te sientes? ¿Cuál es tu meta de hoy?',
    endShift: 'Fin de turno',
    endShiftSub: 'Repasa tu día y mantén viva tu racha',
    keepGoing: 'Sigue donde lo dejaste',
    keepGoingSub: 'Tu próxima lección te espera',
    startTraining: 'Empieza a formarte',
    startTrainingSub: 'Seis caminos, 51 lecciones — empieza por lo básico',
    nowLabel: 'Ahora mismo',
    onTheFloor: 'En la calle',
    onTheFloorSub: 'Lo que abres con el cliente delante',
    cheatSheets: 'Chuletas',
    cheatSheetsSub: 'Precios, guiones y cierres — ábrelas en plena venta',
    journal: 'Diario',
    journalSub: 'Quién entró, quién compró y por qué se fueron los demás',
    logSale: 'Registrar venta',
    logSaleSub: 'Apunta paradas, entradas e ingresos',
    leaderboard: 'Clasificación',
    leaderboardSub: 'Andorra vs Gibraltar',
    quizzes: 'Cuestionarios',
    exercises: 'Ejercicios',
    flashcards: 'Tarjetas',
    quickPractice: 'Práctica rápida',
    quickPracticeSub: '¿Tienes unos minutos? Afila tus habilidades.',
    flashcardSprint: 'Sprint de tarjetas',
    flashcardSprintSub: '1 min · 5 tarjetas',
    newHere: '¿Primer día aquí?',
    newHereSub: 'Tus dos primeras semanas en seis pantallas. Léelo antes de salir.',
    firstOne: 'Tu primer cliente te está esperando. Sin lecciones antes: prueba y ya está.',
    streakMilestone: 'de racha — ¡no la sueltes!',
    challengeDone: 'Reto completado',
    doseDone: 'Dosis diaria leída',
    streakNone: 'Sin racha',
  },
} as const;

/* ─── Helpers ─── */

const iconMap: Record<string, LucideIcon> = { Brain, Users, Hand, Sparkles };

function getIcon(name: string): LucideIcon {
  return iconMap[name] || Sparkles;
}

function getContinueLearning(): string[] {
  try {
    return JSON.parse(localStorage.getItem('zl_continue_learning') || '[]');
  } catch {
    return [];
  }
}

function saveContinueLearning(lessonId: string) {
  const list = getContinueLearning().filter((id) => id !== lessonId);
  list.unshift(lessonId);
  if (list.length > 10) list.pop();
  localStorage.setItem('zl_continue_learning', JSON.stringify(list));
}

/** Local date key — matches useProgress, which is deliberately not UTC. */
function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

/* ─── Animations ─── */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

/* ─── Small building blocks ─── */

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-h3 text-ink">{title}</h2>
      {hint && <p className="text-caption text-ink-3">{hint}</p>}
    </div>
  );
}

function StatTile({
  icon: Icon,
  value,
  label,
  tone,
  isZero,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
  tone: 'coral' | 'teal' | 'gold';
  isZero: boolean;
}) {
  const iconTone =
    tone === 'coral' ? 'text-coral-strong' : tone === 'teal' ? 'text-teal-strong' : 'text-gold-strong';
  return (
    <div className="surface-flat flex flex-col items-center gap-1 px-2 py-3">
      <Icon size={20} className={iconTone} aria-hidden="true" />
      {/* Zero state used to render at 2.87:1. `text-ink-3` is the AA floor. */}
      <p className={`text-h2 tabular-nums ${isZero ? 'text-ink-3' : 'text-ink'}`}>{value}</p>
      <p className="text-caption text-ink-2">{label}</p>
    </div>
  );
}

function TileLink({
  icon: Icon,
  label,
  onClick,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  tone: 'teal' | 'gold' | 'violet';
}) {
  const tint =
    tone === 'teal' ? 'bg-teal-tint' : tone === 'gold' ? 'bg-gold-tint' : 'bg-violet-tint';
  const ink =
    tone === 'teal' ? 'text-teal-strong' : tone === 'gold' ? 'text-gold-strong' : 'text-violet-strong';
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className="surface-raised flex min-w-0 min-h-touch flex-col items-center gap-2 px-2 py-4"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-chip ${tint}`}>
        <Icon size={22} className={ink} aria-hidden="true" />
      </span>
      {/* A grid item's `min-width: auto` is its longest word, so at 320px in
          Spanish ("Cuestionarios", "Clasificación") this tile pushed its
          column past the edge instead of wrapping. `min-w-0` lets the column
          shrink; the break and hyphen rules give the word somewhere to go when
          it does. `hyphens-auto` needs <html lang> — LanguageContext. */}
      <span className="min-w-0 hyphens-auto break-words text-center text-caption text-ink">
        {label}
      </span>
    </motion.button>
  );
}

function PracticeCard({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="surface-raised flex w-full items-center gap-4 p-4 text-left"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-tint">
        <Icon size={24} className="text-teal-strong" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-h4 text-ink">{title}</span>
        <span className="block text-caption text-ink-2">{subtitle}</span>
      </span>
    </motion.button>
  );
}

/* ─── Main component ─── */

export default function HomeDashboard() {
  const navigate = useNavigate();
  const progress = useProgress();
  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useAuthContext();
  const dailyFlow = useDailyFlow();
  const todayProgress = dailyFlow.getTodayProgress();
  const [showDoseModal, setShowDoseModal] = useState(false);

  const c = language === 'es' ? COPY.es : COPY.en;
  const lessonProgress = progress.lessonProgress;

  /* The stored user shape just changed — read it through the context, never
     straight out of localStorage. */
  const userName = useMemo(() => user?.name?.split(' ')[0] || t('profileSalesTrainee'), [user, t]);

  const totalXP = progress.getTotalXP();
  const lessonsCompleted = progress.getLessonsCompletedCount();
  const currentStreak = progress.getCurrentStreak();

  /* Somebody who has never done anything here. They used to open the app to a
     form asking about their mood, three zeros and a list of nine things, with
     the one card meant for them at the bottom. Now it is a customer, then the
     first-day track, then the two tools for the floor, and nothing else until
     they have scored a point. Everybody else loses the track once tier 1 is
     behind them. */
  const isBlank = totalXP === 0 && lessonsCompleted === 0;
  /* Blank and new are not the same: a seller of two years on a new phone is blank
     until the server answers. Until then they get the customer and the tools,
     which are right for both, and nobody is told it is their first day. */
  const isNew = isBlank && progress.isKnown;
  const isBeginner = progress.getTierCompletion(1) < 100;

  /* ── Time of day drives both the greeting and the hero wash ── */
  const hour = new Date().getHours();
  const partOfDay: 'dawn' | 'day' | 'dusk' = hour < 12 ? 'dawn' : hour < 18 ? 'day' : 'dusk';
  const greeting =
    partOfDay === 'dawn'
      ? t('homeGoodMorning')
      : partOfDay === 'day'
        ? t('homeGoodAfternoon')
        : t('homeGoodEvening');
  const heroWash =
    partOfDay === 'dawn' ? 'hero-dawn' : partOfDay === 'day' ? 'hero-day' : 'hero-dusk';

  /* ── The single most important action right now ── */
  const continueIds = useMemo(() => getContinueLearning(), []);
  const continueLessons = useMemo(
    () => continueIds.map((id) => getLessonMeta(id)).filter(Boolean).slice(0, 6),
    [continueIds]
  );
  const nextLesson = continueLessons.find((l) => l && !lessonProgress[l.id]) || continueLessons[0];

  const primaryAction = useMemo(() => {
    if (!todayProgress.checkedIn) {
      return { icon: Sunrise, title: c.checkIn, subtitle: c.checkInSub, to: '/shift-checkin' };
    }
    // Only once there is a shift to look back on. It used to be offered at ten in
    // the morning, straight after checking in.
    if (!todayProgress.reflected && hour >= 17) {
      return { icon: Moon, title: c.endShift, subtitle: c.endShiftSub, to: '/end-of-shift' };
    }
    if (nextLesson) {
      return {
        icon: BookOpen,
        title: c.keepGoing,
        subtitle: nextLesson.title,
        to: `/lesson/${nextLesson.id}`,
      };
    }
    return { icon: Sparkles, title: c.startTraining, subtitle: c.startTrainingSub, to: '/training' };
  }, [todayProgress.checkedIn, todayProgress.reflected, hour, nextLesson, c]);

  /* ── Quotes — demoted to a small footer card, still swipeable ──
     Drawn WITHOUT replacement. Five independent getRandomQuote() calls collide
     often enough — and more so now the pool is the 54 in the owner's own voice
     rather than 110 padded out with borrowed internet motivation — that the
     carousel dots, which are keyed by quote id, produced duplicate React keys. */
  const [quotesList] = useState<Quote[]>(() => {
    const picked: Quote[] = [];
    const seen = new Set<string>();
    // Bounded: stop once we have five, or after enough tries that the pool is
    // clearly smaller than five.
    for (let i = 0; i < 40 && picked.length < 5; i++) {
      const q = getRandomQuote();
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      picked.push(q);
    }
    return picked;
  });
  const [quoteIndex, setQuoteIndex] = useState(0);
  const quote = quotesList[quoteIndex];

  const goToQuote = useCallback(
    (dir: 'prev' | 'next') => {
      setQuoteIndex((prev) => {
        if (dir === 'next') return (prev + 1) % quotesList.length;
        return prev === 0 ? quotesList.length - 1 : prev - 1;
      });
    },
    [quotesList.length]
  );

  const touchStartX = useRef(0);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0].screenX;
  }, []);
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const diff = touchStartX.current - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 40) goToQuote(diff > 0 ? 'next' : 'prev');
    },
    [goToQuote]
  );

  const animatedXP = useCountUp(totalXP, 800);
  const animatedLessons = useCountUp(lessonsCompleted, 800);
  const animatedStreak = useCountUp(currentStreak, 800);

  /* ── Reward layer ──
     XPToast and ConfettiCelebration were both finished and never rendered
     anywhere in the app. Every XP award on this screen now has a visible,
     physical response. */
  const [toast, setToast] = useState<{ amount: number; message: string } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const dismissToast = useCallback(() => setToast(null), []);
  const stopCelebrating = useCallback(() => setCelebrate(false), []);

  const handleDailyChallengeComplete = useCallback(
    (xpReward: number) => {
      // Streak advances only if today has not already been counted.
      const streakAfter =
        progress.lastActiveDate === todayKey() ? currentStreak : currentStreak + 1;
      const milestone = STREAK_MILESTONES.includes(streakAfter);

      haptic(milestone ? 'heavy' : 'medium');
      if (milestone) window.setTimeout(() => haptic('heavy'), 120);

      setCelebrate(true);
      setToast({
        amount: xpReward,
        message: milestone ? `${streakAfter} ${c.streakMilestone}` : c.challengeDone,
      });
      progress.completeDailyChallenge(xpReward);
    },
    [progress, currentStreak, c]
  );

  const handleDoseComplete = useCallback(
    (xp: number) => {
      // Actually pay the XP into the real total — it used to only show a toast.
      // awardXP is a no-op if today's dose was already claimed, so re-opening
      // the dose does not toast a reward that was not given.
      if (progress.awardXP('dose', xp, 'Daily dose')) {
        setToast({ amount: xp, message: c.doseDone });
      }
    },
    [progress, c]
  );

  return (
    <div className="min-h-full">
      <XPToast
        visible={!!toast}
        amount={toast?.amount ?? 0}
        message={toast?.message}
        onDismiss={dismissToast}
      />
      <ConfettiCelebration trigger={celebrate} onComplete={stopCelebrating} />

      {/* ══ Hero ══ */}
      <header className={`${heroWash} relative overflow-hidden rounded-b-feature border-b border-line px-5 pb-6 pt-7`}>
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-overline text-ink-2">{greeting}</p>
              <h1 className="mt-1 truncate text-display text-ink">{userName}</h1>
            </div>

            {/* Streak flame.
                At zero this used to read "Start" — a bordered pill in the
                top-right corner, wearing the shape of a primary action, that was
                an inert <div> and did nothing when tapped. It is a readout, so it
                reads out: 0, in the same place and the same shape as every other
                value it can hold. */}
            {!isBlank && (
            <div
              className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 ${
                currentStreak > 0
                  ? 'bg-coral text-on-coral'
                  : 'border border-line bg-surface text-ink-3'
              }`}
            >
              <Flame size={18} aria-hidden="true" />
              <span className="text-button tabular-nums">{animatedStreak}</span>
              <span className="sr-only">
                {currentStreak > 0 ? c.dayStreak : c.streakNone}
              </span>
            </div>
            )}
          </div>

          {isNew && <p className="mt-2 text-body text-ink-2">{c.firstOne}</p>}

          {!isAuthenticated && (
            <button
              onClick={() => navigate('/auth')}
              className="mt-3 inline-flex items-center gap-1 text-caption text-teal-strong underline underline-offset-4"
            >
              {c.signIn}
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          )}

          {/* Today's single most important action. For somebody new that is the
              customer, and it is the next thing on the screen. */}
          {!isBlank && (
          <>
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              haptic('light');
              navigate(primaryAction.to);
            }}
            className="surface-raised mt-5 flex w-full items-center gap-3 p-4 text-left"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-coral text-on-coral">
              <primaryAction.icon size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-overline text-coral-strong">{c.nowLabel}</span>
              <span className="block text-h4 text-ink">{primaryAction.title}</span>
              <span className="line-clamp-2 text-caption text-ink-2">
                {primaryAction.subtitle}
              </span>
            </span>
            <ArrowRight size={20} className="shrink-0 text-ink-3" aria-hidden="true" />
          </motion.button>

          {/* Stats */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            <StatTile
              icon={Zap}
              value={animatedXP}
              label={t('homeTotalXP')}
              tone="coral"
              isZero={totalXP === 0}
            />
            <StatTile
              icon={BookOpen}
              value={animatedLessons}
              label={t('homeLessonsLabel')}
              tone="teal"
              isZero={lessonsCompleted === 0}
            />
            <StatTile
              icon={Flame}
              value={animatedStreak}
              label={t('homeStreakLabel')}
              tone="gold"
              isZero={currentStreak === 0}
            />
          </div>
          </>
          )}
        </motion.div>
      </header>

      {/* ══ Feed ══ */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-7 px-5 pt-7"
      >
        {/* ── Customer of the day ── First, because it is the one thing on this
             screen that is different every time somebody opens it. ── */}
        <motion.section variants={itemVariants}>
          <DailyCustomerCard />
          {!isBlank && (
            <div className="mt-3">
              <RushCard />
            </div>
          )}
        </motion.section>

        {/* ── First-day track ── */}
        {isBeginner && (isNew || !isBlank) && (
          <motion.section variants={itemVariants}>
            <button
              onClick={() => navigate('/first-day')}
              className="surface-raised flex w-full items-center gap-4 p-4 text-left"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-strong">
                <Sparkles size={24} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-h4 text-ink">{c.newHere}</span>
                <span className="block text-caption text-ink-2">{c.newHereSub}</span>
              </span>
              <ArrowRight size={20} className="shrink-0 text-teal-strong" aria-hidden="true" />
            </button>
          </motion.section>
        )}

        {/* ── On the floor ──
             This section is named for the moment a seller is standing up with
             somebody in front of them, and it used to contain the Leaderboard,
             Quizzes and Exercises — none of which anyone opens on a floor —
             while the JOURNAL, the one tool that is used there every few
             minutes, was not in it at all and had no link on this screen.
             Two cards now, and both of them are things you do with a customer
             there. The three study shortcuts moved down to Quick practice,
             which is where a seller on a break is already looking. ── */}
        <motion.section variants={itemVariants}>
          <SectionHeading title={c.onTheFloor} hint={c.onTheFloorSub} />
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/cheat-sheets')}
            className="surface-feature feature-coral flex w-full items-center gap-4 p-5 text-left"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-coral text-on-coral">
              <FileText size={24} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-h4 text-ink">{c.cheatSheets}</span>
              <span className="block text-caption text-ink-2">{c.cheatSheetsSub}</span>
            </span>
            <ArrowRight size={20} className="shrink-0 text-coral-strong" aria-hidden="true" />
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/street-tracker')}
            className="surface-raised mt-3 flex w-full items-center gap-4 p-5 text-left"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-strong">
              <NotebookPen size={24} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-h4 text-ink">{c.journal}</span>
              <span className="block text-caption text-ink-2">{c.journalSub}</span>
            </span>
            <ArrowRight size={20} className="shrink-0 text-teal-strong" aria-hidden="true" />
          </motion.button>
        </motion.section>

        {!isBlank && (
        <>
        {/* ── The journal, read back. Renders nothing until there is a real
             pattern to point at — see the note in BiggestLeak.tsx. ── */}
        <motion.section variants={itemVariants}>
          <BiggestLeak />
        </motion.section>

        {/* ── Daily challenge — the achievement that matters today.
             The card carries its own heading, so there is no section title. ── */}
        <motion.section variants={itemVariants}>
          <DailyChallengeCard
            isCompleted={progress.isDailyChallengeCompleted()}
            onComplete={handleDailyChallengeComplete}
          />
        </motion.section>

        {/* ── Daily dose ── */}
        <motion.section variants={itemVariants}>
          <DailyDose onOpen={() => setShowDoseModal(true)} />
          <DailyDoseModal
            isOpen={showDoseModal}
            onClose={() => setShowDoseModal(false)}
            onCompleted={handleDoseComplete}
          />
        </motion.section>

        {/* ── Continue learning ── */}
        {continueLessons.length > 0 && (
          <motion.section variants={itemVariants}>
            <SectionHeading title={t('homeContinueLearning')} />
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
              {continueLessons.map((lesson) => {
                if (!lesson) return null;
                const cat = getCategory(lesson.categoryId);
                const isDone = lessonProgress[lesson.id];
                const LessonIcon = getIcon(lesson.icon);
                return (
                  <motion.button
                    key={lesson.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      saveContinueLearning(lesson.id);
                      navigate(`/lesson/${lesson.id}`);
                    }}
                    className="surface-raised w-60 flex-shrink-0 snap-start p-4 text-left"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-chip bg-teal-tint">
                        <LessonIcon size={15} className="text-teal-strong" aria-hidden="true" />
                      </span>
                      <span className="truncate text-caption text-ink-3">{cat?.title}</span>
                    </div>
                    <h3 className="truncate text-h4 text-ink">{lesson.title}</h3>
                    <p className="mt-0.5 truncate text-caption text-ink-2">{lesson.subtitle}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption text-ink-2">
                        {lesson.duration}
                      </span>
                      {isDone && (
                        <span className="flex items-center gap-1 text-caption text-success">
                          <Award size={14} aria-hidden="true" /> {t('homeDone')}
                        </span>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* ── Quick practice — the break-time shelf.
             Quizzes, Exercises and the Leaderboard live here now rather than
             under "On the floor". None of them is a floor tool, and the
             Leaderboard still has no other inbound link in the app, so it keeps
             its tile. ── */}
        <motion.section variants={itemVariants}>
          <SectionHeading title={c.quickPractice} hint={c.quickPracticeSub} />
          <PracticeCard
            icon={Layers}
            title={c.flashcardSprint}
            subtitle={c.flashcardSprintSub}
            onClick={() => navigate('/flashcards?mode=quick')}
          />

          <div className="mt-3 grid grid-cols-3 gap-3">
            <TileLink
              icon={BrainCircuit}
              label={t('homeQuickAccessQuizzes')}
              tone="teal"
              onClick={() => navigate('/quizzes')}
            />
            <TileLink
              icon={Dumbbell}
              label={t('homeQuickAccessExercises')}
              tone="violet"
              onClick={() => navigate('/exercises')}
            />
            <TileLink
              icon={Trophy}
              label={c.leaderboard}
              tone="gold"
              onClick={() => navigate('/leaderboard')}
            />
          </div>
        </motion.section>

        {/* ── Motivational quote — demoted from hero to footer ── */}
        <motion.section variants={itemVariants} className="pb-2">
          <motion.div
            key={quoteIndex}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="surface-flat relative select-none overflow-hidden p-5"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <QuoteIcon
              size={56}
              className="pointer-events-none absolute -right-2 -top-2 text-teal/10"
              aria-hidden="true"
            />
            <p className="relative z-10 font-brand text-h4 italic text-ink">
              &ldquo;{language === 'es' ? quote.textEs : quote.text}&rdquo;
            </p>
            <p className="relative z-10 mt-2 text-caption text-ink-2">&mdash; {quote.author}</p>

            <div className="relative z-10 mt-4 flex items-center justify-center gap-2">
              {quotesList.map((q, i) => (
                <button
                  key={q.id}
                  onClick={() => setQuoteIndex(i)}
                  aria-label={`${i + 1}/${quotesList.length}`}
                  className="flex h-touch w-6 items-center justify-center"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === quoteIndex ? 'w-5 bg-teal' : 'w-1.5 bg-line-strong'
                    }`}
                  />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.section>
        </>
        )}
      </motion.div>
    </div>
  );
}
