"use client";
import { useEffect, useRef, useState } from "react";

interface Api {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: Api;
  }
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function load() {
  return new Promise<Api>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!tag) {
      tag = document.createElement("script");
      tag.src = SRC;
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : reject()), { once: true });
    tag.addEventListener("error", () => { tag?.remove(); reject(); }, { once: true });
  });
}

/** Cloudflare Turnstile box. Tokens are single use: remount it (change `key`) after each attempt. */
export default function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("กำลังตรวจสอบ…");
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  useEffect(() => {
    cb.current = onToken;
  });

  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    const fail = (message: string) => {
      if (gone) return;
      cb.current("");
      setStatus(message);
    };
    const timeout = setTimeout(() => fail("การตรวจสอบใช้เวลานาน"), 20000);
    load()
      .then((api) => {
        if (gone || !box.current) return;
        id = api.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: "th",
          callback: (t: string) => { if (!gone) { clearTimeout(timeout); cb.current(t); setStatus(""); } },
          "expired-callback": () => fail("การตรวจสอบหมดอายุ"),
          "error-callback": () => fail("ตรวจสอบไม่สำเร็จ"),
        });
      })
      .catch(() => fail("โหลดการตรวจสอบไม่ได้"));
    return () => {
      gone = true;
      clearTimeout(timeout);
      if (id) window.turnstile?.remove(id);
    };
  }, [attempt]);

  return <>
    <div ref={box} className="flex min-h-[65px] justify-center" />
    {status && <p role="status" className="text-sm">{status} {status !== "กำลังตรวจสอบ…" && <button type="button" className="chip" onClick={() => {
      setStatus("กำลังตรวจสอบ…");
      setAttempt(n => n + 1);
    }}>ลองตรวจใหม่</button>}</p>}
  </>;
}
