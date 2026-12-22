"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

/**
 * The server's clock, estimated from a few round trips (the quickest one is the most accurate).
 * Phones are often seconds off, and a room that counts down together must not be.
 */
export function useServerClock() {
  const offset = useRef(0);
  const [ready, setReady] = useState(false);
  const now = useCallback(() => Date.now() + offset.current, []);

  useEffect(() => {
    let alive = true, synced = false, retry = 0;
    const sync = async () => {
      let best = Infinity, value = 0;
      for (let i = 0; i < 4 && alive; i++) {
        const sent = Date.now();
        const { data } = await supabase().rpc("server_now");
        const back = Date.now();
        if (data && back - sent < best) {
          best = back - sent;
          value = Date.parse(data as string) - (sent + back) / 2;
        }
      }
      // a slow round trip says little about the time: keep the earlier estimate
      if (!alive) return;
      if (best === Infinity) {
        // nobody can enter the room without the clock, so keep trying until it is known
        if (!synced) retry = window.setTimeout(again, 2000);
        return;
      }
      if (synced && best > 1000) return;
      offset.current = value;
      synced = true;
      setReady(true);
    };
    let running = false;
    const again = () => {
      if (document.hidden || running) return;
      running = true;
      window.clearTimeout(retry);
      void sync().catch(() => { if (alive && !synced) retry = window.setTimeout(again, 2000); }).finally(() => { running = false; });
    };
    again();
    // a phone that slept, or a page left open for hours, checks again
    const timer = setInterval(again, 5 * 60_000);
    document.addEventListener("visibilitychange", again);
    return () => {
      alive = false;
      clearInterval(timer);
      window.clearTimeout(retry);
      document.removeEventListener("visibilitychange", again);
    };
  }, []);

  return { now, ready };
}
