import { useId, useMemo, type ReactNode } from "react";
import type { Work, WorkTheme } from "../api/client";
import { hash, rng, themeOf } from "../lib/workArt";

const W = 400;
const H = 300;

type Random = () => number;
const between = (r: Random, a: number, b: number) => a + r() * (b - a);

/** A jagged ridge from edge to edge, closed along the bottom. */
function ridge(r: Random, base: number, amp: number, steps: number): string {
  let d = `M-20 ${H}`;
  for (let i = 0; i <= steps; i++) {
    const x = -20 + (i * (W + 40)) / steps + between(r, -8, 8);
    const y = base - (i % 2 ? amp * between(r, 0.55, 1) : amp * between(r, 0, 0.3));
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} L${W + 20} ${H}Z`;
}

/** A soft rolling line from edge to edge, closed along the bottom. */
function roll(r: Random, base: number, amp: number, humps: number): string {
  const step = (W + 40) / humps;
  let d = `M-20 ${H} L-20 ${base.toFixed(1)}`;
  let y = base;
  for (let i = 0; i < humps; i++) {
    const x = -20 + (i + 1) * step;
    const top = base - amp * between(r, 0.3, 1) * (i % 2 ? -0.6 : 1);
    y = base + between(r, -amp * 0.2, amp * 0.2);
    d += ` Q${(x - step / 2).toFixed(1)} ${top.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} L${W + 20} ${H}Z`;
}

function pine(x: number, y: number, h: number): string {
  const w = h * 0.42;
  return (
    `M${x} ${y - h} L${x + w * 0.32} ${y - h * 0.55} L${x + w * 0.16} ${y - h * 0.55}` +
    ` L${x + w * 0.5} ${y} L${x - w * 0.5} ${y} L${x - w * 0.16} ${y - h * 0.55}` +
    ` L${x - w * 0.32} ${y - h * 0.55}Z`
  );
}

/** A bank of cloud from edge to edge: a row of low, wide heads over a flat body. */
function bank(r: Random, base: number, size: number): string {
  let d = `M-20 ${base + 4}H${W + 20}V${H}H-20Z`;
  for (let x = -30; x < W + 30; ) {
    const rx = size * between(r, 1, 2.1);
    const ry = size * between(r, 0.42, 0.8);
    const cy = base + ry * between(r, 0.25, 0.7);
    d += `M${(x - rx).toFixed(1)} ${cy.toFixed(1)}a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(rx * 2).toFixed(1)} 0a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(-rx * 2).toFixed(1)} 0Z`;
    x += rx * between(r, 0.7, 1.25);
  }
  return d;
}

function land(theme: WorkTheme, r: Random, id: string): ReactNode {
  const [, , far, near, light] = theme.colors;
  // A band of haze between the two layers: what gives the scene its depth.
  const haze = <rect x="0" y="150" width={W} height="150" fill={`url(#${id}-haze)`} />;

  switch (theme.land) {
    case "peaks":
      return (
        <>
          <path d={ridge(r, 228, 105, 7)} fill={far} />
          {haze}
          <path d={ridge(r, 268, 62, 9)} fill={near} />
        </>
      );

    case "pines": {
      const back = Array.from({ length: 16 }, (_, i) =>
        pine(i * 27 + between(r, -8, 8), 232 + between(r, -6, 6), between(r, 38, 70)),
      );
      // Where the work's motif stands, the near trees stay low: it has to
      // be seen over them.
      const clearing = Boolean(theme.motif && theme.motif !== "none");
      const front = Array.from({ length: 8 }, (_, i) => {
        const x = i * 56 + between(r, -14, 14);
        const h = between(r, 80, 150);
        return pine(x, 286 + between(r, -4, 8), clearing && x > 200 ? h * 0.45 : h);
      });
      return (
        <>
          <path d={roll(r, 232, 14, 3)} fill={far} />
          <path d={back.join("")} fill={far} />
          {haze}
          <path d={front.join("")} fill={near} />
          <rect x="0" y="282" width={W} height="20" fill={near} />
        </>
      );
    }

    case "city": {
      const blocks = (base: number, wMin: number, wMax: number, hMin: number, hMax: number) => {
        const out: { x: number; w: number; h: number }[] = [];
        for (let x = -10; x < W + 10; ) {
          const w = between(r, wMin, wMax);
          out.push({ x, w, h: between(r, hMin, hMax) + base });
          x += w + 1;
        }
        return out;
      };
      const back = blocks(40, 20, 42, 50, 130);
      const front = blocks(0, 34, 66, 26, 84);
      const windows: ReactNode[] = [];
      back.forEach((b, i) => {
        for (let y = H - b.h + 8; y < H - 70; y += 11) {
          for (let x = b.x + 5; x < b.x + b.w - 6; x += 8) {
            if (r() > 0.72) {
              windows.push(
                <rect key={`${i}-${x}-${y}`} x={x} y={y} width="3.2" height="4.6" fill={light} opacity={between(r, 0.45, 0.95)} />,
              );
            }
          }
        }
      });
      return (
        <>
          {back.map((b, i) => (
            <rect key={i} x={b.x} y={H - b.h} width={b.w} height={b.h} fill={far} />
          ))}
          {windows}
          {haze}
          {front.map((b, i) => (
            <rect key={i} x={b.x} y={H - b.h} width={b.w} height={b.h} fill={near} />
          ))}
        </>
      );
    }

    // An old harbour quarter: low gabled houses, chimneys, and the cranes of
    // the port standing over them.
    case "rooftops": {
      const row = (wMin: number, wMax: number, top: number, spread: number) => {
        const out: { x: number; w: number; y: number; peak: number }[] = [];
        for (let x = -14; x < W + 10; ) {
          const w = between(r, wMin, wMax);
          out.push({ x, w, y: top + between(r, -spread, spread), peak: between(r, 12, 22) });
          x += w;
        }
        return out;
      };
      const house = (b: { x: number; w: number; y: number; peak: number }) =>
        `M${b.x} ${H}V${b.y}L${b.x + b.w / 2} ${b.y - b.peak}L${b.x + b.w} ${b.y}V${H}Z` +
        `M${b.x + b.w * 0.7} ${b.y}v${-b.peak - 5}h6v${b.peak + 5}Z`;
      const back = row(32, 50, 222, 9);
      const front = row(52, 78, 266, 8);
      const crane = (x: number, h: number) =>
        `M${x} 240V${240 - h}M${x + 13} 240V${240 - h}M${x - 20} ${240 - h}H${x + 62}M${x + 6} ${240 - h}v-16L${x + 58} ${240 - h}M${x + 6} ${224 - h}L${x - 18} ${240 - h}M${x + 48} ${240 - h}v22M${x} ${240 - h * 0.5}L${x + 13} ${240 - h}`;
      return (
        <>
          <path d={`${crane(94, 92)}${crane(196, 70)}`} stroke={far} strokeWidth="3" fill="none" />
          <path d={back.map(house).join("")} fill={far} />
          {back.map((b, i) =>
            r() > 0.35 ? (
              <rect key={i} x={b.x + b.w * 0.32} y={b.y + 7} width="5" height="7" fill={light} opacity={between(r, 0.5, 0.95)} />
            ) : null,
          )}
          {haze}
          <path d={front.map(house).join("")} fill={near} />
        </>
      );
    }

    case "waves":
      return (
        <>
          <rect x="0" y="196" width={W} height="110" fill={far} />
          {/* The orb's light, broken on the water. */}
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={290 - (26 + i * 13) / 2 + between(r, -7, 7)}
              y={203 + i * 9}
              width={26 + i * 13}
              height="2.4"
              rx="1.2"
              fill={light}
              opacity={0.5 - i * 0.05}
            />
          ))}
          <path d={roll(r, 244, 9, 6)} fill={near} opacity="0.55" />
          <path d={roll(r, 272, 10, 5)} fill={near} />
        </>
      );

    // Above the weather: three banks of cloud, each with its lit edge.
    case "clouds": {
      const back = bank(r, 206, 17);
      const mid = bank(r, 234, 22);
      const front = bank(r, 268, 27);
      return (
        <>
          <path d={back} fill={light} opacity="0.6" transform="translate(0 -2)" />
          <path d={back} fill={far} opacity="0.62" />
          <path d={mid} fill={light} opacity="0.5" transform="translate(0 -2.4)" />
          <path d={mid} fill={far} />
          {haze}
          <path d={front} fill={light} opacity="0.28" transform="translate(0 -2.4)" />
          <path d={front} fill={near} />
        </>
      );
    }

    case "dunes":
      return (
        <>
          <path d={roll(r, 226, 46, 2)} fill={far} />
          {haze}
          <path d={roll(r, 264, 40, 2)} fill={near} />
        </>
      );

    case "hills": {
      const x = between(r, 338, 366);
      // The lone tree gives way to the work's own motif when it has one.
      const tree = !theme.motif || theme.motif === "none";
      return (
        <>
          <path d={roll(r, 226, 26, 3)} fill={far} />
          {haze}
          {tree && (
            <>
              <path d={`M${x} 262V214`} stroke={near} strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx={x} cy="204" rx="19" ry="23" fill={near} />
            </>
          )}
          <path d={roll(r, 262, 16, 3)} fill={near} />
        </>
      );
    }

    case "grid": {
      const horizon = 200;
      const cols = Array.from({ length: 15 }, (_, i) => (i - 7) * 70);
      const rows = Array.from({ length: 7 }, (_, i) => horizon + 100 * ((i + 1) / 7) ** 2);
      const blocks = Array.from({ length: 9 }, (_, i) => ({
        x: i * 46 + between(r, -10, 6),
        w: between(r, 16, 40),
        h: between(r, 8, 46),
      }));
      return (
        <>
          {/* A factory stands alone on its planet: a bare ridge, no town. */}
          {theme.motif === "factory" ? (
            <path d={ridge(r, horizon + 2, 40, 8)} fill={far} />
          ) : (
            blocks.map((b, i) => (
              <rect key={i} x={b.x} y={horizon - b.h} width={b.w} height={b.h + 2} fill={far} />
            ))
          )}
          <rect x="0" y={horizon} width={W} height={H - horizon} fill={near} />
          <g stroke={light} strokeWidth="1" opacity="0.38">
            {cols.map((dx) => (
              <path key={dx} d={`M200 ${horizon}L${200 + dx * 3.2} ${H}`} />
            ))}
            {rows.map((y) => (
              <path key={y} d={`M0 ${y.toFixed(1)}H${W}`} />
            ))}
          </g>
          <rect x="0" y={horizon - 1} width={W} height="2" fill={light} opacity="0.7" />
        </>
      );
    }

    // Open space: a far, small world and the line of its orbit.
    default:
      return (
        <>
          <ellipse cx="150" cy="330" rx="330" ry="150" fill="none" stroke={light} strokeWidth="1.2" opacity="0.28" />
          <circle cx={between(r, 60, 120)} cy={between(r, 196, 226)} r="13" fill={far} />
          <path d={roll(r, 300, 30, 1)} fill={near} />
        </>
      );
  }
}

