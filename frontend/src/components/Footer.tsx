const GROUPS: [string, [string, string][]][] = [
  ["Anywhere in the US", [
    ["Wildlife help (Animal Help Now)", "https://ahnow.org"],
    ["Lost pets (Petco Love Lost)", "https://lost.petcolove.org"],
  ]],
  ["Seattle area", [
    ["Seattle Animal Shelter", "https://www.seattle.gov/animal-shelter"],
    ["King County: lost a pet", "https://kingcounty.gov/LostAPet"],
    ["PAWS: found a wild animal", "https://paws.org/resources/found-a-wild-animal/"],
  ]],
];

export function Footer() {
  return (
    <footer className="border-t pt-8 pb-2 text-sm text-muted-foreground">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr]">
        {GROUPS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-3 font-semibold text-foreground">{title}</h2>
            <ul className="space-y-2">
              {links.map(([label, href]) => (
                <li key={href}><a className="hover:text-primary hover:underline" href={href} target="_blank" rel="noopener noreferrer">{label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="space-y-3 sm:col-span-2 lg:col-span-1">
          <h2 className="font-semibold text-foreground">Please note</h2>
          <p>Answers are written by AI from live web search and may be wrong or out of date. Check phone numbers, hours and rules with the linked source.</p>
          <p>Voiceless is not a government, veterinary or emergency service. In an emergency, call 911.</p>
        </div>
      </div>
      <p className="mt-8 border-t pt-4">
        © 2026 Voiceless · 2nd place, built with Claude and Tavily at the{" "}
        <a className="underline hover:text-primary" href="https://luma.com/claude-74no" target="_blank" rel="noopener noreferrer">
          Claude × Tavily Build Day, Seattle
        </a>
      </p>
    </footer>
  );
}
