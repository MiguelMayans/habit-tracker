import { season } from "./season";

/** Whose app this is: the greeting speaks to him by name. */
const NAME = "Miguel";

export type Daypart = "morning" | "afternoon" | "evening" | "night";

export function daypart(d = new Date()): Daypart {
  const h = d.getHours();
  if (h >= 6 && h < 13) return "morning";
  if (h >= 13 && h < 20) return "afternoon";
  if (h >= 20) return "evening";
  return "night";
}

/**
 * A few lines per part of the day, the way a friend would say hello rather
 * than a dashboard. Gentle on purpose: none of them asks for anything.
 */
const PHRASES: Record<Daypart, string[]> = {
  morning: [
    `Buenos días, ${NAME}`,
    `¿Qué tal has dormido, ${NAME}?`,
    `Café y a por el día, ${NAME}`,
    `Sin prisa, ${NAME}`,
    `Día nuevo, ${NAME}`,
    `Qué bien verte, ${NAME}`,
    `El día está por estrenar, ${NAME}`,
    `Primero el café, ${NAME}`,
    `Hoy también cuenta, ${NAME}`,
    `Arriba el telón, ${NAME}`,
  ],
  afternoon: [
    `Buenas tardes, ${NAME}`,
    `¿Cómo va la tarde, ${NAME}?`,
    `Un respiro, ${NAME}`,
    `Poco a poco, ${NAME}`,
    `Aún queda tarde, ${NAME}`,
    `Aquí sigue todo, ${NAME}`,
    `Vas bien, ${NAME}`,
    `¿Qué tal el día, ${NAME}?`,
    `La tarde es tuya, ${NAME}`,
    `Con calma, ${NAME}`,
  ],
  evening: [
    `Buenas noches, ${NAME}`,
    `¿Qué tal ha ido el día, ${NAME}?`,
    `Hora de bajar el ritmo, ${NAME}`,
    `Por hoy ya está bien, ${NAME}`,
    `Luces bajas, ${NAME}`,
    `Lo de hoy, hecho está, ${NAME}`,
    `Ya es tu rato, ${NAME}`,
    `Mañana será otro día, ${NAME}`,
  ],
  night: [
    `Es tarde, ${NAME}. Descansa`,
    `Noche tranquila, ${NAME}`,
    `¿Aún despierto, ${NAME}?`,
    `Todo duerme, ${NAME}`,
    `Lo demás puede esperar, ${NAME}`,
  ],
};

/** A few more for autumn, the season's own wink, mixed in with the rest. */
const AUTUMN: Record<Daypart, string[]> = {
  morning: [
    `Mañana fresca, ${NAME}`,
    `Huele a otoño, ${NAME}`,
  ],
  afternoon: [
    `Tarde de otoño, ${NAME}`,
    `Tarde de manta y algo bueno, ${NAME}`,
  ],
  evening: [
    `Noche de otoño, ${NAME}`,
    `Noche de sopa y manta, ${NAME}`,
  ],
  night: [],
};

/** And some that only make sense on their day of the week (0 is Sunday). */
const WEEKDAY: Partial<Record<number, Partial<Record<Daypart, string[]>>>> = {
  0: { morning: [`Domingo sin despertador, ${NAME}`], afternoon: [`Tarde de domingo, ${NAME}`] },
  1: { morning: [`Lunes, pero con calma, ${NAME}`], evening: [`El lunes ya está, ${NAME}`] },
  3: { afternoon: [`Media semana hecha, ${NAME}`] },
  5: { afternoon: [`Por fin viernes, ${NAME}`], evening: [`Noche de viernes, ${NAME}`] },
  6: { morning: [`Sábado por delante, ${NAME}`], evening: [`Noche de sábado, ${NAME}`] },
};

/**
 * The greeting for right now. Picked by date and part of day, not at random:
 * it stays the same each time you come back to the home that afternoon, and
 * changes tomorrow.
 */
export function greeting(d = new Date()): string {
  const part = daypart(d);
  // Its own day's line weighs double: it only gets one chance a week.
  const ofDay = WEEKDAY[d.getDay()]?.[part] ?? [];
  const list = [
    ...PHRASES[part],
    ...(season(d) === "autumn" ? AUTUMN[part] : []),
    ...ofDay,
    ...ofDay,
  ];
  const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return list[seed % list.length];
}
