import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { streamChat, safeUrl, type ChatMessage, type Source, type Card } from "./api";

interface Turn {
  role: "user" | "assistant";
  text: string;
  sources: Source[];
  cards?: Card[];
  status?: string;
  error?: string;
}

/* ── Icons (authored inline SVG, one consistent stroke) ─────────────── */
const LogoMark = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5 L21 21" />
    <path d="M10.5 7.5 v6 M7.5 10.5 h6" opacity="0.9" />
  </svg>
);
const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const StopIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="7" y="7" width="10" height="10" rx="2" />
  </svg>
);
const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3.5 9h17M3.5 15h17M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" />
  </svg>
);
const AlertIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 2.5 20h19L12 3Z" />
    <path d="M12 10v4M12 17.2v.1" />
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16 21 21" />
  </svg>
);

/* ── Markdown link, sanitized to http(s) only ───────────────────────── */
function MarkdownLink({ href, children }: { href?: string; children?: React.ReactNode }) {
  const safe = href ? safeUrl(href) : null;
  if (!safe) return <>{children}</>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

// Never auto-load images: an injected page could leak chat text through an image URL.
function MarkdownImage({ src, alt }: { src?: unknown; alt?: string }) {
  return <MarkdownLink href={typeof src === "string" ? src : undefined}>{alt || "image"}</MarkdownLink>;
}

/* ── Helpers ────────────────────────────────────────────────────────── */
function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function dedupeSources(list: Source[]): Source[] {
  const seen = new Set<string>();
  return list.filter((s) => {
    if (seen.has(s.url)) return false;
    seen.add(s.url);
    return true;
  });
}

function toolStatus(tool: string, args: any): string {
  switch (tool) {
    case "web_search":
      return args?.query ? `Searching the web for “${args.query}”` : "Searching the web";
    case "web_extract": {
      const n = Array.isArray(args?.urls) ? args.urls.length : 0;
      return n ? `Reading ${n} page${n === 1 ? "" : "s"}` : "Reading pages";
    }
    case "web_crawl":
      return "Exploring the site";
    default:
      return "Working";
  }
}

const EXAMPLES = [
  "My beagle slipped out near Green Lake an hour ago.",
  "There's an owl sitting on my sidewalk in Fremont and it isn't flying away.",
  "A neighbor's dog has been chained outside in the freezing rain for two days.",
];

/* Printable lost/found flyer. The photo stays in the browser: it is never uploaded. */
function Flyer({ text }: { text: string }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(() =>
    text.trim().split("\n").filter((l) => !/^\s*\[photo[^\]]*\]\s*$/i.test(l)).join("\n"),
  );
  const [headline, ...body] = draft.split("\n");

  function print() {
    const el = ref.current;
    if (!el) return;
    const copy = el.cloneNode(true) as HTMLElement;
    copy.id = "print-flyer";
    document.body.appendChild(copy);
    window.addEventListener("afterprint", () => copy.remove(), { once: true });
    window.print();
  }

  return (
    <div className="flyer-tools">
      <label>
        Add a photo{" "}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPhoto(URL.createObjectURL(file));
          }}
        />
      </label>
      <label className="flyer-edit">
        Fill in the [brackets], then print
        <textarea rows={9} value={draft} onChange={(e) => setDraft(e.target.value)} />
      </label>
      <div className="flyer" ref={ref}>
        <h2>{headline}</h2>
        {photo && <img src={photo} alt="Your pet" />}
        <p>{body.join("\n").trim()}</p>
      </div>
      <button type="button" onClick={print}>Print flyer</button>
    </div>
  );
}

