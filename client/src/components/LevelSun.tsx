/**
 * A place's sun: the level written inside it and, around it, a ring that
 * closes with the progress through that level. One mark where the bands
 * carried two (an icon in a ring on one side, the level on the other), and
 * the thing that travels between the home and the place's own screen.
 *
 * Its colours come from the place (`--orb`, `--orb-ink`: lib/workArt.ts).
 */
export function LevelSun({
  level,
  progress,
  size = 50,
  label,
  still = false,
  className = "",
  style,
}: {
  level: number;
  /** 0..1 through the current level. */
  progress: number;
  /** The sun's own diameter; the ring stands a little way off it. */
  size?: number;
  /** What goes inside instead of the level (a "+20" about to be earned). */
  label?: string;
  /**
   * The ring does not draw itself in from empty on arrival: for a sun whose
   * ring is about to move on its own (a preview, a result).
   */
  still?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const stroke = size >= 80 ? 5 : 3.5;
  const gap = size >= 80 ? 6 : 4;
  const box = size + (gap + stroke) * 2;
  const r = size / 2 + gap + stroke / 2;
  const length = 2 * Math.PI * r;

  return (
    <span
      className={`level-sun ${className}`}
      data-still={still}
      style={
        {
          width: box,
          height: box,
          "--sun": `${size}px`,
          "--len": length,
          ...style,
        } as React.CSSProperties
      }
    >
      <svg viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke="rgb(251 248 242 / 0.3)"
          strokeWidth={stroke}
        />
        <circle
          className="sun-ring"
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke="var(--orb, #fff)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - Math.max(0.02, Math.min(1, progress)))}
        />
      </svg>
      <b aria-label={label ? undefined : `Nivel ${level}`} data-long={label !== undefined}>
        {label ?? level}
      </b>
    </span>
  );
}
