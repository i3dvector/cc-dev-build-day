// Which Tavily feature each agent tool uses, shown to the user while it runs.
export const TAVILY: Record<string, string> = {
  web_search: "Tavily Search",
  web_extract: "Tavily Extract",
  web_crawl: "Tavily Crawl",
  web_map: "Tavily Map",
};

export function statusFor(tool: string, input: Record<string, unknown>): string {
  const what = typeof input.query === "string" ? input.query : typeof input.url === "string" ? input.url : "reading official pages";
  return `${TAVILY[tool] ?? "Working"}: ${what}`;
}
