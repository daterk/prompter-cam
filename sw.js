// Prompter Cam service worker: streams a saved take from the app's storage as a normal download,
// so Chrome saves it piece by piece from disk instead of needing the whole video in memory.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const m = u.pathname.match(/\/dl\/([^/]+)$/);
  if (!m || u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const id = decodeURIComponent(m[1]);
    if (!/^take-\d+\.(mp4|webm)$/.test(id)) return new Response('Not a take', { status: 400 });
    try {
      const dir = await self.navigator.storage.getDirectory();
      const file = await (await dir.getFileHandle(id)).getFile();
      const ext = id.split('.').pop();
      const name = (u.searchParams.get('name') || id).replace(/[\\/:*?"<>|\r\n]+/g, ' ');
      return new Response(file, {
        headers: {
          'Content-Type': ext === 'mp4' ? 'video/mp4' : 'video/webm',
          'Content-Length': String(file.size),
          'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(name),
          'Cache-Control': 'no-store'
        }
      });
    } catch (err) {
      return new Response('Take not found on this phone', { status: 404 });
    }
  })());
});
