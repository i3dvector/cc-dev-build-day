import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ZipField } from "@/components/ZipField";

/** The three doors: a plate on its section colour. */
const DOORS: { id: FlowId; title: string; blurb: string; ground: string }[] = [
  { id: "lost", title: "A lost or found pet", blurb: "Shelters, a checklist and a flyer", ground: "#f1d58f" },
  { id: "wildlife", title: "A hurt wild animal", blurb: "Who rescues it, and what not to do", ground: "#c3dbb5" },
  { id: "concern", title: "A worry about one", blurb: "Who to report it to, and what to record", ground: "#efb9a3" },
];

/** Which section typed words belong to. "I found an injured owl" is wildlife, "I found a dog" is a found pet. */
function guess(text: string): FlowId {
  if (/\b(neglect|abus|cruel|chained|beats?|beating|hitting|starv|hoard|locked in)/i.test(text)) return "concern";
  if (/\b(lost|missing|slipped out|got out|got loose|ran away)\b/i.test(text)) return "lost";
  if (/\b(owl|bird|duck|goose|gull|crow|hawk|eagle|heron|raccoon|squirrel|deer|fawn|bat|seal|coyote|fox|possum|opossum|rabbit kit|turtle|wild)/i.test(text)) return "wildlife";
  return /\bfound\b.*\b(dog|cat|puppy|kitten|pet)\b/i.test(text) ? "lost" : "wildlife";
}

export function Home({ onAsk, onOpen }: { onAsk: (id: FlowId, text: string, zip: string) => void; onOpen: (id: FlowId) => void }) {
  const [text, setText] = useState("");
  const [zip, setZip] = useState(() => localStorage.getItem("voiceless-zip") ?? "98109");
  const box = useRef<HTMLTextAreaElement>(null);
  const kind = text.trim() ? guess(text) : null;

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim()) return box.current?.focus();
    onAsk(guess(text), text, zip);
    setText("");
  }

  return (
    <div className="@container space-y-8 pb-4">
      <h1 className="text-5xl leading-none font-bold tracking-tight @2xl:text-6xl">Who needs help?</h1>

      <ul className="grid gap-4 @2xl:grid-cols-3">
        {DOORS.map((d) => (
          <li key={d.id}>
            <button
              onClick={() => onOpen(d.id)}
              className={`group flex h-full w-full overflow-hidden rounded-lg border-2 text-left transition hover:-translate-y-1 hover:shadow-lg @2xl:flex-col ${kind === d.id ? "border-foreground ring-4 ring-ring/40" : "border-foreground/80"}`}
            >
              <span style={{ backgroundColor: d.ground }} className="flex w-32 shrink-0 items-center justify-center p-3 @2xl:h-60 @2xl:w-full @2xl:p-4">
                <img src={FLOWS[d.id].plate} alt="" aria-hidden="true" className="h-28 w-full object-contain mix-blend-multiply @2xl:h-full" />
              </span>
              <span className="flex flex-1 flex-col justify-center border-l-2 border-foreground/80 bg-card p-4 @2xl:justify-start @2xl:border-t-2 @2xl:border-l-0">
                <span className="font-heading text-2xl leading-tight font-bold">{d.title}</span>
                <span className="mt-1 text-muted-foreground">{d.blurb}</span>
                <span className="mt-2 flex items-center gap-1 font-semibold">
                  {FLOWS[d.id].title} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="describe" className="block text-lg text-muted-foreground">Or just describe what you saw:</label>
        <div className="flex flex-col gap-2 rounded-lg border-2 border-foreground/80 bg-card p-2 focus-within:ring-2 focus-within:ring-ring @2xl:flex-row @2xl:items-end">
          <Textarea
            id="describe"
            ref={box}
            rows={1}
            value={text}
            maxLength={2000}
            placeholder="There's an owl on my sidewalk and it isn't flying away."
            className="min-h-12 flex-1 resize-none border-0 bg-transparent text-lg shadow-none focus-visible:ring-0 md:text-lg dark:bg-transparent"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
          />
          <Button type="submit" size="lg">Find help <ArrowRight /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          <span>Near</span>
          <ZipField id="home-zip" value={zip} onChange={setZip} />
        </div>
      </form>

      <p className="text-lg text-[#8a2f10] dark:text-[#ffb59b]">
        In immediate danger? Call <a className="font-bold underline" href="tel:911">911</a> first.
      </p>
    </div>
  );
}
