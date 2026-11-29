/* Service worker: shows phone / desktop push notifications even when the app is closed. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "New notification", body: event.data ? event.data.text() : "" };
  }
  const urgent = !!data.urgent;
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || "CU Meetings", {
        body: data.body || "",
        icon: "/icon-192.png",
        badge: "/badge-96.png",
        // Every alert gets a tag and renotify, so even a repeat rings and vibrates again
        tag: data.tag || `n-${Date.now()}`,
        renotify: true,
        silent: false, // use the phone's notification sound
        requireInteraction: urgent, // urgent calls stay on screen until tapped
        vibrate: urgent ? [500, 200, 500, 200, 500, 200, 500] : [250, 100, 250],
        data: { url: data.url || "/" },
      }),
      // If the portal is open, tell it so it plays its own chime (phones often stay quiet for the app on screen)
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: "push", urgent }))),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && "focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
