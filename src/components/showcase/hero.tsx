import type { CSSProperties } from "react";
import type { Dictionary } from "@/lib/showcase/dictionaries/en";
import { REPOSITORY_URL } from "@/lib/showcase/site";
import { Butterfly } from "./butterfly";

type Flyer = {
  left: string;
  top: string;
  size: number;
  /** How far the layer travels while scrolling the first screen, in px. */
  depth: number;
  tilt: number;
  sway: number;
  delay: string;
  /** Shown on phones too: the others would crowd the title. */
  small?: boolean;
};

// Bigger and nearer butterflies travel further than the small, far ones.
const FLYERS: Flyer[] = [
  { left: "7%", top: "14%", size: 46, depth: 90, tilt: -12, sway: 14, delay: "0s", small: true },
  {
    left: "85%",
    top: "17%",
    size: 66,
    depth: 150,
    tilt: 10,
    sway: -18,
    delay: "1.2s",
    small: true,
  },
  { left: "17%", top: "70%", size: 30, depth: 40, tilt: 8, sway: 10, delay: "2.1s" },
  { left: "76%", top: "66%", size: 40, depth: 70, tilt: -8, sway: -12, delay: "0.6s", small: true },
  { left: "93%", top: "47%", size: 24, depth: 30, tilt: 14, sway: -8, delay: "1.8s" },
  { left: "3%", top: "48%", size: 22, depth: 24, tilt: -10, sway: 8, delay: "2.6s" },
  { left: "61%", top: "11%", size: 20, depth: 20, tilt: 6, sway: 6, delay: "3.1s" },
];

const buttonBase =
  "inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-colors";

function delayed(seconds: number): CSSProperties {
  return { animationDelay: `${seconds}s` };
}

export function Hero({ t }: { t: Dictionary["hero"] }) {
  return (
    <section className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-6 pt-28 pb-20">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="showcase-grid absolute inset-0" />
        <div
          className="hero-parallax hero-haze absolute top-1/2 left-1/2 size-[70rem] max-w-[160vw] -translate-x-1/2 -translate-y-1/3"
          style={{ "--depth": 40 } as CSSProperties}
        />
        {FLYERS.map((flyer) => (
          <div
            key={flyer.left + flyer.top}
            className={`hero-parallax absolute ${flyer.small ? "" : "hidden md:block"}`}
            style={{ left: flyer.left, top: flyer.top, "--depth": flyer.depth } as CSSProperties}
          >
            <div
              className="hero-float"
              style={
                {
                  "--tilt": `${flyer.tilt}deg`,
                  "--sway": `${flyer.sway}px`,
                  animationDelay: flyer.delay,
                } as CSSProperties
              }
            >
              <Butterfly
                delay={flyer.delay}
                style={{ width: flyer.size, height: flyer.size * (50 / 60) }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
        <p className="rise-in inline-flex items-center gap-2 rounded-full border border-divider bg-tertiary/60 px-4 py-1.5 font-mono text-xs tracking-widest text-muted uppercase backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-accent" />
          {t.eyebrow}
        </p>

        <h1
          className="rise-in mt-8 text-5xl leading-[1.05] font-light tracking-tight text-balance sm:text-7xl"
          style={delayed(0.1)}
        >
          {t.titleLead}{" "}
          <span className="relative inline-block bg-gradient-to-r from-white via-accent-hover to-accent bg-clip-text text-transparent">
            {t.titleAccent}
            <Butterfly className="absolute -top-[0.3em] -right-[0.4em] w-[0.6em]" delay="-0.3s" />
          </span>
        </h1>

        <p className="rise-in mt-8 max-w-xl text-lg text-muted text-pretty" style={delayed(0.25)}>
          {t.subtitle}
        </p>

        <div className="rise-in mt-10 flex flex-col gap-3 sm:flex-row" style={delayed(0.4)}>
          <a href="#how" className={`${buttonBase} bg-accent text-on-accent hover:bg-accent-hover`}>
            {t.primary}
          </a>
          <a
            href={REPOSITORY_URL}
            className={`${buttonBase} border border-divider bg-tertiary/60 text-white backdrop-blur-sm hover:bg-tertiary`}
          >
            {t.secondary}
          </a>
        </div>
      </div>
    </section>
  );
}
