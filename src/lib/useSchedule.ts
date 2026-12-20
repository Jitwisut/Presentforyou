"use client";

import { useRef, useSyncExternalStore } from "react";

type Choice = { when: "now" | "later"; value: string; instant?: number };
const initial: Choice = { when: "now", value: "" };
const empty = { choice: initial, failed: false, ready: false };
let current = empty;
let storage = "";
let owner: string | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function update(choice: Choice, failed = false) {
  current = { choice, failed, ready: true };
  listeners.forEach(listener => listener());
}

function later(instant: number): Choice {
  if (!Number.isFinite(instant)) return { when: "later", value: "" };
  const local = new Date(instant - new Date(instant).getTimezoneOffset() * 60000);
  return { when: "later", instant, value: local.toISOString().slice(0, 16) };
}

// The same editor can mount multiple checkout controls. All share the
// active draft's clock, including controls mounted after a step change.
export function bindSchedule(scope: string, account: string | null, row: { updated_at?: string; draft_unlock_at?: string | null; status: string } | null, version?: string) {
  owner = account;
  storage = scope + ":schedule";
  const server = row?.status === "draft" && row.draft_unlock_at ? later(Date.parse(row.draft_unlock_at)) : initial;
  try {
    const saved = localStorage.getItem(storage);
    if (saved && (!row || (row.status === "draft" && row.updated_at === version))) {
      const data = JSON.parse(saved);
      return update(data.when === "now" ? initial : later(data.instant));
    }
    // Only import a legacy clock if no server value has been saved.
    const edit = new URLSearchParams(location.search).get("edit");
    const legacyKey = "pfy:schedule:" + (edit || location.pathname);
    const legacy = localStorage.getItem(legacyKey);
    if (!saved && legacy && server === initial && row?.status !== "sent" && (edit ? !!row : !account)) {
      const data = JSON.parse(legacy);
      const choice = later(data.instant ?? Date.parse(data.value));
      localStorage.setItem(storage, JSON.stringify(choice));
      localStorage.removeItem(legacyKey);
      return update(choice);
    }
    // Keep the last-seen server clock with the local working copy so choosing
    // "local" after a remote edit restores its time as well as its contents.
    if (row?.status === "draft") localStorage.setItem(storage, JSON.stringify(server));
    else localStorage.removeItem(storage);
    update(server);
  } catch {
    update(server === initial ? later(NaN) : server, true);
  }
}

export function scheduleAccount() { return owner; }

export function scheduleScope() {
  return storage;
}

export function draftTime() {
  if (!current.ready) throw new Error("กำลังโหลดเวลาของแบบร่าง");
  const { choice } = current;
  if (choice.when === "now") return null;
  if (!choice.instant || choice.instant <= Date.now()) throw new Error("เลือกวันและเวลาเปิดในอนาคต");
  return new Date(choice.instant);
}

export function useSchedule() {
  const { choice, failed, ready } = useSyncExternalStore(subscribe, () => current, () => empty);
  const unlockField = useRef<HTMLInputElement>(null);
  const change = (next: Choice) => {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      update(next);
    } catch { update(next, true); }
  };
  const setWhen = (when: Choice["when"]) => change(when === "now" ? initial : { ...choice, when });
  const setTime = (value: string) => change(later(Date.parse(value)));
  const confirmTime = () => {
    try { return draftTime(); }
    catch (error) { unlockField.current?.focus(); throw error; }
  };
  return { ...choice, ready, failed, unlockField, setWhen, setTime, confirmTime };
}

export function clearSchedule(scope: string) {
  if (scope !== storage) return;
  window.dispatchEvent(new Event("draft-cleared"));
  try { localStorage.removeItem(storage); } catch { /* The server already sent the gift. */ }
  update(initial);
}
