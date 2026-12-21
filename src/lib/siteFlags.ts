"use client";

import { useEffect, useState } from "react";

// One request per page load, shared by the banner and every package picker on the page.
let request: Promise<boolean> | null = null;
let known: boolean | null = null;

function loadFreeMode() {
  request ??= fetch("/api/site")
    .then((r) => (r.ok ? r.json() : { free: false }))
    .then((d: { free?: unknown }) => (known = d.free === true))
    .catch(() => (known = false));
  return request;
}

/** Whether the admin's free mode is on (Lover and Forever for 0 baht). False until known and on any error. */
export function useFreeMode() {
  const [free, setFree] = useState(known ?? false);
  useEffect(() => {
    let alive = true;
    loadFreeMode().then((v) => alive && setFree(v));
    return () => {
      alive = false;
    };
  }, []);
  return free;
}
