// Hand-drawn style SVG doodles (original artwork). Ink strokes + pastel fills.
const ink = "#3B2F4A";
const S = { stroke: ink, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function LogoMark({ size = 36 }: { size?: number }) {
  // presentforyou brand mark (gift box + bear); width follows the artwork's aspect ratio
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-mark.png" alt="" aria-hidden width={Math.round(size * 1.4)} height={size} style={{ height: size, width: "auto" }} />;
}

export function LogoFull({ width = 160, className }: { width?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt="presentforyou" width={width} height={Math.round(width * 0.826)} className={className} style={{ width, height: "auto" }} />;
}

export function BouquetDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={className} aria-hidden>
      <path d="M70 120 100 210 130 120" fill="#DDF3E8" {...S} />
      <path d="M55 105c10 25 80 25 90 0l-15 95H70z" fill="#FFE3EA" {...S} />
      <circle cx="78" cy="132" r="3" fill={ink} />
      <circle cx="100" cy="150" r="3" fill={ink} />
      <circle cx="120" cy="128" r="3" fill={ink} />
      <path d="M40 70c-8-14 6-26 16-16M160 70c8-14-6-26-16-16" fill="#7FC8A9" {...S} />
      <circle cx="70" cy="70" r="22" fill="#F48FB1" {...S} />
      <path d="M62 68c4-8 14-6 14 2s-10 8-10 2" fill="none" {...S} />
      <circle cx="130" cy="70" r="22" fill="#FFC93C" {...S} />
      <circle cx="130" cy="70" r="8" fill="#FFF2C6" {...S} />
      <circle cx="100" cy="45" r="24" fill="#C9B5F5" {...S} />
      <path d="M92 44c3-7 13-6 13 1s-9 7-9 2" fill="none" {...S} />
      <circle cx="100" cy="90" r="18" fill="#FFFFFF" {...S} />
      <circle cx="100" cy="90" r="6" fill="#FFC93C" {...S} />
      <path d="M85 172c10-8 20 8 30 0M100 172l-12 26M100 172l12 26" fill="none" stroke="#F48FB1" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function CakeDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <rect x="20" y="58" width="80" height="44" rx="8" fill="#FFE3EA" {...S} />
      <path d="M20 72c10 8 20-8 30 0s20-8 30 0 20-8 20 0" fill="none" {...S} />
      <rect x="32" y="36" width="56" height="24" rx="7" fill="#FFF2C6" {...S} />
      <path d="M60 18v16" {...S} />
      <path d="M60 8c5 5 4 10 0 10s-5-5 0-10z" fill="#FFC93C" {...S} />
      <circle cx="44" cy="86" r="3" fill={ink} /><circle cx="76" cy="86" r="3" fill={ink} />
    </svg>
  );
}

export function BearDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="34" cy="34" r="13" fill="#FFE4D1" {...S} />
      <circle cx="86" cy="34" r="13" fill="#FFE4D1" {...S} />
      <circle cx="60" cy="62" r="38" fill="#FFE4D1" {...S} />
      <ellipse cx="60" cy="74" rx="14" ry="10" fill="#FFF9F4" {...S} />
      <circle cx="46" cy="56" r="3.5" fill={ink} /><circle cx="74" cy="56" r="3.5" fill={ink} />
      <path d="M56 72c2 3 6 3 8 0" fill="none" {...S} />
      <circle cx="38" cy="70" r="5" fill="#FFD9E2" /><circle cx="82" cy="70" r="5" fill="#FFD9E2" />
      <path d="M30 50h60M28 80h64" stroke="#E7DEFF" strokeWidth="2" strokeDasharray="3 5" />
    </svg>
  );
}

export function BoothDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <rect x="36" y="8" width="48" height="104" rx="6" fill="#FFFFFF" {...S} />
      {[14, 46, 78].map((y) => (
        <rect key={y} x="43" y={y} width="34" height="26" rx="4" fill={y === 46 ? "#DCEBFF" : "#FFD9E2"} {...S} />
      ))}
      <circle cx="54" cy="25" r="2.5" fill={ink} /><circle cx="66" cy="25" r="2.5" fill={ink} />
      <path d="M54 59c3 4 9 4 12 0" fill="none" {...S} />
      <path d="M52 90l4 4 8-8" fill="none" {...S} />
    </svg>
  );
}

export function LetterDoodle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <rect x="14" y="32" width="92" height="64" rx="8" fill="#E7DEFF" {...S} />
      <path d="M14 38l46 32 46-32" fill="none" {...S} />
      <path d="M60 22c-6-10-22-4-14 8l14 12 14-12c8-12-8-18-14-8z" fill="#F48FB1" {...S} />
    </svg>
  );
}

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z" fill="#FFC93C" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
