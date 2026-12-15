import type { Intensity } from "../api/client";

/**
 * Back to moving: thirty sessions to do at home (and a few outside), with no
 * equipment, written by hand for someone who has not trained in a long time.
 * Five stretches of six, from fifteen minutes of waking the body up to
 * thirty-five of real work; the first and the last share the same test, so
 * the change can be seen in numbers. Completing one logs it in Cuerpo
 * (server/src/services/trainingService.ts, which also decides its intensity).
 *
 * The exercises link to YouTube searches on how each one is done, not to
 * single videos: a search never breaks and always offers several teachers.
 */

export type Exercise = {
  name: string;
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
  { name: "Despertar", from: 1, to: 6, promise: "Quince minutos. Que el cuerpo se acuerde de que se mueve, y acabar con ganas de más." },
  { name: "Base", from: 7, to: 12, promise: "Los movimientos de siempre, bien hechos. Dos vueltas y algo de sudor." },
  { name: "Ritmo", from: 13, to: 18, promise: "Entra el corazón: intervalos, circuitos y el primer trote." },
  { name: "Fuerza", from: 19, to: 24, promise: "Variantes más duras y más volumen. Aquí se nota el cambio." },
  { name: "Cima", from: 25, to: 30, promise: "Circuitos de verdad, y la misma prueba del primer día para ver hasta dónde has llegado." },
];

/** Mirrors `intensityOf` on the server: the effort grows, and so does the XP. */
export function intensityOf(n: number): Intensity {
  if (n <= 12) return "chispa";
  if (n <= 24) return "impulso";
  return "all_out";
}

export function stretchOf(n: number): Stretch {
  return STRETCHES.find((s) => n >= s.from && n <= s.to) ?? STRETCHES[0];
}

export function videoUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

// ---- The exercises, by name, with their cue and their search ----

const x = (name: string, cue: string, video: string) => (dose: string): Exercise => ({ name, dose, cue, video });

