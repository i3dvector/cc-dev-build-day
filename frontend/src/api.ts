export type Role = "user" | "assistant";
export interface ChatMessage {
  role: Role;
  content: string;
}
export interface Source {
  title: string;
  url: string;
}

export interface Card {
  urgency: "emergency" | "today" | "routine";
  problem: string;
  agency: string;
  phone: string;
  email: string;
  address: string;
  source_url: string;
  steps: string[];
  warning: string;
  report_draft: string;
}

// Mirrors the events emitted by backend/app/agent.py
export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool_start"; name: string; input: Record<string, unknown> }
  | { type: "sources"; sources: Source[] }
  | { type: "card"; card: Card }
  | { type: "done"; usage: { input_tokens: number; output_tokens: number; searches: number } }
  | { type: "error"; message: string };

/**
 * POST the conversation and read the Server-Sent Events stream.
 * (EventSource can't POST a body, so we parse the stream from fetch ourselves.)
 */
export async function streamChat(
  messages: ChatMessage[],
  onEvent: (e: AgentEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });
  if (!res.ok || !res.body) {
    onEvent({
      type: "error",
      message: res.status === 429 ? "Too many requests. Please wait a minute and try again." : `Server error (${res.status}).`,
    });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // SSE frames are separated by a blank line; a chunk may hold several frames or half of one.
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const data = frame
        .split("\n")
        .filter((l) => l.startsWith("data: "))
        .map((l) => l.slice(6))
        .join("\n");
      if (data) onEvent(JSON.parse(data) as AgentEvent);
    }
  }
}

/** Web results are untrusted: only allow http(s) links (blocks javascript: URLs). */
export function safeUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}
