"use client";

import { useFormStatus } from "react-dom";

export default function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="chip min-h-11 text-sm" disabled={pending} aria-busy={pending}>
      {pending ? <><span className="spinner" aria-hidden /> กำลังออก…</> : "ออกจากระบบ"}
    </button>
  );
}
