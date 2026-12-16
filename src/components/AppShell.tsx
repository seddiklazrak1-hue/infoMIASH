"use client";

import { BookOpen, Command, Moon, Sun, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { ACCOUNTS } from "@/lib/features";
import { CheatSheetModal } from "./CheatSheetModal";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { cx, Kbd } from "./ui";

const ShellCtx = createContext<{ openCheatSheet: () => void }>({ openCheatSheet: () => {} });
export const useShell = () => useContext(ShellCtx);

function Header({ onCheat }: { onCheat: () => void }) {
  const { theme, toggle } = useTheme();
  const path = usePathname();
  const account = useAccount();
  const [mac, setMac] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);

  return (
    <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center gap-2 whitespace-nowrap border-b sm:gap-4 border-border bg-bg/85 px-4 backdrop-blur">
      <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="flex size-6 items-center justify-center rounded-md bg-accent text-accent-fg">
          <BookOpen size={14} />
        </span>
        <span className="hidden min-[430px]:inline">Révis&apos;Code</span>
      </Link>
      <nav className="flex items-center gap-1 text-[13px]">
        <Link href="/" className={cx("hidden rounded-md px-2 py-1 sm:block", path === "/" ? "bg-elev text-fg" : "text-muted hover:text-fg")}>
          Tableau de bord
        </Link>
        <Link href="/labo-3d" className={cx("rounded-md px-2 py-1", path === "/labo-3d" ? "bg-elev text-fg" : "text-muted hover:text-fg")}>
          Labo 3D
        </Link>
        {ACCOUNTS && <Link
          href="/classement"
          aria-label="Classement"
          className={cx("flex items-center gap-1.5 rounded-md px-2 py-1", path === "/classement" ? "bg-elev text-fg" : "text-muted hover:text-fg")}
        >
          <Trophy size={14} className="md:hidden" /> <span className="hidden md:inline">Classement</span>
        </Link>}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        {account ? (
          <Link href="/compte" className="flex h-8 items-center gap-2 rounded-md border border-border bg-panel px-2.5 text-[13px] hover:border-muted/50" title="Mon compte">
            <span className="hidden max-w-28 truncate sm:inline">{account.pseudo}</span>
            <span className="font-medium tabular-nums text-accent">{account.points} pts</span>
          </Link>
        ) : (
          account === null && (
            <Link href="/connexion" className="flex h-8 items-center rounded-md bg-accent px-3 text-[13px] font-medium text-accent-fg hover:opacity-90">
              <span className="sm:hidden">Compte</span>
              <span className="hidden sm:inline">Se connecter</span>
            </Link>
          )
        )}
        <button
          onClick={onCheat}
          aria-label="Aide-mémoire"
          className="flex h-8 items-center gap-2 rounded-md border border-border bg-panel px-2.5 text-[13px] text-muted hover:text-fg"
        >
          <Command size={13} /> <span className="hidden sm:inline">Aide-mémoire</span>
          <span className="hidden gap-0.5 sm:flex">
            <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        <button
          onClick={toggle}
          className="flex size-8 items-center justify-center rounded-md border border-border bg-panel text-muted hover:text-fg"
          aria-label="Changer de thème"
          title="Thème clair / sombre"
        >
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </button>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [cheat, setCheat] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCheat((c) => !c);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <ThemeProvider>
      <ShellCtx.Provider value={{ openCheatSheet: () => setCheat(true) }}>
        <Header onCheat={() => setCheat(true)} />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <CheatSheetModal open={cheat} onClose={() => setCheat(false)} />
      </ShellCtx.Provider>
    </ThemeProvider>
  );
}
