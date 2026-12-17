import { useId } from "react";
export const star = "M0 -21 6 -7 21 -6 10 4 13 19 0 11 -13 19 -10 4 -21 -6 -6 -7Z";
export default function Charm({ kind, color }: { kind: number; color: string }) {
  const id = useId();
  return (
    <g fill={`url(#${id})`} stroke="#ffefd2" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id={id} cx=".32" cy=".25" r=".8">
          <stop stopColor="white" />
          <stop offset=".34" stopColor={color} />
          <stop offset=".8" stopColor={color} />
          <stop offset="1" stopColor="#753448" />
        </radialGradient>
      </defs>
      {kind === 0 && (
        <>
          <path d="M-4 -17v-5h8v5" fill="#edc366" />
          <circle r="18" />
          <path d="M-17 0q4 -7 8 0t9 0 9 0 8 0" fill="none" />
          <circle cx="-7" cy="-9" r="3" fill="white" stroke="none" />
        </>
      )}
      {kind === 1 && <path d="M0 18C-37 -5 -13 -27 0 -12C13 -27 37 -5 0 18Z" />}
      {kind === 2 && <path d={star} />}
      {kind === 3 && (
        <>
          <rect x="-17" y="-11" width="34" height="28" rx="3" />
          <path
            d="M0 17V-11C-18 -11 -11 -25 0 -11C11 -25 18 -11 0 -11M-17 -3H17"
            fill="none"
            strokeWidth="4"
          />
        </>
      )}
      {kind === 4 && (
        <>
          <path d="M0 -3L15 16L6 14L4 20L0 3L-5 20L-8 14L-16 16Z" />
          <path d="M0 -4Q-22 -26 -20 0Q-18 10 0 1Q18 10 20 0Q22 -26 0 -4Z" />
          <circle cy="-2" r="5" />
        </>
      )}
      {kind === 5 && (
        <>
          <circle cy="14" r="5" fill="#ffc554" />
          <path d="M-18 13Q-12 6 -12 -4A12 12 0 0 1 12 -4Q12 6 18 13Z" />
          <path d="M-14 7H14" />
        </>
      )}
      {kind === 6 &&
        Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${60 * i})`}
            d="M0 0V-20M-6 -15L0 -9L6 -15"
            fill="none"
            stroke={color}
            strokeWidth="4"
          />
        ))}
      {kind === 7 && (
        <>
          <path d="M-6 -14H14V7Q14 18 3 18H-12A7 7 0 0 1 -12 4H-6Z" />
          <rect x="-9" y="-19" width="26" height="8" rx="3" fill="ivory" />
        </>
      )}
      {kind === 8 && (
        <g transform="rotate(24)" fill="none" strokeWidth="9">
          <path d="M0 18V-10a8 8 0 1 1 16 0" />
          <path d="M0 18V-10a8 8 0 1 1 16 0" stroke={color} strokeDasharray="4 10" strokeLinecap="butt" />
        </g>
      )}
      {kind === 9 && (
        <>
          <path d="M-6 -6A9 9 0 1 1 6 -6H15Q23 0 8 4L13 14Q10 23 0 11Q-10 23 -13 14L-8 4Q-23 0 -15 -6Z" />
          <path d="M-3 -13h.1M3 -13h.1" stroke="#402131" strokeWidth="3" />
          <path d="M-3 -10Q0 -7 3 -10M0 0v1M0 5v1" fill="none" />
        </>
      )}
      {kind === 10 && <path d="M6 -19A20 20 0 1 0 18 11Q-9 11 6 -19Z" />}
      {kind === 11 && (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} transform={`rotate(${a})`} cy="-10" rx="6" ry="10" />
          ))}
          <circle r="6" fill="#ffcb53" />
        </>
      )}
    </g>
  );
}
