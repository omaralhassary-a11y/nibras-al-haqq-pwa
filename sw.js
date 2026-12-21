const CACHE = "nibras-pwa-v32";
const APP_SHELL = [
  "./",
  "./index.html",
  "./landing.html",
  "./pwa.js",
  "./quran_ru_transliteration.js",
  "./adhan-replacement.mp3",
  "./manifest.json",
  "./update.json",
  "./icon-192.png",
  "./icon-512.png"
];

async function withoutSpecialArabicSounds(response) {
  const html = await response.text();
  const cleaned = html.replace(/<details class="special-arabic-sounds">[\s\S]*?<\/details>/, "");
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  return new Response(cleaned, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const request = event.request;
  const isNavigation = request.mode === "navigate";

  if (isNavigation) {
    event.respondWith(
      fetch(request).then(async response => {
        if (response.ok) {
          const clean = await withoutSpecialArabicSounds(response);
          caches.open(CACHE).then(cache => cache.put("./index.html", clean.clone()));
          return clean;
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match("./index.html");
        return cached ? withoutSpecialArabicSounds(cached) : cached;
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok && new URL(request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => {
        if (request.destination === "image") return new Response("", { status: 404 });
        return caches.match("./index.html");
      });
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow("./");
    })
  );
});
