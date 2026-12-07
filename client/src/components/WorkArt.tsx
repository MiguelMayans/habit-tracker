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
      const front = Array.from({ length: 8 }, (_, i) =>
        pine(i * 56 + between(r, -14, 14), 286 + between(r, -4, 8), between(r, 80, 150)),
      );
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
      return (
        <>
          <path d={roll(r, 226, 26, 3)} fill={far} />
          {haze}
          {/* One tree, alone on the near hill. */}
          <path d={`M${x} 262V214`} stroke={near} strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx={x} cy="204" rx="19" ry="23" fill={near} />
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
          {blocks.map((b, i) => (
            <rect key={i} x={b.x} y={horizon - b.h} width={b.w} height={b.h + 2} fill={far} />
          ))}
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

function orb(theme: WorkTheme, r: Random, id: string): ReactNode {
  const [skyTop, , far, near, light] = theme.colors;
  const cx = between(r, 262, 318);
  const cy = between(r, 78, 112);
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
  className = "",
  style,
}: {
  work: Pick<Work, "title" | "kind" | "theme">;
  /** To preview a look before it is saved. */
  theme?: WorkTheme;
  /**
   * Whether the scene lives: the orb rises as it arrives and breathes, a few
   * stars twinkle, now and then one falls. Off for thumbnails, where it would
   * only be noise.
   */
  alive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const id = useId().replace(/:/g, "");
  const theme = given ?? themeOf(work);
  const seed = hash(work.title.toLowerCase());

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
      orb: orb(theme, rng(seed ^ 0x0b0b), id),
      land: land(theme, rng(seed ^ 0x1a2d), id),
    };
  }, [theme, seed, id]);

  const [skyTop, skyLow, , , light] = theme.colors;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMaxYMid slice"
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
      <g className="art-land">{scene.land}</g>
    </svg>
  );
}
