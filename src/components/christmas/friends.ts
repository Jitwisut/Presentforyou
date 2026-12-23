// The little friends in the snow globe and under the Christmas tree. They face +Z, stand on y = 0 and are about 0.65 tall.
import { Clay, GLOSS, METAL, cushion, hoop, once, wire } from "../three/clay";
import { heartPoints } from "../three/shapes";
import { ConeGeometry } from "three";

type P = [number, number, number];
const both = (draw: (side: number) => void) => [-1, 1].forEach(draw);
const cone = (n = 20) => once(`cone${n}`, () => new ConeGeometry(1, 1, n));

/** Fur, muzzle and inner-ear colours by friend. */
const COATS: [string, string, string][] = [
  ["#fffaff", "#fffaff", "#fffaff"], ["#c88656", "#fff3da", "#f5a390"], ["#ffeedf", "#fff3da", "#f5a390"],
  ["#f6b878", "#fff6e8", "#ff9f9a"], ["#3d4c74", "#fffaf4", "#3d4c74"], ["#b9825a", "#f6dfc4", "#f0b49a"],
  ["#f0824a", "#fff6ec", "#573a3c"], ["#e3a765", "#fff4e2", "#c68345"], ["#ffd9bf", "#fffaf6", "#ffd9bf"],
  ["#bd7a45", "#bd7a45", "#bd7a45"], ["#fffaff", "#fffaff", "#fffaff"], ["#ffdcc4", "#ffdcc4", "#ffdcc4"],
];

function hat(c: Clay, color: string) {
  c.puff(color, [-0.036, 0.593, 0], [0.191, 0.156, 0.185], 0, [0, 0, 0.19]).puff("#fffaff", [-0.067, 0.753, 0], 0.064);
  c.add(hoop(0.185, 36), "#fff2da", [-0.028, 0.55, 0], { turn: [Math.PI / 2, 0.19, 0], scale: 0.178 });
}

