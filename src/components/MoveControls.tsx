export default function MoveControls({ move }: { move: (x: number, y: number) => void }) {
  return <div role="group" aria-label="เลื่อนตำแหน่ง" className="flex flex-wrap gap-2">
    {([["ซ้าย", "←", -1, 0], ["ขึ้น", "↑", 0, -1], ["ลง", "↓", 0, 1], ["ขวา", "→", 1, 0]] as const)
      .map(([name, icon, x, y]) => <button key={name} type="button" className="chip px-2"
        aria-label={"เลื่อน" + name} onClick={() => move(x, y)}>{icon}</button>)}
  </div>;
}
