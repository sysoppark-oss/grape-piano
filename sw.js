/* 포도알 피아노 · 오프라인 서비스 워커
   - 앱 껍데기(HTML·JS·CSS·manifest·아이콘): 네트워크 우선. 받으면 새것을 저장해 두고, 전화가 없거나 끊기면 저장해 둔 것을 쓴다
   - 소리(voice/*.mp3, piano/*.mp3): 처음 받을 때 저장해 두고, 다음부터는 저장한 것을 먼저 쓴다(오프라인 재생·빠른 첫 소리)
   앱을 고쳐 배포하면 VER을 올린다. 새 워커가 곧바로 자리를 잡아 갱신이 바로 반영된다 */
const VER = '1.1.0';
const CACHE = `podoal-piano-${VER}`;
const SHELL = [
  './', 'index.html', 'app.css', 'app.js', 'audio.js', 'lessons.js', 'theory.js', 'teacher.js', 'songs.js', 'voice.js', 'write.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
// 같은 사이트의 소리 파일만 따로 다룬다. files.github.io 등 다른 곳의 요청은 건드리지 않는다
const isMedia = path => /\/piano\/[^/]+\.mp3$/.test(path) || /\/voice\/[^/]+\.mp3$/.test(path);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('podoal-piano-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isMedia(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone()).catch(() => {});
      return res;
    })().catch(() => new Response('', { status: 503, statusText: 'offline' })));
    return;
  }

  // 앱 껍데기: 네트워크 우선(HTTP 캐시는 건너뛰고 새것을 확인), 실패하면 저장해 둔 것
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res && res.ok && res.type === 'basic') c.put(req, res.clone()).catch(() => {});
      return res;
    } catch {
      const hit = (await c.match(req)) || (req.mode === 'navigate' ? await c.match('index.html') : null);
      if (hit) return hit;
      return new Response('', { status: 503, statusText: 'offline' });
    }
  })());
});
