import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { Download } from "lucide-react";
import { drawPoster, parseDraft, type FlyerFields, type Photo } from "@/lib/poster";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Share } from "@/components/Share";

export type { Photo };

/** Shrink and re-encode as JPEG in the browser (also drops EXIF data such as GPS location). */
export async function readPhoto(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/jpeg", 0.85), width: canvas.width, height: canvas.height };
}

const INPUTS: [keyof FlyerFields, string, string][] = [
  ["headline", "Headline", "LOST DOG"],
  ["name", "Pet's name", "Biscuit"],
  ["phone", "Phone number", "206-555-0142"],
  ["breed", "Breed / animal", "Beagle"],
  ["looks", "Looks like", "Tri-colour, red collar"],
  ["lastSeen", "Last seen", "Green Lake, north end"],
  ["when", "When", "Today around 10am"],
  ["note", "Note", "Friendly, please do not chase"],
  ["reward", "Reward (optional)", ""],
];

async function download(fields: FlyerFields, photo: Photo | null) {
  const canvas = await drawPoster(fields, photo);
  const pdf = new jsPDF({ unit: "pt", format: "letter" });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 612, 792);
  pdf.save("voiceless-flyer.pdf");
}

export function Flyer({ initial, pet, phone, photo }: { initial: string; pet: string; phone: string; photo: Photo | null }) {
  const [edits, setEdits] = useState<Partial<FlyerFields>>({});
  const [preview, setPreview] = useState("");
  // Name and phone follow the form above until edited here.
  const fields: FlyerFields = { ...parseDraft(initial), name: pet, phone, ...edits };
  const key = JSON.stringify(fields);

  useEffect(() => {
    let live = true;
    void drawPoster(JSON.parse(key) as FlyerFields, photo).then((c) => live && setPreview(c.toDataURL("image/jpeg", 0.85)));
    return () => {
      live = false;
    };
  }, [key, photo]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Your flyer</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {INPUTS.map(([id, label, hint]) => (
            <div key={id} className="space-y-1">
              <Label htmlFor={`flyer-${id}`}>{label}</Label>
              <Input id={`flyer-${id}`} value={fields[id]} placeholder={hint} maxLength={140} onChange={(e) => setEdits((x) => ({ ...x, [id]: e.target.value }))} />
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {preview && <img src={preview} alt="Flyer preview" className="w-full rounded-lg border shadow-md" />}
          <Button size="lg" onClick={() => void download(fields, photo)}>
            <Download /> Download PDF
          </Button>
          <Share fields={fields} photo={photo} />
        </div>
      </CardContent>
    </Card>
  );
}
