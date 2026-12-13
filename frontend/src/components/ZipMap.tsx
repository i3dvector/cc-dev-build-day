import { lazy, Suspense } from "react";
import { MapPin } from "lucide-react";
import type { Card as CardData } from "@/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// The map library is large, so it is only downloaded when a map is shown.
const HelpMap = lazy(() => import("@/components/HelpMap"));

export function ZipMap({ zip, find, cards }: { zip: string; find: string; cards: CardData[] }) {
  if (!/^\d{5}$/.test(zip) && !cards.some((c) => c.address)) return null;
  return (
    <Card className="border border-foreground/25 shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl"><MapPin className="size-5" /> Help near {zip || "you"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Suspense fallback={<p className="text-muted-foreground">Loading map…</p>}>
          <HelpMap zip={zip} cards={cards} />
        </Suspense>
        <Button asChild variant="outline">
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${find} near ${zip}`)}`} target="_blank" rel="noopener noreferrer">
            Find {find} near me
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