const E = {
  marcha: x("Marcha en el sitio", "Brazos sueltos, rodillas a la altura que te salga hoy.", "marcha en el sitio calentamiento"),
  brazos: x("Círculos de brazos", "Grandes y lentos, hacia delante y luego hacia atrás.", "circulos de brazos calentamiento hombros"),
  caderas: x("Círculos de cadera", "Manos en la cintura, como si dibujaras un plato grande.", "circulos de cadera movilidad"),
  gatoVaca: x("Gato-vaca", "A cuatro patas: espalda redonda al soltar el aire, hundida al cogerlo.", "gato vaca ejercicio como hacer"),
  sentadillaSilla: x("Sentadilla a la silla", "Siéntate rozando la silla y levántate empujando con los talones.", "sentadilla a la silla principiantes"),
  sentadilla: x("Sentadilla", "Peso en los talones, pecho arriba, rodillas en la dirección de los pies.", "como hacer sentadilla correctamente"),
  sentadillaPausa: x("Sentadilla con pausa", "Dos segundos quieto abajo antes de subir.", "sentadilla con pausa tecnica"),
  sentadillaSalto: x("Sentadilla con salto", "Aterriza blando, con las rodillas dobladas, y encadena.", "sentadilla con salto tecnica"),
  flexionPared: x("Flexiones en la pared", "Cuerpo recto como una tabla; baja el pecho hacia la pared.", "flexiones en la pared principiantes"),
  flexionInclinada: x("Flexiones inclinadas", "Manos en la mesa o el sofá. Cuanto más bajo el apoyo, más cuestan.", "flexiones inclinadas principiantes"),
  flexionRodillas: x("Flexiones con rodillas", "De las rodillas a la cabeza, una línea recta. Codos hacia atrás, no abiertos.", "flexiones con rodillas tecnica"),
  flexion: x("Flexiones", "Abdomen apretado, baja hasta casi tocar y empuja el suelo lejos de ti.", "como hacer flexiones correctamente"),
  puente: x("Puente de glúteo", "Tumbado, pies cerca del culo: sube la cadera apretando glúteos, no la espalda.", "puente de gluteo como hacer"),
  puenteUna: x("Puente a una pierna", "La cadera no se ladea: sube recta.", "puente de gluteo a una pierna"),
  planchaRodillas: x("Plancha con rodillas", "Codos bajo los hombros, ombligo hacia dentro.", "plancha con rodillas principiantes"),
  plancha: x("Plancha", "Cuerpo recto, culo ni arriba ni abajo. Respira.", "como hacer plancha abdominal correctamente"),
  planchaLateral: x("Plancha lateral", "Cadera arriba, en línea con hombros y pies. Por cada lado.", "plancha lateral como hacer"),
  birdDog: x("Cuadrupedia alterna (bird dog)", "Brazo y pierna contrarios, despacio, sin que la espalda se mueva.", "bird dog ejercicio tecnica"),
  deadBug: x("Bicho muerto (dead bug)", "Lumbares pegadas al suelo todo el rato.", "dead bug ejercicio abdominal tecnica"),
  superman: x("Superman", "Boca abajo, sube brazos y piernas un palmo y aguanta un segundo.", "superman ejercicio espalda"),
  zancadaAtras: x("Zancada hacia atrás", "Paso largo atrás, baja la rodilla hacia el suelo, vuelve. Por pierna.", "zancada hacia atras tecnica"),
  zancadaAlterna: x("Zancadas alternas", "Tronco erguido; la rodilla de delante no pasa de la punta del pie.", "zancadas alternas como hacer"),
  fondos: x("Fondos en silla", "Manos en el borde de una silla estable, codos hacia atrás.", "fondos en silla triceps tecnica"),
  jacksSinSalto: x("Jacks sin salto", "Un pie al lado con los brazos arriba, y al otro lado.", "jumping jacks sin salto bajo impacto"),
  jacks: x("Jumping jacks", "Ligero sobre las puntas de los pies.", "jumping jacks como hacer"),
  skipping: x("Rodillas arriba", "Rodillas a la cadera, brazos acompañando. Sin salto si lo prefieres.", "skipping rodillas arriba ejercicio"),
  escaladores: x("Escaladores", "En plancha alta, lleva las rodillas al pecho por turnos. Cadera baja.", "mountain climbers escaladores tecnica"),
  burpeeSinSalto: x("Burpee sin salto", "Manos al suelo, pies atrás de un paso, vuelve y ponte de pie.", "burpee sin salto principiantes"),
  burpee: x("Burpee", "A tu ritmo: mejor lentos y limpios que rápidos y feos.", "como hacer burpee correctamente"),
  paseo: x("Paseo a buen paso", "Como si llegaras un poco tarde a algo agradable.", "caminar a paso ligero beneficios tecnica"),
  trote: x("Trote suave", "Tan suave que podrías hablar. Si no puedes, camina un minuto.", "como empezar a correr desde cero tecnica"),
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

// ---- The thirty ----

export const SESSIONS: Session[] = [
  // Despertar
  {
    n: 1, title: "El punto de partida", minutes: 15, test: true,
    why: "Hoy no se entrena: se mide. Lo que salga está bien, es solo el antes de la foto.",
    blocks: [warmUp(), test(), coolDown()],
  },
  {
    n: 2, title: "Engrasar las bisagras", minutes: 15,
    why: "Caderas, hombros y espalda llevan tiempo quietos. Hoy solo se trata de que se muevan sin prisa.",
    blocks: [warmUp(), { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("8"), E.flexionPared("8"), E.puente("10"), E.birdDog("6 por lado")] }, coolDown()],
  },
  {
    n: 3, title: "Pequeñas victorias", minutes: 15,
    why: "Los mismos movimientos, un poco más fluidos. Si el martes te costó, hoy ya menos.",
    blocks: [warmUp(), { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadillaSilla("10"), E.flexionPared("10"), E.puente("12"), E.planchaRodillas("20 s")] }, coolDown()],
  },
  {
    n: 4, title: "El centro", minutes: 15,
    why: "Un abdomen que sujeta hace que todo lo demás duela menos. Despacio gana.",
    blocks: [warmUp(), { title: "Bloque", how: "2 vueltas, 45 s de descanso", items: [E.birdDog("8 por lado"), E.deadBug("8 por lado"), E.planchaRodillas("25 s"), E.superman("8")] }, coolDown()],
  },
  {
    n: 5, title: "Salir a la calle", minutes: 25,
    why: "Hoy toca fuera. Un paseo con intención también es entrenar, y además da el aire.",
    blocks: [{ title: "Paseo", items: [E.paseo("20 min"), E.marcha("Los últimos 5 min, más tranquilo")] }, { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna")] }],
  },
  {
    n: 6, title: "Cerrar el primer tramo", minutes: 18,
    why: "Una semana o dos moviéndote. Hoy, todo junto y una vuelta más que al principio.",
    blocks: [warmUp(), { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.sentadillaSilla("10"), E.flexionInclinada("8"), E.puente("12"), E.planchaRodillas("25 s")] }, coolDown()],
  },
  // Base
  {
    n: 7, title: "Sin la silla", minutes: 20,
    why: "La sentadilla ya no necesita red. Baja hasta donde controles; la profundidad llegará sola.",
    blocks: [warmUp(true), { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.sentadilla("12"), E.flexionInclinada("10"), E.puente("15"), E.plancha("20 s"), E.jacksSinSalto("45 s")] }, coolDown()],
  },
  {
    n: 8, title: "Una pierna cada vez", minutes: 20,
    why: "Las zancadas descubren qué lado es el perezoso. Sin juzgar: se iguala con el tiempo.",
    blocks: [warmUp(true), { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.zancadaAtras("6 por pierna"), E.flexionInclinada("10"), E.puenteUna("6 por pierna"), E.birdDog("8 por lado"), E.marcha("1 min a buen ritmo")] }, coolDown()],
  },
  {
    n: 9, title: "Espalda fuerte", minutes: 20,
    why: "Tanto rato sentado se nota aquí. Hoy, para la espalda que te sostiene todo el día.",
    blocks: [warmUp(true), { title: "Bloque", how: "2 vueltas, 45 s de descanso", items: [E.superman("10"), E.birdDog("10 por lado"), E.sentadilla("12"), E.fondos("8"), E.plancha("25 s")] }, coolDown()],
  },
  {
    n: 10, title: "Bajar de altura", minutes: 20,
    why: "Las flexiones bajan un escalón: del sofá a las rodillas. Si no, quédate en la mesa un día más.",
    blocks: [warmUp(true), { title: "Bloque", how: "2 vueltas, 1 min de descanso", items: [E.flexionRodillas("8"), E.sentadilla("15"), E.zancadaAtras("8 por pierna"), E.deadBug("10 por lado"), E.jacksSinSalto("1 min")] }, coolDown()],
  },
  {
    n: 11, title: "Paseo con cuestas", minutes: 30,
    why: "Fuera otra vez, buscando alguna subida. En las cuestas, pasos cortos y brazos que empujan.",
    blocks: [{ title: "Paseo", items: [E.paseo("25 min, con alguna cuesta o escaleras"), E.marcha("Los últimos 5 min, suave")] }, { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] }],
  },
  {
    n: 12, title: "La base, completa", minutes: 22,
    why: "Fin del segundo tramo. Tres vueltas: si llegas a la tercera, ya tienes una base.",
    blocks: [warmUp(true), { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.sentadilla("15"), E.flexionRodillas("8"), E.zancadaAtras("8 por pierna"), E.plancha("30 s")] }, coolDown()],
  },
  // Ritmo
  {
    n: 13, title: "Que suba el pulso", minutes: 25,
    why: "Entra el trabajo por tiempo: 40 segundos dentro, 20 fuera. Cuenta el reloj, no las repeticiones.",
    blocks: [warmUp(true), { title: "Intervalos", how: "40 s de trabajo, 20 s de descanso. 3 vueltas", items: [E.sentadilla("40 s"), E.jacks("40 s"), E.flexionRodillas("40 s"), E.skipping("40 s"), E.plancha("40 s")] }, coolDown()],
  },
  {
    n: 14, title: "Fuerza tranquila", minutes: 25,
    why: "Después del ritmo, lo contrario: lento y controlado. Las pausas abajo son donde se hace la fuerza.",
    blocks: [warmUp(true), { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.sentadillaPausa("10"), E.flexionRodillas("10"), E.puenteUna("10 por pierna"), E.planchaLateral("20 s por lado")] }, coolDown()],
  },
  {
    n: 15, title: "Primer trote", minutes: 25,
    why: "Caminar y trotar alternando. Nadie mira y nadie corre contra ti: si hace falta, camina más.",
    blocks: [{ title: "Calentar andando", items: [E.paseo("5 min")] }, { title: "Intervalos", how: "6 veces", items: [E.trote("1 min"), E.paseo("2 min")] }, { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] }],
  },
  {
    n: 16, title: "Escaladores", minutes: 25,
    why: "Un circuito que mueve todo. Al acabar la última vuelta vas a querer tumbarte: hazlo, te lo has ganado.",
    blocks: [warmUp(true), { title: "Circuito", how: "3 vueltas, 1 min de descanso", items: [E.escaladores("30 s"), E.sentadilla("15"), E.flexionRodillas("10"), E.zancadaAlterna("10 por pierna"), E.deadBug("10 por lado")] }, coolDown()],
  },
  {
    n: 17, title: "Trote a dos tiempos", minutes: 28,
    why: "Los minutos de trote crecen. Respira por la nariz si puedes; si no, el ritmo era alto.",
    blocks: [{ title: "Calentar andando", items: [E.paseo("5 min")] }, { title: "Intervalos", how: "5 veces", items: [E.trote("2 min"), E.paseo("2 min")] }, { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] }],
  },
  {
    n: 18, title: "El ritmo, completo", minutes: 28,
    why: "Fin del tramo: los intervalos con un ejercicio más. Mira el reloj y aguanta los 40 segundos.",
    blocks: [warmUp(true), { title: "Intervalos", how: "40 s de trabajo, 20 s de descanso. 3 vueltas", items: [E.sentadillaSalto("40 s (sin salto si molestan las rodillas)"), E.flexionRodillas("40 s"), E.escaladores("40 s"), E.zancadaAlterna("40 s"), E.burpeeSinSalto("40 s"), E.plancha("40 s")] }, coolDown()],
  },
  // Fuerza
  {
    n: 19, title: "Al suelo", minutes: 30,
    why: "Primera flexión desde los pies. Las que salgan, aunque sean dos; el resto, de rodillas.",
    blocks: [warmUp(true), { title: "Bloque", how: "3 vueltas, 1 min de descanso", items: [E.flexion("Las que salgan, y completa hasta 10 de rodillas"), E.sentadillaPausa("12"), E.zancadaAtras("10 por pierna"), E.superman("12"), E.plancha("40 s")] }, coolDown()],
  },
  {
    n: 20, title: "Piernas de verdad", minutes: 30,
    why: "Un día solo para las piernas. Mañana bajarás las escaleras despacio, y es buena señal.",
    blocks: [warmUp(true), { title: "Bloque", how: "4 vueltas, 1 min de descanso", items: [E.sentadilla("20"), E.zancadaAlterna("12 por pierna"), E.puenteUna("12 por pierna"), E.sentadillaSalto("10 (o 15 sin salto)")] }, coolDown()],
  },
  {
    n: 21, title: "Veinte minutos fuera", minutes: 30,
    why: "Trote largo con pausas cortas. Si un día no sale, repite el anterior: el programa espera.",
    blocks: [{ title: "Calentar andando", items: [E.paseo("5 min")] }, { title: "Intervalos", how: "4 veces", items: [E.trote("4 min"), E.paseo("1 min")] }, { title: "Al volver", items: [E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna"), E.respirar("1 min")] }],
  },
  {
    n: 22, title: "Tronco de acero", minutes: 30,
    why: "Abdomen y espalda, en todas las direcciones. Despacio y con la respiración en marcha.",
    blocks: [warmUp(true), { title: "Bloque", how: "3 vueltas, 45 s de descanso", items: [E.plancha("45 s"), E.planchaLateral("30 s por lado"), E.deadBug("12 por lado"), E.superman("12"), E.escaladores("40 s")] }, coolDown()],
  },
  {
    n: 23, title: "Empujar y tirar del suelo", minutes: 30,
    why: "Flexiones, fondos y cuerpo entero. Cuenta las flexiones desde los pies: suben solas.",
    blocks: [warmUp(true), { title: "Bloque", how: "4 vueltas, 1 min de descanso", items: [E.flexion("Las que salgan + rodillas hasta 12"), E.fondos("12"), E.sentadilla("20"), E.burpeeSinSalto("8")] }, coolDown()],
  },
  {
    n: 24, title: "La fuerza, completa", minutes: 32,
    why: "Fin del cuarto tramo. Una vuelta más larga de todo lo aprendido. Ya no eres quien empezó.",
    blocks: [warmUp(true), { title: "Bloque", how: "4 vueltas, 1 min de descanso", items: [E.flexion("8 (completa de rodillas si hace falta)"), E.sentadillaPausa("15"), E.zancadaAlterna("12 por pierna"), E.plancha("45 s"), E.jacks("1 min")] }, coolDown()],
  },
  // Cima
  {
    n: 25, title: "Escalera", minutes: 32,
    why: "De 1 a 6 y vuelta a 1: una flexión y dos sentadillas, dos y cuatro… Ver bajar los números engancha.",
    blocks: [warmUp(true), { title: "Escalera", ladder: 6, how: "Sube de 1 a 6 y baja a 1, descansando lo justo", items: [E.flexion("1, 2, 3… 6… 1 por escalón"), E.sentadilla("El doble que flexiones en cada escalón")] }, { title: "Remate", items: [E.plancha("1 min, en dos trozos si hace falta")] }, coolDown()],
  },
  {
    n: 26, title: "Primeros burpees", minutes: 32,
    why: "El ejercicio que todo el mundo odia y todo el mundo quiere poder hacer. Hoy lo haces.",
    blocks: [warmUp(true), { title: "Intervalos", how: "40 s de trabajo, 20 s de descanso. 4 vueltas", items: [E.burpee("40 s"), E.sentadilla("40 s"), E.flexion("40 s (de rodillas cuando no salgan)"), E.escaladores("40 s"), E.zancadaAlterna("40 s")] }, coolDown()],
  },
  {
    n: 27, title: "Treinta minutos trotando", minutes: 35,
    why: "El reto largo: trote continuo. Si paras a andar, no se rompe nada; vuelve a trotar cuando puedas.",
    blocks: [{ title: "Calentar andando", items: [E.paseo("5 min")] }, { title: "Trote", items: [E.trote("20 min seguidos")] }, { title: "Al volver", items: [E.paseo("5 min"), E.isquios("30 s por pierna"), E.cuadriceps("30 s por pierna")] }],
  },
  {
    n: 28, title: "El circuito grande", minutes: 35,
    why: "Todo lo que sabes hacer, encadenado. Pon tu música más gamberra.",
    blocks: [warmUp(true), { title: "Circuito", how: "4 vueltas, 1 min de descanso", items: [E.sentadillaSalto("12"), E.flexion("10"), E.zancadaAlterna("12 por pierna"), E.burpee("8"), E.planchaLateral("30 s por lado"), E.escaladores("40 s")] }, coolDown()],
  },
  {
    n: 29, title: "Afinar", minutes: 25,
    why: "Antes de la prueba, una sesión suave para llegar fresco. Mover, estirar, respirar.",
    blocks: [warmUp(true), { title: "Bloque suave", how: "2 vueltas, sin prisa", items: [E.sentadilla("15"), E.flexion("8"), E.puente("15"), E.birdDog("10 por lado")] }, coolDown()],
  },
  {
    n: 30, title: "La cima", minutes: 20, test: true,
    why: "La misma prueba del primer día. Compara los números, y después quédate un minuto pensando en lo que has hecho.",
    blocks: [warmUp(true), test(), coolDown()],
  },
];

export const TOTAL_SESSIONS = SESSIONS.length;
