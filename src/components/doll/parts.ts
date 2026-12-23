// Procedural crochet doll. No model files: every part is a lathe (worked in rounds, like real amigurumi),
// a tube or a small extruded shape. Parts are grouped by material ("bucket") and merged, so a whole doll is a
// handful of draw calls; each part carries its yarn colour as a vertex colour and stitch-scaled UVs so one
// shared stitch texture covers everything at the same stitch size.
import * as THREE from "three";
import { heartPoints, starPoints } from "../three/shapes";
import { HEADS, type DollDoc } from "@/lib/doll";
import { Bucket, E, FWD, M, THREAD, UP, V, ZERO, alignY, arc, atDetail, blob, capsule, cone, ellipsoid, faceQ, flower, holdAnchor, lathe, makeRig, onEll, pompom, puffy, radiusAt, ring, stitchLine, tube, type Ell, type Geos, type Rig, type V3 } from "./kit";
import { backItem, baseItem, holdItem, type Base } from "./carry";
import { neck, shoes, top } from "./clothes";
import { glassesItem, headItem } from "./hats";

/* ================================================================ body */

function eyes(b: Bucket, d: DollDoc, rig: Rig, mini: boolean) {
  const e = rig.head;
  const S = rig.shape.eyes;
  const col = d.face.eyeColor;
  const kind = mini ? "bead" : d.face.eyes;
  for (const side of [-1, 1] as const) {
    let surf = e, th = S.th, ph = side * S.ph * (e.r.x / 0.6);
    if (d.animal === "frog") {
      // eyes sit on the two bumps on top
      const bump = onEll(e, 0.55, side * 0.42, -0.02);
      surf = { c: bump.p, r: V(0.165, 0.165, 0.165) };
      th = 0.18;
      ph = side * 0.12;
    }
    // a penguin's face patch stands out from its head
    const at = onEll(surf, th, ph, d.animal === "penguin" ? 0.042 : 0);
    const n = at.n.clone().lerp(FWD, 0.35).normalize();
    const q = faceQ(n);
    const sc = S.s;
    const k = side === 1 && kind === "wink" ? "happy" : kind === "wink" ? "button" : kind;
    if (k === "happy" || k === "sleepy") {
      const span = 0.16 * sc / Math.max(0.3, surf.r.x);
      stitchLine(b, surf, arc(th + (k === "happy" ? -0.02 : 0.02), ph, span, k === "happy" ? 0.06 : -0.06), col, 0.014);
      if (k === "sleepy") {
        for (const s of [-0.35, 0, 0.35]) stitchLine(b, surf, [[th - 0.035, ph + s * span * 0.6], [th - 0.075, ph + s * span * 0.75]], col, 0.009);
      }
      continue;
    }
    const on = (x: number, y: number, z = 0, roll = 0) => M(at.p, q).multiply(M(V(x, y, z), E(0, 0, roll)));
    if (k === "squint" || k === "smug") {
      // > <  or a flat, unimpressed lid
      const w = 0.062 * sc, line = k === "squint" ? [V(side * w, w * 0.8, 0.006), V(-side * w * 0.6, 0, 0.014), V(side * w, -w * 0.8, 0.006)] : [V(-w * 1.15, 0.016 * sc, 0.03), V(0, 0.022 * sc, 0.036), V(w * 1.15, 0.016 * sc, 0.03)];
      b.add("felt", tube(line, 0.0135, { seg: 12, radial: 7, stitch: false }), col, on(0, 0));
      for (const p of [line[0], line[2]]) b.add("felt", blob(0.0135, 0.0135, 0.0135, 7), col, on(p.x, p.y, p.z));
      if (k === "squint") continue;
      b.add("gloss", new THREE.SphereGeometry(0.058 * sc, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1, 0.55), col, on(0, 0.014 * sc));
      b.add("gloss", blob(0.013, 0.013, 0.007, 8), "#FFFFFF", on(-0.018, -0.008, 0.03));
      continue;
    }
    if (k === "star") {
      b.add("gloss", puffy(starPoints(0.082 * sc, 5, 0.56), 0.02, 0.012), "#FFC93C", on(0, 0, 0.01));
      b.add("gloss", blob(0.014, 0.014, 0.008, 8), "#FFFFFF", on(-0.016, 0.02, 0.034));
      continue;
    }
    if (k === "heart") {
      const g = puffy(heartPoints(0.075 * sc, 32), 0.02, 0.012);
      b.add("gloss", g, "#F0506E", M(at.p.clone().addScaledVector(at.n, 0.01), q));
      continue;
    }
    const r = (k === "bead" ? 0.04 : k === "sparkle" || k === "teary" || k === "iris" ? 0.078 : 0.062) * sc;
    const g = k === "oval" ? blob(0.045 * sc, 0.07 * sc, 0.032) : blob(r, r, r * 0.55);
    if (k === "iris") {
      b.add("gloss", g, "#2B2233", on(0, 0));
      b.add("gloss", blob(r * 0.8, r * 0.8, r * 0.3, 18), col === "#2B2233" ? "#6E8FD8" : col, on(0, -r * 0.04, r * 0.33));
      b.add("gloss", blob(r * 0.54, r * 0.58, r * 0.16, 14), "#1E1826", on(0, -r * 0.02, r * 0.52));
    } else b.add("gloss", g, col, M(at.p, q));
    if (k === "lash") for (const [a, l] of [[0.35, 1], [0.8, 1.1], [1.25, 1]]) {
      const x = Math.cos(a) * r * side, y = Math.sin(a) * r;
      b.add("felt", tube([V(x * 0.92, y * 0.92, r * 0.18), V(x * 1.28 * l, y * 1.25 * l + 0.004, r * 0.16), V(x * 1.52 * l, y * 1.5 * l + 0.016, r * 0.05)], 0.0075, { seg: 6, radial: 5, stitch: false }), "#2B2233", on(0, 0));
    }
    if (k === "teary") {
      b.add("gloss", blob(r * 0.8, r * 0.26, r * 0.2, 14), "#BFE4F7", on(0, -r * 0.62, r * 0.36));
      if (side > 0) b.add("gloss", blob(0.02, 0.029, 0.014, 12), "#9ED8F5", on(r * 0.75, -r * 1.35, 0.012));
    }
    if (!mini) {
      const hl = (dx: number, dy: number, rr: number) =>
        b.add("gloss", blob(rr, rr, rr * 0.5, 8), "#FFFFFF", M(at.p, q).multiply(M(V(dx, dy, r * 0.5))));
      hl(-r * 0.35, r * 0.38, r * 0.28);
      if (k === "sparkle" || k === "iris") hl(r * 0.32, -r * 0.3, r * 0.15);
      if (k === "teary") for (const [x, y] of [[0.36, 0.1], [0.12, 0.52]]) hl(r * x, r * y, r * 0.15);
    }
  }
}

