import type { Intensity } from "../api/client";

/**
 * Back to moving, and to being strong: thirty-five sessions to do at home (and a
 * few outside) with a pair of dumbbells and a 12 kg kettlebell, written by
 * hand for someone who has not trained in a long time. Every strength session
 * pushes, pulls, and works legs or hips; a movement is learnt light before it
 * is loaded, and runs and intervals go in between. The dumbbells are set
 * up twice in the whole programme (`mount`), because changing their plates is
 * a chore: what needs more weight uses the kettlebell. Five stretches of
 * seven, from
 * fifteen minutes of waking the body up to thirty-odd of real work; the first and the last share the same test, so
 * the change can be seen in numbers. Completing one logs it in Cuerpo
 * (server/src/services/trainingService.ts, which also decides its intensity).
 *
 * The exercises link to YouTube searches on how each one is done, not to
 * single videos: a search never breaks and always offers several teachers.
 */

/** What has to be at hand. */
export type Gear = "kettlebell" | "mancuernas";

export type Exercise = {
  name: string;
  gear?: Gear;
  /** How much: reps, seconds, a distance. */
  dose: string;
  /** The one thing to keep in mind while doing it. */
  cue: string;
  /** What to search on YouTube to see it done. */
  video: string;
};

export type Block = {
  title: string;
  /** How to go through it: "2 vueltas, 45 s de descanso entre vueltas". */
  how?: string;
  items: Exercise[];
  /** Up to this many and back down: n of the first exercise, twice of the second. */
  ladder?: number;
};

export type Session = {
  n: number;
  title: string;
  minutes: number;
  /** Why this one, in a line: what it is for, said to whoever is doing it. */
  why: string;
  blocks: Block[];
  /** The dumbbells get their plates today: how much. Any other day, as they were. */
  mount?: string;
  /** The two sessions with the test: there is room to note the numbers. */
  test?: boolean;
};

export type Stretch = {
  name: string;
  from: number;
  to: number;
  promise: string;
};

export const STRETCHES: Stretch[] = [
  { name: "Despertar", from: 1, to: 7, promise: "Quince minutos. Que el cuerpo se acuerde de que se mueve, y los primeros pesos, ligeros." },
  { name: "Base", from: 8, to: 14, promise: "Empujar, tirar, sentadilla y cadera: los movimientos de siempre, bien hechos." },
  { name: "Ritmo", from: 15, to: 21, promise: "Entra el corazón: intervalos, el primer trote y el swing. La fuerza sigue." },
  { name: "Fuerza", from: 22, to: 28, promise: "Un poco más de peso y más descanso. Aquí te pones fuerte." },
  { name: "Cima", from: 29, to: 35, promise: "Todo junto, y la misma prueba del primer día para ver hasta dónde has llegado." },
];

/** Mirrors `intensityOf` on the server: the effort grows, and so does the XP. */
export function intensityOf(n: number): Intensity {
  if (n <= 14) return "chispa";
  if (n <= 28) return "impulso";
  return "all_out";
}

export function stretchOf(n: number): Stretch {
  return STRETCHES.find((s) => n >= s.from && n <= s.to) ?? STRETCHES[0];
}

export function videoUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

// ---- The exercises, by name, with their cue and their search ----

const x = (name: string, cue: string, video: string, gear?: Gear) => (dose: string): Exercise => ({ name, dose, cue, video, gear });

