import type { TestCase } from "../lib/types.ts";

/**
 * Gabarit « brut » pour le contenu : les antislashs sont conservés tels quels
 * (\n dans du code Python, \log en LaTeX…). Seuls \` et \${ sont dé-échappés,
 * ce qui permet d'écrire du code inline Markdown dans un gabarit JS.
 */
export function md(strings: TemplateStringsArray, ...values: unknown[]): string {
  return String.raw({ raw: strings.raw }, ...values)
    .replace(/\\`/g, "`")
    .replace(/\\\$\{/g, "${")
    .replace(/^\n/, "");
}

/** Raccourci pour un cas de test. */
export const T = (input: string, expectedOutput: string, isHidden = false, label?: string): TestCase =>
  label ? { input, expectedOutput, isHidden, label } : { input, expectedOutput, isHidden };

/** Cas de test caché. */
export const H = (input: string, expectedOutput: string, label?: string): TestCase => T(input, expectedOutput, true, label);
