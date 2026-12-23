/** Light and air around a gift, shared by every category. `top` fades down into the background colour the sender picked. */
export const SCENES = {
  studio: { label: "สตูดิโอ" },
  morning: { label: "แดดเช้า", top: "#FFDC9A" },
  sunset: { label: "พระอาทิตย์ตก", top: "#FF9C8F" },
  night: { label: "คืนดาว", top: "#20264F", mid: "#8C7DB9", dark: true },
  petals: { label: "กลีบดอกปลิว", top: "#FFC9DB" },
  hearts: { label: "หัวใจลอย", top: "#FFB9CB" },
  bubbles: { label: "ฟองสบู่", top: "#C3E4FA", mid: "#E6E9FB" },
  snow: { label: "หิมะ", top: "#B9D0F0", mid: "#DFE3F7" },
  confetti: { label: "คอนเฟตติ", top: "#E6DBFF" },
} as const satisfies Record<string, SceneLook>;

/** `top` fades into the page colour, through `mid` when a straight blend would turn grey. */
export interface SceneLook { label: string; top?: string; mid?: string; dark?: boolean }
export type SceneKey = keyof typeof SCENES;

/** Gifts made before scenes existed have none: that is the plain studio. */
export const sceneOf = (p: { scene?: SceneKey }): SceneLook => SCENES[p.scene ?? "studio"];
export const isScene = (key: unknown): key is SceneKey => typeof key === "string" && Object.hasOwn(SCENES, key);

/** The sky from top to bottom. The page below the scene starts in `background`, so the last stretch is flat. */
export const skyStops = (look: SceneLook, background: string): [number, string][] =>
  look.top ? [[0, look.top], ...(look.mid ? [[0.45, look.mid] as [number, string]] : []), [0.82, background], [1, background]] : [];

/** What the story picture needs to continue the sky around the render. */
export const storySky = (p: { scene?: SceneKey; background: string }) => ({ dark: sceneOf(p).dark, sky: skyStops(sceneOf(p), p.background) });

/** The same sky for a page or a button; nothing for the plain studio. */
export const skyCss = (scene: SceneKey | undefined, background: string) => {
  const stops = skyStops(sceneOf({ scene }), background);
  return stops.length ? `linear-gradient(${stops.map(([at, c]) => `${c} ${at * 100}%`).join()})` : undefined;
};
