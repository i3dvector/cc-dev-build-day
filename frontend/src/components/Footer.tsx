const LINKS = [
  ["Anywhere: wildlife help (Animal Help Now)", "https://ahnow.org"],
  ["Anywhere: lost pets (Petco Love Lost)", "https://lost.petcolove.org"],
  ["Seattle Animal Shelter", "https://www.seattle.gov/animal-shelter"],
  ["King County: lost a pet", "https://kingcounty.gov/LostAPet"],
  ["PAWS: found a wild animal", "https://paws.org/resources/found-a-wild-animal/"],
];

export function Footer() {
  return (
    <footer className="space-y-4 rounded-xl border bg-background/90 p-5 text-base text-muted-foreground">
      <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Official resources">
        {LINKS.map(([label, href]) => (
          <a key={href} className="underline hover:text-foreground" href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        ))}
      </nav>
      <p>
        <strong className="text-foreground">AI-generated guidance.</strong> Answers are written by AI from live web search and may be wrong or out of date. Check phone numbers, hours and rules with the linked source before relying on them.
      </p>
      <p>
        Voiceless is not a government agency, a veterinary service or an emergency service, and gives no veterinary or legal advice.
        In an emergency, call 911.
      </p>
      <p>
        © 2026 Voiceless · 2nd place, built with Claude and Tavily at the{" "}
        <a className="underline hover:text-foreground" href="https://luma.com/claude-74no" target="_blank" rel="noopener noreferrer">
          Claude × Tavily Build Day, Seattle
        </a>
      </p>
    </footer>
  );
}
