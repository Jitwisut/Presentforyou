import * as T from "three";
import { species } from "@/lib/grow";

const V = T.Vector3;
const up = new V(0, 1, 0);
const forward = new V(0, 0, 1);
const golden = Math.PI * (3 - Math.sqrt(5));

/** Batch the entire canopy. Bloom vertices also store their closed bud positions. */
class Cluster {
  positions: number[] = [];
  colors: number[] = [];
  buds: number[] = [];
  indices: number[] = [];

  point(p: T.Vector3, color: T.Color, shade: number, bud?: T.Vector3) {
    this.positions.push(p.x, p.y, p.z);
    this.colors.push(color.r * shade, color.g * shade, color.b * shade);
    if (bud) this.buds.push(bud.x, bud.y, bud.z);
  }

  blade(
    base: T.Vector3,
    axis: T.Vector3,
    normal: T.Vector3,
    width: number,
    color: T.Color,
    petal = false,
    bud?: T.Vector3,
  ) {
    const side = new V().crossVectors(normal, axis).normalize();
    const lift = new V().crossVectors(axis, side).normalize();
    for (let i = 0; i <= 8; i++) {
      const t = (1 - Math.cos((i * Math.PI) / 8)) / 2;
      const arch = Math.sin(Math.PI * t);
      const radius = width * Math.pow(arch, petal ? 0.55 : 0.85) * (petal ? 0.55 + t : 1);
      for (let j = -2; j <= 2; j++) {
        const k = this.positions.length / 3;
        const p = base
          .clone()
          .addScaledVector(axis, t)
          .addScaledVector(side, (radius * j) / 2);
        p.addScaledVector(
          lift,
          width * (arch * (petal ? -0.28 : 0.45) + Math.abs(j) * arch * 0.14 + t * t * (petal ? 0.52 : -0.22)),
        );
        this.point(p, color, (0.46 + 0.65 * t) * (j === 0 ? 1.18 : 1), bud);
        if (i && j > -2) this.indices.push(k - 6, k - 1, k, k - 6, k, k - 5);
      }
    }
  }

  bead(center: T.Vector3, radius: number, color: T.Color, bud: T.Vector3, segments = 6) {
    const rows = Math.ceil(segments * 0.66);
    for (let i = 0; i <= rows; i++) {
      const a = (i / rows) * Math.PI;
      for (let j = 0; j <= segments; j++) {
        const k = this.positions.length / 3;
        const offset = new V().setFromSphericalCoords(radius, a, (j / segments) * Math.PI * 2);
        this.point(offset.add(center), color, 0.85 + 0.15 * Math.cos(a), bud);
        if (i && j) this.indices.push(k - segments - 2, k - 1, k, k - segments - 2, k, k - segments - 1);
      }
    }
  }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    if (this.buds.length) g.morphAttributes.position = [new T.Float32BufferAttribute(this.buds, 3)];
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export function canopy(sp: number) {
  const s = species[sp];
  const leaves = new Cluster(),
    flowers = new Cluster();
  const leaf = new T.Color(s.leaf),
    bloom = new T.Color(s.bloom);
  if (s.mode === "flower") {
    for (let i = 0; i < 7; i++) {
      const axis = new V().setFromCylindricalCoords(0.39 - i * 0.023, 1.4 + i * golden, 0.06);
      leaves.blade(new V(0, -0.72 + i * 0.098, 0), axis, new V(0, 1, 0.85), 0.115 - i * 0.006, leaf);
    }
    const center = new V(0, 0.03, 0.065);
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      const axis = new V(Math.cos(a), Math.sin(a), 0).multiplyScalar(i % 2 ? 0.32 : 0.37);
      flowers.blade(
        center.clone().addScaledVector(axis, 0.29),
        axis,
        forward,
        0.055,
        i % 2 ? bloom : new T.Color("#ffac17"),
        true,
        center,
      );
    }
    flowers.bead(center, 0.183, new T.Color("#67341c"), center, 24);
    for (let i = 0; i < 230; i++) {
      const r = Math.sqrt(i / 230) * 0.18;
      const offset = new V(r * Math.cos(i * golden), r * Math.sin(i * golden), Math.sqrt(0.034 - r * r));
      flowers.bead(offset.add(center), 0.011, new T.Color(i % 3 ? "#9a5326" : "#e39133"), center);
    }
  } else {
    const flat = s.mode === "flat";
    const clusters = flat
      ? [
          [-0.37, -0.07, 0],
          [0.31, 0.04, 0.03],
          [0.01, 0.21, -0.04],
        ]
      : [
          [-0.34, 0.02, 0.04],
          [0.32, 0.06, 0.05],
          [0, 0.15, -0.25],
          [0, 0.09, 0.22],
          [-0.1, 0.31, 0.01],
        ];
    clusters.forEach(([x, y, z], index) => {
      const origin = new V(x, y, z);
      for (let i = 0; i < 84; i++) {
        const a = i * golden + index;
        const dir = new V().setFromSphericalCoords(1, Math.acos(1 - (i + 0.5) / 42), a);
        const axis = dir.clone().multiplyScalar(0.22 + 0.09 * Math.sin(23 * a) ** 2);
        if (flat) axis.y *= 0.52;
        const tint = leaf.clone().multiplyScalar(0.62 + 0.32 * dir.y + 0.35 * Math.sin(i) ** 2);
        leaves.blade(origin, axis, up, flat ? 0.056 : 0.069, tint);
        if (sp === 2) {
          if (i === 51 || i === 63) {
            const fruit = origin.clone().addScaledVector(axis, 0.95);
            flowers.bead(fruit, 0.108, bloom, fruit, 22);
            flowers.blade(
              fruit.clone().addScaledVector(up, 0.105),
              new V(0.1, 0.035, 0.04),
              up,
              0.037,
              leaf,
              false,
              fruit,
            );
          }
        } else if (i % (flat ? 14 : 3) === 0) {
          const bud = origin.clone().addScaledVector(axis, 0.87);
          const u = new V().crossVectors(dir, up).normalize();
          const v = new V().crossVectors(dir, u);
          for (let j = 0; j < 5; j++) {
            const angle = j * Math.PI * 0.4 + a;
            const petal = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
            flowers.blade(
              bud,
              petal.multiplyScalar(flat ? 0.055 : 0.081),
              dir,
              flat ? 0.024 : 0.037,
              bloom.clone().multiplyScalar(0.82 + 0.35 * Math.sin(a) ** 2),
              true,
              bud,
            );
          }
          flowers.bead(bud, 0.017, new T.Color("#ffc052"), bud);
        }
      }
    });
    return { leaves: leaves.build(), flowers: flowers.build(), clusters };
  }
  return { leaves: leaves.build(), flowers: flowers.build(), clusters: [] };
}
