import type { CSSProperties } from "react";

/**
 * How wide each fixed title is, in em of its own size, set as a title card
 * (`.title-card`: Anybody 860 at 118 % width) and written as it is shown,
 * with its capital: a capital J alone is a tenth wider than a small one.
 * Measured in the browser on 12 Dec 2026; any other text is estimated from
 * its length, on the wide side.
 */
const EM: Record<string, number> = {
  lunes: 3.845,
  martes: 5.0,
  miércoles: 6.635,
  jueves: 4.81,
  viernes: 5.245,
  sábado: 4.92,
  domingo: 5.635,
  misiones: 5.87,
  refugio: 5.035,
  historial: 5.795,
  registrar: 6.665,
  cuerpo: 4.88,
  mente: 4.185,
  corazón: 5.555,
  disciplina: 6.25,
  ingenio: 4.795,
};

/**
 * The style that keeps a one-word title card inside its container
 * (`.title-fit`): `size` px at most, and smaller only when the container is
 * too narrow for the word, with 5 % to spare for the overshoot of its
 * opening spring.
 */
export function titleFit(text: string, size: number): CSSProperties {
  const em = (EM[text.toLowerCase()] ?? text.length * 0.86) * 1.05;
  return { "--size": `${size}px`, "--em": em.toFixed(3) } as CSSProperties;
}
