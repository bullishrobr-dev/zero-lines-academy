// ─────────────────────────────────────────────────────────────────────────────
// rushLines.ts — what gets thrown at you in Rush hour.
//
// Sixty seconds, one thing after another: something a customer says or does, two
// answers, tap the one you would say. It drills one skill, having the line ready,
// so everything here has to be readable in about two seconds.
//
//   · `question` is the customer. Under 60 characters.
//   · Two moves: 100 is the line, 0 is the one a nice, polite, broke seller says.
//     Under 75 characters each, and close to the same length. The good one is the
//     longer of the two about half the time, never always.
//   · The 0 has to be tempting. If it is obviously rude or stupid, it teaches
//     nothing.
//   · `why` is one short sentence, shown for a second after a miss.
//   · `score` sits directly under the text: the walkaway guard reads it to know a
//     bad line is there to be refused.
//   · No typed prices, no assuming the seller is a man or a woman, and the floor
//     only ever comes with a manager.
// ─────────────────────────────────────────────────────────────────────────────

import { CALL_THEM_IN, GREETING } from './canonicalScripts';
import { EUROPE, BASE, PROMO, TWO, NO_GIFT, VOUCHER, FLOOR, type BeatPlace } from './dailyScript';

export interface RushMove {
  text: string;
  textEs: string;
  score: 100 | 0;
}

export interface RushLine {
  /** `<place>-<n>`. Never reuse one: a phone remembers which ones beat it. */
  id: string;
  place: BeatPlace;
  /** What the customer says, in quotes, or does, without them. */
  question: string;
  questionEs: string;
  moves: [RushMove, RushMove];
  why: string;
  whyEs: string;
}

