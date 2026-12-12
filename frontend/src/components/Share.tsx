import { useState } from "react";
import { Check, Copy, ImageDown, MessageCircle, Share2 } from "lucide-react";
import type { Photo } from "@/components/Flyer";
import { Button } from "@/components/ui/button";

/** Draw the flyer as a 1080x1080 image for social posts. */
async function squareImage(text: string, photo: Photo | null): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.textAlign = "center";
  const [headline, ...body] = text.split("\n");
  ctx.fillStyle = "#be1e14";
  ctx.font = "800 110px system-ui, sans-serif";
  ctx.fillText(headline, 540, 130, 1020);
  let y = 180;
  if (photo) {
    const img = new Image();
    img.src = photo.dataUrl;
    await img.decode();
    const fit = Math.min(1000 / photo.width, 500 / photo.height);
    ctx.drawImage(img, 540 - (photo.width * fit) / 2, y, photo.width * fit, photo.height * fit);
    y += photo.height * fit + 30;
  }
  const lines = body.filter((l) => l.trim());
  const size = Math.min(40, Math.floor((1060 - y) / Math.max(lines.length, 1) / 1.3));
  ctx.fillStyle = "#111";
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  for (const line of lines) ctx.fillText(line, 540, (y += size * 1.3), 1020);
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
  return new File([blob], "voiceless-post.png", { type: "image/png" });
}

export function Share({ text, photo }: { text: string; photo: Photo | null }) {
  const [copied, setCopied] = useState(false);
  const caption = encodeURIComponent(text.slice(0, 270));
  const online = window.location.protocol === "https:";

  async function download() {
    const url = URL.createObjectURL(await squareImage(text, photo));
    const a = document.createElement("a");
    a.href = url;
    a.download = "voiceless-post.png";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Phones (and some desktops) can hand the image to any installed app.
  async function share() {
    const files = [await squareImage(text, photo)];
    try {
      if (navigator.canShare?.({ files })) await navigator.share({ files, text });
      else await download();
    } catch {
      /* the user closed the share sheet */
    }
  }

  const link = (href: string, label: string) => (
    <Button asChild variant="outline">
      <a href={href} target="_blank" rel="noopener noreferrer"><MessageCircle /> {label}</a>
    </Button>
  );

  return (
    <div className="space-y-2">
      <p className="font-medium">Get neighbours looking</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void share()}><Share2 /> Share</Button>
        {link(`https://wa.me/?text=${caption}`, "WhatsApp")}
        {link(`https://twitter.com/intent/tweet?text=${caption}`, "X")}
        {online && link(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin)}`, "Facebook")}
        <Button variant="outline" onClick={() => void download()}><ImageDown /> Image for Instagram</Button>
        <Button variant="outline" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>
          {copied ? <Check /> : <Copy />} Copy caption
        </Button>
      </div>
    </div>
  );
}
