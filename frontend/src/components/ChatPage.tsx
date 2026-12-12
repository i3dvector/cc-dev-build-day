import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, RotateCcw, Send, Square } from "lucide-react";
import { safeUrl, streamChat, type Card, type ChatMessage, type Source } from "@/api";
import { ActionCard } from "@/components/ActionCard";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Turn {
  role: "user" | "assistant";
  text: string;
  cards: Card[];
  sources: Source[];
  status: string;
  error: string;
}

const turn = (role: Turn["role"], text = ""): Turn => ({ role, text, cards: [], sources: [], status: "", error: "" });

const STARTERS = [
  "Should I put a baby bird back in its nest?",
  "What should I do before fostering a dog?",
  "What foods are dangerous for cats?",
];

export function ChatPage() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const zip = localStorage.getItem("voiceless-zip") ?? "98109";
    // The API is stateless: resend earlier turns. The ZIP goes on the first message only.
    const past: ChatMessage[] = turns
      .map((t) => ({
        role: t.role,
        content: [...t.cards.map((c) => `Card: ${c.problem} -> ${c.agency}, ${c.phone}`), t.text].filter(Boolean).join("\n").slice(0, 40000),
      }))
      .filter((m) => m.content)
      .slice(-18);
    while (past[0]?.role === "assistant") past.shift();
    const content = past.length ? q : `ZIP code: ${zip}\n${q}`;

    const controller = new AbortController();
    abort.current = controller;
    setInput("");
    setBusy(true);
    setTurns((all) => [...all, turn("user", q), { ...turn("assistant"), status: "Thinking" }]);
    const patch = (fn: (t: Turn) => Partial<Turn>) => {
      if (abort.current === controller) setTurns((all) => all.map((t, i) => (i === all.length - 1 ? { ...t, ...fn(t) } : t)));
    };

    try {
      await streamChat(
        [...past, { role: "user", content }],
        (e) => {
          if (e.type === "text") patch((t) => ({ text: t.text + e.text, status: "" }));
          else if (e.type === "tool_start") patch(() => ({ status: e.name === "web_search" ? "Searching the web" : "Reading pages" }));
          else if (e.type === "card") patch((t) => ({ cards: [...t.cards, e.card] }));
          else if (e.type === "sources") patch((t) => ({ sources: [...t.sources, ...e.sources.filter((s) => !t.sources.some((x) => x.url === s.url))] }));
          else if (e.type === "error") patch(() => ({ error: e.message }));
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") patch(() => ({ error: "Could not reach the server." }));
    } finally {
      if (abort.current === controller) {
        patch(() => ({ status: "" }));
        setBusy(false);
      }
    }
  }

  function stop() {
    abort.current?.abort();
    setTurns((all) => all.map((t) => ({ ...t, status: "" })));
    abort.current = null;
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-bold"><MessageCircle className="size-8 text-primary" /> Ask Voiceless</h1>
        <p className="mt-1 text-muted-foreground">Any question about animals. Answers come from live web search.</p>
      </div>
      <p className="rounded-lg border border-dashed p-3 text-base text-muted-foreground">
        <strong className="text-foreground">AI-generated.</strong> It can be wrong and is not veterinary advice. Check the sources.
      </p>

      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <Button key={s} variant="outline" className="h-auto py-3 whitespace-normal" onClick={() => void send(s)}>{s}</Button>
          ))}
        </div>
      )}

      {turns.map((t, i) =>
        t.role === "user" ? (
          <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-primary px-4 py-3 whitespace-pre-wrap text-primary-foreground">{t.text}</div>
        ) : (
          <div key={i} className="space-y-4">
            {t.cards.map((c, j) => <ActionCard key={j} card={c} step={j + 1} />)}
            {t.text && <div className="w-fit max-w-full rounded-2xl border bg-card px-4 py-3 text-lg leading-relaxed"><Markdown text={t.text} /></div>}
            {t.status && <p className="flex items-center gap-2 text-muted-foreground" role="status"><Loader2 className="size-4 animate-spin" /> {t.status}…</p>}
            {t.error && <p className="text-destructive">{t.error}</p>}
            {t.sources.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">Sources ({t.sources.length})</summary>
                <ul className="mt-2 space-y-1">
                  {t.sources.map((s) => (
                    <li key={s.url}><a className="underline" href={safeUrl(s.url) ?? undefined} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a></li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ),
      )}
      <div ref={end} />

      <form className="sticky bottom-0 flex gap-2 bg-background py-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <Input value={input} maxLength={4000} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a pet or wild animal…" aria-label="Your question" />
        {busy ? (
          <Button type="button" size="icon" variant="outline" aria-label="Stop" onClick={stop}><Square /></Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()}><Send /></Button>
        )}
        {turns.length > 0 && (
          <Button type="button" size="icon" variant="ghost" aria-label="New chat" onClick={() => { stop(); setTurns([]); }}><RotateCcw /></Button>
        )}
      </form>
    </div>
  );
}
