/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-3944e9ad'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "3efbcea098977236c8e0a05d4bff7c96"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b82a61735a63dcbd2d0e62200091367e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "cfa622fcfbf8156f20bb9aa517ad2365"
  }, {
    "url": "nidhaa-app-icon.jpg",
    "revision": "47937ea1f41791336bdddb8e828b8c94"
  }, {
    "url": "index.html",
    "revision": "52e1638e53d5ca1f63841d80641c4914"
  }, {
    "url": "favicon.ico",
    "revision": "dbf91bb6a0592f51403ad64f78136b31"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2841db46b1d92c612677692d83eb81a0"
  }, {
    "url": "src/assets/images/nidhaa_logo_solar_orbit_1796623828147.jpg",
    "revision": "6b2a8827d787f4258496a0cce1aeeb67"
  }, {
    "url": "src/assets/images/nidhaa_logo_minimal_monogram_1796623830664.jpg",
    "revision": "a1d7ccc9a41429d259863dcd48056595"
  }, {
    "url": "src/assets/images/nidhaa_logo_clock_crescent_1796623827590.jpg",
    "revision": "040ab1b9c8ca50699b155b7115c26790"
  }, {
    "url": "src/assets/images/nidhaa_logo_arch_timepiece_1796623830635.jpg",
    "revision": "22eee16fed5a6e4decd44f284d66dff5"
  }, {
    "url": "src/assets/images/nidhaa_app_icon_1796625259060.jpg",
    "revision": "47937ea1f41791336bdddb8e828b8c94"
  }, {
    "url": "src/assets/images/mosque_night_courtyard_1796621401315.jpg",
    "revision": "ba1160baa63374066eec8518c3bb4ccc"
  }, {
    "url": "src/assets/images/mosque_dawn_courtyard_1796621400079.jpg",
    "revision": "2b691fb30111654cf42310de1d084924"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-BNvYg5uS.js",
    "revision": null
  }, {
    "url": "assets/web-B9G1WHW2.js",
    "revision": null
  }, {
    "url": "assets/nidhaa_app_icon_1796625259060-RkytRdT_.jpg",
    "revision": null
  }, {
    "url": "assets/index-CykAb500.css",
    "revision": null
  }, {
    "url": "assets/index-Cvgjf83o.js",
    "revision": null
  }, {
    "url": "assets/aistudio/IMG_7977_03c283e5.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "2841db46b1d92c612677692d83eb81a0"
  }, {
    "url": "favicon.ico",
    "revision": "dbf91bb6a0592f51403ad64f78136b31"
  }, {
    "url": "pwa-192x192.png",
    "revision": "cfa622fcfbf8156f20bb9aa517ad2365"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b82a61735a63dcbd2d0e62200091367e"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "3efbcea098977236c8e0a05d4bff7c96"
  }, {
    "url": "robots.txt",
    "revision": "c705e80aec228cdbe7a3b7fd28e1ef08"
  }, {
    "url": "sitemap.xml",
    "revision": "b96a2170092f52a9217b94654f9fbe21"
  }, {
    "url": "manifest.webmanifest",
    "revision": "5da9cabf9431a7138998f6aa3bf9b8f1"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/\/assets\/aistudio\/.*\.mp3$/i, new workbox.CacheFirst({
    "cacheName": "nidhaa-adhan-audio-cache",
    plugins: [new workbox.RangeRequestsPlugin(), new workbox.ExpirationPlugin({
      maxEntries: 16,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200, 206]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/api\.open-meteo\.com\/.*/i, new workbox.NetworkFirst({
    "cacheName": "nidhaa-sky-cache",
    "networkTimeoutSeconds": 3,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 8,
      maxAgeSeconds: 1800
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
