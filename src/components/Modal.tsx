"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";

export default function Modal({ title, close, busy, children }: {
  title: string; close: () => void; busy?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} className="overlay" onCancel={event => {
      event.preventDefault();
      if (!busy) close();
    }}>
      {children}
    </dialog>
  );
}
