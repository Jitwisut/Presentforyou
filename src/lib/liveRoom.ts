"use client";
// A live room for two over Supabase Realtime. The one who opened it has seat 0 and gives seat 1 to one other person;
// anybody else is told the room is full. Both phones keep the whole state and send it whole, so a phone that slept
// (sharing the link and answering a call both do that) catches up with the next message.
import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";

/** `id` is one tab, `who` one browser: the same person after closing and reopening the page */
export interface LiveMe { id: string; who: string; joined: number; host: boolean }
interface Person extends LiveMe { guest: string | null }

/** how long a guest may be gone before somebody else waiting gets the seat */
const GRACE = 8000;
const HEARTBEAT = 4000;
/** a finger dragging something changes the state on every frame: the first change goes at once, the rest at this pace */
const PACE = 150;
/** channel() hands back the old channel while it is still leaving, so the next visit waits for it */
let leaving: Promise<unknown> = Promise.resolve();

/** `pack` builds what is sent, knowing who is in the other seat. Keep it stable: a new one means there is something new to send. */
export function useLiveRoom({ topic, me, pack, onState }: { topic: string; me: LiveMe; pack: (seat: 0 | 1, partner: string | null) => unknown; onState: (raw: unknown) => void }) {
  const [connected, setConnected] = useState(false);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [seat, setSeat] = useState<0 | 1 | null>(null);
  const [full, setFull] = useState(false);
  const channel = useRef<RealtimeChannel | null>(null);
  const owner = people?.find((p) => p.host);
  const partner = (seat === 0 ? people?.find((p) => p.id === owner?.guest) : seat === 1 ? owner : null)?.who ?? null;
  const latest = useRef({ pack, onState, seat, partner });
  useEffect(() => { latest.current = { pack, onState, seat, partner }; }, [pack, onState, seat, partner]);

  const [say] = useState(() => (need: boolean) => {
    const ch = channel.current;
    const { pack, seat, partner } = latest.current;
    if (ch?.state !== "joined" || seat === null) return;
    void ch.send({ type: "broadcast", event: "state", payload: { state: pack(seat, partner), need } });
  });

  const { id, who, joined, host } = me;
  useEffect(() => {
    let alive = true, ch: RealtimeChannel | null = null, guest: string | null = null, grace = 0;
    const track = () => void ch?.track({ who, joined, host, guest });

    const seats = () => {
      if (!alive || !ch) return;
      const found = Object.entries(ch.presenceState<Omit<Person, "id">>())
        .map(([key, v]) => ({ id: key, who: String(v[0]?.who ?? ""), joined: Number(v[0]?.joined) || 0, host: v[0]?.host === true, guest: v[0]?.guest ?? null }))
        .sort((a, b) => a.joined - b.joined);
      if (!found.some((p) => p.id === id)) return; // our own arrival has not come back yet
      setPeople(found);
      // a second tab of the opener also says it is the host: the first one keeps the seat
      const owner = found.find((p) => p.host);
      if (owner?.id === id) {
        setSeat(0);
        setFull(false);
        const others = found.filter((p) => p.id !== id);
        window.clearTimeout(grace);
        if (others.some((p) => p.id === guest) || !others.length) return;
        const give = () => {
          guest = others[0].id;
          track();
        };
        if (guest) grace = window.setTimeout(give, GRACE);
        else give();
      } else if (owner) {
        setSeat(owner.guest === id ? 1 : null);
        setFull(!!owner.guest && owner.guest !== id);
      }
      // with the opener away, everybody keeps the seat they had
    };

    void leaving.then(() => {
      if (!alive) return;
      ch = supabase().channel(topic, { config: { presence: { key: id }, broadcast: { self: false } } });
      channel.current = ch;
      ch.on("presence", { event: "sync" }, seats);
      ch.on("broadcast", { event: "state" }, ({ payload }) => {
        // people waiting outside are in the channel too: the game is none of their business
        if (!alive || latest.current.seat === null) return;
        latest.current.onState(payload?.state);
        if (payload?.need) say(false);
      });
      // called again after every reconnect
      ch.subscribe((status) => {
        if (!alive) return;
        setConnected(status === "SUBSCRIBED");
        if (status !== "SUBSCRIBED") return;
        track();
        say(true);
      });
    });

    const wake = () => {
      if (document.hidden) return;
      const socket = supabase().realtime;
      if (!socket.isConnected()) socket.connect();
      else say(true);
    };
    const beat = window.setInterval(() => say(false), HEARTBEAT);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      alive = false;
      window.clearInterval(beat);
      window.clearTimeout(grace);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      channel.current = null;
      if (ch) leaving = supabase().removeChannel(ch).catch(() => {});
    };
  }, [topic, id, who, joined, host, say]);

  // tell the other phone about every change, and ask for its copy when it (or our seat) appears
  const next = useRef({ at: 0, timer: 0 });
  useEffect(() => {
    const n = next.current;
    if (n.timer) return; // it will send whatever is newest by then
    const send = () => { n.timer = 0; n.at = Date.now() + PACE; say(false); };
    const wait = n.at - Date.now();
    if (wait <= 0 || wait > PACE) send();
    else n.timer = window.setTimeout(send, wait);
  }, [pack, say]);
  useEffect(() => { const n = next.current; return () => { window.clearTimeout(n.timer); n.timer = 0; }; }, []);
  useEffect(() => say(true), [seat, people, say]);

  return { connected, seat, full, partner, ownerHere: !!owner, entered: people !== null };
}
