/** Shown while a 3D scene's code downloads, so the frame is never an empty box. */
export default function SceneLoading({ label }: { label: string }) {
  return (
    <div className="grid h-full w-full place-items-center" role="status">
      <span className="flex items-center gap-2 text-sm text-ink-soft">
        <span className="spinner" aria-hidden />
        {label}
      </span>
    </div>
  );
}
