/** Address or ZIP -> coordinates with OpenStreetMap's Nominatim. Cached, and at most one request a second (their usage policy). */
export type LngLat = [number, number];

const KEY = "voiceless-geo";
const cache: Record<string, LngLat | null> = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
})();

let queue: Promise<unknown> = Promise.resolve();

/** The geocoder knows "State Route 9", not "WA-9" or "SR 9 SE". */
export const plainHighway = (address: string) => address.replace(/\b(?!US\b)(?:SR[- ]?|[A-Z]{2}-)(\d+)(?: (?:NE|NW|SE|SW|N|S|E|W)\b)?/g, "State Route $1").replace(/State Route (\d+) (?:NE|NW|SE|SW)\b/g, "State Route $1");

export function geocode(query: string, isZip = false): Promise<LngLat | null> {
  const key = `${isZip ? "zip:" : ""}${query}`;
  if (key in cache) return Promise.resolve(cache[key]);
  const job = queue.then(async () => {
    if (key in cache) return cache[key];
    const params = isZip ? `postalcode=${encodeURIComponent(query)}` : `q=${encodeURIComponent(query)}`;
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=us&limit=1&${params}`);
    if (!res.ok) throw new Error("geocoder unavailable");
    const [hit] = await res.json();
    cache[key] = hit ? [Number(hit.lon), Number(hit.lat)] : null;
    localStorage.setItem(KEY, JSON.stringify(cache));
    await new Promise((r) => setTimeout(r, 1100));
    return cache[key];
  });
  queue = job.catch(() => {});
  return job.catch(() => null);
}
