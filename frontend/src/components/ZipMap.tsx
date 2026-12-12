import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/** Map of a ZIP code using OpenStreetMap (no API key). Only the ZIP is sent to the geocoder. */
export function ZipMap({ zip, find }: { zip: string; find: string }) {
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null);
  useEffect(() => {
    setPos(null);
    if (!/^\d{5}$/.test(zip)) return;
    let live = true;
    fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=1&postalcode=${zip}`)
      .then((r) => r.json())
      .then((d) => live && d[0] && setPos({ lat: Number(d[0].lat), lon: Number(d[0].lon) }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [zip]);
  if (!pos) return null;
  const bbox = [pos.lon - 0.03, pos.lat - 0.018, pos.lon + 0.03, pos.lat + 0.018].join(",");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><MapPin className="size-5" /> Near {zip}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <iframe
          title={`Map of ${zip}`}
          className="h-64 w-full rounded-lg border"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${pos.lat},${pos.lon}`}
        />
        <Button asChild variant="outline">
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${find} near ${zip}`)}`} target="_blank" rel="noopener noreferrer">
            Find {find} near me
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