/** A few birds far off, as two strokes each. */
const flock = (birds: [x: number, y: number, size: number][]) =>
  birds.map(([x, y, b]) => `M${x - b} ${y - b * 0.35}Q${x - b * 0.4} ${y - b * 0.6} ${x} ${y}Q${x + b * 0.4} ${y - b * 0.6} ${x + b} ${y - b * 0.35}`).join("");

/**
 * The one thing that makes a scene this work's and nobody else's: a
 * silhouette standing in it. Drawn large and plain — they have to read at a
 * glance on a poster — on the right, under the orb, clear of the title.
 */
function motif(theme: WorkTheme, id: string): ReactNode {
  const [, skyLow, far, near, light, accent] = theme.colors;
  const x = 300;
  // High enough to break the horizon: a silhouette needs sky behind it, and
  // the orb's glow behind it is better still.
  const base = 224;
  // Its own rise of ground, so it stands on something whatever the land is.
  const mound = <ellipse cx={x} cy={H + 20} rx="118" ry={H + 20 - base} fill={near} />;
  const glint = { fill: light, opacity: 0.85 };

  switch (theme.motif) {
    // A great sword driven into the ground, leaning a little.
    case "sword":
      return (
        <>
          {mound}
          <g transform={`rotate(9 ${x} ${base})`} fill={near}>
            <path d={`M${x - 9} ${base + 6}V${base - 92}h18V${base + 6}Z`} />
            <rect x={x - 21} y={base - 99} width="42" height="7" rx="2" />
            <rect x={x - 3.5} y={base - 126} width="7" height="28" rx="2" />
            <circle cx={x} cy={base - 129} r="6" />
            <path d={`M${x + 6.5} ${base - 90}V${base}`} stroke={light} strokeWidth="1.2" opacity="0.45" />
          </g>
        </>
      );

    // Two slim blades planted and crossed.
    case "katana": {
      // Hilt up, planted by the point: blade, guard, wrapped grip.
      const blade = (px: number, lean: number) => (
        <g transform={`translate(${px} ${base + 8}) rotate(${lean})`}>
          <path d="M-1 0Q-7 -46 -3.5 -92H3.5Q0 -46 2 0Z" fill={near} />
          <path d="M1 -6Q-3.4 -48 0.8 -90" stroke={skyLow} strokeWidth="1.5" fill="none" />
          <rect x="-11" y="-96" width="22" height="5" rx="2.5" fill={near} />
          <rect x="-4.6" y="-138" width="9.2" height="43" rx="3" fill={near} />
          <path d="M-4 -102l8 -7M-4 -111l8 -7M-4 -120l8 -7M-4 -129l8 -7" stroke={skyLow} strokeWidth="1.5" opacity="0.8" />
        </g>
      );
      return (
        <>
          <circle cx={x - 4} cy="104" r="66" fill={light} />
          <path d={flock([[190, 64, 9], [208, 78, 6], [174, 84, 5]])} stroke={near} strokeWidth="2" strokeLinecap="round" fill="none" />
          {mound}
          {blade(x - 38, 27)}
          {blade(x + 34, -25)}
          <g stroke={near} strokeWidth="1.8" strokeLinecap="round" fill="none">
            <path d={`M${x - 62} ${base + 14}q-3 -22 -14 -34M${x - 58} ${base + 12}q0 -20 -5 -38M${x - 54} ${base + 12}q3 -16 8 -26`} />
            <path d={`M${x + 58} ${base + 12}q2 -20 11 -32M${x + 63} ${base + 14}q4 -14 15 -22`} />
          </g>
        </>
      );
    }

    // A keep on its rock: two towers, a wall, a couple of lit windows.
    case "castle": {
      const lit: [number, number][] = [[-26, 62], [-26, 46], [21, 44], [-4, 20], [8, 22], [-16, 18], [21, 28], [-1, 92], [-1, 74]];
      return (
        <>
          <path d={flock([[222, 92, 9], [204, 106, 6], [238, 76, 5]])} stroke={near} strokeWidth="2" strokeLinecap="round" fill="none" />
          {mound}
          <g transform={`translate(${x} ${base + 4}) scale(1.22)`}>
            <circle cy="-40" r="78" fill={`url(#${id}-halo)`} opacity="0.3" />
            <g fill={near}>
              <path d="M-44 6V-34h7v6h7v-6h7v6h7v-6h7v6h7v-6h7v6h7v-6h7v6h7v-6h7V6Z" />
              <path d="M-32 0V-78h-4l13 -24 13 24h-4V0Z" />
              <path d="M-8 0V-104h-4l14 -27 14 27h-4V0Z" />
              <path d="M16 0V-58h-3l10 -19 10 19h-3V0Z" />
            </g>
            {/* A pennant on the keep, in the work's own colour. */}
            <path d="M2 -130v-15" stroke={near} strokeWidth="1.8" />
            <path d="M3 -145l17 5 -17 5Z" fill={accent} />
            {lit.map(([lx, ly]) => (
              <rect key={`${lx}-${ly}`} x={lx} y={-ly} width="4.6" height="8" rx="2.3" {...glint} />
            ))}
          </g>
        </>
      );
    }

    // A lattice tower over the roofs, with a light at its tip.
    case "tower":
      return (
        <>
          <path
            fill={near}
            d={`M${x - 34} ${H}L${x - 10} ${H - 96}L${x - 5} ${H - 150}L${x - 1.6} ${H - 196}h3.2L${x + 5} ${H - 150}L${x + 10} ${H - 96}L${x + 34} ${H}h-14L${x} ${H - 70}L${x - 20} ${H}Z`}
          />
          <rect x={x - 14} y={H - 100} width="28" height="6" fill={near} />
          <rect x={x - 8} y={H - 153} width="16" height="5" fill={near} />
          <circle cx={x} cy={H - 199} r="3" fill={accent} />
          <circle cx={x} cy={H - 199} r="8" fill={accent} opacity="0.35" />
        </>
      );

    // An apple, alone in the dark.
    case "apple": {
      // Set on a black notebook, big and lit, with the moon whole behind it
      // and a few black feathers coming down.
      const ax = 284;
      const ay = 92;
      const feather = (fx: number, fy: number, turn: number, size: number) => (
        <g key={fx} transform={`translate(${fx} ${fy}) rotate(${turn}) scale(${size})`}>
          <path d="M0 -20Q11 -8 5 9L1 14L-3 8L-2 4L-7 4Q-9 -9 0 -20Z" fill={near} />
          <path d="M0 -17Q1 0 1 22" stroke={far} strokeWidth="1.3" fill="none" />
        </g>
      );
      return (
        <>
          <defs>
            <radialGradient id={`${id}-skin`} cx="0.36" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#f0564f" />
              <stop offset="0.45" stopColor={accent} />
              <stop offset="1" stopColor="#4a0d14" />
            </radialGradient>
          </defs>
          <g transform="translate(60 29) scale(0.81)">
            <circle cx={ax} cy={ay - 4} r="170" fill={`url(#${id}-halo)`} opacity="0.4" />
            <circle cx={ax} cy={ay - 4} r="68" fill={light} />
            <g fill={skyLow} opacity="0.12">
              <circle cx={ax - 40} cy={ay - 34} r="10" />
              <circle cx={ax + 38} cy={ay - 40} r="7" />
              <circle cx={ax + 48} cy={ay + 2} r="11" />
              <circle cx={ax - 52} cy={ay + 8} r="6" />
            </g>
            <g transform={`translate(${ax} ${ay + 43}) rotate(-5)`}>
              <path d="M-60 0L-46 -11H62L52 0Z" fill={far} />
              <path d="M52 0L62 -11V1L52 12Z" fill={light} opacity="0.75" />
              <rect x="-60" y="0" width="112" height="12" rx="1.5" fill={near} />
              <path d="M-52 6H46" stroke={light} strokeWidth="1" opacity="0.3" />
            </g>
            <g transform={`translate(${ax - 2} ${ay + 1}) rotate(-5)`}>
              <path d="M0 -24C-13 -37 -41 -30 -41 -3C-41 21 -24 39 -12 39C-6 39 -5 36 0 36S6 39 12 39C24 39 41 21 41 -3C41 -30 13 -37 0 -24Z" fill={`url(#${id}-skin)`} />
              <path d="M0 -22C0 -34 4 -42 12 -48" stroke={near} strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M-12 -25Q0 -17 12 -25" stroke={near} strokeWidth="2" opacity="0.45" fill="none" />
              <path d="M-31 -6C-30 -17 -23 -23 -14 -23C-21 -18 -26 -13 -27 -5Z" fill={light} opacity="0.75" />
            </g>
            {feather(196, 62, 38, 0.95)}
            {feather(172, 116, -28, 0.7)}
            {feather(370, 128, 62, 0.8)}
          </g>
        </>
      );
    }

    // A saucer, and the cone of light it drops.
    case "ufo": {
      const ux = 300;
      const uy = 150;
      return (
        <>
          <path d={`M${ux - 14} ${uy + 6}L${ux - 46} ${H}h92L${ux + 14} ${uy + 6}Z`} fill={light} opacity="0.22" />
          <ellipse cx={ux} cy={uy - 7} rx="16" ry="12" fill={light} opacity="0.75" />
          <ellipse cx={ux} cy={uy} rx="40" ry="9" fill={near} />
          <ellipse cx={ux} cy={uy - 1.5} rx="40" ry="7" fill="none" stroke={light} strokeWidth="1" opacity="0.5" />
          {[-24, -8, 8, 24].map((dx) => (
            <circle key={dx} cx={ux + dx} cy={uy + 2} r="1.8" fill={light} />
          ))}
        </>
      );
    }

    // A small ship crossing the dark, its burn behind it.
    case "rocket":
      return (
        <g transform="translate(-6 -52) rotate(-28 236 196)">
          <path d="M150 196h62" stroke={light} strokeWidth="5" strokeLinecap="round" opacity="0.25" />
          <path d="M184 196h30" stroke={light} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <path fill={light} d="M214 187h30c10 0 18 5 22 9-4 4-12 9-22 9h-30Z" />
          <path fill={accent} d="M214 187l-10-9v36l10-9Z" />
          <circle cx="246" cy="196" r="3.6" fill={near} />
        </g>
      );

    // Chimneys, their smoke, and a wheel that never stops.
    case "factory": {
      const fy = 200;
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} fill={light} opacity={0.2 - i * 0.04}>
              <circle cx={x - 22 + i * 26} cy={fy - 92 - i * 6} r={9 + i * 2} />
              <circle cx={x - 12 + i * 26} cy={fy - 108 - i * 8} r={12 + i * 2} />
            </g>
          ))}
          <g fill={near}>
            <rect x={x - 28} y={fy - 80} width="11" height="82" />
            <rect x={x - 2} y={fy - 92} width="11" height="94" />
            <rect x={x + 24} y={fy - 70} width="11" height="72" />
            <path d={`M${x - 46} ${fy + 2}V${fy - 34}l22 12v-12l22 12v-12l22 12v-12l22 12v22Z`} />
          </g>
          {[-34, -12, 10, 32].map((dx) => (
            <rect key={dx} x={x + dx} y={fy - 12} width="7" height="6" {...glint} />
          ))}
        </>
      );
    }

    // A great dome between two minarets.
    case "domes":
      return (
        <>
          {mound}
          <g fill={near}>
            <rect x={x - 34} y={base - 30} width="68" height="36" />
            <path d={`M${x - 26} ${base - 30}c-8-22 8-38 26-52 18 14 34 30 26 52Z`} />
            <rect x={x - 1.5} y={base - 96} width="3" height="16" />
            <rect x={x - 56} y={base - 100} width="9" height="106" />
            <path d={`M${x - 58} ${base - 100}h13l-6.5-16Z`} />
            <rect x={x + 47} y={base - 100} width="9" height="106" />
            <path d={`M${x + 45} ${base - 100}h13l-6.5-16Z`} />
            <rect x={x - 59} y={base - 74} width="15" height="4" />
            <rect x={x + 44} y={base - 74} width="15" height="4" />
          </g>
          <path d={`M${x - 6} ${base + 6}v-18a6 6 0 0 1 12 0v18Z`} {...glint} />
        </>
      );

    // A saguaro, arms up.
    case "cactus":
      return (
        <>
          <path d={flock([[206, 70, 11], [228, 54, 7], [190, 94, 6]])} stroke={near} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {mound}
          <g fill="none" stroke={near} strokeLinecap="round" strokeLinejoin="round">
            <path d={`M${x} ${base + 6}V${base - 104}`} strokeWidth="19" />
            <path d={`M${x} ${base - 36}h-28v-34`} strokeWidth="13" />
            <path d={`M${x} ${base - 56}h26v-30`} strokeWidth="13" />
          </g>
          {/* The low sun catching one side of it. */}
          <g fill="none" stroke={light} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.55">
            <path d={`M${x - 6} ${base - 106}V${base - 46}M${x - 6} ${base - 28}V${base - 4}`} />
            <path d={`M${x - 32} ${base - 70}V${base - 38}M${x + 22} ${base - 86}V${base - 62}`} />
          </g>
          {/* What is left of a fence. */}
          <g stroke={near} strokeLinecap="round" fill="none">
            <path d={`M${x - 84} ${base + 20}v-30M${x - 58} ${base + 12}v-32M${x + 62} ${base + 14}v-32`} strokeWidth="5" />
            <path d={`M${x - 96} ${base - 2}L${x - 58} ${base - 10}M${x - 96} ${base + 8}L${x - 58} ${base}`} strokeWidth="2.6" />
          </g>
        </>
      );

    // Raw crystals breaking out of the ground, the tallest lit from inside.
    case "gems":
      return (
        <>
          <defs>
            <radialGradient id={`${id}-gem`}>
              <stop offset="0" stopColor={accent} stopOpacity="0.7" />
              <stop offset="1" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={x - 2} cy={base - 56} r="78" fill={`url(#${id}-gem)`} />
          <path
            fill={accent}
            d={`M${x - 17} ${base + 12}L${x - 20} ${base - 70}L${x - 4} ${base - 110}L${x + 13} ${base - 76}L${x + 15} ${base + 12}Z`}
          />
          <path
            fill={light}
            opacity="0.5"
            d={`M${x - 17} ${base + 12}L${x - 20} ${base - 70}L${x - 4} ${base - 110}L${x - 5} ${base + 12}Z`}
          />
          {mound}
          <g fill={near}>
            <path d={`M${x - 44} ${base + 10}L${x - 53} ${base - 30}L${x - 43} ${base - 50}L${x - 29} ${base - 36}L${x - 22} ${base + 10}Z`} />
            <path d={`M${x + 16} ${base + 10}L${x + 27} ${base - 50}L${x + 40} ${base - 68}L${x + 48} ${base - 48}L${x + 38} ${base + 10}Z`} />
            <path d={`M${x + 42} ${base + 12}L${x + 54} ${base - 16}L${x + 63} ${base - 23}L${x + 66} ${base - 8}L${x + 57} ${base + 12}Z`} />
          </g>
          <g stroke={light} strokeWidth="1.2" strokeLinecap="round" opacity="0.4">
            <path d={`M${x - 43} ${base - 50}L${x - 36} ${base + 4}`} />
            <path d={`M${x + 40} ${base - 68}L${x + 30} ${base + 4}`} />
          </g>
        </>
      );

    // A longship under sail, shields along the rail, on the orb's road of light.
    case "longship": {
      const wy = 236;
      return (
        <g transform={`translate(${x} ${wy}) scale(1.32) translate(${-x} ${-wy})`}>
          <ellipse cx={x} cy={wy + 7} rx="56" ry="4.5" fill={near} opacity="0.45" />
          <path
            fill={light}
            opacity="0.92"
            d={`M${x - 28} ${wy - 84}H${x + 28}Q${x + 32} ${wy - 60} ${x + 25} ${wy - 36}Q${x} ${wy - 29} ${x - 25} ${wy - 36}Q${x - 32} ${wy - 60} ${x - 28} ${wy - 84}Z`}
          />
          <g fill={accent}>
            <path d={`M${x - 18} ${wy - 84}h11V${wy - 32.6}L${x - 18} ${wy - 34}Z`} />
            <path d={`M${x + 7} ${wy - 84}h11V${wy - 34}L${x + 7} ${wy - 32.6}Z`} />
          </g>
          <g fill={near}>
            <rect x={x - 1.6} y={wy - 94} width="3.2" height="88" />
            <rect x={x - 31} y={wy - 87} width="62" height="3.4" rx="1.7" />
            <path
              d={`M${x - 62} ${wy - 34}C${x - 58} ${wy - 12} ${x - 46} ${wy + 3} ${x - 28} ${wy + 3}H${x + 28}C${x + 46} ${wy + 3} ${x + 58} ${wy - 14} ${x + 62} ${wy - 40}c1-7 9-8 11-2l-5 1c-1-2-2-1-2 2C${x + 63} ${wy - 12} ${x + 50} ${wy - 9} ${x + 36} ${wy - 9}H${x - 36}C${x - 48} ${wy - 9} ${x - 56} ${wy - 18} ${x - 58} ${wy - 34}Z`}
            />
          </g>
          {[-30, -18, -6, 6, 18, 30].map((dx, i) => (
            <circle key={dx} cx={x + dx} cy={wy - 8} r="4.3" fill={i % 2 ? accent : light} stroke={near} strokeWidth="1.2" />
          ))}
          <path d={`M${x - 46} ${wy + 5}h92`} stroke={light} strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    }

    // A cabin with its window lit and its chimney going: somewhere to stay.
    case "cabin": {
      // Lights strung from the gable to a post, high enough to clear the title.
      const bulbs = Array.from({ length: 7 }, (_, i) => {
        const t = (i + 0.5) / 7;
        return { x: -4 - t * 114, y: -72 + t * 8 + 56 * t * (1 - t) };
      });
      return (
        <>
          <circle cx={x - 8} cy={base - 14} r="150" fill={`url(#${id}-halo)`} opacity="0.42" />
          {mound}
          <g transform={`translate(${x} ${base + 4}) scale(1.16)`}>
            {[0, 1, 2, 3].map((i) => (
              <g key={i} className="art-bubble" style={{ animationDelay: `${-i * 1.3}s` }}>
                <circle cx={20 + (i % 2) * 5 + i * 3} cy={-78 - i * 12} r={5 + i * 2.4} fill={light} opacity={0.34 - i * 0.06} />
              </g>
            ))}
            {/* The light the house throws on the ground. */}
            <path d="M-21 8L-46 32H6L-2 8Z" fill={light} opacity="0.2" />
            <path d="M8 8L2 34H42L22 8Z" fill={light} opacity="0.26" />
            <g fill={near}>
              <rect x="14" y="-70" width="11" height="28" />
              <rect x="11.5" y="-73" width="16" height="5" rx="1" />
              <path d="M-50 -27L0 -74L50 -27Z" />
              <rect x="-34" y="-32" width="68" height="42" />
              <rect x="-120" y="-66" width="3.4" height="90" rx="1.6" />
            </g>
            <path d="M-50 -27L0 -74L50 -27" stroke={light} strokeWidth="1.6" strokeLinejoin="round" fill="none" opacity="0.5" />
            <circle cy="-46" r="8" fill={light} opacity="0.95" />
            <path d="M0 -54v16M-8 -46h16" stroke={near} strokeWidth="1.4" />
            <rect x="-24" y="-23" width="22" height="18" rx="1.5" fill={light} />
            <path d="M-24 -23h6q0 9 -6 13ZM-2 -23h-6q0 9 6 13Z" fill={accent} opacity="0.55" />
            <path d="M-13 -23v18M-24 -14h22" stroke={near} strokeWidth="1.6" />
            <rect x="-26" y="-5" width="26" height="3" rx="1" fill={light} opacity="0.35" />
            <path d="M8 10v-25a7 7 0 0 1 14 0v25Z" fill={light} opacity="0.75" />
            <circle cx="19" cy="-3" r="1.2" fill={near} />
            <path d="M-4 -72Q-61 -40 -118 -64" stroke={near} strokeWidth="1.4" fill="none" />
            {bulbs.map((b, i) => (
              <g key={i}>
                <circle cx={b.x} cy={b.y} r="6" fill={light} opacity="0.22" />
                <circle className="art-twinkle" style={{ animationDelay: `${-i * 0.7}s` }} cx={b.x} cy={b.y} r="2.3" fill={light} />
              </g>
            ))}
          </g>
        </>
      );
    }

    // A comet crossing, its tail behind it.
    case "comet": {
      const cx = 318;
      const cy = 112;
      return (
        <>
          <defs>
            <linearGradient id={`${id}-tail`} gradientUnits="userSpaceOnUse" x1={cx} y1={cy} x2={cx - 104} y2={cy - 72}>
              <stop offset="0" stopColor={light} stopOpacity="0.85" />
              <stop offset="1" stopColor={light} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M${cx + 3} ${cy - 5}L${cx - 112} ${cy - 62}L${cx - 96} ${cy - 84}L${cx - 4} ${cy + 4}Z`} fill={`url(#${id}-tail)`} opacity="0.55" />
          <path d={`M${cx + 1} ${cy - 3}L${cx - 92} ${cy - 66}L${cx - 88} ${cy - 71}L${cx - 2} ${cy + 2}Z`} fill={`url(#${id}-tail)`} />
          <circle cx={cx} cy={cy} r="17" fill={light} opacity="0.25" />
          <circle cx={cx} cy={cy} r="7" fill={light} />
        </>
      );
    }

    // Under the sea: the light coming down from the surface in shafts, and a
    // diver going down into the blue, the torch ahead and their breath going
    // up. The scene's sky is the water — lighter above, deep below.
    case "diver": {
      const dx = 296;
      const dy = 150;
      return (
        <>
          <defs>
            <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={light} stopOpacity="0.3" />
              <stop offset="1" stopColor={light} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" x1="-16" y1="0" x2="-172" y2="0">
              <stop offset="0" stopColor={light} stopOpacity="0.55" />
              <stop offset="1" stopColor={light} stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="art-rays" fill={`url(#${id}-ray)`}>
            <path d="M206 0h18L150 236h-10Z" />
            <path d="M258 0h30L196 250h-16Z" />
            <path d="M324 0h14L262 220h-8Z" />
            <path d="M372 0h24L300 244h-14Z" />
          </g>
          {/* The surface, seen from under it. */}
          <path d={`M-10 14${" q12 -5 24 0".repeat(18)}`} stroke={light} strokeWidth="1.2" fill="none" opacity="0.3" />
          <g transform={`translate(${dx} ${dy}) rotate(-34) scale(1.12)`}>
            <path d="M-16 4L-172 -30V58L-16 10Z" fill={`url(#${id}-beam)`} />
            <g fill={near}>
              <circle r="7.5" />
              <rect x="4" y="-7" width="38" height="14" rx="7" />
              <rect x="10" y="-14.5" width="24" height="8" rx="4" />
              <path d="M64 -9.5L88 -17L85 -3.5Z" />
              <path d="M62 4.5L86 9L77 20Z" />
              <rect x="-21" y="5" width="10" height="5.5" rx="2" />
            </g>
            <g stroke={near} strokeWidth="5.4" strokeLinecap="round" fill="none">
              <path d="M9 3L-11 8" />
              <path d="M40 -2L66 -6" />
              <path d="M40 3L64 8" />
            </g>
            <circle cx="-20.5" cy="7.7" r="2.2" fill={light} />
            <rect x="-6.5" y="-4.5" width="5" height="4" rx="1.5" fill={light} opacity="0.7" />
          </g>
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              className="art-bubble"
              style={{ animationDelay: `${(-i * 1.3).toFixed(1)}s` }}
              cx={dx + (i % 2 ? 1 : -5)}
              cy={dy - 18 - i * 16}
              r={2 + i * 0.6}
              fill="none"
              stroke={light}
              strokeWidth="1.1"
              opacity={0.8 - i * 0.14}
            />
          ))}
        </>
      );
    }

    // A mirror ball hung from the sky over the rooftops: the only sun in town,
    // throwing its beams and a few flecks of light around.
    case "disco": {
      const cy = 112;
      const rad = 46;
      // Rows of mirrors, narrower towards the poles and the sides. Which ones
      // catch the light goes by position, so it never changes.
      const tiles = [-60, -40, -20, 0, 20, 40, 60].flatMap((lat, row) => {
        const y = Math.sin((lat * Math.PI) / 180) * rad;
        const ring = Math.cos((lat * Math.PI) / 180) * rad;
        return [-75, -50, -25, 0, 25, 50].map((lon, col) => {
          const x1 = Math.sin((lon * Math.PI) / 180) * ring;
          const x2 = Math.sin(((lon + 25) * Math.PI) / 180) * ring;
          const lit = (row * 5 + col * 3) % 7;
          const shade = lit === 0 ? 0.95 : lit < 3 ? 0.5 : 0.16;
          return { key: `${row}-${col}`, x: x1 + 1, y: y - 6, w: Math.max(x2 - x1 - 2, 1), shade: col < 3 ? shade : shade * 0.6 };
        });
      });
      return (
        <>
          <defs>
            <linearGradient id={`${id}-spot`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="190">
              <stop offset="0" stopColor={light} stopOpacity="0.42" />
              <stop offset="1" stopColor={light} stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}-ball`}>
              <circle r={rad - 1.5} />
            </clipPath>
          </defs>
          <g transform={`translate(${x} ${cy})`}>
            <g className="art-rays" fill={`url(#${id}-spot)`}>
              <path d="M-6 0L-176 150L-128 182Z" />
              <path d="M-4 0L-66 190L-24 190Z" />
              <path d="M4 0L44 190L92 180Z" />
            </g>
            <circle r={rad * 2.1} fill={`url(#${id}-halo)`} opacity="0.42" />
            <path d={`M0 ${-cy}V${-rad}`} stroke={near} strokeWidth="2.4" />
            <rect x="-7" y={-rad - 7} width="14" height="9" rx="2" fill={near} />
            <circle r={rad} fill={near} />
            <g fill={light} clipPath={`url(#${id}-ball)`}>
              {tiles.map((t) => (
                <rect key={t.key} x={t.x} y={t.y} width={t.w} height="12" rx="1.5" opacity={t.shade} />
              ))}
            </g>
          </g>
          <g fill={light}>
            {[[176, 92], [214, 46], [232, 150], [372, 60], [384, 146], [150, 152]].map(([fx, fy], i) => (
              <ellipse key={fx} className="art-twinkle" style={{ animationDelay: `${-i * 0.9}s` }} cx={fx} cy={fy} rx="4.5" ry="3" opacity="0.5" transform={`rotate(-24 ${fx} ${fy})`} />
            ))}
          </g>
        </>
      );
    }

    // A vast pale sphere hanging over the land, broken underneath, its pieces
    // still floating where they came off.
    case "sphere": {
      const cx = 290;
      const cy = 84;
      return (
        <>
          <defs>
            <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0.2" stopColor={light} />
              <stop offset="1" stopColor={accent} />
            </linearGradient>
            <clipPath id={`${id}-whole`}>
              <path d="M-80 -80H80V14L58 22L46 12L34 34L18 26L6 46L-10 34L-24 50L-38 38L-80 60Z" />
            </clipPath>
          </defs>
          <g transform={`translate(${cx} ${cy}) scale(0.84)`}>
            <circle r="128" fill={`url(#${id}-halo)`} opacity="0.5" />
            <g clipPath={`url(#${id}-whole)`}>
              <circle r="64" fill={`url(#${id}-shell)`} />
              <g stroke={near} strokeWidth="1.2" fill="none" opacity="0.28">
                <path d="M-64 -8Q0 14 64 -8" />
                <path d="M-52 -38Q0 -20 52 -38" />
                <path d="M-16 -62Q-34 0 -14 62" />
                <path d="M26 -59Q42 -10 30 40" />
              </g>
            </g>
            <g fill={light} opacity="0.85">
              <path d="M44 24L58 30L50 44L38 38Z" />
              <path d="M20 40L32 44L26 60L14 54Z" />
              <path d="M-8 50L4 56L-4 70L-14 62Z" />
              <path d="M36 58L43 62L38 70L32 66Z" />
              <path d="M10 72L16 75L12 83L6 79Z" />
            </g>
          </g>
        </>
      );
    }

    // A twenty-sided die hung in the night like a moon, and under it the
    // party's camp: a tent and a fire.
    case "dice": {
      const R = 58;
      const at = (deg: number, rad: number) => {
        const a = (deg * Math.PI) / 180;
        return `${(Math.cos(a) * rad).toFixed(1)} ${(-Math.sin(a) * rad).toFixed(1)}`;
      };
      const hex = [90, 30, -30, -90, -150, 150].map((d) => at(d, R));
      const [top, right, left] = [90, -30, -150].map((d) => at(d, R * 0.62));
      return (
        <>
          <g transform="translate(296 104)">
            <circle r={R * 2} fill={`url(#${id}-halo)`} opacity="0.42" />
            <g transform="rotate(-8)">
              <path d={`M${hex.join("L")}Z`} fill={accent} />
              <path d={`M${hex[0]}L${hex[1]}L${top}L${hex[5]}Z`} fill={light} opacity="0.28" />
              <path d={`M${hex[3]}L${right}L${left}Z`} fill={near} opacity="0.35" />
              <path d={`M${top}L${right}L${left}Z`} fill={light} />
              <path
                d={`M${hex.join("L")}ZM${top}L${right}L${left}ZM${hex[0]}L${top}L${hex[1]}L${right}L${hex[2]}M${right}L${hex[3]}L${left}L${hex[4]}M${left}L${hex[5]}L${top}`}
                stroke={near}
                strokeWidth="2"
                strokeLinejoin="round"
                fill="none"
              />
              <text y="11" textAnchor="middle" fontSize="23" fontWeight="800" fill={near}>
                20
              </text>
            </g>
          </g>
          {mound}
          <circle cx={x - 36} cy={base + 4} r="52" fill={`url(#${id}-halo)`} opacity="0.55" />
          <path d={`M${x - 8} ${base + 8}L${x + 24} ${base - 34}L${x + 58} ${base + 10}Z`} fill={near} />
          <path d={`M${x + 12} ${base + 8}L${x + 24} ${base - 24}L${x + 33} ${base + 8}Z`} fill={light} opacity="0.55" />
          <path d={`M${x - 36} ${base - 20}q11 12 7 22h-15q-3 -9 8 -22Z`} fill={light} />
          <path d={`M${x - 50} ${base + 5}l28 -4M${x - 50} ${base + 1}l28 4`} stroke={near} strokeWidth="4" strokeLinecap="round" />
        </>
      );
    }

    default:
      return null;
  }
}

