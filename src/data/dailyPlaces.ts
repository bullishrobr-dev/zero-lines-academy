// ─────────────────────────────────────────────────────────────────────────────
// dailyPlaces.ts — the names of the moments of a sale, and which lesson teaches
// each one. Shared by Customer of the Day and Rush hour, so the same moment is
// called the same thing on both.
// ─────────────────────────────────────────────────────────────────────────────

import type { BeatPlace } from './dailyScript';

/** What each moment is called on screen, and the lesson that teaches it. */
export const PLACES: Record<BeatPlace, { en: string; es: string; lesson: string }> = {
  stop: { en: 'The stop', es: 'La parada', lesson: 'stop-1' },
  bring: { en: 'The bring', es: 'Meterlos dentro', lesson: 'close-1' },
  demo: { en: 'The demo', es: 'La demo', lesson: 'close-demo' },
  yeses: { en: 'The two yeses', es: 'Los dos síes', lesson: 'close-demo' },
  price: { en: 'The price', es: 'El precio', lesson: 'prod-1' },
  options: { en: 'The two options', es: 'Las dos opciones', lesson: 'prod-2' },
  ask: { en: 'Asking for the money', es: 'Pedir el dinero', lesson: 'close-2' },
  budget: { en: '"It is too much"', es: '"Es mucho"', lesson: 'O1' },
  think: { en: '"Let me think"', es: '"Me lo pienso"', lesson: 'O2' },
  partner: { en: '"Ask my partner"', es: '"Lo hablo en casa"', lesson: 'O3' },
  friend: { en: 'The friend', es: 'La amiga', lesson: 'O9' },
  online: { en: '"Cheaper online"', es: '"En internet es más barato"', lesson: 'O7' },
  scam: { en: '"I was scammed"', es: '"Ya me timaron"', lesson: 'O4' },
  skin: { en: '"On my skin?"', es: '"¿En mi piel?"', lesson: 'O5' },
  eye: { en: 'The other eye', es: 'El otro ojo', lesson: 'close-demo' },
  voucher: { en: 'The voucher', es: 'El cupón', lesson: 'prod-4' },
};
