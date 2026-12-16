import { Dumbbell } from "lucide-react";
import Link from "next/link";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { RunnableSnippet } from "./RunnableSnippet";
import { cx } from "./ui";
import { Viz } from "./viz/Viz";
import { isVizId } from "@/lib/viz/registry";

/**
 * Markdown + maths. Les blocs ```python-run / ```java-run deviennent exécutables.
 * Un bloc ```viz contenant un identifiant du registre affiche l'animation 3D correspondante.
 * Un lien `[texte](exo:id)` pointe vers l'exercice `id` du module `moduleId`.
 */
export function Markdown({ children, className, moduleId }: { children: string; className?: string; moduleId?: string }) {
  return (
    <div className={cx("prose-rc", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        urlTransform={(url) => (url.startsWith("exo:") ? url : defaultUrlTransform(url))}
        components={{
          a({ href, children }) {
            if (href?.startsWith("exo:")) {
              const target = moduleId ? `/modules/${moduleId}/exercices/${href.slice(4)}` : "#";
              return (
                <Link href={target} className="exo-link">
                  <Dumbbell size={12} aria-hidden />
                  {children}
                </Link>
              );
            }
            return <a href={href}>{children}</a>;
          },
          pre({ children, node }) {
            const code = node?.children?.[0];
            const cls =
              code && code.type === "element" ? String((code.properties?.className as string[] | undefined)?.[0] ?? "") : "";
            const m = cls.match(/^language-(python|java)-run$/);
            if (m && code && code.type === "element") {
              const text = code.children.map((c) => (c.type === "text" ? c.value : "")).join("");
              return <RunnableSnippet language={m[1] as "python" | "java"} code={text} />;
            }
            if (cls === "language-viz" && code?.type === "element") {
              const id = code.children.map((c) => (c.type === "text" ? c.value : "")).join("").trim();
              if (isVizId(id)) return <Viz id={id} />;
            }
            return <pre>{children}</pre>;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
