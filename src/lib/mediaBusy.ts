"use client";

/*
 * Media the sender is still recording or uploading. Saving a gift while any of it is in flight sends the gift
 * without that voice note or photo (the upload lands in the builder after the row was written), so every save
 * first calls `settleMedia()`: it stops running recordings, waits for their uploads, then lets React commit.
 */

let pending = 0;
const stoppers = new Set<() => void>();
let waiters: (() => void)[] = [];

function emit() {
  if (pending === 0 && waiters.length) {
    const w = waiters;
    waiters = [];
    w.forEach((f) => f());
  }
}

/** Mark media work as started. Call the returned function (once is enough) when its result is in the builder. */
export function holdMedia() {
  pending++;
  emit();
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    pending--;
    emit();
  };
}

/** Hold for the whole of `work` — wrap the upload *and* the state update that stores its URL. */
export async function trackMedia<T>(work: () => Promise<T>): Promise<T> {
  const release = holdMedia();
  try {
    return await work();
  } finally {
    release();
  }
}

/** A running recording registers how to stop it, so saving ends it instead of waiting up to a minute. */
export function stopOnSave(stop: () => void) {
  stoppers.add(stop);
  return () => void stoppers.delete(stop);
}

/**
 * Stop recordings, wait for every upload to reach the builder, then one tick for React to commit it.
 * Gives up after `ms` (a stalled upload on mobile data) rather than leaving the send button spinning.
 */
export async function settleMedia(ms = 60_000) {
  [...stoppers].forEach((s) => s());
  if (pending > 0) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = new Promise<boolean>((r) => waiters.push(() => r(true)));
    const late = new Promise<boolean>((r) => (timer = setTimeout(() => r(false), ms)));
    const ok = await Promise.race([done, late]);
    clearTimeout(timer);
    if (!ok) throw new Error("เสียงหรือรูปยังอัปโหลดไม่เสร็จ เช็กอินเทอร์เน็ตแล้วกดอีกครั้งนะ");
  }
  await new Promise((r) => setTimeout(r, 0));
}
