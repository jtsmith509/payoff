/* global self, caches */
// Emergency replacement for /sw.js only. Never include it in a normal build.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  try {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name === 'payoff-art' || name.startsWith('payoff-page-'))
      .map(name => caches.delete(name)));
  } finally {
    await self.registration.unregister();
  }
})()));
