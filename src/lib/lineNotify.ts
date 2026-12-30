"use client";
import { supabase } from "./supabase";

/** After a recipient opens or answers: have the server send the sender's LINE message now. Never gets in the way. */
export function nudgeLine() {
  void fetch("/api/line/flush", { method: "POST", keepalive: true }).catch(() => {});
}

export type LineState =
  | { on: false }
  | { on: true; line: false }
  | { on: true; line: true; friend: boolean; addUrl: string; gifts: boolean; dates: boolean };
export type LineSwitch = "gifts" | "dates";

async function ask(init: RequestInit = {}) {
  const { data } = await supabase().auth.getSession();
  return fetch("/api/line/notify", {
    ...init, cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
  });
}

export async function lineState(): Promise<LineState> {
  const res = await ask();
  if (!res.ok) throw new Error("line_state");
  return res.json();
}

export async function setLineSwitch(which: LineSwitch, value: boolean): Promise<"ok" | "need_friend" | "failed"> {
  try {
    const res = await ask({ method: "POST", body: JSON.stringify({ [which]: value }) });
    if (res.ok) return "ok";
    return (await res.json()).error === "need_friend" ? "need_friend" : "failed";
  } catch {
    return "failed";
  }
}
