// Notifications only. It keeps no pages and answers no requests, so the site always comes fresh from the network.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** The red number on the icon: how many notifications are still waiting. */
async function count() {
  const waiting = await self.registration.getNotifications();
  if (waiting.length) await self.navigator.setAppBadge?.(waiting.length);
  else await self.navigator.clearAppBadge?.();
}

self.addEventListener("push", (event) => {
  let m = {};
  try { m = event.data.json(); } catch { /* the phone still has to show something */ }
  event.waitUntil((async () => {
    await self.registration.showNotification(m.title || "presentmellow", { body: m.body || "มีอะไรใหม่ แตะเพื่อดู", tag: m.tag, icon: "/app-icon-192.png", data: { url: m.url || "/my" } });
    await count().catch(() => {});
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/my", self.location.origin);
  event.waitUntil((async () => {
    await count().catch(() => {});
    if (url.origin !== self.location.origin) return;
    const open = await self.clients.matchAll({ type: "window" });
    // a window on another page may hold a gift that is being made, so it is left alone
    const same = open.find((c) => new URL(c.url).pathname === url.pathname);
    if (!same) return self.clients.openWindow(url.href);
    if (url.pathname === "/my") await same.navigate(url.href).catch(() => {}); // the list is read once per visit
    await same.focus();
  })());
});
