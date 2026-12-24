// ─────────────────────────────────────────────────────────────────────────────
// closingLessons.ts — the part of the sale nobody had written down.
//
// The academy had seven lessons on stopping someone in the street and eight on
// product knowledge, and then a hole where the actual sale happens: the five
// metres from the pavement to the chair, the demo itself, the moment you ask
// for the money, and the ninety seconds between "yes" and "paid". Sellers were
// being taught how to start a conversation and how to describe a syringe, and
// left to guess the bit in between.
//
// The demo was the last piece of that hole to be filled, and the most expensive
// one: "the two yeses" were quoted all over this app — in close-fault's
// checklist, on the cheat sheets, in the nudges, in close-2's own answer to
// "let me think about it" — and taught in no lesson anywhere. See `close-demo`.
//
// ── WHOSE WORDS THESE ARE ───────────────────────────────────────────────────
// The owner's, dictated and kept in his voice rather than rewritten into
// textbook sales language. Where he explained WHY something works, that
// reasoning is here too, because the reasoning is what lets a seller adapt it
// instead of parroting it. Nothing here is invented: if he did not say it, it
// is not in this file.
//
// Same content rules as the rest of src/data: {currency} instead of a symbol,
// {locationName} instead of a shop name, every price a rung on a pricing.ts
// ladder, European Spanish in the informal tú.
// ─────────────────────────────────────────────────────────────────────────────

import type { Lesson } from './lessons';
import { GREETING, THE_RUSH_AND_THE_QUESTION, CALL_THEM_IN } from './canonicalScripts';
import { SYRINGE_LADDER, type PriceLadder, type PriceRung } from './pricing';

// ── Prices, straight off the ladder ──────────────────────────────────────────
// The second-eye close quotes four rungs in a row, so they are read rather
// than typed: a hand-typed ladder goes quietly wrong the day a rung moves.

/** Read one authoritative rung out of pricing.ts. */
function rungOf(ladder: PriceLadder, id: string): PriceRung {
  const found = ladder.steps.find((step) => step.id === id);
  if (!found) throw new Error(`pricing.ts has no rung "${id}"`);
  return found;
}

const SYR_PROMO = rungOf(SYRINGE_LADDER, 'promo').price;
/** Option B — beside the promo, never below it. More money, not less. */
const SYR_TWO = rungOf(SYRINGE_LADDER, 'second-free').price;
const SYR_NO_GIFT = rungOf(SYRINGE_LADDER, 'no-gift').price;
const SYR_VOUCHER = rungOf(SYRINGE_LADDER, 'voucher').price;
const SYR_FLOOR = SYRINGE_LADDER.floor;

