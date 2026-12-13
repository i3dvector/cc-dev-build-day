// Plain-language progress message for each agent tool.
const LABEL: Record<string, string> = {
  web_search: "Searching",
  web_extract: "Reading",
  web_crawl: "Exploring",
  web_map: "Looking for the right page",
};

export function statusFor(tool: string, input: Record<string, unknown>): string {
  const what = typeof input.query === "string" ? input.query : typeof input.url === "string" ? input.url : "official pages";
  return `${LABEL[tool] ?? "Working"}: ${what}`;
}
