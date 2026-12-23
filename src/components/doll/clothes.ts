// Clothes, shoes and what goes around the neck. Everything follows the body's own outline, so it fits thin and chubby dolls.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { DollDoc, PatternKind } from "@/lib/doll";
import { bowGeometry } from "../bouquet/ribbon";
import { heartPoints, starPoints } from "../three/shapes";
import { Bucket, E, FWD, M, SH, V, ZERO, blob, bodyShell, bodySkin, capsule, ellipsoid, faceQ, flower, fluff, lathe, puffy, radiusAt, rib, ring, sewOn, skirt, sleeve, strap, tube, type Rig, type Skin } from "./kit";

const GOLD = "#FFD166", WHITE = "#FFFFFF";

/** Where something hangs flat on the front of the body. `phi` moves it around the side. */
const front = (rig: Rig, y: number, out = 0.03, phi = 0, roll = 0) => sewOn(bodySkin(rig), y, phi, out, roll);

function sleeves(b: Bucket, rig: Rig, color: string, length: number, cuff?: string, o: { wide?: number; trim?: "fur" } = {}) {
  if (rig.shape.arms !== "arm") return;
  for (const i of [0, 1] as const) {
    const to = i === rig.waving && rig.waver ? rig.waver : b, m = M(rig.shoulder[i], rig.armQ[i]).multiply(M(V(0, 0.06, 0))), L = rig.armL[i] * length + 0.06, end = rig.armR + 0.035 + (o.wide ?? 0);
    to.add("yarn", sleeve(L, end, rig.armR + 0.05), color, m);
    if (o.trim) fluff(to, m.clone().multiply(M(V(0, -L, 0))), end, 0.036, cuff!);
    else if (cuff) to.add("yarn", rib(ring(end, 0.026), 14, 0.06), cuff, m.clone().multiply(M(V(0, -L, 0))));
  }
}

const motif: Record<PatternKind, () => THREE.BufferGeometry> = {
  dots: () => blob(0.03, 0.03, 0.009, 12),
  hearts: () => puffy(heartPoints(0.036, 20), 0.004, 0.006),
  stars: () => puffy(starPoints(0.042, 5, 0.5), 0.004, 0.005),
  flowers: () => blob(0.016, 0.016, 0.012, 8),
  diamonds: () => puffy([[0, 0.05], [0.034, 0], [0, -0.05], [-0.034, 0]], 0.004, 0.005),
};
/** Small felt shapes sewn all over a piece of cloth, every other row shifted by half. */
function sewPattern(b: Bucket, kind: PatternKind, color: string, skin: Skin, y0: number, y1: number, clear: number) {
  const one = motif[kind]();
  for (let y = y0 + 0.07, row = 0; y < y1 - 0.04; y += 0.135, row++) {
    const n = Math.max(5, Math.round((Math.PI * 2 * skin(y)) / 0.235));
    for (let i = 0; i < n; i++) {
      const phi = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      if (Math.abs(phi > Math.PI ? phi - Math.PI * 2 : phi) < clear) continue;
      const at = sewOn(skin, y, phi, 0.006);
      if (kind === "flowers") {
        for (let k = 0; k < 5; k++) b.add("felt", one, color, at.clone().multiply(M(V(Math.sin(k * 1.257) * 0.021, Math.cos(k * 1.257) * 0.021, 0))));
        b.add("felt", one, GOLD, at.multiply(M(V(0, 0, 0.004), undefined, 0.8)));
      } else b.add("felt", one, color, at);
    }
  }
}

const buttons = (b: Bucket, rig: Rig, color: string, ys: number[], phi = 0, size = 0.026) => ys.forEach((y) => b.add("gloss", blob(size, size, 0.012, 12), color, front(rig, y, 0.034, phi)));

