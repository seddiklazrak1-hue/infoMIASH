"use client";

import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CHEATSHEET } from "@/content/cheatsheet";
import type { Language } from "@/lib/types";
import { cx, Kbd, LangBadge } from "./ui";

export function CheatSheetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState<Language | "all">("all");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 10);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEET.filter(
      (e) =>
        (lang === "all" || e.lang === lang) &&
        (!q || `${e.name} ${e.signature} ${e.group} ${e.description}`.toLowerCase().includes(q)),
    );
  }, [query, lang]);

  const current = results[Math.min(active, results.length - 1)];

  if (!open) return null;

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[10vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Aide-mémoire rapide"
        className="flex h-[70vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search size={16} className="text-muted" />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Rechercher une méthode : dict.get, slicing, StringBuilder, HashMap…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <div className="flex gap-1 text-xs">
            {(["all", "python", "java"] as const).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setLang(l);
                  setActive(0);
                }}
                className={cx("rounded-md px-2 py-1", lang === l ? "bg-elev text-fg" : "text-muted hover:text-fg")}
              >
                {l === "all" ? "Tout" : l === "python" ? "Python" : "Java"}
              </button>
            ))}
          </div>
          <button onClick={onClose} className="text-muted hover:text-fg" aria-label="Fermer">
            <X size={16} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1">
          <ul className="w-[42%] overflow-y-auto border-r border-border py-1">
            {results.map((e, i) => (
              <li key={`${e.lang}-${e.name}`}>
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                  className={cx(
                    "flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm",
                    current === e ? "bg-elev" : "hover:bg-elev/50",
                  )}
                >
                  <span className="truncate">
                    <span className="font-mono text-[13px]">{e.name}</span>
                    <span className="ml-2 text-xs text-muted">{e.group}</span>
                  </span>
                  <span className={cx("size-1.5 shrink-0 rounded-full", e.lang === "python" ? "bg-py" : "bg-java")} />
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-4 py-6 text-sm text-muted">Aucun résultat.</li>}
          </ul>
          <div className="flex-1 overflow-y-auto p-5">
            {current && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <LangBadge lang={current.lang} />
                  <span className="text-xs text-muted">{current.group}</span>
                  {current.complexity && (
                    <span className="ml-auto rounded-md border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted">
                      {current.complexity}
                    </span>
                  )}
                </div>
                <code className="block font-mono text-sm text-accent">{current.signature}</code>
                <p className="text-sm leading-relaxed">{current.description}</p>
                <pre className="overflow-x-auto rounded-lg border border-border bg-elev p-3 font-mono text-[12.5px] leading-relaxed">
                  {current.example}
                </pre>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-4 border-t border-border px-4 py-2 text-[11px] text-muted">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> naviguer
          </span>
          <span>
            <Kbd>Échap</Kbd> fermer
          </span>
        </div>
      </div>
    </div>
  );
}
