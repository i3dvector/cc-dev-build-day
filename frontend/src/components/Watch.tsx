import { useState } from "react";
import { BellRing, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { safeUrl } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface PetCase {
  id: string;
  name: string;
  animal: string;
  breed: string;
  area: string;
}

interface Post {
  url: string;
  title: string;
  snippet: string;
}

interface Saved extends PetCase {
  seen: string[];
  fresh: string[];
  results: Post[];
  checkedAt: number;
}

const KEY = "voiceless-cases";
const load = (): Saved[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Saved[];
  } catch {
    return [];
  }
};

/** Saved lost-pet cases. Kept in this browser only; "Check again" runs Tavily Search and flags new links. */
export function Watch({ current }: { current: PetCase | null }) {
  const [cases, setCases] = useState<Saved[]>(load);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const save = (next: Saved[]) => {
    setCases(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  async function check(c: PetCase) {
    setBusy(c.id);
    setError("");
    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animal: c.animal, breed: c.breed.slice(0, 60), area: c.area.slice(0, 120) }),
      });
      if (!res.ok) throw new Error();
      const { results } = (await res.json()) as { results: Post[] };
      const all = load();
      const old = all.find((x) => x.id === c.id);
      // The first check is the baseline; after that, anything not seen before is new.
      const fresh = old ? results.filter((r) => !old.seen.includes(r.url)).map((r) => r.url) : [];
      const entry: Saved = { ...c, results, fresh, seen: [...new Set([...(old?.seen ?? []), ...results.map((r) => r.url)])], checkedAt: Date.now() };
      save(old ? all.map((x) => (x.id === c.id ? entry : x)) : [entry, ...all]);
    } catch {
      setError("Could not search right now. Try again in a moment.");
    } finally {
      setBusy("");
    }
  }

  const unsaved = current && !cases.some((c) => c.id === current.id) ? current : null;
  if (!unsaved && cases.length === 0) return null;

  return (
    <Card className="border-2 border-primary/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl"><BellRing className="size-5 text-primary" /> Watch for my pet</CardTitle>
        <CardDescription className="text-base">
          Saved in this browser. Each check runs <strong>Tavily Search</strong> across found-pet listings and marks what is new.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {unsaved && (
          <Button size="lg" disabled={!!busy} onClick={() => void check(unsaved)}>
            {busy === unsaved.id ? <Loader2 className="animate-spin" /> : <BellRing />} Save this case and search listings
          </Button>
        )}
        {error && <p className="text-destructive">{error}</p>}
        {cases.map((c) => (
          <div key={c.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="mr-auto">
                <p className="text-lg font-bold">{c.name || "My pet"} · {c.breed || c.animal}</p>
                <p className="text-sm text-muted-foreground">
                  {c.area} · last checked {new Date(c.checkedAt).toLocaleTimeString()} · {c.fresh.length ? `${c.fresh.length} new` : "nothing new since the last check"}
                </p>
              </div>
              <Button variant="outline" disabled={!!busy} onClick={() => void check(c)}>
                {busy === c.id ? <Loader2 className="animate-spin" /> : <RefreshCw />} Check again
              </Button>
              <Button variant="ghost" size="icon" aria-label="Delete case" onClick={() => save(cases.filter((x) => x.id !== c.id))}><Trash2 /></Button>
            </div>
            <ul className="space-y-2">
              {[...c.results].sort((a, b) => Number(c.fresh.includes(b.url)) - Number(c.fresh.includes(a.url))).slice(0, 8).map((r) => (
                <li key={r.url}>
                  {c.fresh.includes(r.url) && <Badge className="mr-2">NEW</Badge>}
                  <a className="font-medium underline" href={safeUrl(r.url) ?? undefined} target="_blank" rel="noopener noreferrer">{r.title || r.url}</a>
                  <span className="block truncate text-sm text-muted-foreground">{r.snippet}</span>
                </li>
              ))}
              {c.results.length === 0 && <li className="text-muted-foreground">No listings found yet.</li>}
            </ul>
          </div>
        ))}
        <p className="text-sm text-muted-foreground">
          Possible matches only, not confirmed sightings. It checks when you press the button, and some listing sites cannot be searched. Never send money to claim a pet.
        </p>
      </CardContent>
    </Card>
  );
}
