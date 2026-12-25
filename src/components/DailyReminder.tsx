// ─────────────────────────────────────────────────────────────
// DailyReminder.tsx — asking for it, and changing your mind.
//
// Asked once, at the end of Customer of the Day, because that is the only moment
// where "tomorrow there is another one" means anything. Never on opening the app:
// a phone only lets you ask once, and somebody who has not played yet says no.
// ─────────────────────────────────────────────────────────────

import { useState } from 'react';
import { BellRing, Check, Clock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useReminder } from '../hooks/useReminder';
import { haptic } from '../utils/haptics';
import { notify } from '../utils/notify';
import { HOURS, wordsFor } from '../utils/reminder';
import Switch from './Switch';

const COPY = {
  en: {
    ask: 'Want a nudge tomorrow?',
    askBody: 'One a day, when the next customer is waiting. Open the app before that and it stays quiet.',
    yes: 'Yes, remind me',
    no: 'Not now',
    done: (at: string) => `Done. Tomorrow at ${at}.`,
    doneBody: 'You can change the time in Settings.',
    title: 'Daily reminder',
    sub: 'When the customer of the day is waiting',
    at: 'What time',
    hint: 'One a day at most, and never on a day you have already opened the app. It is between you and your phone. Nobody at the shop sees it.',
    try: 'Show me one now',
    homeScreen: 'An iPhone only does this from the Home Screen. Tap Share, then “Add to Home Screen”, open the app from there and sign in once.',
    blocked: 'Your phone is blocking notifications for this app. Turn them on in the phone settings and it works.',
    failed: 'That did not go through. Check your signal and try again.',
  },
  es: {
    ask: '¿Te aviso mañana?',
    askBody: 'Un aviso al día, cuando te espere el siguiente cliente. Si abres la app antes, ni te enteras.',
    yes: 'Sí, avísame',
    no: 'Ahora no',
    done: (at: string) => `Hecho. Mañana a las ${at}.`,
    doneBody: 'La hora la cambias en Ajustes.',
    title: 'Recordatorio diario',
    sub: 'Cuando te espera el cliente del día',
    at: 'A qué hora',
    hint: 'Uno al día como mucho, y nunca si ese día ya has abierto la app. Queda entre tu móvil y tú. En la tienda no lo ve nadie.',
    try: 'Enséñame uno ahora',
    homeScreen: 'En un iPhone esto solo va desde la pantalla de inicio. Toca Compartir, luego “Añadir a pantalla de inicio”, abre la app desde ahí y entra una vez.',
    blocked: 'Tu móvil está bloqueando las notificaciones de esta app. Actívalas en los ajustes del móvil y listo.',
    failed: 'No ha llegado. Mira si tienes cobertura e inténtalo otra vez.',
  },
} as const;

const clock = (hour: number) => `${hour}:00`;

/** At the end of the game. Shows nothing to somebody who has it, or said no. */
export function ReminderOffer() {
  const { language } = useLanguage();
  const c = language === 'es' ? COPY.es : COPY.en;
  const r = useReminder();
  /* Whether to ask is settled when the card appears. The answer then stays on
     the card, instead of the card vanishing the moment it is tapped. */
  const [asked, setAsked] = useState(false);
  const [gone, setGone] = useState(false);

  if (gone || r.state === 'hidden') return null;
  if (!asked && (!r.mayAsk || r.state === 'on' || r.state === 'blocked')) return null;

  if (asked && r.state === 'on') {
    return (
      <div role="status" className="surface-flat flex items-center gap-4 p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-success-tint text-success">
          <Check size={24} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-h4 text-ink">{c.done(clock(r.hour))}</span>
          <span className="block text-caption text-ink-2">{c.doneBody}</span>
        </span>
      </div>
    );
  }

  const canAsk = r.state === 'off';
  return (
    <section className="surface-raised p-4" aria-label={c.ask}>
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-tint text-teal-strong">
          <BellRing size={24} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-h4 text-ink">{c.ask}</h2>
          <p className="text-caption leading-5 text-ink-2">
            {r.state === 'home-screen' ? c.homeScreen : r.state === 'blocked' ? c.blocked : c.askBody}
          </p>
        </div>
      </div>
      {r.failed && <p role="alert" className="mt-3 text-caption leading-5 text-warning">{c.failed}</p>}
      <div className="mt-4 flex gap-3">
        {canAsk && (
          <button
            type="button"
            disabled={r.busy}
            onClick={() => {
              haptic('light');
              setAsked(true);
              void r.turnOn();
            }}
            className="btn-secondary min-h-touch flex-1"
          >
            {c.yes}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            r.notNow();
            setGone(true);
          }}
          className={`btn-quiet min-h-touch ${canAsk ? '' : 'flex-1'}`}
        >
          {c.no}
        </button>
      </div>
    </section>
  );
}

/** The row in Settings. */
export function ReminderSetting() {
  const { language } = useLanguage();
  const isEs = language === 'es';
  const c = isEs ? COPY.es : COPY.en;
  const r = useReminder();
  if (r.state === 'hidden') return null;
  const isOn = r.state === 'on';

  const showOne = async () => {
    const { title, body } = await wordsFor(new Date(), isEs);
    await notify(title, body, 'zl-customer', '/customer');
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-chip bg-surface-sunken">
            <BellRing size={16} className="text-ink-2" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="text-body-small font-semibold text-ink">{c.title}</p>
            <p className="text-caption text-ink-3">{c.sub}</p>
          </div>
        </div>
        {(isOn || r.state === 'off') && (
          <Switch on={isOn} label={c.title} disabled={r.busy} onClick={() => (isOn ? r.turnOff() : void r.turnOn())} />
        )}
      </div>
      <div className="px-4 pb-4">
        <p className="text-caption leading-5 text-ink-3">
          {r.state === 'home-screen' ? c.homeScreen : r.state === 'blocked' ? c.blocked : c.hint}
        </p>
        {r.failed && <p role="alert" className="mt-2 text-caption leading-5 text-warning">{c.failed}</p>}
        {isOn && (
          <>
            <label className="mt-3 flex min-h-touch items-center justify-between gap-3 rounded-chip border border-line bg-surface-sunken px-4">
              <span className="flex items-center gap-2 text-body-small text-ink-2">
                <Clock size={16} aria-hidden />
                {c.at}
              </span>
              <select
                value={r.hour}
                onChange={(e) => r.setHour(Number(e.target.value))}
                className="min-h-touch bg-transparent text-right text-body font-semibold text-ink"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>{clock(h)}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => void showOne()} className="btn-quiet mt-3 min-h-touch w-full text-body-small">
              {c.try}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
