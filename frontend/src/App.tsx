import { useEffect, useState } from "react";
import { Home, Info, Menu, MessageCircle, Moon, Sun } from "lucide-react";
import { FLOWS, type FlowId } from "@/flows";
import { FlowPage, type HomeRequest } from "@/components/FlowPage";
import { Home as HomePage } from "@/components/Home";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { ChatPanel } from "@/components/ChatPanel";
import { Resizer, useWidth } from "@/components/Resizer";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type Page = "home" | "how" | FlowId;
const IDS = Object.keys(FLOWS) as FlowId[];

/* One thumb-index colour per section. */
const TAB: Record<Page, string> = { home: "#e8eee4", lost: FLOWS.lost.color, wildlife: FLOWS.wildlife.color, concern: FLOWS.concern.color, how: "#d8d5c8" };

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
  const [navWidth, setNavWidth] = useWidth("voiceless-nav-width", 240, 76, 340);
  const [chatWidth, setChatWidth] = useWidth("voiceless-chat-width", 368, 300, 640);
  const slim = navWidth < 170; // icons only
  const [requests, setRequests] = useState<Partial<Record<FlowId, HomeRequest>>>({});
  // Chat panel: open on wide screens unless the visitor closed it.
  const [chat, setChat] = useState(() => {
    const saved = localStorage.getItem("voiceless-chat");
    return saved ? saved === "open" : window.innerWidth >= 1440;
  });
  const toggleChat = (open: boolean) => { setChat(open); localStorage.setItem("voiceless-chat", open ? "open" : "closed"); };
  const [dark, setDark] = useDark();
  const go = (p: Page) => { setPage(p); setMenu(false); window.scrollTo(0, 0); };

  const ask = (id: FlowId, text: string, zip: string) => {
    setRequests((r) => ({ ...r, [id]: { text, zip, n: (r[id]?.n ?? 0) + 1 } }));
    go(id);
  };

  // Field-guide thumb tabs: the open section's tab takes the colour of the page it belongs to.
  const tabs = (iconsOnly: boolean) => (
    <nav className="flex flex-col gap-1.5 py-3 pl-3">
      {NAV.map((n) => {
        const open = page === n.id;
        return (
          <button
            key={n.id}
            title={iconsOnly ? n.title : undefined}
            aria-label={iconsOnly ? n.title : undefined}
            aria-current={open ? "page" : undefined}
            onClick={() => go(n.id)}
            style={open ? undefined : { backgroundColor: TAB[n.id] }}
            className={`flex h-13 items-center gap-3 rounded-l-lg px-4 text-left text-lg font-bold transition-[margin] ${open ? "ml-0 bg-background text-foreground" : "ml-3 text-[#16211a] hover:ml-1"}`}
          >
            <n.icon className="size-5 shrink-0" /> {!iconsOnly && <span className="truncate">{n.title}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-shell text-foreground">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 bg-shell px-4 text-shell-foreground">
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu"><Menu /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="bg-shell pr-0">
            <SheetTitle className="p-4 text-shell-foreground">Voiceless</SheetTitle>
            {tabs(false)}
          </SheetContent>
        </Sheet>
        <button className="flex items-center gap-2" onClick={() => go("home")}>
          <Logo />
          <span className="font-heading text-2xl font-bold">Voiceless</span>
        </button>
        <span className="hidden font-heading text-lg italic opacity-80 lg:inline">A voice for animals who can't ask for help</span>
        <Button className="ml-auto bg-[#a9c9e0] text-[#16211a] hover:bg-[#bfd8ea]" onClick={() => toggleChat(!chat)} aria-expanded={chat}>
          <MessageCircle /> <span className="hidden sm:inline">Ask Voiceless</span>
        </Button>
        <Button variant="ghost" size="icon" aria-label="Toggle dark mode" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </header>

      <div className="flex">
        <aside style={{ width: navWidth }} className="sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 md:block">{tabs(slim)}</aside>
        <Resizer width={navWidth} onWidth={setNavWidth} side="left" label="Resize navigation" className="order-none -mr-2 hidden md:flex" />
        <main className="min-w-0 flex-1 bg-background p-4 md:rounded-tl-lg md:p-10">
          <div className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-4xl flex-col">
          {page === "home" && <HomePage onAsk={ask} onOpen={go} />}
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
          {IDS.map((id) => <div key={id} hidden={page !== id}><FlowPage id={id} request={requests[id]} /></div>)}
          <div className="mt-auto pt-8">
            <Footer />
          </div>
          </div>
        </main>
        {chat && <Resizer width={chatWidth} onWidth={setChatWidth} side="right" label="Resize chat" className="ml-1 hidden lg:flex" />}
        {/* Stays mounted so the conversation survives closing the panel. */}
        <aside
          hidden={!chat}
          aria-label="Ask Voiceless"
          style={{ "--chat-width": `${chatWidth}px` } as React.CSSProperties}
          className="fixed inset-x-0 top-16 bottom-0 z-20 overflow-hidden bg-card lg:sticky lg:inset-auto lg:top-16 lg:mr-3 lg:h-[calc(100dvh-4rem)] lg:w-(--chat-width) lg:shrink-0 lg:rounded-t-lg"
        >
          <ChatPanel onClose={() => toggleChat(false)} />
        </aside>
      </div>
    </div>
  );
}
