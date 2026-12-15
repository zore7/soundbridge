/* Offline cache. Bump CACHE when anything in PRECACHE changes. */
var CACHE = 'soundbridge-2026-12-15-ui-v7';
var PRECACHE = [
  './',
  'index.html',
  '404.html',
  'favicon.svg',
  'manifest.webmanifest',
  'css/variables.css',
  'css/style.css',
  'css/video-call.css',
  'css/phrases.css',
  'css/board.css',
  'css/scenes.css',
  'css/ui-v7.css',
  'js/settings.js',
  'js/app.js',
  'js/ui-v7.js',
  'js/phrases.js',
  'js/guides.js',
  'js/speech-recognition.js',
  'js/video-call.js',
  'js/phrase-board.js',
  'js/emergency-page.js',
  'pages/communicate.html',
  'pages/tasks.html',
  'pages/support.html',
  'pages/for-others.html',
  'pages/settings.html',
  'pages/medical.html',
  'pages/government.html',
  'pages/employment.html',
  'pages/education.html',
  'pages/video-call.html',
  'pages/phrases.html',
  'pages/emergency.html',
  'pages/expressions.html',
  'pages/scenarios.html',
  'pages/policy.html',
  'pages/preference-card.html'
];
var FONTS = ['fonts/jakarta-400.woff2', 'fonts/jakarta-500.woff2'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return cache.addAll(PRECACHE).then(function () {
          /* Fonts are optional: a missing file must not block the install. */
          return Promise.all(FONTS.map(function (url) {
            return cache.add(url).catch(function () {});
          }));
        });
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE) return caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return; /* never touch third-party requests */

  /* Pages: network first, so an update is seen on the next visit, and the last
     good copy is served when the connection is gone. */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
          return response;
        })
        .catch(function () {
          return caches.match(request).then(function (hit) { return hit || caches.match('index.html'); });
        })
    );
    return;
  }

  /* Static assets: cache first, refresh in the background. */
  event.respondWith(
    caches.match(request).then(function (hit) {
      var network = fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
