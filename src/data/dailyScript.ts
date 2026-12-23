// ─────────────────────────────────────────────────────────────────────────────
// dailyScript.ts — how a Customer of the Day is written: the shape, the prices
// and the house rules. The customers themselves are in dailyCustomers.ts,
// dailyCustomers2.ts and dailyCustomers3.ts, fourteen to a file.
//
// ── WHAT THIS IS ────────────────────────────────────────────────────────────
// One customer a day, the same one for every seller in both shops: five
// moments, three things you could say at each. You get one go, and the score is
// not XP and not a percentage. It is the price they paid.
//
// Nobody types on a shop floor, and a lesson is homework however good it is. So
// this asks for nothing but taps, takes about a minute, and ends in a number
// you can say out loud to the seller standing next to you.
//
// Who they are and what they were ever going to pay is in dailyRoster.ts. How a
// score turns into a price is in utils/dailyCustomer.ts.
//
// ── HOW TO WRITE ONE ────────────────────────────────────────────────────────
//   · Five beats. Three moves each, worth exactly 100, 50 and 0:
//       100  what the owner would say
//        50  not wrong, but it costs you a rung
//         0  Mr Nice Guy, or a push that loses them
//   · The 50 has to be tempting. If only one of the three could possibly be
//     right, nobody learns anything by finding it.
//   · Do not make the right one the longest. check-daily-customers.mjs counts.
//   · What the customer says goes in `question`, never in a move: the walkaway
//     guard knows a `question` names an objection rather than scripts an answer.
//   · `score` stays directly under the text, because that same guard reads it
//     to know a bad line is there to be rejected.
//   · Never assume the seller is a man or a woman. In Spanish that rules out
//     most adjectives aimed at them.
//   · No typed prices. Every number comes off SYRINGE_LADDER, so moving a rung
//     moves every customer with it.
//   · The floor never comes out of the seller's mouth without a manager.
//
// Order does not matter on screen. The game shuffles the moves by date, the same
// shuffle for everybody.
// ─────────────────────────────────────────────────────────────────────────────

import { SYRINGE_LADDER, type PriceRung } from './pricing';

/** Which moment of the sale a beat is. Also decides what to read if you lose it. */
export type BeatPlace =
  | 'stop'
  | 'bring'
  | 'demo'
  | 'yeses'
  | 'price'
  | 'options'
  | 'ask'
  | 'budget'
  | 'think'
  | 'partner'
  | 'friend'
  | 'online'
  | 'scam'
  | 'skin'
  | 'eye'
  | 'voucher';

export interface DailyMove {
  text: string;
  textEs: string;
  score: 100 | 50 | 0;
  /** What she does about it. */
  reply: string;
  replyEs: string;
  /** Why, in one breath. */
  feedback: string;
  feedbackEs: string;
}

export interface DailyBeat {
  place: BeatPlace;
  /** What you can see. */
  scene: string;
  sceneEs: string;
  /** What she says, when she says anything. */
  question?: string;
  questionEs?: string;
  moves: [DailyMove, DailyMove, DailyMove];
}

/** The five moments of one customer, in order. */
export type DailyBeats = [DailyBeat, DailyBeat, DailyBeat, DailyBeat, DailyBeat];

function rungOf(id: string): PriceRung {
  const found = SYRINGE_LADDER.steps.find((s) => s.id === id);
  if (!found) throw new Error(`pricing.ts has no syringe rung "${id}"`);
  return found;
}

export const EUROPE = SYRINGE_LADDER.europeAnchor;
export const BASE = SYRINGE_LADDER.base;
export const PROMO = rungOf('promo').price;
export const TWO = rungOf('second-free').price;
export const NO_GIFT = rungOf('no-gift').price;
export const VOUCHER = rungOf('voucher').price;
export const FLOOR = SYRINGE_LADDER.floor;
