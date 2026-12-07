/** Where the living stars sit, in % of the screen, and each one's own beat. */
const STARS = [
  [8, 6, 4.2, 0], [27, 14, 6.5, 1.4], [46, 4, 5.1, 2.6], [63, 19, 7.2, 0.7],
  [88, 9, 4.8, 3.1], [15, 33, 6.1, 2.2], [78, 37, 5.4, 4], [38, 48, 7.6, 1.1],
  [93, 56, 4.4, 2.9], [6, 62, 6.8, 3.6], [55, 71, 5.7, 0.4], [24, 83, 7.1, 1.9],
] as const;

/**
 * The few stars of the night theme that move (the rest are printed on the
 * ground, index.css): a dozen that breathe out of step and one that falls
 * across a corner twice a minute. Decoration only, hidden in the day theme.
 */
export function NightSky() {
  return (
    <div className="night-sky" aria-hidden="true">
      {STARS.map(([x, y, beat, delay], i) => (
        <i
          key={i}
          style={{
            left: `${x}%`,
            top: `${y}%`,
            animationDuration: `${beat}s`,
            animationDelay: `${delay}s`,
          }}
        />
      ))}
      <b />
    </div>
  );
}