function orb(
  theme: WorkTheme,
  r: Random,
  id: string,
  at?: { x: number; y: number },
): ReactNode {
  const [skyTop, , far, near, light] = theme.colors;
  // Always drawn from the stream, so a given place leaves the size alone.
  const sx = between(r, 262, 318);
  const sy = between(r, 78, 112);
  const cx = at?.x ?? sx;
  const cy = at?.y ?? sy;
  const rad = between(r, 32, 42);
  const halo = (size: number, opacity: number) => (
    <circle className="art-halo" cx={cx} cy={cy} r={rad * size} fill={`url(#${id}-halo)`} opacity={opacity} />
  );

  switch (theme.orb) {
    case "sun":
      return (
        <>
          {halo(3.2, 0.55)}
          <circle cx={cx} cy={cy} r={rad} fill={light} />
        </>
      );
    case "moon":
      return (
        <>
          {halo(2.4, 0.35)}
          <mask id={`${id}-crescent`}>
            <circle cx={cx} cy={cy} r={rad} fill="#fff" />
            <circle cx={cx + rad * 0.5} cy={cy - rad * 0.22} r={rad * 0.92} fill="#000" />
          </mask>
          <circle cx={cx} cy={cy} r={rad} fill={light} mask={`url(#${id}-crescent)`} />
        </>
      );
    case "eclipse":
      return (
        <>
          {halo(3.6, 0.8)}
          <circle cx={cx} cy={cy} r={rad + 3.5} fill={light} />
          <circle cx={cx} cy={cy} r={rad} fill={near} />
        </>
      );
    case "planet": {
      const rx = rad * 1.95;
      const ry = rad * 0.46;
      return (
        <g transform={`rotate(-18 ${cx} ${cy})`}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={light} strokeWidth="3" opacity="0.55" />
          <circle cx={cx} cy={cy} r={rad} fill={`url(#${id}-planet)`} />
          <path
            d={`M${cx - rx} ${cy}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}`}
            fill="none"
            stroke={light}
            strokeWidth="3"
            opacity="0.9"
          />
          <defs>
            <linearGradient id={`${id}-planet`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={light} />
              <stop offset="1" stopColor={far} />
            </linearGradient>
          </defs>
        </g>
      );
    }
    default:
      return <circle cx={cx} cy={cy} r={rad * 3} fill={skyTop} opacity="0" />;
  }
}

/** One flat cloud, `s` times the base size, its foot at (x, y). */
function cloud(x: number, y: number, s: number): string {
  const n = (v: number) => (v * s).toFixed(1);
  return (
    `M${x} ${y}h${n(46)}a${n(9)} ${n(9)} 0 0 0 0 ${n(-18)}h${n(-3)}` +
    `a${n(13)} ${n(13)} 0 0 0 ${n(-24)} ${n(-5)}a${n(10)} ${n(10)} 0 0 0 ${n(-17)} ${n(6)}` +
    `h${n(-2)}a${n(8.5)} ${n(8.5)} 0 0 0 0 ${n(17)}Z`
  );
}

/** Where the home's clouds stand, and how big: clear of the date and the greeting. */
const CLOUDS = [
  { x: 126, y: 70, s: 1.05 },
  { x: 300, y: 142, s: 0.72 },
  { x: 232, y: 34, s: 0.62 },
];

/**
 * A work's poster art: its own small landscape, drawn from its theme and
 * seeded by its title, so two works never share a picture. It fills whatever
 * box it is given, cropping like a photo would — from the left, so a tall
 * poster keeps the orb, which lives on the right.
 */
export function WorkArt({
  work,
  theme: given,
  alive = true,
  fit = "xMaxYMid slice",
  orbAt,
  clouds = false,
  className = "",
  style,
}: {
  work: Pick<Work, "title" | "kind" | "theme">;
  /** A few clouds crossing the sky, slower than you can follow (the home). */
  clouds?: boolean;
  /** To preview a look before it is saved. */
  theme?: WorkTheme;
  /**
   * Whether the scene lives: the orb rises as it arrives and breathes, a few
   * stars twinkle, now and then one falls. Off for thumbnails, where it would
   * only be noise.
   */
  alive?: boolean;
  /** How the scene is cropped to its box: `preserveAspectRatio`. */
  fit?: string;
  /** Puts the orb here (in the 400×300 scene) instead of where the title's seed would. */
  orbAt?: { x: number; y: number };
  className?: string;
  style?: React.CSSProperties;
}) {
  const id = useId().replace(/:/g, "");
  const theme = given ?? themeOf(work);
  const seed = hash(work.title.toLowerCase());

  const ox = orbAt?.x;
  const oy = orbAt?.y;

  // Each part draws from its own stream: changing the orb leaves the land
  // where it was.
  const scene = useMemo(() => {
    const stars = rng(seed ^ 0x51a7);
    return {
      stars: Array.from({ length: 46 }, () => ({
        x: stars() * W,
        y: stars() * 190,
        r: 0.5 + stars() * 1.1,
        o: 0.25 + stars() * 0.65,
      })),
      orb: orb(theme, rng(seed ^ 0x0b0b), id, ox === undefined || oy === undefined ? undefined : { x: ox, y: oy }),
      land: land(theme, rng(seed ^ 0x1a2d), id),
    };
  }, [theme, seed, id, ox, oy]);

  const [skyTop, skyLow, , , light] = theme.colors;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={fit}
      className={`${alive ? "art-alive " : ""}${className}`}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="0.72" stopColor={skyLow} />
        </linearGradient>
        <linearGradient id={`${id}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyLow} stopOpacity="0" />
          <stop offset="0.6" stopColor={skyLow} stopOpacity="0.34" />
          <stop offset="1" stopColor={skyLow} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor={light} stopOpacity="0.9" />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      {theme.stars &&
        scene.stars.map((s, i) => (
          <circle
            key={i}
            // One in three twinkles, each on its own beat.
            className={i % 3 === 0 ? "art-twinkle" : undefined}
            style={i % 3 === 0 ? { animationDelay: `${(-s.o * 9).toFixed(2)}s` } : undefined}
            cx={s.x}
            cy={s.y}
            r={s.r}
            fill={light}
            opacity={s.o}
          />
        ))}
      {theme.stars && (
        <path
          className="art-shoot"
          d="M250 34l-34 12"
          stroke={light}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0"
        />
      )}
      <g className="art-orb">{scene.orb}</g>
      {clouds &&
        CLOUDS.map((c, i) => (
          <path
            key={i}
            className="art-cloud"
            style={{ animationDuration: `${64 + i * 26}s`, animationDelay: `${-i * 19}s` }}
            d={cloud(c.x, c.y, c.s)}
            fill={light}
            // By night they are barely there: a paler patch of sky.
            opacity={(theme.stars ? 0.16 : 0.62) - i * 0.08}
          />
        ))}
      <g className="art-land">
        {scene.land}
        {motif(theme, id)}
      </g>
    </svg>
  );
}