export function top(b: Bucket, d: DollDoc, rig: Rig) {
  const { kind, color, color2, stripes, pattern } = d.top;
  const H = rig.H, off = 0.026, y1 = rig.neckY - 0.02;
  const skin = bodySkin(rig, off);
  /** a shirt from y0 up to the neck, and its hem */
  const shirt = (y0: number, c = color, hem: THREE.BufferGeometry | null = ring(skin(y0), 0.02)) => {
    b.add("yarn", bodyShell(rig, y0, y1, off), c);
    if (hem) b.add("yarn", hem, c, M(V(0, y0, 0)));
  };
  const hood = () => {
    b.add("yarn", ellipsoid(rig.neckR + 0.1, 0.1, rig.neckR + 0.06, 30, 10), color, M(V(0, rig.neckY - 0.01, -0.09), E(-0.42, 0, 0)));
  };
  let cloth: { skin: Skin; y0: number; y1: number; clear: number } = { skin, y0: H * 0.14, y1, clear: 0 };
  switch (kind) {
    case "tee":
    case "sweater": {
      const y0 = kind === "tee" ? H * 0.36 : H * 0.14;
      if (stripes) {
        const band = SH * 4;
        let k = 0;
        for (let y = y0; y < y1; y += band, k++) b.add("yarn", bodyShell(rig, y, Math.min(y1, y + band), off), k % 2 ? color2 : color);
      } else b.add("yarn", bodyShell(rig, y0, y1, off), color);
      b.add("yarn", kind === "sweater" ? rib(ring(skin(y0), 0.035), 40, 0.04) : ring(skin(y0), 0.02), kind === "sweater" ? color : stripes ? color2 : color, M(V(0, y0, 0)));
      sleeves(b, rig, color, kind === "tee" ? 0.38 : 0.82, kind === "sweater" ? color : undefined);
      // a little heart on the chest
      if (kind === "tee" && !stripes && !pattern) b.add("felt", puffy(heartPoints(0.09, 32), 0.01, 0.012), color2, sewOn(skin, H * 0.66, 0.24, 0.012));
      cloth.y0 = y0;
      break;
    }
    case "dress": {
      const yw = H * 0.5, r0 = skin(yw), r1 = rig.R + 0.2;
      shirt(yw, color, null);
      b.add("yarn", skirt(r0, yw, r1, 0.045, 14, 0.022), color);
      // a crocheted shell edge
      const n = Math.round((Math.PI * 2 * r1) / 0.105), shell = blob(0.058, 0.036, 0.026, 10);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        b.add("felt", shell, color2, M(V(Math.sin(a) * r1, 0.038, Math.cos(a) * r1), E(0, a, 0)));
      }
      b.add("satin", ring(r0 + 0.01, 0.024, false), color2, M(V(0, yw, 0)));
      b.add("satin", bowGeometry(), color2, sewOn(skin, yw, Math.PI, 0.03).multiply(M(ZERO, undefined, 0.75)));
      sleeves(b, rig, color, 0.3);
      cloth = { skin: (y) => (y > yw ? skin(y) : r0 + (r1 - r0) * Math.pow((yw - y) / (yw - 0.045), 0.8) + 0.012), y0: 0.05, y1, clear: 0 };
      break;
    }
    case "overalls": {
      const yw = H * 0.48;
      b.add("yarn", bodyShell(rig, 0.03, yw, off), color);
      // bib: the front of the chest only
      b.add("yarn", bodyShell(rig, yw - 0.02, H * 0.78, off, { phi0: -0.55, phiLen: 1.1 }), color);
      // leg cuffs
      if (rig.shape.feet === "leg" && rig.armL && !["seal", "whale", "octopus"].includes(d.animal))
        for (const i of [0, 1] as const) b.add("yarn", sleeve(0.12, rig.legR + 0.035, rig.legR + 0.045), color, M(rig.hip[i], rig.legQ[i]).multiply(M(V(0, 0.02, 0))));
      // straps over the shoulders + buttons + pocket
      const yb = H * 0.77, rb = skin(yb);
      for (const s of [-1, 1]) {
        const a = s * 0.42, at = V(Math.sin(a) * rb, yb, Math.cos(a) * rb);
        b.add("yarn", tube([at, V(s * 0.2, rig.neckY + 0.02, 0.12), V(s * 0.22, rig.neckY + 0.02, -0.12), V(s * 0.24, y1 - 0.06, -Math.sqrt(Math.max(0.01, skin(y1 - 0.06) ** 2 - 0.0576)))], 0.022, { seg: 20 }), color);
        b.add("yarn", strap(skin, [[Math.PI - s * 0.5, y1 - 0.02], [Math.PI + s * 0.3, yw - 0.02]], 0.05, 0.012), color);
        b.add("gloss", blob(0.026, 0.026, 0.012, 10), color2, M(at.clone().add(V(0, -0.02, 0.012)), faceQ(V(Math.sin(a), 0, Math.cos(a)))));
      }
      b.add("felt", new RoundedBoxGeometry(0.16, 0.12, 0.014, 2, 0.01), color2, sewOn(skin, H * 0.6, 0, 0.008));
      cloth = { skin, y0: 0.03, y1: yw, clear: 0 };
      break;
    }
    case "hoodie": {
      const y0 = H * 0.14;
      shirt(y0, color, rib(ring(skin(y0), 0.035), 40, 0.04));
      sleeves(b, rig, color, 0.84, color);
      hood();
      b.add("yarn", strap(skin, [[-0.42, H * 0.3], [0, H * 0.32], [0.42, H * 0.3]], (t) => H * (0.13 + 0.1 * Math.sin(t * Math.PI)), 0.012), color);
      for (const s of [-1, 1]) {
        const a = sewOn(skin, y1 - 0.02, s * 0.2, 0.05), end = sewOn(skin, y1 - 0.2, s * 0.22, 0.03), p = V().setFromMatrixPosition(a), q = V().setFromMatrixPosition(end);
        b.add("satin", tube([p, p.clone().lerp(q, 0.5).add(V(0, 0, 0.015)), q], 0.011, { seg: 8, radial: 6, stitch: false }), color2);
        b.add("plastic", blob(0.014, 0.024, 0.014, 8), color2, M(q));
      }
      cloth = { skin, y0: H * 0.42, y1: y1 - 0.06, clear: 0.34 };
      break;
    }
    case "shirt": {
      const y0 = H * 0.2;
      shirt(y0);
      sleeves(b, rig, color, 0.5, color);
      b.add("felt", strap(skin, [[0, y0], [0, y1]], 0.075, 0.006), color);
      buttons(b, rig, color2, [0.3, 0.47, 0.64].map((k) => H * k));
      for (const s of [-1, 1]) b.add("felt", puffy([[0, 0], [s * 0.17, 0.045], [s * 0.19, -0.045], [s * 0.055, -0.115]], 0.006, 0.01), color, sewOn(skin, y1 - 0.01, s * 0.05, 0.034).multiply(M(ZERO, E(-0.15, 0, 0))));
      b.add("felt", new RoundedBoxGeometry(0.11, 0.11, 0.012, 2, 0.008), color, sewOn(skin, H * 0.6, 0.45, 0.008));
      b.add("satin", ring(rig.neckR + 0.012, 0.028, false), color, M(V(0, y1 + 0.02, 0)));
      break;
    }
    case "sailor": {
      const yw = H * 0.42, r0 = skin(yw), r1 = rig.R + 0.16;
      shirt(yw, color, null);
      b.add("yarn", skirt(r0, yw, r1, 0.06, 20, 0.024), color2);
      b.add("satin", ring(r0 + 0.006, 0.018, false), color2, M(V(0, yw, 0)));
      sleeves(b, rig, color, 0.42, color2);
      // the square collar: wide at the back, meeting in a point on the chest
      const collar = (w: number, c: string, out: number) => {
        for (const s of [-1, 1]) b.add("felt", strap(skin, [[0, H * 0.62], [s * 0.55, y1 - 0.05], [s * 1.5, y1 - 0.02]], (t) => w * (0.35 + 0.65 * t), out), c);
        b.add("felt", strap(skin, [[Math.PI, H * 0.62], [Math.PI, y1 + 0.02]], w * 4.2, out), c);
      };
      collar(0.13, color2, 0.012);
      for (const s of [-1, 1]) b.add("satin", strap(skin, [[s * 0.04, H * 0.605], [s * 0.6, y1 - 0.095], [s * 1.5, y1 - 0.075]], 0.014, 0.024), WHITE);
      b.add("satin", bowGeometry(), "#E5484D", sewOn(skin, H * 0.6, 0, 0.05).multiply(M(ZERO, undefined, 0.8)));
      break;
    }
    case "vest": {
      const y0 = H * 0.2;
      shirt(y0, color, rib(ring(skin(y0), 0.032), 40, 0.05));
      for (const s of [-1, 1]) b.add("yarn", strap(skin, [[0, H * 0.58], [s * 0.42, y1 + 0.01]], 0.045, 0.014), color2);
      if (!pattern) for (const [p, y, k] of [[0, 0.4, 1], [-0.42, 0.4, 0.86], [0.42, 0.4, 0.86], [-0.21, 0.53, 0.7], [0.21, 0.53, 0.7], [-0.21, 0.28, 0.7], [0.21, 0.28, 0.7]] as const)
        b.add("felt", puffy([[0, 0.085], [0.058, 0], [0, -0.085], [-0.058, 0]], 0.006, 0.007), color2, sewOn(skin, H * y, p, 0.006).multiply(M(ZERO, undefined, k)));
      if (rig.shape.arms === "arm") for (const i of [0, 1] as const) b.add("yarn", rib(ring(rig.armR + 0.03, 0.026), 14, 0.06), color2, M(rig.shoulder[i], rig.armQ[i]).multiply(M(V(0, -0.02, 0))));
      break;
    }
    case "jersey": {
      const y0 = H * 0.2;
      shirt(y0);
      sleeves(b, rig, color, 0.42, color2);
      for (const s of [-1, 1]) for (const k of [0, 0.1]) b.add("felt", strap(skin, [[s * (1.42 + k), y0], [s * (1.42 + k), y1 - 0.05]], 0.026, 0.006), color2);
      b.add("yarn", rib(ring(rig.neckR, 0.026), 30, 0.05), color2, M(V(0, y1 + 0.01, 0)));
      const one = (m: THREE.Matrix4) => b.add("felt", puffy([[-0.035, 0.05], [0.01, 0.09], [0.03, 0.09], [0.03, -0.09], [-0.012, -0.09], [-0.012, 0.045], [-0.035, 0.03]], 0.006, 0.007), color2, m);
      const zero = (m: THREE.Matrix4) => b.add("felt", new THREE.TorusGeometry(0.058, 0.02, 8, 24).scale(0.85, 1.35, 0.5), color2, m);
      for (const back of [0, Math.PI]) {
        one(sewOn(skin, H * 0.52, back + (back ? 0.17 : -0.17), 0.012));
        zero(sewOn(skin, H * 0.52, back + (back ? -0.13 : 0.13), 0.012));
      }
      break;
    }
    case "tutu": {
      const yw = H * 0.46, r0 = skin(yw);
      shirt(yw, color, null);
      [[0.27, -0.13, color], [0.24, -0.075, color2], [0.2, -0.02, color]].forEach(([w, drop, c], i) => b.add("satin", skirt(r0 - 0.02, yw - i * 0.012 + 0.012, r0 + (w as number), yw + (drop as number), 20 + i * 3, 0.03, 0.9), c as string));
      b.add("satin", ring(r0 + 0.012, 0.026, false), color2, M(V(0, yw + 0.012, 0)));
      b.add("satin", bowGeometry(), color2, sewOn(skin, yw + 0.01, Math.PI, 0.03));
      for (const s of [-1, 1]) flower(b, sewOn(skin, y1 - 0.09, s * 0.16, 0.012), s < 0 ? color2 : WHITE, 0.62);
      cloth.y0 = yw;
      break;
    }
    case "gown": {
      const yw = H * 0.52, r0 = skin(yw), r1 = rig.R + 0.32;
      shirt(yw, color, null);
      b.add("satin", skirt(r0, yw, r1, 0.03, 16, 0.045, 0.7), color);
      b.add("satin", skirt(r0 + 0.006, yw, r1 - 0.06, H * 0.2, 12, 0.03, 0.62), color);
      fluff(b, M(V(0, 0.028, 0)), r1, 0.03, WHITE);
      for (let i = 0; i < 22; i++) b.add("gloss", blob(0.014, 0.014, 0.014, 8), WHITE, sewOn(skin, y1 - 0.02 - 0.05 * Math.cos((i / 22) * Math.PI * 2) ** 2, (i / 22) * Math.PI * 2, 0.01));
      b.add("satin", ring(r0 + 0.012, 0.024, false), color2, M(V(0, yw, 0)));
      b.add("satin", bowGeometry("long"), color2, sewOn(skin, yw, Math.PI, 0.04).multiply(M(ZERO, undefined, 1.1)));
      for (const p of [-0.22, 0, 0.22]) flower(b, sewOn(skin, yw + 0.005, p, 0.03), p ? color2 : WHITE, p ? 0.7 : 0.95);
      cloth = { skin: (y) => (y > yw ? skin(y) : r0 + (r1 - r0) * Math.pow((yw - y) / (yw - 0.03), 0.7) + 0.014), y0: 0.06, y1: H * 0.2 + 0.05, clear: 0 };
      break;
    }
    case "tux": {
      const y0 = H * 0.17;
      shirt(y0);
      sleeves(b, rig, color, 0.84, color2);
      b.add("felt", strap(skin, [[0, H * 0.3], [0, y1]], (t) => 0.05 + 0.2 * t, 0.007), color2);
      for (const s of [-1, 1]) b.add("satin", strap(skin, [[s * 0.03, H * 0.31], [s * 0.3, H * 0.62], [s * 0.36, y1 + 0.01]], (t) => 0.045 + 0.06 * Math.sin(t * 2.4), 0.018), color);
      buttons(b, rig, "#2B2233", [0.5, 0.64].map((k) => H * k), 0, 0.017);
      buttons(b, rig, GOLD, [H * 0.27, H * 0.2], 0.02, 0.022);
      b.add("satin", bowGeometry(), "#2B2233", front(rig, y1 - 0.03, 0.05).multiply(M(ZERO, undefined, 0.62)));
      flower(b, sewOn(skin, H * 0.66, 0.6, 0.03), "#FF8FAB", 0.55);
      break;
    }
    case "yukata": {
      const yw = H * 0.46;
      shirt(0.03, color, ring(skin(0.05), 0.022));
      if (rig.shape.arms === "arm") for (const i of [0, 1] as const) {
        const to = i === rig.waving && rig.waver ? rig.waver : b;
        to.add("yarn", sleeve(rig.armL[i] * 0.8 + 0.06, rig.armR + 0.13, rig.armR + 0.05), color, M(rig.shoulder[i], rig.armQ[i]).multiply(M(V(0, 0.06, 0))));
      }
      b.add("satin", strap(skin, [[0.32, y1 + 0.01], [0.02, H * 0.62], [-0.2, H * 0.5]], 0.055, 0.012), WHITE);
      b.add("satin", strap(skin, [[-0.32, y1 + 0.01], [0.02, H * 0.64], [0.3, H * 0.48], [0.3, 0.05]], 0.055, 0.02), WHITE);
      b.add("satin", lathe([[skin(yw - 0.09) + 0.02, yw - 0.09], [skin(yw) + 0.026, yw], [skin(yw + 0.09) + 0.02, yw + 0.09]], { seg: 40, rows: 6 }), color2);
      b.add("satin", ring(skin(yw) + 0.03, 0.013, false), WHITE, M(V(0, yw, 0)));
      b.add("satin", bowGeometry("double"), color2, sewOn(skin, yw + 0.03, Math.PI, 0.07).multiply(M(ZERO, undefined, 1.35)));
      cloth = { skin, y0: 0.05, y1: y1 - 0.02, clear: 0.36 };
      break;
    }
    case "thai": {
      const yw = H * 0.44;
      // the long wrapped skirt with its gold hem and front pleat
      b.add("satin", skirt(skin(yw), yw, rig.R + 0.07, 0.03, 10, 0.006, 0.5), color2);
      const hem: Skin = (y) => skin(yw) + (rig.R + 0.07 - skin(yw)) * Math.pow(Math.max(0, (yw - y) / (yw - 0.03)), 0.5) + 0.008;
      for (const [y, r] of [[0.05, 0.018], [0.1, 0.01], [0.17, 0.01]] as const) b.add("metal", ring(hem(y), r, false), GOLD, M(V(0, y, 0)));
      for (const p of [-0.09, 0, 0.09]) b.add("metal", strap(hem, [[p, 0.05], [p, yw]], 0.02, 0.01), p ? color2 : GOLD);
      b.add("satin", bodyShell(rig, yw, H * 0.74, off), color);
      // the shawl: from the hip, across the chest and over the shoulder, then down the back
      b.add("satin", strap(bodySkin(rig, off + 0.012), [[0.95, yw + 0.02], [0.35, H * 0.62], [-0.55, H * 0.83], [-1.5, y1 + 0.02]], 0.17), color);
      b.add("satin", strap(bodySkin(rig, off + 0.02), [[-1.45, y1 + 0.02], [-2.3, H * 0.74], [-2.7, H * 0.44], [-2.75, H * 0.2]], 0.17), color);
      b.add("metal", strap(bodySkin(rig, off + 0.026), [[0.88, yw - 0.03], [0.4, H * 0.55], [-0.5, H * 0.755], [-1.5, y1 - 0.06]], 0.016), GOLD);
      b.add("metal", lathe([[skin(yw) + 0.018, yw - 0.035], [skin(yw) + 0.026, yw], [skin(yw) + 0.018, yw + 0.035]], { seg: 40, rows: 4 }), GOLD);
      b.add("metal", blob(0.055, 0.045, 0.016, 14), GOLD, sewOn(skin, yw, 0, 0.032));
      b.add("gloss", blob(0.026, 0.022, 0.014, 10), "#E5484D", sewOn(skin, yw, 0, 0.044));
      for (let i = -5; i <= 5; i++) b.add("metal", blob(0.017, i % 2 ? 0.017 : 0.028, 0.012, 8), GOLD, sewOn(skin, y1 - 0.03 - 0.045 * Math.cos(i * 0.28), i * 0.17, 0.03));
      if (rig.shape.arms === "arm") for (const i of [0, 1] as const) (i === rig.waving && rig.waver ? rig.waver : b).add("metal", ring(rig.armR + 0.012, 0.014, false), GOLD, M(rig.shoulder[i], rig.armQ[i]).multiply(M(V(0, -rig.armL[i] * 0.72, 0))));
      break;
    }
    case "raincoat": {
      const coat: Skin = (y) => skin(y) + 0.15 * ((y1 - y) / y1) ** 1.4;
      b.add("plastic", lathe(Array.from({ length: 13 }, (_, i) => [coat(H * 0.1 + ((y1 - H * 0.1) * i) / 12), H * 0.1 + ((y1 - H * 0.1) * i) / 12]), { seg: 40, rows: 12 }), color);
      b.add("plastic", ring(coat(H * 0.1), 0.02, false), color, M(V(0, H * 0.1, 0)));
      if (rig.shape.arms === "arm") for (const i of [0, 1] as const) (i === rig.waving && rig.waver ? rig.waver : b).add("plastic", sleeve(rig.armL[i] * 0.7 + 0.06, rig.armR + 0.07, rig.armR + 0.055), color, M(rig.shoulder[i], rig.armQ[i]).multiply(M(V(0, 0.06, 0))));
      b.add("plastic", blob(rig.neckR + 0.1, 0.1, rig.neckR + 0.06, 30), color, M(V(0, rig.neckY - 0.01, -0.09), E(-0.42, 0, 0)));
      b.add("felt", strap(coat, [[0, H * 0.12], [0, y1 - 0.02]], 0.045, 0.004), color2);
      for (const k of [0.3, 0.46, 0.62]) b.add("gloss", blob(0.04, 0.016, 0.016, 10), "#A87452", sewOn(coat, H * k, 0, 0.026));
      for (const s of [-1, 1]) b.add("plastic", new RoundedBoxGeometry(0.15, 0.1, 0.02, 2, 0.01), color2, sewOn(coat, H * 0.28, s * 0.55, 0.008));
      cloth = { skin: coat, y0: H * 0.12, y1: y1 - 0.05, clear: 0.2 };
      break;
    }
    case "apron": {
      shirt(H * 0.2, color2);
      sleeves(b, rig, color2, 0.5, color2);
      const over = bodySkin(rig, off + 0.014), lap: Skin = (y) => over(Math.max(y, H * 0.42)) + (y < H * 0.42 ? 0.09 * (1 - y / (H * 0.42)) : 0);
      b.add("felt", strap(over, [[0, H * 0.4], [0, H * 0.8]], (t) => 0.46 - 0.12 * t, 0.004), color);
      b.add("felt", strap(lap, [[0, 0.07], [0, H * 0.45]], () => (rig.R + 0.05) * 1.7, 0.004), color);
      b.add("satin", ring(skin(H * 0.44) + 0.02, 0.018, false), color, M(V(0, H * 0.44, 0)));
      b.add("satin", bowGeometry(), color, sewOn(skin, H * 0.44, Math.PI, 0.05).multiply(M(ZERO, undefined, 0.85)));
      for (const s of [-1, 1]) b.add("satin", strap(over, [[s * 0.33, H * 0.79], [s * 0.6, y1 + 0.02]], 0.04, 0.012), color);
      b.add("felt", new RoundedBoxGeometry(0.2, 0.12, 0.012, 2, 0.008), WHITE, sewOn(lap, H * 0.28, 0, 0.022));
      b.add("felt", puffy(heartPoints(0.04, 24), 0.006, 0.006), "#E5484D", sewOn(lap, H * 0.28, 0, 0.036));
      break;
    }
    case "santa": {
      const y0 = H * 0.14;
      shirt(y0, color, null);
      sleeves(b, rig, color, 0.78, color2, { trim: "fur" });
      fluff(b, M(V(0, y0, 0)), skin(y0) + 0.01, 0.045, color2);
      fluff(b, M(V(0, y1 + 0.01, 0)), rig.neckR + 0.005, 0.042, color2);
      for (let k = 0.24; k < 0.92; k += 0.075) b.add("felt", blob(0.04, 0.036, 0.03, 9), color2, sewOn(skin, H * k, 0, 0.008));
      const yb = H * 0.42;
      b.add("satin", lathe([[skin(yb) + 0.026, yb - 0.035], [skin(yb) + 0.032, yb], [skin(yb) + 0.026, yb + 0.035]], { seg: 40, rows: 4 }), "#2B2233");
      b.add("metal", new THREE.TorusGeometry(0.052, 0.013, 8, 4).rotateZ(Math.PI / 4).scale(1.1, 0.9, 1), GOLD, sewOn(skin, yb, 0, 0.055));
      break;
    }
  }
  if (pattern && kind !== "none") sewPattern(b, pattern, color2, cloth.skin, cloth.y0, cloth.y1, cloth.clear);
}

