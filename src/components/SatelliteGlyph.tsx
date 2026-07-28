interface SatelliteGlyphProps {
  className?: string;
}

export function SatelliteGlyph({ className }: SatelliteGlyphProps) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="square" strokeLinejoin="miter" strokeWidth="1.35">
        <path d="m19 19 10 10m-13-7 10 10m-5-16 10 10" />
        <rect x="17" y="17" width="14" height="14" transform="rotate(45 24 24)" />
        <path d="M10 6h10v12H10zM28 30h10v12H28zM6 10l11 7m14 14 11 7" />
        <path d="M12 9v8m4-5v8m16 11v8m4-5v8" opacity=".55" />
        <circle cx="35.5" cy="12.5" r="3.5" />
        <path d="m29 19 4-4" />
      </g>
    </svg>
  );
}