export function friend(kind: number, color: string): Clay {
  const c = new Clay();
  if (kind === 10) {
    // two small snow people holding hands
    c.take(friend(0, color), [-0.185, 0, 0], 0.8, [0, 0.16, 0]).take(friend(0, "#5f86d8"), [0.185, 0, -0.02], 0.74, [0, -0.16, 0]);
    return c.add(cushion("heart", heartPoints(1), 0.42), "#ff5f7e", [0, 0.6, 0.06], { scale: 0.07, finish: GLOSS });
  }
  const [fur, light, inner] = COATS[kind] ?? COATS[0], santa = kind === 8, angel = kind === 11, person = santa || angel, coat = person ? (santa ? color : "#fffaf6") : fur;
  c.puff(coat, [0, 0.18, 0], [0.21, 0.224, 0.184]).puff(fur, [0, 0.435, 0], [0.2, 0.18, 0.188]);
  both((s) => {
    c.puff(person ? "#4a3340" : kind === 4 ? "#ffa33d" : fur, [s * 0.106, 0.035, 0.102], kind === 4 ? [0.089, 0.045, 0.11] : [0.089, 0.067, 0.098], santa ? GLOSS : 0);
    c.puff("#2b1e35", [s * 0.077, 0.446, 0.177], [0.018, 0.024, 0.017], GLOSS).puff("#ff92a1", [s * 0.116, 0.406, 0.148], [0.034, 0.018, 0.022]);
    c.puff(kind === 4 ? fur : color, [s * (kind === 4 ? 0.212 : 0.205), 0.245 - (kind === 4 ? 0.03 : 0), 0.033], kind === 4 ? [0.045, 0.11, 0.075] : [0.066, 0.072, 0.066], 0, kind === 4 ? [0, 0, s * 0.35] : undefined);
  });
  const ears: Record<number, () => void> = {
    1: () => both((s) => c.puff(fur, [s * 0.116, 0.595, -0.03], [0.09, 0.09, 0.056]).puff(inner, [s * 0.116, 0.595, -0.003], [0.061, 0.06, 0.039])),
    2: () => both((s) => c.puff(fur, [s * 0.116, 0.62, -0.03], [0.061, 0.187, 0.048], 0, [0, 0, -s * 0.22]).puff(inner, [s * 0.116, 0.62, -0.003], [0.034, 0.14, 0.028], 0, [0, 0, -s * 0.22])),
    3: () => both((s) => c.add(cone(), fur, [s * 0.115, 0.602, -0.01], { scale: [0.076, 0.13, 0.05], turn: [0, 0, -s * 0.3] }).add(cone(), inner, [s * 0.113, 0.594, 0.018], { scale: [0.045, 0.085, 0.03], turn: [0, 0, -s * 0.3] })),
    5: () => both((s) => {
      c.puff(fur, [s * 0.185, 0.515, -0.03], [0.068, 0.034, 0.03], 0, [0, 0, s * 0.45]);
      c.add(wire(`antler${s}`, [[0, 0, 0], [s * 0.035, 0.07, 0], [s * 0.1, 0.13, 0], [s * 0.105, 0.2, 0]], 0.017), "#8a5a3c", [s * 0.075, 0.585, -0.02]);
      c.add(wire(`tine${s}`, [[0, 0, 0], [s * 0.01, 0.045, 0], [-s * 0.015, 0.1, 0]], 0.014), "#8a5a3c", [s * 0.135, 0.68, -0.02]).puff("#8a5a3c", [s * 0.18, 0.785, -0.02], 0.018).puff("#8a5a3c", [s * 0.12, 0.78, -0.02], 0.015);
    }),
    6: () => both((s) => c.add(cone(), fur, [s * 0.12, 0.62, -0.01], { scale: [0.084, 0.17, 0.05], turn: [0, 0, -s * 0.26] }).add(cone(), inner, [s * 0.119, 0.607, 0.02], { scale: [0.045, 0.1, 0.028], turn: [0, 0, -s * 0.26] })),
    7: () => both((s) => c.puff(inner, [s * 0.178, 0.49, 0.02], [0.05, 0.1, 0.065], 0, [0, 0, s * 0.35])),
  };
  ears[kind]?.();
  if (kind === 3 || kind === 6 || kind === 7) {
    const tail: P[] = kind === 7 ? [[0, 0.12, -0.15], [0.16, 0.2, -0.17], [0.2, 0.32, -0.14], [0.11, 0.34, -0.12]] : [[0, 0.08, -0.15], [0.18, 0.06, -0.13], [0.27, 0.17, -0.07], [0.27, 0.32, -0.05]];
    c.add(wire(`tail${kind}`, tail, kind === 6 ? 0.055 : 0.036), fur).puff(kind === 6 ? "#fff6ec" : fur, tail[3], kind === 6 ? [0.06, 0.085, 0.06] : 0.036);
  }
  if (kind === 4) {
    c.puff(light, [0, 0.17, 0.05], [0.163, 0.185, 0.15]);
    both((s) => c.puff(light, [s * 0.062, 0.43, 0.065], [0.1, 0.12, 0.125]).puff("#2b1e35", [s * 0.077, 0.446, 0.187], [0.018, 0.024, 0.012], GLOSS).puff("#ff92a1", [s * 0.12, 0.4, 0.155], [0.03, 0.017, 0.02]));
    c.add(cone(12), "#ffa33d", [0, 0.408, 0.215], { scale: [0.036, 0.075, 0.026], turn: [Math.PI / 2, 0, 0] });
  } else if (kind === 0) {
    c.add(cone(12), "#ff822b", [0.012, 0.414, 0.22], { scale: [0.026, 0.106, 0.026], turn: [Math.PI / 2, 0, -0.22] });
  } else if (person) {
    c.puff("#ffb59c", [0, 0.42, 0.19], 0.024);
    if (santa) {
      c.puff(light, [0, 0.335, 0.12], [0.16, 0.12, 0.1]).puff(light, [0, 0.27, 0.14], [0.1, 0.1, 0.07]);
      both((s) => c.puff(light, [s * 0.045, 0.39, 0.187], [0.055, 0.025, 0.028], 0, [0, 0, -s * 0.25]).puff(light, [s * 0.165, 0.4, 0.07], [0.05, 0.1, 0.09]));
      c.add(hoop(0.12), "#3a2530", [0, 0.17, 0], { turn: [Math.PI / 2, 0, 0], scale: [0.208, 0.183, 0.2] }).add(hoop(0.3, 16), "#ffcf57", [0, 0.17, 0.185], { scale: [0.034, 0.03, 0.03], finish: METAL });
    } else {
      c.puff("#b9774a", [0, 0.475, -0.03], [0.215, 0.18, 0.18]).puff("#b9774a", [0.02, 0.575, 0.075], [0.15, 0.06, 0.1]);
      both((s) => {
        c.puff("#b9774a", [s * 0.18, 0.37, -0.01], [0.055, 0.1, 0.075]);
        c.puff("#ffffff", [s * 0.22, 0.33, -0.15], [0.17, 0.085, 0.03], GLOSS, [0, s * 0.3, s * 0.6]).puff("#fdf3ff", [s * 0.2, 0.23, -0.15], [0.12, 0.06, 0.028], GLOSS, [0, s * 0.3, s * 0.2]);
      });
      c.add(hoop(0.12), "#ffd15c", [0, 0.72, 0], { turn: [Math.PI / 2 - 0.25, 0, 0], scale: 0.105, finish: METAL });
    }
  } else if (kind !== 9) {
    c.puff(light, [0, 0.396, 0.177], [0.072, 0.045, 0.026]).puff(kind === 5 ? "#f23b4d" : "#49273b", [0, 0.413, kind === 5 ? 0.215 : 0.205], kind === 5 ? 0.034 : [0.024, 0.016, 0.012], GLOSS);
    if (kind === 6 || kind === 7) both((s) => c.puff(light, [s * 0.085, 0.385, 0.135], [0.08, 0.06, 0.05]));
    if (kind === 6 || kind === 7 || kind === 3) c.puff(light, [0, 0.17, 0.09], [0.12, 0.15, 0.11]);
    if (kind === 3) both((s) => [-1, 1].forEach((up) => c.add(wire(`whisker${s}${up}`, [[0, 0, 0], [s * 0.05, up * 0.012, -0.004], [s * 0.095, up * 0.02, -0.02]], 0.004, 6), "#7a4b3c", [s * 0.115, 0.395 + up * 0.012, 0.165])));
  }
  if (kind === 9) {
    // gingerbread: icing instead of fur
    const icing = "#fff6ea";
    c.add(wire("smile", [[-0.06, 0.012, -0.006], [0, -0.022, 0.006], [0.06, 0.012, -0.006]], 0.009, 14), icing, [0, 0.4, 0.186]);
    c.add(wire("curl", Array.from({ length: 11 }, (_, i) => [(i - 5) * 0.03, (i % 2 ? 0.016 : -0.012) + 0.055 * Math.cos((i - 5) * 0.27), 0.02 - Math.abs(i - 5) * 0.011] as P), 0.011, 60), icing, [0, 0.52, 0.112]);
    both((s) => c.add(hoop(0.14, 24), icing, [s * 0.106, 0.04, 0.115], { scale: [0.075, 0.056, 0.07], turn: [0, 0, 0] }));
  }
  // the scarf, its bell and the coat buttons
  c.puff(color, [0, 0.315, 0], [0.19, 0.057, 0.18]);
  if (!santa) c.puff(color, [0.091, 0.222, 0.166], [0.045, 0.127, 0.03]);
  if (!santa) c.puff("#fdbf4e", [0.081, 0.286, 0.188], 0.03, METAL);
  if (!person && kind !== 4) c.puff(kind === 9 ? "#ff6b7e" : "#773641", [-0.027, 0.21, 0.19], [0.018, 0.018, 0.012], GLOSS).puff(kind === 9 ? "#6fd3a0" : "#773641", [-0.027, 0.142, 0.188], [0.018, 0.018, 0.012], GLOSS);
  both((s) => c.puff("#ffffff", [s * 0.077 - 0.005, 0.454, kind === 4 ? 0.199 : 0.193], [0.006, 0.006, 0.005], GLOSS));
  if (!kind || santa) hat(c, color);
  return c;
}
