import { useState } from "react";
import { jsPDF } from "jspdf";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Share } from "@/components/Share";

export interface Photo {
  dataUrl: string; // JPEG
  width: number;
  height: number;
}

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

// The PDF's built-in font only covers basic Latin, so map typographic characters.
const plain = (s: string) => s.replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7e\xa0-\xff\n]/g, "");

function download(text: string, photo: Photo | null) {
  const pdf = new jsPDF({ unit: "pt", format: "letter" });
  const [headline, ...body] = plain(text).split("\n");
  pdf.setFont("helvetica", "bold").setFontSize(56).setTextColor(190, 30, 20);
  pdf.text(headline, 306, 80, { align: "center", maxWidth: 540 });
  let y = 110;
  if (photo) {
    const fit = Math.min(540 / photo.width, 360 / photo.height);
    const w = photo.width * fit;
    const h = photo.height * fit;
    pdf.addImage(photo.dataUrl, "JPEG", 306 - w / 2, y, w, h);
    y += h + 30;
  }
  pdf.setFont("helvetica", "normal").setFontSize(18).setTextColor(20, 20, 20);
  for (const line of pdf.splitTextToSize(body.join("\n").trim(), 520) as string[]) {
    if (y > 750) break;
    pdf.text(line, 306, y, { align: "center" });
    y += 24;
  }
  pdf.save("voiceless-flyer.pdf");
}

export function Flyer({ initial, photo }: { initial: string; photo: Photo | null }) {
  // Drop any "[PHOTO]" placeholder line: the real photo is drawn above the text.
  const [text, setText] = useState(() => initial.split("\n").filter((l) => !/^\s*\[(pet )?photo[^\]]*\]\s*$/i.test(l)).join("\n"));
  const [headline, ...body] = text.split("\n");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Your flyer</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Textarea className="min-h-64" value={text} onChange={(e) => setText(e.target.value)} />
          <Button size="lg" onClick={() => download(text, photo)}>
            <Download /> Download PDF
          </Button>
          <Share text={text} photo={photo} />
        </div>
        <div className="rounded-lg border bg-white p-4 text-center text-black">
          <div className="mb-3 text-4xl font-extrabold text-red-700">{headline}</div>
          {photo ? (
            <img src={photo.dataUrl} alt="Your pet" className="mx-auto mb-3 max-h-64 object-contain" />
          ) : (
            <div className="mb-3 rounded-md border-2 border-dashed border-neutral-300 py-10 text-neutral-500">Add a photo above</div>
          )}
          <div className="whitespace-pre-wrap">{body.join("\n").trim()}</div>
        </div>
      </CardContent>
    </Card>
  );
}
