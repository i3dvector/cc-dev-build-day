import { useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Browser location -> US ZIP via OpenStreetMap. Coordinates are rounded (~100 m) and only the ZIP is kept. */
async function zipFromLocation(): Promise<string> {
  const pos = await new Promise<GeolocationPosition>((ok, fail) => navigator.geolocation.getCurrentPosition(ok, fail, { timeout: 12000, maximumAge: 600000 }));
  const { latitude, longitude } = pos.coords;
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${latitude.toFixed(3)}&lon=${longitude.toFixed(3)}`);
  const zip = String((await res.json())?.address?.postcode ?? "").slice(0, 5);
  if (!/^\d{5}$/.test(zip)) throw new Error("no ZIP here");
  return zip;
}

export function ZipField({ id, value, onChange }: { id: string; value: string; onChange: (zip: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function locate() {
    setBusy(true);
    setError("");
    try {
      const zip = await zipFromLocation();
      onChange(zip);
      localStorage.setItem("voiceless-zip", zip);
    } catch (e) {
      const denied = (e as GeolocationPositionError).code === 1;
      setError(denied ? "Location is blocked. Type a ZIP instead." : "Could not find your ZIP. Type it instead.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Input id={id} inputMode="numeric" maxLength={5} placeholder="ZIP" aria-label="ZIP code" className="w-28" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
        {"geolocation" in navigator && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void locate()}>
            {busy ? <Loader2 className="animate-spin" /> : <LocateFixed />} Use my location
          </Button>
        )}
      </div>
      {error && <p className="mt-1 text-sm text-destructive" role="alert">{error}</p>}
    </div>
  );
}
