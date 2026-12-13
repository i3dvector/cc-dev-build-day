import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ZipField } from "@/components/ZipField";

const IDS = Object.keys(FLOWS) as FlowId[];

/** The facing page of the spread: its plate and ground follow the chosen section. */
const PLATES = {
  none: { src: "/plates/home.jpg", caption: "Barred owl", ground: "#cfe0c3" },
  lost: { src: "/plates/lost.jpg", caption: "Spaniel", ground: "#f1d58f" },
  wildlife: { src: "/plates/wildlife.jpg", caption: "Eagle owl", ground: "#c3dbb5" },
  concern: { src: "/plates/concern.jpg", caption: "Siamese cat", ground: "#efb9a3" },
} as const;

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
  const box = useRef<HTMLTextAreaElement>(null);
  const kind = picked ?? (text.trim() ? guess(text) : null);
  const plate = PLATES[kind ?? "none"];

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim()) return box.current?.focus();
    onAsk(kind ?? "wildlife", text, zip);
    setText("");
    setPicked(null);
  }

  return (
    <div className="space-y-10 pb-4">
      {/* A two-page spread. It stacks when the panels leave too little room (container query, not screen width). */}
      <div className="@container">
        <section className="grid overflow-hidden rounded-lg border-2 border-foreground/80 @2xl:min-h-[34rem] @2xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <figure
            style={{ backgroundColor: plate.ground }}
            className="flex flex-col items-center justify-center gap-1 border-b-2 border-foreground/80 p-3 text-[#16211a] transition-colors duration-500 @2xl:border-r-2 @2xl:border-b-0 @2xl:p-6"
          >
            <div className="relative h-32 w-full @2xl:h-auto @2xl:flex-1">
              <img key={plate.src} src={plate.src} alt={`Engraved plate: ${plate.caption}`} className="absolute inset-0 h-full w-full object-contain mix-blend-multiply" />
            </div>
            <figcaption className="font-heading italic">{plate.caption}</figcaption>
          </figure>

          <form onSubmit={submit} className="flex flex-col justify-center gap-4 bg-card p-5 @2xl:p-8">
            <h1 className="text-4xl leading-none font-bold tracking-tight @2xl:text-6xl">What did you see?</h1>
            <div className="flex flex-wrap gap-2">
              {IDS.map((id) => (
                <button key={id} type="button" aria-pressed={kind === id} onClick={() => setPicked(id)} style={{ backgroundColor: FLOWS[id].color }} className={`rounded-full px-3.5 py-1.5 font-semibold text-[#16211a] ${kind === id ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""}`}>
                  {FLOWS[id].title}
                </button>
              ))}
            </div>
            <Textarea
              ref={box}
              value={text}
              maxLength={2000}
              aria-label="What did you see?"
              placeholder="There's an owl on my sidewalk and it isn't flying away."
              className="min-h-28 border-2 border-foreground/60 bg-background text-lg md:text-lg"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) submit(e);
              }}
            />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <ZipField id="home-zip" value={zip} onChange={setZip} />
              <Button type="submit" size="lg">Find help <ArrowRight /></Button>
            </div>
          </form>
        </section>
      </div>

      <ul className="divide-y divide-border border-y-2 border-foreground/80">
        {IDS.map((id) => {
          const f = FLOWS[id];
          return (
            <li key={id}>
              <button onClick={() => onOpen(id)} className="group flex w-full items-center gap-5 py-4 text-left hover:bg-accent">
                <img src={f.plate} alt="" aria-hidden="true" className="plate size-20 shrink-0 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-3 font-heading text-2xl font-bold">
                    <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: f.color }} /> {f.title}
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
