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
      {kind === 12 && (
        <>
          <path d="M-18 11Q-9 -24 6 -16L19 1L6 -3L14 11Z" />
          <rect x="-20" y="9" width="37" height="9" rx="4" fill="white" />
          <circle cx="18" cy="1" r="5" fill="white" />
        </>
      )}
      {kind === 13 && (
        <>
          <g fill="white">
            <circle cy="9" r="12" />
            <circle cy="-7" r="10" />
          </g>
          <rect x="-12" y="0" width="24" height="6" rx="3" />
          <path d="M-4 -8h.2M4 -8h.2M0 10v.1M0 15v.1" stroke="#37283b" strokeWidth="3" />
          <path d="M0 -5L6 -4" stroke="orange" strokeWidth="3" />
        </>
      )}
      {kind === 14 && (
        <>
          <path d="M0 -21L12 -5H8L17 6H11L21 16H-21L-11 6H-17L-8 -5H-12Z" />
          <path d="M0 17v4" stroke="#bc7248" strokeWidth="6" />
          <path d="M-6 -4L5 0M-11 5L9 11" stroke="#ffdd68" strokeDasharray="1 5" strokeWidth="4" />
        </>
      )}
      {kind === 15 && (
        <>
          <circle r="15" fill="none" stroke={color} strokeWidth="10" strokeDasharray="2 4" />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} transform={`rotate(${a})`} cy="-15" r="3" fill="#ff5064" />
          ))}
          <path d="M-10 10L10 20V10L-10 20Z" fill="#ff5064" />
        </>
      )}
      {kind === 16 && (
        <>
          <path d="M-16 -3L0 -16L16 -3V17H-16Z" />
          <path d="M-19 -1L0 -19L19 -1" fill="none" strokeWidth="5" />
          <path d="M-10 16V3H-2V16M4 3H11V10H4Z" fill="#ffe16f" />
        </>
      )}
      {kind === 17 && (
        <>
          <rect x="-10" y="-4" width="20" height="22" rx="3" />
          <path d="M0 -21Q-14 -4 0 -5Q12 -5 0 -21" fill="#ffc13b" />
          <path d="M-9 1Q-6 9 -2 2T9 2" fill="none" strokeWidth="4" />
        </>
      )}
      {kind === 18 && (
        <g transform="rotate(-25)">
          <path d="M-8 0L-20 -10V10ZM8 0L20 -10V10Z" />
          <circle r="12" />
          <path d="M-6 -9Q-6 0 6 9M0 -11L9 5" fill="none" strokeWidth="3" />
        </g>
      )}
      {kind === 19 && (
        <>
          <path d="M-4 -21Q-2 -3 13 1Q-2 4 -4 21Q-7 4 -20 1Q-7 -3 -4 -21Z" />
          <path d="M14 -18v10M9 -13h10M13 11v6M10 14h6" stroke={color} strokeWidth="3" />
        </>
      )}
      {kind === 20 && (
        <>
          <path d="M-12 13V-8A12 12 0 0 1 12 -8V0Q24 -10 19 3L10 13Z" />
          <rect x="-14" y="12" width="26" height="7" rx="3" fill="white" />
          <path d="M0 -9V4M-6 -3H6" />
        </>
      )}
      {kind === 21 && (
        <>
          <path d="M9 -3Q26 -7 18 7L9 10" fill="none" strokeWidth="5" />
          <path d="M-17 -6H12V10Q10 21 -3 18Q-17 19 -17 10Z" />
          <ellipse cx="-2" cy="-6" rx="14" ry="4" fill="#84482d" />
          <path d="M-7 -12q-4 -4 0 -8M3 -12q-4 -4 0 -8" fill="none" />
        </>
      )}
      {kind === 22 && (
        <>
          <rect x="-20" y="-14" width="40" height="28" rx="4" />
          <path d="M-19 -11L0 3L19 -11" fill="none" />
          <circle r="5" fill="#df3a50" />
        </>
      )}
      {kind === 23 && (
        <>
          <path d="M0 5Q-18 4 -20 -12Q-5 -16 0 5Q0 -14 19 -18Q20 1 0 5Z" />
          {[-7, 0, 7].map((x) => (
            <circle key={x} cx={x} cy={x ? 6 : 13} r="6" fill="#f34657" />
          ))}
        </>
      )}
      {kind >= 24 && kind <= 28 && (
        <>
          {[-1, 1].map((sign) => (
            <g key={sign} transform={`scale(${sign} 1)`}>
              {kind === 24 && <path d="M8 -5L13 -20M11 -12L20 -16" stroke="#db9d52" strokeWidth="4" />}
              {kind === 25 && <circle cx="13" cy="-9" r="7" />}
              {kind === 26 && <ellipse cx="8" cy="-10" rx="5" ry="12" />}
              {kind === 28 && <path d="M4 -6L15 -17L17 1Z" />}
            </g>
          ))}
          <ellipse cy="4" rx="17" ry="15" />
          {kind === 27 && <ellipse cy="7" rx="13" ry="11" fill="white" />}
          <path stroke="#362339" strokeWidth="4" d="M-7 2h.1M7 2h.1" />
          <ellipse
            cy="9"
            rx="4"
            ry="3"
            stroke="none"
            fill={kind === 24 ? "#eb2341" : kind === 27 ? "orange" : "#613540"}
          />
          <path d="M-13 7h3M10 7h3" stroke="#fe98aa" strokeWidth="3" />
        </>
      )}
      {kind === 29 && (
        <>
          <path d="M0 -20Q-26 -1 0 20Q26 -1 0 -20Z" />
          {[-6, 1, 8].map((y) => (
            <path key={y} transform={`translate(0 ${y})`} d="M-10 0L-5 4L0 0L5 4L10 0" fill="none" />
          ))}
        </>
      )}
    </g>
  );
}