/* ── App ────────────────────────────────────────────────────────────── */
export default function App() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [backendUp, setBackendUp] = useState<boolean | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the newest content in view while a response streams in.
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [turns]);

  // The header dot reflects real backend health, not decoration.
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setBackendUp(Boolean(d && d.ok)))
      .catch(() => setBackendUp(false));
  }, []);

  function patchLast(patch: (t: Turn) => Turn) {
    setTurns((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice();
      next[next.length - 1] = patch(next[next.length - 1]);
      return next;
    });
  }

  async function send(query?: string) {
    const q = (query ?? input).trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);

    // The API is stateless: resend prior turns, within the backend limits (20 messages, 40k chars each).
    const past: ChatMessage[] = turns
      .map((t) => ({
        role: t.role,
        content: [...(t.cards ?? []).map((c) => `Card: ${c.problem} -> ${c.agency}, ${c.contact}`), t.text]
          .filter(Boolean)
          .join("\n")
          .slice(0, 40000),
      }))
      .filter((m) => m.content)
      .slice(-19);
    while (past[0]?.role === "assistant") past.shift();
    setTurns((prev) => [
      ...prev,
      { role: "user", text: q, sources: [] },
      { role: "assistant", text: "", sources: [], status: "Thinking" },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(
        [...past, { role: "user", content: q }],
        (evt) => {
          switch (evt.type) {
            case "text":
              patchLast((t) => ({ ...t, text: t.text + evt.text, status: undefined }));
              break;
            case "tool_start":
              patchLast((t) => ({
                ...t,
                status: toolStatus(evt.name, evt.input),
              }));
              break;
            case "sources":
              patchLast((t) => ({ ...t, sources: [...t.sources, ...evt.sources] }));
              break;
            case "card":
              patchLast((t) => ({ ...t, cards: [...(t.cards ?? []), evt.card], status: "Working on your cards" }));
              break;
            case "error":
              patchLast((t) => ({ ...t, error: evt.message, status: undefined }));
              break;
            case "done":
              break;
          }
        },
        controller.signal,
      );
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        patchLast((t) => ({
          ...t,
          error: "Connection to the backend failed. Is the server running on :8000?",
          status: undefined,
        }));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  const isEmpty = turns.length === 0;
  const lastAssistantStreaming =
    busy && turns.length > 0 && turns[turns.length - 1].role === "assistant";

  return (
    <div className="app">
      <header>
        <div className="brand-mark">
          <LogoMark />
        </div>
        <div className="brand-text">
          <h1>Voiceless</h1>
          <p>A voice for animals who can't ask for help · Claude + Tavily</p>
        </div>
        <span className={`live-dot ${backendUp === true ? "up" : backendUp === false ? "down" : ""}`}>
          <i /> {backendUp === true ? "Connected" : backendUp === false ? "Offline" : "Checking"}
        </span>
      </header>

      <div className="log" ref={logRef}>
        {isEmpty ? (
          <div className="empty">
            <h2>An animal needs help? Just say it.</h2>
            <p>Lost pet, hurt wildlife, or something that worries you. Get who to call, what to do now, and a flyer or report ready to send.</p>
            <div className="examples">
              {EXAMPLES.map((ex) => (
                <button key={ex} className="example" onClick={() => send(ex)}>
                  <SearchIcon />
                  <span>{ex}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((t, i) => {
            const isLast = i === turns.length - 1;
            const showWorking = lastAssistantStreaming && isLast && t.role === "assistant";
            return (
              <div key={i} className={`turn ${t.role}`}>
                {t.role === "user" ? (
                  <div className="bubble">{t.text}</div>
                ) : (
                  <>
                    {showWorking && (
                      <div className="working">
                        <span className="dot" />
                        <span>{t.status ?? "Answering"}…</span>
                      </div>
                    )}
                    {t.cards?.map((c, j) => {
                      const href = safeUrl(c.source_url);
                      const official = !!href && new URL(href).hostname.endsWith(".gov");
                      return (
                        <section key={j} className={`card ${c.urgency}`}>
                          <span className="badge">{c.urgency}</span>
                          <h3>{c.problem}</h3>
                          <p className="agency">{c.agency}</p>
                          <p className="contact">{c.contact}</p>
                          <p>{c.do_now}</p>
                          {href && (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {official ? "✓ .gov source" : "Source"}: {domainOf(href)}
                            </a>
                          )}
                          <details>
                            <summary>Ready-to-send flyer or report</summary>
                            <p className="draft">{c.report_draft}</p>
                            <button type="button" onClick={() => void navigator.clipboard.writeText(c.report_draft)}>
                              Copy text
                            </button>
                            {/^(LOST|FOUND)\b/i.test(c.report_draft.trim()) && <Flyer text={c.report_draft} />}
                          </details>
                        </section>
                      );
                    })}
                    {t.text && (
                      <div className="answer">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: MarkdownLink, img: MarkdownImage }}>
                          {t.text}
                        </ReactMarkdown>
                      </div>
                    )}
                    {t.error && (
                      <div className="error">
                        <AlertIcon />
                        <span>{t.error}</span>
                      </div>
                    )}
                    {t.sources.length > 0 && (
                      <details className="sources">
                        <summary className="sources-label">
                          <GlobeIcon />
                          Sources ({dedupeSources(t.sources).length})
                        </summary>
                        <div className="source-list">
                          {dedupeSources(t.sources).map((s) => (
                            <a
                              key={s.url}
                              className="source"
                              href={safeUrl(s.url) ?? "#"}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span className="favicon">{domainOf(s.url).charAt(0)}</span>
                              <span className="domain">{domainOf(s.url)}</span>
                              {s.title && <span className="title">{s.title}</span>}
                            </a>
                          ))}
                        </div>
                      </details>
                    )}
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="composer">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What's happening with the animal?"
            disabled={busy}
            aria-label="Describe the situation"
            maxLength={8000}
            autoFocus
          />
          {busy ? (
            <button type="button" className="stop" onClick={stop} aria-label="Stop">
              <StopIcon />
            </button>
          ) : (
            <button type="submit" className="send" disabled={!input.trim()} aria-label="Send">
              <SendIcon />
            </button>
          )}
        </form>
        <p className="hint">Press Enter to send · results are streamed live from the web</p>
      </div>
    </div>
  );
}