/** Muzzle/snout surface the nose and mouth sit on (or the head itself). */
function snout(b: Bucket, d: DollDoc, rig: Rig): { surf: Ell; mouthTh: number; noseTh: number } {
  const e = rig.head;
  switch (d.animal) {
    case "duck":
      for (const offset of [-.21, -.11]) b.add("yarn", ellipsoid(.177, .048, .15), d.accent, M(onEll(e, offset, 0).p));
      return { surf: e, mouthTh: -.4, noseTh: -.1 };
    case "koala":
      b.add("felt", blob(.094, .129, .067), THREAD, M(onEll(e, -.1, 0).p));
      return { surf: e, mouthTh: -.39, noseTh: -.1 };
    case "cow":
    case "unicorn":
    case "giraffe":
    case "capybara": {
      const surf = { c: onEll(e, -.27, 0, -.049).p, r: V(.246, .152, .145) };
      b.add("yarn", ellipsoid(.246, .152, .145), d.animal === "capybara" ? d.accent : "#FFB6AE", M(surf.c));
      for (const side of [-1, 1]) b.add("felt", blob(.022, .03, .014), THREAD, M(onEll(surf, .32, side * .37).p));
      return { surf, mouthTh: -.13, noseTh: .32 };
    }
    case "panda":
    case "sloth":
    case "hedgehog":
    case "bear":
    case "deer":
    case "fox":
    case "otter":
    case "squirrel":
    case "seal":
    case "lion":
    case "puppy": {
      const big = d.animal === "puppy" ? 1.15 : 1;
      const at = onEll(e, -0.3, 0, -0.07);
      const r = V(0.19 * big, 0.14 * big, 0.13 * big);
      b.add("yarn", ellipsoid(r.x, r.y, r.z, 20, 10), ["panda","lion","sloth","hedgehog"].includes(d.animal) ? "#FFF4E0" : d.accent, M(at.p));
      const surf = { c: at.p, r };
      const nose = onEll(surf, 0.35, 0, -0.005);
      b.add("gloss", blob(0.055 * big, 0.04 * big, 0.03), "#3A2A30", M(nose.p, faceQ(nose.n)));
      return { surf, mouthTh: 0.05, noseTh: 0.35 };
    }
    case "piggy": {
      const at = onEll(e, -0.2, 0, -0.02);
      const g = lathe([[0, 0], [0.13, 0], [0.135, 0.06], [0.12, 0.09], [0, 0.095]], { seg: 22, rows: 8 });
      const n = at.n.clone().lerp(FWD, 0.5).normalize();
      b.add("yarn", g, d.accent, M(at.p, alignY(n)));
      const front = at.p.clone().addScaledVector(n, 0.095);
      for (const s of [-1, 1]) b.add("felt", blob(0.022, 0.034, 0.012, 8), "#B85A78", M(front.clone().add(V(s * 0.045, 0, 0)), faceQ(n)));
      return { surf: e, mouthTh: -0.48, noseTh: -0.2 };
    }
    case "dino": {
      const at = onEll(e, -0.2, 0, -0.12);
      const r = V(0.3, 0.2, 0.25);
      b.add("yarn", ellipsoid(r.x, r.y, r.z, 24, 12), d.color, M(at.p));
      const surf = { c: at.p, r };
      for (const s of [-1, 1]) {
        const n = onEll(surf, 0.32, s * 0.28, 0);
        b.add("felt", blob(0.018, 0.012, 0.01, 8), THREAD, M(n.p, faceQ(n.n)));
      }
      return { surf, mouthTh: -0.1, noseTh: 0.3 };
    }
    case "hamster":
    case "cat":
    case "bunny":
    case "sheep": {
      const nose = onEll(e, -0.14, 0, 0.004);
      const g = d.animal === "cat" ? puffy([[-0.04, 0.02], [0.04, 0.02], [0, -0.025]], 0.012, 0.01) : blob(0.035, 0.026, 0.02, 10);
      b.add("felt", g, d.animal === "sheep" ? THREAD : "#FF8FAB", M(nose.p, faceQ(nose.n)));
      if (d.animal === "cat") {
        for (const s of [-1, 1])
          for (const t of [-0.12, -0.17]) stitchLine(b, e, [[t, s * 0.3], [t + (t + 0.145) * 0.6, s * 0.52]], THREAD, 0.007);
      }
      return { surf: e, mouthTh: -0.2, noseTh: -0.14 };
    }
    case "chick":
    case "penguin": {
      const at = onEll(e, -0.12, 0, -0.02);
      const g = cone(0.075, 0.13, 0.15);
      g.scale(1, 1, 0.75);
      b.add("yarn", g, "#FFA552", M(at.p, alignY(at.n.clone().lerp(FWD, 0.6))));
      return { surf: e, mouthTh: -0.3, noseTh: -0.12 };
    }
    default:
      return { surf: e, mouthTh: -0.22, noseTh: -0.12 };
  }
}

