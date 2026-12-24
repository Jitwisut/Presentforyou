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
    <dialog ref={ref} aria-label={title} className="overlay" onKeyDown={event => {
      if (event.key !== "Tab" || event.defaultPrevented) return;
      // WebKit can skip all buttons in a dialog when keyboard navigation is disabled.
      const dialog = event.currentTarget;
      if (dialog.querySelector("input:not([type=hidden]), textarea, select, a[href], [contenteditable=true], [tabindex='0']")) return;
      const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>("button:enabled:not([tabindex='-1'])")).filter(el => el.getClientRects().length);
      if (!buttons.length) return;
      const index = buttons.findIndex(el => el === document.activeElement);
      const next = index < 0 ? (event.shiftKey ? buttons.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      event.preventDefault();
      buttons[next].focus();
    }} onCancel={event => {
      event.preventDefault();
      if (!busy) close();
    }}>
      {children}
    </dialog>
  );
}
