import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, RotateCcw, Send, Square, X } from "lucide-react";
import { safeUrl, streamChat, type Card, type ChatMessage, type Source } from "@/api";
import { ActionCard } from "@/components/ActionCard";
import { statusFor } from "@/lib/status";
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

export function ChatPanel({ onClose }: { onClose: () => void }) {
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
          else if (e.type === "tool_start") patch(() => ({ status: statusFor(e.name, e.input) }));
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
    <div className="flex h-full flex-col text-base">
      <div className="flex items-center gap-2 border-b p-3">
        <MessageCircle className="size-5 text-primary" />
        <h2 className="text-lg font-bold">Ask Voiceless</h2>
        {turns.length > 0 && (
          <Button type="button" size="icon" variant="ghost" className="ml-auto" aria-label="New chat" onClick={() => { stop(); setTurns([]); }}><RotateCcw /></Button>
        )}
        <Button type="button" size="icon" variant="ghost" className={turns.length ? "" : "ml-auto"} aria-label="Close chat" onClick={onClose}><X /></Button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-3 [&_[data-slot=button]]:h-auto [&_[data-slot=button]]:min-h-10 [&_[data-slot=button]]:whitespace-normal">
      <p className="rounded-lg border border-dashed p-2 text-sm text-muted-foreground">
        <strong className="text-foreground">AI-generated.</strong> Answers come from live web search, can be wrong and are not veterinary advice.
      </p>

      {turns.length === 0 && (
        <div className="flex flex-col gap-2">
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
            {t.text && <div className="w-fit max-w-full rounded-2xl border bg-card px-4 py-3 leading-relaxed"><Markdown text={t.text} /></div>}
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
      </div>

      <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <Input value={input} maxLength={4000} onChange={(e) => setInput(e.target.value)} placeholder="Ask about an animal…" aria-label="Your question" />
        {busy ? (
          <Button type="button" size="icon" variant="outline" aria-label="Stop" onClick={stop}><Square /></Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Send" disabled={!input.trim()}><Send /></Button>
        )}
      </form>
    </div>
  );
}
