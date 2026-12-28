import { Heart, Spark, line } from "./parts";
import m from "../motion.module.css";

/** Garland bulbs, top to bottom: they light in this order. */
const BULBS = [[191, 113], [218, 117], [245, 113], [173, 189], [196, 196], [219, 198], [242, 196], [265, 189], [155, 268], [180, 276], [206, 280], [232, 280], [258, 276], [283, 268]];
const COLORS = ["#ffd95c", "#ffb3c8", "#fff0b0", "#a5dcf2"];

export default function LitTree() {
  return (
    <svg viewBox="0 2 350 348" preserveAspectRatio="xMaxYMax meet" fill="none">
      <rect x="202" y="292" width="32" height="40" fill="#a8683f" {...line} />
      <path d="M218 180Q246 236 312 280 318 290 306 294 294 306 280 296 266 312 250 299 234 314 218 301 202 314 186 299 170 312 156 296 142 306 130 294 118 290 124 280 190 236 218 180Z" fill="#2f8a5c" {...line} />
      <path d="M232 206Q262 246 310 282 304 294 294 296 284 304 280 296 266 312 252 299 262 262 232 206Z" fill="#23724a" />
      <path d="M218 108Q240 158 290 198 296 208 284 211 272 222 260 212 246 226 232 214 218 226 204 214 190 226 176 212 164 222 152 211 140 208 146 198 196 158 218 108Z" fill="#3a9c69" {...line} />
      <path d="M230 134Q254 172 288 200 284 210 274 214 266 218 260 212 250 222 240 219 250 180 230 134Z" fill="#2b8155" />
      <path d="M218 42Q234 88 270 120 276 130 264 133 254 142 243 133 231 144 218 134 205 144 193 133 182 142 172 133 160 130 166 120 202 88 218 42Z" fill="#48ad78" {...line} />
      <path d="M228 68Q242 98 268 122 262 132 254 136 248 138 243 133 238 138 232 139 244 104 228 68Z" fill="#35915f" />
      <g stroke="#ffe9a8" strokeWidth="2.6" strokeLinecap="round">
        <path d="M178 108Q218 126 258 108M162 184Q218 212 276 184M142 262Q218 298 296 262" />
      </g>
      {BULBS.map(([x, y], i) => (
        <g key={i} className={m.bulb} style={{ animationDelay: `${150 + i * 95}ms` }}>
          <circle cx={x} cy={y} r="12" fill={COLORS[i % 4]} fillOpacity=".28" />
          <circle cx={x} cy={y} r="6" fill={COLORS[i % 4]} stroke="#3f2a52" strokeWidth="2" />
        </g>
      ))}
      <Heart x={216} y={88} s={0.62} w={2.8} /><Heart x={196} y={168} s={0.66} fill="#ffd0dc" w={2.8} /><Heart x={246} y={164} s={0.6} w={2.8} /><Heart x={218} y={246} s={0.78} w={2.8} />
      <path className={m.star} d="M218 4 227 24 249 26 232 40 238 62 218 50 198 62 204 40 187 26 209 24Z" fill="#ffd54d" {...line} />
      {/* wrapped present in front */}
      <path d="M22 268H120V336H22Z" fill="#ffd9a0" {...line} />
      <path d="M96 268H120V336H88Q98 310 96 268Z" fill="#f2bf7c" />
      <path d="M22 268H120V336H22Z" {...line} />
      <rect x="14" y="248" width="114" height="24" rx="6" fill="#ffe6bd" {...line} />
      <path d="M61 248H81V336H61Z" fill="#f58fab" {...line} />
      <path d="M71 246Q40 210 34 230 32 252 71 246 102 210 108 230 110 252 71 246Z" fill="#f9a9bf" {...line} />
      <circle cx="71" cy="244" r="8" fill="#f58fab" {...line} />
      <path d="M-60 349Q-40 330-4 334 24 318 58 330 88 320 112 332 150 314 190 326 226 312 258 324 296 310 320 326 344 326 348 349Z" fill="#fff8f0" {...line} />
      <path d="M36 338Q52 332 68 338M168 338Q190 332 212 338M284 336Q300 330 314 338" stroke="#d9dff0" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 58A36 36 0 1 0 146 104 30 30 0 0 1 112 58Z" fill="#ffe59a" {...line} />
      <Spark x={318} y={62} s={0.9} fill="#fff0b0" className={m.twinkleBox} />
      <Spark x={330} y={170} s={0.7} fill="#fff0b0" className={m.twinkleBox} />
      <Spark x={64} y={176} s={0.8} fill="#fff0b0" className={m.twinkleBox} />
    </svg>
  );
}
