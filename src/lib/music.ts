// Original instrumental loops composed and synthesized for presentmellow.
// Only these local recordings can be selected or played, including in old gifts.
export const tracks = [
  { id: "pfy:petals", title: "กลีบดอกไม้", src: "/music/petals.mp3" },
  { id: "pfy:starlight", title: "แสงดาว", src: "/music/starlight.mp3" },
  { id: "pfy:sunny", title: "เช้าวันสดใส", src: "/music/sunny.mp3" },
];

export function musicTrack(id: unknown) {
  return tracks.find((track) => track.id === id);
}
