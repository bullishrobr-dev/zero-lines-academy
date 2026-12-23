// ─────────────────────────────────────────────────────────────────────────────
// invite.ts — who to bring back to the app, and what to say to them. No React.
//
// ── WHY IT EXISTS ───────────────────────────────────────────────────────────
// An account that nobody opens is worth nothing, and nothing in the app said who
// they were or helped do anything about it. The shops run on WhatsApp, so the
// answer is a message already written, one tap away.
//
// ── THE MESSAGES ────────────────────────────────────────────────────────────
// They go from the owner to his own people, so they sound like him. Always
// today's customer as the hook, never "I see you have not logged in": somebody
// who feels watched does not open an app. Nothing about scores, shifts or how
// anybody else is doing. And never what today's customer is good for, because
// guessing that is the game.
//
// In Spanish nothing may assume a man or a woman on the other end. That is why
// it is "con esto entras" and not "bienvenido".
//
// The link always comes in from outside (see appLink.ts), so this file never
// touches the browser and can be tested on its own.
// ─────────────────────────────────────────────────────────────────────────────

import { customerForDay, dayNumber } from './dailyCustomer';
import type { User, UserLocation } from '../backend/types';

export type Lang = 'en' | 'es';

/** Why somebody is on the list. */
export type Missing = 'never' | 'notStarted' | 'quiet';

/** The part of a team member's record this needs. */
export interface TeamMember {
  user: User;
  hasData: boolean;
  /** 'YYYY-MM-DD' from the database, or a full timestamp. '' when unknown. */
  lastActive: string;
  /** The last seven days on the street. */
  street: { stops: number; sales: number };
}

export interface MissingPerson {
  user: User;
  why: Missing;
  /** Days since they were last in. Only for somebody who has gone quiet. */
  days?: number;
}

const QUIET_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;

/* ── Who ── */

/**
 * Whole calendar days since they were last in, or null if there is no date.
 *
 * The database keeps a bare 'YYYY-MM-DD', and `new Date()` reads that as
 * midnight UTC, which is the day before anywhere west of London. So the parts
 * are read by hand and both ends are counted as calendar days.
 */
export function daysSince(lastActive: string, now: Date): number | null {
  const bare = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastActive);
  let then: number;
  if (bare) {
    then = Date.UTC(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3]));
  } else {
    const d = new Date(lastActive);
    then = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (Number.isNaN(then)) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today - then) / DAY_MS));
}

/**
 * Everybody worth a message, in three groups. Somebody who is active is in none.
 *
 * `mustChangePassword` is set when the account is made and cleared when they
 * choose their own. An admin reset sets it again, so on its own it does not mean
 * they were never in: it only counts for somebody with nothing on their record.
 */
export function whoIsMissing(team: TeamMember[], now: Date): Record<Missing, MissingPerson[]> {
  const out: Record<Missing, MissingPerson[]> = { never: [], notStarted: [], quiet: [] };
  for (const { user, hasData, lastActive, street } of team) {
    if (!hasData) {
      const why = user.mustChangePassword ? 'never' : 'notStarted';
      out[why].push({ user, why });
      continue;
    }
    // Logging stops this week is being here, whatever the training date says.
    if (street.stops > 0 || street.sales > 0) continue;
    const days = daysSince(lastActive, now);
    if (days !== null && days >= QUIET_AFTER_DAYS) out.quiet.push({ user, why: 'quiet', days });
  }
  out.quiet.sort((a, b) => (b.days ?? 0) - (a.days ?? 0));
  return out;
}

/* ── How ── */

/**
 * The first name, safe to drop into a WhatsApp message.
 *
 * WhatsApp reads * _ ~ and ` as formatting, and an invisible control character
 * (or half an emoji) in a pasted name can break the link or scramble the line.
 */
