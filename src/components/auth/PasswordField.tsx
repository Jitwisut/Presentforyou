"use client";

import { useState, type ComponentProps } from "react";

export default function PasswordField({ label, id, ...input }: ComponentProps<"input"> & { label: string; id: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="block font-bold" htmlFor={id}>{label}</label>
      <div className="mt-1 flex items-center gap-2">
        <input {...input} id={id} className="field min-w-0 flex-1" type={visible ? "text" : "password"} />
        <button className="chip min-h-11 min-w-11 shrink-0 text-sm" type="button" aria-controls={id}
          aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} onClick={() => setVisible(v => !v)}>
          {visible ? "ซ่อน" : "แสดง"}
        </button>
      </div>
    </div>
  );
}
