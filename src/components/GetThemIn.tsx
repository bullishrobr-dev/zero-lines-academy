// ─────────────────────────────────────────────────────────────────────────────
// GetThemIn.tsx — who is not using the app, and the WhatsApp message that fixes it.
//
// See who, tap, WhatsApp opens with the message written. That is all of it. The
// owner dictates from his phone between customers, so there is nothing here to
// fill in, tick off or keep up to date.
//
// Who is on the list and what the messages say lives in utils/invite.ts. This
// file shows them. `LoginMessage` is the same sheet for the moment a password is
// on screen, used by AdminPanel and by "Add a seller" on the manager's screen.
//
// Nothing here is stored. Not who was written to, and above all not a password:
// it is in the message on screen and it goes when the screen goes.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Copy, MessageCircle, Send, X } from 'lucide-react';
import BottomSheet, { SheetFooter } from './BottomSheet';
import { useLanguage } from '../contexts/LanguageContext';
import { appLink } from '../utils/appLink';
import { haptic } from '../utils/haptics';
import { customerForDay, dayNumber } from '../utils/dailyCustomer';
import {
  groupMessage,
  loginMessage,
  missingMessage,
  shopLang,
  whatsappUrl,
  whoIsMissing,
  type Lang,
  type Login,
  type Missing,
  type MissingPerson,
  type TeamMember,
} from '../utils/invite';
import type { UserLocation } from '../backend/types';

const COPY = {
  en: {
    title: 'Get them in',
    lead: 'Tap a name. The message is already written.',
    group: { never: 'Never signed in', notStarted: 'Signed in, never started', quiet: 'Gone quiet' },
    why: {
      never: 'Never signed in',
      notStarted: 'Signed in, never started',
      quiet: (n: number) => `Last in ${n} days ago`,
    },
    days: (n: number) => `${n} days ago`,
    allIn: 'Everybody is in. Nobody to go and get.',
    cannotSee: 'This phone cannot see who has signed in, so there is no list here.',
    message: 'Message',
    again: 'Again',
    writeTo: (n: string) => `Write to ${n}`,
    showAll: (n: number) => `Show all ${n}`,
    showFewer: 'Show fewer',
    post: 'Post today’s customer',
    postTitle: 'Today’s customer',
    postSub: 'For the WhatsApp group',
    language: 'Message language',
    open: 'Open WhatsApp',
    hint: 'WhatsApp asks who it goes to. Change anything you like before you send it.',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close',
    back: 'Back',
  },
  es: {
    title: 'Trae a tu gente',
    lead: 'Toca un nombre. El mensaje ya está escrito.',
    group: { never: 'Nunca han entrado', notStarted: 'Entraron y no empezaron', quiet: 'Hace días que no entran' },
    why: {
      never: 'Nunca ha entrado',
      notStarted: 'Entró y no empezó',
      quiet: (n: number) => `Hace ${n} días que no entra`,
    },
    days: (n: number) => `Hace ${n} días`,
    allIn: 'Ya está dentro todo el mundo. No hay que ir a buscar a nadie.',
    cannotSee: 'Desde este móvil no se ve quién ha entrado, así que aquí no hay lista.',
    message: 'Mensaje',
    again: 'Otra vez',
    writeTo: (n: string) => `Escribir a ${n}`,
    showAll: (n: number) => `Ver los ${n}`,
    showFewer: 'Ver menos',
    post: 'Manda el cliente de hoy',
    postTitle: 'El cliente de hoy',
    postSub: 'Para el grupo de WhatsApp',
    language: 'Idioma del mensaje',
    open: 'Abrir WhatsApp',
    hint: 'WhatsApp te pregunta a quién. Cambia lo que quieras antes de enviarlo.',
    copy: 'Copiar',
    copied: 'Copiado',
    close: 'Cerrar',
    back: 'Volver',
  },
} as const;

const ORDER: Missing[] = ['never', 'notStarted', 'quiet'];
/** Up to this many people the list is short enough to simply show. */
const SHOW_ALL_UP_TO = 5;
/** Past that, this many of each group, so all three stay on one screen. */
const FIRST_FEW = 2;

const useCopy = () => (useLanguage().language === 'es' ? COPY.es : COPY.en);

/* ── The message, wherever it is shown ── */

