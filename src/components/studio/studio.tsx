"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import { Butterfly } from "@/components/showcase/butterfly";
import type { ResumeLang } from "@/lib/resume/schema";
import type { Answer, Summary, View } from "@/lib/studio/conversation";
import type { Side } from "@/lib/studio/diff";
import { studioDictionary } from "./dictionary";
import { Message } from "./message";
import { Placeholder } from "./placeholder";
import { Preview, type PrintedCache } from "./preview";
import { primary, secondary, toggle } from "./styles";

export interface StudioActions {
  send: (
    id: string | null,
    text: string,
    language: ResumeLang,
    answers?: Answer[],
  ) => Promise<View>;
  apply: (id: string) => Promise<View>;
  undo: (id: string) => Promise<View>;
  drop: (id: string) => Promise<View>;
  open: (id: string) => Promise<View | null>;
  list: () => Promise<Summary[]>;
}

/** The conversation on one side, the resume it is shaping on the other. */
export function Studio({ actions }: { actions: StudioActions }) {
  const [locale, setLocale] = useState<ResumeLang>("fr");
  const [chat, setChat] = useState<View | null>(null);
  const [past, setPast] = useState<Summary[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();
  const [lang, setLang] = useState<ResumeLang>("fr");
  const [side, setSide] = useState<Side>("after");
  const [marked, setMarked] = useState(true);
  const [printed] = useState<PrintedCache>(() => new Map());
  const composer = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const t = studioDictionary[locale];

  const count = chat?.messages.length ?? 0;
  useEffect(() => {
    if (count || sending) end.current?.scrollIntoView?.({ block: "end" });
  }, [count, sending]);

  function run(action: () => Promise<View | null>, onFail?: () => void) {
    setFailed(false);
    startTransition(async () => {
      const next = await action().catch(() => null);
      startTransition(() => {
        setSending(null);
        if (next) setChat(next);
        else {
          setFailed(true);
          onFail?.();
        }
      });
    });
  }

  function say(message: string, answers?: Answer[], onFail?: () => void) {
    if (busy) return;
    setSending(message);
    setSide("after");
    run(
      () => actions.send(chat?.id ?? null, message, locale, ...(answers ? [answers] : [])),
      onFail,
    );
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText("");
    say(message, undefined, () => setText(message));
  }

  function write(value: string) {
    setText(value);
    composer.current?.focus();
  }

  function showHistory() {
    if (past) return setPast(null);
    actions.list().then(setPast, () => setFailed(true));
  }

  function start() {
    setChat(null);
    setPast(null);
    setText("");
    setFailed(false);
    setSide("after");
  }

  const messages = chat?.messages ?? [];
  const said = (position: number) => {
    const before = messages.slice(0, position).findLast((message) => message.from === "owner");
    return before?.from === "owner" ? before.text : "";
  };
  const pending = chat?.pending ?? false;
  const latest = messages.at(-1);
  // While a question waits, it holds the only place to write.
  const asked = latest?.from === "assistant" && latest.kind === "question";
  // The PDF is only printed once there is a proposal and nothing left to answer.
  const ready = chat !== null && pending && !asked && !sending;
  const [title, hint] = sending
    ? [t.workingTitle, t.workingHint]
    : asked
      ? [t.questionTitle, t.questionHint]
      : latest?.from === "assistant" && latest.kind === "applied"
        ? [t.doneTitle, t.doneHint]
        : [t.emptyTitle, t.emptyHint];

  return (
    <main className="grid min-h-dvh lg:h-dvh lg:grid-cols-[minmax(22rem,2fr)_3fr]">
      <section className="flex min-h-0 flex-col border-divider lg:border-r">
        <header className="flex flex-wrap items-center gap-3 border-b border-divider p-4">
          <Image src="/icon.svg" alt="" width={40} height={40} unoptimized priority />
          <h1 className="flex-1 text-xl font-light tracking-tight">{t.title}</h1>
          <button type="button" className={secondary} disabled={busy} onClick={start}>
            {t.newChat}
          </button>
          <button
            type="button"
            className={secondary}
            aria-expanded={past !== null}
            onClick={showHistory}
          >
            {t.history}
          </button>
          <button
            type="button"
            className={toggle}
            onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
          >
            {locale === "fr" ? "en" : "fr"}
          </button>
        </header>

        {past ? (
          <nav aria-label={t.history} className="max-h-64 overflow-y-auto border-b border-divider">
            {past.length === 0 ? <p className="p-4 text-sm text-muted">{t.noHistory}</p> : null}
            <ul>
              {past.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={busy}
                    aria-current={item.id === chat?.id}
                    className="flex w-full justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-secondary aria-[current=true]:bg-tertiary"
                    onClick={() => {
                      setPast(null);
                      setSide("after");
                      run(() => actions.open(item.id));
                    }}
                  >
                    <span className="truncate">{item.title}</span>
                    <time className="shrink-0 font-mono text-xs text-muted">
                      {item.updatedAt.slice(0, 10)}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div aria-live="polite" className="min-h-0 flex-1 overflow-y-auto p-4">
          {messages.length === 0 && !sending ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <Image src="/icon.svg" alt="" width={72} height={72} unoptimized />
              <p className="max-w-sm">{t.intro}</p>
              <p className="max-w-sm text-sm text-muted">{t.example}</p>
            </div>
          ) : null}
          <ol className="flex flex-col gap-3">
            {messages.map((message, position) => (
              <Message
                // A conversation only grows: the position names a message for good.
                // biome-ignore lint/suspicious/noArrayIndexKey: see above
                key={`${chat?.id}-${position}`}
                message={message}
                said={said(position)}
                locale={locale}
                onCorrect={asked ? undefined : write}
                onReply={asked && position === messages.length - 1 ? say : undefined}
                onDrop={() => chat && run(() => actions.drop(chat.id))}
                replying={sending !== null}
                latest={position === messages.length - 1 && sending === null}
                t={t}
              />
            ))}
            {sending ? (
              <>
                <Message message={{ from: "owner", text: sending }} said="" locale={locale} t={t} />
                <li className="flex items-center gap-3 self-start py-2">
                  {/* The butterfly only flies while the model thinks. */}
                  <Butterfly className="h-14 w-16" />
                  <p className="text-sm text-accent">{t.thinking}</p>
                </li>
              </>
            ) : null}
          </ol>
          {failed ? (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {t.failed}
            </p>
          ) : null}
          <div ref={end} />
        </div>

        {asked ? null : (
          <form onSubmit={submit} className="flex items-end gap-2 border-t border-divider p-4">
            <label htmlFor="message" className="sr-only">
              {t.label}
            </label>
            <textarea
              id="message"
              ref={composer}
              rows={2}
              maxLength={1500}
              placeholder={t.placeholder}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
                  return;
                event.preventDefault();
                submit();
              }}
              className="flex-1 resize-none rounded-2xl border border-divider bg-secondary p-3 placeholder:text-muted focus:border-accent"
            />
            <button type="submit" className={primary} disabled={busy || !text.trim()}>
              {t.send}
            </button>
          </form>
        )}
      </section>

      <section aria-label={t.preview} className="flex min-h-[80dvh] flex-col gap-3 p-4 lg:min-h-0">
        {ready ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <fieldset className="flex gap-1">
                <legend className="sr-only">CV</legend>
                {(["fr", "en"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={lang === value}
                    className={toggle}
                    onClick={() => setLang(value)}
                  >
                    {value}
                  </button>
                ))}
              </fieldset>
              <fieldset className="flex gap-1">
                <legend className="sr-only">
                  {t.before} / {t.after}
                </legend>
                {(["before", "after"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={side === value}
                    className={toggle}
                    onClick={() => setSide(value)}
                  >
                    {t[value]}
                  </button>
                ))}
              </fieldset>
              <button
                type="button"
                aria-pressed={marked}
                className={toggle}
                onClick={() => setMarked(!marked)}
              >
                {t.highlighted}
              </button>
              <p className="ml-auto font-mono text-xs text-muted">{t.draft}</p>
            </div>

            <Preview
              key={`${chat.id}-${chat.revision}-${lang}-${side}-${marked}`}
              id={chat.id}
              revision={chat.revision}
              lang={lang}
              side={side}
              marks={marked}
              cache={printed}
              onShorten={() => write(t.shortenDraft)}
              t={t}
            />
          </>
        ) : (
          <Placeholder title={title} hint={hint} waiting={sending !== null} />
        )}

        {chat && !asked && !sending && (pending || chat.canUndo) ? (
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className={secondary}
              disabled={busy || !chat.canUndo}
              onClick={() => run(() => actions.undo(chat.id))}
            >
              {t.undo}
            </button>
            <button
              type="button"
              className={primary}
              disabled={busy || !pending}
              onClick={() => run(() => actions.apply(chat.id))}
            >
              {t.apply}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
