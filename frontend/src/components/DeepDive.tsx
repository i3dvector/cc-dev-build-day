import { useEffect, useRef, useState } from "react";
import { BookOpenText, Building2, Loader2 } from "lucide-react";
import { safeUrl, type Source } from "@/api";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";

interface Report {
  content: string;
  sources: Source[];
}

const json = async (url: string, body?: unknown) => {
  const res = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  if (!res.ok) throw new Error();
  return res.json();
};

function Result({ report }: { report: Report }) {
  return (
    <div className="space-y-3 rounded-lg border bg-card p-4 text-base">
      <Markdown text={report.content || "No summary found. See the sources below."} />
      <ul className="space-y-1 text-sm">
        {report.sources.map((s) => (
          <li key={s.url}><a className="underline" href={safeUrl(s.url) ?? undefined} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a></li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">AI-generated from web sources. Check before relying on it.</p>
    </div>
  );
}

/** Tavily Entity profile: who is this organization? */
export function Profile({ name }: { name: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function run() {
    setBusy(true);
    setError(false);
    try {
      setReport(await json("/api/entity", { name: name.slice(0, 160), place: localStorage.getItem("voiceless-zip") ?? "" }));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {!report && (
        <Button variant="outline" disabled={busy} onClick={() => void run()}>
          {busy ? <Loader2 className="animate-spin" /> : <Building2 />} About this organization
        </Button>
      )}
      {error && <p className="text-destructive">Could not load the profile. Try again.</p>}
      {report && <Result report={report} />}
    </div>
  );
}

/** Tavily Research: a longer, cited report. Takes about a minute, so we poll. */
export function DeepResearch({ topic }: { topic: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [status, setStatus] = useState<"idle" | "running" | "failed">("idle");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function run() {
    setStatus("running");
    try {
      const { id } = await json("/api/research", { topic: topic.slice(0, 600) });
      for (let i = 0; i < 60 && alive.current; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const data = await json(`/api/research/${id}`);
        if (data.status === "completed") {
          setReport(data);
          setStatus("idle");
          return;
        }
        if (data.status === "failed") break;
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border-2 border-primary/50 bg-card p-5">
      <h2 className="text-xl font-bold">Want the full picture?</h2>
      <p className="text-muted-foreground">Deep research reads many sources and writes a cited report on the local rules and what to do next.</p>
      {!report && (
        <Button size="lg" disabled={status === "running"} onClick={() => void run()}>
          {status === "running" ? <Loader2 className="animate-spin" /> : <BookOpenText />}
          {status === "running" ? "Researching (about a minute)" : "Run deep research"}
        </Button>
      )}
      {status === "failed" && <p className="text-destructive">Research did not finish. Try again.</p>}
      {report && <Result report={report} />}
    </div>
  );
}
