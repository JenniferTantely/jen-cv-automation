import { type CSSProperties, useId } from "react";

// The portfolio butterfly, three-quarter view, wings open in a V. Only the wings move: the
// group that carries them closes toward the body (scaleX around x=30), which gives the
// flap. The animations live in showcase.css so reduced motion can turn them off.

function WingPair({ fill }: { fill: string }) {
  return (
    <>
      <path
        d="M30 35L9 1L4 6L2 15L6 24L17 31Z"
        fill={fill}
        stroke="var(--butterfly-sheen)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <path
        d="M30 37L12 30L6 34L8 41L15 47L23 45Z"
        fill={fill}
        stroke="var(--butterfly-sheen)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <path d="M29 34L9 3L5 11Z" fill="var(--butterfly-sheen)" fillOpacity="0.7" />
      <path d="M29 37L8 35L13 43Z" fill="var(--butterfly-sheen)" fillOpacity="0.6" />
      <path
        d="M30 35L9 2M30 35L3 10M30 35L4 20M30 35L12 28M30 37L7 35M30 37L15 46"
        fill="none"
        stroke="var(--butterfly-vein)"
        strokeOpacity="0.6"
        strokeWidth="0.3"
      />
      <g fill="var(--butterfly-dust)">
        <circle cx="1.2" cy="13" r="0.4" />
        <circle cx="2.5" cy="19" r="0.3" />
        <circle cx="4.5" cy="26" r="0.35" />
        <circle cx="6" cy="44" r="0.3" />
      </g>
    </>
  );
}

// Fairy dust: starts near the wings, drifts down and outward, staggered so it flows.
const DUST = [
  { cx: 8, cy: 12, dx: -5, dy: 12, delay: "0s" },
  { cx: 6, cy: 30, dx: -4, dy: 14, delay: "0.6s" },
  { cx: 14, cy: 42, dx: -2, dy: 12, delay: "1.2s" },
  { cx: 52, cy: 13, dx: 5, dy: 12, delay: "0.3s" },
  { cx: 52, cy: 31, dx: 4, dy: 14, delay: "0.9s" },
  { cx: 45, cy: 42, dx: 2, dy: 12, delay: "1.5s" },
];

export function Butterfly({
  className,
  delay = "0s",
  style,
}: {
  className?: string;
  delay?: string;
  style?: CSSProperties;
}) {
  // One id per instance: several butterflies live on the page.
  const gradientId = useId();
  const fill = `url(#${gradientId})`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 60 50"
      overflow="visible"
      className={className}
      style={{ filter: "var(--butterfly-glow)", ...style }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" style={{ stopColor: "var(--butterfly-wing-light)" }} />
          <stop offset="0.6" style={{ stopColor: "var(--butterfly-wing-mid)" }} />
          <stop offset="1" style={{ stopColor: "var(--butterfly-wing-deep)" }} />
        </linearGradient>
      </defs>
      <g className="butterfly-wings" style={{ animationDelay: delay }}>
        {/* the right wing is narrower: three-quarter effect */}
        <g transform="matrix(-0.8 0 0 0.92 54 3)">
          <WingPair fill={fill} />
        </g>
        <WingPair fill={fill} />
      </g>
      <g fill="var(--butterfly-dust)">
        {DUST.map(({ cx, cy, dx, dy, delay: dustDelay }) => (
          <circle
            key={`${cx}-${cy}`}
            className="fairy-dust"
            cx={cx}
            cy={cy}
            r="0.6"
            style={
              { "--dx": `${dx}px`, "--dy": `${dy}px`, animationDelay: dustDelay } as CSSProperties
            }
          />
        ))}
      </g>
      <path d="M30 32L31.2 36L30 44L28.8 36Z" fill="var(--butterfly-body)" />
      <path
        d="M29.6 32.5C27 27 22 24 16 23M30.4 32.5C33 27 37 25 42 25"
        fill="none"
        stroke="var(--butterfly-body)"
        strokeWidth="0.45"
        strokeLinecap="round"
      />
      <circle cx="16" cy="23" r="0.8" fill="var(--butterfly-sheen)" />
      <circle cx="42" cy="25" r="0.8" fill="var(--butterfly-sheen)" />
    </svg>
  );
}
