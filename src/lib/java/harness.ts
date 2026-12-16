// Génération du programme de test Java et analyse de sa sortie.
// Code pur (sans Node) : partagé par la route API et scripts/verify-content.ts.

import type { TestCase, TestResult } from "../types.ts";

export interface JavaSource {
  name: string;
  content: string;
}

const MARK = "@@RC@@";

/** Noms des types publics de premier niveau (pour nommer les fichiers). */
function topLevelPublicTypes(code: string): string[] {
  const names: string[] = [];
  const stripped = stripCommentsAndStrings(code);
  let depth = 0;
  const re = /[{}]|\bpublic\s+(?:(?:abstract|final|sealed|non-sealed|static|strictfp)\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped))) {
    if (m[0] === "{") depth++;
    else if (m[0] === "}") depth--;
    else if (depth === 0) names.push(m[1]);
  }
  return names;
}

function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/"""[\s\S]*?"""/g, '""')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "' '");
}

/** Classe contenant `static void main` (pour le mode « Exécuter »). */
export function findMainClass(code: string): string | null {
  const stripped = stripCommentsAndStrings(code);
  const re = /(?:class|record|enum|interface)\s+([A-Za-z_$][\w$]*)|static\s+void\s+main\s*\(/g;
  let current: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped))) {
    if (m[1]) current = m[1];
    else if (current) return current;
  }
  // Java 25+ : main d'instance / classe implicite (« void main() { ... } »)
  return null;
}

/** Découpe le code de l'élève en un fichier correctement nommé. */
export function userSources(code: string): { files: JavaSource[]; error: string | null } {
  const pub = topLevelPublicTypes(code);
  if (pub.length > 1) {
    return {
      files: [],
      error:
        `Plusieurs types publics de premier niveau (${pub.join(", ")}). ` +
        "En Java, un fichier ne peut contenir qu'une classe public : retirez `public` des autres.",
    };
  }
  const name = pub[0] ?? "Solution";
  return { files: [{ name: `${name}.java`, content: code }], error: null };
}

function javaString(s: string): string {
  return (
    '"' +
    s
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\t/g, "\\t") +
    '"'
  );
}

function testBody(input: string): string {
  const trimmed = input.trim();
  // Bloc d'instructions (contient « return ») ou simple expression.
  if (/\breturn\b/.test(trimmed) && trimmed.includes(";")) return trimmed;
  return `return ${trimmed.replace(/;\s*$/, "")};`;
}

const FMT_CLASS = String.raw`
final class __Fmt {
  // Compatible Java 11+ (pas de pattern matching) pour fonctionner aussi sur Piston.
  static String show(Object o) {
    if (o == null) return "null";
    if (o instanceof String) return (String) o;
    if (o instanceof Double) return num((Double) o);
    if (o instanceof Float) return num(((Float) o).doubleValue());
    if (o instanceof int[]) { int[] a = (int[]) o; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(", "); b.append(a[i]); } return b.append("]").toString(); }
    if (o instanceof long[]) return java.util.Arrays.toString((long[]) o);
    if (o instanceof char[]) return java.util.Arrays.toString((char[]) o);
    if (o instanceof boolean[]) return java.util.Arrays.toString((boolean[]) o);
    if (o instanceof double[]) { double[] a = (double[]) o; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(", "); b.append(num(a[i])); } return b.append("]").toString(); }
    if (o instanceof Object[]) { Object[] a = (Object[]) o; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(", "); b.append(show(a[i])); } return b.append("]").toString(); }
    if (o instanceof java.util.Map) {
      java.util.Map<?, ?> m = (java.util.Map<?, ?>) o;
      java.util.List<java.util.Map.Entry<?, ?>> es = new java.util.ArrayList<>(m.entrySet());
      if (!(m instanceof java.util.SortedMap) && !(m instanceof java.util.LinkedHashMap)) es.sort((x, y) -> String.valueOf(x.getKey()).compareTo(String.valueOf(y.getKey())));
      StringBuilder b = new StringBuilder("{"); boolean first = true;
      for (java.util.Map.Entry<?, ?> e : es) { if (!first) b.append(", "); first = false; b.append(show(e.getKey())).append("=").append(show(e.getValue())); }
      return b.append("}").toString();
    }
    if (o instanceof java.util.Collection) {
      StringBuilder b = new StringBuilder("["); boolean first = true;
      for (Object x : (java.util.Collection<?>) o) { if (!first) b.append(", "); first = false; b.append(show(x)); }
      return b.append("]").toString();
    }
    return String.valueOf(o);
  }
  static String num(double d) {
    if (Double.isNaN(d) || Double.isInfinite(d)) return String.valueOf(d);
    if (d == Math.rint(d) && Math.abs(d) < 1e15) return ((long) d) + ".0";
    String s = new java.math.BigDecimal(d).setScale(6, java.math.RoundingMode.HALF_UP).stripTrailingZeros().toPlainString();
    return s.contains(".") ? s : s + ".0";
  }
  static String esc(String s) {
    if (s == null) return "\u0000";
    return s.replace("\\", "\\\\").replace("\t", "\\t").replace("\n", "\\n").replace("\r", "");
  }
}
`;

