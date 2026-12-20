import { useState, useTransition } from "react";
import type { Result } from "@/app/admin/(panel)/payments/actions";

export function useAdminAction() {
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState("");
  const [msg, setMsg] = useState<Result>({});

  function run(key: string, action: () => Promise<Result>) {
    if (pending) return;
    setSelected(key);
    setMsg({});
    start(async () => {
      try {
        setMsg(await action());
      } catch {
        setMsg({ error: "ยืนยันผลไม่ได้ กรุณาโหลดหน้าใหม่เพื่อตรวจสอบก่อนลองอีกครั้ง" });
      }
    });
  }

  return { pending, selected, busy: pending ? selected : null, msg, run };
}
