import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const IDS = Object.keys(FLOWS) as FlowId[];

/** A first guess at the section from the words used; the visitor can change it. */
function guess(text: string): FlowId {
  if (/\b(lost|missing|found|slipped out|got out|got loose|ran away)\b/i.test(text)) return "lost";
  if (/\b(neglect|abuse|cruel|chained|beat|beating|hitting|starv|hoard|locked in)/i.test(text)) return "concern";
  return "wildlife";
}

export function Home({ onAsk, onOpen }: { onAsk: (id: FlowId, text: string, zip: string) => void; onOpen: (id: FlowId) => void }) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<FlowId | null>(null);
  const [zip, setZip] = useState(() => localStorage.getItem("voiceless-zip") ?? "98109");
  const kind = picked ?? (text.trim() ? guess(text) : null);

  return (
    <div className="space-y-10 pb-4">
      <section className="grid items-center gap-8 xl:grid-cols-[1fr_15rem]">
        <div>
          <h1 className="text-5xl leading-none font-bold tracking-tight md:text-6xl">What did you see?</h1>
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) onAsk(kind ?? "wildlife", text, zip);
              setText("");
              setPicked(null);
            }}
          >
            <Input value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} aria-label="What did you see?" placeholder="There's an owl on my sidewalk and it isn't flying away." className="h-16 border-2 border-foreground/70 bg-card text-lg md:text-lg" />
            <div className="flex flex-wrap items-center gap-2">
              {IDS.map((id) => (
                <button key={id} type="button" aria-pressed={kind === id} onClick={() => setPicked(id)} style={{ backgroundColor: FLOWS[id].color }} className={`rounded-full px-4 py-2 font-semibold text-[#16211a] ${kind === id ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`}>
                  {FLOWS[id].title}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-muted-foreground">
                ZIP
                <Input inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, ""))} className="h-11 w-24" />
              </label>
              <Button type="submit" size="lg" disabled={!text.trim()}>Find help <ArrowRight /></Button>
            </div>
          </form>
        </div>
        <figure className="hidden xl:block">
          <img src="/plates/home.jpg" alt="Engraved plate of a barred owl on a branch" className="plate w-full" />
          <figcaption className="mt-1 text-center font-heading text-muted-foreground italic">Barred owl</figcaption>
        </figure>
      </section>

      <ul className="divide-y divide-border border-y-2 border-foreground/80">
        {IDS.map((id) => {
          const f = FLOWS[id];
          return (
            <li key={id}>
              <button onClick={() => onOpen(id)} className="group flex w-full items-center gap-5 py-4 text-left hover:bg-accent">
                <img src={f.plate} alt="" aria-hidden="true" className="plate size-20 shrink-0 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-3 font-heading text-2xl font-bold">
                    <span className="size-3 rounded-full" style={{ backgroundColor: f.color }} /> {f.title}
                  </span>
                  <span className="mt-1 block text-lg text-muted-foreground">{f.blurb}</span>
                </span>
                <ArrowRight className="mr-2 size-6 shrink-0 transition group-hover:translate-x-1" />
              </button>
            </li>
          );
        })}
      </ul>

      <p className="rounded-lg border border-[#a83f1b]/40 bg-[#f7ded3] px-4 py-3 text-lg text-[#3d1406] dark:bg-[#3d231a] dark:text-[#ffe2d6]">
        If a person or animal is in immediate danger, call <a className="font-bold underline" href="tel:911">911</a> first.
      </p>
    </div>
  );
}
