export default function Icon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" stroke="#392d46" strokeWidth="3" strokeLinejoin="round">
      <path fill="#d98a5f" d="M34 80H86L80 108H40Z" />
      <rect x="30" y="72" width="60" height="12" rx="4" fill="#e9a37a" />
      <path fill="none" strokeLinecap="round" d="M60 72V44" />
      <path fill="#8fcf9a" d="M60 52Q40 52 36 34Q56 32 60 52Z" />
      <path fill="#8fcf9a" d="M60 44Q80 44 84 26Q64 24 60 44Z" />
      <circle cx="60" cy="24" r="11" fill="#ffb7cf" />
      <circle cx="60" cy="24" r="4" fill="#ffd9e6" />
    </svg>
  );
}