/** Programme de test : un fichier __Runner.java + __Fmt, sortie balisée. */
export function buildRunner(tests: TestCase[], mark = MARK): JavaSource {
  const methods = tests
    .map((t, i) => `  static Object __t${i}() throws Throwable {\n    ${testBody(t.input)}\n  }`)
    .join("\n");
  const calls = tests
    .map(
      (_, i) => `    {
      java.io.ByteArrayOutputStream buf = new java.io.ByteArrayOutputStream();
      System.setOut(new java.io.PrintStream(buf, true, java.nio.charset.StandardCharsets.UTF_8));
      String got = null, err = null, exc = null;
      long t0 = System.nanoTime();
      try { got = __Fmt.show(__t${i}()); }
      catch (Throwable e) { exc = e.getClass().getSimpleName(); err = exc + (e.getMessage() != null ? ": " + e.getMessage() : ""); if (e instanceof StackOverflowError) err = "StackOverflowError : récursion trop profonde"; }
      long t1 = System.nanoTime();
      System.out.flush();
      System.setOut(real);
      real.println(${javaString(mark)} + ${i} + "\\t" + __Fmt.esc(got) + "\\t" + __Fmt.esc(err) + "\\t" + __Fmt.esc(exc) + "\\t" + __Fmt.esc(buf.toString(java.nio.charset.StandardCharsets.UTF_8)) + "\\t" + ((t1 - t0) / 1000) );
    }`,
    )
    .join("\n");
  const content = `import java.util.*;

public class __Runner {
${methods}

  public static void main(String[] args) {
    java.io.PrintStream real = System.out;
${calls}
  }
}
${FMT_CLASS}`;
  return { name: "__Runner.java", content };
}

function unesc(s: string): string | null {
  if (s === "\u0000") return null;
  return s.replace(/\\(\\|t|n)/g, (_, c) => (c === "t" ? "\t" : c === "n" ? "\n" : "\\"));
}

/** Analyse la sortie du programme de test. */
export function parseRunnerOutput(stdout: string, tests: TestCase[], mark = MARK): TestResult[] {
  const seen = new Map<number, string[]>();
  for (const line of stdout.split("\n")) {
    if (!line.startsWith(mark)) continue;
    const parts = line.slice(mark.length).split("\t");
    seen.set(Number(parts[0]), parts);
  }
  return tests.map((t, i) => {
    const expected = t.expectedOutput.trim();
    const base: TestResult = {
      index: i,
      hidden: t.isHidden,
      passed: false,
      input: t.label ?? t.input,
      expected,
      got: null,
      error: "Test non exécuté (programme interrompu avant ce test).",
      stdout: "",
      timeMs: 0,
    };
    const p = seen.get(i);
    if (!p) return base;
    const got = unesc(p[1] ?? "\u0000");
    const err = unesc(p[2] ?? "\u0000");
    const exc = unesc(p[3] ?? "\u0000");
    const out = unesc(p[4] ?? "") ?? "";
    const micros = Number(p[5] ?? 0);
    const throwsExpected = expected.startsWith("throws ") ? expected.slice(7).trim() : null;
    let passed: boolean;
    let error = err;
    if (throwsExpected) {
      passed = exc === throwsExpected;
      if (!passed && !err) error = `Aucune exception levée (attendu : ${throwsExpected})`;
      if (passed) error = null;
    } else {
      passed = err === null && got === expected;
    }
    return {
      ...base,
      passed,
      got: throwsExpected && exc ? `throws ${exc}` : got,
      error,
      stdout: out,
      timeMs: micros / 1000,
    };
  });
}
