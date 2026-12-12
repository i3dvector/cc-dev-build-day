import { useRef, useState } from "react";
import { streamChat, safeUrl, type ChatMessage, type Source } from "./api";

interface Turn {
  role: "user" | "assistant";
  text: string;
  sources: Source[];
  status?: string; // e.g. 'Searching: "..."'
  error?: string;
}

export default function App() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Update the last (assistant) turn immutably.
  const patchLast = (fn: (t: Turn) => Turn) =>
    setTurns((ts) => ts.map((t, i) => (i === ts.length - 1 ? fn(t) : t)));

  async function send() {
    const q = input.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);

    const history: ChatMessage[] = [
      ...turns.filter((t) => t.text).map((t) => ({ role: t.role, content: t.text })),
      { role: "user", content: q },
    ];
    setTurns((ts) => [
      ...ts,
      { role: "user", text: q, sources: [] },
      { role: "assistant", text: "", sources: [], status: "Thinking…" },
    ]);

    abortRef.current = new AbortController();
    try {
      await streamChat(
        history,
        (e) => {
          if (e.type === "text") patchLast((t) => ({ ...t, text: t.text + e.text, status: undefined }));
          else if (e.type === "tool_start")
            patchLast((t) => ({ ...t, status: `Searching: "${String(e.input.query ?? "")}"` }));
          else if (e.type === "sources") patchLast((t) => ({ ...t, sources: [...t.sources, ...e.sources] }));
          else if (e.type === "error") patchLast((t) => ({ ...t, status: undefined, error: e.message }));
          else if (e.type === "done") patchLast((t) => ({ ...t, status: undefined }));
        },
        abortRef.current.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError")
        patchLast((t) => ({ ...t, status: undefined, error: "Connection to the server failed." }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app">
      <header>
        <h1>Build Day Agent</h1>
        <p>Claude + Tavily live web search</p>
      </header>

      <section className="log">
        {turns.length === 0 && <p className="hint">Ask something that needs fresh information from the web.</p>}
        {turns.map((t, i) => (
          <article key={i} className={`turn ${t.role}`}>
            {t.status && <div className="status">{t.status}</div>}
            {t.text && <div className="text">{t.text}</div>}
            {t.error && <div className="error">{t.error}</div>}
            {t.sources.length > 0 && (
              <ul className="sources">
                {t.sources.map((s, j) => {
                  const href = safeUrl(s.url);
                  return (
                    <li key={j}>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {s.title || href}
                        </a>
                      ) : (
                        <span>{s.title}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        ))}
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything…"
          maxLength={8000}
          autoFocus
        />
        <button disabled={busy || !input.trim()}>{busy ? "Working…" : "Send"}</button>
        {busy && (
          <button type="button" onClick={() => abortRef.current?.abort()}>
            Stop
          </button>
        )}
      </form>
    </main>
  );
}
