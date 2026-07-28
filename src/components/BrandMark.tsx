interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="brand-mark" aria-label="Orbital Bloom">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="square" strokeWidth="1.7">
          <path d="M4 16c5.6-10.5 18.4-10.5 24 0-5.6 10.5-18.4 10.5-24 0Z" />
          <path d="M16 4c10.5 5.6 10.5 18.4 0 24C5.5 22.4 5.5 9.6 16 4Z" />
          <circle cx="16" cy="16" r="2.7" fill="currentColor" />
        </g>
      </svg>
      {!compact && <span>ORBITAL BLOOM</span>}
    </span>
  );
}
