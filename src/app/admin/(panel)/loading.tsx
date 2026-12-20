export default function Loading() {
  return (
    <div role="status" className="sticker flex min-h-40 items-center justify-center gap-3 bg-white font-bold">
      <span className="spinner text-xl" aria-hidden />
      กำลังโหลดข้อมูล…
    </div>
  );
}
