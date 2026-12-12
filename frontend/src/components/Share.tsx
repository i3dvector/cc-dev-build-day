import { useState } from "react";
import { Check, Copy, ImageDown, MessageCircle, Share2 } from "lucide-react";
import { caption, drawPoster, type FlyerFields, type Photo } from "@/lib/poster";
import { Button } from "@/components/ui/button";

async function squareImage(fields: FlyerFields, photo: Photo | null): Promise<File> {
  const canvas = await drawPoster(fields, photo, 1080, 1350); // 4:5, Instagram's tallest post
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/png"));
  return new File([blob], "voiceless-post.png", { type: "image/png" });
}

export function Share({ fields, photo }: { fields: FlyerFields; photo: Photo | null }) {
  const [copied, setCopied] = useState(false);
  const text = caption(fields);
  const encoded = encodeURIComponent(text.slice(0, 270));
  const online = window.location.protocol === "https:";

  async function download() {
    const url = URL.createObjectURL(await squareImage(fields, photo));
    const a = document.createElement("a");
    a.href = url;
    a.download = "voiceless-post.png";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Phones (and some desktops) can hand the image to any installed app.
  async function share() {
    const files = [await squareImage(fields, photo)];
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
        {link(`https://wa.me/?text=${encoded}`, "WhatsApp")}
        {link(`https://twitter.com/intent/tweet?text=${encoded}`, "X")}
        {online && link(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.origin)}`, "Facebook")}
        <Button variant="outline" onClick={() => void download()}><ImageDown /> Image for Instagram</Button>
        <Button variant="outline" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>
          {copied ? <Check /> : <Copy />} Copy caption
        </Button>
      </div>
    </div>
  );
}