const E = {
  marcha: x("Marcha en el sitio", "Brazos sueltos, rodillas a la altura que te salga hoy.", "marcha en el sitio calentamiento"),
  brazos: x("Círculos de brazos", "Grandes y lentos, hacia delante y luego hacia atrás.", "circulos de brazos calentamiento hombros"),
  caderas: x("Círculos de cadera", "Manos en la cintura, como si dibujaras un plato grande.", "circulos de cadera movilidad"),
  gatoVaca: x("Gato-vaca", "A cuatro patas: espalda redonda al soltar el aire, hundida al cogerlo.", "gato vaca ejercicio como hacer"),
  sentadillaSilla: x("Sentadilla a la silla", "Siéntate rozando la silla y levántate empujando con los talones.", "sentadilla a la silla principiantes"),
  sentadilla: x("Sentadilla", "Pie entero apoyado, pecho arriba, rodillas en la dirección de los pies.", "como hacer sentadilla correctamente"),
  flexionPared: x("Flexiones en la pared", "Cuerpo recto como una tabla; baja el pecho hacia la pared.", "flexiones en la pared principiantes"),
  flexionInclinada: x("Flexiones inclinadas", "Manos en la mesa o el sofá. Cuanto más bajo el apoyo, más cuestan.", "flexiones inclinadas principiantes"),
  flexionRodillas: x("Flexiones con rodillas", "De las rodillas a la cabeza, una línea recta. Codos a medio abrir, no en cruz.", "flexiones con rodillas tecnica"),
  flexion: x("Flexiones", "Abdomen apretado, baja hasta casi tocar y empuja el suelo lejos de ti.", "como hacer flexiones correctamente"),
  puente: x("Puente de glúteo", "Tumbado, pies cerca del culo: sube la cadera apretando glúteos, no la espalda.", "puente de gluteo como hacer"),
  puenteUna: x("Puente a una pierna", "La cadera no se ladea: sube recta.", "puente de gluteo a una pierna"),
  planchaRodillas: x("Plancha con rodillas", "Codos bajo los hombros, ombligo hacia dentro.", "plancha con rodillas principiantes"),
  plancha: x("Plancha", "Cuerpo recto, culo ni arriba ni abajo. Respira.", "como hacer plancha abdominal correctamente"),
  planchaLateral: x("Plancha lateral", "Cadera arriba, en línea con hombros y pies. Por cada lado.", "plancha lateral como hacer"),
  birdDog: x("Cuadrupedia alterna (bird dog)", "Brazo y pierna contrarios, despacio, sin que la espalda se mueva.", "bird dog ejercicio tecnica"),
  deadBug: x("Bicho muerto (dead bug)", "Lumbares pegadas al suelo todo el rato.", "dead bug ejercicio abdominal tecnica"),
  zancadaAtras: x("Zancada hacia atrás", "Paso largo atrás, baja la rodilla hacia el suelo, vuelve. Por pierna.", "zancada hacia atras tecnica"),
  zancadaAlterna: x("Zancadas alternas", "Tronco erguido; empuja el suelo con el pie de delante para volver.", "zancadas alternas como hacer"),
  jacksSinSalto: x("Jacks sin salto", "Un pie al lado con los brazos arriba, y al otro lado.", "jumping jacks sin salto bajo impacto"),
  jacks: x("Jumping jacks", "Ligero sobre las puntas de los pies.", "jumping jacks como hacer"),
  skipping: x("Rodillas arriba", "Rodillas a la cadera, brazos acompañando. Sin salto si lo prefieres.", "skipping rodillas arriba ejercicio"),
  escaladores: x("Escaladores", "En plancha alta, lleva las rodillas al pecho por turnos. Cadera baja.", "mountain climbers escaladores tecnica"),
  burpeeSinSalto: x("Burpee sin salto", "Manos al suelo, pies atrás de un paso, vuelve y ponte de pie.", "burpee sin salto principiantes"),
  burpee: x("Burpee", "A tu ritmo: mejor lentos y limpios que rápidos y feos.", "como hacer burpee correctamente"),
  paseo: x("Paseo a buen paso", "Como si llegaras un poco tarde a algo agradable.", "caminar a paso ligero beneficios tecnica"),
  trote: x("Trote suave", "Tan suave que podrías hablar. Si no puedes, camina un minuto.", "como empezar a correr desde cero tecnica"),
  paseoSuave: x("Paseo tranquilo", "Baja el ritmo y deja que la respiración vuelva sola.", "vuelta a la calma caminando"),
  // With weights
  goblet: x("Sentadilla con kettlebell", "La kettlebell pegada al pecho. Baja entre las rodillas, sin caerte hacia delante.", "sentadilla goblet kettlebell tecnica", "kettlebell"),
  pesoMuerto: x("Peso muerto con kettlebell", "Cadera atrás y espalda larga. Empuja el suelo; los brazos solo sujetan.", "peso muerto con kettlebell tecnica principiantes", "kettlebell"),
  swing: x("Swing con kettlebell", "Es un golpe de cadera, no de brazos: la kettlebell flota sola hasta el pecho.", "swing ruso kettlebell tecnica principiantes", "kettlebell"),
  puentePeso: x("Puente con kettlebell", "La kettlebell sobre la cadera, sujeta con las manos. Un segundo arriba apretando.", "puente de gluteo con peso", "kettlebell"),
  maleta: x("Paseo de la maleta", "La kettlebell en una mano y a caminar por casa, sin dejar que te incline.", "paseo del granjero una mano suitcase carry", "kettlebell"),
  remo: x("Remo a una mano", "La otra mano en una silla firme. Lleva el codo hacia la cadera, sin girar el tronco.", "remo con mancuerna a una mano tecnica", "mancuernas"),
  remoPesa: x("Remo con kettlebell", "Como con la mancuerna, pero pesa más: sin girar el tronco para subirla.", "remo con kettlebell a una mano tecnica", "kettlebell"),
  remoDos: x("Remo inclinado", "Cadera atrás y espalda larga; las dos mancuernas hacia la cintura.", "remo inclinado con mancuernas tecnica", "mancuernas"),
  press: x("Press de hombros", "De pie, abdomen y glúteos apretados: que no se arquee la espalda.", "press de hombros con mancuernas de pie tecnica", "mancuernas"),
  pressSuelo: x("Press en el suelo", "Tumbado, codos a medio abrir. Tocan el suelo un instante y empujas.", "floor press con mancuernas tecnica", "mancuernas"),
  rumano: x("Peso muerto rumano", "Rodillas casi quietas, cadera atrás, hasta notar la parte de atrás del muslo.", "peso muerto rumano con mancuernas tecnica", "mancuernas"),
  bulgara: x("Sentadilla búlgara", "El pie de atrás en el sofá. Primera vuelta sin peso; si vas firme, mancuernas.", "sentadilla bulgara con mancuernas tecnica", "mancuernas"),
  curl: x("Curl de bíceps", "Codos quietos junto al cuerpo. Baja más despacio de lo que subes.", "curl de biceps con mancuernas tecnica", "mancuernas"),
  empuje: x("Sentadilla y press", "Con mancuernas ligeras: al subir, aprovecha el impulso para llevarlas arriba.", "thruster con mancuernas tecnica", "mancuernas"),
  isquios: x("Estiramiento de isquios", "Pierna estirada, inclínate desde la cadera sin rebotar.", "estiramiento isquiotibiales de pie"),
  cuadriceps: x("Estiramiento de cuádriceps", "De pie, talón al culo; agárrate a algo.", "estiramiento cuadriceps de pie"),
  pecho: x("Estiramiento de pecho en la pared", "Antebrazo en la pared y gira el cuerpo hacia fuera.", "estiramiento pectoral pared"),
  nino: x("Postura del niño", "Rodillas abiertas, frente al suelo, brazos largos. Suelta el aire.", "postura del niño yoga"),
  respirar: x("Respirar 4-6", "Cuatro segundos cogiendo aire por la nariz, seis soltándolo.", "respiracion 4 6 relajacion"),
};