function WrittenMessage({
  write,
  startIn,
  onUsed,
  actions = (buttons) => buttons,
  extra,
}: {
  write: (lang: Lang) => string;
  startIn: Lang;
  /** They opened WhatsApp or copied it. Whether it was sent is WhatsApp's business. */
  onUsed?: () => void;
  /** Docks the buttons, so they are in reach however long the message is. */
  actions?: (buttons: ReactNode) => ReactNode;
  extra?: ReactNode;
}) {
  const t = useCopy();
  const [lang, setLang] = useState<Lang>(startIn);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const words = useRef<HTMLParagraphElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const text = write(lang);

  const copy = async () => {
    haptic('light');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Refused, or not on https. Select it instead, so the phone offers its own
      // Copy and the tap visibly did something.
      if (words.current) window.getSelection()?.selectAllChildren(words.current);
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
    onUsed?.();
  };

  return (
    <>
      <div role="group" aria-label={t.language} className="flex gap-2 rounded-full bg-surface-sunken p-1">
        {(['es', 'en'] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={`min-h-touch flex-1 rounded-full px-3 text-caption font-semibold transition-colors ${
              lang === l ? 'bg-teal text-on-teal' : 'text-ink-2'
            }`}
          >
            {l === 'es' ? 'Español' : 'English'}
          </button>
        ))}
      </div>

      <p
        ref={words}
        lang={lang}
        className="mt-3 select-text whitespace-pre-wrap break-words rounded-card border border-line bg-surface-sunken p-4 text-body-small text-ink"
      >
        {text}
      </p>
      <p className="mb-4 mt-2 text-caption text-ink-3">{t.hint}</p>

      {actions(
        <div className="space-y-2">
          <a
            href={whatsappUrl(text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              haptic('light');
              onUsed?.();
            }}
            className="btn-primary w-full"
          >
            <MessageCircle size={18} aria-hidden />
            {t.open}
          </a>
          <div className="flex gap-2">
            {extra}
            <button type="button" onClick={copy} className="btn-quiet flex-1 px-3 text-body-small">
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              <span aria-live="polite">{copied ? t.copied : t.copy}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* ── The login, for the one moment the password can be read ── */

export function LoginMessage({
  login,
  shop,
  onBack,
}: {
  login: Login;
  shop: UserLocation | null;
  /** Back to the password. It is still there until that sheet is closed. */
  onBack: () => void;
}) {
  const t = useCopy();
  const { language } = useLanguage();
  const [now] = useState(() => new Date());
  return (
    <WrittenMessage
      startIn={shopLang(shop, language)}
      write={(lang) => loginMessage(login, lang, appLink('/customer'), now)}
      /* Docked, because the message is taller than the dialog on a small phone.
         The sixes are the dialog's own padding: `bottom-0` would stop short of
         the edge by exactly that much and let the text show underneath. */
      actions={(buttons) => (
        <div className="sticky -bottom-6 -mx-6 -mb-6 border-t border-line bg-surface px-6 pb-5 pt-3">
          {buttons}
        </div>
      )}
      extra={
        <button type="button" onClick={onBack} className="btn-quiet flex-1 px-3 text-body-small">
          <ArrowLeft size={16} aria-hidden />
          {t.back}
        </button>
      }
    />
  );
}

/* ── The section on the manager's screen ── */

/** `now` is read when the sheet opens, so an app left open overnight still
    sends today's customer and not yesterday's. */
type Open = { person: MissingPerson | null; now: Date };

export default function GetThemIn({
  team,
  live,
  shop,
}: {
  team: TeamMember[];
  /** False with no database: then there is no telling who has signed in. */
  live: boolean;
  /** The shop of whoever is looking. Null for an admin, who runs both. */
  shop: UserLocation | null;
}) {
  const t = useCopy();
  const { language } = useLanguage();
  const [now] = useState(() => new Date());
  const [open, setOpen] = useState<Open | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [written, setWritten] = useState<ReadonlySet<string>>(new Set());

  const missing = whoIsMissing(live ? team : [], now);
  const total = ORDER.reduce((n, why) => n + missing[why].length, 0);
  const folds = ORDER.some((why) => missing[why].length > FIRST_FEW) && total > SHOW_ALL_UP_TO;
  const twoShops = new Set(team.map((m) => m.user.location)).size > 1;
  const customer = customerForDay(dayNumber(now));

  const show = (person: MissingPerson | null) => {
    haptic('light');
    setOpen({ person, now: new Date() });
  };

  const under = (p: MissingPerson) =>
    [p.days !== undefined && t.days(p.days), twoShops && shopName(p.user.location)]
      .filter(Boolean)
      .join(' · ') || p.user.username;

  return (
    <section className="surface-raised p-4" aria-labelledby="get-them-in">
      <h2 id="get-them-in" className="text-h4 text-ink">
        {t.title}
      </h2>
      <p className="mt-0.5 text-caption text-ink-2">
        {!live ? t.cannotSee : total === 0 ? t.allIn : t.lead}
      </p>

      {ORDER.map((why) => {
        const people = missing[why];
        if (people.length === 0) return null;
        return (
          <div key={why} className="mt-4">
            <h3 className="text-caption font-semibold text-ink-2">
              {t.group[why]} · {people.length}
            </h3>
            <ul className="mt-1 divide-y divide-line">
              {(folds && !showAll ? people.slice(0, FIRST_FEW) : people).map((p) => {
                const done = written.has(p.user.id);
                return (
                  <li key={p.user.id}>
                    <button
                      type="button"
                      onClick={() => show(p)}
                      aria-label={t.writeTo(p.user.name)}
                      className="flex w-full items-center gap-3 py-1.5 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-small font-semibold text-ink">
                          {p.user.name}
                        </span>
                        <span className="block truncate text-caption text-ink-3">{under(p)}</span>
                      </span>
                      <span
                        className={`inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center gap-1.5 rounded-full border text-caption font-semibold min-[360px]:px-4 ${
                          done
                            ? 'border-line bg-surface-sunken text-ink-2'
                            : 'border-teal/40 bg-teal-tint text-teal-strong'
                        }`}
                      >
                        {done ? <Check size={15} aria-hidden /> : <MessageCircle size={15} aria-hidden />}
                        {/* On the narrowest phones the icon is enough, and the
                            name and the days get the room instead. */}
                        <span className="hidden min-[360px]:inline">{done ? t.again : t.message}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {folds && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-2 min-h-touch w-full text-caption font-semibold text-teal-strong"
        >
          {showAll ? t.showFewer : t.showAll(total)}
        </button>
      )}

      <div className="mt-3 border-t border-line pt-4">
        <p className="text-caption text-ink-2">
          {t.postSub}: {customer.name}, {language === 'es' ? customer.fromEs : customer.from}
        </p>
        <button type="button" onClick={() => show(null)} className="btn-secondary mt-2 w-full px-4 text-body-small">
          <Send size={16} aria-hidden />
          {t.post}
        </button>
      </div>

      <BottomSheet
        isOpen={open !== null}
        onClose={() => setOpen(null)}
        label={open?.person ? t.writeTo(open.person.user.name) : t.postTitle}
      >
        {open && (
          <div className="px-5 pt-2">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-h3 text-ink">
                  {open.person ? open.person.user.name : t.postTitle}
                </h2>
                <p className="text-caption text-ink-3">{open.person ? whyLine(t, open.person) : t.postSub}</p>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label={t.close} className="btn-icon shrink-0">
                <X size={18} aria-hidden />
              </button>
            </div>
            <WrittenMessage
              startIn={shopLang(open.person ? open.person.user.location : shop, language)}
              write={(lang) =>
                open.person
                  ? missingMessage(open.person, lang, appLink('/customer'), open.now)
                  : groupMessage(lang, appLink('/customer'), open.now)
              }
              onUsed={() => {
                const id = open.person?.user.id;
                if (id) setWritten((was) => new Set(was).add(id));
              }}
              actions={(buttons) => <SheetFooter>{buttons}</SheetFooter>}
            />
          </div>
        )}
      </BottomSheet>
    </section>
  );
}

function whyLine(t: (typeof COPY)[Lang], p: MissingPerson): string {
  return p.why === 'quiet' ? t.why.quiet(p.days ?? 0) : t.why[p.why];
}

function shopName(shop: UserLocation | null): string {
  return shop === 'andorra' ? 'Andorra' : shop === 'gibraltar' ? 'Gibraltar' : '';
}
