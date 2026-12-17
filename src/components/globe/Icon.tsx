export default function Icon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
      stroke="#392d46"
      strokeWidth="3"
      strokeLinejoin="round"
    >
      <circle cx="60" cy="53" r="46" fill="#76b5d7" />
      <path fill="#1e8a72" d="M76 19 57 50H65L48 77H103L87 50H95Z" />
      <g fill="#fff">
        <circle cx="46" cy="73" r="20" />
        <circle cx="46" cy="47" r="16" />
      </g>
      <path fill="#eb5564" d="M28 40Q33 11 60 30L64 38ZM30 57L64 57V66H30Z" />
      <path strokeLinecap="round" d="M40 46V47M53 46V47" />
      <path stroke="white" strokeLinecap="round" d="M26 29Q18 37 19 48M68 24H69M88 64H89M71 75H72" />
      <path fill="#be6648" d="M24 86H96L102 108H18Z" />
      <path stroke="#ffdc86" d="M26 96H94" />
    </svg>
  );
}
