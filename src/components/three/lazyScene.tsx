"use client";
import { createElement, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";

/**
 * A 3D scene whose code loads after first paint; until then `waiting` keeps the page alive.
 * Not next/dynamic: React holds a Suspense fallback on screen for at least 300 ms, even when the code is already here.
 * `preload` fetches the code ahead of time and is safe to call again after a failed download.
 */
export function lazyScene<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, waiting: ReactNode) {
  let scene: ComponentType<P> | null = null;
  let loading: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const subscribe = (done: () => void) => {
    listeners.add(done);
    return () => void listeners.delete(done);
  };
  const fetchCode = () => (loading ??= load().then((module) => {
    scene = module.default;
    listeners.forEach((done) => done());
  }).catch((error) => {
    loading = null;
    throw error;
  }));

  function Scene(props: P) {
    const here = useSyncExternalStore(subscribe, () => !!scene, () => false);
    const [failed, setFailed] = useState<unknown>(null);
    useEffect(() => {
      if (!scene) fetchCode().catch(fetchCode).catch(setFailed);
    }, []);
    if (failed) throw failed; // the page's error screen offers a retry
    return here && scene ? createElement(scene, props) : waiting;
  }
  return { Scene, preload: () => void fetchCode().catch(() => {}) };
}
