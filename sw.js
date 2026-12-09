// AQUAMEL V-Shape Scanner — Service Worker v2.66
// v2.55: CACHE_NAME 갱신 → 옛 cache 박멸 강제
//        + index.html / sw.js / .html / data.json은 fetch cache:'reload'로 브라우저 HTTP cache 우회
// v2.60: CACHE_NAME을 register URL의 ?v= query에서 자동 추출
//        → index.html의 AQ_PWA_VERSION 한 줄만 변경하면 sw.js byte 변경 없이도 일부 브라우저는 자동 SW 갱신
//        → 모든 브라우저 호환을 위해 SW 자체 fetch handler가 항상 network-first(cache:'reload')
//          이므로 sw.js byte 변경 없어도 새 index.html이 사용자에게 도달
//
// 중요: 이 파일은 사실상 한 번 deploy되면 byte 변경 없이도 동작 가능 (network-first).
//       단 fetch 정책 자체를 바꿀 때만 sw.js를 재배포.

// v2.60: register URL ?v= query에서 version 추출 + fallback
const _swVersion = (() => {
  try {
    const m = self.location.search.match(/[?&]v=([^&]+)/);
    return m ? m[1] : '2.60-fallback';
  } catch (e) { return '2.60-fallback'; }
})();
const CACHE_NAME = 'aquamel-v' + _swVersion;
const CACHE_FILES = ['./', './index.html'];

self.addEventListener('install', (event) => {
  console.log('[SW] install', CACHE_NAME);
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CACHE_FILES).catch(()=>{}))
  );
});

self.addEventListener('activate', (event) => {
  console.log('[SW] activate', CACHE_NAME);
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => {
      console.log('[SW] 옛 cache 박멸:', k);
      return caches.delete(k);
    }));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) {
      try { c.postMessage({ type: 'AQ_SW_ACTIVATED', cache: CACHE_NAME }); } catch(e) {}
    }
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// 코어 자원 (HTML 문서, data.json, sw.js) 판정
function _isCoreFresh(url) {
  const p = url.pathname;
  if (p.endsWith('.html')) return true;
  if (p === '/' || p.endsWith('/')) return true;
  if (p.endsWith('/sw.js')) return true;
  if (p.includes('/data/data.json')) return true;
  return false;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 코어 자원은 항상 network-first + HTTP cache 우회 (옛 잔상 차단)
  if (_isCoreFresh(url)) {
    event.respondWith(
      fetch(req, { cache: 'reload' }).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone).catch(()=>{}));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(c => c || caches.match('./index.html')))
    );
    return;
  }

  // 일반 자원 (logos, css, etc): network-first + 일반 cache 정책
  event.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, clone).catch(()=>{}));
      }
      return res;
    }).catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});

// v2.61 (2026-12-09 · 앱 v10.65): 앱 푸시 알림 — 서버(jobs/webpush.py)가 보낸 알림을 앱이 닫혀 있어도 띄움
//   내용: { title, body, url, tag, t } · 누르면 열려 있는 앱 창으로 가고, 없으면 앱을 새로 엶
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { try { d = { body: event.data ? event.data.text() : '' }; } catch (_) {} }
  // v2.62: 앱 이름은 알림 머리에 이미 나오므로 제목 앞 'AQUAMEL'은 뺌(제목이 잘리지 않게) · 오른쪽 큰 그림(icon)은 왼쪽 앱 아이콘과 겹쳐 뺌
  //        · 상태 표시줄 작은 아이콘(badge)은 안드로이드가 모양(투명도)만 쓰므로 흰 낙타 실루엣 badge-96.png(그냥 앱 아이콘이면 흰 동그라미로 보임)
  const title = String(d.title || '').replace(/^(\S*\s*)AQUAMEL\s+/, '$1').trim() || 'AQUAMEL';
  const opt = {
    body: d.body || '',
    badge: './badge-96.png',
    data: { url: d.url || './', tag: d.tag || '' },
    timestamp: d.t ? d.t * 1000 : Date.now(),
  };
  if (d.tag) { opt.tag = d.tag; opt.renotify = true; }
  // v2.64 (서버 #355 · 본부장 12/09): 종목이 있는 푸시는 받은 글의 icon(종목 로고 · 같은 사이트 /logos/…)을 오른쪽 큰 그림으로 — 파일이 없으면(404) 넣지 않음 · 종목 없는 푸시는 그대로(icon 없음)
  event.waitUntil((async () => {
    let icon = '';
    try { const u = new URL(String(d.icon || ''), self.registration.scope); if (d.icon && u.origin === self.location.origin && /\/logos\//.test(u.pathname)) icon = u.href; } catch (e) {}
    if (icon) { try { const r = await fetch(icon, { method: 'HEAD', cache: 'force-cache' }); if (!r.ok) icon = ''; } catch (e) { icon = ''; } }
    if (icon) opt.icon = icon;
    return self.registration.showNotification(title, opt);
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const nd = event.notification.data || {}; let tu = nd.url || './';
  const og = /^og(\d+)$/.exec(String(nd.tag || '')); if (og && !/aqgo=|[?&]orig=/.test(tu)) tu = './?orig=' + og[1];   // v2.65: 원문 알림(tag og<id>)은 원문 보기 화면으로
  const target = new URL(tu, self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) { try { c.postMessage({ type: 'AQ_OPEN', url: target }); return await c.focus(); } catch (e) {} }   // v2.63: 열려 있는 앱이면 그 화면(종목 · 급등락 원인)으로 옮겨 가게
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});

// 브라우저가 구독을 바꾸면(만료 · 갱신) 다음에 앱을 열 때 앱이 서버에 다시 맡김(aqPushRow) — 여기서는 로그인 열쇠가 없어 서버에 못 알림
