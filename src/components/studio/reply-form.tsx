import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Field } from "@/lib/metamorphosis/proposal";
import type { Answer } from "@/lib/studio/conversation";
import type { StudioDictionary } from "./dictionary";
import { primary, secondary } from "./styles";

const box =
  "w-full rounded-full border border-divider bg-primary px-4 py-2 placeholder:text-muted focus:border-accent";

/**
 * The answer to the question the assistant is waiting on, right under it: one box, or one per
 * detail when it names them.
 */
export function ReplyForm({
  question,
  fields,
  onReply,
  onDrop,
  t,
}: {
  question: string;
  fields: Field[];
  onReply: (text: string, answers?: Answer[]) => void;
  onDrop: () => void;
  t: StudioDictionary;
}) {
  const [text, setText] = useState("");
  const [values, setValues] = useState(() => fields.map((field) => field.value ?? ""));
  const first = useRef<HTMLInputElement>(null);
  // The first empty box, or the only one.
  const focused = Math.max(
    fields.findIndex((field) => !field.value),
    0,
  );
  useEffect(() => first.current?.focus(), []);

  const answers = fields.flatMap((field, i) => {
    const value = values[i]?.trim();
    return value ? [{ label: field.label, value }] : [];
  });
  const empty = fields.length > 0 ? answers.length === 0 : !text.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (empty) return;
    if (fields.length === 0) return onReply(text.trim());
    onReply(answers.map(({ label, value }) => `${label} : ${value}`).join("\n"), answers);
  }

  return (
    <form onSubmit={submit} className="mt-3 grid gap-3">
      {fields.length === 0 ? (
        <input
          ref={first}
          aria-label={`${t.reply} : ${question}`}
          maxLength={1500}
          placeholder={t.reply}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={box}
        />
      ) : (
        fields.map((field, i) => (
          <label key={field.label} className="grid gap-1">
            <span className="font-mono text-xs text-muted">{field.label}</span>
            <input
              ref={i === focused ? first : undefined}
              maxLength={200}
              placeholder={field.example ? `${t.eg} ${field.example}` : ""}
              value={values[i] ?? ""}
              onChange={(event) =>
                setValues(values.map((value, j) => (j === i ? event.target.value : value)))
              }
              className={box}
            />
          </label>
        ))
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primary} disabled={empty}>
          {t.answer}
        </button>
        <button type="button" className={secondary} onClick={onDrop}>
          {t.drop}
        </button>
      </div>
    </form>
  );
}
