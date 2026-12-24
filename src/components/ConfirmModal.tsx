"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import Modal from "./Modal";

type Request = { message: string; resolve: (answer: boolean) => void };
const requests = new EventTarget();

export function confirmAction(message: string) {
  return new Promise<boolean>(resolve => {
    const event = new CustomEvent<Request>("confirm", { detail: { message, resolve }, cancelable: true });
    // Fail closed if the host is not mounted.
    if (requests.dispatchEvent(event)) resolve(false);
  });
}

export default function ConfirmModal() {
  const path = usePathname();
  const [request, setRequest] = useState<Request | null>(null);
  useLayoutEffect(() => {
    let pending: Request | null = null;
    const receive = (event: Event) => {
      if (pending) return;
      event.preventDefault();
      const { message, resolve } = (event as CustomEvent<Request>).detail;
      pending = { message, resolve(answer) {
        pending = null;
        setRequest(null);
        resolve(answer);
      } };
      setRequest(pending);
    };
    requests.addEventListener("confirm", receive);
    return () => {
      requests.removeEventListener("confirm", receive);
      pending?.resolve(false);
    };
  }, [path]);

  if (!request) return null;
  const cancel = () => request.resolve(false);
  return (
    <Modal title={request.message} close={cancel}>
      <div className="grid h-full place-items-center bg-ink/50 px-4">
        <div className="sticker w-full max-w-sm space-y-5 bg-paper p-5">
          <p className="font-bold">{request.message}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-ghost" onClick={cancel}>ยกเลิก</button>
            <button type="button" className="btn btn-primary" onClick={() => request.resolve(true)}>ยืนยัน</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
