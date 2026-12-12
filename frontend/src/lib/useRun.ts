import { useRef, useState } from "react";
import { streamChat, type Card, type ChatMessage, type Source } from "@/api";

export interface Run {
  asked: string;
  cards: Card[];
  text: string;
  sources: Source[];
  status: string;
  error: string;
  busy: boolean;
}

const empty: Run = { asked: "", cards: [], text: "", sources: [], status: "", error: "", busy: false };

/** One streaming conversation with the agent. */
export function useRun() {
  const [run, setRun] = useState<Run>(empty);
  const history = useRef<ChatMessage[]>([]);
  const abort = useRef<AbortController | null>(null);
  const patch = (fn: (r: Run) => Partial<Run>) => setRun((r) => ({ ...r, ...fn(r) }));

  async function start(message: string, followUp = false) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    if (!followUp) history.current = [];
    const messages: ChatMessage[] = [...history.current.slice(-18), { role: "user", content: message.slice(0, 8000) }];
    let reply = "";
    setRun((r) => ({ ...(followUp ? r : empty), asked: message, text: "", error: "", status: "Thinking", busy: true }));

    try {
      await streamChat(
        messages,
        (e) => {
          if (controller.signal.aborted) return;
          if (e.type === "text") {
            reply += e.text;
            patch((r) => ({ text: r.text + e.text }));
          } else if (e.type === "tool_start") {
            const q = typeof e.input.query === "string" ? `: ${e.input.query}` : "";
            patch(() => ({ status: e.name === "web_search" ? `Searching the web${q}` : "Reading official pages" }));
          } else if (e.type === "card") {
            reply += `\nCard: ${e.card.problem} -> ${e.card.agency}, ${e.card.phone}`;
            patch((r) => ({ cards: [...r.cards, e.card], status: "Writing your plan" }));
          } else if (e.type === "sources") {
            patch((r) => ({ sources: [...r.sources, ...e.sources.filter((s) => !r.sources.some((x) => x.url === s.url))] }));
          } else if (e.type === "error") patch(() => ({ error: e.message }));
        },
        controller.signal,
      );
      if (reply.trim()) history.current = [...messages, { role: "assistant", content: reply.slice(0, 40000) }];
    } catch (err) {
      if ((err as Error).name !== "AbortError") patch(() => ({ error: "Could not reach the server." }));
    } finally {
      if (abort.current === controller) patch(() => ({ busy: false, status: "" }));
    }
  }

  const reset = () => {
    abort.current?.abort();
    abort.current = null;
    history.current = [];
    setRun(empty);
  };

  return { run, start, reset };
}
