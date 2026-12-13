import { useState } from "react";
import { Phone, Mail, ExternalLink, Navigation, Copy, Check, TriangleAlert } from "lucide-react";
import { Profile } from "@/components/DeepDive";
import { safeUrl, type Card as CardData } from "@/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

const URGENCY = { emergency: "Do this now", today: "Today", routine: "When you can" } as const;
const WHEN = { emergency: "bg-destructive text-white", today: "bg-[#e9b949] text-[#16211a]", routine: "bg-secondary text-secondary-foreground" } as const;

export function ActionCard({ card, step }: { card: CardData; step: number }) {
  const [draft, setDraft] = useState(card.report_draft);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState<number[]>([]);
  const source = safeUrl(card.source_url);
  const host = source ? new URL(source).hostname.replace(/^www\./, "") : "";
  const phone = card.phone.replace(/[^\d+]/g, "");
  const email = /^[^\s@?&,;]+@[^\s@?&,;]+\.[a-z]{2,}$/i.test(card.email) ? card.email : "";
  const mailto = `mailto:${email}?subject=${encodeURIComponent(card.problem)}&body=${encodeURIComponent(draft.slice(0, 1800))}`;

  return (
    <Card className="border border-foreground/25 shadow-none">
      <CardHeader className="border-b-2 border-foreground/80 pb-4">
        <span className={`w-fit rounded px-2.5 py-0.5 text-sm font-bold ${WHEN[card.urgency]}`}>{step}. {URGENCY[card.urgency]}</span>
        <CardTitle className="font-heading text-2xl font-bold">{card.problem}</CardTitle>
        <CardDescription className="font-heading text-lg italic">{card.agency}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {phone.length >= 3 && (
            <Button asChild size="lg" className="bg-call text-white hover:bg-call/90">
              <a href={`tel:${phone}`}><Phone /> Call {card.phone}</a>
            </Button>
          )}
          {email && (
            <Button asChild size="lg" variant="outline">
              <a href={mailto}><Mail /> Email {email}</a>
            </Button>
          )}
          {card.address && (
            <Button asChild size="lg" variant="outline">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.address)}`} target="_blank" rel="noopener noreferrer">
                <Navigation /> Directions
              </a>
            </Button>
          )}
        </div>

        <h3 className="text-lg font-bold">Do</h3>
        <ul className="space-y-3 text-lg leading-relaxed">
          {card.steps.map((s, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-3">
                <Checkbox
                  className="mt-1 size-6 border-2 border-foreground/50 bg-card"
                  checked={done.includes(i)}
                  onCheckedChange={(v) => setDone((d) => (v ? [...d, i] : d.filter((x) => x !== i)))}
                />
                <span className={done.includes(i) ? "text-muted-foreground line-through" : ""}>{s}</span>
              </label>
            </li>
          ))}
        </ul>

        {card.warning && (
          <div className="rounded-lg border border-[#a83f1b]/40 bg-[#f7ded3] p-4 text-[#3d1406] dark:bg-[#3d231a] dark:text-[#ffe2d6]">
            <h3 className="flex items-center gap-2 text-lg font-bold"><TriangleAlert className="size-5" /> Do not</h3>
            <p className="mt-1 text-lg">{card.warning.replace(/^(please )?(do not|don't|never)\s+/i, "").replace(/^./, (ch) => ch.toUpperCase())}</p>
          </div>
        )}

        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer font-medium">Message ready to send (editable)</summary>
          <Textarea className="mt-3 min-h-40" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void navigator.clipboard.writeText(draft).then(() => setCopied(true))}
            >
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </Button>
            <Button asChild variant="outline">
              <a href={mailto}><Mail /> Open in email</a>
            </Button>
          </div>
        </details>

        {card.agency && !/^(you\b|your\b|911)/i.test(card.agency) && <Profile name={card.agency} />}

        {source && (
          <a className="flex items-center gap-1 border-t pt-3 text-sm text-muted-foreground hover:text-primary hover:underline" href={source} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" />
            {host.endsWith(".gov") ? "Government source" : "Source"}: {host}
          </a>
        )}
      </CardContent>
    </Card>
  );
}
