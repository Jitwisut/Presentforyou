"use client";

import { useRef, useState } from "react";

type Choice = { when: "now" | "later"; value: string };
const initial: Choice = { when: "now", value: "" };

function key() {
  const edit = new URLSearchParams(location.search).get("edit");
  return "pfy:schedule:" + (edit || location.pathname);
}

function read(): Choice {
  if (typeof window === "undefined") return initial;
  try {
    const saved = localStorage.getItem(key());
    if (!saved) return initial;
    const { when, value, instant } = JSON.parse(saved);
    if (when === "later" && Number.isFinite(instant)) {
      const local = new Date(instant - new Date(instant).getTimezoneOffset() * 60000);
      return { when, value: local.toISOString().slice(0, 16) };
    }
    if (when === "later" && typeof value === "string") return { when, value };
  } catch { /* Require the user to choose again when the value cannot be read. */ }
  return { when: "later", value: "" };
}

export function useSchedule() {
  const [choice, setChoice] = useState(read);
  const [failed, setFailed] = useState(false);
  const unlockField = useRef<HTMLInputElement>(null);
  const change = (next: Choice) => {
    setChoice(next);
    try {
      if (next.when === "later") localStorage.setItem(key(), JSON.stringify({ ...next, instant: Date.parse(next.value) }));
      else localStorage.removeItem(key());
      setFailed(false);
    } catch { setFailed(true); }
  };
  const setWhen = (when: Choice["when"]) => change({ ...choice, when });
  const setTime = (value: string) => change({ when: "later", value });
  const confirmTime = () => {
    if (choice.when === "now") return null;
    const at = new Date(choice.value);
    if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
      unlockField.current?.focus();
      throw new Error("เลือกวันและเวลาเปิดในอนาคต");
    }
    return at;
  };
  return { ...choice, failed, unlockField, setWhen, setTime, confirmTime };
}

export function rememberSchedule(id: string) {
  try {
    const value = localStorage.getItem(key());
    if (value) localStorage.setItem("pfy:schedule:" + id, value);
    else localStorage.removeItem("pfy:schedule:" + id);
  } catch { /* The editor still holds the chosen time. */ }
}

export function clearSchedule(id: string) {
  window.dispatchEvent(new Event("draft-cleared"));
  try {
    localStorage.removeItem(key());
    localStorage.removeItem("pfy:schedule:" + id);
  } catch { /* Sending succeeded independently. */ }
}
