import { useEffect, useState } from "react";
import { Home, Info, Menu, MessageCircle, Moon, Sun, ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { FlowPage } from "@/components/FlowPage";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { ChatPanel } from "@/components/ChatPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type Page = "home" | "how" | FlowId;
const IDS = Object.keys(FLOWS) as FlowId[];

const NAV = [
  { id: "home" as Page, title: "Home", icon: Home },
  ...IDS.map((id) => ({ id: id as Page, title: FLOWS[id].title, icon: FLOWS[id].icon })),
  { id: "how" as Page, title: "How it works", icon: Info },
];

const FAQ = [
  ["Where do the answers come from?", "Every request runs a live web search. Claude reads the results and builds your action plan. Each card links its source."],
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
          <Logo />
          <span className="text-xl font-semibold tracking-tight">Voiceless</span>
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
            <div className="space-y-10 pb-4">
              <section className="grid overflow-hidden rounded-2xl border bg-card shadow-sm lg:grid-cols-[1.15fr_1fr]">
                <div className="flex flex-col justify-center p-8 md:p-12">
                  <p className="text-sm font-semibold tracking-wide text-primary uppercase">Animal help, anywhere in the US</p>
                  <h1 className="mt-3 text-4xl leading-tight font-bold tracking-tight md:text-5xl">An animal needs help. Know exactly what to do.</h1>
                  <p className="mt-4 text-lg text-muted-foreground">
                    Tell us what's happening. Voiceless searches live and gives you who to call, what to do, and a flyer or report ready to send.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Button size="lg" onClick={() => go("lost")}>Get help now <ArrowRight /></Button>
                    <Button size="lg" variant="outline" onClick={() => toggleChat(true)}>Ask a question</Button>
                  </div>
                </div>
                <img src="/photos/hero.jpg" alt="A puppy looking out from tall grass" className="h-64 w-full object-cover lg:h-full" />
              </section>
              <div className="grid gap-5 lg:grid-cols-3">
                {IDS.map((id) => {
                  const f = FLOWS[id];
                  return (
                    <Card key={id} className="group cursor-pointer transition hover:border-primary hover:shadow-md" onClick={() => go(id)}>
                      <CardHeader>
                        <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-accent text-primary"><f.icon className="size-6" /></span>
                        <CardTitle className="text-lg font-semibold"><button onClick={() => go(id)}>{f.title}</button></CardTitle>
                        <CardDescription className="text-base">{f.blurb}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex items-center gap-1 font-medium text-primary">
                        Start <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-base">
                If a person or animal is in immediate danger, call <a className="font-semibold underline" href="tel:911">911</a> first.
              </p>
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
    </div>
  );
}
