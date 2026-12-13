import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// Vite must bundle the map's web worker (it imports a sibling module), then MapLibre is told where it is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import type { Card as CardData } from "@/api";
import { geocode, plainHighway, type LngLat } from "@/lib/geocode";

maplibregl.setWorkerUrl(workerUrl);

interface Pin {
  number: number;
  title: string;
  address: string;
  phone: string;
  at: LngLat;
}

const useDarkClass = () => {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const watch = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    watch.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => watch.disconnect();
  }, []);
  return dark;
};

// Built with textContent only: agency names and addresses come from the web and are not trusted as HTML.
function popup(pin: Pin): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = "color:#16211a;font-size:15px;line-height:1.4;max-width:230px";
  const line = (tag: string, text: string) => Object.assign(el.appendChild(document.createElement(tag)), { textContent: text });
  line("strong", `${pin.number}. ${pin.title.split(/[(;]/)[0].trim()}`).style.display = "block";
  line("div", pin.address);
  const link = (label: string, href: string) => {
    const a = line("a", label) as HTMLAnchorElement;
    a.href = href;
    a.style.cssText = "display:inline-block;margin:6px 12px 0 0;font-weight:700;text-decoration:underline";
    if (href.startsWith("http")) (a.target = "_blank"), (a.rel = "noopener noreferrer");
  };
  const phone = pin.phone.replace(/[^\d+]/g, "");
  if (phone.length >= 3) link(`Call ${pin.phone}`, `tel:${phone}`);
  link("Directions", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pin.address)}`);
  return el;
}

/** OpenStreetMap data drawn with MapLibre, tiles from OpenFreeMap (no key). Pins are numbered like the action cards. */
export default function HelpMap({ zip, cards }: { zip: string; cards: CardData[] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const dark = useDarkClass();
  const [home, setHome] = useState<LngLat | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [looking, setLooking] = useState(false);
  const wanted = cards.map((c, i) => ({ number: i + 1, title: c.agency, address: c.address.replace(/\([^)]*\)?/g, "").trim(), phone: c.phone })).filter((p) => p.address);
  const key = JSON.stringify(wanted);

  useEffect(() => {
    let live = true;
    setHome(null);
    if (/^\d{5}$/.test(zip)) void geocode(zip, true).then((at) => live && setHome(at));
    return () => {
      live = false;
    };
  }, [zip]);

  useEffect(() => {
    let live = true;
    setLooking(true);
    void (async () => {
      const found: Pin[] = [];
      for (const p of JSON.parse(key) as Omit<Pin, "at">[]) {
        const plain = plainHighway(p.address);
        const at = (await geocode(p.address)) ?? (plain !== p.address ? await geocode(plain) : null);
        if (at) found.push({ ...p, at });
      }
      if (live) (setPins(found), setLooking(false));
    })();
    return () => {
      live = false;
    };
  }, [key]);

  const ready = home !== null || pins.length > 0;

  useEffect(() => {
    if (!ready || !box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      style: `https://tiles.openfreemap.org/styles/${dark ? "dark" : "liberty"}`,
      center: home ?? pins[0].at,
      zoom: 12,
      cooperativeGestures: true, // page scrolling stays page scrolling
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const bounds = new maplibregl.LngLatBounds();
    if (home) {
      const dot = document.createElement("div");
      dot.style.cssText = "width:18px;height:18px;border-radius:50%;background:#2b7bd6;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.4)";
      dot.title = `ZIP ${zip}`;
      new maplibregl.Marker({ element: dot }).setLngLat(home).addTo(m);
      bounds.extend(home);
    }
    for (const pin of pins) {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = String(pin.number);
      el.setAttribute("aria-label", `${pin.number}. ${pin.title}`);
      el.style.cssText = "width:34px;height:34px;border-radius:50%;background:#a83f1b;color:#fff;font-weight:700;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);cursor:pointer";
      new maplibregl.Marker({ element: el }).setLngLat(pin.at).setPopup(new maplibregl.Popup({ offset: 20 }).setDOMContent(popup(pin))).addTo(m);
      bounds.extend(pin.at);
    }
    if (pins.length) m.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, [ready, home, pins, dark, zip]);

  return (
    <div className="space-y-2">
      {ready ? <div ref={box} className="h-96 w-full overflow-hidden rounded-lg border" /> : <p className="text-muted-foreground">{looking ? "Finding places…" : "No map location found."}</p>}
      {pins.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {pins.map((p) => (
            <li key={p.number}>
              <button type="button" className="rounded-full border px-3 py-1 text-sm hover:bg-accent" onClick={() => map.current?.flyTo({ center: p.at, zoom: 14 })}>
                <strong>{p.number}.</strong> {p.title.split("(")[0].trim()}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">Pin positions are looked up from addresses and may be approximate. Check the address before you travel.</p>
    </div>
  );
}
