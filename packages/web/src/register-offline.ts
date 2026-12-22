import { registerHere, route } from './offline';

/** The hosted game alone registers. Pinned copies keep using the build they were given. */
async function register() {
  if (!registerHere(location, isSecureContext) || !('serviceWorker' in navigator) || !('DecompressionStream' in window)) return;
  const sw = navigator.serviceWorker;
  // The first document can start requests before the worker claims it. Replay only those real
  // requests from the browser's immutable HTTP cache, including any that finish after the claim.
  if (!sw.controller && 'PerformanceObserver' in window) sw.addEventListener('controllerchange', () => {
    const claimed = performance.now();
    const seen = new Set<string>();
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
        if (entry.startTime >= claimed || seen.has(entry.name) || (entry.responseStatus && entry.responseStatus !== 200) ||
          !route({ url: entry.name, method: 'GET', mode: 'no-cors' }, location.origin)) continue;
        seen.add(entry.name);
        void fetch(entry.name, { cache: 'force-cache' }).catch(() => {});
      }
    });
    observer.observe({ type: 'resource', buffered: true });
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }, { once: true });
  await sw.register('/sw.js');
}
void register().catch(() => { /* Offline play is optional. */ });
