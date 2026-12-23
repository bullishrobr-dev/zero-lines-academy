// ─────────────────────────────────────────────────────────────────────────────
// dailyRoster.ts — who the Customer of the Day is, without what happens to them.
//
// Split from dailyCustomers.ts for one reason: the home screen has to show a
// name and a one-line story, and it must not download seventy scenes of
// dialogue in two languages to do it. This is the poster. The show is in
// dailyCustomers.ts and only the game screen loads it.
//
// Two rules for adding one: the id here must have a script there
// (check-daily-customers.mjs counts both), and add to the END. The order is the
// calendar, so inserting in the middle changes who turns up tomorrow.
// ─────────────────────────────────────────────────────────────────────────────

export interface DailyCustomer {
  id: string;
  name: string;
  /** Age and where they are from — the line under the name. */
  from: string;
  fromEs: string;
  story: string;
  storyEs: string;
  /**
   * The best this one was ever going to pay, as a rung id. Most of them are
   * `promo`. A few genuinely cannot reach it, and that is not a mistake you
   * made: selling to somebody who only had the voucher price in them IS the
   * perfect game on that day.
   */
  best: 'promo' | 'no-gift' | 'voucher';
  /**
   * The beat (0–4) where Option B is there to be taken, if there is one. Play
   * the whole thing clean and they walk out with two. Never a rung on the way
   * down.
   */
  optionBAt?: number;
}

export const DAILY_ROSTER: DailyCustomer[] = [
  {
    id: 'carol',
    name: 'Carol',
    from: '58, Manchester',
    fromEs: '58, Mánchester',
    story: 'Off the ship for the day with Dave, who is carrying everything.',
    storyEs: 'Ha bajado del crucero a pasar el día con Dave, que lo carga todo.',
    best: 'promo',
  },
  {
    id: 'montse',
    name: 'Montse',
    from: '49, Barcelona',
    fromEs: '49, Barcelona',
    story: 'Weekend away with Jordi. He is already looking for somewhere to sit.',
    storyEs: 'Escapada de finde con Jordi. Él ya está buscando dónde sentarse.',
    best: 'promo',
  },
  {
    id: 'shannon',
    name: 'Shannon',
    from: '27, Liverpool, on a hen do',
    fromEs: '27, Liverpool, de despedida',
    story: 'The bride. Five friends, one sash, and not much left on the card.',
    storyEs: 'La novia. Cinco amigas, una banda, y poco saldo en la tarjeta.',
    best: 'voucher',
  },
  {
    id: 'ingrid',
    name: 'Ingrid',
    from: '63, Stockholm',
    fromEs: '63, Estocolmo',
    story: 'Bought a "miracle" from a stall like this once. She remembers it well.',
    storyEs: 'Una vez compró un "milagro" en un puesto como este. Se acuerda muy bien.',
    best: 'promo',
  },
  {
    id: 'pilar',
    name: 'Pilar',
    from: '55, Málaga, with her sister Loli',
    fromEs: '55, Málaga, con su hermana Loli',
    story: 'Two sisters, one shopping trip, and they do everything together.',
    storyEs: 'Dos hermanas, un día de compras, y lo hacen todo juntas.',
    best: 'promo',
    optionBAt: 3,
  },
  {
    id: 'steve',
    name: 'Steve',
    from: '52, Leeds, buying for his wife',
    fromEs: '52, Leeds, comprando para su mujer',
    story: 'Anniversary on Saturday. He has got nothing, and he knows it.',
    storyEs: 'El sábado es su aniversario. No tiene nada, y lo sabe.',
    best: 'promo',
  },
  {
    id: 'nathalie',
    name: 'Nathalie',
    from: '46, Toulouse',
    fromEs: '46, Toulouse',
    story: 'Phone in her hand the whole time. She checks the price of everything.',
    storyEs: 'Con el móvil en la mano todo el rato. Mira el precio de todo.',
    best: 'promo',
  },
  {
    id: 'fatima',
    name: 'Fátima',
    from: '60, Porto',
    fromEs: '60, Oporto',
    story: 'Buys for the grandchildren, the neighbours and the dog. Never for herself.',
    storyEs: 'Compra para los nietos, las vecinas y el perro. Nunca para ella.',
    best: 'no-gift',
  },
  {
    id: 'denise',
    name: 'Denise',
    from: '44, Essex',
    fromEs: '44, Essex',
    story: 'Runs her own salon. Has heard every line in the book, and wrote some of them.',
    storyEs: 'Tiene su propio salón. Se sabe todas las frases, y alguna la inventó ella.',
    best: 'promo',
  },
  {
    id: 'carmen',
    name: 'Carmen',
    from: '67, La Línea',
    fromEs: '67, La Línea',
    story: 'Has haggled at a market every Wednesday since 1975. She loves it more than you do.',
    storyEs: 'Regatea en el mercadillo todos los miércoles desde 1975. Le gusta más que a ti.',
    best: 'voucher',
  },
  {
    id: 'amy',
    name: 'Amy',
    from: '35, Dublin, with Finn, who is three',
    fromEs: '35, Dublín, con Finn, que tiene tres años',
    story: 'Up since five. Would pay good money for ten minutes of silence.',
    storyEs: 'Despierta desde las cinco. Pagaría por diez minutos de silencio.',
    best: 'no-gift',
  },
  {
    id: 'olga',
    name: 'Olga',
    from: '51, Madrid',
    fromEs: '51, Madrid',
    story: 'Beautiful coat, quiet voice, daughter\'s birthday next week. Do not shout.',
    storyEs: 'Un abrigo precioso, voz bajita, y la semana que viene cumple años su hija. No grites.',
    best: 'promo',
    optionBAt: 3,
  },
  {
    id: 'blessing',
    name: 'Blessing',
    from: '42, London',
    fromEs: '42, Londres',
    story: 'Knows her skin better than most shops do. Tired of being sold the wrong thing.',
    storyEs: 'Conoce su piel mejor que casi todas las tiendas. Harta de que le vendan lo que no es.',
    best: 'promo',
  },
  {
    id: 'rosa',
    name: 'Rosa',
    from: '70, Zaragoza, on a coach trip',
    fromEs: '70, Zaragoza, de excursión en autobús',
    story: 'Forty people on that coach. If Rosa buys, the coach buys.',
    storyEs: 'Cuarenta personas en ese autobús. Si compra Rosa, compra el autobús.',
    best: 'promo',
  },
];