function mouth(b: Bucket, d: DollDoc, s: { surf: Ell; mouthTh: number }, mini: boolean) {
  const kind = mini ? "smile" : d.face.mouth;
  if (kind === "none" || d.animal === "duck" || d.animal === "elephant" || d.animal === "chick" || d.animal === "penguin") return;
  const e = s.surf, th = s.mouthTh;
  const w = 0.13 / Math.max(0.12, e.r.x) * (d.animal === "frog" ? 1.8 : 1);
  /** an embroidered line that bends down (positive) or up at its ends, with rounded tips */
  const line = (phi: number, span: number, bend: number, drop = 0) => {
    const pts = arc(th + drop, phi, span, -bend);
    stitchLine(b, e, pts, THREAD, 0.0085);
    for (const [t, a] of [pts[0], pts[pts.length - 1]]) b.add("felt", blob(0.0085, 0.0085, 0.0085, 7), THREAD, M(onEll(e, t, a, 0.004).p));
  };
  const deep = 0.022 / Math.max(0.1, e.r.y);
  const big = ["grin", "oh", "kiss"].includes(kind) ? 1.4 : kind === "open" ? 1.15 : 1;
  const patch = (g: THREE.BufferGeometry, color: string, y = 0, x = 0, kind: "felt" | "gloss" = "felt") => {
    const at = onEll(e, th, 0, -0.002);
    b.add(kind, g, color, M(at.p, faceQ(at.n)).multiply(M(V(x * big, y * big, 0.004), undefined, big)));
  };
  const half = (rx: number, ry: number) => puffy(Array.from({ length: 17 }, (_, i) => [Math.cos(Math.PI + (i / 16) * Math.PI) * rx, Math.sin(Math.PI + (i / 16) * Math.PI) * ry + ry * 0.3] as [number, number]), 0.006, 0.007);
  switch (kind) {
    case "smile": line(0, w, deep); break;
    case "tongue":
      line(0, w, deep);
      patch(blob(0.026, 0.032, 0.012, 12), "#FF7F96", -0.036, 0.012);
      break;
    case "w":
      for (const s of [-1, 1]) line(s * w * 0.27, w * 0.52, deep * 0.9);
      break;
    case "pout": line(0, w * 0.85, -deep, -0.02); break;
    case "open":
      patch(half(0.052, 0.05), "#A83C52");
      patch(blob(0.03, 0.018, 0.01, 10), "#FF8FA3", -0.022);
      break;
    case "grin":
      patch(half(0.072, 0.05), THREAD);
      patch(puffy([[-0.06, 0.012], [0.06, 0.012], [0.05, -0.016], [-0.05, -0.016]], 0.012, 0.004), "#FFFFFF");
      break;
    case "oh": patch(blob(0.026, 0.033, 0.012, 14), "#A83C52", -0.006); break;
    case "kiss":
      for (const y of [0.011, -0.013]) patch(blob(0.018, 0.0135, 0.014, 12), "#F2668B", y);
      patch(puffy(heartPoints(0.024, 24), 0.006, 0.006), "#FF6F96", 0.012, 0.085);
      break;
    case "fang":
      line(0, w, deep);
      patch(cone(0.014, 0.034, 0.1).rotateX(Math.PI), "#FFFFFF", -0.002, 0.034, "gloss");
      break;
  }
}