// ---- Pieces that repeat ----

const warmUp = (big = false): Block => ({
  title: "Calentamiento",
  items: [
    E.marcha(big ? "2 min" : "1 min"),
    E.brazos("30 s"),
    E.caderas("30 s"),
    E.gatoVaca("8 veces"),
    ...(big ? [E.jacksSinSalto("1 min")] : []),
  ],
});

const coolDown = (): Block => ({
  title: "Vuelta a la calma",
  items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.pecho("30 s por lado"), E.nino("1 min"), E.respirar("1 min")],
});

const test = (): Block => ({
  title: "La prueba",
  how: "Apunta los números abajo. Descansa lo que necesites entre una y otra.",
  items: [
    E.flexion("Las que salgan bien (en la versión que puedas: pared, mesa, rodillas o suelo)"),
    E.sentadilla("Todas las que puedas en 1 min"),
    E.plancha("Lo que aguantes, con buena forma"),
    E.jacksSinSalto("1 min contando, para ver cómo respiras"),
  ],
});

// ---- The thirty-five ----

export const SESSIONS: Session[] = [
  // Despertar
  {
    n: 1, title: "El punto de partida", minutes: 15, test: true,
    why: "Hoy no se entrena: se mide. Lo que salga está bien, es solo el antes de la foto.",
    blocks: [
      warmUp(),
      test(),
      coolDown(),
    ],
  },
  {
    n: 2, title: "Engrasar las bisagras", minutes: 15,
    why: "Caderas, hombros y espalda llevan tiempo quietos. Hoy solo se trata de que se muevan sin prisa.",
    blocks: [
      warmUp(),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("8"), E.flexionPared("8"), E.puente("8"), E.birdDog("5 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 3, title: "Pequeñas victorias", minutes: 15,
    why: "Casi lo mismo, un poco más fluido. Repetir no es aburrido: es como el cuerpo aprende.",
    blocks: [
      warmUp(),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("10"), E.flexionPared("10"), E.puente("10"), E.planchaRodillas("15 s")] },
      coolDown(),
    ],
  },
  {
    n: 4, title: "El primer peso", minutes: 15,
    why: "Entran las mancuernas, ligeras. Tirar de algo hacia ti es lo que más falta le hace a una espalda que pasa el día sentada.",
    mount: "Monta las mancuernas con 6 kg cada una. Así se quedan hasta la sesión 24: si algún ejercicio se te resiste, haz menos repeticiones y no toques los discos.",
    blocks: [
      warmUp(),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("10"), E.remo("8 por brazo"), E.flexionPared("10"), E.planchaRodillas("20 s")] },
      coolDown(),
    ],
  },
  {
    n: 5, title: "Coger peso del suelo", minutes: 15,
    why: "La kettlebell se levanta con la cadera, no con la espalda. Es el gesto de coger una caja, y el que abre la puerta al swing.",
    blocks: [
      warmUp(),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.pesoMuerto("8"), E.deadBug("6 por lado"), E.birdDog("6 por lado"), E.planchaRodillas("20 s")] },
      coolDown(),
    ],
  },
  {
    n: 6, title: "Salir a la calle", minutes: 27,
    why: "Hoy toca fuera. Un paseo con intención también es entrenar, y además da el aire.",
    blocks: [
      { title: "Paseo", items: [E.paseo("20 min"), E.paseoSuave("5 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna")] },
    ],
  },
  {
    n: 7, title: "Cerrar el primer tramo", minutes: 16,
    why: "Sentarse, tirar, empujar y levantar del suelo: ya tienes los cuatro movimientos. Hoy, juntos.",
    blocks: [
      warmUp(),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("12"), E.remo("10 por brazo"), E.flexionInclinada("6"), E.pesoMuerto("10")] },
      coolDown(),
    ],
  },
  // Base
  {
    n: 8, title: "Sin la silla", minutes: 19,
    why: "La sentadilla ya no necesita red. Baja hasta donde controles; la profundidad llegará sola.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadilla("10"), E.remo("10 por brazo"), E.flexionInclinada("8"), E.puente("12"), E.plancha("15 s")] },
      coolDown(),
    ],
  },
  {
    n: 9, title: "Una pierna cada vez", minutes: 19,
    why: "Las zancadas descubren qué lado es el perezoso. Sin juzgar: se iguala con el tiempo.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.zancadaAtras("6 por pierna"), E.press("8"), E.puenteUna("5 por pierna"), E.maleta("20 s por lado")] },
      coolDown(),
    ],
  },
  {
    n: 10, title: "Espalda fuerte", minutes: 19,
    why: "Tanto rato sentado se nota aquí. Hoy, remo y cadera: la espalda que te sostiene todo el día.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.remo("12 por brazo"), E.pesoMuerto("12"), E.flexionInclinada("8"), E.birdDog("8 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 11, title: "Paseo con cuestas", minutes: 33,
    why: "Fuera otra vez, buscando alguna subida. En las cuestas, pasos cortos y brazos que empujan.",
    blocks: [
      { title: "Paseo", items: [E.paseo("25 min, con alguna cuesta o escaleras"), E.paseoSuave("5 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 12, title: "La tercera vuelta", minutes: 24,
    why: "La sesión 8, con una vuelta más. Nada nuevo que aprender: solo comprobar que ahora cabe.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.sentadilla("10"), E.remo("10 por brazo"), E.flexionInclinada("8"), E.puente("12"), E.plancha("20 s")] },
      coolDown(),
    ],
  },
  {
    n: 13, title: "Bajar de altura", minutes: 23,
    why: "Las flexiones bajan un escalón, del sofá a las rodillas, y la sentadilla estrena kettlebell. Si algo es pronto, usa la versión anterior.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.goblet("6"), E.flexionRodillas("6"), E.remo("12 por brazo"), E.deadBug("8 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 14, title: "La base, completa", minutes: 23,
    why: "Fin del segundo tramo. Cuerpo entero con peso, tres vueltas. Esto ya es una base.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.goblet("8"), E.flexionRodillas("8"), E.rumano("10"), E.press("10"), E.plancha("25 s")] },
      coolDown(),
    ],
  },
  // Ritmo
  {
    n: 15, title: "Que suba el pulso", minutes: 20,
    why: "Entra el trabajo por tiempo: 30 segundos dentro, 30 fuera. Cuenta el reloj, no las repeticiones.",
    blocks: [
      warmUp(true),
      { title: "Intervalos", how: "30 s de trabajo, 30 s de descanso. 2 vueltas", items: [E.sentadilla("30 s"), E.jacksSinSalto("30 s"), E.flexionInclinada("30 s"), E.skipping("30 s"), E.plancha("30 s")] },
      coolDown(),
    ],
  },
  {
    n: 16, title: "Fuerza tranquila", minutes: 25,
    why: "Después del ritmo, lo contrario: baja contando tres y sube en uno. El mismo peso, más despacio, pesa más.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.goblet("6 bajando en tres tiempos"), E.remo("12 por brazo"), E.flexionRodillas("6 bajando en tres tiempos"), E.rumano("12"), E.planchaLateral("15 s por lado")] },
      coolDown(),
    ],
  },
  {
    n: 17, title: "Primer trote", minutes: 27,
    why: "Caminar y trotar alternando. Nadie mira y nadie corre contra ti: si hace falta, camina más.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "6 veces", items: [E.trote("1 min"), E.paseo("2 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 18, title: "El swing", minutes: 22,
    why: "Fuerza y pulso en el mismo gesto. Primero el peso muerto para recordar la cadera; luego, que la kettlebell vuele. Deja sitio delante.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.pesoMuerto("6"), E.swing("8"), E.flexionRodillas("8"), E.deadBug("8 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 19, title: "Cuarenta y veinte", minutes: 25,
    why: "Los intervalos se aprietan: 40 segundos dentro y 20 fuera. Si te quedas sin aire, baja el ritmo, no pares.",
    blocks: [
      warmUp(true),
      { title: "Intervalos", how: "40 s de trabajo, 20 s de descanso. 3 vueltas", items: [E.sentadilla("40 s"), E.jacks("40 s"), E.flexionRodillas("40 s"), E.skipping("40 s"), E.plancha("40 s")] },
      coolDown(),
    ],
  },
  {
    n: 20, title: "Trote a dos tiempos", minutes: 29,
    why: "Los minutos de trote crecen. Deberías poder decir una frase entera; si no, afloja un poco.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "5 veces", items: [E.trote("2 min"), E.paseo("2 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 21, title: "El ritmo, completo", minutes: 25,
    why: "Fin del tramo: los mismos intervalos, ahora con las mancuernas y las zancadas dentro. Aguanta los 40 segundos.",
    blocks: [
      warmUp(true),
      { title: "Intervalos", how: "40 s de trabajo, 20 s de descanso. 3 vueltas", items: [E.remoDos("40 s"), E.zancadaAlterna("40 s"), E.escaladores("40 s"), E.burpeeSinSalto("40 s"), E.plancha("40 s")] },
      coolDown(),
    ],
  },
  // Fuerza
  {
    n: 22, title: "Al suelo", minutes: 23,
    why: "Primera flexión desde los pies. Las que salgan, aunque sean dos; el resto, de rodillas. Y descansa de verdad: la fuerza lo necesita.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 90 s de descanso", items: [E.flexion("Las que salgan, y completa hasta 8 de rodillas"), E.goblet("10"), E.remoPesa("8 por brazo"), E.plancha("30 s")] },
      coolDown(),
    ],
  },
  {
    n: 23, title: "Tres y dos", minutes: 29,
    why: "Tres minutos de trote, dos andando, cuatro veces. El descanso es largo a propósito.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "4 veces", items: [E.trote("3 min"), E.paseo("2 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 24, title: "Empujar y tirar", minutes: 24,
    why: "Pecho, espalda, hombros y brazos. Hoy las mancuernas suben un poco, y ya no se tocan más.",
    mount: "Hoy toca subir las mancuernas: de 6 a 7 u 8 kg cada una. Si el press de hombros no llega a ocho, déjalas como estaban. Así se quedan hasta el final.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 90 s de descanso", items: [E.pressSuelo("10"), E.remo("10 por brazo"), E.press("8"), E.curl("10")] },
      coolDown(),
    ],
  },
  {
    n: 25, title: "Piernas de verdad", minutes: 25,
    why: "Un día para las piernas, una cada vez: así 12 kilos dan para mucho.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 90 s de descanso", items: [E.bulgara("6 por pierna"), E.rumano("12"), E.puentePeso("12"), E.maleta("30 s por lado")] },
      coolDown(),
    ],
  },
  {
    n: 26, title: "Cuatro por cuatro", minutes: 29,
    why: "Cuatro minutos de trote, uno andando, cuatro veces. Si un día no sale, repite el anterior: el programa espera.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "4 veces", items: [E.trote("4 min"), E.paseo("1 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 27, title: "Tronco de acero", minutes: 25,
    why: "El tronco no está para doblarse, está para aguantar. Hoy sujeta, carga y frena.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.swing("12"), E.maleta("30 s por lado"), E.planchaLateral("25 s por lado"), E.deadBug("10 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 28, title: "La fuerza, completa", minutes: 25,
    why: "Fin del cuarto tramo: empujar, tirar, pierna y cadera, con peso y con calma. No eres quien empezó.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "3 vueltas, 90 s de descanso", items: [E.bulgara("8 por pierna"), E.flexion("8 y de rodillas cuando haga falta"), E.rumano("12"), E.remoPesa("10 por brazo")] },
      coolDown(),
    ],
  },
  // Cima
  {
    n: 29, title: "Escalera", minutes: 24,
    why: "De 1 a 5 y vuelta a 1: una flexión y dos sentadillas, dos y cuatro… Ver bajar los números engancha.",
    blocks: [
      warmUp(true),
      { title: "Escalera", ladder: 5, how: "Sube de 1 a 5 y baja a 1, descansando lo justo", items: [E.flexion("1, 2, 3… 5… 1 por escalón"), E.sentadilla("El doble que flexiones en cada escalón")] },
      { title: "Remate", how: "2 vueltas, 1 min de descanso", items: [E.remoPesa("10 por brazo"), E.plancha("40 s")] },
      coolDown(),
    ],
  },
  {
    n: 30, title: "Tres de seis", minutes: 30,
    why: "Tres trotes de seis minutos, con uno andando en medio. Ya es más trote que paseo.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "3 veces", items: [E.trote("6 min"), E.paseo("1 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 31, title: "Primeros burpees", minutes: 25,
    why: "El ejercicio que todo el mundo odia y todo el mundo quiere poder hacer. Hoy lo haces, a tu ritmo.",
    blocks: [
      warmUp(true),
      { title: "Intervalos", how: "30 s de trabajo, 30 s de descanso. 3 vueltas", items: [E.burpee("30 s"), E.remoDos("30 s"), E.sentadilla("30 s"), E.escaladores("30 s"), E.zancadaAlterna("30 s")] },
      coolDown(),
    ],
  },
  {
    n: 32, title: "El circuito grande", minutes: 28,
    why: "Todo lo que sabes hacer, encadenado. Pon tu música más gamberra.",
    blocks: [
      warmUp(true),
      { title: "Circuito", how: "3 vueltas, 90 s de descanso", items: [E.swing("15"), E.flexion("8 y de rodillas cuando haga falta"), E.remoPesa("10 por brazo"), E.empuje("8"), E.maleta("30 s por lado")] },
      coolDown(),
    ],
  },
  {
    n: 33, title: "Veinte minutos trotando", minutes: 32,
    why: "Dos trotes de diez minutos con un respiro en medio. Si paras a andar, no se rompe nada; vuelve a trotar cuando puedas.",
    blocks: [
      { title: "Calentar andando", items: [E.paseo("5 min")] },
      { title: "Intervalos", how: "2 veces", items: [E.trote("10 min"), E.paseo("2 min")] },
      { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] },
    ],
  },
  {
    n: 34, title: "Afinar", minutes: 18,
    why: "Antes de la prueba, una sesión suave para llegar fresco. Mover y respirar, sin apretar.",
    blocks: [
      warmUp(true),
      { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.goblet("6"), E.flexionRodillas("6"), E.remo("8 por brazo"), E.birdDog("6 por lado")] },
      coolDown(),
    ],
  },
  {
    n: 35, title: "La cima", minutes: 18, test: true,
    why: "La misma prueba del primer día. Compara los números, y después quédate un minuto pensando en lo que has hecho.",
    blocks: [
      warmUp(true),
      test(),
      coolDown(),
    ],
  },
];

export const TOTAL_SESSIONS = SESSIONS.length;

/** What a session asks to have at hand, in the order it is used. */
export function gearOf(session: Session): Gear[] {
  return [...new Set(session.blocks.flatMap((b) => b.items.flatMap((e) => e.gear ?? [])))];
}
