// What a doll wears on its head: hats, headbands and glasses. Everything is sized from the head it goes on.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { DollDoc } from "@/lib/doll";
import { bowGeometry } from "../bouquet/ribbon";
import { heartPoints, starPoints } from "../three/shapes";
import { Bucket, E, FWD, M, V, ZERO, alignY, blob, cone, ellProfile, ellipsoid, faceQ, flower, fluff, lathe, onEll, pompom, puffy, rib, ring, taper, tube, type Rig, type V3 } from "./kit";

const GOLD = "#FFD166", WHITE = "#FFFFFF", LEAF = "#8CC084";

export function headItem(d: DollDoc, rig: Rig, kind = d.head.kind, color = d.head.color): Bucket | null {
  if (kind === "none") return null;
  const b = new Bucket();
  const e = rig.head;
  const top = V(e.c.x, e.c.y + e.r.y, e.c.z);
  const deep = (off: number) => (e.r.z + off) / (e.r.x + off);
  /** the crown of a hat: the head's own shape, `off` larger, from latitude th0 up */
  const cap = (th0: number, off: number) => {
    const g = lathe(ellProfile(e.r.x + off, e.r.y + off, th0, Math.PI / 2, 14), { seg: 40, rows: 12 });
    g.scale(1, 1, deep(off));
    return g;
  };
  /** a brim or band given as [distance out from the hat, height], around latitude th0 */
  const around = (th0: number, off: number, prof: [number, number][], seg = 48, rows = 6) => {
    const r = Math.cos(th0) * (e.r.x + off), g = lathe(prof.map(([o, y]) => [r + o, y]), { seg, rows });
    g.scale(1, 1, deep(off));
    return g;
  };
  const at = (th: number, ph: number, out = 0, roll = 0) => {
    const { p, n } = onEll(e, th, ph, out);
    return M(p, faceQ(n)).multiply(M(ZERO, E(0, 0, roll)));
  };
  /** a headband over the crown, ear to ear */
  const band = (c: string, r = 0.026, mat: "satin" | "plastic" | "metal" = "satin") => b.add(mat, tube(Array.from({ length: 17 }, (_, i) => {
    const a = -1.42 + (i / 16) * 2.84;
    return V(e.c.x + Math.sin(a) * (e.r.x + r * 0.6), e.c.y + Math.cos(a) * (e.r.y + r * 0.6), e.c.z + 0.04);
  }), r, { seg: 36, radial: 8, stitch: false }), c);
  /** a point on that headband and the way out from it; a = 0 is the top */
  const onBand = (a: number) => ({ p: V(e.c.x + Math.sin(a) * e.r.x, e.c.y + Math.cos(a) * e.r.y, e.c.z + 0.04), q: alignY(V(Math.sin(a) / e.r.x, Math.cos(a) / e.r.y, 0)) });
  /** small hats that sit on top, tipped a little */
  const perch = (dx = 0.05, tip = -0.16, down = 0.05) => M(top.clone().add(V(dx, -down, 0)), E(0, 0, tip));

  switch (kind) {
    case "beanie": {
      b.add("yarn", cap(0.3, 0.04), color, M(e.c));
      b.add("yarn", rib(around(0.3, 0.04, [[0, -0.09], [0.045, -0.07], [0.05, 0.06], [0, 0.09]]), 36, 0.025), color, M(e.c.clone().add(V(0, Math.sin(0.3) * (e.r.y + 0.05), 0))));
      b.add("yarn", pompom(0.13, 5), WHITE, M(top.clone().add(V(0, 0.1, 0))));
      break;
    }
    case "beret": {
      // long upright ears: it slips back behind them
      const back = ["bunny", "giraffe", "deer", "unicorn"].includes(d.animal) ? 0.12 : 0;
      const m = M(top.clone().add(V(0.05, -0.05 - back * 0.5, -0.13 - back)), E(-0.28 - back * 2, 0, -0.2)), R = e.r.x * 0.8 - back * 0.5;
      b.add("yarn", lathe([[0, -0.03], [R * 0.7, -0.06], [R * 0.95, -0.025], [R, 0.03], [R * 0.93, 0.09], [R * 0.7, 0.145], [R * 0.35, 0.172], [0, 0.178]], { seg: 36, rows: 14 }), color, m);
      b.add("yarn", lathe([[0.025, 0], [0.02, 0.06], [0, 0.07]], { seg: 10, rows: 4 }), color, m.clone().multiply(M(V(0, 0.165, 0))));
      break;
    }
    case "crown":
    case "tiara": {
      const tiara = kind === "tiara", R = tiara ? 0.3 : 0.2, points = tiara ? 7 : 6, h = tiara ? 0.06 : 0.09, tall = tiara ? 0.16 : 0.12;
      const m = tiara ? M(top.clone().add(V(0, -0.1, 0.02)), E(-0.12, 0, 0)) : M(top.clone().add(V(0, -0.045, 0)));
      const span = tiara ? 2.5 : Math.PI * 2, n = tiara ? 70 : 96, rows = 7;
      // a band whose upper edge rises into points
      const g = new THREE.CylinderGeometry(R * 1.05, R, 1, n, rows, true, tiara ? -span / 2 : 0, span), p = g.attributes.position;
      const lift = (a: number) => {
        const t = tiara ? ((a + span / 2) / span) * points : (a / span) * points, near = Math.abs((((t % 1) + 1) % 1) - 0.5) * 2;
        return (1 - near) ** 1.3 * tall * (tiara ? 0.45 + 0.75 * Math.cos((a / span) * 2.6) : 1);
      };
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) + 0.5, a = Math.atan2(p.getX(i), p.getZ(i));
        p.setY(i, v * h + Math.max(0, v - 0.3) / 0.7 * lift(tiara ? a : a + Math.PI));
      }
      g.computeVertexNormals();
      b.add("metal", g, tiara ? "#F3E4C2" : GOLD, m);
      if (!tiara) b.add("metal", ring(R, 0.015, false), GOLD, m.clone().multiply(M(V(0, 0.006, 0))));
      for (let i = 0; i < points; i++) {
        const a = tiara ? -span / 2 + ((i + 0.5) / points) * span : ((i + 0.5) / points) * span - Math.PI, up = h + lift(tiara ? a : a + Math.PI), size = tiara ? 0.014 + 0.014 * Math.cos((a / span) * 3) : 0.023;
        b.add("gloss", blob(size, size, size, 10), WHITE, m.clone().multiply(M(V(Math.sin(a) * R * 1.05, up, Math.cos(a) * R * 1.05))));
        const between = a + (tiara ? 0 : Math.PI / points);
        b.add("gloss", blob(0.022, tiara ? 0.028 : 0.022, 0.012, 10), tiara ? color : i % 2 ? "#6E8FD8" : "#FF5C8A", m.clone().multiply(M(V(Math.sin(between) * R * 1.03, h * 0.55, Math.cos(between) * R * 1.03), faceQ(V(Math.sin(between), 0, Math.cos(between))))));
      }
      if (tiara) band("#F3E4C2", 0.012, "metal");
      break;
    }
    case "flowers":
      for (let i = 0; i < 8; i++) {
        const ph = (i / 8) * Math.PI * 2;
        flower(b, at(0.5, ph, 0.02), i % 2 ? color : WHITE);
        b.add("felt", blob(0.022, 0.05, 0.01, 8), LEAF, at(0.47, ph + Math.PI / 8, 0.015, 1.2));
      }
      break;
    case "bow": {
      const { p, n } = onEll(e, 0.88, 0.75, 0.03);
      b.add("satin", bowGeometry(), color, M(p, faceQ(n.clone().lerp(FWD, 0.5).normalize()), 1.12).multiply(M(ZERO, E(0, 0, -0.5))));
      break;
    }
    case "party": {
      const m = perch(0.05, -0.18), h = 0.4, r = 0.17, bands = 5;
      for (let i = 0; i < bands; i++) {
        const t0 = i / bands, t1 = (i + 1) / bands;
        b.add("yarn", lathe([[r * (1 - t0), h * t0], [r * (1 - t1) + 0.002, h * t1]], { seg: 28, rows: 3 }), i % 2 ? WHITE : color, m);
      }
      b.add("yarn", pompom(0.06, 2), WHITE, m.clone().multiply(M(V(0, h + 0.03, 0))));
      b.add("yarn", ring(r, 0.022), WHITE, m);
      break;
    }
    case "sunhat":
    case "bucket": {
      const sun = kind === "sunhat";
      // sits high and tipped back so the brim clears the eyes; short ears poke out of the crown
      const th0 = sun ? 0.5 : 0.48, root = M(e.c, E(-0.12, 0, 0)), y = Math.sin(th0) * (e.r.y + 0.05);
      b.add("yarn", cap(th0, 0.05), color, root);
      b.add("yarn", around(th0, 0.05, sun ? [[0, 0], [0.16, -0.015], [0.3, -0.05]] : [[0, 0], [0.08, -0.035], [0.13, -0.075]]), color, root.clone().multiply(M(V(0, y, 0))));
      if (sun) {
        const ribbon = ring(Math.cos(th0) * (e.r.x + 0.05) + 0.01, 0.03, false);
        ribbon.scale(1, 1, deep(0.05));
        b.add("satin", ribbon, "#FF8FAB", root.clone().multiply(M(V(0, y + 0.03, 0))));
      }
      break;
    }
    case "cap": {
      const th0 = 0.62, root = M(e.c, E(-0.1, 0, 0)), y = Math.sin(th0) * (e.r.y + 0.045), r = Math.cos(th0) * (e.r.x + 0.045);
      b.add("yarn", cap(th0, 0.045), color, root);
      // the peak: a curved tongue reaching out over the forehead
      const peak = new THREE.CircleGeometry(1, 30, Math.PI, Math.PI).toNonIndexed(), p = peak.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = -p.getY(i);
        p.setXYZ(i, x * r * 0.82, -0.02 - 0.06 * x * x - z * 0.03, r * deep(0.045) * Math.sqrt(Math.max(0, 1 - x * x * 0.67)) * 0.97 + z * 0.26);
      }
      peak.computeVertexNormals();
      b.add("felt", peak, color, root.clone().multiply(M(V(0, y + 0.012, 0))));
      b.add("felt", peak, WHITE, root.clone().multiply(M(V(0, y - 0.004, 0))));
      b.add("yarn", blob(0.035, 0.02, 0.035, 12), color, root.clone().multiply(M(V(0, e.r.y + 0.05, 0))));
      const { p: q, n } = onEll({ c: ZERO, r: V(e.r.x + 0.045, e.r.y + 0.045, e.r.z + 0.045) }, 0.84, 0, 0.004);
      b.add("felt", puffy(starPoints(0.075, 5, 0.52), 0.008, 0.008), WHITE, root.clone().multiply(M(q, faceQ(n))));
      break;
    }
    case "catears":
    case "bunnyears": {
      const bunny = kind === "bunnyears";
      band(bunny ? "#FFC8D6" : color, 0.024);
      for (const s of [-1, 1]) {
        // clear of the doll's own ears: between round ones, outside tall ones
        const tall = ["bunny", "giraffe", "deer", "unicorn"].includes(d.animal), { p, q } = onBand(s * (bunny ? (tall ? 0.72 : 0.3) : tall ? 0.72 : 0.4)), m = M(p.add(V(0, 0, 0.05)), q);
        if (bunny) {
          m.multiply(M(V(0, 0.2, 0), E(0, 0, s * 0.12)));
          b.add("yarn", ellipsoid(0.078, 0.23, 0.045, 16, 12), color, m);
          b.add("felt", blob(0.042, 0.15, 0.02, 14), "#FFB6C6", m.clone().multiply(M(V(0, -0.01, 0.033))));
        } else {
          const ear = cone(0.13, 0.22, 0.12), inner = cone(0.08, 0.15, 0.1);
          ear.scale(1, 1, 0.5);
          inner.scale(1, 1, 0.3);
          b.add("yarn", ear, color, m);
          b.add("felt", inner, WHITE, m.clone().multiply(M(V(0, 0.018, 0.034))));
        }
      }
      break;
    }
    case "halo": {
      const m = M(top.clone().add(V(0, 0.2, 0)), E(0.16, 0, 0.06));
      b.add("glow", ring(0.24, 0.026, false), "#FFDF7E", m);
      break;
    }
    case "horns":
    case "antlers":
      for (const s of [-1, 1]) {
        const { p } = onEll(e, 1.02, s * 0.85, -0.02), to = (x: number, y: number, z = 0) => p.clone().add(V(s * x, y, z));
        if (kind === "horns") {
          b.add("gloss", taper([to(0, -0.02), to(0.075, 0.07), to(0.1, 0.16), to(0.06, 0.25)], (t) => 0.07 * (1 - t) ** 0.8 + 0.006, { seg: 14, radial: 14 }), color);
        } else {
          b.add("yarn", tube([to(0, 0), to(0.06, 0.14), to(0.15, 0.26), to(0.14, 0.38)], 0.034, { seg: 16 }), color);
          b.add("yarn", tube([to(0.07, 0.15), to(0.17, 0.17), to(0.23, 0.24)], 0.028, { seg: 10 }), color);
          for (const [x, y] of [[0.14, 0.38], [0.23, 0.24]]) b.add("yarn", blob(0.032, 0.032, 0.032, 10), color, M(to(x, y)));
          flower(b, M(to(0.01, 0.03, 0.05), E(-0.3, 0, 0)), s < 0 ? "#FF8FAB" : WHITE, 0.72);
        }
      }
      break;
    case "veil": {
      const R = e.r.x + 0.05;
      const sheet = lathe(Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        return t < 0.45 ? [Math.sin((1 - t / 0.45) * 0.5 * Math.PI) * 0.12 + R * 0.98 - 0.06 * (t / 0.45), 0.02 + (e.c.y - 0.05) * (t / 0.45)] : [Math.cos(((t - 0.45) / 0.55) * Math.PI / 2) * (R - 0.02), e.c.y + Math.sin(((t - 0.45) / 0.55) * Math.PI / 2) * (e.r.y + 0.045)];
      }), { seg: 44, rows: 22, phi0: Math.PI * 0.52, phiLen: Math.PI * 0.96 }), p = sheet.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), k = 1 + 0.05 * Math.max(0, 1 - y / e.c.y) * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * 16);
        p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k * deep(0.05) + e.c.z);
      }
      sheet.computeVertexNormals();
      b.add("clear", sheet, color);
      band(WHITE, 0.018);
      for (const [a, c, s] of [[-0.5, WHITE, 0.8], [-0.25, "#FFC8D6", 0.95], [0, WHITE, 1.15], [0.25, "#FFC8D6", 0.95], [0.5, WHITE, 0.8]] as const) flower(b, M(onBand(a).p.add(V(0, 0.02, 0.05)), E(-0.45, a * 0.6, -a)), c, s);
      break;
    }
    case "chef": {
      const m = perch(0.02, -0.08, 0.09);
      b.add("felt", lathe([[0.235, 0], [0.245, 0.09], [0.24, 0.18]], { seg: 36, rows: 4 }), color, m);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        b.add("felt", blob(0.135, 0.13, 0.135, 16), color, m.clone().multiply(M(V(Math.sin(a) * 0.17, 0.27, Math.cos(a) * 0.17))));
      }
      b.add("felt", blob(0.2, 0.15, 0.2, 18), color, m.clone().multiply(M(V(0, 0.32, 0))));
      break;
    }
    case "grad": {
      const m = perch(0, -0.1, 0.1);
      b.add("felt", lathe([[0.235, 0], [0.225, 0.13]], { seg: 32, rows: 4 }), color, m);
      b.add("felt", new RoundedBoxGeometry(0.62, 0.03, 0.62, 2, 0.012), color, m.clone().multiply(M(V(0, 0.145, 0), E(0, Math.PI / 4, 0))));
      b.add("satin", tube([V(0, 0.17, 0), V(0.16, 0.172, 0.14), V(0.27, 0.13, 0.27), V(0.275, 0, 0.275)], 0.011, { seg: 16, radial: 5, stitch: false }), GOLD, m);
      b.add("metal", blob(0.022, 0.012, 0.022, 10), GOLD, m.clone().multiply(M(V(0, 0.168, 0))));
      b.add("satin", lathe([[0.034, -0.11], [0.03, -0.03], [0.014, 0]], { seg: 12, rows: 3 }), GOLD, m.clone().multiply(M(V(0.275, 0, 0.275))));
      break;
    }
    case "santa":
    case "nightcap": {
      const santa = kind === "santa", th0 = 0.42, root = M(e.c, E(-0.12, 0, 0)), y = Math.sin(th0) * (e.r.y + 0.045);
      b.add("yarn", cap(th0, 0.045), color, root);
      // the long end tapers and flops over to one side
      const line = [V(0, e.r.y * 0.72, 0), V(0.06, e.r.y + 0.16, 0), V(0.24, e.r.y + 0.24, 0.02), V(0.42, e.r.y + 0.1, 0.05), V(e.r.x + 0.06, e.r.y * 0.62, 0.08)], wide = (t: number) => e.r.x * 0.66 * (1 - t) ** 1.15 + 0.05;
      const cone = taper(line, wide, { seg: 30, radial: 30, flat: deep(0.045) });
      if (!santa) {
        // stripes, knitted in: the yarn is white and the shading carries the colour
        const n = cone.attributes.position.count, along = cone.attributes.uv, end = along.getX(n - 1), c = new Float32Array(n * 3).fill(1), tint = new THREE.Color(color);
        for (let i = 0; i < n; i++) if (Math.floor((along.getX(i) / end) * 9 + 1e-4) % 2 === 0) tint.toArray(c, i * 3);
        cone.setAttribute("color", new THREE.BufferAttribute(c, 3));
      }
      b.add("yarn", cone, santa ? color : WHITE, root);
      b.add("yarn", pompom(0.085, 4), WHITE, root.clone().multiply(M(line[4].clone().add(V(0.02, -0.06, 0)))));
      if (santa) fluff(b, root.clone().multiply(M(V(0, y, 0))), Math.cos(th0) * (e.r.x + 0.045) + 0.01, 0.075, WHITE, deep(0.045));
      else b.add("yarn", rib(around(th0, 0.045, [[0, -0.05], [0.035, -0.03], [0.035, 0.05], [0, 0.07]]), 36, 0.02), WHITE, root.clone().multiply(M(V(0, y, 0))));
      break;
    }
    case "witch": {
      const m = perch(0.02, -0.1, 0.13), h = 0.62, line = [V(0, 0, 0), V(0, 0.22, -0.02), V(0.03, 0.42, -0.05), V(0.17, h - 0.04, -0.04)];
      b.add("yarn", lathe([[0.23, 0.02], [0.34, 0.004], [0.46, 0.012], [0.5, 0.045], [0.46, 0.035], [0.34, 0.028], [0.25, 0.045]], { seg: 40, rows: 10 }), color, m);
      b.add("yarn", taper(line, (t) => 0.245 * (1 - t) ** 1.1 + 0.012, { seg: 24, radial: 28 }), color, m);
      b.add("satin", ring(0.236, 0.03, false), "#FFB38A", m.clone().multiply(M(V(0, 0.06, 0))));
      b.add("metal", new THREE.TorusGeometry(0.045, 0.012, 8, 4).rotateZ(Math.PI / 4), GOLD, m.clone().multiply(M(V(0, 0.064, 0.258))));
      break;
    }
    case "cowboy": {
      const m = perch(0, -0.06, 0.13), brim = lathe([[0.25, 0.02], [0.36, 0], [0.5, 0.02], [0.52, 0.035], [0.5, 0.045], [0.36, 0.03], [0.26, 0.05]], { seg: 48, rows: 10 }), p = brim.attributes.position;
      // rolled up at the sides, dipping in front and behind
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = Math.max(0, r - 0.27) / 0.25;
        p.setXYZ(i, x * (1 - k * 0.12), p.getY(i) + k * k * (0.2 * (x / r) ** 4 - 0.05 * (z / r) ** 2), z);
      }
      brim.computeVertexNormals();
      b.add("yarn", brim, color, m);
      const crown = lathe([[0.27, 0.02], [0.262, 0.16], [0.225, 0.27], [0.12, 0.31], [0, 0.3]], { seg: 40, rows: 12 }), c = crown.attributes.position;
      for (let i = 0; i < c.count; i++) {
        const x = c.getX(i), y = c.getY(i), z = c.getZ(i), dent = Math.max(0, y - 0.16) / 0.15;
        c.setXYZ(i, x * (1 - 0.14 * dent * Math.max(0, z / 0.27)), y - 0.075 * dent * Math.exp(-((x / 0.07) ** 2)), z);
      }
      crown.computeVertexNormals();
      b.add("yarn", crown, color, m);
      b.add("satin", ring(0.27, 0.024, false), "#6B4A3A", m.clone().multiply(M(V(0, 0.06, 0))));
      b.add("metal", puffy(starPoints(0.05, 5, 0.5), 0.008, 0.008), GOLD, m.clone().multiply(M(V(0, 0.07, 0.3))));
      break;
    }
    case "headset": {
      band(color, 0.034, "plastic");
      for (const s of [-1, 1]) {
        const { p, n } = onEll(e, 0.08, s * 1.5, 0.02), m = M(p, faceQ(n));
        b.add("yarn", ring(0.115, 0.045).rotateX(Math.PI / 2), WHITE, m);
        b.add("plastic", new THREE.CylinderGeometry(0.13, 0.14, 0.07, 28).rotateX(Math.PI / 2), color, m.clone().multiply(M(V(0, 0, 0.055))));
        b.add("gloss", puffy(heartPoints(0.06, 28), 0.006, 0.008), WHITE, m.clone().multiply(M(V(0, 0, 0.095))));
      }
      break;
    }
    case "clips": {
      flower(b, at(0.42, -0.72, 0.022), color, 1.35);
      b.add("felt", puffy(heartPoints(0.05, 28), 0.012, 0.012), "#FF5C8A", at(0.62, -0.42, 0.018, 0.25));
      b.add("gloss", puffy(starPoints(0.062, 5, 0.52), 0.01, 0.01), GOLD, at(0.5, 0.74, 0.02, -0.2));
      b.add("satin", bowGeometry(), WHITE, at(0.68, 0.4, 0.025, -0.35).multiply(M(ZERO, undefined, 0.42)));
      for (const s of [-1, 1]) b.add("metal", tube([V(-0.075, 0.012, 0), V(0, 0.018, 0.006), V(0.075, 0.012, 0)], 0.009, { seg: 6, radial: 5, stitch: false }), GOLD, at(0.3, s * 0.86, 0.018, -s * 0.5));
      break;
    }
    case "sprout": {
      b.add("yarn", tube([top.clone().add(V(0, -0.03, 0)), top.clone().add(V(0.012, 0.08, 0)), top.clone().add(V(0, 0.17, 0))], 0.02, { seg: 8 }), color);
      for (const s of [-1, 1]) {
        const leaf = blob(0.13, 0.03, 0.075, 18), p = leaf.attributes.position;
        for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) + 0.05 * (p.getX(i) / 0.13) ** 2 - 0.014 * Math.exp(-((p.getZ(i) / 0.014) ** 2)), p.getZ(i) * (1 - 0.45 * Math.max(0, (p.getX(i) * s) / 0.13)));
        leaf.computeVertexNormals();
        b.add("felt", leaf, color, M(top.clone().add(V(s * 0.115, 0.2, 0)), E(0, 0, s * 0.42)));
      }
      break;
    }
    case "mushroom": {
      const m = perch(0.03, -0.14, 0.12);
      b.add("yarn", lathe([[0, 0.05], [0.24, 0.03], [0.4, 0.015], [0.445, 0.055], [0.43, 0.14], [0.34, 0.26], [0.2, 0.335], [0, 0.365]], { seg: 44, rows: 20 }), color, m);
      b.add("felt", lathe([[0.17, -0.02], [0.3, 0.02], [0.415, 0.024]], { seg: 40, rows: 4 }), "#FFF3DF", m);
      const shape = { c: V(0, 0.04, 0), r: V(0.44, 0.325, 0.44) };
      for (const [th, ph, s] of [[0.45, 0.15, 1.2], [0.32, 1.1, 0.9], [0.38, -0.85, 1], [0.85, -0.35, 0.85], [0.95, 0.9, 1], [0.4, 2.1, 1.1], [0.35, 3.2, 1], [0.5, 4.3, 1.15], [0.95, 3.4, 0.9]] as const) {
        const { p, n } = onEll(shape, th, ph, 0.004);
        b.add("felt", blob(0.052 * s, 0.052 * s, 0.014, 14), WHITE, m.clone().multiply(M(p, faceQ(n))));
      }
      break;
    }
    case "berry": {
      const root = M(e.c, E(-0.12, 0, 0)), outer = { c: ZERO, r: V(e.r.x + 0.05, e.r.y + 0.05, e.r.z + 0.05) };
      b.add("yarn", cap(0.36, 0.05), color, root);
      b.add("yarn", around(0.36, 0.05, [[0, -0.03], [0.022, 0], [0, 0.03]]), color, root.clone().multiply(M(V(0, Math.sin(0.36) * (e.r.y + 0.05), 0))));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 12 - r * 3; i++) {
        const { p, n } = onEll(outer, 0.52 + r * 0.26, ((i + (r % 2) * 0.5) / (12 - r * 3)) * Math.PI * 2, 0.004);
        b.add("felt", blob(0.014, 0.026, 0.01, 8), "#FFE9A8", root.clone().multiply(M(p, faceQ(n))));
      }
      for (let i = 0; i < 6; i++) b.add("felt", blob(0.055, 0.15, 0.02, 12), "#6FB07A", root.clone().multiply(M(V(0, e.r.y + 0.055, 0), E(0, (i / 6) * Math.PI * 2, 0))).multiply(M(V(0, -0.012, 0.13), E(Math.PI / 2 + 0.24, 0, 0))));
      b.add("yarn", tube([V(0, e.r.y + 0.03, 0), V(0.02, e.r.y + 0.12, 0), V(0.07, e.r.y + 0.17, 0)], 0.024, { seg: 8 }), "#6FB07A", root);
      break;
    }
    case "propeller": {
      const root = M(e.c, E(-0.1, 0, 0)), wedge = ["#E5484D", color, "#6E8FD8", "#7FC8A9"], th0 = 0.72;
      for (let i = 0; i < 8; i++) {
        const g = lathe(ellProfile(e.r.x + 0.045, e.r.y + 0.045, th0, Math.PI / 2, 10), { seg: 8, rows: 8, phi0: (i / 8) * Math.PI * 2, phiLen: Math.PI / 4 });
        g.scale(1, 1, deep(0.045));
        b.add("yarn", g, wedge[i % 4], root);
      }
      const brim = ring(Math.cos(th0) * (e.r.x + 0.045), 0.024, false);
      brim.scale(1, 1, deep(0.045));
      b.add("felt", brim, WHITE, root.clone().multiply(M(V(0, Math.sin(th0) * (e.r.y + 0.045), 0))));
      const hub = root.clone().multiply(M(V(0, e.r.y + 0.05, 0)));
      b.add("plastic", tube([V(0, 0, 0), V(0, 0.13, 0)], 0.016, { seg: 3, radial: 8, stitch: false }), WHITE, hub);
      for (const s of [-1, 1]) b.add("plastic", blob(0.13, 0.014, 0.045, 18), s < 0 ? "#E5484D" : "#6E8FD8", hub.clone().multiply(M(V(s * 0.125, 0.135, 0), E(s * 0.4, 0, 0))));
      b.add("gloss", blob(0.03, 0.03, 0.03, 12), GOLD, hub.clone().multiply(M(V(0, 0.14, 0))));
      break;
    }
  }
  return b;
}