/** Small decorations on the cheeks. */
function mark(b: Bucket, d: DollDoc, rig: Rig) {
  if (!d.mark) return;
  const e = rig.head, { th, ph } = rig.shape.cheek;
  const on = (t: number, a: number, out = 0.006, roll = 0) => {
    const at = onEll(e, t, a, out + (d.animal === "penguin" ? 0.03 : 0));
    return M(at.p, faceQ(at.n)).multiply(M(ZERO, E(0, 0, roll)));
  };
  if (d.mark === "plaster") {
    const m = on(th + 0.08, ph - 0.02, 0.024, 0.5);
    b.add("felt", puffy(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [Math.cos(a) * 0.026 + Math.sign(Math.cos(a)) * 0.052, Math.sin(a) * 0.03] as [number, number]; }), 0.006, 0.006), "#F3C39A", m);
    b.add("felt", puffy([[-0.028, -0.026], [0.028, -0.026], [0.028, 0.026], [-0.028, 0.026]], 0.006, 0.005), "#FFF1DE", m.clone().multiply(M(V(0, 0, 0.006))));
    b.add("felt", puffy(heartPoints(0.016, 18), 0.004, 0.003), "#FF6F96", m.clone().multiply(M(V(0, 0.001, 0.014))));
    return;
  }
  for (const s of [-1, 1]) {
    if (d.mark === "freckles") for (const [x, y, k] of [[-0.09, 0.02, 1], [0, 0.07, 0.85], [0.09, 0.02, 1], [-0.045, -0.05, 0.8], [0.05, -0.055, 0.9]]) b.add("felt", blob(0.016 * k, 0.0135 * k, 0.007, 8), "#8A4F35", on(th + 0.05 + y, s * (ph - 0.04) + x, 0.022));
    if (d.mark === "hearts") b.add("gloss", puffy(heartPoints(0.052, 24), 0.006, 0.007), "#FF5C8A", on(th + 0.06, s * ph, 0.02, -s * 0.2));
    if (d.mark === "stars") b.add("gloss", puffy(starPoints(0.066, 5, 0.52), 0.006, 0.006), "#FFC93C", on(th + 0.06, s * ph, 0.02, s * 0.25));
    if (d.mark === "daisy") flower(b, on(th + 0.05, s * ph, 0.018), "#FFFFFF", 0.78);
    if (d.mark === "gems") [[0.05, -0.07, 1], [0, 0.03, 1.25], [0.05, 0.13, 1]].forEach(([y, x, k], i) => b.add("gloss", blob(0.018 * k, 0.018 * k, 0.012, 10), ["#BFE4FF", "#FFC4DD", "#D9CBFF"][i], on(th + 0.07 - y, s * (ph - 0.03 + x), 0.024)));
  }
}

function ears(b: Bucket, d: DollDoc, rig: Rig) {
  const e = rig.head;
  // short ears come out through "holes" in a hat that covers the crown instead of sinking into it
  const cover = HEADS.find((h) => h.id === d.head.kind)?.cover, lift = cover === "all" ? 0.05 : 0;
  for (const s of [-1, 1] as const) {
    switch (d.animal) {
      case "bear": {
        // round ears up on the crown so they break the head's silhouette
        const at = onEll(e, 0.77, s * 1.22, .063 + lift);
        const q = faceQ(at.n.clone().lerp(FWD, 0.55).normalize());
        b.add("yarn", ellipsoid(0.16, 0.15, 0.07, 20, 10), d.color, M(at.p, q));
        b.add("yarn", ellipsoid(0.085, 0.085, 0.03, 16, 6), d.accent, M(at.p, q).multiply(M(V(0, -0.01, 0.045))));
        break;
      }
      case "bunny": {
        const at = onEll(e, 0.92, s * 0.32, -0.05);
        const m = M(at.p, E(-0.12, 0, -s * 0.2)).multiply(M(V(0, 0.27, 0)));
        b.add("yarn", ellipsoid(0.1, 0.31, 0.055, 18, 14), d.color, m);
        b.add("yarn", ellipsoid(0.055, 0.21, 0.02, 14, 10), d.accent, m.clone().multiply(M(V(0, -0.02, 0.042))));
        break;
      }
      case "unicorn":
      case "fox":
      case "cat":
      case "piggy": {
        const pig = d.animal === "piggy";
        // cones only rise until their base meets the head, so they never float before the hat pops on
        const at = onEll(e, pig ? 0.55 : 0.67, s * (pig ? 1.1 : .94), -.015 + lift * 0.7);
        const g = cone(pig ? 0.13 : 0.15, pig ? .23 : .32, 0.12);
        g.scale(1, 1, 0.5);
        const q = faceQ(FWD, at.n.clone().lerp(UP, 0.4).normalize());
        const m = M(at.p, q).multiply(M(ZERO, E(pig ? 0.55 : 0, 0, 0)));
        b.add("yarn", g, d.color, m);
        const inner = cone(pig ? 0.08 : 0.09, pig ? .155 : .22, 0.1);
        inner.scale(1, 1, 0.3);
        b.add("yarn", inner, d.accent, m.clone().multiply(M(V(0, 0.015, 0.03))));
        break;
      }
      case "puppy": {
        // floppy: top tucked into the upper side of the head, hanging down and flaring out
        const at = onEll(e, 0.02, s * 1.42, 0.05);
        const m = M(at.p.clone().add(V(0, -0.03, -0.02)), E(0.12, s * .57, s * 0.42, "ZYX"));
        b.add("yarn", ellipsoid(0.13, 0.3, 0.055, 18, 12), d.accent, m);
        break;
      }
      case "frog": {
        const at = onEll(e, 0.55, s * 0.42, -0.02);
        b.add("yarn", ellipsoid(0.15, 0.15, 0.15, 20, 12), d.color, M(at.p));
        break;
      }
      case "sheep": {
        const at = onEll(e, 0.15, s * 1.35, -0.02);
        const m = M(at.p.clone().add(V(s * 0.1, -0.02, 0.02)), E(0, 0, s * (Math.PI / 2 - 0.35)));
        b.add("yarn", ellipsoid(0.07, 0.15, 0.045, 14, 10), d.accent, m);
        break;
      }
      default:
        break;
    }
  }
  if (d.animal === "chick") {
    for (const [p, t] of [[0, 0], [-0.08, -0.35], [0.08, 0.35]] as const) {
      const at = onEll(e, 1.3, p, .028);
      b.add("yarn", ellipsoid(0.03, 0.1, 0.03, 10, 8), d.color, M(at.p.clone().add(V(0, 0.07, 0)), E(0, 0, t)));
    }
  }
  if (d.animal === "sheep" && !cover) {
    // a cap of bobbles over the top and back of the head
    let i = 0;
    for (let th = 0.32; th < 1.45; th += 0.26) {
      const n = Math.max(1, Math.round(Math.cos(th) * 11));
      for (let k = 0; k < n; k++) {
        const ph = ((k + (i % 2) * 0.5) / n) * Math.PI * 2;
        // keep the face clear
        if (th < 0.75 && Math.cos(ph) > 0.35) continue;
        const at = onEll(e, th, ph, 0.01);
        b.add("yarn", pompom(0.1 + ((k * 7) % 3) * 0.012, k + i), d.color, M(at.p));
      }
      i++;
    }
  }
}

