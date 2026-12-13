/** The Voiceless mark: a paw in a rounded square. Matches public/favicon.svg. */
export function Logo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <g className="fill-primary-foreground">
        <ellipse cx="8.3" cy="14.2" rx="2.5" ry="3.1" transform="rotate(-20 8.3 14.2)" />
        <ellipse cx="13" cy="8.8" rx="2.6" ry="3.3" transform="rotate(-6 13 8.8)" />
        <ellipse cx="19" cy="8.8" rx="2.6" ry="3.3" transform="rotate(6 19 8.8)" />
        <ellipse cx="23.7" cy="14.2" rx="2.5" ry="3.1" transform="rotate(20 23.7 14.2)" />
        <path d="M16 15.2c3.6 0 7.2 4.9 7.2 8 0 2.3-1.8 3-3.5 3-1.4 0-2.4-.8-3.700-.8s-2.300.8-3.700.8c-1.7 0-3.5-.7-3.5-3 0-3.100 3.600-8 7.2-8Z" />
      </g>
    </svg>
  );
}
