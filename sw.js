var CACHE_NAME = "love-pixel-cache-v34";
var STATIC_ASSETS = [
  "./",
  "./index.html",
  "./christmas.html",
  "./newyear.html",
  "./report2026.html",
  "./report2026.css",
  "./assets/yearbook-envelope.svg",
  "./assets/yearbook-icons.svg",
  "./christmas-bgm.mp3",
  "./style.css",
  "./apple-hig.css",
  "./xmas-ritual.css",
  "./config.js",
  "./app.js",
  "./advent.js",
  "./xmas-ritual.js",
  "./manifest.json",
  "./icon-192.svg",
  "./assets/hero-backdrop.webp",
  "./assets/story-banner.webp",
  "./assets/xmas-sky-bg.webp",
  "./assets/xmas-pet-postcard.webp"
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (ev) {
  var req = ev.request;
  if (!req || req.method !== "GET") return;
  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") === 0) {
    ev.respondWith(fetch(req));
    return;
  }
  ev.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          var clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, clone);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match("./index.html");
        });
      })
  );
});