/** Shoes sit on the ends of the legs; dolls without legs go barefoot. */
export function shoes(b: Bucket, d: DollDoc, rig: Rig) {
  if (!d.shoes || ["seal", "whale", "octopus"].includes(d.animal)) return;
  const { kind, color } = d.shoes, r = rig.legR * 1.05, L = rig.legL, leg = rig.shape.feet === "leg";
  for (const i of [0, 1] as const) {
    const s = i ? 1 : -1;
    // the foot's own frame: -Y towards the sole, +Z towards the toes
    const m = leg ? M(rig.hip[i], rig.legQ[i]) : M(V(s * rig.R * 0.38, 0.05, rig.R * 0.62), E(0, s * 0.3, 0));
    const toes = rig.standing ? FWD : V(0, 0, 1), sole = -L - r;
    if (!leg) {
      b.add(kind === "boots" ? "plastic" : "yarn", ellipsoid(0.115, 0.066, 0.18, 18, 10), color, m);
      b.add("felt", ellipsoid(0.12, 0.03, 0.185, 18, 6), kind === "slippers" ? color : WHITE, m.clone().multiply(M(V(0, -0.045, 0))));
      continue;
    }
    const shell = (up: number, out: number) => {
      const g = capsule(up, r + out, r + out - 0.008, 20);
      return g;
    };
    const at = (x: number, y: number, z: number, q?: THREE.Euler) => m.clone().multiply(M(V(x, y, z), q));
    if (kind === "socks") {
      b.add("yarn", shell(L * 0.62, 0.016), color, at(0, -L * 0.38, 0));
      b.add("yarn", rib(ring(r + 0.02, 0.022), 16, 0.07), WHITE, at(0, -L * 0.42, 0));
      b.add("yarn", ring(r + 0.018, 0.012), WHITE, at(0, -L * 0.72, 0));
    } else if (kind === "boots") {
      b.add("plastic", shell(L * 0.66, 0.028), color, at(0, -L * 0.34, 0));
      b.add("plastic", ring(r + 0.03, 0.02, false), color, at(0, -L * 0.36, 0));
      b.add("felt", blob(r + 0.036, 0.03, r + 0.036, 18), "#4A4458", at(0, sole + 0.012, 0));
    } else {
      const low = L * 0.8;
      b.add(kind === "maryjane" ? "gloss" : "yarn", shell(L - low + 0.02, 0.02), color, at(0, -low, 0));
      if (kind === "sneakers") {
        b.add("felt", blob(r + 0.032, 0.036, r + 0.032, 18), WHITE, at(0, sole + 0.018, 0));
        b.add("felt", blob(r * 0.62, 0.05, 0.03, 12), WHITE, at(0, sole + 0.05, r * 0.86));
        for (const k of [0, 1]) b.add("satin", tube([V(-0.045, -L + 0.012 + k * 0.05, r * 0.96), V(0, -L + 0.012 + k * 0.05, r + 0.032), V(0.045, -L + 0.012 + k * 0.05, r * 0.96)], 0.009, { seg: 6, radial: 5, stitch: false }), WHITE, m);
      } else if (kind === "maryjane") {
        b.add("gloss", ring(r + 0.02, 0.014, false), color, at(0, -low + 0.03, 0));
        b.add("metal", blob(0.018, 0.018, 0.01, 10), GOLD, at(0, -low + 0.03, r + 0.034));
      } else {
        // bunny slippers: ears flop back over the foot, face on the toes
        for (const t of [-1, 1]) b.add("yarn", ellipsoid(0.028, 0.075, 0.018, 12, 8), color, at(t * 0.045, sole + r + 0.07, r + 0.012, E(0.25, 0, -t * 0.25)));
        for (const t of [-1, 1]) b.add("gloss", blob(0.013, 0.013, 0.009, 8), "#2B2233", at(t * 0.042, sole + r * 0.62, r * 0.9 + 0.024).multiply(M(ZERO, faceQ(toes))));
        b.add("felt", blob(0.016, 0.011, 0.01, 8), "#FF8FAB", at(0, sole + r * 0.45, r * 0.86 + 0.026));
        b.add("felt", blob(r + 0.026, 0.026, r + 0.026, 16), WHITE, at(0, sole + 0.012, 0));
      }
    }
  }
}

