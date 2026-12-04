import { type FormEvent, useState } from "react";
import { resumeLabels } from "@/lib/resume/labels";
import type { ResumeLang } from "@/lib/resume/schema";
import type { Editable } from "@/lib/studio/editable";
import type { StudioDictionary } from "./dictionary";
import { translateProblem } from "./problems";
import { primary, secondary } from "./styles";

/** "training.0.title" read aloud: "Additional training 1 · Title". */
function nameOf(path: string, locale: ResumeLang, t: StudioDictionary) {
  const [section = "", index, field, item] = path.split(".");
  const sections = resumeLabels[locale] as Record<string, string>;
  const fields = t.fields as Record<string, string>;
  if (section === "basics") return fields.role;
  const entry = index === undefined ? "" : ` ${Number(index) + 1}`;
  const part = field ? ` · ${fields[field] ?? field}` : "";
  const number = item === undefined ? "" : ` ${Number(item) + 1}`;
  return `${sections[section] ?? section}${entry}${part}${number}`;
}

/** The texts of the draft, to rewrite by hand in both languages. */
export function Editor({
  items,
  locale,
  busy,
  problem,
  onSave,
  onCancel,
  t,
}: {
  items: Editable[];
  locale: ResumeLang;
  busy: boolean;
  problem: string | null;
  onSave: (edits: Editable[]) => void;
  onCancel: () => void;
  t: StudioDictionary;
}) {
  const [edits, setEdits] = useState(items);
  const empty = edits.some((edit) => !edit.fr.trim() || !edit.en.trim());

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!empty) onSave(edits);
  }

  return (
    <form onSubmit={submit} aria-label={t.edit} className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="text-sm text-muted">{t.editHint}</p>
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto pr-1">
        {edits.map((edit, position) => (
          <fieldset key={edit.path} className="grid gap-2 rounded-2xl border border-divider p-4">
            <legend className="px-2 font-mono text-xs text-accent">
              {nameOf(edit.path, locale, t)}
            </legend>
            {(["fr", "en"] as const).map((lang) => (
              <label key={lang} className="flex items-start gap-3">
                <span className="w-6 pt-2 font-mono text-xs text-muted uppercase">{lang}</span>
                <textarea
                  aria-label={`${nameOf(edit.path, locale, t)} (${lang})`}
                  rows={edit[lang].length > 70 ? 3 : 1}
                  maxLength={600}
                  value={edit[lang]}
                  onChange={(event) => {
                    const value = event.target.value.replace(/\n/g, " ");
                    setEdits(
                      edits.map((other, i) =>
                        i === position ? { ...other, [lang]: value } : other,
                      ),
                    );
                  }}
                  className="flex-1 resize-y rounded-xl border border-divider bg-secondary px-3 py-2 text-sm focus:border-accent"
                />
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      {problem ? (
        <p role="alert" className="text-sm text-red-300">
          {translateProblem(problem, locale)}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={secondary} onClick={onCancel}>
          {t.cancel}
        </button>
        <button type="submit" className={primary} disabled={busy || empty}>
          {t.save}
        </button>
      </div>
    </form>
  );
}
