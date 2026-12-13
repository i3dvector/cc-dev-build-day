/** One poster layout, drawn on a canvas, used for the preview, the PDF and the social image. */
export interface Photo {
  dataUrl: string; // JPEG
  width: number;
  height: number;
}

export interface FlyerFields {
  headline: string;
  name: string;
  phone: string;
  breed: string;
  looks: string;
  lastSeen: string;
  when: string;
  note: string;
  reward: string;
}

const RED = "#b91c1c";
const INK = "#171717";
const FONT = "system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** Remove unfilled [placeholders] and the punctuation they leave behind. */
const clean = (s: string) =>
  s.replace(/\[[^\]]*\]/g, "").replace(/\s+/g, " ").replace(/( ?[,;–-] ?){2,}/g, ", ").replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, "").replace(/^(around|about|near)$/i, "");

/** Read the agent's "Label: value" flyer draft into fields. */
export function parseDraft(draft: string): FlyerFields {
  const f: FlyerFields = { headline: "LOST PET", name: "", phone: "", breed: "", looks: "", lastSeen: "", when: "", note: "", reward: "" };
  const lines = draft.split("\n").map((l) => l.replace(/[*#_]/g, "").trim()).filter(Boolean);
  if (lines.length) f.headline = clean(lines.shift()!).toUpperCase() || "LOST PET";
  const notes: string[] = [];
  for (const line of lines) {
    const m = line.match(/^([A-Za-z /]{2,20}):\s*(.*)$/);
    const label = m?.[1].toLowerCase() ?? "";
    let raw = m ? m[2] : line;
    // In notes, drop a whole sentence that still has a blank in it (no stray half-sentences).
    if (!/breed|type|animal|look|descri|colou?r|mark|seen|location|where|when|date|time|reward/.test(label))
      // Empty each [blank] first, so punctuation inside it cannot split it across two sentences.
      raw = raw.replace(/\[[^\]]*\]/g, "[]").split(/(?<=[.!?;])\s+/).filter((x) => !x.includes("[")).join(" ");
    // Models sometimes fill a line with a non-answer; a poster should leave it out.
    const value = clean(raw).replace(/^(not sure|unsure|unknown|not (known|specified|provided|given)|n\/?a|none|tbd)\b.*$/i, "");
    if (!value || /\[(pet name|phone|photo)/i.test(line) || /^(name|phone|call|contact)/.test(label)) continue;
    if (/breed|type|animal/.test(label)) f.breed = value.replace(/[,;]?\s*\(?\b(breed unknown|unknown breed|unknown|breed)\)?$/i, "").trim();
    else if (/look|descri|colou?r|mark/.test(label)) f.looks = value;
    else if (/seen|location|where/.test(label)) f.lastSeen = value;
    else if (/when|date|time/.test(label)) f.when = value;
    else if (/reward/.test(label)) f.reward = value;
    else notes.push(value);
  }
  f.note = notes.slice(0, 2).join(" ");
  return f;
}

export function caption(f: FlyerFields): string {
  return [
    `${f.headline}${f.name ? `: ${f.name}` : ""}`,
    [f.breed, f.looks].filter(Boolean).join(", "),
    f.lastSeen && `Last seen: ${f.lastSeen}${f.when ? ` (${f.when})` : ""}`,
    f.note,
    f.phone && `Call or text ${f.phone}`,
  ].filter(Boolean).join("\n");
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) lines[maxLines - 1] = `${lines[maxLines - 1]}…`;
  return lines.slice(0, maxLines);
}

/** Largest font size (up to `size`) at which `text` fits in `width`. */
function fit(ctx: CanvasRenderingContext2D, text: string, size: number, width: number, weight = 800): number {
  let s = size;
  do ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(text).width > width && (s -= 4) > 24);
  return s;
}

/** Letter-shaped by default (150 dpi); pass 1080x1080 for social posts. */
export async function drawPoster(f: FlyerFields, photo: Photo | null, width = 1275, height = 1650): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const u = Math.min(width / 1275, height / 1650); // scale unit
  const pad = 70 * u;
  const inner = width - pad * 2;
  const mid = width / 2;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  // Top banner
  const banner = 210 * u;
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, width, banner);
  ctx.fillStyle = "#fff";
  fit(ctx, f.headline, 170 * u, inner, 900);
  ctx.textBaseline = "middle";
  ctx.fillText(f.headline, mid, banner / 2 + 6 * u);
  ctx.textBaseline = "alphabetic";
  let top = banner;

  if (f.name) {
    ctx.fillStyle = INK;
    const size = fit(ctx, f.name.toUpperCase(), 130 * u, inner, 900);
    top += size + 15 * u;
    ctx.fillText(f.name.toUpperCase(), mid, top);
  }
  top += 30 * u;

  // Bottom call box (measured first so the photo can take the space that is left)
  const boxH = (f.reward ? 330 : 270) * u;
  const boxY = height - boxH;

  // Details table
  const labelW = 290 * u;
  ctx.font = `500 ${40 * u}px ${FONT}`;
  const rows = ([["BREED", f.breed], ["LOOKS", f.looks], ["LAST SEEN", f.lastSeen], ["WHEN", f.when]] as const)
    .filter(([, v]) => v)
    .map(([label, v]) => ({ label, lines: wrap(ctx, v, inner - labelW, 2) }));
  const noteLines = f.note ? wrap(ctx, f.note, inner, 2) : [];
  const rowH = 50 * u;
  const tableH = rows.reduce((h, r) => h + r.lines.length * rowH + 14 * u, 0);
  const noteH = noteLines.length ? noteLines.length * rowH + 20 * u : 0;

  // Photo
  const photoH = Math.max(boxY - top - tableH - noteH - 60 * u, 200 * u);
  if (photo) {
    const img = new Image();
    img.src = photo.dataUrl;
    await img.decode();
    const k = Math.min(inner / photo.width, photoH / photo.height);
    const w = photo.width * k;
    const h = photo.height * k;
    ctx.drawImage(img, mid - w / 2, top + (photoH - h) / 2, w, h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6 * u;
    ctx.strokeRect(mid - w / 2, top + (photoH - h) / 2, w, h);
  } else {
    ctx.strokeStyle = "#a3a3a3";
    ctx.lineWidth = 4 * u;
    ctx.setLineDash([20 * u, 14 * u]);
    ctx.strokeRect(pad, top, inner, photoH);
    ctx.setLineDash([]);
    ctx.fillStyle = "#737373";
    ctx.font = `600 ${44 * u}px ${FONT}`;
    ctx.fillText("Add a photo", mid, top + photoH / 2);
  }

  let y = top + photoH + 60 * u;
  ctx.textAlign = "left";
  for (const row of rows) {
    ctx.fillStyle = RED;
    ctx.font = `800 ${34 * u}px ${FONT}`;
    ctx.fillText(row.label, pad, y);
    ctx.fillStyle = INK;
    ctx.font = `500 ${40 * u}px ${FONT}`;
    for (const line of row.lines) {
      ctx.fillText(line, pad + labelW, y);
      y += rowH;
    }
    y += 14 * u;
  }
  ctx.textAlign = "center";
  if (noteLines.length) {
    y += 14 * u;
    ctx.fillStyle = INK;
    ctx.font = `800 ${40 * u}px ${FONT}`;
    for (const line of noteLines) {
      ctx.fillText(line, mid, y);
      y += rowH;
    }
  }

  // Call box
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, boxY, width, boxH);
  ctx.fillStyle = INK;
  ctx.font = `800 ${52 * u}px ${FONT}`;
  ctx.fillText(f.phone ? "IF SEEN, CALL OR TEXT" : "IF SEEN, PLEASE CALL", mid, boxY + 75 * u);
  const phone = f.phone || "________________";
  fit(ctx, phone, 140 * u, inner, 900);
  ctx.fillText(phone, mid, boxY + 210 * u);
  if (f.reward) {
    ctx.fillStyle = RED;
    fit(ctx, `REWARD: ${f.reward}`, 56 * u, inner);
    ctx.fillText(`REWARD: ${f.reward}`, mid, boxY + 290 * u);
  }
  return canvas;
}
