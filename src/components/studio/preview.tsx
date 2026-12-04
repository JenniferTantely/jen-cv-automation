"use client";

import { useEffect, useRef, useState } from "react";
import { overflowMm } from "@/components/resume/overflow";
import { Resume } from "@/components/resume/resume";
import type { Resume as ResumeData } from "@/lib/resume/schema";
import type { StudioDictionary } from "./dictionary";

const SCALE = 0.62;

/** The real resume, scaled down, with the one page check. */
export function Preview({ resume, t }: { resume: ResumeData; t: StudioDictionary }) {
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const sheet = frame.current?.querySelector<HTMLElement>(".resume");
    if (!sheet || typeof ResizeObserver === "undefined") return;
    // offset sizes ignore the scaling, which is what the printed page will use.
    const measure = () => setSize({ width: sheet.offsetWidth, height: sheet.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  const excess = overflowMm(size.height);

  return (
    <div>
      {size.height > 0 ? (
        <p
          role={excess ? "alert" : "status"}
          className={`mb-3 font-mono text-xs ${excess ? "text-red-300" : "text-muted"}`}
        >
          {excess ? t.overflow.replace("{mm}", String(excess)) : t.fits}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <div
          style={
            size.height
              ? { width: size.width * SCALE, height: size.height * SCALE }
              : { zoom: SCALE }
          }
        >
          <div
            ref={frame}
            className="w-max origin-top-left"
            style={size.height ? { transform: `scale(${SCALE})` } : undefined}
          >
            <Resume resume={resume} />
          </div>
        </div>
      </div>
    </div>
  );
}
