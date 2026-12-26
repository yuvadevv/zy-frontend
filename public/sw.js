// BLINTZY PWA & Push Notification Service Worker
// Combines PWA caching with Firebase Cloud Messaging / Web Push delivery

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ---------------------------------------------------------------------------
// Fast-start caching (conservative on purpose)
//  - /_next/static/*  : content-hashed & immutable  -> cache-first (instant repeat launches)
//  - icons / images / fonts : stale-while-revalidate
//  - everything else (HTML, API calls, auth) : NOT intercepted -> normal network behaviour, never stale
// ---------------------------------------------------------------------------
const STATIC_CACHE = 'blintzy-static-v3';

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('blintzy-static-') && k !== STATIC_CACHE).map((k) => caches.delete(k)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // In local dev, Next.js /_next/static/* chunks are not content-hashed; never cache them or hydration mismatches occur.
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;

  const isImmutableAsset = url.pathname.startsWith('/_next/static/');
  const isMedia = /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname) && !url.pathname.startsWith('/api/');
  if (!isImmutableAsset && !isMedia) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      if (isImmutableAsset && cached) return cached;
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

// Push Notification Delivery Listener (Background & Foreground)
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { notification: { title: 'BLINTZY Update', body: event.data.text() } };
    }
  }

  const notification = data.notification || data;
  const title = notification.title || 'BLINTZY Campus Update';
  const targetUrl = data.data?.url || data.data?.click_action || notification.click_action || '/app';

  const options = {
    body: notification.body || notification.message || 'You have a new update from BLINTZY.',
    icon: notification.icon || '/icons/icon-192x192.png',
    badge: notification.badge || '/icons/badge-72x72.png',
    image: notification.image || notification.imageUrl || undefined,
    data: {
      url: targetUrl,
      ...data.data
    },
    vibrate: [200, 100, 200],
    tag: notification.tag || data.data?.tag || (data.data?.orderId ? `order_${data.data.orderId}` : undefined) || `blintzy_${Date.now()}`,
    renotify: true
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Push Notification Click Action & Smart Window Routing
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/app';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // 1. If an existing app window is open, navigate and focus it
      for (const client of clientList) {
        if (client.url && client.url.includes(self.location.origin) && 'focus' in client) {
          if ('navigate' in client) {
            client.navigate(targetUrl);
          }
          return client.focus();
        }
      }
      // 2. Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
