import { useEffect, useState } from "react";
import { Home, Info, Menu, MessageCircle, Moon, PawPrint, Sun, ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { FlowPage } from "@/components/FlowPage";
import { Footer } from "@/components/Footer";
import { ChatPanel } from "@/components/ChatPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Page = "home" | "how" | FlowId;
const IDS = Object.keys(FLOWS) as FlowId[];
/* Soft background photo per section (CC0 / public domain, see public/photos/CREDITS.md). */
const BACKDROP: Record<Page, string> = { home: "hero", how: "hero", lost: "lost", wildlife: "wildlife", concern: "concern" };

const NAV = [
  { id: "home" as Page, title: "Home", icon: Home },
  ...IDS.map((id) => ({ id: id as Page, title: FLOWS[id].title, icon: FLOWS[id].icon })),
  { id: "how" as Page, title: "How it works", icon: Info },
];

const FEATURES = [
  ["Search", "Finds the right local agency, live, the moment you ask."],
  ["Extract", "Reads official pages in full to confirm numbers, hours and rules."],
  ["Research", "Reads many sources and writes a cited report on local rules and next steps."],
  ["Entity", "Profiles the organization on a card, so you know who you are calling."],
  ["Monitor", "Re-checks found-pet listings for your saved case and marks what is new."],
  ["Map", "Lists an agency website's pages to find the exact report or lost-pet form."],
  ["Crawl", "Surveys a shelter or rescue site when one page is not enough."],
];

function TavilyFeatures() {
  return (
    <section aria-label="Powered by Tavily" className="rounded-2xl border-2 border-primary/40 bg-card p-6">
      <h2 className="text-2xl font-bold">Powered by Tavily</h2>
      <p className="text-muted-foreground">Live web access, with Claude deciding what to look up.</p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(([name, what]) => (
          <div key={name} className="rounded-xl bg-accent p-4">
            <dt className="text-lg font-bold text-primary">{name}</dt>
            <dd className="mt-1 text-base">{what}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const FAQ = [
  ["Where do the answers come from?", "Every request runs a live web search with Tavily. Claude reads the results and builds your action plan. Each card links its source."],
  ["Can I trust the phone numbers?", "They are taken from pages found during your search, but web pages can be out of date. Check the linked source for anything important."],
  ["What happens to my photo?", "It stays in your browser and is only used to make your flyer. Your pet's name and phone number are not sent to the server either."],
  ["Is this an official service?", "No. Voiceless is a hackathon project. In an emergency, call 911."],
];

function useDark() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("voiceless-theme");
    return saved === "dark"; // light unless the user chose dark
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("voiceless-theme", dark ? "dark" : "light");
  }, [dark]);
  return [dark, setDark] as const;
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [menu, setMenu] = useState(false);
  // Chat panel: open on wide screens unless the visitor closed it.
  const [chat, setChat] = useState(() => {
    const saved = localStorage.getItem("voiceless-chat");
    return saved ? saved === "open" : window.innerWidth >= 1440;
  });
  const toggleChat = (open: boolean) => { setChat(open); localStorage.setItem("voiceless-chat", open ? "open" : "closed"); };
  const [dark, setDark] = useDark();
  const go = (p: Page) => { setPage(p); setMenu(false); window.scrollTo(0, 0); };

  const nav = (
    <nav className="flex flex-col gap-1 p-3">
      {NAV.map((n) => (
        <Button key={n.id} variant={page === n.id ? "secondary" : "ghost"} size="lg" className="justify-start" onClick={() => go(n.id)}>
          <n.icon /> {n.title}
        </Button>
      ))}
    </nav>
  );

  return (
    <div className="isolate min-h-screen bg-background text-foreground">
      <img src={`/photos/${BACKDROP[page]}.jpg`} alt="" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full scale-105 object-cover opacity-25 blur-[6px] dark:opacity-15" />
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu"><Menu /></Button>
          </SheetTrigger>
          <SheetContent side="left">
            <SheetTitle className="p-4">Voiceless</SheetTitle>
            {nav}
          </SheetContent>
        </Sheet>
        <button className="flex items-center gap-2" onClick={() => go("home")}>
          <span className="rounded-xl bg-primary p-2 text-primary-foreground"><PawPrint className="size-5" /></span>
          <span className="text-xl font-bold">Voiceless</span>
        </button>
        <span className="hidden text-sm text-muted-foreground lg:inline">A voice for animals who can't ask for help</span>
        <Button className="ml-auto" onClick={() => toggleChat(!chat)} aria-expanded={chat}>
          <MessageCircle /> <span className="hidden sm:inline">Ask Voiceless</span>
        </Button>
        <Button variant="outline" size="icon" aria-label="Toggle dark mode" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </header>

      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 border-r bg-card md:block">{nav}</aside>
        <main className="min-w-0 flex-1 p-4 md:p-8">
          <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-5xl flex-col">
          {page === "home" && (
            <div className="space-y-8">
              <section className="relative isolate overflow-hidden rounded-2xl bg-accent p-8 md:p-12">
                <img src="/photos/hero.jpg" alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover blur-[2px]" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-accent via-accent/85 to-accent/20" />
                <h1 className="max-w-xl text-4xl font-extrabold tracking-tight md:text-5xl">An animal needs help. Know exactly what to do.</h1>
                <p className="mt-4 max-w-xl text-lg font-medium text-foreground">
                  Anywhere in the US: tell us what's happening. Voiceless searches live and gives you who to call, what to do, and a flyer or report ready to send.
                </p>
                <Button size="lg" className="mt-6" onClick={() => go("lost")}>Get help now <ArrowRight /></Button>
              </section>
              <div className="grid gap-4 lg:grid-cols-3">
                {IDS.map((id) => {
                  const f = FLOWS[id];
                  return (
                    <Card key={id} className="cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg" onClick={() => go(id)}>
                      <CardHeader>
                        <f.icon className="mb-2 size-10 text-primary" />
                        <CardTitle className="text-xl"><button onClick={() => go(id)}>{f.title}</button></CardTitle>
                        <CardDescription className="text-base">{f.blurb}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex items-center gap-1 font-medium text-primary">Start <ArrowRight className="size-4" /></CardContent>
                    </Card>
                  );
                })}
              </div>
              <TavilyFeatures />
              <Alert><AlertDescription className="text-foreground">If a person or animal is in immediate danger, call <a className="font-bold underline" href="tel:911">911</a> first.</AlertDescription></Alert>
            </div>
          )}
          {page === "how" && (
            <div className="space-y-4">
              <h1 className="text-3xl font-bold">How it works</h1>
              <ol className="ml-5 list-decimal space-y-1 text-lg">
                <li>Describe what's happening.</li>
                <li>Voiceless searches official pages and rescue groups, live.</li>
                <li>You get ordered actions with call, email and directions buttons.</li>
              </ol>
              <TavilyFeatures />
              <Accordion type="single" collapsible>
                {FAQ.map(([q, a]) => (
                  <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
          {/* Flow pages stay mounted so results survive switching tabs. */}
          {IDS.map((id) => <div key={id} hidden={page !== id}><FlowPage id={id} initial="" /></div>)}
          <div className="mt-auto pt-8">
            <Footer />
          </div>
          </div>
        </main>
        {/* Stays mounted so the conversation survives closing the panel. */}
        <aside
          hidden={!chat}
          aria-label="Ask Voiceless"
          className="fixed inset-x-0 top-16 bottom-0 z-20 border-l bg-card lg:sticky lg:inset-auto lg:top-16 lg:h-[calc(100dvh-4rem)] lg:w-96 lg:shrink-0"
        >
          <ChatPanel onClose={() => toggleChat(false)} />
        </aside>
      </div>
      {!chat && (
        <Button size="lg" className="fixed right-5 bottom-5 z-20 rounded-full shadow-xl" onClick={() => toggleChat(true)}>
          <MessageCircle /> Ask Voiceless
        </Button>
      )}
    </div>
  );
}