export function neck(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.neck;
  if (kind === "none") return null;
  const b = new Bucket();
  const y = rig.neckY, R = rig.neckR;
  // things hanging in front lie over the round tummy patch, not under it
  const tummy = d.top.kind === "none" ? rig.shape.belly : 0;
  const chest = (off: number): Skin => (h) => radiusAt(rig.profile, h) + off + (tummy ? 0.06 * Math.sqrt(Math.max(0, 1 - ((h - rig.H * 0.42) / (0.34 * tummy)) ** 2)) : 0);
  /** a cord around the neck, dipping to `low` in front */
  const cord = (r: number, low: number, c: string, mat: "satin" | "metal" = "satin") => {
    const skin = chest(0.04);
    b.add(mat, tube(Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2, dip = Math.max(0, Math.cos(a)) ** 1.6, h = y + 0.01 - (y - low) * dip;
      return onLine(skin, h, a, R);
    }), r, { closed: true, seg: 60, radial: 6, stitch: false }), c);
  };
  switch (kind) {
    case "scarf": {
      b.add("yarn", rib(ring(R + 0.03, 0.07), 26, 0.05), color, M(V(0, y, 0)));
      b.add("yarn", ellipsoid(0.075, 0.24, 0.035, 14, 12), color, M(V(-0.16, y - 0.2, R + 0.06), E(-0.25, 0.15, -0.18)));
      for (let i = 0; i < 4; i++) b.add("yarn", tube([V(-0.21 + i * 0.03, y - 0.42, R + 0.1), V(-0.22 + i * 0.03, y - 0.5, R + 0.11)], 0.009, { seg: 4, radial: 4 }), color);
      break;
    }
    case "bowtie":
      b.add("satin", bowGeometry(), color, M(V(0, y - 0.02, R + 0.03), undefined, 0.85));
      break;
    case "bib": {
      const pts = Array.from({ length: 17 }, (_, i) => {
        const a = Math.PI + (i / 16) * Math.PI;
        return [Math.cos(a) * 0.26, Math.sin(a) * 0.24] as [number, number];
      });
      const m = M(V(0, y - 0.02, radiusAt(rig.profile, y - 0.14) + 0.04), E(-0.32, 0, 0));
      b.add("felt", puffy(pts, 0.012, 0.01), color, m);
      b.add("felt", tube(pts.map(([x, yy]) => V(x * 1.02, yy * 1.02, 0.012)), 0.014, { seg: 24, radial: 5, stitch: false }), WHITE, m);
      break;
    }
    case "bell": {
      b.add("satin", ring(R + 0.015, 0.028, false), color, M(V(0, y, 0)));
      const at = V(0, y - 0.07, R + 0.06);
      b.add("metal", blob(0.06, 0.06, 0.06, 18), GOLD, M(at));
      b.add("felt", new THREE.BoxGeometry(0.075, 0.012, 0.02), "#7A5A1A", M(at.clone().add(V(0, -0.015, 0.05))));
      break;
    }
    case "pearls":
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        b.add("gloss", blob(0.032, 0.032, 0.032, 10), color, M(V(Math.sin(a) * (R + 0.02), y - 0.03 - Math.max(0, Math.cos(a)) * 0.06, Math.cos(a) * (R + 0.02))));
      }
      break;
    case "tie": {
      b.add("satin", ring(R + 0.01, 0.02, false), color, M(V(0, y, 0)));
      const skin = chest(0.045), low = Math.max(0.12, y - 0.44);
      b.add("satin", strap(skin, [[0, y - 0.05], [0, low + 0.05], [0, low]], (t) => (t > 0.86 ? 0.13 * (1 - (t - 0.86) / 0.15) : 0.06 + 0.075 * t), 0.012), color);
      for (const k of [0.3, 0.55]) b.add("satin", strap(skin, [[-0.1, y - 0.05 - (y - low) * k], [0.1, y - 0.01 - (y - low) * k]], 0.022, 0.024), WHITE);
      b.add("satin", puffy([[-0.045, 0.03], [0.045, 0.03], [0.03, -0.04], [-0.03, -0.04]], 0.02, 0.012), color, M(V(0, y - 0.03, R + 0.045), E(-0.2, 0, 0)));
      break;
    }
    case "lei": {
      // jasmine garland: white buds, coloured flowers, and a tassel in front
      const skin = chest(0.05), n = 24, low = Math.max(0.2, y - 0.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, p = onLine(skin, y - (y - low) * Math.max(0, Math.cos(a)) ** 1.6, a, R + 0.02);
        if (i % 6 === 0 && i) flower(b, M(p.clone().multiply(V(1.04, 1, 1.04)), faceQ(V(Math.sin(a), 0.1, Math.cos(a)))), color, 1);
        else b.add("felt", blob(0.04, 0.034, 0.04, 9), WHITE, M(p));
      }
      const p = onLine(skin, low, 0, R).add(V(0, -0.04, 0.02));
      flower(b, M(p, E(-0.1, 0, 0)), color, 1.25);
      for (const s of [-1, 0, 1]) for (let k = 0; k < 3; k++) b.add("felt", blob(0.018, 0.026, 0.018, 8), k === 2 ? color : WHITE, M(p.clone().add(V(s * 0.03 * (1 + k * 0.25), -0.075 - k * 0.042, 0.012))));
      break;
    }
    case "locket": {
      const low = Math.max(0.2, y - 0.17);
      cord(0.0085, low, GOLD, "metal");
      const p = onLine(chest(0.05), low, 0, R);
      b.add("metal", puffy(heartPoints(0.075, 32), 0.02, 0.018), color, M(p.clone().add(V(0, -0.06, 0.015)), E(-0.15, 0, 0)));
      b.add("gloss", blob(0.018, 0.018, 0.01, 10), "#FF5C8A", M(p.clone().add(V(0, -0.055, 0.05))));
      break;
    }
    case "medal": {
      const low = Math.max(0.24, y - 0.24), skin = chest(0.045);
      for (const s of [-1, 1]) b.add("satin", strap(skin, [[0, low], [s * 0.42, y - 0.02], [s * 1.2, y + 0.03]], 0.05, s > 0 ? 0.006 : 0.012), color);
      const p = onLine(skin, low, 0, R).add(V(0, -0.075, 0.03));
      b.add("metal", new THREE.CylinderGeometry(0.088, 0.088, 0.024, 32).rotateX(Math.PI / 2), GOLD, M(p, E(-0.12, 0, 0)));
      b.add("metal", new THREE.TorusGeometry(0.084, 0.012, 8, 32), GOLD, M(p.clone().add(V(0, 0, 0.012)), E(-0.12, 0, 0)));
      b.add("gloss", puffy(starPoints(0.05, 5, 0.5), 0.006, 0.006), "#FFF3C4", M(p.clone().add(V(0, 0, 0.018)), E(-0.12, 0, 0)));
      break;
    }
    case "bandana": {
      b.add("felt", ring(R + 0.012, 0.03, false), color, M(V(0, y, 0)));
      const skin = chest(0.05);
      b.add("felt", strap(skin, [[0, y + 0.01], [0, Math.max(0.15, y - 0.25)]], (t) => 0.6 * (1 - t) ** 0.8 + 0.01, 0.006), color);
      for (const [p, dy] of [[-0.22, 0.05], [0, 0.05], [0.22, 0.05], [-0.1, 0.11], [0.1, 0.11], [0, 0.17]] as const) b.add("felt", blob(0.017, 0.017, 0.006, 8), WHITE, sewOn(skin, y - dy, p, 0.018));
      b.add("felt", bowGeometry(), color, M(V(0, y + 0.01, -R - 0.03), E(0, Math.PI, 0), 0.6));
      break;
    }
    case "headphones": {
      b.add("plastic", tube(Array.from({ length: 13 }, (_, i) => {
        const a = 0.75 + (i / 12) * (Math.PI * 2 - 1.5);
        return V(Math.sin(a) * (R + 0.05), y - 0.01, Math.cos(a) * (R + 0.05));
      }), 0.024, { seg: 36, radial: 8, stitch: false }), color);
      for (const s of [-1, 1]) {
        const m = M(V(s * 0.24, y - 0.05, R + 0.03), E(-0.25, s * 0.5, 0));
        b.add("plastic", new THREE.CylinderGeometry(0.095, 0.095, 0.06, 24).rotateX(Math.PI / 2), color, m);
        b.add("yarn", ring(0.075, 0.03).rotateX(Math.PI / 2), WHITE, m.clone().multiply(M(V(0, 0, -0.035))));
        b.add("gloss", blob(0.055, 0.055, 0.012, 14), WHITE, m.clone().multiply(M(V(0, 0, 0.03))));
      }
      break;
    }
    case "camera": {
      const low = Math.max(0.26, y - 0.2);
      cord(0.012, low, "#4A4458");
      const m = M(onLine(chest(0.05), low, 0, R).add(V(0, -0.06, 0.06)), E(-0.12, 0, 0));
      b.add("felt", new RoundedBoxGeometry(0.26, 0.17, 0.09, 3, 0.03), color, m);
      b.add("plastic", new RoundedBoxGeometry(0.262, 0.05, 0.092, 2, 0.02), WHITE, m.clone().multiply(M(V(0, 0.062, 0))));
      b.add("metal", new THREE.CylinderGeometry(0.062, 0.066, 0.06, 28).rotateX(Math.PI / 2), "#D8D8E2", m.clone().multiply(M(V(0, -0.006, 0.06))));
      b.add("gloss", blob(0.047, 0.047, 0.018, 18), "#2B2A45", m.clone().multiply(M(V(0, -0.006, 0.088))));
      b.add("gloss", blob(0.012, 0.012, 0.006, 8), WHITE, m.clone().multiply(M(V(-0.018, 0.014, 0.105))));
      b.add("glow", blob(0.022, 0.014, 0.01, 8), "#FFF3C4", m.clone().multiply(M(V(0.085, 0.058, 0.046))));
      b.add("plastic", blob(0.024, 0.016, 0.024, 12), "#E5484D", m.clone().multiply(M(V(-0.085, 0.09, 0))));
      break;
    }
    case "ruff":
      for (const [k, w] of [[0, 0.2], [1, 0.15]] as const) b.add("satin", skirt(R - 0.01, y + 0.02 + k * 0.028, R + w, y - 0.045 + k * 0.045, 15 + k * 2, 0.045, 0.9), color);
      b.add("satin", ring(R + 0.012, 0.02, false), "#FF8FAB", M(V(0, y + 0.045, 0)));
      break;
  }
  return b;
}

/** A point lying on the body, or on the neck where the body is narrower than the collar. */
function onLine(skin: Skin, y: number, a: number, R: number) {
  const r = Math.max(skin(y), y > 0 ? R * 0.98 : 0);
  return V(Math.sin(a) * r, y, Math.cos(a) * r);
}
