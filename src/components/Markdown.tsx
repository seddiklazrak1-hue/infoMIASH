import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { RunnableSnippet } from "./RunnableSnippet";
import { cx } from "./ui";

/** Markdown + maths. Les blocs ```python-run / ```java-run deviennent exécutables. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cx("prose-rc", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          pre({ children, node }) {
            const code = node?.children?.[0];
            const cls =
              code && code.type === "element" ? String((code.properties?.className as string[] | undefined)?.[0] ?? "") : "";
            const m = cls.match(/^language-(python|java)-run$/);
            if (m && code && code.type === "element") {
              const text = code.children.map((c) => (c.type === "text" ? c.value : "")).join("");
              return <RunnableSnippet language={m[1] as "python" | "java"} code={text} />;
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