export function glassesItem(d: DollDoc, rig: Rig): Bucket | null {
  const { kind, color } = d.glasses;
  if (kind === "none") return null;
  const b = new Bucket();
  const e = rig.head, S = rig.shape.eyes, q = faceQ(FWD);
  const eye = (s: number) => {
    if (d.animal === "frog") return onEll({ c: onEll(e, 0.55, s * 0.42, -0.02).p, r: V(0.165, 0.165, 0.165) }, 0.18, s * 0.12, 0.05).p.add(V(0, 0, 0.01));
    return onEll(e, S.th, s * S.ph * (e.r.x / 0.6), 0.05).p.add(V(0, 0, 0.01));
  };
  const circle = (r: number, n = 28): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
  if (kind === "goggles") {
    // pushed up on the forehead, strap all the way round
    const strapY = 0.62, r = Math.cos(strapY) * (e.r.x + 0.012), g = lathe([[r + 0.004, -0.035], [r + 0.014, 0], [r - 0.006, 0.035]], { seg: 44, rows: 4 });
    g.scale(1, 1, e.r.z / e.r.x);
    b.add("felt", g, "#4A4458", M(V(0, e.c.y + Math.sin(strapY) * e.r.y, e.c.z)));
    for (const s of [-1, 1]) {
      const { p, n } = onEll(e, strapY, s * 0.27, 0.03), m = M(p, faceQ(n));
      b.add("metal", new THREE.TorusGeometry(0.105, 0.026, 10, 32), color, m);
      b.add("gloss", blob(0.1, 0.1, 0.028, 22), "#8FD3E8", m);
      b.add("gloss", blob(0.026, 0.014, 0.008, 8), WHITE, m.clone().multiply(M(V(-0.035, 0.04, 0.024), E(0, 0, 0.6))));
    }
    return b;
  }
  const shapes: Record<Exclude<typeof kind, "goggles" | "monocle">, [number, number][]> = {
    round: circle(0.1), heart: heartPoints(0.12, 32), star: starPoints(0.14, 5, 0.55),
    sun: Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.62 * 0.118, (Math.sign(s) * Math.abs(s) ** 0.72 * 0.086) - (s < 0 ? 0.012 * Math.abs(c) : 0)]; }),
    cateye: Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [c * 0.112 + Math.max(0, s) * Math.max(0, c) * 0.06, s * 0.078 + Math.max(0, c) ** 2 * 0.045]; }),
    square: Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.4 * 0.108, Math.sign(s) * Math.abs(s) ** 0.4 * 0.084]; }),
    flower: Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * Math.PI * 2, r = 0.104 + 0.024 * Math.cos(a * 5 - Math.PI / 2); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  };
  const tinted: Partial<Record<typeof kind, string>> = { heart: "#FF8FAB", star: "#FFE08A", flower: "#FFE08A", cateye: "#FFFFFF" };
  const centers: V3[] = [];
  for (const s of [-1, 1]) {
    if (kind === "monocle" && s < 0) continue;
    const c = eye(s), pts = kind === "monocle" ? circle(0.105) : shapes[kind], out = pts.map(([x, y]) => [x * s, y] as [number, number]);
    centers.push(c);
    b.add(kind === "monocle" ? "metal" : "plastic", tube(out.map(([x, y]) => V(x, y, 0)), kind === "sun" || kind === "square" ? 0.017 : 0.013, { closed: true, seg: 56, radial: 6, stitch: false }), color, M(c, q));
    const lens = new THREE.ShapeGeometry(new THREE.Shape(out.map(([x, y]) => new THREE.Vector2(x, y))));
    if (kind === "sun") {
      b.add("gloss", lens, "#1E1B26", M(c, q));
      for (const k of [0, 0.03]) b.add("felt", new THREE.PlaneGeometry(k ? 0.008 : 0.016, 0.09), "#6F6B80", M(c.clone().add(V(-0.03 + k, 0.004, 0.003)), q).multiply(M(ZERO, E(0, 0, -0.5))));
    } else b.add("clear", lens, tinted[kind] ?? WHITE, M(c, q));
    if (kind === "flower") b.add("clear", lens, "#FFFFFF", M(c.clone().add(V(0, 0, 0.004)), q));
    if (kind === "cateye") for (const k of [0, 1]) b.add("gloss", blob(0.01, 0.01, 0.007, 8), WHITE, M(c.clone().add(V(s * (0.128 - k * 0.026), 0.072 - k * 0.002, 0.012))));
    if (kind === "monocle") {
      b.add("metal", tube([c.clone().add(V(0.1, -0.03, 0)), c.clone().add(V(0.16, -0.22, 0.03)), c.clone().add(V(0.13, -0.42, 0.02)), V(0.2, rig.neckY - 0.16, rig.neckR + 0.07)], 0.007, { seg: 24, radial: 5, stitch: false }), color);
      return b;
    }
    // arm back to the side of the head
    b.add("plastic", tube([c.clone().add(V(s * 0.1, 0.02, -0.01)), c.clone().add(V(s * 0.16, 0.03, -0.12)), onEll(e, 0.1, s * 1.45, 0.01).p], 0.011, { seg: 10, radial: 5, stitch: false }), color);
  }
  const [l, r] = centers;
  b.add("plastic", tube([l.clone().add(V(0.09, 0.02, 0)), l.clone().add(r).multiplyScalar(0.5).add(V(0, 0.03, 0.02)), r.clone().add(V(-0.09, 0.02, 0))], 0.011, { seg: 8, radial: 5, stitch: false }), color);
  return b;
}