// Small embroidered details follow the head surface even when stuffing changes.
function speciesDetails(b: Bucket, d: DollDoc, rig: Rig, moving: Bucket) {
  const { head: e, H, R } = rig;
  const { color: c, accent: a, animal: id } = d;
  const cream = "#FFF3D8", pink = "#FFABB5", dark = "#523745";
  const ball = (p: V3, x: number, y: number, z: number, color: string, roll = 0) =>
    b.add("yarn", ellipsoid(x, y, z, 16, 10), color, M(p, E(0, 0, roll)));
  const mark = (th: number, ph: number, x: number, y: number, color: string, roll = 0) => {
    const { p, n } = onEll(e, th, ph, -0.009);
    b.add("felt", blob(x, y, .023, 14), color, M(p, faceQ(n)).multiply(M(ZERO, E(0, 0, roll))));
  };
  const cord = (points: V3[], width: number, color: string) => {
    b.add("yarn", tube(points, width, { seg: 14 }), color);
    ball(points[points.length - 1], width, width, width, color);
  };
  const at = (x: number, y: number, z = 0) => e.c.clone().add(V(x, y, z));
  const leaf = (p: V3, roll: number) => ball(p, .044, .096, .026, "#76B898", roll);
  const blossom = (p: V3) => {
    for (let j = 0; j < 5; j++) {
      const t = j * Math.PI * .4;
      ball(p.clone().add(V(.048 * Math.cos(t), .048 * Math.sin(t), 0)), .039, .039, .029, pink);
    }
    ball(p.clone().add(V(0, 0, .03)), .034, .034, .028, "#FFDA77");
  };
  for (const s of [-1, 1]) {
    const side = (x: number, y: number, z = 0) => at(s * x, y, z);
    const ear = (x: number, y: number, w: number, h: number, col: string, inner: string, tilt = .36) => {
      ball(side(x, y), w, h, .105, col, -s * tilt);
      ball(side(x, y, .07), w * .64, h * .68, .05, inner, -s * tilt);
    };
    switch (id) {
      case "panda":
        ear(.42, .39, .18, .18, a, "#786472");
        mark(.06, s * .38, .146, .167, a, s * .5);
        break;
      case "hamster":
        ear(.43, .34, .143, .14, c, pink);
        ball(side(.34, -.16, .32), .205, .19, .135, a);
        break;
      case "cow":
      case "giraffe":
      case "deer": {
        ear(e.r.x, .21, .094, .19, c, id === "cow" ? a : pink, 1.12);
        const horn = id === "cow" ? "#F5CB87" : "#965F47";
        cord([side(.19, .35), side(.22, .49), side(.25, id === "cow" ? .56 : .65)], .044, horn);
        if (id === "giraffe") {
          ball(side(.25, .65), .078, .078, .078, a);
          for (let j = 0; j < 4; j++) {
            const y = H * (.38 + .15 * j), r = radiusAt(rig.profile, y);
            ball(V(s * r * .69, y, r * .65), .078, .068, .046, a);
          }
          mark(.45, s * .62, .074, .07, a);
        } else if (id === "deer") {
          cord([side(.22, .51), side(.36, .55), side(.4, .62)], .036, horn);
          for (let j = 0; j < 3; j++) mark(.36 + j * .105, s * (.58 - j * .1), .022, .032, cream);
          if (s === 1) blossom(side(.31, .42, .15));
        } else mark(.43, s * (s > 0 ? .7 : 1.3), .14, .12, a);
        break;
      }
      case "fox":
        mark(-.25, s * .34, .19, .093, a, s * .44);
        break;
      case "otter":
        ear(.5, .18, .091, .096, c, a);
        for (const t of [-.2, -.28]) stitchLine(b, e, [[t, s * .38], [t, s * .73]], dark, .006);
        break;
      case "lion": ear(.4, .36, .115, .115, c, pink); break;
      case "elephant": ear(.61, .04, .276, .35, c, a, .16);
        ball(side(.145, -.24, .51), .045, .11, .05, cream, s * .28); break;
      case "koala":
        ball(side(.55,.29), .255,.245,.156,c);
        ball(side(.55, .29, .145), .152, .16, .094, a);
        break;
      case "hedgehog": ear(.397, .24, .105, .1, c, pink); break;
      case "squirrel":
        ear(.35, .365, .103, .175, c, a);
        mark(.5, s * .19, .034, .14, a, -s * .2);
        break;
      case "sloth":
        mark(.035, s * .44, .183, .09, "#85503E", -s * .32);
        break;
      case "turtle":
        for (let j = 0; j < 3; j++) mark(.26 + .14 * j, s * (.64 - j * .14), .038, .039, "#58A78C");
        break;
      case "seal":
      case "whale":
        if (id === "seal") for (const t of [-.15, -.24]) stitchLine(b, e, [[t, s * .33], [t, s * .77]], dark, .007);
        break;
      case "capybara": ear(.36, .364, .091, .106, c, a); break;
    }
  }
  // Keep tails, the trunk and the little props on their own pivot.
  const fixed = b;
  if (["fox","otter","elephant","squirrel","whale","capybara","koala","sloth"].includes(id)) b = moving;
  switch (id) {
    case "fox":
      ball(V(.53, .46, -.34), .193, .433, .185, c, -.69);
      ball(V(.76, .72, -.34), .142, .21, .144, a, -.69);
      break;
    case "otter":
      if (d.hold.kind === "none") {
        for (let j = -2; j <= 2; j++) ball(V(j * .05, .41, R + .055), .049, .117, .052, pink, -j * .28);
        ball(V(0, .34, R + .11), .048, .048, .048, cream);
      }
      break;
    case "lion":
      for (let j = 0; j < 15; j++) {
        const t = j * 2 * Math.PI / 15;
        ball(at(.56 * Math.cos(t), .526 * Math.sin(t), .02), .165, .166, .17, j % 3 ? a : "#E48C43");
      }
      cord([V(0, .25, -.32), V(.48, .12, -.4), V(.66, .32, -.31)], .037, c);
      ball(V(.66, .32, -.31), .092, .116, .09, a);
      break;
    case "elephant":
      cord([at(0, -.05, .48), at(0, -.21, .64), at(.035, -.37, .71), at(.14, -.32, .78)], .089, c);
      ball(at(.14, -.32, .85), .048, .041, .018, a);
      break;
    case "koala":
    case "sloth":
      cord([V(-.22, H * .37, R), V(-.32, H * .53, R), V(-.42, H * .7, R)], .013, "#529472");
      leaf(V(-.44, H * .63, R), .94);
      leaf(V(-.338, H * .67, R), -.44);
      break;
    case "hedgehog":
      for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) {
        const { p, n } = onEll(e, -.6 + i * .32, 1.38 + j * .84, -.066);
        b.add("yarn", cone(.109, .22, .36), (i+j)%2 ? "#955F48" : c, M(p, alignY(n)));
      }
      break;
    case "squirrel":
      cord([V(0, .27, -.36), V(.58, .26, -.5), V(.76, .78, -.48), V(.62, 1, -.43), V(.52, .84, -.42)], .16, c);
      b = fixed;
      if (d.hold.kind === "none") {
        ball(V(0, .31, R + .05), .116, .14, .12, "#DF985E");
        ball(V(0, .4, R + .05), .14, .066, .14, "#795042");
      }
      break;
    case "turtle":
      ball(V(0, .419, -.303), .594, .514, .318, "#387B68");
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4;
        ball(V(.394 * Math.cos(t), .42 + .35 * Math.sin(t), -.51), .148, .14, .072, c);
      }
      blossom(V(0, .43, -.64));
      break;
    case "octopus":
      for (let j = 0; j < 8; j++) {
        const t = j * Math.PI / 4, end = V(.69 * Math.cos(t), .149, .69 * Math.sin(t));
        cord([V(.16 * Math.cos(t), .21, .16 * Math.sin(t)), V(.47 * Math.cos(t + .22), .117, .47 * Math.sin(t + .22)), end], .115, c);
        ball(end.clone().add(V(0, .085, 0)), .064, .044, .064, a);
      }
      blossom(at(.43, .37, .28));
      break;
    case "whale":
      if (d.head.kind === "none") for (const s of [-1, 1]) {
        cord([at(0, .42), at(.056 * s, .625), at(.187 * s, .603)], .032, "#69CDE1");
        ball(at(.22 * s, .564), .048, .06, .049, a);
      }
      break;
    case "unicorn": {
      const rainbow = ["#F692B7","#FFC580","#91DBCB","#B49BE6"];
      for (let i = 0; i < 8; i++) {
        ball(at(-.24 + i * .061, .443 - .017 * Math.abs(i-4), .166 - .1 * i), .12, .128, .14, rainbow[i%4]);
        ball(V(.22 + .039 * i, .27, -.46), .077, .237, .087, rainbow[i%4], -.53);
      }
      const horn = onEll(e, .93, 0).p;
      b.add("yarn", cone(.097, .354, .08), "#FFCF70", M(horn, E(.27, 0, 0)));
      for (let j = 0; j < 4; j++) b.add("metal", ring(.085 - j * .017, .013), cream, M(horn.clone().add(V(0, .04 + j * .062, .013 + j * .017)), E(.27, 0, 0)));
      break;
    }
    case "capybara":
      if (d.head.kind === "none") {
        ball(at(0, .597), .146, .133, .143, "#FF942F");
        leaf(at(.062, .741), -1.18);
      }
      break;
  }
}

