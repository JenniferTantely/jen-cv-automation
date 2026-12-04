"use client";

import { useEffect, useState } from "react";
import type { ResumeLang } from "@/lib/resume/schema";
import type { Side } from "@/lib/studio/diff";
import type { StudioDictionary } from "./dictionary";

type Printed = { url: string; pages: number };
type State = { status: "loading" } | { status: "failed" } | Printed;

/** The PDFs already received, so that going back and forth does not print them again. */
export type PrintedCache = Map<string, Printed>;

/** The printed PDF, in the viewer of the browser: it zooms, scrolls and downloads. */
export function Preview({
  id,
  lang,
  side,
  marks,
  revision,
  cache,
  onShorten,
  t,
}: {
  id: string;
  lang: ResumeLang;
  side: Side;
  marks: boolean;
  revision: number;
  cache: PrintedCache;
  /** Offered when the resume no longer fits on one page. */
  onShorten: () => void;
  t: StudioDictionary;
}) {
  const query = new URLSearchParams({ v: String(revision) });
  if (side === "before") query.set("before", "1");
  if (marks) query.set("marks", "1");
  const address = `/studio/pdf/${id}/${lang}?${query}`;
  const [state, setState] = useState<State>(() => cache.get(address) ?? { status: "loading" });

  useEffect(() => {
    if (cache.has(address)) return;
    const abort = new AbortController();
    fetch(address, { signal: abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const blob = await response.blob();
        if (abort.signal.aborted) return;
        const printed = {
          url: URL.createObjectURL(blob),
          pages: Number(response.headers.get("x-pages")),
        };
        cache.set(address, printed);
        setState(printed);
      })
      .catch(() => {
        if (!abort.signal.aborted) setState({ status: "failed" });
      });
    return () => abort.abort();
  }, [address, cache]);

  if ("status" in state) {
    const failed = state.status === "failed";
    return (
      <div
        role={failed ? "alert" : "status"}
        className="flex min-h-96 flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-divider text-sm text-muted"
      >
        {failed ? null : (
          <span
            aria-hidden="true"
            className="size-10 animate-spin rounded-full border-4 border-divider border-t-accent motion-reduce:animate-none"
          />
        )}
        <p>{failed ? t.previewFailed : t.printing}</p>
      </div>
    );
  }

  const over = state.pages > 1;
  return (
    <div className="flex min-h-96 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
        <p role={over ? "alert" : "status"} className={over ? "text-red-300" : "text-muted"}>
          {over ? t.overflow.replace("{pages}", String(state.pages)) : t.fits}
        </p>
        {over ? (
          <button type="button" className="text-accent underline" onClick={onShorten}>
            {t.shorten}
          </button>
        ) : null}
        <a href={state.url} target="_blank" className="ml-auto text-accent" rel="noopener">
          {t.open}
        </a>
      </div>
      <iframe
        title={t.preview}
        src={`${state.url}#navpanes=0&view=FitH`}
        className="w-full flex-1 rounded-xl border border-divider bg-white"
      />
    </div>
  );
}
