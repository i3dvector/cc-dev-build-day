import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Camera, Loader2, RotateCcw, Search, X } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { safeUrl } from "@/api";
import { useRun } from "@/lib/useRun";
import { ActionCard } from "@/components/ActionCard";
import { Flyer, readPhoto, type Photo } from "@/components/Flyer";
import { Watch, type PetCase } from "@/components/Watch";
import { parseDraft } from "@/lib/poster";
import { DeepResearch } from "@/components/DeepDive";
import { ZipField } from "@/components/ZipField";
import { ZipMap } from "@/components/ZipMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const FLYER = /^\s*(LOST|FOUND)\b/i;

export interface HomeRequest {
  text: string;
  zip: string;
  n: number;
}

export function FlowPage({ id, request }: { id: FlowId; request?: HomeRequest }) {
  const flow = FLOWS[id];
  const { run, start, reset } = useRun();
  const [text, setText] = useState("");
  // Seattle by default; remembers the ZIP the visitor last used.
  const [zip, setZip] = useState(() => localStorage.getItem("voiceless-zip") ?? "98109");
  const [pet, setPet] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [follow, setFollow] = useState("");
  const [sentZip, setSentZip] = useState("");
  const [round, setRound] = useState(0);
  const file = useRef<HTMLInputElement>(null);

  // Pet name and phone are filled in here, in the browser. They are never sent to the server.
  const fill = (s: string) => s.replaceAll("[PET NAME]", pet || "[PET NAME]").replaceAll("[PHONE]", phone || "[PHONE]");
  const cards = run.cards.map((c) => ({ ...c, report_draft: fill(c.report_draft) }));
  const flyer = id === "lost" ? cards.find((c) => FLYER.test(c.report_draft)) : undefined;

  const draft = flyer && !run.busy ? parseDraft(flyer.report_draft) : null;
  const petCase: PetCase | null = draft
    ? {
        id: [pet, draft.breed, sentZip].join("|").toLowerCase(),
        name: pet,
        animal: /cat/i.test(draft.headline) ? "cat" : /dog/i.test(draft.headline) ? "dog" : "pet",
        breed: draft.breed,
        area: draft.lastSeen || sentZip || "Seattle, WA",
      }
    : null;

  function ask(what: string, where: string) {
    if (!what.trim()) return;
    setSentZip(where);
    if (where.length === 5) localStorage.setItem("voiceless-zip", where);
    setRound((n) => n + 1);
    void start([`Situation type: ${flow.kind}`, where && `ZIP code: ${where}`, what.trim()].filter(Boolean).join("\n"));
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(text, zip);
  };

  // A question typed on the home page starts here.
  useEffect(() => {
    if (!request) return;
    setText(request.text);
    setZip(request.zip);
    ask(request.text, request.zip);
  }, [request?.n]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-6 border-b-2 border-foreground/80 pb-4">
        <div>
          <h1 className="text-4xl font-bold">{flow.title}</h1>
          <p className="mt-1 font-heading text-lg text-muted-foreground italic">{flow.blurb}</p>
        </div>
        <img src={flow.plate} alt="" aria-hidden="true" className="plate hidden h-32 w-32 shrink-0 object-contain sm:block" />
      </div>

      <Card className="border border-foreground/25 shadow-none">
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="what">{flow.label}</Label>
              <Textarea id="what" className="min-h-24 text-base" maxLength={6000} value={text} placeholder={flow.example} onChange={(e) => setText(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-3">
                <Label htmlFor="zip">ZIP code</Label>
                <ZipField id="zip" value={zip} onChange={setZip} />
              </div>
              {id === "lost" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="pet">Pet's name (flyer only)</Label>
                    <Input id="pet" value={pet} onChange={(e) => setPet(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Your phone (flyer only)</Label>
                    <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={file}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) readPhoto(f).then((p) => { setPhoto(p); setPhotoError(""); }, () => setPhotoError("Could not read that image. Try a JPG or PNG."));
                  e.target.value = "";
                }}
              />
              <Button type="button" variant="outline" onClick={() => file.current?.click()}><Camera /> {photo ? "Change photo" : "Add a photo"}</Button>
              {photo && (
                <>
                  <img src={photo.dataUrl} alt="Selected" className="size-12 rounded-md object-cover" />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove photo" onClick={() => setPhoto(null)}><X /></Button>
                </>
              )}
              <span className="text-sm text-muted-foreground">Your photo stays on this device.</span>
            </div>
            {photoError && <p className="text-sm text-destructive">{photoError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" disabled={run.busy || !text.trim()}>
                {run.busy ? <Loader2 className="animate-spin" /> : <Search />} {run.busy ? "Working" : "Get my action plan"}
              </Button>
              {!text && <Button type="button" variant="ghost" size="lg" onClick={() => setText(flow.example)}>Use an example</Button>}
              {(run.asked || run.busy) && <Button type="button" variant="ghost" size="lg" onClick={() => { reset(); setSentZip(""); }}><RotateCcw /> Start over</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      {run.busy && (
        <div className="space-y-3" role="status">
          <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {run.status}…</p>
          {cards.length === 0 && <><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></>}
        </div>
      )}
      {run.error && <Alert variant="destructive"><AlertTitle>Something went wrong</AlertTitle><AlertDescription>{run.error}</AlertDescription></Alert>}

      {run.text && (
        <Alert>
          <AlertTitle>Summary</AlertTitle>
          <AlertDescription className="text-base text-foreground [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-2">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // Links: http(s) only. Images are never auto-loaded (an injected page could leak text that way).
                a: ({ href, children }) => (href && safeUrl(href) ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>),
                img: ({ alt }) => <>{alt}</>,
              }}
            >
              {run.text}
            </ReactMarkdown>
          </AlertDescription>
        </Alert>
      )}

      {cards.length > 0 && (
        <p className="rounded-lg border border-dashed p-3 text-base text-muted-foreground">
          <strong className="text-foreground">AI-generated.</strong> Check phone numbers and rules with each card's source before relying on them.
        </p>
      )}
      {cards.map((c, i) => <ActionCard key={`${round}-${i}`} card={c} step={i + 1} />)}
      {flyer && !run.busy && <Flyer key={round} initial={run.cards.find((c) => FLYER.test(c.report_draft))!.report_draft} pet={pet} phone={phone} photo={photo} />}
      {cards.length > 0 && !run.busy && (
        <DeepResearch
          key={`research-${round}`}
          topic={`${flow.title} in US ZIP ${sentZip || "98109"}: local laws, official process and best practice. Situation: ${run.asked.split("\n").slice(-1)[0]}`}
        />
      )}
      {id === "lost" && <Watch current={petCase} />}
      {run.asked && !run.busy && <ZipMap key={`map-${round}`} zip={sentZip} find={flow.find} cards={run.cards} />}

      {run.sources.length > 0 && (
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Pages searched live ({run.sources.length})</summary>
          <ul className="mt-2 space-y-1">
            {run.sources.map((s) => (
              <li key={s.url}><a className="underline" href={safeUrl(s.url) ?? undefined} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a></li>
            ))}
          </ul>
        </details>
      )}

      {cards.length > 0 && !run.busy && (
        <Card>
          <CardHeader><CardTitle>Ask a follow-up</CardTitle></CardHeader>
          <CardContent>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (follow.trim()) { void start(follow.trim(), true); setFollow(""); } }}>
              <Input value={follow} maxLength={2000} onChange={(e) => setFollow(e.target.value)} placeholder="What if the shelter is closed?" />
              <Button type="submit">Ask</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
