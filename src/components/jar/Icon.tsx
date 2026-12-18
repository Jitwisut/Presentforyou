export default function Icon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" stroke="#392d46" strokeWidth="3" strokeLinejoin="round">
      <rect x="34" y="22" width="52" height="16" rx="5" fill="#d9a86c" />
      <path fill="#e8f4ff" fillOpacity=".85" d="M40 38H80Q94 48 94 66V94Q94 108 80 108H40Q26 108 26 94V66Q26 48 40 38Z" />
      <path fill="#f698c8" d="M60 62 64 71 74 72 66 78 69 88 60 82 51 88 54 78 46 72 56 71Z" />
      <path fill="#ffbf47" d="M40 86 43 92 50 93 45 97 46 104 40 100 34 104 35 97 30 93 37 92Z" />
      <path fill="#95dced" d="M82 82 85 88 91 89 87 93 88 99 82 96 76 99 77 93 73 89 79 88Z" />
      <path stroke="#fff" strokeLinecap="round" d="M34 58Q34 50 40 46" />
    </svg>
  );
}