const headColor = (d: DollDoc) => (["sheep", "hedgehog", "sloth"].includes(d.animal) ? d.accent : d.color);

function bodyAndLimbs(b: Bucket, d: DollDoc, rig: Rig, mini: boolean) {
  const sh = rig.shape;
  const limb = sh.limbAccent ? d.accent : d.color;
  // body + head
  b.add("yarn", lathe(rig.profile, { seg: 36, rows: 26 }), d.color);
  b.add("yarn", ellipsoid(rig.head.r.x, rig.head.r.y, rig.head.r.z, 40, 26), headColor(d), M(rig.head.c));

  if (d.animal === "whale" || d.animal === "seal") {
    const tail = V(.89, .29, -.33);
    b.add("yarn", tube([V(.1,.24,0), V(.52,.164,-.26), tail], .15), d.color);
    for (const s of [-1,1]) b.add("yarn", ellipsoid(.114,.269,.066), d.color, M(tail.clone().add(V(.128*s,.152,0)), E(0,0,-s*.84)));
  }
  // belly patch / penguin's face mask
  if (sh.belly && (mini || d.top.kind === "none")) {
    const y = rig.H * 0.42;
    const r = radiusAt(rig.profile, y);
    const s = sh.belly;
    b.add("yarn", ellipsoid(0.27 * s * (rig.R / 0.46), 0.3 * s, 0.1, 22, 10), d.accent, M(V(0, y, r - 0.06)));
  }
  if (d.animal === "penguin") {
    for (const s of [-1, 1]) {
      const at = onEll(rig.head, -0.04, s * 0.2, -0.065);
      b.add("yarn", ellipsoid(0.19, 0.25, 0.1, 18, 10), d.accent, M(at.p, E(0, 0, -s * 0.25)));
    }
  }

  if (d.animal === "octopus") return;
  // arms / wings / flippers
  for (const i of [0, 1] as const) {
    const s = i === 0 ? -1 : 1;
    const m = M(rig.shoulder[i], rig.armQ[i]), to = i === rig.waving && rig.waver ? rig.waver : b;
    if (sh.arms === "arm" || rig.armL[i] > .32) {
      to.add("yarn", capsule(rig.armL[i], rig.armR * 1.05, rig.armR * 0.9), limb, m);
    } else {
      const g = ellipsoid(0.13, sh.arms === "wing" ? 0.18 : 0.26, 0.05, 16, 10);
      g.translate(0, sh.arms === "wing" ? -0.12 : -0.2, 0);
      to.add("yarn", g, d.color, M(rig.shoulder[i].clone().add(V(s * 0.07, 0, 0)), rig.armQ[i]).multiply(M(ZERO, E(0, s * 1.2, 0))));
    }
  }

  if (["seal","whale"].includes(d.animal)) return;
  // legs (sitting, pointing forward) or flat feet
  for (const i of [0, 1] as const) {
    if (sh.feet === "leg") {
      const m = M(rig.hip[i], rig.legQ[i]);
      b.add("yarn", capsule(rig.legL, rig.legR * 1.05, rig.legR), limb, m);
      if (!mini && (d.animal === "bear" || d.animal === "bunny" || d.animal === "cat" || d.animal === "puppy")) {
        // paw pad on the sole
        b.add("yarn", ellipsoid(0.075, 0.075, 0.02, 14, 4), d.accent, m.clone().multiply(M(V(0, -rig.legL - rig.legR * 1.05 + 0.005, 0), E(Math.PI / 2, 0, 0))));
      }
    } else {
      const s = i === 0 ? -1 : 1;
      const g = ellipsoid(0.1, 0.045, 0.16, 16, 8);
      b.add("yarn", g, "#FFA552", M(V(s * rig.R * 0.38, 0.035, rig.R * 0.62), E(0, s * 0.3, 0)));
    }
  }

  // tails
  const ty = 0.24;
  const back = V(0, ty, -radiusAt(rig.profile, ty) + 0.02);
  switch (d.animal) {
    case "bear":
    case "piggy":
      if (d.animal === "bear") b.add("yarn", ellipsoid(0.08, 0.08, 0.07, 14, 8), d.color, M(back));
      else b.add("yarn", tube(Array.from({ length: 14 }, (_, i) => {
        const t = i / 13, a = t * Math.PI * 3.2;
        return back.clone().add(V(Math.cos(a) * 0.05 * (1 - t * 0.4), t * 0.12 + Math.sin(a) * 0.05, -t * 0.08));
      }), 0.022, { seg: 24 }), d.color);
      break;
    case "bunny":
    case "sheep":
      b.add("yarn", pompom(0.1, 3), d.animal === "bunny" ? "#FFFFFF" : d.color, M(back.clone().add(V(0, 0, -0.03))));
      break;
    case "cat":
      b.add("yarn", tube([back, back.clone().add(V(0.12, -0.08, -0.22)), back.clone().add(V(0.3, 0.05, -0.3)), back.clone().add(V(0.38, 0.32, -0.25))], 0.045, { seg: 24 }), d.color);
      break;
    case "puppy":
      b.add("yarn", tube([back, back.clone().add(V(0.05, 0.12, -0.12)), back.clone().add(V(0.12, 0.26, -0.14))], 0.04, { seg: 12 }), d.color);
      break;
    case "dino": {
      const g = cone(0.2, 0.55, 0.1);
      b.add("yarn", g, d.color, M(back.clone().add(V(0, -0.08, 0.05)), E(-Math.PI / 2 - 0.25, 0, 0)));
      // spikes down the back, head to tail
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const y = rig.head.c.y + rig.head.r.y * 0.85 - t * (rig.head.c.y + rig.head.r.y * 0.85 - 0.3);
        const z = y > rig.H ? -Math.sqrt(Math.max(0, 1 - ((y - rig.head.c.y) / rig.head.r.y) ** 2)) * rig.head.r.z : -radiusAt(rig.profile, y);
        const sp = cone(0.06, 0.12, 0.1);
        sp.scale(0.5, 1, 1);
        b.add("yarn", sp, d.accent, M(V(0, y, z + 0.02), alignY(V(0, 1 - t, -1))));
      }
      break;
    }
    default:
      break;
  }
}
/* ================================================================ whole doll */

