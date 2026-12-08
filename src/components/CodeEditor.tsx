"use client";

import Editor, { type OnMount } from "@monaco-editor/react";
import { useEffect, useRef } from "react";
import type { Language } from "@/lib/types";
import { useTheme } from "./ThemeProvider";

interface Props {
  language: Language;
  value: string;
  onChange?: (v: string) => void;
  /** Mode Papier : ni coloration, ni auto-complétion, ni aide. */
  paper?: boolean;
  readOnly?: boolean;
  height?: string | number;
  fontSize?: number;
  onRun?: () => void;
  onSubmit?: () => void;
  autoHeight?: boolean;
  minLines?: number;
}

export function CodeEditor({
  language,
  value,
  onChange,
  paper = false,
  readOnly = false,
  height = "100%",
  fontSize = 14,
  onRun,
  onSubmit,
  autoHeight = false,
  minLines = 4,
}: Props) {
  const { theme } = useTheme();
  const handlers = useRef({ onRun, onSubmit });
  useEffect(() => {
    handlers.current = { onRun, onSubmit };
  });
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => handlers.current.onRun?.());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () =>
      handlers.current.onSubmit?.(),
    );
    if (autoHeight && containerRef.current) {
      const el = containerRef.current;
      const update = () => {
        const lines = Math.max(minLines, editor.getModel()?.getLineCount() ?? minLines);
        el.style.height = `${Math.min(lines, 28) * (fontSize * 1.5) + 20}px`;
        editor.layout();
      };
      editor.onDidChangeModelContent(update);
      update();
    }
  };

  useEffect(() => {
    editorRef.current?.updateOptions({
      quickSuggestions: !paper,
      suggestOnTriggerCharacters: !paper,
      parameterHints: { enabled: !paper },
      hover: { enabled: paper ? "off" : "on" },
      wordBasedSuggestions: paper ? "off" : "currentDocument",
      renderValidationDecorations: paper ? "off" : "on",
      occurrencesHighlight: paper ? "off" : "singleFile",
      matchBrackets: paper ? "never" : "always",
      autoClosingBrackets: paper ? "never" : "languageDefined",
      autoClosingQuotes: paper ? "never" : "languageDefined",
    });
  }, [paper]);

  return (
    <div ref={containerRef} style={{ height: autoHeight ? undefined : height }} className="relative min-h-0">
      <Editor
        height="100%"
        language={paper ? "plaintext" : language}
        value={value}
        theme={theme === "dark" ? "vs-dark" : "light"}
        onChange={(v) => onChange?.(v ?? "")}
        onMount={onMount}
        loading={<div className="p-4 text-sm text-muted">Chargement de l’éditeur…</div>}
        options={{
          readOnly,
          fontSize,
          fontFamily: "var(--font-geist-mono), ui-monospace, Menlo, monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          lineNumbers: "on",
          tabSize: 4,
          insertSpaces: true,
          automaticLayout: true,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: paper ? "none" : "line",
          scrollbar: { alwaysConsumeMouseWheel: false, verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
          quickSuggestions: !paper,
          suggestOnTriggerCharacters: !paper,
          wordBasedSuggestions: paper ? "off" : "currentDocument",
          stickyScroll: { enabled: false },
        }}
      />
    </div>
  );
}
