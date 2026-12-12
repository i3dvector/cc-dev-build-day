import { useEffect, useState } from "react";
import { Home, Info, Menu, MessageCircle, Moon, PawPrint, Sun, ArrowRight } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { FlowPage } from "@/components/FlowPage";
import { Footer } from "@/components/Footer";
import { ChatPage } from "@/components/ChatPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Page = "home" | "how" | "chat" | FlowId;
const IDS = Object.keys(FLOWS) as FlowId[];
const NAV = [
  { id: "home" as Page, title: "Home", icon: Home },
  ...IDS.map((id) => ({ id: id as Page, title: FLOWS[id].title, icon: FLOWS[id].icon })),
  { id: "chat" as Page, title: "Ask Voiceless", icon: MessageCircle },
  { id: "how" as Page, title: "How it works", icon: Info },
];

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
    <div className="min-h-screen bg-background text-foreground">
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
        <Button variant="outline" size="icon" className="ml-auto" aria-label="Toggle dark mode" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </header>

      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 border-r bg-card md:block">{nav}</aside>
        <main className="min-w-0 flex-1 p-4 md:p-8">
          <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-5xl flex-col">
          {page === "home" && (
            <div className="space-y-8">
              <section className="rounded-2xl bg-accent p-8 md:p-12">
                <h1 className="max-w-xl text-4xl font-extrabold tracking-tight md:text-5xl">An animal needs help. Know exactly what to do.</h1>
                <p className="mt-4 max-w-xl text-lg text-muted-foreground">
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
              <Accordion type="single" collapsible>
                {FAQ.map(([q, a]) => (
                  <AccordionItem key={q} value={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
          {/* Flow pages stay mounted so results survive switching tabs. */}
          {IDS.map((id) => <div key={id} hidden={page !== id}><FlowPage id={id} initial="" /></div>)}
          <div hidden={page !== "chat"}><ChatPage /></div>
          <div className="mt-auto">
            <Footer />
          </div>
          </div>
        </main>
      </div>
    </div>
  );
}
