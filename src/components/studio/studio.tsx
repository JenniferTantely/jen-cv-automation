"use client";

import { type FormEvent, useState, useTransition } from "react";
import type { ProposeResult } from "@/app/(studio)/studio/actions";
import { Butterfly } from "@/components/showcase/butterfly";
import type { Change, Value } from "@/lib/metamorphosis/changes";
import { applyCorrections, quotes } from "@/lib/metamorphosis/corrections";
import type { ResumeLang } from "@/lib/resume/schema";
import type { Applied } from "@/lib/studio/session";
import { type StudioDictionary, studioDictionary } from "./dictionary";
import { Preview } from "./preview";

const primary =
  "rounded-full bg-accent px-6 py-2.5 font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-40";
const secondary =
  "rounded-full border border-divider px-6 py-2.5 transition-colors hover:border-accent disabled:opacity-40";
const field =
  "w-full rounded-2xl border border-divider bg-secondary p-4 placeholder:text-muted focus:border-accent";
const card = "rounded-2xl border border-divider bg-secondary/70 p-5";

function lines(value: Value): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.map((item) => `• ${item}`);
  return Object.entries(value).map(([key, item]) => `${key}: ${[item].flat().join(" • ")}`);
}

function Side({ label, value, tone }: { label: string; value: Value; tone: string }) {
  return (
    <div className={`rounded-xl border p-3 text-sm ${tone}`}>
      <p className="mb-1 font-mono text-xs tracking-widest text-muted uppercase">{label}</p>
      {lines(value).map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function ChangeCard({ change, t }: { change: Change; t: StudioDictionary }) {
  return (
    <li className={card}>
      <p className="mb-3 font-mono text-xs text-accent">
        {change.path.join(".")}
        {change.kind === "add" ? ` · ${t.added}` : ""}
      </p>
      <div className="grid gap-3">
        {change.kind === "set" ? (
          <Side label={t.before} value={change.before} tone="border-divider text-muted" />
        ) : null}
        <Side label={t.after} value={change.after} tone="border-accent/60" />
      </div>
    </li>
  );
}

export function Studio({
  propose,
  apply,
}: {
  propose: (sentence: string) => Promise<ProposeResult>;
  apply: (id: string) => Promise<Applied>;
}) {
  const [locale, setLocale] = useState<ResumeLang>("fr");
  const [shown, setShown] = useState<ResumeLang>("fr");
  const [sentence, setSentence] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  const [reply, setReply] = useState("");
  const [result, setResult] = useState<ProposeResult | null>(null);
  const [applied, setApplied] = useState<Applied | "error" | null>(null);
  const [busy, startTransition] = useTransition();
  const t = studioDictionary[locale];

  const wings = busy ? "stirring" : result?.status === "proposal" ? "open" : "folded";

  function ask(extra: string[]) {
    setApplied(null);
    startTransition(async () => {
      // Only what the person typed is sent as a fact, never the words of a question.
      const next = await propose([sentence, ...extra].join("\n")).catch(
        (): ProposeResult => ({ status: "error", message: t.failed }),
      );
      startTransition(() => setResult(next));
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setReplies([]);
    setReply("");
    ask([]);
  }

  function answer(event: FormEvent) {
    event.preventDefault();
    const all = [...replies, reply.trim()];
    setReplies(all);
    setReply("");
    ask(all);
  }

  function confirm(id: string) {
    startTransition(async () => {
      const outcome = await apply(id).catch(() => "error" as const);
      startTransition(() => {
        setApplied(outcome);
        setResult(null);
        if (outcome === "applied") setSentence("");
      });
    });
  }

  // Only the mistakes still in the text area: an answer to a question is not shown there.
  const mistakes =
    result?.status === "question" || result?.status === "proposal"
      ? result.corrections.filter(({ from }) => quotes(sentence, from))
      : [];

  function reset() {
    setResult(null);
    setApplied(null);
    setReplies([]);
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center gap-6">
        <div className="studio-butterfly" data-wings={wings}>
          <Butterfly className="h-24 w-28" />
        </div>
        <div className="flex-1">
          <h1 className="text-4xl font-light tracking-tight">{t.title}</h1>
          <p className="text-muted">{t.intro}</p>
        </div>
        <button
          type="button"
          className={`${secondary} font-mono text-xs uppercase`}
          onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
        >
          {locale === "fr" ? "en" : "fr"}
        </button>
      </header>

      <form onSubmit={submit} className="mt-8 grid gap-3">
        <label htmlFor="sentence" className="font-mono text-xs tracking-widest uppercase">
          {t.label}
        </label>
        <textarea
          id="sentence"
          rows={3}
          maxLength={1500}
          className={field}
          placeholder={t.placeholder}
          value={sentence}
          onChange={(event) => {
            setSentence(event.target.value);
            reset();
          }}
        />
        <div>
          <button type="submit" className={primary} disabled={busy || !sentence.trim()}>
            {t.propose}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-8">
        {busy ? <p className="text-accent">{t.thinking}</p> : null}

        {applied ? <p className={card}>{applied === "error" ? t.failed : t[applied]}</p> : null}

        {!busy && mistakes.length > 0 ? (
          <div className={`${card} mb-4`}>
            <p>{t.mistakes}</p>
            <ul className="mt-2 text-sm">
              {mistakes.map(({ from, to }) => (
                <li key={`${from}-${to}`}>
                  <del className="text-muted">{from}</del>{" "}
                  <ins className="text-accent no-underline">{to}</ins>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={`${secondary} mt-3`}
              onClick={() => setSentence(applyCorrections(sentence, mistakes))}
            >
              {t.correct}
            </button>
          </div>
        ) : null}

        {!busy && result?.status === "question" ? (
          <form onSubmit={answer} className={`${card} grid gap-3`}>
            <label htmlFor="reply" className="text-lg">
              {result.question}
            </label>
            <input
              id="reply"
              className={field}
              aria-describedby="reply-hint"
              value={reply}
              onChange={(event) => setReply(event.target.value)}
            />
            <p id="reply-hint" className="text-xs text-muted">
              {t.answer}
            </p>
            <div>
              <button type="submit" className={primary} disabled={!reply.trim()}>
                {t.send}
              </button>
            </div>
          </form>
        ) : null}

        {!busy && result?.status === "rejected" ? (
          <div className={card}>
            <p>{t.rejected}</p>
            <p className="mt-1 text-sm">{t.hint}</p>
            <ul className="mt-2 list-disc pl-5 text-sm text-muted">
              {result.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {!busy && result?.status === "error" ? (
          <p role="alert" className={card}>
            {result.message}
          </p>
        ) : null}

        {result?.status === "proposal" ? (
          <section className="grid gap-8">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={primary}
                disabled={busy}
                onClick={() => confirm(result.id)}
              >
                {t.apply}
              </button>
              <button type="button" className={secondary} disabled={busy} onClick={reset}>
                {t.cancel}
              </button>
              <fieldset className="ml-auto flex gap-2">
                <legend className="sr-only">{t.preview}</legend>
                {(["fr", "en"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={shown === lang}
                    className={`${secondary} font-mono text-xs uppercase aria-pressed:border-accent aria-pressed:bg-tertiary`}
                    onClick={() => setShown(lang)}
                  >
                    {lang}
                  </button>
                ))}
              </fieldset>
            </div>
            <div className="grid items-start gap-8 lg:grid-cols-[1fr_auto]">
              <div>
                <h2 className="mb-3 text-xl font-light">{t.changes}</h2>
                <ul className="grid gap-4">
                  {result.changes[shown].map((change) => (
                    <ChangeCard key={change.path.join(".")} change={change} t={t} />
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="mb-3 text-xl font-light">{t.preview}</h2>
                <Preview key={`${result.id}-${shown}`} resume={result.resumes[shown]} t={t} />
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
