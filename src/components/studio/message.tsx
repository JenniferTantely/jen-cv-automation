import type { Change, Value } from "@/lib/metamorphosis/changes";
import { applyCorrections, type Correction } from "@/lib/metamorphosis/corrections";
import { resumeLabels } from "@/lib/resume/labels";
import type { ResumeLang } from "@/lib/resume/schema";
import type { Answer, ChatMessage } from "@/lib/studio/conversation";
import type { StudioDictionary } from "./dictionary";
import { translateProblem } from "./problems";
import { ReplyForm } from "./reply-form";
import { secondary } from "./styles";

function lines(value: Value): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.map((item) => `• ${item}`);
  return Object.values(value).map((item) => [item].flat().join(" • "));
}

/** One change in words: where, the old text struck through, then the new one. */
function ChangeLine({
  change,
  locale,
  t,
}: {
  change: Change;
  locale: ResumeLang;
  t: StudioDictionary;
}) {
  const section = String(change.path[0]);
  const labels = resumeLabels[locale] as Record<string, string>;
  const kind = change.kind === "add" ? t.added : change.kind === "remove" ? t.removed : null;
  return (
    <li className="rounded-xl border border-divider p-3">
      <p className="mb-1 font-mono text-xs text-accent">
        {labels[section] ?? section}
        {kind ? ` · ${kind}` : ""}
      </p>
      {change.kind !== "add" ? (
        <del className="block text-muted">
          {lines(change.before).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </del>
      ) : null}
      {change.kind !== "remove"
        ? lines(change.after).map((line) => <p key={line}>{line}</p>)
        : null}
    </li>
  );
}

function Mistakes({
  corrections,
  said,
  onCorrect,
  t,
}: {
  corrections: Correction[];
  said: string;
  onCorrect?: (text: string) => void;
  t: StudioDictionary;
}) {
  if (corrections.length === 0) return null;
  return (
    <div className="mt-3 border-t border-divider pt-3">
      <p className="text-muted">{t.mistakes}</p>
      <ul>
        {corrections.map(({ from, to }) => (
          <li key={`${from}-${to}`}>
            <del className="text-muted">{from}</del>{" "}
            <ins className="text-accent no-underline">{to}</ins>
          </li>
        ))}
      </ul>
      {onCorrect ? (
        <button
          type="button"
          className={`${secondary} mt-2`}
          onClick={() => onCorrect(applyCorrections(said, corrections))}
        >
          {t.correct}
        </button>
      ) : null}
    </div>
  );
}

export function Message({
  message,
  said,
  locale,
  onCorrect,
  onReply,
  onDrop,
  replying,
  latest,
  t,
}: {
  message: ChatMessage;
  /** What the owner had written, for an answer of the assistant. */
  said: string;
  locale: ResumeLang;
  /** Absent while there is no message box to put the corrected sentence in. */
  onCorrect?: (text: string) => void;
  /** Given to the question waiting for its answer. */
  onReply?: (text: string, answers?: Answer[]) => void;
  onDrop?: () => void;
  /** The answer is on its way. */
  replying?: boolean;
  /** Remarks on the writing are only shown under the last answer. */
  latest?: boolean;
  t: StudioDictionary;
}) {
  if (message.from === "owner") {
    return (
      <li className="ml-10 self-end rounded-2xl rounded-br-sm bg-accent px-4 py-2.5 text-on-accent whitespace-pre-wrap">
        {message.text}
      </li>
    );
  }
  return (
    <li
      className={`mr-6 self-start rounded-2xl rounded-bl-sm border border-divider bg-secondary px-4 py-3 text-sm ${onReply ? "w-full border-accent/60" : ""}`}
    >
      {message.kind === "question" ? <p className="text-base">{message.text}</p> : null}
      {message.kind === "proposal" ? (
        <>
          <p className="mb-2">{t.updated}</p>
          <ul className="grid gap-2">
            {message.changes[locale].map((change) => (
              <ChangeLine
                key={`${change.kind}-${change.path.join(".")}`}
                change={change}
                locale={locale}
                t={t}
              />
            ))}
          </ul>
          {message.future?.[locale].length ? (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-amber-300/50 p-3 text-amber-200"
            >
              {t.future.replace("{dates}", message.future[locale].join(", "))}
            </p>
          ) : null}
        </>
      ) : null}
      {message.kind === "rejected" ? (
        <>
          <p>{t.rejected}</p>
          <p className="mt-1 text-muted">{t.hint}</p>
          <ul className="mt-2 list-disc pl-5 text-muted">
            {message.problems.map((problem) => (
              <li key={problem}>{translateProblem(problem, locale)}</li>
            ))}
          </ul>
        </>
      ) : null}
      {message.kind === "error" ? <p role="alert">{message.text}</p> : null}
      {message.kind === "applied" ||
      message.kind === "undone" ||
      message.kind === "stale" ||
      message.kind === "dropped" ||
      message.kind === "edited" ? (
        <p>{t[message.kind]}</p>
      ) : null}
      {latest && (message.kind === "question" || message.kind === "proposal") ? (
        <Mistakes corrections={message.corrections} said={said} onCorrect={onCorrect} t={t} />
      ) : null}
      {onReply && message.kind === "question" ? (
        // Hidden rather than removed while sending: a failed request keeps what was typed.
        <div hidden={replying}>
          <ReplyForm
            question={message.text}
            fields={message.fields ?? []}
            onReply={onReply}
            onDrop={() => onDrop?.()}
            t={t}
          />
        </div>
      ) : null}
    </li>
  );
}
