/** Shown instead of replacing a draft: somebody followed a link to a ready-made design, but has work of their own here. */
export default function StartOffer({ onUse, onKeep }: { onUse: () => void; onKeep: () => void }) {
  return (
    <div role="status" className="border-b-2 border-ink bg-pink px-4 py-3 text-sm">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 basis-56 font-bold">คุณมีแบบร่างค้างอยู่ จะเปลี่ยนเป็นแบบวาเลนไทน์ไหม?</p>
        <button type="button" className="chip min-h-11 bg-white" onClick={onUse}>ใช้แบบวาเลนไทน์</button>
        <button type="button" className="min-h-11 px-2 underline" onClick={onKeep}>ทำแบบร่างเดิมต่อ</button>
      </div>
    </div>
  );
}
