import type { Difficulty, Language } from "@/lib/types";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const DIFF_STYLE: Record<Difficulty, string> = {
  Facile: "text-ok bg-ok/10 border-ok/25",
  Moyen: "text-warn bg-warn/10 border-warn/25",
  "Type Annale": "text-bad bg-bad/10 border-bad/25",
};

export function DifficultyBadge({ d }: { d: Difficulty }) {
  return (
    <span className={cx("inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium", DIFF_STYLE[d])}>
      {d}
    </span>
  );
}

export function LangBadge({ lang, className }: { lang: Language; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
        lang === "python" ? "text-py border-py/30 bg-py/10" : "text-java border-java/30 bg-java/10",
        className,
      )}
    >
      <span className={cx("size-1.5 rounded-full", lang === "python" ? "bg-py" : "bg-java")} />
      {lang === "python" ? "Python" : "Java"}
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-5 items-center justify-center rounded border border-border bg-elev px-1 font-mono text-[10px] text-muted">
      {children}
    </kbd>
  );
}

type BtnVariant = "primary" | "secondary" | "ghost" | "success";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  success: "bg-ok text-black/90 hover:opacity-90",
  secondary: "bg-elev text-fg border border-border hover:border-muted/50",
  ghost: "text-muted hover:text-fg hover:bg-elev",
};

export function Button({
  variant = "secondary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-45",
        BTN[variant],
        className,
      )}
    />
  );
}

export function ProgressBar({ value, max, className, color = "bg-accent" }: { value: number; max: number; className?: string; color?: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-elev", className)}>
      <div className={cx("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const shortcut = (k: string) => (typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? `⌘${k}` : `Ctrl+${k}`);
