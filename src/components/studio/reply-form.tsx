import { type FormEvent, useEffect, useRef, useState } from "react";
import type { StudioDictionary } from "./dictionary";
import { primary } from "./styles";

/** The answer to the question the assistant is waiting on, right under it. */
export function ReplyForm({
  question,
  onReply,
  t,
}: {
  question: string;
  onReply: (text: string) => void;
  t: StudioDictionary;
}) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim()) onReply(text.trim());
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
      <input
        ref={input}
        aria-label={`${t.reply} : ${question}`}
        maxLength={1500}
        placeholder={t.reply}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-w-48 flex-1 rounded-full border border-divider bg-primary px-4 py-2 placeholder:text-muted focus:border-accent"
      />
      <button type="submit" className={primary} disabled={!text.trim()}>
        {t.answer}
      </button>
    </form>
  );
}
