"use client";
import { useEffect } from "react";
import { currentDevice, pushState, pushSupported } from "@/lib/push";
import { supabase } from "@/lib/supabase";

/** In the root layout. Does nothing in a browser that never turned notifications on. */
export default function PushSync() {
  useEffect(() => {
    if (!pushSupported()) return;
    // the site is open, so nothing is waiting any more
    const seen = async () => {
      if (document.hidden || !(await currentDevice())) return;
      const registration = await navigator.serviceWorker.getRegistration("/");
      (await registration?.getNotifications())?.forEach((n) => n.close());
      await (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.();
    };
    const look = () => void seen().catch(() => {});
    look();
    document.addEventListener("visibilitychange", look);
    // a guest who signs in takes this device along
    let last: string | undefined;
    const { data } = supabase().auth.onAuthStateChange((event, session) => {
      const id = session?.user.id;
      if ((event !== "INITIAL_SESSION" && event !== "SIGNED_IN") || !id || id === last) return;
      last = id;
      // outside the callback: Supabase holds its lock while it runs
      setTimeout(() => void pushState().catch(() => {}), 0);
    });
    return () => {
      document.removeEventListener("visibilitychange", look);
      data.subscription.unsubscribe();
    };
  }, []);
  return null;
}