/** An accessory that pops on after the crocheting, growing out of `at`. */
export interface Extra { key: string; geos: Geos; at: V3 }

export interface DollBuild {
  body: Geos;
  eyelids: Geos;
  earParts: Geos;
  moving: Geos;
  /** the arm that waves, turning around the shoulder */
  waver: Extra | null;
  base: Base | null;
  /** accessories that pop on one by one after the knitting */
  extras: Extra[];
  rig: Rig;
  /** top of everything (hat, ears, balloon) */
  height: number;
}

function earTop(d: DollDoc, rig: Rig) {
  const t = rig.head.c.y + rig.head.r.y;
  if (d.animal === "bunny") return t + 0.52;
  if (d.animal === "cat") return t + 0.12;
  return t + 0.05;
}

/** hats that stand taller than a beanie */
const HAT_HEIGHT: Partial<Record<DollDoc["head"]["kind"], number>> = { party: 0.42, witch: 0.52, chef: 0.4, antlers: 0.36, bunnyears: 0.42, halo: 0.28, mushroom: 0.3, cowboy: 0.22, propeller: 0.24, sprout: 0.24, berry: 0.24, santa: 0.3, nightcap: 0.3 };

export const buildDoll = (d: DollDoc, mini = false, side = 0) => atDetail(mini ? 0.5 : 1, () => build(d, mini, side));

