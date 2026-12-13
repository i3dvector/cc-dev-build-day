import { useEffect, useState } from "react";

/** A panel width that the visitor can drag (or nudge with arrow keys), remembered in this browser. */
export function useWidth(key: string, initial: number, min: number, max: number) {
  const [width, setWidth] = useState(() => {
    const saved = Number(localStorage.getItem(key));
    return saved >= min && saved <= max ? saved : initial;
  });
  useEffect(() => localStorage.setItem(key, String(width)), [key, width]);
  return [width, (w: number) => setWidth(Math.round(Math.min(max, Math.max(min, w))))] as const;
}

export function Resizer({ width, onWidth, side, label, className = "" }: { width: number; onWidth: (w: number) => void; side: "left" | "right"; label: string; className?: string }) {
  const sign = side === "left" ? 1 : -1; // dragging right widens a left panel and narrows a right one
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      tabIndex={0}
      className={`group z-10 flex w-2 shrink-0 cursor-col-resize touch-none items-center justify-center self-stretch focus-visible:outline-none ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        const startX = e.clientX;
        const start = width;
        const move = (m: PointerEvent) => onWidth(start + sign * (m.clientX - startX));
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") onWidth(width - sign * 16);
        if (e.key === "ArrowRight") onWidth(width + sign * 16);
      }}
    >
      {/* the left handle sits on the white page, the right one on the green cover */}
      <span className={`sticky top-1/2 h-12 w-1 rounded-full ${side === "left" ? "bg-foreground/20 group-hover:bg-foreground/70 group-focus-visible:bg-foreground" : "bg-shell-foreground/30 group-hover:bg-shell-foreground group-focus-visible:bg-shell-foreground"}`} />
    </div>
  );
}
