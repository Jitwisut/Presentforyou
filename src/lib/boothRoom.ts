"use client";
// Synced 3-2-1 for co-shooting: everyone joins a Supabase Realtime channel, the host broadcasts a start
// time on the *server* clock, and each phone converts it to its own clock and shoots locally.
import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export interface Member { key: string; name: string; slot: number | null; host: boolean }

async function serverOffset() {
  const t0 = Date.now();
  const { data } = await supabase().rpc("server_now");
  const t1 = Date.now();
  if (!data) return 0;
  // server time ≈ midpoint of the round trip
  return new Date(data as string).getTime() - (t0 + t1) / 2;
}

export function useBoothRoom(token: string | null, me: { name: string; slot: number | null; host: boolean }, enabled: boolean) {
  const [members, setMembers] = useState<Member[]>([]);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const channel = useRef<RealtimeChannel | null>(null);
  const offset = useRef(0);
  const [myKey] = useState(() => `m${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    if (!token || !enabled) return;
    let alive = true;
    const ch = supabase().channel(`booth:${token}`, { config: { presence: { key: myKey }, broadcast: { self: true } } });
    channel.current = ch;
    serverOffset().then((o) => (offset.current = o)).catch(() => {});
    ch.on("presence", { event: "sync" }, () => {
      const state = ch.presenceState<{ name: string; slot: number | null; host: boolean }>();
      setMembers(Object.entries(state).map(([k, v]) => ({ key: k, name: v[0]?.name ?? "?", slot: v[0]?.slot ?? null, host: !!v[0]?.host })));
    });
    ch.on("broadcast", { event: "countdown" }, ({ payload }) => {
      // server-clock start → local clock
      if (alive) setStartAt(new Date(payload.startAt).getTime() - offset.current);
    });
    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnected(true);
        await ch.track({ name: me.name || "ไม่ระบุชื่อ", slot: me.slot, host: me.host });
      }
    });
    return () => {
      alive = false;
      setConnected(false);
      supabase().removeChannel(ch);
      channel.current = null;
    };
  // re-join only when the room changes; presence updates go through track() below
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, enabled]);

  // keep my presence (name / chosen slot) current
  useEffect(() => {
    if (connected) channel.current?.track({ name: me.name || "ไม่ระบุชื่อ", slot: me.slot, host: me.host });
  }, [connected, me.name, me.slot, me.host]);

  /** host only: everyone shoots 4 s from now (server clock) */
  const startCountdown = async () => {
    const serverStart = Date.now() + offset.current + 4000;
    await channel.current?.send({ type: "broadcast", event: "countdown", payload: { startAt: new Date(serverStart).toISOString() } });
  };

  return { members, startAt, connected, startCountdown, clearStart: () => setStartAt(null) };
}