function build(d: DollDoc, mini: boolean, side: number): DollBuild {
  if (d.pose === "hug") d = { ...d, hold: { kind: "heart", color: d.hold.kind === "heart" ? d.hold.color : "#EF567F" } };
  if (d.pose === "nap") d = { ...d, face: { ...d.face, eyes: "sleepy" } };
  const rig = makeRig(d, side);
  const b = new Bucket(), arm = new Bucket();
  if (!mini && d.pose === "wave") rig.waver = arm;
  bodyAndLimbs(b, d, rig, mini);
  const motion = new Bucket();
  speciesDetails(b, d, rig, mini ? b : motion);
  const eyeBucket = new Bucket(), earBucket = new Bucket();
  ears(mini ? b : earBucket, d, rig);
  eyes(mini ? b : eyeBucket, d, rig, mini);
  const s = snout(b, d, rig);
  mouth(b, d, s, mini);
  if (d.face.cheeks && !(d.animal === "penguin" && mini)) {
    // a soft oval whose rim takes the colour of the yarn around it
    const rim = new THREE.Color(headColor(d)), pink = new THREE.Color(d.face.cheeks), g = blob(0.088, 0.056, 0.016, 20), pos = g.attributes.position;
    const shade = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const r = Math.min(1, Math.hypot(pos.getX(i) / 0.088, pos.getY(i) / 0.056));
      c.copy(pink).lerp(rim, 0.62 * r ** 3).toArray(shade, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(shade, 3));
    for (const side of [-1, 1]) {
      const at = onEll(rig.head, rig.shape.cheek.th, side * rig.shape.cheek.ph, d.animal === "penguin" ? 0.022 : 0.002);
      b.add("felt", g, "#FFFFFF", M(at.p, faceQ(at.n)));
    }
  }
  if (!mini) {
    mark(b, d, rig);
    top(b, d, rig);
    shoes(b, d, rig);
  }

  const extras: Extra[] = [];
  const push = (key: string, bk: Bucket | null, at: V3) => bk && extras.push({ key, geos: bk.build(), at });
  const headTop = V(0, rig.head.c.y + rig.head.r.y, 0);
  let height = Math.max(earTop(d, rig), headTop.y);
  if (!mini) {
    push("back", backItem(d, rig), V(0, rig.H * 0.6, -rig.R));
    push("neck", neck(d, rig), V(0, rig.neckY, rig.neckR));
    push("glasses", glassesItem(d, rig), V(0, rig.head.c.y, rig.head.r.z));
    push("hold", holdItem(d, rig), holdAnchor(rig));
    if (d.hold.kind === "balloon" || d.hold.kind === "umbrella" || d.back.kind === "balloons") height = Math.max(height, rig.head.c.y + rig.head.r.y + 0.65);
  }
  const hat = headItem(d, rig);
  if (hat) {
    if (mini) {
      b.take(hat); // minis wear their hat as part of the body
    } else push("head", hat, headTop);
    height = Math.max(height, headTop.y + (HAT_HEIGHT[d.head.kind] ?? 0.15));
  }
  const body = b.build(), moving = motion.build(), earParts = earBucket.build(), eyelids = eyeBucket.build();
  for (const g of [...Object.values(body), ...Object.values(moving), ...Object.values(earParts)]) {
    g.computeBoundingBox();
    height = Math.max(height, g.boundingBox!.max.y);
  }
  const base = d.base && !mini && side <= 0 ? baseItem(d.base.kind, d.base.color, rig.R, side ? 1.75 : 1) : null;
  return { body, extras, rig, height, earParts, eyelids, moving, base, waver: rig.waver ? { key: "wave", geos: arm.build(), at: rig.shoulder[rig.waving] } : null };
}

export function disposeBuild(x: DollBuild) {
  for (const g of [...Object.values(x.body), ...Object.values(x.moving), ...Object.values(x.earParts), ...Object.values(x.eyelids)]) g?.dispose();
  for (const e of [...x.extras, ...(x.waver ? [x.waver] : []), ...(x.base ? [x.base] : [])]) for (const g of Object.values(e.geos)) g?.dispose();
}
