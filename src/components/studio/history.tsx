import { useState } from "react";
import type { Summary } from "@/lib/studio/conversation";
import type { StudioDictionary } from "./dictionary";
import { secondary } from "./styles";

/** Past conversations. Deleting one takes a second click: it cannot be undone. */
export function History({
  items,
  current,
  busy,
  onOpen,
  onRemove,
  t,
}: {
  items: Summary[];
  current?: string;
  busy: boolean;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
  t: StudioDictionary;
}) {
  const [doomed, setDoomed] = useState<string | null>(null);

  return (
    <nav aria-label={t.history} className="max-h-72 overflow-y-auto border-b border-divider">
      {items.length === 0 ? <p className="p-4 text-sm text-muted">{t.noHistory}</p> : null}
      <ul>
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 pr-3 hover:bg-secondary">
            <button
              type="button"
              disabled={busy}
              aria-current={item.id === current}
              className="flex min-w-0 flex-1 justify-between gap-3 px-4 py-2.5 text-left text-sm aria-[current=true]:bg-tertiary"
              onClick={() => onOpen(item.id)}
            >
              <span className="truncate">{item.title}</span>
              <time className="shrink-0 font-mono text-xs text-muted">
                {item.updatedAt.slice(0, 10)}
              </time>
            </button>
            {doomed === item.id ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-full bg-red-700 px-3 py-1 text-xs text-white"
                  onClick={() => onRemove(item.id)}
                >
                  {t.confirmRemove}
                </button>
                <button
                  type="button"
                  className={`${secondary} px-3 py-1 text-xs`}
                  onClick={() => setDoomed(null)}
                >
                  {t.keep}
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                aria-label={`${t.remove} : ${item.title}`}
                className="rounded-full px-2 py-1 text-xs text-muted hover:text-red-300"
                onClick={() => setDoomed(item.id)}
              >
                {t.remove}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
