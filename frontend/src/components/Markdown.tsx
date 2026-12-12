import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { safeUrl } from "@/api";

/** Model text. Links are http(s) only; images are never auto-loaded (an injected page could leak text that way). */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="[&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_ul]:list-disc">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (href && safeUrl(href) ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>),
          img: ({ alt }) => <>{alt}</>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