export const RUSH_LINES: RushLine[] = [
  // ═══ The stop ════════════════════════════════════════════════════════════
  {
    id: 'stop-1',
    place: 'stop',
    question: 'They are four metres off, walking, looking elsewhere.',
    questionEs: 'A cuatro metros, andando y mirando a otro lado.',
    moves: [
      {
        text: GREETING.text,
        textEs: GREETING.textEs,
        score: 100,
      },
      {
        text: '(You walk over to them, sample held out)',
        textEs: '(Vas hacia ellos, muestra en mano)',
        score: 0,
      },
    ],
    why: 'Get the look first, feet still. Walk at people and they walk round you.',
    whyEs: 'Primero la mirada, con los pies quietos. Si vas tú, te esquivan.',
  },
  {
    id: 'stop-2',
    place: 'stop',
    question: '"No, thank you." (You have not said a word yet)',
    questionEs: '"No, gracias." (Y tú todavía no has abierto la boca)',
    moves: [
      {
        text: '"No to what? I haven\'t even said hello yet!"',
        textEs: '"¿No a qué? ¡Si todavía no te he dicho ni hola!"',
        score: 100,
      },
      {
        text: '"Sure? OK then, have a gorgeous day, my love!"',
        textEs: '"¿Segura? Vale, cariño, ¡pues que tengas un día precioso!"',
        score: 0,
      },
    ],
    why: 'That "no" is a reflex, not an answer. Make her smile and start again.',
    whyEs: 'Ese "no" es un acto reflejo. Sácale una sonrisa y empieza otra vez.',
  },
  {
    id: 'stop-3',
    place: 'stop',
    question: 'You hold out the sample. She waves it away.',
    questionEs: 'Le ofreces la muestra. La aparta con la mano.',
    moves: [
      {
        text: '"Quick question, then. What do you normally use on your skin?"',
        textEs: '"Pues una pregunta rápida. ¿Tú qué usas para la piel?"',
        score: 100,
      },
      {
        text: '"Go on, take it, it\'s free! A little present from me."',
        textEs: '"¡Cógela, mujer, que es gratis! Un regalito de mi parte."',
        score: 0,
      },
    ],
    why: 'The sample is a coin toss. Taken or not, your next line is the same.',
    whyEs: 'La muestra es cara o cruz. La coja o no, tu siguiente frase es la misma.',
  },
  {
    id: 'stop-4',
    place: 'stop',
    question: 'Headphones in, walking fast, about to go past you.',
    questionEs: 'Auriculares puestos, paso rápido, a punto de pasar de largo.',
    moves: [
      {
        text: '(Headphones mean leave me alone. You smile and look for the next one)',
        textEs: '(Con cascos no quiere hablar. Le sonríes y buscas a la siguiente)',
        score: 0,
      },
      {
        text: '(Big wave, you point at your ear) "What are we listening to?"',
        textEs: '(Saludas y te señalas la oreja) "¿Qué estamos escuchando?"',
        score: 100,
      },
    ],
    why: 'Stop everybody. You cannot tell who buys from what is in their ears.',
    whyEs: 'Para a todo el mundo. Por los cascos no se sabe quién compra.',
  },
  {
    id: 'stop-5',
    place: 'stop',
    question: 'Five friends, all laughing, all talking at once.',
    questionEs: 'Cinco amigas, todas riéndose y hablando a la vez.',
    moves: [
      {
        text: '"I only need ONE of you. Who\'s the brave one?"',
        textEs: '"Solo necesito a UNA de vosotras. ¿Quién es la más valiente?"',
        score: 100,
      },
      {
        text: '"Ladies! Who wants to try it? All of you? Come on in!"',
        textEs: '"¡Chicas! ¿Quién lo prueba? ¿Todas? ¡Pues venga, pasad!"',
        score: 0,
      },
    ],
    why: 'Four or more: one volunteer. The rest watch and start wanting a turn.',
    whyEs: 'De cuatro para arriba, una voluntaria. Las demás miran y quieren su turno.',
  },
  {
    id: 'stop-6',
    place: 'stop',
    question: 'A couple, arguing about where to have lunch.',
    questionEs: 'Una pareja, discutiendo dónde van a comer.',
    moves: [
      {
        text: '"I\'ll settle it for you! But first you settle something for me."',
        textEs: '"¡Yo os lo soluciono! Pero antes me solucionáis vosotros una cosa."',
        score: 100,
      },
      {
        text: '"Sorry, guys, I can see you\'re busy. Just one tiny question?"',
        textEs: '"Perdonad, chicos, ya veo que estáis liados. ¿Una preguntita?"',
        score: 0,
      },
    ],
    why: 'Say sorry for stopping them and you have told them to keep walking.',
    whyEs: 'Si pides perdón por pararlos, les estás diciendo que sigan andando.',
  },
  {
    id: 'stop-7',
    place: 'stop',
    question: 'She slows down to read your sign.',
    questionEs: 'Frena un poco para leer tu cartel.',
    moves: [
      {
        text: '"Hello, can I help you? Any questions, I\'m right here."',
        textEs: '"Hola, ¿te puedo ayudar? Cualquier duda, aquí me tienes."',
        score: 0,
      },
      {
        text: '"Stop reading and start feeling. Give me your hand."',
        textEs: '"Eso no se lee, se toca. Dame la mano, que es más rápido."',
        score: 100,
      },
    ],
    why: 'Everybody knows the answer to "can I help you". It is "no, just looking".',
    whyEs: 'A "¿te puedo ayudar?" todo el mundo contesta lo mismo: "no, solo miraba".',
  },
  {
    id: 'stop-8',
    place: 'stop',
    question: '"I live here, I\'m not a tourist."',
    questionEs: '"Que yo soy de aquí, que no soy turista."',
    moves: [
      {
        text: '"Even better! So why have you never said hello to me?"',
        textEs: '"¡Mejor todavía! ¿Y cuánto llevas pasando sin saludarme?"',
        score: 100,
      },
      {
        text: '"Ah, sorry, you must get this every day. Go on, go on."',
        textEs: '"Ay, perdona, os deben de parar todos los días. Pasa, pasa."',
        score: 0,
      },
    ],
    why: 'Locals have a face and a card too. Stop everybody.',
    whyEs: 'Los de aquí también tienen cara y tarjeta. Para a todo el mundo.',
  },
  {
    id: 'stop-9',
    place: 'stop',
    question: 'She looks at you, then quickly down at her phone.',
    questionEs: 'Te mira y enseguida baja la vista al móvil.',
    moves: [
      {
        text: '"Too late, I saw you look! How are you doing?"',
        textEs: '"¡Demasiado tarde, que te he visto mirarme! ¿Qué tal?"',
        score: 100,
      },
      {
        text: '(She doesn\'t fancy it. You wait for somebody who does)',
        textEs: '(No tiene ganas. Esperas a alguien que sí las tenga)',
        score: 0,
      },
    ],
    why: 'You got the look. That was the hard part, so use it.',
    whyEs: 'Ya tienes la mirada, que era lo difícil. Úsala.',
  },
  {
    id: 'stop-10',
    place: 'stop',
    question: '"I\'ve got a hundred creams at home."',
    questionEs: '"Tengo cien cremas en casa."',
    moves: [
      {
        text: '"Ah, but have you got one with hyaluronic acid?"',
        textEs: '"Ya, ¿pero tienes alguna con ácido hialurónico?"',
        score: 0,
      },
      {
        text: '"A hundred! And which one are you actually happy with?"',
        textEs: '"¡Cien! ¿Y con cuál de las cien estás contenta?"',
        score: 100,
      },
    ],
    why: 'Do not fight her bathroom shelf. Ask, and she tells you what is missing.',
    whyEs: 'No te pelees con su estantería. Pregunta y ella te dice qué le falta.',
  },

  // ═══ The bring ═══════════════════════════════════════════════════════════
  {
    id: 'bring-1',
    place: 'bring',
    question: 'You are inside. They are still out on the pavement.',
    questionEs: 'Tú ya estás dentro. Ellos siguen en la acera.',
    moves: [
      {
        text: '(You go back out, big smile, and walk in beside them)',
        textEs: '(Sales otra vez, sonriendo, y entras andando a su lado)',
        score: 0,
      },
      {
        text: CALL_THEM_IN.text,
        textEs: CALL_THEM_IN.textEs,
        score: 100,
      },
    ],
    why: 'Go out for them and they feel taken. Stay inside and call them.',
    whyEs: 'Si sales a por ellos, parece que te los llevas. Tú dentro, y los llamas.',
  },
  {
    id: 'bring-2',
    place: 'bring',
    question: 'Coffee in hand: "Sorry, I\'m in a rush."',
    questionEs: 'Con un café en la mano: "Perdona, voy con prisa."',
    moves: [
      {
        text: '"You took longer choosing that coffee. One eye, sixty seconds."',
        textEs: '"Has tardado más en pedir ese café. Un ojo, sesenta segundos."',
        score: 100,
      },
      {
        text: '"Who isn\'t, today? Go, go, before that gets cold!"',
        textEs: '"¿Y quién no? ¡Corre, corre, que se te enfría!"',
        score: 0,
      },
    ],
    why: 'Everybody says it. It is a habit, not a no, so make the time tiny.',
    whyEs: 'Eso lo dice todo el mundo. No es un no: haz que parezca un minutito.',
  },
  {
    id: 'bring-3',
    place: 'bring',
    question: '"I\'m just looking."',
    questionEs: '"Solo estoy mirando."',
    moves: [
      {
        text: '"Perfect, look all you like, and shout if you need me."',
        textEs: '"Perfecto, mira tranquila, que estoy aquí al lado."',
        score: 0,
      },
      {
        text: '"Looking\'s free. So is touching. Give me your hand."',
        textEs: '"Mirar es gratis. Y tocar también. Dame esa mano."',
        score: 100,
      },
    ],
    why: 'Leave her looking and she looks her way out of the door.',
    whyEs: 'Si la dejas mirando, se va mirando hasta la puerta.',
  },
  {
    id: 'bring-4',
    place: 'bring',
    question: '"What do I use? Just soap, really."',
    questionEs: '"¿Que qué uso? Pues jabón y ya."',
    moves: [
      {
        text: '"Soap? No, no, soap dries you out. You need something proper."',
        textEs: '"¿Jabón? No, mujer, que eso reseca. Tú necesitas algo en condiciones."',
        score: 0,
      },
      {
        text: '"Just soap, with that face?! You\'ve earned a gift. Come with me."',
        textEs: '"¿¡Jabón, con esa piel!? Te has ganado un regalo. Ven conmigo."',
        score: 100,
      },
    ],
    why: 'Whatever she says, be impressed. Nobody follows a telling-off.',
    whyEs: 'Diga lo que diga, te parece increíble. A una bronca no la sigue nadie.',
  },
  {
    id: 'bring-5',
    place: 'bring',
    question: 'You said "come" and turned round. Are they following?',
    questionEs: 'Has dicho "venid" y te has girado. ¿Te siguen?',
    moves: [
      {
        text: '(You don\'t check. You keep walking until you are inside)',
        textEs: '(Ni miras. Sigues andando hasta que estás dentro)',
        score: 100,
      },
      {
        text: '(You look back, smile and wave at them to follow you)',
        textEs: '(Miras atrás, sonríes y les haces un gesto para que te sigan)',
        score: 0,
      },
    ],
    why: 'Look back too soon and you are asking permission. Then they can say no.',
    whyEs: 'Si miras antes de tiempo, pides permiso. Y entonces te pueden decir que no.',
  },
  {
    id: 'bring-6',
    place: 'bring',
    question: '"How long does it take?"',
    questionEs: '"¿Y cuánto se tarda?"',
    moves: [
      {
        text: '"Sixty seconds. I count, you complain. Sit here."',
        textEs: '"Sesenta segundos. Yo cuento y tú te quejas. Siéntate aquí."',
        score: 100,
      },
      {
        text: '"Five minutes? Ten? How long have you got?"',
        textEs: '"¿Cinco minutos? ¿Igual diez? ¿Tú cuánto tiempo tienes?"',
        score: 0,
      },
    ],
    why: 'She is asking if you fit in her day. Give her one small number and a chair.',
    whyEs: 'Te pregunta si le cabes en el día. Dale un número pequeño y una silla.',
  },
  {
    id: 'bring-7',
    place: 'bring',
    question: '"What are you selling?"',
    questionEs: '"¿Qué me quieres vender?"',
    moves: [
      {
        text: '"An anti-wrinkle treatment for the eyes. On offer today!"',
        textEs: '"Un antiarrugas para los ojos, ¡y justo hoy, de oferta!"',
        score: 0,
      },
      {
        text: '"Nothing yet! Sit down, one eye, then you tell me."',
        textEs: '"¡Todavía nada! Siéntate, un ojito, y luego me lo dices tú."',
        score: 100,
      },
    ],
    why: 'Answer that on the pavement and she says no to it on the pavement.',
    whyEs: 'Si se lo cuentas en la acera, en la acera te dice que no.',
  },
  {
    id: 'bring-8',
    place: 'bring',
    question: '"I can\'t, I\'ve got make-up on."',
    questionEs: '"No puedo, que voy maquillada."',
    moves: [
      {
        text: '"I\'ve got wipes. One eye, and nobody will ever know. Come."',
        textEs: '"Tengo toallitas. Un ojo, y no se entera nadie. Ven."',
        score: 100,
      },
      {
        text: '"No problem, my love! I\'ll do it on top, you won\'t feel a thing."',
        textEs: '"¡No pasa nada, cariño! Te lo pongo por encima y ni lo notas."',
        score: 0,
      },
    ],
    why: 'On top of make-up it does nothing, and she watches it do nothing.',
    whyEs: 'Encima del maquillaje no hace nada, y ella ve que no hace nada.',
  },

  // ═══ The demo ════════════════════════════════════════════════════════════
  {
    id: 'demo-1',
    place: 'demo',
    question: '"Just tell me the price first."',
    questionEs: '"Dime primero cuánto cuesta."',
    moves: [
      {
        text: '"Price of what? You haven\'t seen it yet. Look up for me."',
        textEs: '"¿Cuánto cuesta el qué? Si no lo has visto. Mira hacia arriba."',
        score: 100,
      },
      {
        text: `"It's {currency}${BASE}, but wait, let me show you why it's worth it."`,
        textEs: `"Son {currency}${BASE}, pero espera, que te enseño por qué los vale."`,
        score: 0,
      },
    ],
    why: 'A number before the mirror is just a number. Show it, then say it.',
    whyEs: 'Un precio antes del espejo es solo un precio. Primero que lo vea.',
  },
  {
    id: 'demo-2',
    place: 'demo',
    question: 'She touches her eye: "Ooh, it\'s pulling."',
    questionEs: 'Se toca el ojo: "Uy, me tira."',
    moves: [
      {
        text: '"Good, that\'s it working. Hands down. Like the gym, it settles."',
        textEs: '"Bien, eso es que trabaja. Manos quietas. Como las agujetas: se pasa."',
        score: 100,
      },
      {
        text: '"Oh no, is it too much? Shall I take it off for you?"',
        textEs: '"Ay, ¿te molesta? Si no te gusta te lo quito ahora mismo, ¿eh?"',
        score: 0,
      },
    ],
    why: 'Look worried and she gets worried. The pull is the good news.',
    whyEs: 'Si pones cara de susto, se asusta ella. Que tire es la buena noticia.',
  },
  {
    id: 'demo-3',
    place: 'demo',
    question: 'One eye done, no price yet. She points at the other.',
    questionEs: 'Un ojo hecho, aún sin precio. Se señala el otro.',
    moves: [
      {
        text: '"I know! Shall we make them match? Head back for me."',
        textEs: '"¡Ya lo sé! ¿Los igualamos? Venga, cabeza atrás."',
        score: 0,
      },
      {
        text: '"Not yet. That one\'s your \'before\' photo."',
        textEs: '"Todavía no. Ese es tu foto del antes."',
        score: 100,
      },
    ],
    why: 'No price yet, so keep it to compare. Later it buys you time to close.',
    whyEs: 'Aún no hay precio: guárdalo para comparar. Luego te da tiempo para cerrar.',
  },
  {
    id: 'demo-4',
    place: 'demo',
    question: 'One eye done. You pick up the mirror.',
    questionEs: 'Un ojo hecho. Coges el espejo.',
    moves: [
      {
        text: '"Before you look: if it works, would you use it once a week?"',
        textEs: '"Antes de que mires: si funciona, ¿lo usarías una vez por semana?"',
        score: 100,
      },
      {
        text: '"Ready? Ta-da! Go on, what do you think, do you love it?"',
        textEs: '"¿Lista? ¡Tachán! Venga, ¿qué te parece? ¿Te encanta?"',
        score: 0,
      },
    ],
    why: 'Before she looks, that yes costs her nothing. So get it now.',
    whyEs: 'Antes de mirar, ese sí no le cuesta nada. Por eso se pide ahora.',
  },
  {
    id: 'demo-5',
    place: 'demo',
    question: '"So is it like Botox?"',
    questionEs: '"¿Entonces esto es como el bótox?"',
    moves: [
      {
        text: '"No, no, nothing like that. It\'s just a very gentle cream."',
        textEs: '"No, no, nada que ver. Es una cremita muy suave, tranquila."',
        score: 0,
      },
      {
        text: '"Like Botox, no needle, sixty seconds. Look up for me."',
        textEs: '"Como el bótox, pero sin aguja y en un minuto. Mira arriba."',
        score: 100,
      },
    ],
    why: 'She just called it something big. Do not shrink it to a cream.',
    whyEs: 'Te lo acaba de poner por las nubes. No lo conviertas en una cremita.',
  },
  {
    id: 'demo-6',
    place: 'demo',
    question: 'She is in the chair, but she keeps watching the street.',
    questionEs: 'Está sentada, pero no deja de mirar a la calle.',
    moves: [
      {
        text: '"Is somebody waiting for you? I\'ll be as quick as I can."',
        textEs: '"¿Te está esperando alguien? Voy lo más rápido que pueda."',
        score: 0,
      },
      {
        text: '(You turn her chair to the wall) "Eyes on me. Perfect."',
        textEs: '(Le giras la silla hacia la pared) "Los ojos aquí. Perfecto."',
        score: 100,
      },
    ],
    why: 'If she can see the street, she is already back on it. Turn the chair.',
    whyEs: 'Si ve la calle, ya está en la calle. Gírale la silla.',
  },

  // ═══ The two yeses ═══════════════════════════════════════════════════════
  {
    id: 'yeses-1',
    place: 'yeses',
    question: 'Mirror in her hand. She says nothing.',
    questionEs: 'Tiene el espejo en la mano. No dice nada.',
    moves: [
      {
        text: '"See it? Look, just there! The line\'s gone!"',
        textEs: '"¿Lo ves? ¡Mira, justo ahí! ¡Ya no hay arruga!"',
        score: 0,
      },
      {
        text: '(You say nothing either. Let her find it)',
        textEs: '(Tú tampoco dices nada. Que lo encuentre ella)',
        score: 100,
      },
    ],
    why: 'If you point at it, it is your opinion. If she finds it, it is a fact.',
    whyEs: 'Si lo señalas tú, es tu opinión. Si lo encuentra ella, es un hecho.',
  },
  {
    id: 'yeses-2',
    place: 'yeses',
    question: 'You ask if she likes it. She nods.',
    questionEs: 'Le preguntas si le gusta. Dice que sí con la cabeza.',
    moves: [
      {
        text: '"I can\'t hear a nod! Out loud: do you like it?"',
        textEs: '"¡Eso no se oye! Dímelo en voz alta: ¿te gusta?"',
        score: 100,
      },
      {
        text: '"I knew it! It suits you. So, shall I tell you the price?"',
        textEs: '"¡Lo sabía! Te queda genial. Venga, ¿te digo el precio?"',
        score: 0,
      },
    ],
    why: 'You need the word. You cannot give her a nod back later.',
    whyEs: 'Necesitas la palabra. Un gesto no se lo puedes recordar luego.',
  },
  {
    id: 'yeses-3',
    place: 'yeses',
    question: '"Yes. I do like it."',
    questionEs: '"Sí. La verdad es que me gusta."',
    moves: [
      {
        text: '"Who wouldn\'t, look at you! And you\'ll love the price as well."',
        textEs: '"¡Normal, si estás guapísima! Pues espera a oír el precio."',
        score: 0,
      },
      {
        text: '"And if you had it at home, would you use it? Be honest with me."',
        textEs: '"Y si lo tuvieras en casa, ¿lo usarías? Sé sincera conmigo."',
        score: 100,
      },
    ],
    why: 'One yes is half a yes. Get the second one before any number.',
    whyEs: 'Un sí es medio sí. Consigue el segundo antes de decir ningún número.',
  },
  {
    id: 'yeses-4',
    place: 'yeses',
    question: '"Honestly? I\'d forget to use it."',
    questionEs: '"¿La verdad? Se me olvidaría ponérmelo."',
    moves: [
      {
        text: '"It\'s once a week. Do you forget Sundays too? Would you use it?"',
        textEs: '"Es una vez por semana. ¿También se te olvida el domingo? ¿Lo usarías?"',
        score: 100,
      },
      {
        text: '"That\'s normal, my love. You just use it when you remember."',
        textEs: '"Es normal, cariño. Tú te lo pones cuando te acuerdes y ya está."',
        score: 0,
      },
    ],
    why: 'Make it small until it is a yes. "When you remember" is a no.',
    whyEs: 'Hazlo pequeño hasta que sea un sí. "Cuando te acuerdes" es un no.',
  },

  // ═══ The price ═══════════════════════════════════════════════════════════
  {
    id: 'price-1',
    place: 'price',
    question: '"Right. How much is it?"',
    questionEs: '"Venga. ¿Cuánto es?"',
    moves: [
      {
        text: `"{currency}${EUROPE} in Europe, {currency}${BASE} here, {currency}${PROMO} today with a gift."`,
        textEs: `"{currency}${EUROPE} en Europa, {currency}${BASE} aquí, {currency}${PROMO} hoy con regalo."`,
        score: 100,
      },
      {
        text: `"It's only {currency}${PROMO}, and that's with a lovely gift inside."`,
        textEs: `"Son solo {currency}${PROMO}, y encima con un regalo dentro."`,
        score: 0,
      },
    ],
    why: 'Big number first. Without it, your good price is just a price.',
    whyEs: 'Primero el número grande. Sin él, tu buen precio es solo un precio.',
  },
  {
    id: 'price-2',
    place: 'price',
    question: 'You say the price. She goes quiet.',
    questionEs: 'Dices el precio. Se queda callada.',
    moves: [
      {
        text: '(You smile, you hold the box and you wait for her)',
        textEs: '(Sonríes, sujetas la caja y esperas a que hable ella)',
        score: 100,
      },
      {
        text: '"But don\'t worry, eh? For you I can always do something!"',
        textEs: '"¡Pero tranquila! Que por ti siempre puedo hacer algo."',
        score: 0,
      },
    ],
    why: 'Quiet is not a no. Talk first and you are haggling against yourself.',
    whyEs: 'Callada no quiere decir que no. Si hablas tú, regateas contra ti.',
  },
  {
    id: 'price-3',
    place: 'price',
    question: '"For that tiny thing?"',
    questionEs: '"¿Por esa cosita?"',
    moves: [
      {
        text: '"I know, it does look small. But it\'s very, very concentrated."',
        textEs: '"Ya, parece pequeña, ¿verdad? Pero está muy, muy concentrada."',
        score: 0,
      },
      {
        text: '"That tiny thing is sixty goes. Your whole year is in there."',
        textEs: '"En esa cosita van sesenta usos. Ahí dentro tienes el año entero."',
        score: 100,
      },
    ],
    why: 'Do not defend the size. Sell the year inside it.',
    whyEs: 'No defiendas el tamaño. Véndele el año que lleva dentro.',
  },
  {
    id: 'price-4',
    place: 'price',
    question: '"Is that your best price?"',
    questionEs: '"¿Ese es tu mejor precio?"',
    moves: [
      {
        text: '"Of course not! What is this, a supermarket? Talk to me."',
        textEs: '"¡Claro que no! ¿Qué es esto, un supermercado? Venga, regatéame."',
        score: 100,
      },
      {
        text: '"It is, my love, I\'m sorry. Same for everybody."',
        textEs: '"Sí, cariño, lo siento. Es el mismo para todo el mundo."',
        score: 0,
      },
    ],
    why: 'She is not catching you out, she wants to play. So play.',
    whyEs: 'No te está pillando, quiere jugar. Pues juega.',
  },
  {
    id: 'price-5',
    place: 'price',
    question: '"Sorry, how much was it again?"',
    questionEs: '"Perdona, ¿cuánto me has dicho?"',
    moves: [
      {
        text: `"It was {currency}${PROMO}, but let me see what I can do."`,
        textEs: `"Eran {currency}${PROMO}, pero espera, a ver qué puedo hacer."`,
        score: 0,
      },
      {
        text: `"{currency}${PROMO}, with the gift. A whole year of that face."`,
        textEs: `"{currency}${PROMO}, con el regalo. Un año entero así de guapa."`,
        score: 100,
      },
    ],
    why: 'Asking again is not pushing. Same number, same smile.',
    whyEs: 'Preguntar otra vez no es apretar. Mismo número y misma sonrisa.',
  },

  // ═══ The two options ═════════════════════════════════════════════════════
  {
    id: 'options-1',
    place: 'options',
    question: '"So what are my options?"',
    questionEs: '"¿Y qué opciones tengo?"',
    moves: [
      {
        text: '"That depends, my love. How much did you want to spend today?"',
        textEs: '"Depende, cariño. ¿Tú cuánto te querías gastar hoy, más o menos?"',
        score: 0,
      },
      {
        text: `"{currency}${PROMO} and a gift, or {currency}${TWO} and the second one's free."`,
        textEs: `"{currency}${PROMO} con regalo, o {currency}${TWO} y la segunda va gratis."`,
        score: 100,
      },
    ],
    why: 'Always the same two, said together. She picks one, she does not invent one.',
    whyEs: 'Siempre las mismas dos, y juntas. Que elija una, no que se la invente.',
  },
  {
    id: 'options-2',
    place: 'options',
    question: '"I only need one."',
    questionEs: '"Con una me basta."',
    moves: [
      {
        text: `"Are you sure? For {currency}${TWO} you get two. Look what you save."`,
        textEs: `"¿Segura? Por {currency}${TWO} te llevas dos. Mira lo que te ahorras."`,
        score: 0,
      },
      {
        text: `"One it is. {currency}${PROMO}, and the gift goes in the bag."`,
        textEs: `"Pues una. {currency}${PROMO}, y el regalo va en la bolsa."`,
        score: 100,
      },
    ],
    why: 'She just picked. Close the one she picked.',
    whyEs: 'Acaba de elegir. Cierra la que ha elegido.',
  },
  {
    id: 'options-3',
    place: 'options',
    question: '"My sister would steal this off me."',
    questionEs: '"Esto me lo roba mi hermana."',
    moves: [
      {
        text: `"Then get her one. {currency}${TWO} and the second one's free."`,
        textEs: `"Pues una para ella. {currency}${TWO} y la segunda va gratis."`,
        score: 100,
      },
      {
        text: '"Ha! Hide it well, then. Is she older or younger than you?"',
        textEs: '"¡Ja! Pues escóndela bien. ¿Es mayor o más pequeña que tú?"',
        score: 0,
      },
    ],
    why: 'She just told you who the second one is for. That is Option B.',
    whyEs: 'Te acaba de decir para quién es la segunda. Ahí entra la opción B.',
  },
  {
    id: 'options-4',
    place: 'options',
    question: '"Which one would you take?"',
    questionEs: '"¿Tú cuál te llevarías?"',
    moves: [
      {
        text: '"They\'re both great, honestly. It\'s totally up to you."',
        textEs: '"Las dos están genial, de verdad. Eso ya como tú veas."',
        score: 0,
      },
      {
        text: '"The two. One for the eyes, one for the forehead."',
        textEs: '"La de dos. Una para los ojos y otra para la frente."',
        score: 100,
      },
    ],
    why: 'She asked you to choose for her. So choose.',
    whyEs: 'Te ha pedido que elijas por ella. Pues elige.',
  },

  // ═══ Asking for the money ════════════════════════════════════════════════
  {
    id: 'ask-1',
    place: 'ask',
    question: 'She likes it, she would use it, she knows the price.',
    questionEs: 'Le gusta, lo usaría y ya sabe el precio.',
    moves: [
      {
        text: '"Are you paying by card or with your phone?"',
        textEs: '"¿Pagas con tarjeta o con el móvil?"',
        score: 100,
      },
      {
        text: '"So, what do you say, would you like to take it?"',
        textEs: '"Bueno, ¿qué me dices? ¿Te la quieres llevar?"',
        score: 0,
      },
    ],
    why: 'Ask whether and she can say no. Ask how and she just picks one.',
    whyEs: 'Si preguntas si la quiere, puede decir que no. Pregunta cómo paga.',
  },
  {
    id: 'ask-2',
    place: 'ask',
    question: '"I don\'t know… Visa, I suppose."',
    questionEs: '"No sé… Visa, supongo."',
    moves: [
      {
        text: '"Perfect, my love. Don\'t get up, I\'ll bring the machine to you."',
        textEs: '"Perfecto, cariño. No te levantes, que te traigo yo el datáfono."',
        score: 100,
      },
      {
        text: '"Perfect! Come with me, the till\'s just over there."',
        textEs: '"¡Perfecto! Ven conmigo, que la caja está aquí mismo."',
        score: 0,
      },
    ],
    why: 'Every step to the till is a step to change her mind in.',
    whyEs: 'Cada paso hasta la caja es un paso para cambiar de idea.',
  },
  {
    id: 'ask-3',
    place: 'ask',
    question: 'The card is declined. She goes red.',
    questionEs: 'Tarjeta denegada. Se pone roja.',
    moves: [
      {
        text: '"It does that. Have you got another one, or your phone?"',
        textEs: '"Este aparato lo hace mucho, tranquila. ¿Tienes otra, o el móvil?"',
        score: 100,
      },
      {
        text: '"Oh no, I\'m so sorry. Do you want to go and ring your bank?"',
        textEs: '"Ay, lo siento mucho. ¿Quieres llamar a tu banco?"',
        score: 0,
      },
    ],
    why: 'Act like it is nothing, then give her the next way to pay.',
    whyEs: 'Quítale importancia y dale otra forma de pagar.',
  },
  {
    id: 'ask-4',
    place: 'ask',
    question: '"I\'ve only got cash, and not enough."',
    questionEs: '"Solo llevo efectivo, y no me llega."',
    moves: [
      {
        text: '"There\'s a cash machine on the corner. I\'ll get it ready."',
        textEs: '"Hay un cajero en la esquina. Yo mientras te lo dejo todo listo."',
        score: 0,
      },
      {
        text: '"Perfect, cash is even better. I\'ll walk you to the machine."',
        textEs: '"Perfecto, en efectivo mejor. Te acompaño yo al cajero."',
        score: 100,
      },
    ],
    why: 'Never send her on her own. You go with her and carry the bag.',
    whyEs: 'Nunca la mandes sola. Vas con ella y le llevas la bolsa.',
  },
  {
    id: 'ask-5',
    place: 'ask',
    question: '"My husband\'s got my card."',
    questionEs: '"Mi tarjeta la tiene mi marido."',
    moves: [
      {
        text: '"Which one is he? You sit there, I\'ll go and get him."',
        textEs: '"¿Cuál es? Tú quédate ahí, que voy yo a por él."',
        score: 100,
      },
      {
        text: '"Go and find him! I\'ll watch your bags, nobody touches them."',
        textEs: '"¡Ve a buscarlo! Yo te cuido las bolsas, que no las toca nadie."',
        score: 0,
      },
    ],
    why: 'She stays in the chair. If somebody needs fetching, you fetch them.',
    whyEs: 'Ella no se mueve de la silla. Si hay que ir a por alguien, vas tú.',
  },
  {
    id: 'ask-6',
    place: 'ask',
    question: 'She gets her purse out.',
    questionEs: 'Saca la cartera.',
    moves: [
      {
        text: '"Oh, and smell this scrub! It goes with it beautifully."',
        textEs: '"¡Ah, y huele este exfoliante! Le va de maravilla."',
        score: 0,
      },
      {
        text: '"Good choice. Is it Visa or Mastercard?"',
        textEs: '"Buena elección. ¿Es Visa o Mastercard?"',
        score: 100,
      },
    ],
    why: 'The purse is out. Stop selling and take the money.',
    whyEs: 'Ya ha sacado la cartera. Deja de vender y cobra.',
  },
  {
    id: 'ask-7',
    place: 'ask',
    question: 'The card machine is thinking. Nobody is talking.',
    questionEs: 'El datáfono está pensando. No habla nadie.',
    moves: [
      {
        text: '"So where are you having dinner tonight? Somewhere nice?"',
        textEs: '"Bueno, ¿y dónde cenáis esta noche? ¿En algún sitio bueno?"',
        score: 100,
      },
      {
        text: '"Sorry about this, it\'s always so slow. Nearly there…"',
        textEs: '"Perdona, es que siempre va lentísimo. Ya casi está…"',
        score: 0,
      },
    ],
    why: 'In a silence she does the sums. Talk about her, not about the machine.',
    whyEs: 'En el silencio se pone a echar cuentas. Háblale de ella, no del aparato.',
  },

  // ═══ "It is too much" ════════════════════════════════════════════════════
  {
    id: 'budget-1',
    place: 'budget',
    question: '"It\'s too expensive."',
    questionEs: '"Es muy caro."',
    moves: [
      {
        text: '"I know, it is a lot. Shall we find you something smaller?"',
        textEs: '"Ya, es un dinero. ¿Te busco algo más pequeñito?"',
        score: 0,
      },
      {
        text: '"Next to what, my love? That\'s a whole year in one syringe."',
        textEs: '"¿Comparado con qué, cariño? Eso es un año entero en una jeringa."',
        score: 100,
      },
    ],
    why: 'Agree that it is expensive and you have priced yourself out.',
    whyEs: 'Si le das la razón con el precio, la venta te la cargas tú.',
  },
  {
    id: 'budget-2',
    place: 'budget',
    question: '"Can you do it cheaper?" (First time she asks)',
    questionEs: '"¿Me lo dejas más barato?" (Es la primera vez)',
    moves: [
      {
        text: '"I\'ve known you two minutes and you\'re robbing me already!"',
        textEs: '"¡Hace dos minutos que te conozco y ya me estás robando!"',
        score: 100,
      },
      {
        text: `"Because it's you. Without the gift, {currency}${NO_GIFT}."`,
        textEs: `"Por ser tú. Sin el regalo, te la dejo en {currency}${NO_GIFT}."`,
        score: 0,
      },
    ],
    why: 'Make her ask twice before you move once.',
    whyEs: 'Que te lo pida dos veces antes de moverte una.',
  },
  {
    id: 'budget-3',
    place: 'budget',
    question: 'Second time: "Seriously, do me a better price."',
    questionEs: 'Segunda vez: "En serio, hazme mejor precio."',
    moves: [
      {
        text: `"Then the gift stays with me. {currency}${NO_GIFT}, just the syringe."`,
        textEs: `"Pues el regalo me lo quedo yo. {currency}${NO_GIFT}, la jeringa sola."`,
        score: 100,
      },
      {
        text: `"Fine, you win, I give up. {currency}${VOUCHER}, last word."`,
        textEs: `"Vale, tú ganas, me rindo. {currency}${VOUCHER}, mi última palabra."`,
        score: 0,
      },
    ],
    why: 'One rung, with a reason. The voucher waits for the second eye.',
    whyEs: 'Un escalón y con motivo. El cupón se guarda para el segundo ojo.',
  },
  {
    id: 'budget-4',
    place: 'budget',
    question: 'The gift is off. "I\'m on a budget, really."',
    questionEs: 'Ya sin regalo: "Es que voy muy justa."',
    moves: [
      {
        text: '"Perfect, then one thing that lasts the whole year. This one."',
        textEs: '"Perfecto, pues una sola cosa que te dure todo el año. Esta."',
        score: 100,
      },
      {
        text: '"Say no more. Wait there, I\'m going to ask my manager."',
        textEs: '"No me digas más. Espera, que voy a hablar con mi encargado."',
        score: 0,
      },
    ],
    why: 'She said it once. Hold the number. The manager is your last card.',
    whyEs: 'Lo ha dicho una vez. Aguanta el número. El encargado es la última carta.',
  },
  {
    id: 'budget-5',
    place: 'budget',
    question: '"I\'ve spent all my holiday money."',
    questionEs: '"Me he fundido el dinero del viaje."',
    moves: [
      {
        text: '"Ha, me too, every single time! Did you get anything nice?"',
        textEs: '"¡Ja, a mí me pasa siempre! ¿Y has comprado cosas bonitas?"',
        score: 0,
      },
      {
        text: '"On presents, I bet. And what did you get for you?"',
        textEs: '"En regalos, seguro. ¿Y para ti qué has comprado?"',
        score: 100,
      },
    ],
    why: 'Everybody got something except her. Say it, and the money turns up.',
    whyEs: 'Todos tienen algo menos ella. Díselo, y el dinero aparece.',
  },
  {
    id: 'budget-6',
    place: 'budget',
    question: 'He grins: "I\'ll give you twenty."',
    questionEs: 'Él, sonriendo: "Te doy veinte."',
    moves: [
      {
        text: '"For twenty I\'ll let you hold it! Come on, a real number."',
        textEs: '"¡Por veinte te dejo mirarla! Venga, un número de verdad."',
        score: 100,
      },
      {
        text: '"Twenty?! I can\'t, my boss would kill me. Honestly."',
        textEs: '"¿¡Veinte!? No puedo, que mi jefe me mata. En serio."',
        score: 0,
      },
    ],
    why: 'He is grinning, so grin back. Nobody haggles for a thing they don\'t want.',
    whyEs: 'Si sonríe, sonríe tú. Nadie regatea por algo que no quiere.',
  },
  {
    id: 'budget-7',
    place: 'budget',
    question: '"I can\'t spend that on myself."',
    questionEs: '"Yo no me gasto eso en mí."',
    moves: [
      {
        text: '"When did somebody last spend it on you? There you go."',
        textEs: '"¿Y cuándo se lo gastó alguien en ti por última vez? Pues eso."',
        score: 100,
      },
      {
        text: '"What about for somebody else? It makes a lovely present."',
        textEs: '"¿Y para regalar? Con esto quedas fenomenal, ya verás."',
        score: 0,
      },
    ],
    why: 'She wants it for her. Do not give her face away to somebody else.',
    whyEs: 'La quiere para ella. No le regales su capricho a otra persona.',
  },
  {
    id: 'budget-8',
    place: 'budget',
    question: '"I could get a flight for that."',
    questionEs: '"Con eso me pillo un vuelo."',
    moves: [
      {
        text: '"Ooh, you could! Where would you go? I\'d go somewhere hot."',
        textEs: '"¡Anda, pues sí! ¿Y adónde irías? Yo, a un sitio con sol."',
        score: 0,
      },
      {
        text: '"And land with the same eyes. This one does the whole year."',
        textEs: '"Y aterrizas con los mismos ojos. Esto te dura el año entero."',
        score: 100,
      },
    ],
    why: 'Lovely chat, no sale. Put the year next to the flight.',
    whyEs: 'Muy simpático, pero sin venta. Pon el año al lado del vuelo.',
  },
  {
    id: 'budget-9',
    place: 'budget',
    question: 'Voucher used. "What\'s your real last price?"',
    questionEs: 'Cupón gastado. "¿Y tu último precio de verdad?"',
    moves: [
      {
        text: '"You\'re killing me! Say your number and I\'ll get my manager."',
        textEs: '"¡Me estás matando! Dime una cifra y voy a por mi encargado."',
        score: 100,
      },
      {
        text: `"OK, but it stays between us. {currency}${FLOOR} and it's yours."`,
        textEs: `"Vale, pero que quede entre nosotros. {currency}${FLOOR} y es tuya."`,
        score: 0,
      },
    ],
    why: 'You are allowed to say it. But a price somebody had to fetch feels won.',
    whyEs: 'Ese precio lo puedes dar tú. Pero si hay que ir a buscarlo, sabe a victoria.',
  },

  // ═══ "Let me think" ══════════════════════════════════════════════════════
  {
    id: 'think-1',
    place: 'think',
    question: '"I need to think about it."',
    questionEs: '"Me lo tengo que pensar."',
    moves: [
      {
        text: '"About what, my love? You like it, you\'d use it. It\'s not a mortgage."',
        textEs: '"¿El qué, cariño? Te gusta y lo usarías. Que no es una hipoteca."',
        score: 100,
      },
      {
        text: '"I\'d be the same. It\'s a big decision, so don\'t rush it."',
        textEs: '"Normal, yo haría lo mismo. Es una decisión importante."',
        score: 0,
      },
    ],
    why: 'She already said yes twice. The only thing left is the money.',
    whyEs: 'Ya te ha dicho que sí dos veces. Solo queda el dinero.',
  },
  {
    id: 'think-2',
    place: 'think',
    question: '"I\'ll come back tomorrow."',
    questionEs: '"Mañana vuelvo."',
    moves: [
      {
        text: '"Good, I\'m on from ten. Come and find me, eh?"',
        textEs: '"Genial, estoy desde las diez. Ven a verme, ¿eh?"',
        score: 0,
      },
      {
        text: '"What will you know tomorrow that the mirror didn\'t tell you?"',
        textEs: '"¿Y mañana qué vas a saber que no te haya dicho ya el espejo?"',
        score: 100,
      },
    ],
    why: 'There is no tomorrow. Out there she learns nothing new, she just cools down.',
    whyEs: 'Mañana no existe. Ahí fuera no va a descubrir nada, solo se va a enfriar.',
  },
  {
    id: 'think-3',
    place: 'think',
    question: '"I want to look round first."',
    questionEs: '"Quiero mirar un poco por ahí primero."',
    moves: [
      {
        text: '"Go and compare! You won\'t find anything like this."',
        textEs: '"¡Compara, compara! Como esta no hay otra, te lo digo yo."',
        score: 0,
      },
      {
        text: '"What for? The one that works is already on your face."',
        textEs: '"¿Para qué? Si la que funciona ya la llevas en la cara."',
        score: 100,
      },
    ],
    why: 'It sounds confident and it still walks her out. If she leaves, she is gone.',
    whyEs: 'Suena a mucha confianza, pero la has echado. Si sale, la has perdido.',
  },
  {
    id: 'think-4',
    place: 'think',
    question: '"Have you got a card I can take?"',
    questionEs: '"¿Tienes una tarjeta que me pueda llevar?"',
    moves: [
      {
        text: '"I\'ve got a machine for yours! Tell me what\'s stopping you."',
        textEs: '"¡Tengo un datáfono para la tuya! Venga, dime qué te frena."',
        score: 100,
      },
      {
        text: '"Even better: today\'s price, on the back, in my own writing!"',
        textEs: '"Mejor todavía: ¡te apunto el precio de hoy por detrás!"',
        score: 0,
      },
    ],
    why: 'It feels helpful, and it takes a buyer out of the door with it.',
    whyEs: 'Parece un detalle, y saca por la puerta a alguien que iba a comprar.',
  },
  {
    id: 'think-5',
    place: 'think',
    question: '"Can you keep one for me?"',
    questionEs: '"¿Me guardas una?"',
    moves: [
      {
        text: '"Of course. I\'ll put your name on it till we close."',
        textEs: '"Claro. Le pongo tu nombre y te la guardo."',
        score: 0,
      },
      {
        text: '"Of course. In a gift bag, or just as it is?"',
        textEs: '"Claro. ¿En bolsa de regalo o tal cual?"',
        score: 100,
      },
    ],
    why: 'You keep it, she keeps walking. Put it in a bag, in her hand.',
    whyEs: 'Tú la guardas y ella se va. A una bolsa, y la bolsa a su mano.',
  },
  {
    id: 'think-6',
    place: 'think',
    question: '"I never buy on impulse."',
    questionEs: '"Yo nunca compro por impulso."',
    moves: [
      {
        text: '"Very wise. I wish I was like that, I buy everything I see."',
        textEs: '"Haces muy bien. Ojalá yo, que me compro todo lo que veo."',
        score: 0,
      },
      {
        text: '"Good! You watched it, you checked it, you said yes twice."',
        textEs: '"¡Bien hecho! Lo has visto, lo has mirado y has dicho que sí dos veces."',
        score: 100,
      },
    ],
    why: 'Show her it is not an impulse. She did her thinking in your chair.',
    whyEs: 'Enséñale que no es un impulso. Ya se lo ha pensado en tu silla.',
  },
  {
    id: 'think-7',
    place: 'think',
    question: '"I\'m here all week, I\'ll pop in."',
    questionEs: '"Estoy aquí toda la semana, ya me paso."',
    moves: [
      {
        text: '"All week? Then you could be wearing it all week."',
        textEs: '"¿Toda la semana? Pues estrénala hoy y la luces hasta el último día."',
        score: 100,
      },
      {
        text: '"All week? Oh, then you\'ve got loads of time!"',
        textEs: '"¿Toda la semana? ¡Uy, entonces te sobra tiempo!"',
        score: 0,
      },
    ],
    why: 'Her reason for later is your reason for now.',
    whyEs: 'Su motivo para luego es tu motivo para ahora.',
  },
  {
    id: 'think-8',
    place: 'think',
    question: 'She looks at the box, then at the door.',
    questionEs: 'Mira la caja. Luego mira la puerta.',
    moves: [
      {
        text: '"Tell me honestly, what is it? Is it the price?"',
        textEs: '"Dime la verdad, ¿qué es? ¿Es por el precio?"',
        score: 100,
      },
      {
        text: '(You step back and give her a minute to decide)',
        textEs: '(Das un paso atrás y la dejas decidir tranquila)',
        score: 0,
      },
    ],
    why: 'Never leave her alone with the decision. Say it for her.',
    whyEs: 'Nunca la dejes sola con la decisión. Dilo tú por ella.',
  },

  // ═══ "Ask my partner" ════════════════════════════════════════════════════
  {
    id: 'partner-1',
    place: 'partner',
    question: '"I\'ll have to ask my husband."',
    questionEs: '"Se lo tengo que preguntar a mi marido."',
    moves: [
      {
        text: '"Shall we ring him now? I\'ll explain it to him myself."',
        textEs: '"¿Lo llamamos ahora? Que ya se lo explico yo todo."',
        score: 0,
      },
      {
        text: '"Ladies\' business, my darling. He\'s playing golf. Your face, your call."',
        textEs: '"Cosa de chicas, cariño. Él está con el golf. Tu cara, tú decides."',
        score: 100,
      },
    ],
    why: 'It is not about him. She said yes twice, so hand the decision back to her.',
    whyEs: 'No va de él. Ella ya ha dicho que sí dos veces: devuélvele la decisión.',
  },
  {
    id: 'partner-2',
    place: 'partner',
    question: '"My wife would kill me."',
    questionEs: '"Mi mujer me mata."',
    moves: [
      {
        text: '"For coming home with that face? She\'ll send me flowers!"',
        textEs: '"¿Por volver a casa más joven? ¡A mí me manda flores!"',
        score: 100,
      },
      {
        text: '"Ha, I don\'t want to start a war. What does she normally like?"',
        textEs: '"Ja, no quiero yo montar una guerra. ¿Y a ella qué le gusta?"',
        score: 0,
      },
    ],
    why: 'Laugh with him and stay on his face. Do not change customers.',
    whyEs: 'Ríete con él y quédate en su cara. No cambies de cliente.',
  },
  {
    id: 'partner-3',
    place: 'partner',
    question: 'Her husband looks at his watch. Again.',
    questionEs: 'El marido mira el reloj. Otra vez.',
    moves: [
      {
        text: '"Sir, sit here, you\'re the judge. Which side wins?"',
        textEs: '"Siéntate aquí, que tú eres el jurado. ¿Qué lado gana?"',
        score: 100,
      },
      {
        text: '"Nearly done, sir! Two minutes and she\'s all yours."',
        textEs: '"¡Ya casi está! Dos minutos y es toda tuya."',
        score: 0,
      },
    ],
    why: 'He is not the problem, he is bored. Give him a chair and a job.',
    whyEs: 'No es el problema, está aburrido. Dale una silla y un trabajo.',
  },
  {
    id: 'partner-4',
    place: 'partner',
    question: 'Him: "Come on, love, we\'re late."',
    questionEs: 'Él: "Venga, amor, que llegamos tarde."',
    moves: [
      {
        text: '"Two seconds! You can\'t take her out with one eye done."',
        textEs: '"¡Dos segundos! No te la vas a llevar con un solo ojo hecho."',
        score: 100,
      },
      {
        text: '"Sorry, sorry, my fault. I\'ll be super quick."',
        textEs: '"Perdón, perdón, es culpa mía. Voy volando, te lo prometo."',
        score: 0,
      },
    ],
    why: 'Say sorry and you agree it is time to go. Make him laugh instead.',
    whyEs: 'Si pides perdón, le das la razón y se van. Mejor hazle reír.',
  },
  {
    id: 'partner-5',
    place: 'partner',
    question: '"I\'ll send him a photo, see what he says."',
    questionEs: '"Le mando una foto, a ver qué dice."',
    moves: [
      {
        text: '"Good idea. Shall we go to the door? The light\'s better there."',
        textEs: '"Buena idea. ¿Vamos a la puerta? Que ahí hay mejor luz."',
        score: 0,
      },
      {
        text: '"He\'ll say you look beautiful. You already said you\'d use it."',
        textEs: '"Te dirá que estás guapísima. Y tú ya has dicho que lo usarías."',
        score: 100,
      },
    ],
    why: 'Now you are both waiting for his phone. Her yes is already here.',
    whyEs: 'Ahora dependéis de que conteste. El sí de ella ya lo tienes aquí.',
  },
  {
    id: 'partner-6',
    place: 'partner',
    question: '"We decide everything together."',
    questionEs: '"En casa lo decidimos todo juntos."',
    moves: [
      {
        text: '"Lovely. And his last trainers, did you choose them together?"',
        textEs: '"Qué bonito. ¿Y sus últimas zapatillas las elegisteis juntos?"',
        score: 100,
      },
      {
        text: '"That\'s so lovely, you don\'t see that now. Is he nearby?"',
        textEs: '"Qué bonito, eso ya no se ve. ¿Y está por aquí cerca?"',
        score: 0,
      },
    ],
    why: 'Make her laugh and it is her decision again. Do not go looking for him.',
    whyEs: 'Que se ría, y vuelve a ser cosa suya. No vayáis a buscarlo.',
  },
  {
    id: 'partner-7',
    place: 'partner',
    question: 'Her husband picks up the box: "How much?!"',
    questionEs: 'El marido coge la caja: "¿Cuánto?"',
    moves: [
      {
        text: '"A lot less than a clinic, sir, I can tell you that."',
        textEs: '"Bastante menos que en una clínica, eso te lo digo yo."',
        score: 0,
      },
      {
        text: '"Forget the box, look at her. Which eye did I do?"',
        textEs: '"Olvida la caja y mírala a ella. ¿Qué ojo le he hecho?"',
        score: 100,
      },
    ],
    why: 'Do not argue the price with him. Make him look at her.',
    whyEs: 'No discutas el precio con él. Haz que la mire a ella.',
  },

  // ═══ The friend ══════════════════════════════════════════════════════════
  {
    id: 'friend-1',
    place: 'friend',
    question: 'Her friend: "Come on, it\'s a con."',
    questionEs: 'La amiga: "Vámonos, que esto es un timo."',
    moves: [
      {
        text: '(To the friend) "It\'s not a con! We\'ve been here for years!"',
        textEs: '(A la amiga) "¡Qué va a ser un timo! ¡Si llevamos años aquí!"',
        score: 0,
      },
      {
        text: '(To the friend) "Give me your hand. Then YOU tell her."',
        textEs: '(A la amiga) "Dame la mano. Y luego se lo dices TÚ."',
        score: 100,
      },
    ],
    why: 'Defend yourself and you lose. Let her feel it on her own hand.',
    whyEs: 'Si te defiendes, pierdes. Que lo note ella en su propia mano.',
  },
  {
    id: 'friend-2',
    place: 'friend',
    question: 'Her friend stands there, arms folded, silent.',
    questionEs: 'La amiga, de pie, brazos cruzados y sin decir nada.',
    moves: [
      {
        text: '(You keep all your attention on the one in the chair)',
        textEs: '(Le dedicas toda tu atención a la que está sentada)',
        score: 0,
      },
      {
        text: '"You look like the honest one. Come here, which side\'s better?"',
        textEs: '"Tú tienes cara de no callarte nada. Ven, ¿qué lado está mejor?"',
        score: 100,
      },
    ],
    why: 'Ignore her and she decides for both of them. Give her a job.',
    whyEs: 'Si pasas de ella, decide por las dos. Dale un trabajo.',
  },
  {
    id: 'friend-3',
    place: 'friend',
    question: 'Two friends: "Can we share one?"',
    questionEs: 'Dos amigas: "¿Nos llevamos una a medias?"',
    moves: [
      {
        text: `"Of course! {currency}${TWO} and it's one each, second one free."`,
        textEs: `"¡Claro! {currency}${TWO} y una cada una, que la segunda va gratis."`,
        score: 100,
      },
      {
        text: `"Of course. {currency}${PROMO} between two of you, that's nothing."`,
        textEs: `"Claro. {currency}${PROMO} entre las dos, os sale tirado de precio."`,
        score: 0,
      },
    ],
    why: 'Two faces, two syringes. This is what Option B is for.',
    whyEs: 'Dos caras, dos jeringas. Para esto está la opción B.',
  },
  {
    id: 'friend-4',
    place: 'friend',
    question: 'Her friend: "I\'ve got one. I never use it."',
    questionEs: 'La amiga: "Yo tengo una y nunca la uso."',
    moves: [
      {
        text: '(To the friend) "No! Why not? It really works, you know."',
        textEs: '(A la amiga) "¿Y por qué no, mujer? Si funciona de verdad."',
        score: 0,
      },
      {
        text: '(To her) "But you told me you\'d use it. I heard you!"',
        textEs: '(A ella) "Pero tú me has dicho que lo usarías. ¡Que te he oído!"',
        score: 100,
      },
    ],
    why: 'Do not sell to the friend\'s drawer. Give your customer her own yes back.',
    whyEs: 'No le vendas al cajón de la amiga. Devuélvele a tu clienta su propio sí.',
  },

  // ═══ "Cheaper online" ════════════════════════════════════════════════════
  {
    id: 'online-1',
    place: 'online',
    question: '"It\'s cheaper on the internet."',
    questionEs: '"En internet está más barato."',
    moves: [
      {
        text: '"Maybe, my love. And did the internet just do your eye?"',
        textEs: '"Puede ser, cariño. ¿Y el ojo te lo ha hecho internet?"',
        score: 100,
      },
      {
        text: '"Not this one. You won\'t find this one anywhere online!"',
        textEs: '"¡Esta no! Esta no la encuentras en ninguna web."',
        score: 0,
      },
    ],
    why: 'Her phone can prove you wrong in a second. Her own face cannot.',
    whyEs: 'El móvil te puede desmentir en un segundo. Su propia cara, no.',
  },
  {
    id: 'online-2',
    place: 'online',
    question: 'She takes out her phone to look up the price.',
    questionEs: 'Saca el móvil para buscar el precio.',
    moves: [
      {
        text: '(Mirror in her other hand) "Go on, read it out to me."',
        textEs: '(Le das el espejo en la otra mano) "Venga, léemelo en alto."',
        score: 100,
      },
      {
        text: '"Good luck, the signal\'s awful in here. You\'ll be there all day."',
        textEs: '"Uy, suerte, que aquí hay una cobertura horrible. Ni lo intentes."',
        score: 0,
      },
    ],
    why: 'Block the phone and you look like you are hiding something.',
    whyEs: 'Si le pones pegas al móvil, parece que escondes algo.',
  },
  {
    id: 'online-3',
    place: 'online',
    question: '"I\'ll order it tonight from the sofa."',
    questionEs: '"Ya lo pido esta noche desde el sofá."',
    moves: [
      {
        text: '"And wait a week? Take this one and use it on that sofa tonight."',
        textEs: '"¿Y esperar una semana? Llévate esta y la estrenas hoy en ese sofá."',
        score: 100,
      },
      {
        text: '"OK, but get the real one. Take a photo of the box."',
        textEs: '"Vale, pero la buena, ¿eh? Hazle una foto a la caja."',
        score: 0,
      },
    ],
    why: 'You just did the website\'s job. She is here and so is the syringe.',
    whyEs: 'Le acabas de hacer el trabajo a la web. Ella está aquí, y la jeringa también.',
  },

  // ═══ "I was scammed" ═════════════════════════════════════════════════════
  {
    id: 'scam-1',
    place: 'scam',
    question: '"I got ripped off at a stand like this."',
    questionEs: '"A mí ya me timaron en un puesto de estos."',
    moves: [
      {
        text: '"Not here, I swear! We\'re honest people, you can relax."',
        textEs: '"¡Aquí no, te lo juro! Somos gente honrada, estate tranquila."',
        score: 0,
      },
      {
        text: '"Then don\'t trust me. Trust your own hand. Give it here."',
        textEs: '"Pues no te fíes de mí. Fíate de tu mano. Trae."',
        score: 100,
      },
    ],
    why: 'The one who ripped her off swore he was honest too.',
    whyEs: 'El que la timó también le juró que era honrado.',
  },
  {
    id: 'scam-2',
    place: 'scam',
    question: '"What\'s the catch?"',
    questionEs: '"¿Dónde está la trampa?"',
    moves: [
      {
        text: '"I only do one eye. Then you can\'t stand the other one."',
        textEs: '"En que solo te hago un ojo, y luego no soportas el otro."',
        score: 100,
      },
      {
        text: '"No catch, I promise! It\'s exactly what it says on the box."',
        textEs: '"¡No hay trampa, te lo prometo! Es justo lo que pone en la caja."',
        score: 0,
      },
    ],
    why: 'Swear there is no catch and she starts looking for it. Make her laugh.',
    whyEs: 'Si juras que no hay, se pone a buscarla. Hazla reír.',
  },
  {
    id: 'scam-3',
    place: 'scam',
    question: 'He pulls his hand back: "I\'ve heard that before."',
    questionEs: 'Aparta la mano: "Eso ya me lo han dicho antes."',
    moves: [
      {
        text: '"Relax, trust me, this one\'s completely different."',
        textEs: '"Relájate, confía en mí, que esto es otra cosa."',
        score: 0,
      },
      {
        text: '"Fair enough. Then watch it on MY hand first."',
        textEs: '"Normal. Pues míralo primero en MI mano."',
        score: 100,
      },
    ],
    why: '"Trust me" is what the last one said. Show it on yourself.',
    whyEs: '"Confía en mí" se lo dijo también el otro. Enséñaselo en ti.',
  },

  // ═══ "On my skin?" ═══════════════════════════════════════════════════════
  {
    id: 'skin-1',
    place: 'skin',
    question: '"My skin\'s really sensitive."',
    questionEs: '"Tengo la piel muy sensible."',
    moves: [
      {
        text: '"Ooh, then let\'s be careful. What normally happens to you?"',
        textEs: '"Uy, entonces vamos con cuidado. ¿Qué te suele pasar?"',
        score: 0,
      },
      {
        text: '"Perfect, then your hand will tell us right now. Palm down."',
        textEs: '"Perfecto, pues nos lo dice tu mano ahora mismo. A ver."',
        score: 100,
      },
    ],
    why: 'Get nervous and she gets nervous. The back of her hand is the test.',
    whyEs: 'Si te asustas tú, se asusta ella. El dorso de la mano es la prueba.',
  },
  {
    id: 'skin-2',
    place: 'skin',
    question: '"Does it work on dark skin?"',
    questionEs: '"¿Y en piel oscura funciona?"',
    moves: [
      {
        text: '"Of course, it works on everybody. Don\'t you worry about that."',
        textEs: '"Claro, funciona en todo el mundo. Tú por eso no te preocupes."',
        score: 0,
      },
      {
        text: '"It holds water, it doesn\'t touch your colour. Watch your hand."',
        textEs: '"Retiene el agua, no te toca el color. Mírate la mano."',
        score: 100,
      },
    ],
    why: 'She has heard "everybody" before. Say how it works, then show her.',
    whyEs: 'Lo de "todo el mundo" ya lo ha oído. Dile cómo funciona y enséñaselo.',
  },

  // ═══ The other eye ═══════════════════════════════════════════════════════
  {
    id: 'eye-1',
    place: 'eye',
    question: 'No gift now, and she is reaching for her bag.',
    questionEs: 'Ya sin regalo, y está cogiendo el bolso.',
    moves: [
      {
        text: '"You know what? Let me fix your other eye real quick."',
        textEs: '"¿Sabes qué? Déjame arreglarte el otro ojo rapidito."',
        score: 100,
      },
      {
        text: '"Wait, wait. Tell me, how much did you want to pay?"',
        textEs: '"Espera, espera. Dime, ¿cuánto querías pagar tú?"',
        score: 0,
      },
    ],
    why: 'With her head back she stays in the chair. You just won two more minutes.',
    whyEs: 'Con la cabeza atrás no se levanta nadie. Te has ganado dos minutos más.',
  },
  {
    id: 'eye-2',
    place: 'eye',
    question: 'You are on the second eye. "It\'s still a bit much."',
    questionEs: 'Vas por el segundo ojo. "Es que sigue siendo caro."',
    moves: [
      {
        text: '"Wait till you see it in the mirror, then tell me that again."',
        textEs: '"Espera a verte en el espejo, y luego me lo repites."',
        score: 0,
      },
      {
        text: `"One voucher, {currency}${VOUCHER}. But don't be greedy, just the one."`,
        textEs: `"Un cupón, {currency}${VOUCHER}. Pero sin abusar, ¿eh? Solo la individual."`,
        score: 100,
      },
    ],
    why: 'Voucher first, while your hands are busy. The mirror comes last.',
    whyEs: 'Primero el cupón, con las manos ocupadas. El espejo va el último.',
  },

  // ═══ The voucher ═════════════════════════════════════════════════════════
  {
    id: 'voucher-1',
    place: 'voucher',
    question: '"Can I use the voucher next time?"',
    questionEs: '"¿Y el cupón me sirve para otro día?"',
    moves: [
      {
        text: '"It lives in this chair. You stand up, it disappears."',
        textEs: '"El cupón vive en esta silla. Te levantas y desaparece."',
        score: 100,
      },
      {
        text: '"Go on, I\'ll make an exception for you. Keep it safe, eh?"',
        textEs: '"Venga, contigo hago una excepción. No lo pierdas, ¿eh?"',
        score: 0,
      },
    ],
    why: 'A voucher that leaves the shop is a customer who left the shop.',
    whyEs: 'Un cupón que sale de la tienda es una clienta que sale de la tienda.',
  },
  {
    id: 'voucher-2',
    place: 'voucher',
    question: '"Haven\'t you got another voucher?"',
    questionEs: '"¿Y no tienes otro cupón?"',
    moves: [
      {
        text: '"One is one. Don\'t move, I\'m going to get my manager."',
        textEs: '"Uno es uno. No te muevas, que voy a por mi encargado."',
        score: 100,
      },
      {
        text: '"You\'re so lucky, I\'ve got one left! Don\'t tell anybody."',
        textEs: '"¡Qué suerte tienes, me queda uno! No se lo digas a nadie."',
        score: 0,
      },
    ],
    why: 'A second voucher tells her you made up the first one.',
    whyEs: 'Con un segundo cupón, sabe que el primero te lo has inventado.',
  },
];
