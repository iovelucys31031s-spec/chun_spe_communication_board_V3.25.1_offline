const CACHE_NAME = 'aac-board-v3.25.1'; // 強制更新快取版本號

const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  // 注音單音音檔（選用）。同時嘗試 wav 與 mp3，缺檔會自動略過，不影響其他功能。
  './audio/b.wav', './audio/p.wav', './audio/m.wav', './audio/f.wav', './audio/d.wav', './audio/t.wav',
  './audio/n.wav', './audio/l.wav', './audio/g.wav', './audio/k.wav', './audio/h.wav', './audio/j.wav',
  './audio/q.wav', './audio/x.wav', './audio/zh.wav', './audio/ch.wav', './audio/sh.wav', './audio/r.wav',
  './audio/z.wav', './audio/c.wav', './audio/s.wav', './audio/i.wav', './audio/u.wav', './audio/v.wav',
  './audio/a.wav', './audio/o.wav', './audio/e.wav', './audio/eh.wav', './audio/ai.wav', './audio/ei.wav',
  './audio/ao.wav', './audio/ou.wav', './audio/an.wav', './audio/en.wav', './audio/ang.wav', './audio/eng.wav',
  './audio/er.wav',
  './audio/b.mp3', './audio/p.mp3', './audio/m.mp3', './audio/f.mp3', './audio/d.mp3', './audio/t.mp3',
  './audio/n.mp3', './audio/l.mp3', './audio/g.mp3', './audio/k.mp3', './audio/h.mp3', './audio/j.mp3',
  './audio/q.mp3', './audio/x.mp3', './audio/zh.mp3', './audio/ch.mp3', './audio/sh.mp3', './audio/r.mp3',
  './audio/z.mp3', './audio/c.mp3', './audio/s.mp3', './audio/i.mp3', './audio/u.mp3', './audio/v.mp3',
  './audio/a.mp3', './audio/o.mp3', './audio/e.mp3', './audio/eh.mp3', './audio/ai.mp3', './audio/ei.mp3',
  './audio/ao.mp3', './audio/ou.mp3', './audio/an.mp3', './audio/en.mp3', './audio/ang.mp3', './audio/eng.mp3',
  './audio/er.mp3',
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/react@18.2.0/umd/react.production.min.js',
  'https://cdn.jsdelivr.net/npm/react-dom@18.2.0/umd/react-dom.production.min.js',
  'https://cdn.jsdelivr.net/npm/@babel/standalone@7.23.6/babel.min.js'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      let done = 0;
      const total = urlsToCache.length;

      // 把下載進度即時回報給網頁，讓「準備就緒」是真的準備好才出現
      const notify = async (type) => {
        try {
          const cs = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
          cs.forEach(c => c.postMessage({ type, done, total }));
        } catch (e) { /* 忽略 */ }
      };

      await notify('cache-start');
      await Promise.all(urlsToCache.map(url =>
        fetch(url)
          .then(response => {
            if (response.ok || response.type === 'opaque') return cache.put(url, response);
          })
          .catch(err => console.log('快取失敗的檔案:', url, err))
          .then(() => { done++; notify('cache-progress'); })
      ));
      await notify('cache-done');
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('清除舊快取:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      // 如果快取裡有，就回傳快取
      if (response) return response;
      
      // 如果沒有，就透過網路抓取
      return fetch(event.request).then(netRes => {
        return caches.open(CACHE_NAME).then(cache => {
          // 只快取「成功」的 HTTP 回應。
          // 若把 404 也快取起來，日後補放音檔上去會一直讀到舊的失敗結果。
          if (event.request.url.startsWith('http') && netRes && netRes.ok) {
             cache.put(event.request, netRes.clone());
          }
          return netRes;
        });
      });
    }).catch(() => {
        // 離線且抓不到檔案時的防護機制
        console.log('離線狀態，無法載入資源:', event.request.url);
    })
  );
});