export const closingLessons: Record<string, Lesson> = {
  /*
   * The frame for everything else in this category, and the reason it sits
   * first.
   *
   * The app taught technique for a year without ever telling a new starter what
   * KIND of selling this is, so they read it as pharmacy retail and behaved
   * accordingly — quiet, careful, one price, apologising for the number. Two
   * independent tone audits found the same thing from opposite ends of the
   * content: lessons that filed ordinary street theatre ("two left", "just for
   * you") under lying, next to lessons that taught scarcity as a principle.
   *
   * This is the positive statement of the thing those fixes were clearing space
   * for. It is the owner's own description of the trade — "a little bit of a
   * bargain, a little bit of a market" — turned into a mechanism a seller can
   * actually do differently tomorrow: a reason on every rung, make them ask
   * twice, the conspiracy rung, let them win, stop at yes.
   *
   * The one hard rule in it is section 7, and it is deliberately framed as
   * money rather than manners, because that is what it is: a promise the shop
   * must honour and a claim about somebody's body are the two things that land
   * back on the shop after the seller has clocked off. Everything else is fair
   * game and the lesson says so, loudly, first.
   */
  'close-market': {
    id: 'close-market',
    categoryId: 'closing',
    title: "It's a Market, Not a Pharmacy",
    titleEs: 'Esto es un Mercado, No una Farmacia',
    subtitle: 'The haggle is the product — and both of you already know it',
    subtitleEs: 'El regateo es el producto — y los dos lo sabéis ya',
    duration: '6 min',
    icon: 'Sparkles',
    order: 1,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: "It's a market, not a pharmacy",
        textEs: 'Esto es un mercado, no una farmacia',
      },
      {
        type: 'paragraph',
        text: `Nobody has told you this yet, so I will. Go outside and look at where you actually work. There is no white coat, no appointment, no little sticker with a fixed price on it. There is a chair, a table, a bit of product and a person with good energy stopping strangers in the street. That is a market stall. Behind a counter you wait to be asked and nobody touches anything until they have paid. On a stall you talk first, you put it in their hand, and the number is the start of the conversation instead of the end of it.`,
        textEs: `Nadie te lo ha dicho todavía, así que te lo digo yo. Sal fuera y mira dónde trabajas de verdad. No hay bata blanca, no hay cita previa, no hay una etiqueta con un precio fijo. Hay una silla, una mesa, un poco de producto y una persona con buena energía parando a desconocidos en la calle. Eso es un puesto de mercado. Detrás de un mostrador esperas a que te pregunten y nadie toca nada hasta que ha pagado. En un puesto hablas tú primero, se lo pones en la mano, y el número es el principio de la conversación, no el final.`,
      },
      {
        type: 'keypoint',
        text: `If you walked in here thinking pharmacy — quiet voice, careful words, one price — you are going to have a very slow week. And here is the bit that costs you money: the customer copies you. Stiff seller, stiff customer. You play, they play back. Your energy sets the temperature of the whole thing before a single number leaves your mouth.`,
        textEs: `Si has entrado aquí pensando en una farmacia — voz bajita, palabras con cuidado, un solo precio — te espera una semana muy lenta. Y esto es lo que te cuesta dinero: el cliente te copia. Vendedor tieso, cliente tieso. Si tú juegas, ellos juegan. Tu energía marca la temperatura de todo antes de que salga un solo número de tu boca.`,
      },
      {
        type: 'script',
        text: `"Come here one second — you're going to like this, I promise. Give me your hand."`,
        textEs: `"Ven un segundo — esto te va a gustar, te lo prometo. Dame la mano."`,
      },

      {
        type: 'subheader',
        text: "They already know the first price isn't the last price",
        textEs: 'Ya saben que el primer precio no es el último',
      },
      {
        type: 'paragraph',
        text: `This is what new sellers get wrong about haggling. They think it is something they are pulling on somebody. It isn't. This person walked up to a stall in the street — they have known how this works since they were a kid. So when they say "is that your best price?" they are not catching you out, they are joining in. If they honestly thought {currency}60 was carved in stone they would have said no thanks and kept walking. Instead they are standing there asking you a question. That is not resistance, that is the game starting. They know it is a performance. They enjoy it anyway — the same way you enjoy a haggle on holiday.`,
        textEs: `Esto es lo que los vendedores nuevos entienden mal del regateo. Se creen que se lo están colando a alguien. Y no. Esta persona se ha acercado a un puesto en la calle — sabe cómo funciona esto desde pequeña. Así que cuando te dice "¿es tu mejor precio?" no te está pillando, se está apuntando. Si de verdad pensara que los {currency}60 están grabados en piedra, habría dicho "no, gracias" y habría seguido andando. En vez de eso está ahí parada haciéndote una pregunta. Eso no es resistencia, es que empieza el juego. Saben que es una función. Y aun así les gusta — igual que a ti te gusta regatear cuando estás de viaje.`,
      },
      {
        type: 'script',
        text: `"Ha — of course that's not my best price. What do you think this is, a supermarket? Come on, talk to me."`,
        textEs: `"Ja — claro que no es mi mejor precio. ¿Qué te crees, que esto es un supermercado? Venga, habla conmigo."`,
      },

      {
        type: 'subheader',
        text: "Say the number and don't flinch",
        textEs: 'Di el número y no te encojas',
      },
      {
        type: 'keypoint',
        text: `Say it warm, say it flat, then shut up. Do not wince. Do not say "it's only". Do not say "I know it's a bit pricey, but". The second you flinch at your own number you have told them the number is wrong — and now they are not haggling with you, they are rescuing you, downwards. Serious and careful is what you do when you do not believe your own price.`,
        textEs: `Dilo con calor, dilo plano, y luego cállate. No hagas una mueca. No digas "son solo". No digas "ya sé que es un poco caro, pero". En cuanto te encoges con tu propio número, les has dicho que el número está mal — y ahora no están regateando contigo, te están rescatando, hacia abajo. Serio y prudente es lo que haces cuando no te crees tu propio precio.`,
      },
      {
        type: 'paragraph',
        text: `Your body says the same thing. Small and apologetic, and {currency}60 sounds like a lot of money. Easy, open, having a good day, and {currency}60 sounds like nothing at all.`,
        textEs: `Tu cuerpo dice lo mismo. Pequeño y disculpándote, y {currency}60 suenan a mucho dinero. Suelto, abierto, pasándotelo bien, y {currency}60 no suenan a nada.`,
      },
      {
        type: 'script',
        text: `If they go tense on the number: "Relax, I'm not a dentist. It's hand cream."`,
        textEs: `Si se tensan con el número: "Tranquila, que no soy dentista. Es crema de manos."`,
      },

      {
        type: 'subheader',
        text: 'Every rung needs a reason',
        textEs: 'Cada escalón necesita un motivo',
      },
      {
        type: 'paragraph',
        text: `The ladder is a performance, and a performance needs a reason. If the price just falls, it was never a price. {currency}60 to {currency}30 in twenty seconds is not a discount, it is an announcement that you were making the numbers up. So every rung gets three things: a pause, a face, and a reason. Look at the product. Look at the door. Suck your teeth. Breathe out like it actually hurts. Then give the reason — and the reason is always about them, never about the product. The product never gets cheaper. The product stays brilliant. What changed is that today, for this one person, you have decided to do something.`,
        textEs: `La escalera es una función, y una función necesita un motivo. Si el precio simplemente cae, nunca fue un precio. De {currency}60 a {currency}30 en veinte segundos no es un descuento, es anunciar que te estabas inventando los números. Así que cada escalón lleva tres cosas: una pausa, una cara y un motivo. Mira el producto. Mira a la puerta. Chasquea la lengua. Suelta el aire como si te doliera de verdad. Y luego da el motivo — y el motivo siempre es por ellos, nunca por el producto. El producto nunca baja de categoría. El producto sigue siendo buenísimo. Lo que ha cambiado es que hoy, por esta persona, has decidido hacer algo.`,
      },
      {
        type: 'script',
        text: `"My last customer only took one. Let me do something nice for you."`,
        textEs: `"Mi última clienta se llevó solo uno. Déjame hacerte algo bonito."`,
      },

      {
        type: 'subheader',
        text: 'And make them ask twice before you move once',
        textEs: 'Y que te lo pidan dos veces antes de moverte una',
      },
      {
        type: 'paragraph',
        text: `First "ooh, that's a bit expensive" and the nervous seller jumps straight to the floor to feel safe. That is the most expensive habit in this shop. You have handed over {currency}30 nobody asked you for, and you have taught them the numbers move when they push — so they push again, and now your floor is not a floor. Get to your last price in ten seconds and they will not believe it is your last price. They are right not to.`,
        textEs: `Al primer "uy, es un poco caro" el vendedor nervioso salta directo al suelo para sentirse seguro. Es la costumbre más cara de esta tienda. Has regalado {currency}30 que nadie te había pedido, y les has enseñado que los números se mueven si empujan — así que empujan otra vez, y ahora tu suelo ya no es un suelo. Llega a tu último precio en diez segundos y no se van a creer que es tu último precio. Y hacen bien.`,
      },
      {
        type: 'script',
        text: `When they push early: "Whoa, whoa, whoa. I've known you thirty seconds and you're already trying to rob me."`,
        textEs: `Cuando empujan pronto: "Eh, eh, eh. Hace treinta segundos que te conozco y ya me estás robando."`,
      },

      {
        type: 'subheader',
        text: 'The little conspiracy',
        textEs: 'La pequeña conspiración',
      },
      {
        type: 'paragraph',
        text: `The strongest rung on the ladder is not the cheapest one. It is the one that arrives with a secret. Voice down. Quick look at the door. Lean in a bit. Now it is the two of you on the same side — against the price list, against my boss, against everyone else walking in here today who is going to pay full. They are not buying a cheaper thing, they are buying a moment where somebody bent something just for them. And it survives the walk home: when they tell their friend about it tonight, they tell them the story. They never remember the number.`,
        textEs: `El escalón más fuerte de la escalera no es el más barato. Es el que llega con un secreto. Baja la voz. Mirada rápida a la puerta. Acércate un poco. Ahora sois los dos del mismo lado — contra la lista de precios, contra mi jefe, contra todos los demás que entren hoy y paguen el precio entero. No están comprando algo más barato, están comprando un momento en el que alguien dobló algo solo por ellos. Y eso les dura hasta casa: cuando esta noche se lo cuenten a una amiga, le cuentan la historia. Del número no se acuerdan nunca.`,
      },
      {
        type: 'script',
        text: `"You really love it, don't you — you haven't stopped touching your hands. Alright: {currency}30 for the one. But zip it, this stays between us."`,
        textEs: `"Te encanta de verdad, ¿eh? No paras de tocarte las manos. Venga: {currency}30 por uno. Pero chitón, que esto queda entre nosotros."`,
      },

      {
        type: 'subheader',
        text: 'Let them win',
        textEs: 'Déjales ganar',
      },
      {
        type: 'paragraph',
        text: `Nobody at a market wants the lowest price. They want the story: "I got him down." So build them the moment where they get you. Ask for their number and make them say it out loud. Hold, hold, hold — then collapse all at once, hands in the air, like they have genuinely beaten something out of you. It costs you exactly the same as caving at the start and it feels completely different to the person paying. Nobody brags to their mates about a discount that was just sitting there.`,
        textEs: `Nadie en un mercado quiere el precio más bajo. Quieren la historia: "le he tirado el precio". Así que constrúyeles el momento en el que te ganan. Pídeles su número y haz que lo digan en voz alta. Aguanta, aguanta, aguanta — y luego derrúmbate de golpe, manos arriba, como si de verdad te hubieran sacado algo. Te cuesta exactamente lo mismo que ceder al principio y se siente completamente distinto para quien paga. Nadie presume delante de sus amigas de un descuento que ya estaba ahí puesto.`,
      },
      {
        type: 'keypoint',
        text: `One rule: when you go, go. Half a surrender is worse than none — they can smell it, and they will keep pushing.`,
        textEs: `Una regla: cuando cedas, cede. Media rendición es peor que ninguna — lo huelen, y siguen empujando.`,
      },
      {
        type: 'script',
        text: `"Go on then, give me your number… Ooof. You're a hard one, you." … "Fine. FINE. You've killed me. Take it. But you're not telling anybody what you paid, alright?"`,
        textEs: `"Venga, dime tu número… Buf. Menuda eres tú." … "Vale. VALE. Me has matado. Llévatelo. Pero no le dices a nadie lo que has pagado, ¿eh?"`,
      },

      { type: 'divider' },
      {
        type: 'header',
        text: 'Where the game stops — and it is about money, not manners',
        textEs: 'Dónde se acaba el juego — y es por dinero, no por modales',
      },
      {
        type: 'paragraph',
        text: `Everything above is fair game. All of it. The price theatre, "just for you", "my last customer", "between us", how much you personally love the stuff — that is the market, do the lot, that is why people stop here instead of walking into a chemist.`,
        textEs: `Todo lo de arriba vale. Todo. El teatro del precio, "solo para ti", "mi última clienta", "que quede entre nosotros", lo mucho que te gusta a ti el producto — eso es el mercado, hazlo todo, por eso la gente para aquí en vez de entrar en una farmacia.`,
      },
      {
        type: 'keypoint',
        text: `Two things sit outside the game, and not because anybody is offended — because they land back on the shop after you have clocked off. ONE: never promise anything the shop has to do once they are out that door. Money back, sort it at the border, come back next year and we'll swap it. You will not be there. The shop will, and somebody else has to have that argument. TWO: never tell anybody what it does to their body — what it treats, what it is safe with, what a doctor reckons about it. That is the one that turns a delighted customer into a real problem. Sell the shine, the look, the feeling, the price. Not medicine, and not promises with a date on them.`,
        textEs: `Dos cosas se quedan fuera del juego, y no porque nadie se ofenda — porque caen sobre la tienda cuando tú ya te has ido a casa. UNA: no prometas nunca nada que la tienda tenga que cumplir cuando ya han salido por esa puerta. Devolver el dinero, arreglarlo en la frontera, vuelve el año que viene y te lo cambiamos. Tú no vas a estar. La tienda sí, y otra persona tiene que tener esa discusión. DOS: no le digas nunca a nadie lo que le hace a su cuerpo — qué cura, con qué es seguro, qué opina un médico. Esa es la que convierte a una clienta encantada en un problema de verdad. Vende el brillo, el aspecto, la sensación, el precio. Ni medicina, ni promesas con fecha.`,
      },
      {
        type: 'script',
        text: `"Look, I'm not a doctor — I'm a stall on a corner with very good hand cream. But look at that shine on you."`,
        textEs: `"Mira, no soy médico — soy un puesto en una esquina con una crema de manos buenísima. Pero mírate qué brillo."`,
      },

      {
        type: 'tip',
        text: `The second they say yes, the haggle is over. Stop selling. Stop dropping. Do not sweeten it, do not throw in one more thing, do not get nervous and fill the silence with another gift nobody asked for — that is you still playing a game that ended a minute ago, and all it does is make them wonder what else was on the table. Switch straight into lovely: quick, easy, ask about their trip, go and get the machine. The theatre was for getting to yes. After yes, you are just a nice person taking their money.`,
        textEs: `En cuanto dicen que sí, se acabó el regateo. Deja de vender. Deja de bajar. No lo endulces, no metas una cosa más, no te pongas nervioso y llenes el silencio con otro regalo que nadie te ha pedido — eso eres tú jugando todavía a un juego que se acabó hace un minuto, y lo único que consigue es que se pregunten qué más había encima de la mesa. Pasa directo a modo encantador: rápido, fácil, pregúntales por el viaje, ve a por el datáfono. El teatro era para llegar al sí. Después del sí, solo eres una persona simpática cobrándoles.`,
      },
    ],
    quiz: [
      {
        question: 'A customer asks "is that your best price?" What is actually happening?',
        questionEs: 'Un cliente pregunta "¿es tu mejor precio?" ¿Qué está pasando de verdad?',
        options: [
          'Resistance — they are about to walk away',
          'Them joining in — the game has started',
          'A sign you priced it too high for them',
          'A cue to go straight to your floor price',
        ],
        optionsEs: [
          'Resistencia — están a punto de irse',
          'Se están apuntando — empieza el juego',
          'Señal de que les has pedido demasiado',
          'Que vayas directo a tu precio mínimo',
        ],
        correctIndex: 1,
        explanation:
          'If they thought the price was fixed they would have said no thanks and kept walking. Standing there asking is the haggle starting.',
        explanationEs:
          'Si pensaran que el precio es fijo, habrían dicho "no, gracias" y habrían seguido andando. Que se queden preguntando es que empieza el regateo.',
      },
      {
        question: 'Why does dropping from {currency}60 to {currency}30 in twenty seconds cost you?',
        questionEs: '¿Por qué te cuesta caro bajar de {currency}60 a {currency}30 en veinte segundos?',
        options: [
          'It teaches them pushing moves the numbers',
          'It breaks the minimum margin the shop sets',
          'It makes the product look like poor quality',
          'It leaves you nothing to give away later',
        ],
        optionsEs: [
          'Les enseñas que empujar mueve los números',
          'Te saltas el margen mínimo que fija la tienda',
          'Hace que el producto parezca de mala calidad',
          'Te quedas sin nada que regalar más adelante',
        ],
        correctIndex: 0,
        explanation:
          'You handed over money nobody asked for, and taught them the numbers move when they push — so they push again, and your floor stops being a floor.',
        explanationEs:
          'Has regalado dinero que nadie te pidió y les has enseñado que los números se mueven si empujan — así que empujan otra vez, y tu suelo deja de ser un suelo.',
      },
      {
        question: 'Which is the strongest rung on the ladder?',
        questionEs: '¿Cuál es el escalón más fuerte de la escalera?',
        options: [
          'The cheapest one, because it removes every objection',
          'The first one, because it anchors everything after',
          'The one that arrives like a secret, just for them',
          'Whichever one matches their budget most closely',
        ],
        optionsEs: [
          'El más barato, porque quita todas las objeciones',
          'El primero, porque ancla todo lo que viene después',
          'El que llega como un secreto, solo para ellos',
          'El que más se ajuste a lo que pueden gastarse',
        ],
        correctIndex: 2,
        explanation:
          'They are not buying a cheaper thing. They are buying a moment where somebody bent something just for them — and that is the bit they tell their friend about tonight.',
        explanationEs:
          'No están comprando algo más barato. Están comprando un momento en el que alguien dobló algo solo por ellos — y eso es lo que le cuentan esta noche a una amiga.',
      },
      {
        question: 'They say yes. What is the next thing you do?',
        questionEs: 'Dicen que sí. ¿Qué es lo siguiente que haces?',
        options: [
          'Throw in one more gift to lock it in',
          'Confirm the price out loud so there is no confusion',
          'Ask if they want to add a second product',
          'Stop selling and go and get the card machine',
        ],
        optionsEs: [
          'Meter un regalo más para asegurarlo',
          'Confirmar el precio en voz alta para que no haya líos',
          'Preguntar si quieren añadir un segundo producto',
          'Dejar de vender e ir a por el datáfono',
        ],
        correctIndex: 3,
        explanation:
          'The theatre was for getting to yes. Carrying on after it just makes them wonder what else was on the table.',
        explanationEs:
          'El teatro era para llegar al sí. Seguir después solo hace que se pregunten qué más había encima de la mesa.',
      },
    ],
  },

  'close-1': {
    id: 'close-1',
    categoryId: 'closing',
    title: 'The Bring',
    titleEs: 'Meterlos Dentro',
    subtitle: 'The walk from the pavement to the chair',
    subtitleEs: 'El camino de la acera a la silla',
    duration: '5 min',
    icon: 'DoorOpen',
    order: 2,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'The gap nobody teaches',
        textEs: 'El hueco que nadie enseña',
      },
      {
        type: 'paragraph',
        text: `You know how to stop someone. You know the product. The place most sales die is the bit between those two things — the short walk from where they are standing to the chair inside the shop. Get this wrong and you lose people you had already won.`,
        textEs: `Sabes parar a alguien. Te sabes el producto. Donde más ventas se mueren es en lo que hay entre esas dos cosas — el trocito que va desde donde están de pie hasta la silla dentro de la tienda. Falla esto y pierdes a gente que ya tenías ganada.`,
      },
      {
        type: 'keypoint',
        text: `The whole technique is an order of operations. Do the steps in the wrong order and each one stops working.`,
        textEs: `Toda la técnica es un orden de operaciones. Haz los pasos en el orden equivocado y cada uno deja de funcionar.`,
      },

      {
        type: 'subheader',
        text: 'Step 1 — Get the look before you move',
        textEs: 'Paso 1 — Consigue la mirada antes de moverte',
      },
      {
        type: 'paragraph',
        text: `Before you approach anybody with the sample, get their attention. You want them looking at you BEFORE you take a single step. Not while you walk — before. And do it early, while they are still four or five metres off and still walking. Wait until they are a couple of metres away and you have left it too late: by the time they have registered you and turned their head they are already level with you, and then they are past you.`,
        textEs: `Antes de acercarte a nadie con la muestra, consigue su atención. Quieres que te estén mirando ANTES de dar un solo paso. No mientras andas — antes. Y hazlo pronto, cuando todavía están a cuatro o cinco metros y siguen andando. Si esperas a que estén a un par de metros, ya llegas tarde: para cuando te han visto y han girado la cabeza ya están a tu altura, y acto seguido te han pasado de largo.`,
      },
      {
        type: 'script',
        ...GREETING,
      },
      {
        type: 'paragraph',
        text: `If they look at you, now you raise the sample and start walking towards them. If they do not look, you have lost nothing — you did not commit. Walking at someone who has not looked at you is how you become a person to avoid.`,
        textEs: `Si te miran, ahora levantas la muestra y empiezas a andar hacia ellos. Si no te miran, no has perdido nada — no te has comprometido. Andar hacia alguien que no te ha mirado es cómo te conviertes en una persona a evitar.`,
      },
      {
        type: 'keypoint',
        text: `And when you do reach them, the sample itself is a coin toss — it does not matter which way it lands. They take it, lovely. They wave it away, nothing happens. You have not been rejected, because you never asked them for anything. Either way you are still stood in front of them and you carry straight on into the next step, exactly the same. Sellers lose people here by treating a refused sample as an answer. It is not an answer, it is a hand not moving.`,
        textEs: `Y cuando llegues a su altura, la muestra es cara o cruz — da igual de qué lado caiga. Si la cogen, genial. Si la apartan con la mano, no pasa nada. No te han rechazado, porque no les has pedido nada. En los dos casos sigues plantado delante de ellos y pasas al siguiente paso igual. Aquí es donde los vendedores pierden gente: se toman una muestra rechazada como una respuesta. No es una respuesta, es una mano que no se ha movido.`,
      },

      {
        type: 'subheader',
        text: 'Step 2 — Say the objection before they can',
        textEs: 'Paso 2 — Di la objeción antes que ellos',
      },
      {
        type: 'paragraph',
        text: `The single most common thing a person says to get away from you is "sorry, I'm in a rush." So say it first. Once it has come out of your mouth, it is no longer available as an escape — they cannot use a reason you have already accepted.`,
        textEs: `Lo que más dice la gente para escaparse de ti es "perdona, voy con prisa". Así que dilo tú primero. Una vez que ha salido de tu boca, ya no les sirve de escape — no pueden usar una razón que tú ya has aceptado.`,
      },
      {
        type: 'script',
        ...THE_RUSH_AND_THE_QUESTION,
      },
      {
        type: 'paragraph',
        text: `Two things are doing work in that sentence. The rush is pre-killed. And the question is a genuine compliment that they have to answer with a real answer — you cannot say yes or no to "what do you use?".`,
        textEs: `Hay dos cosas trabajando en esa frase. La prisa está desactivada. Y la pregunta es un cumplido de verdad que les obliga a dar una respuesta real — a "¿qué usas?" no puedes contestar sí o no.`,
      },

      {
        type: 'subheader',
        text: 'Step 3 — The gift, then turn around',
        textEs: 'Paso 3 — El regalo, y date la vuelta',
      },
      {
        type: 'paragraph',
        text: `Whatever they answer, you are impressed by it. Then you give them a reason to move that costs them nothing.`,
        textEs: `Contesten lo que contesten, te parece impresionante. Luego les das un motivo para moverse que no les cuesta nada.`,
      },
      {
        type: 'script',
        text: `"Really? No way. You know what — just because you look so amazing, I'm going to give you a small gift. I think you're going to love it."`,
        textEs: `"¿En serio? No me lo creo. ¿Sabes qué? Solo porque estás guapísima, te voy a hacer un regalito. Creo que te va a encantar."`,
      },
      {
        type: 'keypoint',
        text: `Now turn around and walk into the shop. Do NOT check whether they are following you. Checking asks permission, and asking permission gives them the chance to say no.`,
        textEs: `Ahora date la vuelta y entra en la tienda. NO compruebes si te están siguiendo. Comprobar es pedir permiso, y pedir permiso les da la oportunidad de decir que no.`,
      },

      {
        type: 'subheader',
        text: 'Step 4 — Only now, look back',
        textEs: 'Paso 4 — Ahora sí, mira atrás',
      },
      {
        type: 'paragraph',
        text: `Once you are inside the shop — and only then — turn your head and see who came. If they are still on the pavement, call them in warmly. You are not begging; you are holding a door open.`,
        textEs: `Una vez dentro de la tienda — y solo entonces — gira la cabeza y mira quién ha venido. Si siguen en la acera, llámalos con buen rollo. No estás suplicando; estás sujetando una puerta abierta.`,
      },
      {
        type: 'script',
        ...CALL_THEM_IN,
      },
      {
        type: 'keypoint',
        text: `Then turn back round and keep walking. Do not stand there in the doorway watching them decide. Say it, turn, walk — and the walking is what does the persuading, because now there is nothing to say no to. A seller frozen in the door with a hopeful face is asking permission again, and you have just spent four steps not asking permission.`,
        textEs: `Y date la vuelta otra vez y sigue andando. No te quedes ahí en la puerta mirando cómo lo deciden. Lo dices, te giras, andas — y lo que convence es el andar, porque ya no hay nada a lo que decir que no. Un vendedor congelado en la puerta con cara de ilusión está pidiendo permiso otra vez, y te acabas de pasar cuatro pasos sin pedir permiso.`,
      },
      {
        type: 'paragraph',
        text: `You never walk beside them and you never escort them. You walk first and you call them to come. Walking them in makes it feel like being taken somewhere; walking ahead makes it feel like following someone who has something.`,
        textEs: `Nunca andas a su lado y nunca los acompañas. Andas tú primero y los llamas. Acompañarlos hace que parezca que los están llevando a algún sitio; ir delante hace que parezca que siguen a alguien que tiene algo.`,
      },

      {
        type: 'subheader',
        text: 'Step 5 — Where you sit them',
        textEs: 'Paso 5 — Dónde los sientas',
      },
      {
        type: 'paragraph',
        text: `Put them in the chair facing into the shop — facing the wall — never facing the street. If they can see the pavement moving past, they start thinking about being back out on it. Take the street out of their eyeline and you have their whole attention.`,
        textEs: `Siéntalos en la silla mirando hacia dentro de la tienda — hacia la pared — nunca hacia la calle. Si ven el movimiento de la acera, empiezan a pensar en volver a ella. Quita la calle de su campo de visión y tienes toda su atención.`,
      },
      {
        type: 'keypoint',
        text: `Have the chairs ready before anybody gets to them. Sorting furniture while she stands there watching is ten seconds of nothing happening, and ten seconds of nothing happening is exactly long enough for her to remember she was on her way somewhere.`,
        textEs: `Ten las sillas puestas antes de que llegue nadie. Colocar muebles mientras ella está ahí de pie mirando son diez segundos en los que no pasa nada, y diez segundos en los que no pasa nada son justo lo que necesita para acordarse de que iba a algún sitio.`,
      },
      {
        type: 'keypoint',
        text: `And if there are two of them, set out two chairs. A partner left standing behind her has nothing to do but wait, and a bored man behind the chair is the most common reason a good demo ends in "come on, we should get going". Sit him down and he is part of it instead of waiting for it to finish.`,
        textEs: `Y si son dos, saca dos sillas. Una pareja que se queda de pie detrás no tiene nada que hacer salvo esperar, y un hombre aburrido detrás de la silla es el motivo más habitual de que una buena demo acabe en "venga, que nos tenemos que ir". Siéntalo y pasa a formar parte, en vez de estar esperando a que acabe.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'When there are two of them',
        textEs: 'Cuando son dos',
      },
      {
        type: 'paragraph',
        text: `One is interested and the other is already walking. This is the most common way a good stop dies. Deal with the one who is leaving, quickly and lightly.`,
        textEs: `Uno está interesado y el otro ya se está yendo. Es la forma más habitual de que se muera una buena parada. Ocúpate del que se va, rápido y con ligereza.`,
      },
      {
        type: 'script',
        text: `"It's two seconds of your time, I promise — she's going to love it."`,
        textEs: `"Son dos segundos, te lo prometo — le va a encantar."`,
      },
      {
        type: 'keypoint',
        text: `Then bring him IN. That is the first move and it is not the obvious one — sellers try to get shot of the partner because he looks like the problem. He is not the problem, he is bored. Sit him in the second chair, give him a job, and make him the expert on her face. A man with a job does not look at his watch. And when he says "yeah, that side is better", she has heard it from the one person in this shop she actually believes.`,
        textEs: `Y luego mételo DENTRO. Ese es el primer movimiento y no es el que parece — los vendedores intentan quitarse a la pareja de encima porque parece el problema. No es el problema, está aburrido. Siéntalo en la segunda silla, dale un trabajo y hazlo el experto en la cara de ella. Un hombre con un trabajo no mira el reloj. Y cuando dice "sí, ese lado está mejor", ella lo ha oído de la única persona de la tienda a la que de verdad cree.`,
      },
      {
        type: 'script',
        text: `"Sit here, you're the judge — you know her face better than I do. You tell me which side wins."`,
        textEs: `"Siéntate aquí, tú eres el jurado — le conoces la cara mejor que yo. Tú me dices qué lado gana."`,
      },
      {
        type: 'paragraph',
        text: `Only if that does not take — if the energy is genuinely bad rather than busy — do you give him permission to stand back instead of arguing with him. Said light, with a smile, it takes the pressure off him completely. And notice he is still in the shop: standing back is not the same as going.`,
        textEs: `Solo si eso no prende — si la energía es mala de verdad y no es que tengan prisa — le das permiso para apartarse en vez de discutir con él. Dicho ligero, con una sonrisa, le quita la presión del todo. Y fíjate en que sigue dentro de la tienda: apartarse no es irse.`,
      },
      {
        type: 'script',
        text: `"Don't worry, it's ladies' business anyway."`,
        textEs: `"No te preocupes, esto es cosa de chicas de todas formas."`,
      },
      {
        type: 'keypoint',
        text: `And the last resort, only once he has properly decided to be difficult: let him go, and put everything on the person who is still listening to you. Third move, never the first. Reach for it before you have tried the chair and the job and you have thrown away the second-best salesperson in the building.`,
        textEs: `Y el último recurso, solo cuando él ha decidido de verdad ponerse difícil: déjalo ir, y ponlo todo en la persona que todavía te escucha. Tercer movimiento, nunca el primero. Si tiras de él antes de haber probado la silla y el trabajo, has tirado a la basura al segundo mejor vendedor del edificio.`,
      },

      {
        type: 'tip',
        text: `There are a hundred tricks on top of this, and you will build your own. But this is the skeleton: get the look, kill the rush, ask a real question, promise a gift, turn and walk, then look back. Learn it in that order before you start improvising on it.`,
        textEs: `Encima de esto hay cien trucos, y te construirás los tuyos. Pero este es el esqueleto: consigue la mirada, mata la prisa, haz una pregunta de verdad, promete un regalo, date la vuelta y anda, y luego mira atrás. Apréndetelo en ese orden antes de ponerte a improvisar.`,
      },
    ],
    quiz: [
      {
        question: 'When do you take your first step towards someone?',
        questionEs: '¿Cuándo das el primer paso hacia alguien?',
        options: [
          'As soon as you have picked out who to approach',
          'Only after they have looked at you',
          'While you are still saying your opening line',
          'When they slow down or stop walking',
        ],
        optionsEs: [
          'En cuanto has elegido a quién acercarte',
          'Solo después de que te hayan mirado',
          'Mientras todavía estás diciendo tu frase de apertura',
          'Cuando aflojan el paso o se paran',
        ],
        correctIndex: 1,
        explanation:
          'Get their attention first — "Hi guys, how you doing?" — and wait. Walking at someone who has not looked at you makes you a person to avoid.',
        explanationEs:
          'Consigue primero su atención — "Hola chicos, ¿qué tal?" — y espera. Andar hacia alguien que no te ha mirado te convierte en una persona a evitar.',
      },
      {
        question: 'Why do you say "I know you\'re in a rush" yourself?',
        questionEs: '¿Por qué dices tú mismo "sé que vas con prisa"?',
        options: [
          'It shows respect and makes you seem polite',
          'It makes the conversation feel shorter than it is',
          'It takes away the excuse they were about to use',
          'It gives you a natural reason to speak faster',
        ],
        optionsEs: [
          'Demuestra respeto y te hace parecer educado',
          'Hace que la conversación parezca más corta de lo que es',
          'Les quita la excusa que estaban a punto de usar',
          'Te da un motivo natural para hablar más rápido',
        ],
        correctIndex: 2,
        explanation:
          'The rush is the most common escape line there is. Once you have said it and accepted it, they cannot use it against you.',
        explanationEs:
          'La prisa es la excusa de escape más común que hay. Una vez que la has dicho y la has aceptado, ya no pueden usarla contra ti.',
      },
      {
        question: 'After you offer the gift and turn around, what do you do?',
        questionEs: 'Después de ofrecer el regalo y darte la vuelta, ¿qué haces?',
        options: [
          'Glance back to check they are coming',
          'Wait at the door and hold it open for them',
          'Walk beside them so they do not feel alone',
          'Walk in without checking they follow you',
        ],
        optionsEs: [
          'Miras atrás para comprobar que vienen',
          'Esperas en la puerta y se la sujetas abierta',
          'Andas a su lado para que no se sientan solos',
          'Entras sin comprobar si te están siguiendo',
        ],
        correctIndex: 3,
        explanation:
          'Checking asks permission, and asking permission gives them a chance to say no. You look back only once you are already inside.',
        explanationEs:
          'Comprobar es pedir permiso, y pedir permiso les da la oportunidad de decir que no. Miras atrás solo cuando ya estás dentro.',
      },
      {
        question: 'Which way should the chair face?',
        questionEs: '¿Hacia dónde debe mirar la silla?',
        options: [
          'Into the shop, away from the street',
          'Towards the street so they feel free to go',
          'Towards the counter and the card machine',
          'Whichever way has the best light for the demo',
        ],
        optionsEs: [
          'Hacia dentro de la tienda, lejos de la calle',
          'Hacia la calle para que se sientan libres de irse',
          'Hacia la caja y el datáfono',
          'Hacia donde haya mejor luz para la demo',
        ],
        correctIndex: 0,
        explanation:
          'If they can see the pavement moving past, they start thinking about being back out on it. Take the street out of their eyeline.',
        explanationEs:
          'Si ven pasar el movimiento de la acera, empiezan a pensar en volver a ella. Quita la calle de su campo de visión.',
      },
      {
        question: 'Her partner is stood behind the chair with his arms folded. First move?',
        questionEs: 'Su pareja está detrás de la silla con los brazos cruzados. ¿Primer movimiento?',
        options: [
          'Send him off to have a look round the centre while you work',
          'Sit him down and give him a job — he is your judge',
          'Ignore him completely and keep every word on her face',
          'Tell him it is ladies’ business and turn your back on him',
        ],
        optionsEs: [
          'Mandarlo a dar una vuelta por el centro mientras trabajas',
          'Sentarlo y darle un trabajo — es tu jurado',
          'Ignorarlo del todo y ponerlo todo en la cara de ella',
          'Decirle que esto es cosa de chicas y darle la espalda',
        ],
        correctIndex: 1,
        explanation:
          'He is not the problem, he is bored. In the chair with a job he becomes a second person selling to her — and she believes him. Standing back is the second move, and letting him go is the last one.',
        explanationEs:
          'No es el problema, está aburrido. En la silla y con un trabajo se convierte en una segunda persona vendiéndole a ella — y a él sí le cree. Apartarse es el segundo movimiento, y dejarlo ir es el último.',
      },
    ],
  },

  /*
   * The hole the rest of the curriculum was built around, and nobody noticed.
   *
   * Seven lessons taught stopping, eight taught reading people, eight taught
   * price and twenty taught objections — and not one taught the two minutes
   * where a seller takes a stranger's hand, does one eye and puts a mirror in
   * front of her. "The two yeses" were referenced in close-fault's honest
   * checklist, on the cheat sheets, in the nudges and in the daily doses, and
   * taught in no lesson anywhere. close-2's answer to "let me think about it"
   * is literally "you already told me you like it, you told me you'd use it" —
   * words the seller was never told to go and collect.
   *
   * So: the demo in the order it happens, with the two yeses as the POINT of
   * it rather than a flourish on the end. The raw mechanics — look up, look
   * down, the narrative, the reveal — are in syringeData.ts, and that script
   * has no two-yeses step at all, which is exactly how they went missing.
   */
  'close-demo': {
    id: 'close-demo',
    categoryId: 'closing',
    title: 'The Demo And The Two Yeses',
    titleEs: 'La Demo y los Dos Síes',
    subtitle: 'One hand, one eye, one mirror — and two words you will need later',
    subtitleEs: 'Una mano, un ojo, un espejo — y dos palabras que vas a necesitar después',
    duration: '9 min',
    icon: 'Hand',
    order: 3,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'The demo is not a demonstration',
        textEs: 'La demo no es una demostración',
      },
      {
        type: 'paragraph',
        text: `She is in the chair, facing the wall, and you have got about two minutes. Everything before this was getting her here. Everything after this is a number. The bit in the middle is not you showing off a product — it is you taking a stranger's hand, doing one eye, putting a mirror in front of her, and getting two words out of her mouth that you are going to hand straight back to her the moment she wobbles on the price. Do those four things in that order and the rest of the sale is arithmetic.`,
        textEs: `Está en la silla, mirando a la pared, y tienes unos dos minutos. Todo lo de antes era para traerla hasta aquí. Todo lo de después es un número. Lo del medio no es que tú enseñes un producto — es que coges la mano de una desconocida, le haces un ojo, le pones un espejo delante y le sacas dos palabras de la boca que le vas a devolver en cuanto tiemble con el precio. Haz esas cuatro cosas en ese orden y el resto de la venta es aritmética.`,
      },

      {
        type: 'subheader',
        text: 'Take the hand. Do not ask twice.',
        textEs: 'Coge la mano. No lo pidas dos veces.',
      },
      {
        type: 'paragraph',
        text: `You already asked once, out on the pavement, and she came in. That was your permission and you have got it. So you do not stand there going "would it be alright if I…?" — the second ask tells her there is something here to be nervous about, and now she is nervous. Put your hand out, palm up, and say it like it is the best part of your day. She gives it to you. They always do.`,
        textEs: `Ya lo pediste una vez, fuera en la acera, y ella entró. Ese era tu permiso y ya lo tienes. Así que no te quedes ahí con un "¿te importa si...?" — la segunda vez que lo pides le estás diciendo que aquí hay algo por lo que ponerse nerviosa, y ya la has puesto nerviosa. Saca la mano, la palma hacia arriba, y dilo como si fuera lo mejor de tu día. Te la da. Siempre te la dan.`,
      },
      {
        type: 'script',
        text: `"Give me your hand — this is the good bit."`,
        textEs: `"Dame la mano — esta es la parte buena."`,
      },
      {
        type: 'keypoint',
        text: `Touch is not a bonus here, it is the job. You cannot sell somebody their own face from a metre away. The second her hand is in yours she has stopped being a person walking past a kiosk and started being a person having something done for her — and people who are having something done for them do not walk out halfway through.`,
        textEs: `Aquí tocar no es un extra, es el trabajo. No le puedes vender a alguien su propia cara desde un metro. En cuanto tiene la mano en la tuya deja de ser una persona que pasa por delante de un kiosco y pasa a ser una persona a la que le están haciendo algo — y a quien le están haciendo algo no se levanta y se va a la mitad.`,
      },

      {
        type: 'subheader',
        text: 'One eye. Never two.',
        textEs: 'Un ojo. Nunca dos.',
      },
      {
        type: 'paragraph',
        text: `Do one eye and stop. Not because you are being stingy — because the eye you have not touched is the best salesperson in this shop. It is sitting right there next to the one you did, on the same face, in the same light, and it argues for you without you opening your mouth. Do both for free and you have given away the whole result for nothing, and left yourself with a conversation instead of a comparison.`,
        textEs: `Haz un ojo y para. No por tacaño — porque el ojo que no has tocado es el mejor vendedor de esta tienda. Está justo al lado del que sí has hecho, en la misma cara, con la misma luz, y discute por ti sin que tú abras la boca. Hazle los dos gratis y has regalado el resultado entero, y te has quedado con una conversación en vez de con una comparación.`,
      },
      {
        type: 'script',
        text: `"Look up for me — perfect. Now don't move. I'm only doing one, and you'll see why in a minute."`,
        textEs: `"Mira hacia arriba — perfecto. Ahora no te muevas. Solo hago uno, y ahora verás por qué."`,
      },
      {
        type: 'keypoint',
        text: `"I never do the other eye" is the owner's own line, and it is not stinginess — the second eye is a card, and you play it to close. Never as kindness, and never, ever as a price: it comes out when the money has stalled, as the cover for the number coming down and as a reason she is still sitting in front of you. That is in Asking For The Money. And if she asks you for it herself before she has heard a price: "Not yet. Look at this one, now look at that one. Which side is winning?" There is nothing to close yet, so the untouched eye stays untouched and keeps arguing for you. Once the price is out and she asks, you say yes — she has just handed you more minutes in that chair, and you spend every one of them closing.`,
        textEs: `"Yo nunca hago el otro ojo" es la frase del jefe, y no es tacañería — el segundo ojo es una carta, y se juega para cerrar. Nunca por amabilidad, y nunca jamás como precio: sale cuando el dinero se ha atascado, como tapadera de que el número baje y como motivo para que ella siga ahí sentada delante de ti. Eso está en Pedir el Dinero. Y si te lo pide ella antes de haber oído un precio: "Todavía no. Mira este, y ahora mira ese. ¿Qué lado va ganando?" Aún no hay nada que cerrar, así que el ojo sin tocar sigue sin tocar y sigue discutiendo por ti. Cuando el precio ya está dicho y te lo pide, le dices que sí — acaba de regalarte más minutos en esa silla, y te los gastas todos cerrando.`,
      },
      {
        type: 'paragraph',
        text: `And talk the whole way through it. Silence while you are touching somebody's face is a very long time. But this is not filler — there is a speech, it is short, and it is the same every time. Get these across while your hands are busy and you have answered half the objections before they arrive.`,
        textEs: `Y habla todo el rato. El silencio mientras le tocas la cara a alguien se hace larguísimo. Pero esto no es relleno — hay una explicación, es corta, y es la misma siempre. Suéltale esto mientras tienes las manos ocupadas y habrás contestado la mitad de las objeciones antes de que lleguen.`,
      },
      {
        type: 'bullets',
        items: [
          'ONCE A WEEK. That is the whole commitment, and it is the number you are going to ask her to promise you in a minute.',
          'ONE SYRINGE, ONE YEAR. There are about sixty applications in there. Say it — a year of this in something the size of a pen is the value argument, and you are making it before she has heard a price.',
          'SHE DOES NOT TOUCH IT. Not once it is on. If she touches it she destroys the result, and that is not a warning, it is you telling her the product is serious.',
          'FIVE HOURS OF WORK. It needs at least five hours to do its thing. Which is also why she is not touching it.',
          'AT HOME: DO NOT WASH IT OFF, DO NOT RUB IT OFF. People rub. Say it out loud or she goes home and undoes it in the shower, and then it is your product that did not work.',
        ],
        itemsEs: [
          'UNA VEZ A LA SEMANA. Ese es todo el compromiso, y es el número que le vas a pedir que te prometa dentro de un minuto.',
          'UNA JERINGA, UN AÑO. Ahí dentro hay unas sesenta aplicaciones. Dilo — un año de esto en algo del tamaño de un boli es el argumento de valor, y lo estás soltando antes de que haya oído un precio.',
          'NO SE LO TOCA. Nada de tocarlo una vez puesto. Si se lo toca, destroza el resultado, y eso no es un aviso: es que le estás diciendo que el producto va en serio.',
          'CINCO HORAS TRABAJANDO. Necesita cinco horas mínimo para hacer lo suyo. Que es también por lo que no se lo toca.',
          'EN CASA: NI LAVARLO NI FROTARLO. La gente frota. Dilo en voz alta o se va a casa y lo deshace en la ducha, y entonces es tu producto el que no ha funcionado.',
        ],
      },
      {
        type: 'subheader',
        text: 'The tightening — relax her about it before she asks',
        textEs: 'La tirantez — tranquilízala antes de que pregunte',
      },
      {
        type: 'paragraph',
        text: `She is going to feel it pull. Some of them love it, some of them go quiet and start worrying they are going to walk around like that forever. Do not wait to be asked — get in first, and make it small.`,
        textEs: `Va a notar cómo tira. A algunas les encanta, otras se quedan calladas preocupadas por si van a ir así toda la vida. No esperes a que te pregunten — adelántate y quítale importancia.`,
      },
      {
        type: 'script',
        text: `"You feel that tightening? Good — that is it working. And no, you do not have to live like this." [Laugh] "It's the gym, isn't it. You train, the muscles are sore for a bit, and then they're better. Same thing. Give it five hours and it settles."`,
        textEs: `"¿Notas que tira? Bien — eso es que está funcionando. Y no, no vas a vivir así." [Ríete] "Es como el gimnasio, ¿no? Entrenas, te quedan agujetas un rato, y luego estás mejor. Es lo mismo. Dale cinco horas y se asienta."`,
      },
      {
        type: 'subheader',
        text: 'And while your hands are busy, find out who they are',
        textEs: 'Y con las manos ocupadas, entérate de quiénes son',
      },
      {
        type: 'paragraph',
        text: `This is the part that looks like small talk and is not. You have got two minutes of somebody's undivided attention and a partner standing behind them with nothing to do. Where are you from? Where are you staying? How long have you been here? And to him, because he is the one who can kill this with one word: what team does he support. Then give something back — you have got family from there, you have been, you loved it. Now you are not a seller any more, you are the one who knows the place.`,
        textEs: `Esta es la parte que parece charla y no lo es. Tienes dos minutos de atención absoluta de alguien y una pareja detrás sin nada que hacer. ¿De dónde sois? ¿Dónde os alojáis? ¿Cuánto lleváis aquí? Y a él, porque es el que puede cargarse esto con una palabra: de qué equipo es. Y luego devuelve algo — tienes familia de allí, has estado, te encantó. Ya no eres un vendedor, eres el que conoce el sitio.`,
      },
      {
        type: 'script',
        text: `"Where are you two from? …No way — my cousin lives twenty minutes from there, I was over last summer. And you, sir, who do you support? …Don't tell her I laughed." [To him] "You watch this side, you're my witness."`,
        textEs: `"¿De dónde sois vosotros? …¡No me digas! Mi primo vive a veinte minutos de ahí, estuve el verano pasado. Y tú, jefe, ¿de qué equipo eres? …No le digas que me he reído." [A él] "Tú vigila este lado, que eres mi testigo."`,
      },
      {
        type: 'keypoint',
        text: `Nobody who is laughing is checking their watch, and nobody who has just told you about their holiday walks out on you thirty seconds later. The husband is the one to win here — bored, he is the reason she stands up. Given a job and a football team, he is a second person selling to her, and she believes him.`,
        textEs: `Nadie que se está riendo mira el reloj, y nadie que acaba de contarte lo de sus vacaciones se levanta y se va treinta segundos después. Al que hay que ganarse aquí es al marido — aburrido, es el motivo por el que ella se levanta. Con un trabajo y un equipo de fútbol, es una segunda persona vendiéndole a ella, y a él sí le cree.`,
      },
      {
        type: 'subheader',
        text: 'Take the promise BEFORE you show her anything',
        textEs: 'Cógele la promesa ANTES de enseñarle nada',
      },
      {
        type: 'paragraph',
        text: `Still one eye done, mirror still face down. Before she has seen a single thing, you ask her to commit to using it — and because she has not seen the result yet, it costs her nothing to say yes. That is exactly why you ask now. Ninety seconds later she is looking at her own face with a promise already out of her mouth.`,
        textEs: `Todavía con un ojo hecho y el espejo boca abajo. Antes de que haya visto absolutamente nada, le pides que se comprometa a usarlo — y como todavía no ha visto el resultado, decir que sí no le cuesta nada. Por eso se lo pides ahora. Noventa segundos después está mirándose la cara con una promesa ya fuera de su boca.`,
      },
      {
        type: 'script',
        text: `"Let me ask you something before you look. If everything I've just told you is sunshine and rainbows — if it does exactly what I say it does — would you actually use it once a week at home? …Yeah? Good. Remember you said that."`,
        textEs: `"Déjame preguntarte una cosa antes de que mires. Si todo lo que te acabo de contar es de color de rosa — si hace exactamente lo que te digo — ¿lo usarías de verdad una vez a la semana en casa? …¿Sí? Bien. Acuérdate de que lo has dicho."`,
      },
      {
        type: 'tip',
        text: `This is the second of the two yeses, collected early. When you ask it again after the mirror it is no longer a question — it is a confirmation, and she has now said it twice. "Remember you said that" is the whole reason it is worth taking here.`,
        textEs: `Este es el segundo de los dos síes, cogido antes de tiempo. Cuando se lo vuelvas a preguntar después del espejo ya no es una pregunta — es una confirmación, y ya lo ha dicho dos veces. El "acuérdate de que lo has dicho" es justo por lo que merece la pena cogerlo aquí.`,
      },

      {
        type: 'subheader',
        text: 'The mirror — and then your mouth shuts',
        textEs: 'El espejo — y luego te callas',
      },
      {
        type: 'paragraph',
        text: `This is the moment sellers talk over, and it costs them the sale. You hand her the mirror and you stop. Not a little pause — a proper silence, three or four seconds, while she finds it herself. The first sound in that gap has to come out of her, not out of you. If you narrate it, it is your opinion. If she finds it, it is a fact.`,
        textEs: `Este es el momento que los vendedores pisan hablando, y les cuesta la venta. Le das el espejo y te callas. No una pausita — un silencio de verdad, tres o cuatro segundos, mientras lo encuentra ella sola. El primer sonido de ese hueco tiene que salir de ella, no de ti. Si se lo cuentas tú, es tu opinión. Si lo encuentra ella, es un hecho.`,
      },
      {
        type: 'script',
        text: `"Promise me you won't scream." (Give her the mirror. Say nothing.) … "Now look at the other one. Go on — compare them."`,
        textEs: `"Prométeme que no vas a gritar." (Dale el espejo. No digas nada.) … "Ahora mira el otro. Venga — compáralos."`,
      },
      {
        type: 'tip',
        text: `Whatever she says first is what she actually walked in with — the bags, the tired look, the line she keeps pointing at. Keep it. You will be putting her own word back in front of her in about ninety seconds.`,
        textEs: `Lo primero que diga es con lo que ha entrado de verdad — las bolsas, la cara de cansada, la arruguita que no para de señalar. Guárdatelo. Le vas a poner su propia palabra delante otra vez dentro de noventa segundos.`,
      },

      { type: 'divider' },
      {
        type: 'header',
        text: 'The two yeses — this is the whole lesson',
        textEs: 'Los dos síes — esta es toda la lección',
      },
      {
        type: 'paragraph',
        text: `Mirror still in her hand. Before any number, before the ladder, before anything at all, you ask her two questions. They are small, they are closed, and both times you wait for the actual word.`,
        textEs: `El espejo todavía en su mano. Antes de ningún número, antes de la escalera, antes de nada, le haces dos preguntas. Son pequeñas, son cerradas, y las dos veces esperas a que salga la palabra.`,
      },
      {
        type: 'script',
        text: `"Do you like it?"`,
        textEs: `"¿Te gusta?"`,
      },
      {
        type: 'paragraph',
        text: `Then wait. Do not fill it. Do not answer it for her with "you love it, don't you?" — that is you saying yes, not her, and you cannot quote yourself back at somebody. A nod is not enough either. You want the word, out loud, in her voice, because in two minutes you are going to repeat it to her.`,
        textEs: `Y espera. No lo rellenes. No se lo contestes tú con un "te encanta, ¿a que sí?" — ese sí lo dices tú, no ella, y a nadie le puedes citar tus propias palabras. Con que asienta tampoco vale. Quieres la palabra, en voz alta, con su voz, porque dentro de dos minutos se la vas a repetir.`,
      },
      {
        type: 'script',
        text: `"And if you had it at home — would you actually use it? Be honest with me."`,
        textEs: `"¿Y si lo tuvieras en casa — lo usarías de verdad? Sé sincera conmigo."`,
      },
      {
        type: 'paragraph',
        text: `"Be honest with me" is the bit doing the work. It hands her a clean, easy way to say no — which is precisely why she says yes. And on the rare day she says "honestly, probably not", she has just saved you six minutes and told you to stop selling and start chatting. Nothing lost.`,
        textEs: `El "sé sincera conmigo" es lo que trabaja ahí. Le da una forma limpia y fácil de decir que no — que es justo por lo que dice que sí. Y el día raro que te diga "la verdad, seguramente no", te acaba de ahorrar seis minutos y te ha dicho que dejes de vender y te pongas a charlar. No has perdido nada.`,
      },
      {
        type: 'keypoint',
        text: `Once she has said both of them out loud, she has nothing left to object to except the price. That is the entire point of them. She cannot tell you it does not work — she just watched it work on her own face and said she liked it. She cannot tell you she would not use it — she said she would. All that is left is a number, and a number is the one thing you have a whole ladder for.`,
        textEs: `En cuanto ha dicho los dos en voz alta, no le queda nada que objetar salvo el precio. Ese es todo el sentido. No te puede decir que no funciona — acaba de verlo funcionar en su propia cara y ha dicho que le gusta. No te puede decir que no lo usaría — ha dicho que sí. Solo queda un número, y un número es justo para lo que tienes una escalera entera.`,
      },
      {
        type: 'tip',
        text: `Yes, both of them are closed questions, and yes, you were taught to ask open ones. That is for the chat outside, where you are digging for information. Here you are not after a conversation — you are after a word on the record, in her own voice. Closed is the point.`,
        textEs: `Sí, las dos son preguntas cerradas, y sí, te enseñaron a hacerlas abiertas. Eso es para la charla de fuera, donde estás rascando información. Aquí no buscas conversación — buscas una palabra grabada, con su propia voz. Que sea cerrada es lo que la hace funcionar.`,
      },

      { type: 'divider' },
      {
        type: 'subheader',
        text: 'What it costs you to skip them',
        textEs: 'Lo que te cuesta saltártelos',
      },
      {
        type: 'paragraph',
        text: `Every answer you get taught for later leans on those two words. "I have to think about it" — about what, exactly? If she never said she liked it, you have got nothing to give back, and you are down to arguing about a cream. "I'll ask my husband" — ask him what? You never got her to say she wanted it herself, so now it genuinely is his decision. Skip the two yeses and you spend the last five minutes defending a product, when you should be haggling over a number with somebody who has already decided she wants it.`,
        textEs: `Todas las respuestas que te enseñan para después se apoyan en esas dos palabras. "Me lo tengo que pensar" — ¿pensar el qué, exactamente? Si nunca dijo que le gustaba, no tienes nada que devolverle, y te quedas discutiendo sobre una crema. "Se lo pregunto a mi marido" — ¿preguntarle el qué? Nunca conseguiste que dijera que lo quería ella, así que ahora sí que es decisión de él. Sáltate los dos síes y te pasas los últimos cinco minutos defendiendo un producto, cuando deberías estar regateando un número con alguien que ya ha decidido que lo quiere.`,
      },
      {
        type: 'script',
        text: `And when it comes: "You told me you like it. You told me you'd use it. So it isn't a question of whether — it's just which of the two suits you better."`,
        textEs: `Y cuando llegue el momento: "Me has dicho que te gusta. Me has dicho que lo usarías. Así que no es si sí o si no — es simplemente cuál de las dos te va mejor."`,
      },
      {
        type: 'paragraph',
        text: `And say the thing out loud, because it is true and because naming it is what turns a conversation into a haggle. Once she has said both yeses there is exactly one subject left in the room, and pretending otherwise just gives her somewhere else to go.`,
        textEs: `Y dilo en voz alta, porque es verdad y porque nombrarlo es lo que convierte una conversación en un regateo. En cuanto ha dicho los dos síes solo queda un tema en la sala, y disimular solo le da otro sitio al que irse.`,
      },
      {
        type: 'script',
        text: `"Come on, my love — the only thing left here is the money. You told me you can use it. You told me you like it. So it's the money, and the money we can talk about."`,
        textEs: `"Venga, cariño — aquí lo único que queda es el dinero. Me has dicho que lo puedes usar. Me has dicho que te gusta. Así que es el dinero, y del dinero sí podemos hablar."`,
      },
      {
        type: 'keypoint',
        text: `That sentence is the door into the ladder, and the ladder is a different lesson — Asking For The Money. Everything up to here was making sure that when you start walking the price down, you are haggling with somebody who has already decided she wants it. That is the only kind of haggle worth having.`,
        textEs: `Esa frase es la puerta de entrada a la escalera, y la escalera es otra lección — Pedir el Dinero. Todo lo de hasta aquí era para asegurarte de que, cuando empieces a bajar el precio, estás regateando con alguien que ya ha decidido que lo quiere. Ese es el único regateo que merece la pena.`,
      },
      { type: 'divider' },
      {
        type: 'subheader',
        text: 'And the rare one: cutting it',
        textEs: 'Y la rara: cortar la demo',
      },
      {
        type: 'paragraph',
        text: `Most times you finish what you started. That is the default and it is the owner's default too — a demo you abandoned halfway is a demo you paid for and never cashed. But every so often you are working a corpse: she is already half out of the chair, the husband has panicked "come on, let's go" for the seventh time, and the vibe has gone out of the room. You can feel it. That is not a customer you are going to close, and every minute you spend grinding it is a minute you are not spending on somebody who wants to be sat there.`,
        textEs: `La mayoría de las veces terminas lo que has empezado. Ese es el que vale por defecto y es el del jefe también — una demo que abandonas a la mitad es una demo que has pagado y no has cobrado. Pero de vez en cuando estás trabajando un cadáver: ella ya está medio levantada de la silla, el marido se ha puesto nervioso con un "venga, que nos vamos" por séptima vez, y el buen rollo se ha ido de la sala. Se nota. Esa no es una clienta que vayas a cerrar, y cada minuto que le dedicas es un minuto que no le dedicas a alguien que sí quiere estar ahí sentado.`,
      },
      {
        type: 'keypoint',
        text: `Cut it, and cut it warm. You do not hand her anything to take away, you do not put a number on a bit of paper, you do not book her in for another day — that is the walkaway wearing a nice coat, and it costs you a customer who might still have bought. You just stop, you smile, you thank her, and you go and find the next one. Thirty seconds, no sulking.`,
        textEs: `Córtala, y córtala con buen rollo. No le das nada para llevarse, no le apuntas un número en un papel, no la citas para otro día — eso es la fuga con un abrigo bonito, y te cuesta una clienta que a lo mejor todavía compraba. Simplemente paras, sonríes, le das las gracias y vas a por la siguiente. Treinta segundos, y sin enfadarte.`,
      },
      {
        type: 'tip',
        text: `Be honest with yourself about which one you are in, because "the vibe was not there" is the easiest excuse in this shop to reach for. Bored is not the same as dead. If she is still in the chair and still answering you, she is alive and the demo carries on.`,
        textEs: `Sé sincero contigo mismo sobre en cuál de las dos estás, porque "no había buen rollo" es la excusa más fácil de coger en esta tienda. Aburrida no es lo mismo que muerta. Si sigue en la silla y sigue contestándote, está viva y la demo continúa.`,
      },
      {
        type: 'tip',
        text: `The whole demo in six moves: the hand, one eye, keep talking, the mirror, the silence, the two yeses. Then, and only then, the number. If a sale went wrong and you cannot work out where, start by asking yourself which of those six you skipped.`,
        textEs: `La demo entera en seis movimientos: la mano, un ojo, sigue hablando, el espejo, el silencio, los dos síes. Y entonces, y solo entonces, el número. Si una venta se te ha torcido y no sabes dónde, empieza por preguntarte cuál de esos seis te saltaste.`,
      },
      {
        type: 'tip',
        text: `Carry makeup remover wipes and toner, and prep the face BEFORE you start. Most demos that "do not work" are not the product at all — they are sunscreen, moisturiser or foundation sitting between your finger and her skin, and you cannot see any of it until nothing happens. Thirty seconds of wiping is the difference between the line moving and you standing there explaining why it has not.`,
        textEs: `Lleva toallitas desmaquillantes y tónico, y prepárale la cara ANTES de empezar. La mayoría de las demos que "no funcionan" no son culpa del producto — son la crema solar, la hidratante o la base puestas entre tu dedo y su piel, y no lo ves hasta que no pasa nada. Treinta segundos de limpiar son la diferencia entre que la arruga se mueva y que te quedes ahí explicando por qué no.`,
      },
    ],
    quiz: [
      {
        question: 'You are mid-demo. One eye done, mirror still face down. When do you ask her whether she would use it once a week at home?',
        questionEs: 'Estás a media demo. Un ojo hecho, el espejo todavía boca abajo. ¿Cuándo le preguntas si lo usaría una vez a la semana en casa?',
        options: [
          'Right now, before she sees anything — a promise costs her nothing yet',
          'Only at the very end, once she has heard what it costs',
          'Never — asking gives her an opening to say no to you',
          'After the mirror, and never before, or the question means nothing',
        ],
        optionsEs: [
          'Ahora mismo, antes de que vea nada — una promesa todavía no le cuesta nada',
          'Solo al final del todo, cuando ya sepa lo que vale',
          'Nunca — preguntarlo le abre la puerta a decirte que no',
          'Después del espejo, y nunca antes, o la pregunta no vale nada',
        ],
        correctIndex: 0,
        explanation:
          'Ask it before the reveal and it is free to say yes to — she has not seen the result, so agreeing costs her nothing. Ninety seconds later she is looking at her own face with a promise already out of her mouth, and when you ask it again after the mirror it is a confirmation rather than a question. "Remember you said that" is the whole reason you take it early.',
        explanationEs:
          'Pregúntalo antes del momento del espejo y decir que sí le sale gratis — todavía no ha visto el resultado, así que aceptar no le cuesta nada. Noventa segundos después está mirándose la cara con una promesa ya fuera de su boca, y cuando se lo vuelvas a preguntar después del espejo es una confirmación, no una pregunta. El "acuérdate de que lo has dicho" es justo por lo que se coge antes.',
      },
      {
        question: 'She has gone quiet — she can feel it tightening and she is starting to look worried. What do you say?',
        questionEs: 'Se ha quedado callada — nota que tira y está empezando a preocuparse. ¿Qué le dices?',
        options: [
          'Nothing — draw attention to it and she will only worry more',
          '"That is normal for most skin types, it should settle down eventually."',
          '"That is it working — and no, you do not live like this. It is the gym: sore for a bit, then better."',
          '"Let me take it off and we will try something gentler on you instead."',
        ],
        optionsEs: [
          'Nada — si se lo señalas solo se va a preocupar más',
          '"Eso es normal en casi todas las pieles, debería asentarse con el tiempo."',
          '"Eso es que funciona — y no, no vas a vivir así. Es el gimnasio: agujetas un rato y luego mejor."',
          '"Déjame quitártelo y probamos algo más suave contigo."',
        ],
        correctIndex: 2,
        explanation:
          'Get in before she asks, and make it small. The gym line does two things at once: it explains the sensation as the product working, and it promises her she is not walking around like this — five hours and it settles. Saying nothing leaves her worrying, hedging sounds like you are not sure, and taking it off throws away the demo you have just done.',
        explanationEs:
          'Adelántate a la pregunta y quítale importancia. La frase del gimnasio hace dos cosas a la vez: explica la sensación como que el producto está trabajando, y le promete que no va a ir así por la vida — cinco horas y se asienta. Callarte la deja preocupada, andarte con rodeos suena a que no lo tienes claro, y quitárselo tira a la basura la demo que acabas de hacer.',
      },
      {
        question: 'One eye done, mirror in her hand, she is delighted. What comes out of your mouth next?',
        questionEs: 'Un ojo hecho, el espejo en su mano, está encantada. ¿Qué es lo siguiente que sale de tu boca?',
        options: [
          'The whole price ladder, starting from the Europe number',
          'An offer to do the other eye for her as well',
          'Do you like it — and would you use it at home',
          'The full list of what is in it and how it works',
        ],
        optionsEs: [
          'La escalera de precios entera, empezando por Europa',
          'Ofrecerle hacerle también el otro ojo',
          '¿Te gusta? — y ¿lo usarías en casa?',
          'La lista completa de lo que lleva y cómo funciona',
        ],
        correctIndex: 2,
        explanation:
          'The two yeses come before any number. Once she has said both out loud, the only thing left she can object to is the price — and the price is what the ladder is for.',
        explanationEs:
          'Los dos síes van antes de cualquier número. Cuando ha dicho los dos en voz alta, lo único que le queda por objetar es el precio — y para el precio está la escalera.',
      },
      {
        question: 'She says "yes, I like it" — then only nods when you ask if she would use it. What now?',
        questionEs: 'Dice "sí, me gusta" — y luego solo asiente cuando le preguntas si lo usaría. ¿Y ahora?',
        options: [
          'Take the nod, it means the same thing, and go to the price',
          'Ask again, lightly, and wait until she says the word',
          'Answer it for her — "of course you would" — and carry on',
          'Move on fast, before she has a chance to change her mind',
        ],
        optionsEs: [
          'Coge el gesto, significa lo mismo, y ve al precio',
          'Vuelve a preguntar, con ligereza, y espera a que lo diga',
          'Contéstalo tú — "claro que sí" — y sigue adelante',
          'Pasa rápido, antes de que le dé tiempo a cambiar de idea',
        ],
        correctIndex: 1,
        explanation:
          'You need the word, out loud, in her voice — because in two minutes you are going to repeat it back to her. You cannot hand somebody a nod, and you certainly cannot quote yourself.',
        explanationEs:
          'Necesitas la palabra, en voz alta, con su voz — porque dentro de dos minutos se la vas a repetir. Un gesto no se le puede devolver, y citarte a ti mismo menos todavía.',
      },
      {
        question: 'She has heard the price and she has not said yes. Now she asks you to do the other eye too. What do you say?',
        questionEs: 'Ya ha oído el precio y no te ha dicho que sí. Ahora te pide que le hagas el otro ojo también. ¿Qué le dices?',
        options: [
          '"If you buy it, I\'ll do the other one, yeah?" — no second eye until she pays',
          'Yes — and you keep closing the whole time your hands are busy',
          'Do it, and then climb a rung to cover the product you have used up on her',
          'Say no flatly and change the subject before she gets the chance to ask again',
        ],
        optionsEs: [
          '"Si te lo llevas, te hago el otro, ¿vale?" — no hay segundo ojo hasta que pague',
          'Que sí — y sigues cerrando todo el rato que tienes las manos ocupadas',
          'Hacérselo, y luego subir un escalón para cubrir el producto que has gastado',
          'Decirle que no en seco y cambiar de tema antes de que le dé tiempo a insistir',
        ],
        correctIndex: 1,
        explanation:
          'Conditioning it was the old answer and the owner has thrown it out — "absolutely not". It is not nice, and it wastes the one thing she has just handed you, which is time. The price is already out, so now there is something to close. You say yes, you start the eye, and while your hands are on her face you ask her honestly what the problem is and give her back the two yeses. "A bit too expensive?" is where the voucher comes out — before she has seen the second eye at all. If she asks before the price, it is "not yet".',
        explanationEs:
          'Condicionarlo era la respuesta vieja y el jefe la ha tirado a la basura — "en absoluto". No es agradable, y encima desperdicia lo único que ella acaba de regalarte, que es tiempo. El precio ya está dicho, así que ahora sí hay algo que cerrar. Le dices que sí, le empiezas el ojo, y con las manos en su cara le preguntas honestamente cuál es el problema y le devuelves los dos síes. "¿Un poco caro?" es donde sale el cupón — antes de que haya visto el segundo ojo siquiera. Si te lo pide antes del precio, es "todavía no".',
      },
    ],
  },

  'close-2': {
    id: 'close-2',
    categoryId: 'closing',
    title: 'Asking For The Money',
    titleEs: 'Pedir el Dinero',
    subtitle: 'The moment most sellers get quiet, and should not',
    subtitleEs: 'El momento en que la mayoría se calla, y no debería',
    duration: '6 min',
    icon: 'Coins',
    order: 4,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'Ask which, never whether',
        textEs: 'Pregunta cuál, nunca si',
      },
      {
        type: 'paragraph',
        text: `Almost everybody pays by card. So do not ask them whether they are buying — assume they are, and ask a small, easy question about how. A question about the method is a question that only makes sense if the sale is already happening.`,
        textEs: `Casi todo el mundo paga con tarjeta. Así que no les preguntes si van a comprar — dalo por hecho y hazles una pregunta pequeña y fácil sobre cómo. Una pregunta sobre el método solo tiene sentido si la venta ya está pasando.`,
      },
      {
        type: 'script',
        text: `"I guess you're paying by card, aren't you? Visa or Mastercard?"`,
        textEs: `"Supongo que pagas con tarjeta, ¿no? ¿Visa o Mastercard?"`,
      },

      {
        type: 'subheader',
        text: 'Then do NOT go silent',
        textEs: 'Y luego NO te calles',
      },
      {
        type: 'paragraph',
        text: `You will have been told to ask for the sale and then shut up. Not here. The silence is where they start reconsidering. They answer something vague — "I don't know… Visa" — and you keep moving immediately.`,
        textEs: `Te habrán dicho que pidas la venta y luego te calles. Aquí no. El silencio es donde empiezan a replanteárselo. Contestan algo vago — "no sé... Visa" — y tú sigues moviéndote al momento.`,
      },
      {
        type: 'script',
        text: `"Perfect, don't worry — I'll bring it over to you."`,
        textEs: `"Perfecto, no te preocupes — te la traigo yo."`,
      },
      {
        type: 'keypoint',
        text: `Then go and get the card machine. The next thing that happens is a machine arriving, not a pause for them to fill.`,
        textEs: `Y ve a por el datáfono. Lo siguiente que pasa es que llega una máquina, no una pausa que tengan que rellenar.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'When they stall instead of saying yes',
        textEs: 'Cuando dudan en vez de decir que sí',
      },
      {
        type: 'paragraph',
        text: `"Let me think about it" is not new information. Everything you need to answer it, they have already told you in the last two minutes. So ask them, straight and friendly, what there actually is to think about.`,
        textEs: `"Me lo tengo que pensar" no es información nueva. Todo lo que necesitas para responder ya te lo han dicho ellos en los últimos dos minutos. Así que pregúntales, directo y con buen rollo, qué hay que pensar exactamente.`,
      },
      {
        type: 'script',
        text: `"What do you actually need to think about?"`,
        textEs: `"¿Qué te tienes que pensar exactamente?"`,
      },
      {
        type: 'paragraph',
        text: `And then, without waiting long, hand their own words back to them:`,
        textEs: `Y luego, sin esperar mucho, devuélveles sus propias palabras:`,
      },
      {
        type: 'script',
        text: `"You already told me you like it. You told me you'd use it. You're not going to walk up and down the street and come back to a different price — you know exactly what it does. It's just whether you want to treat yourself or not. It's not a mortgage."`,
        textEs: `"Ya me has dicho que te gusta. Me has dicho que lo usarías. No vas a dar una vuelta por la calle y volver con otro precio — sabes perfectamente lo que hace. Es simplemente si quieres darte un capricho o no. Tampoco es una hipoteca."`,
      },
      {
        type: 'paragraph',
        text: `Notice what that does. Every single clause is something they said, not something you are claiming. You are not arguing with them — you are reminding them that they already decided, and shrinking the decision down to its real size.`,
        textEs: `Fíjate en lo que hace eso. Cada frase es algo que dijeron ellos, no algo que afirmas tú. No estás discutiendo con ellos — les estás recordando que ya lo habían decidido, y reduciendo la decisión a su tamaño real.`,
      },
      {
        type: 'tip',
        text: `"It's not a mortgage" is the whole tone of this shop in four words. You are not pressuring anybody. You are pointing out that this is a small, pleasant decision and they are treating it like a big frightening one.`,
        textEs: `"Tampoco es una hipoteca" es todo el tono de esta tienda en cuatro palabras. No estás presionando a nadie. Estás señalando que esta es una decisión pequeña y agradable y la están tratando como si fuera enorme y aterradora.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'The other eye is not a favour — and it is never a price',
        textEs: 'El otro ojo no es un favor — y nunca es un precio',
      },
      {
        type: 'paragraph',
        text: `You have tried to close her at {currency}${SYR_PROMO} and you have tried Option B at {currency}${SYR_TWO}, and neither one landed. Maybe the gift has already come off and you are stood at {currency}${SYR_NO_GIFT}. She has not said no — she has gone quiet, she is looking at her bag, her weight has shifted forward in the chair. So take a tiny break here. Let her feel like this is almost over.`,
        textEs: `Has intentado cerrarla en {currency}${SYR_PROMO} y has intentado la Opción B, {currency}${SYR_TWO}, y no ha caído ninguna de las dos. A lo mejor ya le has quitado el regalo y estás plantado en {currency}${SYR_NO_GIFT}. Ella no ha dicho que no — se ha quedado callada, está mirando el bolso, ha echado el peso hacia delante en la silla. Pues aquí haces una pausa pequeñita. Que le dé la sensación de que esto ya casi se ha acabado.`,
      },
      {
        type: 'script',
        text: `"You know what, let me fix your other eye real quick."`,
        textEs: `"¿Sabes qué? Déjame arreglarte el otro ojo rapidito."`,
      },
      {
        type: 'keypoint',
        text: `And now the half this app used to leave out: you do not go quiet while you do it. The eye is not the close — it is the extra two minutes you needed in order to close. The owner is blunt about why it works: it keeps her attached for longer and buys you more time to convince her. Her chin is up, your hands are on her face, the room feels finished and nobody is negotiating anything. Every one of those minutes is yours.`,
        textEs: `Y ahora la mitad que esta app se dejaba fuera: no te callas mientras se lo haces. El ojo no es el cierre — es los dos minutos de más que te hacían falta para cerrar. El jefe lo dice sin rodeos: la mantiene enganchada más tiempo y te compra más tiempo para convencerla. Ella con la barbilla arriba, tú con las manos en su cara, la sala parece terminada y nadie está negociando nada. Cada uno de esos minutos es tuyo.`,
      },
      {
        type: 'script',
        text: `"Can I ask you honestly — what's the problem? You told me you like it. You told me you would use it."`,
        textEs: `"¿Te puedo preguntar una cosa honestamente? ¿Cuál es el problema? Me has dicho que te gusta. Me has dicho que lo usarías."`,
      },
      {
        type: 'paragraph',
        text: `Those two sentences are the two yeses coming back out, and she gave you both of them herself. So she answers. Nine times out of ten it is the number — and you do not wait for her to find a polite way of saying it. You say it for her, small, like it is nothing.`,
        textEs: `Esas dos frases son los dos síes saliendo otra vez, y los dos te los dio ella sola. Así que contesta. Nueve de cada diez veces es el número — y tú no esperas a que encuentre una forma educada de decirlo. Lo dices tú por ella, pequeñito, como si no fuera nada.`,
      },
      {
        type: 'script',
        text: `"It's a bit too expensive?"`,
        textEs: `"¿Es un poco caro?"`,
      },
      {
        type: 'keypoint',
        text: `THAT is the moment the voucher comes out — hands still busy, and before you have revealed the second eye at all. {currency}${SYR_NO_GIFT} down to {currency}${SYR_VOUCHER}, the extra 20%. A price drop that arrives inside a moment about something else does not land like a price drop. It lands like somebody looking after her.`,
        textEs: `ESE es el momento en el que sale el cupón — con las manos todavía ocupadas, y antes de haberle descubierto el segundo ojo. De {currency}${SYR_NO_GIFT} a {currency}${SYR_VOUCHER}, el 20% extra. Una bajada de precio que llega dentro de un momento que va de otra cosa no suena a bajada de precio. Suena a que alguien la está cuidando.`,
      },
      {
        type: 'script',
        text: `"I can do this for you — but you cannot be greedy with me, eh? I can only do it on the single one, just to open the door for you as a customer."`,
        textEs: `"Esto te lo puedo hacer — pero no me seas avariciosa, ¿eh? Solo te lo puedo hacer en la individual, para abrirte la puerta como clienta."`,
      },
      {
        type: 'script',
        text: `"{currency}${SYR_VOUCHER} for the whole year. Sixty goes in that syringe, one a week. Not too shabby."`,
        textEs: `"{currency}${SYR_VOUCHER} el año entero. Sesenta usos ahí dentro, uno por semana. No está nada mal."`,
      },
      {
        type: 'paragraph',
        text: `Only now does the second eye get revealed, and it is the last thing in the room — the finished face arriving after the number instead of before it. Do not point at it and do not sell it. Hand her the mirror and make her look properly.`,
        textEs: `Y solo ahora le descubres el segundo ojo, y es lo último que pasa en esa silla — la cara terminada llegando después del número y no antes. No se lo señales y no se lo vendas. Dale el espejo y haz que se mire bien.`,
      },
      {
        type: 'script',
        text: `"Before you decide — look at both eyes together. Take a good hard look in the mirror, five or ten seconds, and then tell me what you think."`,
        textEs: `"Antes de decidir nada — mírate los dos ojos juntos. Bien mirados, cinco o diez segundos en el espejo, y luego me dices qué te parece."`,
      },
      {
        type: 'keypoint',
        text: `The two other ways the second eye comes up, and there are only two. She has PAID and asks for it — you just do it, no argument, no theatre. And the rare one: she has been abandoned in the middle of the demo, the husband has gone, the friends have gone, there is nobody behind her at all. That is the single place in this whole shop where the door is the right answer — "Go think about it, see how it looks, come back later. I'll fix your other eye, even if you don't buy anything." She leaves with one eye done and a reason to walk back in. That is a hook, not a polite exit, and it is not available to you on any other day.`,
        textEs: `Las otras dos formas en las que aparece el segundo ojo, y no hay más que dos. Ya ha PAGADO y te lo pide — se lo haces y ya, sin discutir y sin teatro. Y la rara: está abandonada en mitad de la demo, el marido se ha ido, las amigas se han ido, no hay nadie detrás de ella. Ese es el único sitio de toda esta tienda donde la puerta es la respuesta correcta — "Piénsatelo, mira cómo queda, y vuelve luego. Te arreglo el otro ojo, aunque no te lleves nada". Se va con un ojo hecho y con un motivo para volver a entrar. Eso es un anzuelo, no una salida educada, y no lo tienes disponible ningún otro día.`,
      },
      {
        type: 'tip',
        text: `What is NOT on that list any more: putting a price on it. "If you buy it, I'll do the other one" was taught in this app for a long time and the owner has thrown it out — "absolutely not". It is not nice, and it trades away the one thing the second eye is actually for. If she asks for it once she has heard the price, that is not a negotiation, it is her handing you more time: say yes, start the eye, and close inside it. If she asks before the price, hold it: "Not yet. Which side is winning?" — and give her the number.`,
        textEs: `Lo que ya NO está en esa lista: ponerle precio. "Si te lo llevas, te hago el otro" se enseñó en esta app durante mucho tiempo y el jefe lo ha tirado a la basura — "en absoluto". No es agradable, y encima regala lo único para lo que sirve de verdad el segundo ojo. Si te lo pide cuando ya ha oído el precio, eso no es una negociación, es que te está dando más tiempo: le dices que sí, le empiezas el ojo y cierras ahí dentro. Si te lo pide antes del precio, te lo guardas: "Todavía no. ¿Qué lado va ganando?" — y le das el número.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'One voucher. After that you call a manager',
        textEs: 'Un cupón. Después llamas al encargado',
      },
      {
        type: 'paragraph',
        text: `There is no voucher. You make it up on the spot, because a price that just falls was never a price — the voucher is the reason it fell. And you get one. {currency}${SYR_NO_GIFT} to {currency}${SYR_VOUCHER}, the extra 20%, once, inside the second eye and before she has seen it. Usually you do not need anything else.`,
        textEs: `No hay ningún cupón. Te lo inventas sobre la marcha, porque un precio que simplemente cae nunca fue un precio — el cupón es el motivo por el que ha caído. Y tienes uno. De {currency}${SYR_NO_GIFT} a {currency}${SYR_VOUCHER}, el 20% extra, una vez, dentro del segundo ojo y antes de que lo haya visto. Normalmente no necesitas nada más.`,
      },
      {
        type: 'keypoint',
        text: `There is no second voucher. Invent another one and you have just told her the first one was invented too — and from that second on, every number that comes out of your mouth is made up. If {currency}${SYR_VOUCHER} does not do it, and both eyes in the mirror have not done it either, the theatre changes: now you go full market. Her number out loud, the pause, the face, hands in the air. Then you go and fetch a manager, and {currency}${SYR_FLOOR} comes out of his mouth instead of yours.`,
        textEs: `No hay un segundo cupón. Invéntate otro y acabas de decirle que el primero también te lo inventaste — y a partir de ese segundo, cada número que sale de tu boca es inventado. Si {currency}${SYR_VOUCHER} no lo consigue, y los dos ojos en el espejo tampoco, cambia el teatro: ahora te vas a mercado del todo. Su número en voz alta, la pausa, la cara, las manos arriba. Y entonces vas a buscar al encargado, y los {currency}${SYR_FLOOR} salen de su boca y no de la tuya.`,
      },
      {
        type: 'script',
        text: `"Right, you're killing me. Give me two seconds — I'm going to go and ask my manager. I'm promising you nothing, alright?"`,
        textEs: `"Vale, me estás matando. Dame dos segundos — voy a preguntarle a mi encargado. No te prometo nada, ¿eh?"`,
      },
      {
        type: 'tip',
        text: `The manager is theatre, not a permission slip. The owner is explicit about it — "we call the manager just for the show" — and a seller is allowed to sell at {currency}${SYR_FLOOR}. Go and fetch him anyway: a number somebody had to walk across the shop to give her lands like a number you went and got her, and the same number dropped on your own sounds like a price that was sitting there all along.`,
        textEs: `El encargado es teatro, no un permiso. El jefe lo dice clarísimo — "llamamos al encargado solo por el show" — y un vendedor sí puede vender a {currency}${SYR_FLOOR}. Ve a buscarlo igualmente: un número por el que alguien ha tenido que cruzar la tienda suena a número que has ido a buscarle, y el mismo número soltado por tu cuenta suena a precio que ya estaba ahí desde el principio.`,
      },
    ],
    quiz: [
      {
        question: 'What is the assumptive card close actually asking?',
        questionEs: '¿Qué está preguntando de verdad el cierre asumiendo la tarjeta?',
        options: [
          'Whether they would like to buy the product today',
          'Which card they are going to pay with',
          'Whether they would prefer to pay in cash',
          'How much they were planning to spend',
        ],
        optionsEs: [
          'Si les gustaría comprar el producto hoy',
          'Con qué tarjeta van a pagar',
          'Si prefieren pagar en efectivo',
          'Cuánto tenían pensado gastarse',
        ],
        correctIndex: 1,
        explanation:
          'You ask WHICH, never WHETHER. A question about the payment method only makes sense if the sale is already happening.',
        explanationEs:
          'Preguntas CUÁL, nunca SI. Una pregunta sobre el método de pago solo tiene sentido si la venta ya está pasando.',
      },
      {
        question: 'What do you do straight after they answer "I don\'t know… Visa"?',
        questionEs: '¿Qué haces justo después de que contesten "no sé... Visa"?',
        options: [
          'Stay quiet and let them settle into the decision',
          'Ask them to confirm they are happy to go ahead',
          'Repeat the offer once more so it is clear',
          'Say you will bring the machine, and go get it',
        ],
        optionsEs: [
          'Te quedas callado y dejas que asienten la decisión',
          'Les pides que confirmen que quieren seguir adelante',
          'Repites la oferta una vez más para que quede claro',
          'Dices que traes el datáfono, y vas a por él',
        ],
        correctIndex: 3,
        explanation:
          'The silence is where they reconsider. Keep moving — the next thing that happens should be a machine arriving, not a pause.',
        explanationEs:
          'El silencio es donde se lo replantean. Sigue moviéndote — lo siguiente que pasa debe ser que llega una máquina, no una pausa.',
      },
      {
        question: 'What makes the answer to "let me think about it" work?',
        questionEs: '¿Qué hace que funcione la respuesta a "me lo tengo que pensar"?',
        options: [
          'Every point in it is something they already said',
          'It offers them a better price to decide now',
          'It warns them the offer disappears at closing time',
          'It compares them to other customers who bought',
        ],
        optionsEs: [
          'Cada punto es algo que ya dijeron ellos mismos',
          'Les ofrece un precio mejor por decidir ahora',
          'Les avisa de que la oferta se acaba al cerrar',
          'Los compara con otros clientes que sí compraron',
        ],
        correctIndex: 0,
        explanation:
          'You are not arguing or adding pressure — you are handing their own words back and shrinking the decision to its real size.',
        explanationEs:
          'No estás discutiendo ni añadiendo presión — les devuelves sus propias palabras y reduces la decisión a su tamaño real.',
      },
      {
        question: `She has gone quiet at {currency}${SYR_NO_GIFT} and her hand is on her bag. What do you do?`,
        questionEs: `Se ha quedado callada en {currency}${SYR_NO_GIFT} y tiene la mano en el bolso. ¿Qué haces?`,
        options: [
          `Drop to {currency}${SYR_VOUCHER} and tell her that is your last price`,
          'Ask her straight out what number she had in her head',
          'Fix her other eye — and move the number while you do it',
          'Say nothing and give her room to make up her own mind',
        ],
        optionsEs: [
          `Bajar a {currency}${SYR_VOUCHER} y decirle que es tu último precio`,
          'Preguntarle a bocajarro qué número tenía en la cabeza',
          'Hacerle el otro ojo — y mover el número mientras se lo haces',
          'No decir nada y darle espacio para que lo decida ella',
        ],
        correctIndex: 2,
        explanation:
          'Chin up, your hands on her face, nobody negotiating anything — that is when the price moves. You keep closing while you work: ask her honestly what the problem is, say "a bit too expensive?" for her, and the voucher lands right there, before she has even seen the second eye. The drop arrives inside a moment that is about something else, so it sounds like you looking after her.',
        explanationEs:
          'Barbilla arriba, tus manos en su cara, nadie negociando nada — ahí es cuando se mueve el precio. Y sigues cerrando mientras trabajas: le preguntas honestamente cuál es el problema, dices "¿un poco caro?" por ella, y el cupón cae justo ahí, antes de que haya visto siquiera el segundo ojo. La bajada llega dentro de un momento que va de otra cosa, así que suena a que la estás cuidando.',
      },
      {
        question: 'The voucher has been and gone and she is still not moving. Now what?',
        questionEs: 'El cupón ya ha salido y ella sigue sin moverse. ¿Y ahora qué?',
        options: [
          'Invent a second voucher — it worked the first time',
          `Take her to {currency}${SYR_FLOOR} yourself and get the sale done`,
          'Stop the ladder there and leave the number where it is',
          'Go full market, then fetch a manager for the last rung',
        ],
        optionsEs: [
          'Inventarte un segundo cupón — funcionó la primera vez',
          `Llevarla tú a {currency}${SYR_FLOOR} y cerrar la venta de una vez`,
          'Parar la escalera ahí y dejar el número donde está',
          'Ir a mercado del todo, y buscar al encargado para el final',
        ],
        correctIndex: 3,
        explanation:
          'One voucher, once. A second one tells her the first was invented too. The bottom rung comes with a manager attached — not because you need his permission, you have that, but because a price you drop to on your own sounds like one that was always there.',
        explanationEs:
          'Un cupón, una vez. Un segundo le dice que el primero también te lo inventaste. El escalón de abajo lleva encargado incluido — no porque necesites su permiso, que ya lo tienes, sino porque un precio al que bajas tú solo suena a precio que ya estaba ahí.',
      },
    ],
  },

  'close-3': {
    id: 'close-3',
    categoryId: 'closing',
    title: 'The Counter',
    titleEs: 'El Cobro',
    subtitle: 'The ninety seconds between yes and paid',
    subtitleEs: 'Los noventa segundos entre el sí y el pago',
    duration: '4 min',
    icon: 'CreditCard',
    order: 5,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'Charge them where they are sitting',
        textEs: 'Cóbrales donde están sentados',
      },
      {
        type: 'paragraph',
        text: `We do not walk anybody to a till. The card machine goes to the customer, in the chair, where they already said yes. Every metre between the yes and the payment is a metre they can change their mind in — and standing a person up is the single easiest way to lose a sale you had already made.`,
        textEs: `Aquí no llevamos a nadie a la caja. El datáfono va al cliente, a la silla, donde ya han dicho que sí. Cada metro entre el sí y el pago es un metro para que cambien de opinión — y levantar a una persona es la forma más fácil que hay de perder una venta que ya tenías hecha.`,
      },

      {
        type: 'subheader',
        text: 'The dead air while the terminal thinks',
        textEs: 'El silencio mientras el datáfono piensa',
      },
      {
        type: 'paragraph',
        text: `It genuinely does not matter what you say here. Joke with them. Have some fun. Ask about their trip. The content is irrelevant and the silence is not — a customer left alone with their own thoughts while a machine beeps is a customer doing arithmetic.`,
        textEs: `Aquí de verdad da igual lo que digas. Bromea con ellos. Pásalo bien. Pregúntales por su viaje. El contenido es irrelevante y el silencio no lo es — un cliente a solas con sus pensamientos mientras pita una máquina es un cliente haciendo cuentas.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'Someone else walks in mid-sale',
        textEs: 'Entra alguien más en mitad de la venta',
      },
      {
        type: 'paragraph',
        text: `Acknowledge them immediately and warmly, and give them a number — "two seconds" — so they know they have not been ignored. Then go straight back to the person in the chair.`,
        textEs: `Reconócelos al momento y con buen rollo, y dales un número — "dos segundos" — para que sepan que no los estás ignorando. Y vuelve directo a la persona de la silla.`,
      },
      {
        type: 'script',
        text: `"Hi darling, how are you doing? Don't worry, I'll be two seconds with you."`,
        textEs: `"Hola guapa, ¿qué tal? No te preocupes, estoy contigo en dos segundos."`,
      },
      {
        type: 'paragraph',
        text: `If you cannot hold both, call a colleague over. And if the person who walked in is a returning customer, call the manager — a customer who came back is worth more than the one you are closing, and they should be handled by whoever can look after them properly.`,
        textEs: `Si no puedes con los dos, llama a un compañero. Y si quien ha entrado es un cliente que repite, llama al encargado — un cliente que vuelve vale más que el que estás cerrando, y debe atenderlo quien pueda cuidarlo como toca.`,
      },
      {
        type: 'keypoint',
        text: `That holds for the woman who bought from us six months ago and has walked back in with the empty box, too. She is not your sale to price. Get the manager; if he is not on the floor, get whoever out there has been doing this the longest. Somebody who came back once will do it again if the right person looks after her, and quoting her a number off your own bat is how that stops happening.`,
        textEs: `Eso vale también para la señora que nos compró hace seis meses y ha vuelto a entrar con la caja vacía. No es tu venta y no eres tú quien le pone precio. Busca al encargado; si no está en la sala, busca al que lleve más tiempo en esto de los que estén. Quien ha vuelto una vez vuelve otra si la atiende la persona adecuada, y soltarle tú un número por tu cuenta es justo lo que hace que deje de pasar.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'When the card says no',
        textEs: 'Cuando la tarjeta dice que no',
      },
      {
        type: 'paragraph',
        text: `Work down this list in order, staying completely relaxed. They are already embarrassed — your job is to make it a non-event.`,
        textEs: `Ve bajando por esta lista en orden, con toda la calma. Ellos ya están incómodos — tu trabajo es que no sea nada.`,
      },
      {
        type: 'numbered',
        items: [
          `"No problem at all — do you have another card on you?"`,
          `"Let me try typing the numbers in by hand — the chip does this sometimes."`,
          `"Have you got Apple Pay or Google Pay on your phone? That works too."`,
          `"Shall we split it — half on this card, half on the other one?" Two cards, or a card and whatever cash she has on her.`,
          `Cash, and this is your best answer, not your last one: "Cash suits me even better, my love. There's a machine two minutes that way — I'll walk you over and carry the bag." You go WITH her. Never send her off on her own, however close it is and however busy the table is.`,
          `If the money genuinely is not there, be lovely about it, hands empty, and get straight back on the floor.`,
        ],
        itemsEs: [
          `"No pasa nada — ¿llevas otra tarjeta encima?"`,
          `"Déjame probar metiendo los números a mano — el chip hace esto a veces."`,
          `"¿Tienes Apple Pay o Google Pay en el móvil? Eso también nos vale."`,
          `"¿Lo partimos — la mitad en esta tarjeta y la mitad en la otra?" Dos tarjetas, o una tarjeta y el efectivo que lleve encima.`,
          `Efectivo, y esta es tu mejor respuesta, no la última: "En efectivo aún mejor, cariño. Hay un cajero a dos minutos — te acompaño yo y te llevo la bolsa." Vas CON ella. Nunca la mandes sola, por cerca que esté y por muy liada que esté la mesa.`,
          `Si el dinero de verdad no está, sé un encanto, con las manos vacías, y vuelve directo al suelo.`,
        ],
      },
      {
        type: 'keypoint',
        text: `Sometimes you take the loss and that is that. What they remember is how you handled it — and people come back to the seller who was lovely about their card being declined.`,
        textEs: `A veces encajas la pérdida y ya está. Lo que recuerdan es cómo lo gestionaste — y la gente vuelve al vendedor que fue encantador cuando le rechazaron la tarjeta.`,
      },

      {
        type: 'divider',
      },
      {
        type: 'header',
        text: 'Before they walk out',
        textEs: 'Antes de que se vayan',
      },
      {
        type: 'paragraph',
        text: `Ask them for a Google review while they are still holding the bag and still delighted. That moment — paid, happy, product in hand — is the only moment they will ever say yes to it. Ask warmly, once, and let it go if they would rather not.`,
        textEs: `Pídeles una reseña en Google mientras todavía tienen la bolsa en la mano y siguen encantados. Ese momento — pagado, contentos, producto en mano — es el único en el que van a decir que sí. Pídelo con cariño, una vez, y déjalo estar si prefieren que no.`,
      },
      {
        type: 'tip',
        text: `This is new and we are just starting with it, so build the habit now: the review ask is part of the sale, not something extra you do if you remember.`,
        textEs: `Esto es nuevo y estamos empezando con ello, así que coge el hábito ya: pedir la reseña es parte de la venta, no algo extra que haces si te acuerdas.`,
      },
      {
        type: 'keypoint',
        text: `And if what she just bought was a syringe, she is not walking out yet — you are one step from finished, not finished. Bag in her hand, review asked, delighted: that is the moment you hand her to the upseller, and it is the last thing your job contains. The whole move is the next lesson, and it takes about thirty seconds.`,
        textEs: `Y si lo que acaba de comprar es una jeringa, todavía no se va — estás a un paso de terminar, no has terminado. Bolsa en la mano, reseña pedida, encantada: ese es el momento de pasarla al vendedor de arriba, y es lo último que contiene tu trabajo. El movimiento entero es la siguiente lección, y son unos treinta segundos.`,
      },
    ],
    quiz: [
      {
        question: 'Where does the payment happen?',
        questionEs: '¿Dónde se hace el pago?',
        options: [
          'At the till, so the sale is properly recorded',
          'Wherever there is space away from other customers',
          'In the chair — the machine goes to the customer',
          'At the door, once everything is bagged up',
        ],
        optionsEs: [
          'En la caja, para que la venta quede bien registrada',
          'Donde haya sitio, lejos de otros clientes',
          'En la silla — el datáfono va al cliente',
          'En la puerta, cuando ya está todo embolsado',
        ],
        correctIndex: 2,
        explanation:
          'Every metre between the yes and the payment is a metre they can change their mind in. Standing a customer up loses sales you had already made.',
        explanationEs:
          'Cada metro entre el sí y el pago es un metro para que cambien de opinión. Levantar a un cliente pierde ventas que ya tenías hechas.',
      },
      {
        question: 'What should you say while the terminal is processing?',
        questionEs: '¿Qué deberías decir mientras el datáfono procesa?',
        options: [
          'Anything at all — just do not leave silence',
          'Repeat what they have bought and what it cost',
          'Nothing, so they can concentrate on the PIN',
          'Explain the returns policy and the guarantee',
        ],
        optionsEs: [
          'Cualquier cosa — pero no dejes silencio',
          'Repite lo que han comprado y lo que ha costado',
          'Nada, para que se concentren en el PIN',
          'Explica la política de devoluciones y la garantía',
        ],
        correctIndex: 0,
        explanation:
          'The content is irrelevant. A customer left alone with their thoughts while a machine beeps is a customer doing arithmetic.',
        explanationEs:
          'El contenido es irrelevante. Un cliente a solas con sus pensamientos mientras pita una máquina es un cliente haciendo cuentas.',
      },
      {
        question: 'A returning customer walks in while you are closing someone. What is the move?',
        questionEs: 'Entra un cliente que repite mientras estás cerrando a alguien. ¿Qué haces?',
        options: [
          'Finish the sale first and hope they wait',
          'Hand the returning customer to the manager',
          'Ask the person in the chair to give you a minute',
          'Serve them both at once and keep it moving',
        ],
        optionsEs: [
          'Terminas la venta y esperas que aguanten',
          'Pasas el cliente que repite al encargado',
          'Le pides a la persona de la silla un minuto',
          'Atiendes a los dos a la vez y sigues adelante',
        ],
        correctIndex: 1,
        explanation:
          'Greet them warmly and give them a number, then get the manager. A customer who came back is worth more than the one you are closing.',
        explanationEs:
          'Salúdalos con buen rollo y dales un número, y luego llama al encargado. Un cliente que vuelve vale más que el que estás cerrando.',
      },
      {
        question: 'The card is declined and they have no other card. What comes next?',
        questionEs: 'Rechazan la tarjeta y no tienen otra. ¿Qué viene después?',
        options: [
          'Ask whether they can get cash from a machine',
          'Offer to hold the product until tomorrow',
          'Drop to a lower rung so the amount goes through',
          'Numbers by hand, then Apple or Google Pay',
        ],
        optionsEs: [
          'Preguntar si pueden sacar efectivo de un cajero',
          'Ofrecerte a guardarles el producto hasta mañana',
          'Bajar un escalón para que pase el importe',
          'Probar los números a mano, y luego Apple o Google Pay',
        ],
        correctIndex: 3,
        explanation:
          'Manual entry first — the chip fails sometimes — then the phone wallets. If none of it works, let it go warmly.',
        explanationEs:
          'Primero a mano — el chip falla a veces — y luego los monederos del móvil. Si no funciona nada, déjalo ir con buena cara.',
      },
      {
        question: 'The syringe is paid for and the bag is in her hand. Are you finished?',
        questionEs: 'La jeringa está pagada y tiene la bolsa en la mano. ¿Has terminado?',
        options: [
          'No — she gets handed to the upseller before she goes',
          'Yes, unless she asks you about one of the other products',
          'Yes — it is closed, and the next thing is the next stop',
          'No — you show her the peeling while she is still warm',
        ],
        optionsEs: [
          'No — la pasas al vendedor de arriba antes de que se vaya',
          'Sí, salvo que ella te pregunte por alguno de los otros',
          'Sí — está cerrada, y lo siguiente es la siguiente parada',
          'No — le enseñas el peeling mientras sigue calentita',
        ],
        correctIndex: 0,
        explanation:
          'A syringe sale ends with the handover, not with the bag. And it is a handover, not a second pitch — you do not start selling her another product yourself.',
        explanationEs:
          'Una venta de jeringa acaba con el relevo, no con la bolsa. Y es un relevo, no una segunda venta — no te pones tú a venderle otro producto.',
      },
    ],
  },

  /*
   * The stage of the sale the app had never written down, and the one that
   * changes what "a sale" means. The owner, asked what happens after the
   * money:
   *
   *   "If they sold a syringe, the whole point is to pass it to an upseller."
   *
   * Every closing lesson before this one takes the customer to the bag and
   * stops, so the app has been teaching a job that ends one step early —
   * and worse, the cross-selling material elsewhere teaches the seller to
   * fill that step themselves with a second product, which is a job nobody
   * in this shop does.
   *
   * The other half of the same verdict is the product ladder: "the scrub,
   * body butter and nail kit — those are completely beginner products. It's
   * only for people who are learning how to sell, or just want to have some
   * nice energy. The peeling is kind of in between. But the syringe is what
   * we usually sell, what we focus on, the star product." A seller who goes
   * home proud of a nail-kit day aimed at the wrong thing, and nothing in
   * the curriculum told him so.
   *
   * The LED copy is deliberately thin. It is the register the owner uses —
   * the alternative to a facelift, gets the body making its own collagen and
   * elastin, lifts the face — and nothing beyond it. The seller does not
   * sell it and is not meant to be able to.
   */
  'close-handover': {
    id: 'close-handover',
    categoryId: 'closing',
    title: 'Your Job Ends At The Syringe',
    titleEs: 'Tu Trabajo Acaba en la Jeringa',
    subtitle: 'She paid. Now you give her a gift and fetch the specialist',
    subtitleEs: 'Ha pagado. Ahora le haces un regalo y vas a por el especialista',
    duration: '5 min',
    icon: 'Users',
    order: 6,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'The syringe is the win',
        textEs: 'La jeringa es la victoria',
      },
      {
        type: 'paragraph',
        text: `Nobody has ranked the products for you, so here it is. The syringe is the star. It is what we sell, it is what we focus on, and it is what a shift is actually measured on. The peeling sits in the middle. The scrub, the body butter and the nail kit are beginner kit — they are there for somebody learning how to sell and for the nice energy a small easy sale puts in the room, and they are not the target.`,
        textEs: `Nadie te ha puesto los productos en orden, así que ahí va. La jeringa es la estrella. Es lo que vendemos, es en lo que nos centramos, y es con lo que de verdad se mide un turno. El peeling está en medio. El exfoliante, la manteca corporal y el kit de uñas son material de principiante — están para quien está aprendiendo a vender y para el buen rollo que mete en la sala una venta pequeña y fácil, y no son el objetivo.`,
      },
      {
        type: 'keypoint',
        text: `Nobody is going to tell you off for a nail kit. Sell them all day, they are lovely, they warm the shop up. But do not go home proud of a nail-kit day — that is a day you aimed low. Every hour you are on that floor you are hunting one thing, and it is the syringe.`,
        textEs: `Nadie te va a reñir por un kit de uñas. Véndelos todo el día, son estupendos, calientan la tienda. Pero no te vayas a casa orgulloso de un día de kits de uñas — ese es un día en el que has apuntado bajo. Cada hora que estás en esa sala estás cazando una cosa, y es la jeringa.`,
      },

      {
        type: 'subheader',
        text: 'And when the syringe is paid for, you stop selling',
        textEs: 'Y cuando la jeringa está pagada, dejas de vender',
      },
      {
        type: 'paragraph',
        text: `This is the bit that is going to feel wrong, because everything in you says she is warm, she has her card out, go again. Do not. You do not walk her back to the table for a scrub, you do not slide the peeling in front of her, you do not sell her a second anything. Your job on this customer is finished at the syringe — and what comes next is not another product from you, it is a different person doing a different job.`,
        textEs: `Esta es la parte que te va a chirriar, porque todo en ti dice que está calentita, que tiene la tarjeta fuera, que vayas otra vez. No lo hagas. No la llevas de vuelta a la mesa a por un exfoliante, no le pones el peeling delante, no le vendes un segundo nada. Tu trabajo con esta clienta se acaba en la jeringa — y lo que viene después no es otro producto tuyo, es otra persona haciendo otro trabajo.`,
      },
      {
        type: 'keypoint',
        text: `Two reasons, and the first one is money. A second pitch out of the same mouth undoes the first one: she was delighted, and now she is sat there working out how much more you were planning to get out of her, and whether the price she just paid was the real one. The second reason is simpler — the thing that comes next is not yours to sell.`,
        textEs: `Dos motivos, y el primero es dinero. Una segunda venta saliendo de la misma boca deshace la primera: estaba encantada, y ahora está ahí sentada calculando cuánto más pensabas sacarle, y si el precio que acaba de pagar era el de verdad. El segundo motivo es más simple — lo que viene después no te toca venderlo a ti.`,
      },

      { type: 'divider' },
      {
        type: 'header',
        text: 'Who you are handing her to',
        textEs: 'A quién se la pasas',
      },
      {
        type: 'paragraph',
        text: `The upseller. He sells the red and infrared LED devices, and they are a different world from anything in this manual: the alternative to a facelift. It gets the body making its own collagen and elastin, and it lifts the face. That is the whole of what you need to know about it, and it is genuinely all you should say about it.`,
        textEs: `El vendedor de arriba. Él vende los aparatos de LED rojo e infrarrojo, y son otro mundo comparados con todo lo que hay en este manual: la alternativa a un lifting. Hace que el cuerpo fabrique su propio colágeno y su propia elastina, y levanta la cara. Eso es todo lo que necesitas saber, y de verdad es todo lo que deberías decir.`,
      },
      {
        type: 'keypoint',
        text: `You are not the expert on it and you do not want to be. Start explaining how it works and you will get it half right in front of a customer, and he then has to walk over and quietly unpick what you just said before he can start. Two sentences from you, then his name, then get out of the way. And you never put a number on it — that is his product and his price, the same way the bottom of your own ladder belongs to a manager.`,
        textEs: `Tú no eres el experto en eso y no quieres serlo. Ponte a explicar cómo funciona y lo dirás a medias delante de una clienta, y luego él tiene que llegar y deshacer en voz baja lo que acabas de decir antes de poder empezar. Dos frases tuyas, luego su nombre, y quítate de en medio. Y nunca le pongas un número — ese es su producto y su precio, igual que el final de tu propia escalera es del encargado.`,
      },

      { type: 'divider' },
      {
        type: 'header',
        text: 'The handover, word for word',
        textEs: 'El relevo, palabra por palabra',
      },
      {
        type: 'paragraph',
        text: `Everything about how this is said exists to keep it on the giving side. She has just handed you money. If the next thing out of your mouth is another product, you are asking her for money again thirty seconds later. So you are not introducing a second sale — you are giving her something, and you are giving her somebody.`,
        textEs: `Todo lo que tiene que ver con cómo se dice esto existe para mantenerlo en el lado de dar. Ella te acaba de dar dinero. Si lo siguiente que sale de tu boca es otro producto, le estás pidiendo dinero otra vez treinta segundos después. Así que no le presentas una segunda venta — le das algo, y le das a alguien.`,
      },
      {
        type: 'paragraph',
        text: `First, he is a specialist. Not your colleague, not the other seller — a specialist, who is only here for a short time, and who is amazing at what he does. Say it like you are slightly lucky to have him today, because that is how she is going to hear it.`,
        textEs: `Primero, es un especialista. No tu compañero, no el otro vendedor — un especialista, que solo está aquí una temporada corta, y que es buenísimo en lo suyo. Dilo como si tuvieras un poco de suerte de tenerlo hoy, porque así es como lo va a oír ella.`,
      },
      {
        type: 'script',
        text: `"Listen — we've got a specialist in with us at the moment, he's only here a short while. He is unbelievable at what he does."`,
        textEs: `"Oye — ahora mismo tenemos aquí a un especialista, está solo una temporadita. Es una barbaridad lo bueno que es en lo suyo."`,
      },
      {
        type: 'paragraph',
        text: `Then the gift, and the reason for it is her, not the shop. She bought, so she gets spoiled. That sentence is doing the heavy lifting in the whole handover.`,
        textEs: `Luego el regalo, y el motivo es ella, no la tienda. Ha comprado, así que la mimamos. Esa frase es la que hace el trabajo pesado de todo el relevo.`,
      },
      {
        type: 'script',
        text: `"And just because you got this, I'm going to spoil you with a small gift."`,
        textEs: `"Y solo porque te has llevado esto, te voy a mimar con un regalito."`,
      },
      {
        type: 'paragraph',
        text: `Then the question, which is the piece that actually does the work. You are not asking whether she is interested. You are asking which — the same shape as "Visa or Mastercard?", and it works for the same reason.`,
        textEs: `Luego la pregunta, que es la pieza que de verdad trabaja. No le preguntas si le interesa. Le preguntas cuál — la misma forma que "¿Visa o Mastercard?", y funciona por el mismo motivo.`,
      },
      {
        type: 'script',
        text: `"Quick one — what's more important to you, if you could get it lifted? The cheeks? The neck? … Would that make you happy?"`,
        textEs: `"Una cosita rápida — ¿qué es más importante para ti, si te lo pudieran levantar? ¿Los pómulos? ¿El cuello? … ¿Eso te haría feliz?"`,
      },
      {
        type: 'keypoint',
        text: `Look at what she has just done. She has named, out loud, the part of her own face she has been unhappy about for years — before the specialist has even walked over. He arrives already knowing what she wants, from her own mouth, and she has already said yes to being happy about it. That is his two yeses, collected by you, in one sentence.`,
        textEs: `Mira lo que acaba de hacer. Ha dicho en voz alta la parte de su propia cara con la que lleva años sin estar contenta — antes de que el especialista se haya acercado siquiera. Él llega sabiendo ya lo que ella quiere, de su propia boca, y ella ya ha dicho que sí a estar contenta con eso. Esos son sus dos síes, recogidos por ti, en una frase.`,
      },
      {
        type: 'paragraph',
        text: `Then you leave, and you come back with him. Never shout him across the shop, never say "he'll look after you" and walk off — you bring him to her, you say his name, and you let him take it from there.`,
        textEs: `Luego te vas, y vuelves con él. Nunca lo llames a gritos desde el otro lado de la tienda, nunca digas "él te atiende" y te largues — se lo traes tú, dices su nombre, y dejas que él siga desde ahí.`,
      },
      {
        type: 'script',
        text: `"Let me check with him — have you got one second?"`,
        textEs: `"Déjame preguntarle a él — ¿tienes un segundo?"`,
      },
      {
        type: 'tip',
        text: `If she says no to the question, nothing has gone wrong. She has bought the syringe, she is happy, you gave her something and she did not want it — that is a good sale that ended a sentence earlier than it might have. Stay warm, finish the bag, and go and stop somebody else.`,
        textEs: `Si dice que no a la pregunta, no ha pasado nada malo. Ha comprado la jeringa, está contenta, le has ofrecido algo y no lo ha querido — eso es una buena venta que ha acabado una frase antes de lo que podía. Sigue amable, termina con la bolsa, y ve a parar a otra persona.`,
      },
      {
        type: 'tip',
        text: `The whole thing costs you about thirty seconds: specialist, gift, cheeks or neck, one second. Selling the syringe is the win — the handover is the last thing you do to it, and it is the half of the job the shop was never being paid for.`,
        textEs: `Todo esto te cuesta unos treinta segundos: especialista, regalo, pómulos o cuello, un segundo. Vender la jeringa es la victoria — el relevo es lo último que le haces, y es la mitad del trabajo que la tienda no estaba cobrando.`,
      },
    ],
    quiz: [
      {
        question: 'She has just paid for a syringe and she is delighted. What do you sell her next?',
        questionEs: 'Acaba de pagar una jeringa y está encantada. ¿Qué le vendes ahora?',
        options: [
          'A scrub — she is warm and the second sale is the easy one',
          'The peeling, so she has something for the weeks in between',
          'Nothing. You hand her over to the upseller',
          'A second syringe at a better price for a friend of hers',
        ],
        optionsEs: [
          'Un exfoliante — está calentita y la segunda venta es la fácil',
          'El peeling, para que tenga algo para las semanas de en medio',
          'Nada. Se la pasas al vendedor de arriba',
          'Una segunda jeringa a mejor precio para una amiga suya',
        ],
        correctIndex: 2,
        explanation:
          'Your job on this customer ends at the syringe. A second pitch out of the same mouth undoes the first one — she starts wondering how much more you were planning to get out of her.',
        explanationEs:
          'Tu trabajo con esta clienta acaba en la jeringa. Una segunda venta saliendo de la misma boca deshace la primera — se pone a calcular cuánto más pensabas sacarle.',
      },
      {
        question: 'You are about to go and get him. What have you called him?',
        questionEs: 'Estás a punto de ir a buscarlo. ¿Cómo lo has llamado?',
        options: [
          'A specialist, only here for a short time',
          'Your colleague, who handles the other products we do',
          'The manager, so she knows he can move on the price',
          'A mate of yours who happens to be very good at this',
        ],
        optionsEs: [
          'Un especialista, que está aquí poco tiempo',
          'Tu compañero, que lleva los otros productos que tenemos',
          'El encargado, para que sepa que él puede tocar el precio',
          'Un amigo tuyo al que se le da muy bien esto',
        ],
        correctIndex: 0,
        explanation:
          'A specialist is not another seller, and "only here a short time" puts a clock on him. Say it like you are slightly lucky to have him today.',
        explanationEs:
          'Un especialista no es otro vendedor, y "está aquí poco tiempo" le pone un reloj. Dilo como si tuvieras algo de suerte de tenerlo hoy.',
      },
      {
        question: 'Why is the LED handed over as a gift instead of the next thing on the list?',
        questionEs: '¿Por qué el LED se pasa como un regalo y no como lo siguiente de la lista?',
        options: [
          'Because the specialist would rather not talk about money',
          'She just paid you. A gift gives; another product asks again',
          'Because a gift is easier to explain than what it actually does',
          'Because she will feel she owes you something in return for it',
        ],
        optionsEs: [
          'Porque el especialista prefiere no hablar de dinero todavía',
          'Te acaba de pagar. Un regalo da; otro producto vuelve a pedir',
          'Porque un regalo es más fácil de explicar que lo que hace',
          'Porque va a sentir que te debe algo a cambio de habérselo dado',
        ],
        correctIndex: 1,
        explanation:
          'Thirty seconds after she handed you money, another product is you asking for money again. A gift keeps the whole thing on the side where you are giving.',
        explanationEs:
          'Treinta segundos después de darte dinero, otro producto es pedirle dinero otra vez. Un regalo mantiene todo esto en el lado en el que das tú.',
      },
      {
        question: 'What does "the cheeks or the neck?" do that "are you interested?" does not?',
        questionEs: '¿Qué hace "¿los pómulos o el cuello?" que no hace "¿te interesa?"',
        options: [
          'It keeps her talking so the specialist has time to get there',
          'It tells the specialist what she paid for the syringe already',
          'It makes the device sound like it was built for her face alone',
          'She names the thing herself, and answers which, not whether',
        ],
        optionsEs: [
          'La mantiene hablando para que al especialista le dé tiempo',
          'Le dice al especialista lo que ya ha pagado por la jeringa',
          'Hace que el aparato suene hecho solo para su cara y ninguna más',
          'Ella nombra la cosa, y contesta cuál, no si sí o si no',
        ],
        correctIndex: 3,
        explanation:
          'She says out loud the part of her face she has been unhappy about for years, before he has even walked over. He arrives already knowing what she wants.',
        explanationEs:
          'Dice en voz alta la parte de su cara con la que lleva años sin estar contenta, antes de que él se haya acercado. Él llega sabiendo ya lo que quiere.',
      },
    ],
  },
  /*
   * The owner's own way of teaching, in his words:
   *
   *   "Make the seller immune to mistakes. Make sure they give 100% of
   *    themselves in every demo. They didn't say something wrong, they didn't
   *    forget to do something, they didn't get lazy in the middle. If they did
   *    everything perfectly and still the customer didn't buy, this is not on
   *    the seller anymore. This is just a bad customer, and it's part of the
   *    game."
   *
   * The app already told sellers that most people say no. On its own that is
   * an excuse waiting to be used — it absolves everybody, including the person
   * who rushed the demo. His version is CONDITIONAL, and the condition is the
   * whole lesson: you are off the hook only once you have genuinely given
   * everything. That is also why he wants the numbers said out loud rather
   * than softened. A seller who knows how rare a person in their chair is
   * fights for that person instead of waiting for an easier one.
   */
  'close-fault': {
    id: 'close-fault',
    categoryId: 'closing',
    title: 'It Is Not On You — If You Did Everything',
    titleEs: 'No Es Culpa Tuya — Si Lo Hiciste Todo',
    subtitle: 'Most of them say no. That is the job, not your failure',
    subtitleEs: 'La mayoría dice que no. Eso es el trabajo, no tu fracaso',
    duration: '5 min',
    icon: 'Shield',
    order: 7,
    xpReward: 120,
    sections: [
      {
        type: 'header',
        text: 'Most of them are going to say no',
        textEs: 'La mayoría te va a decir que no',
      },
      {
        type: 'paragraph',
        text: `Nobody tells you this on your first day, so here it is, straight. Most of the people you step in front of will not stop. Of the ones who do stop and sit down, most will not buy. That is not you being bad at this. That is the shape of the job, and it is the same shape for the best seller in the centre. If you are waiting for a day where everybody says yes, you are going to have a miserable career waiting for it.`,
        textEs: `Nadie te cuenta esto el primer día, así que te lo cuento yo, claro. La mayoría de la gente a la que te pongas delante no va a parar. Y de los que paran y se sientan, la mayoría no va a comprar. Eso no es que se te dé mal. Esa es la forma que tiene este trabajo, y es la misma para el mejor vendedor del centro. Si esperas un día en el que todo el mundo diga que sí, vas a esperar sentado toda tu carrera.`,
      },
      {
        type: 'keypoint',
        text: `So why tell you? Because of what it means about the person already sitting in your chair. If most people never stop, and most of the ones who stop never buy, then somebody with your product in their hand is a rare thing. Not a lead. Not one of many. Rare. You do not hurry that person, you do not get bored halfway through them, and you certainly do not let them wander off to think about it — because there is no queue of them behind you.`,
        textEs: `¿Y por qué contártelo? Por lo que dice de la persona que ya está sentada en tu silla. Si casi nadie para, y de los que paran casi nadie compra, entonces alguien con tu producto en la mano es algo raro. No es "un cliente más". Es raro. A esa persona no la metes prisa, no te aburres a mitad de camino, y desde luego no la dejas irse a pensárselo — porque no hay una cola de ellas esperando detrás.`,
      },

      {
        type: 'subheader',
        text: 'The only question worth asking after a no',
        textEs: 'La única pregunta que vale la pena tras un no',
      },
      {
        type: 'paragraph',
        text: `When somebody walks without buying, there is exactly one useful question, and it is not "what is wrong with me". It is: did I actually give that everything? Not "was I nice". Not "did I try". Everything. Because the difference between a seller who gets better and one who does the same year forever is that the first one answers this honestly and the second one does not ask.`,
        textEs: `Cuando alguien se va sin comprar, hay exactamente una pregunta útil, y no es "qué me pasa a mí". Es: ¿le he dado de verdad todo lo que tengo? No "he sido amable". No "lo he intentado". Todo. Porque la diferencia entre un vendedor que mejora y uno que hace lo mismo durante años es que el primero se responde en serio y el segundo ni se lo pregunta.`,
      },
      {
        type: 'checklist',
        items: [
          'Did I say anything wrong, or promise something I should not have?',
          'Did I skip a step — the hand, the mirror, the two yeses, the ask?',
          'Did I go quiet after the price, or did I fill the silence and lose it?',
          'Did I get lazy in the middle, once I decided they were not buying?',
          'Did I go all the way down the ladder, or stop early to save myself the effort?',
        ],
        itemsEs: [
          '¿He dicho algo que no debía, o he prometido algo que no toca?',
          '¿Me he saltado un paso — la mano, el espejo, los dos síes, el pedir?',
          '¿Me he callado después del precio, o lo he llenado de ruido y lo he perdido?',
          '¿Me he vuelto perezoso a mitad, cuando ya decidí que no iban a comprar?',
          '¿He bajado toda la escalera, o he parado antes para ahorrarme el esfuerzo?',
        ],
      },
      {
        type: 'paragraph',
        text: `If one of those is a yes, that is your lesson and it is a good day — you just found the thing to fix, for free, without it costing you anything but one sale. Write it in the journal and take it out to the next one.`,
        textEs: `Si alguna de esas es un sí, ahí tienes tu lección y ha sido un buen día — acabas de encontrar gratis lo que hay que arreglar, y solo te ha costado una venta. Apúntalo en el diario y sácalo con el siguiente.`,
      },

      {
        type: 'subheader',
        text: 'And if the answer is "I did all of it"',
        textEs: 'Y si la respuesta es "lo he hecho todo"',
      },
      {
        type: 'keypoint',
        text: `Then it is not on you. It genuinely is not. You did the demo properly, you said the right things, you asked for the money, you worked the whole ladder, you stayed warm to the last second — and they still walked. That is a bad customer, and bad customers are part of the game. Put it down. Do not carry it to the next person, because they can smell it on you and it will cost you that one too.`,
        textEs: `Entonces no es culpa tuya. De verdad que no. Has hecho la demo bien, has dicho lo que había que decir, has pedido el dinero, has trabajado la escalera entera, has estado simpático hasta el último segundo — y aun así se han ido. Eso es un mal cliente, y los malos clientes forman parte del juego. Suéltalo. No te lo lleves al siguiente, porque te lo huelen encima y te va a costar también esa.`,
      },
      {
        type: 'tip',
        text: `Notice this only works one way round. It is what you tell yourself AFTER, once you have honestly been through the list. The moment you start saying "most people say no anyway" BEFORE the demo, it has stopped being perspective and turned into an excuse — and excuses are the thing that makes a seller slow.`,
        textEs: `Fíjate en que esto solo vale en un sentido. Es lo que te dices DESPUÉS, cuando has repasado la lista de verdad. En cuanto empiezas a decirte "total, la mayoría dice que no" ANTES de la demo, ha dejado de ser perspectiva y se ha convertido en excusa — y las excusas son lo que vuelve lento a un vendedor.`,
      },
      {
        type: 'script',
        text: `"I did everything. They still said no. Next one." — said out loud, once, and then you are back on the floor.`,
        textEs: `"Lo he hecho todo. Aun así han dicho que no. Al siguiente." — dicho en voz alta, una vez, y vuelves a la sala.`,
      },
      {
        type: 'paragraph',
        text: `That is the whole trick, and it is why the good sellers last. They are not the ones who never get rejected — everybody gets rejected all day. They are the ones who have made themselves immune to their own mistakes, so that when a no comes, there is nothing on it for them to feel bad about.`,
        textEs: `Ese es todo el truco, y por eso duran los buenos vendedores. No son los que nunca reciben un no — todo el mundo recibe noes todo el día. Son los que se han hecho inmunes a sus propios errores, así que cuando llega un no, no hay nada ahí de lo que sentirse mal.`,
      },
    ],
    quiz: [
      {
        question: 'Why are you told that most people will not buy?',
        questionEs: '¿Por qué te dicen que la mayoría no va a comprar?',
        options: [
          'So a quiet day feels less like your fault',
          'So you fight for the rare one already in your chair',
          'So you learn to spot the buyers and skip the rest',
          'So you know when a shift is not worth finishing',
        ],
        optionsEs: [
          'Para que un día flojo pese menos sobre ti',
          'Para que pelees por el raro que ya tienes sentado',
          'Para aprender a ver quién compra y saltarte al resto',
          'Para saber cuándo un turno ya no merece la pena',
        ],
        correctIndex: 1,
        explanation:
          'If almost nobody stops, and almost none of those buy, the person holding your product is rare. That is the point of the number — not comfort, urgency.',
        explanationEs:
          'Si casi nadie para, y de esos casi ninguno compra, la persona que tiene tu producto en la mano es rara. Ese es el sentido del dato — no consuelo, urgencia.',
      },
      {
        question: 'A customer walks without buying. What do you ask yourself?',
        questionEs: 'Un cliente se va sin comprar. ¿Qué te preguntas?',
        options: [
          'Whether they were ever really going to buy',
          'Whether the price is too high for this centre',
          'Whether I gave that one absolutely everything',
          'Whether I should change how I open tomorrow',
        ],
        optionsEs: [
          'Si de verdad iban a comprar en algún momento',
          'Si el precio es demasiado alto para este centro',
          'Si a ese le he dado absolutamente todo lo que tengo',
          'Si mañana debería cambiar cómo abro',
        ],
        correctIndex: 2,
        explanation:
          'Wrong words, a skipped step, filling the silence, going lazy halfway, stopping early on the ladder. If one of those is a yes, you just found what to fix.',
        explanationEs:
          'Palabras equivocadas, un paso saltado, llenar el silencio, aflojar a mitad, parar antes de tiempo en la escalera. Si alguna es un sí, ya sabes qué arreglar.',
      },
      {
        question: 'You went through the list honestly and did everything right. Whose fault is the lost sale?',
        questionEs: 'Repasas la lista con sinceridad y lo hiciste todo bien. ¿De quién es la venta perdida?',
        options: [
          'Still partly yours — there is always something',
          'Nobody’s, so there is nothing to learn from it',
          'The shop’s, for pricing the product where it is',
          'Not yours. A bad customer is part of the game',
        ],
        optionsEs: [
          'Un poco tuya todavía — siempre hay algo',
          'De nadie, así que no hay nada que aprender',
          'De la tienda, por poner el precio donde está',
          'Tuya no. Un mal cliente es parte del juego',
        ],
        correctIndex: 3,
        explanation:
          'Put it down and do not carry it to the next person — they can smell it on you. But it only counts after the list, never before the demo.',
        explanationEs:
          'Suéltalo y no te lo lleves al siguiente — te lo huelen encima. Pero solo vale después de la lista, nunca antes de la demo.',
      },
    ],
  },
};