export function firstName(name: string): string {
  const parts = name.split(/\s+/).map((p) => p.replace(/[\p{C}*_~`]/gu, ''));
  const first = parts.find(Boolean) ?? '';
  // It opens the message, and plenty of accounts were typed in as "marta".
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** Andorra gets Spanish, Gibraltar gets English. */
export function shopLang(shop: UserLocation | null, otherwise: Lang): Lang {
  if (shop === 'andorra') return 'es';
  if (shop === 'gibraltar') return 'en';
  return otherwise;
}

/** Opens WhatsApp with the message written. No number, so WhatsApp asks who. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/* ── What ── */

function today(lang: Lang, now: Date) {
  const day = dayNumber(now);
  const c = customerForDay(day);
  const who = `${c.name}, ${lang === 'es' ? c.fromEs : c.from}.`;
  return { day, name: c.name, who, card: `${who}\n${lang === 'es' ? c.storyEs : c.story}` };
}

/** "Marta, here's…" or, for somebody with no usable name, "Here's…". */
function to(name: string, rest: string): string {
  const first = firstName(name);
  return first ? `${first}, ${rest}` : rest.charAt(0).toUpperCase() + rest.slice(1);
}

const HOME_SCREEN: Record<Lang, string> = {
  en: 'Put the app on your home screen and it opens like any other. iPhone: Share, then Add to Home Screen. Android: the menu, then Install.',
  es: 'Pon la app en la pantalla de inicio y se abre como cualquier otra. iPhone: Compartir y luego Añadir a pantalla de inicio. Android: el menú y luego Instalar.',
};

const paragraphs = (...parts: (string | false)[]) => parts.filter(Boolean).join('\n\n');

/** The message for somebody on the list. */
export function missingMessage(p: MissingPerson, lang: Lang, link: string, now: Date): string {
  const es = lang === 'es';
  const c = today(lang, now);
  const { name, username } = p.user;

  if (p.why === 'never') {
    return es
      ? paragraphs(
          to(name, 'con esto entras en la app de Zero Lines. Hoy ya tienes a alguien esperándote.'),
          c.card,
          'Es un minuto. A ver cuánto le sacas.',
          `${link}\nUsuario: ${username}\nContraseña: la que te di. ¿La has perdido? Dímelo y te doy otra.`,
          HOME_SCREEN.es
        )
      : paragraphs(
          to(name, "here's your way into the Zero Lines app. There's a customer waiting for you today."),
          c.card,
          `It takes a minute. See what you get out of ${c.name}.`,
          `${link}\nUsername: ${username}\nPassword: the one I gave you. Lost it? Tell me and I'll sort you a new one.`,
          HOME_SCREEN.en
        );
  }

  // Both of these have been in before, but maybe weeks ago and on another phone.
  const wayIn = es
    ? `Si te pide entrar, tu usuario es ${username}. ¿Has perdido la contraseña? Dímelo y te doy otra.`
    : `If it asks you to sign in, your username is ${username}. Lost the password? Tell me and I'll sort you a new one.`;

  if (p.why === 'notStarted') {
    return es
      ? paragraphs(
          to(name, 'un cliente, un minuto.'),
          c.card,
          `Yo digo que ${c.name} se te escapa. Demuéstrame que me equivoco.`,
          link,
          wayIn
        )
      : paragraphs(
          to(name, 'one customer, one minute.'),
          c.card,
          `My money's on ${c.name} getting away from you. Prove me wrong.`,
          link,
          wayIn
        );
  }

  return es
    ? paragraphs(
        to(name, 'ya verás quién viene hoy.'),
        c.card,
        'Es un minuto. A ver cuánto le sacas.',
        link,
        wayIn
      )
    : paragraphs(
        to(name, "wait till you see who's in today."),
        c.card,
        `It takes a minute. See what you get out of ${c.name}.`,
        link,
        wayIn
      );
}

export interface Login {
  name: string;
  username: string;
  /** Lives in this message and nowhere else. Never store it, never log it. */
  password: string;
  /** A new account, or somebody who lost their password. */
  isNew: boolean;
  /** False with no database: then nothing asks them to choose their own. */
  picksOwn: boolean;
}

/** The message with the login in it, for the one moment the password is readable. */
export function loginMessage(login: Login, lang: Lang, link: string, now: Date): string {
  const es = lang === 'es';
  const c = today(lang, now);
  const { name, username, password, isNew, picksOwn } = login;

  return es
    ? paragraphs(
        to(name, isNew ? 'con esto entras en la app de Zero Lines.' : 'aquí tienes tu contraseña nueva.'),
        `${link}\nUsuario: ${username}\nContraseña: ${password}`,
        picksOwn && 'Nada más entrar te pide que elijas tu propia contraseña. A partir de ahí, usa la tuya.',
        `Y hoy ya tienes a alguien esperándote: ${c.who} Es un minuto.`,
        isNew && HOME_SCREEN.es
      )
    : paragraphs(
        to(name, isNew ? "here's your way into the Zero Lines app." : "here's your new password."),
        `${link}\nUsername: ${username}\nPassword: ${password}`,
        picksOwn && "As soon as you're in, it asks you to choose your own password. After that, use yours.",
        `And there's a customer waiting for you today: ${c.who} It takes a minute.`,
        isNew && HOME_SCREEN.en
      );
}

/** Today's customer, for the group. A poster, not the answer. */
export function groupMessage(lang: Lang, link: string, now: Date): string {
  const c = today(lang, now);
  return lang === 'es'
    ? paragraphs(
        `Cliente del día n.º ${c.day}`,
        c.card,
        `¿Cuánto le sacarías a ${c.name}? Una oportunidad, un minuto.`,
        link
      )
    : paragraphs(
        `Customer of the day #${c.day}`,
        c.card,
        `What would you get out of ${c.name}? One go, one minute.`,
        link
      );
}
