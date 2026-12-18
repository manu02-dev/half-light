/* HALF-LIGHT PWA glue: registers the service worker and shows a quiet
 * "update ready" toast when a new version is waiting. Never blocks play.
 */
(function () {
  'use strict';

  var STYLE_ID = 'pwa-update-style';
  var TOAST_ID = 'pwa-update-toast';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '#' + TOAST_ID + '{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:120;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;border-radius:999px;background:rgba(14,12,32,.94);color:#f6ead6;font:500 13px/1.2 "Outfit","Segoe UI",Arial,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,210,122,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);max-width:calc(100vw - 24px);animation:pwaToastIn .28s ease both}' +
      '@keyframes pwaToastIn{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}' +
      '#' + TOAST_ID + ' button{font:600 11px/1 "Cinzel",Georgia,serif;letter-spacing:.08em;text-transform:uppercase;border:0;cursor:pointer;border-radius:999px;padding:8px 14px;color:#2a1707;background:linear-gradient(135deg,#ffeec4,#ffc86f 48%,#f08b45);white-space:nowrap}' +
      '#' + TOAST_ID + ' button.pwa-later{background:transparent;color:#b9b2c8;padding:8px 6px;box-shadow:none}' +
      '#' + TOAST_ID + ' button:focus-visible{outline:2px solid #ffd27a;outline-offset:2px}' +
      '@media (prefers-reduced-motion:reduce){#' + TOAST_ID + '{animation:none}}';
    (document.head || document.documentElement).appendChild(style);
  }

  function hideToast() {
    var el = document.getElementById(TOAST_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showUpdateToast(waitingWorker) {
    if (!waitingWorker || document.getElementById(TOAST_ID)) return;
    injectStyle();
    var toast = document.createElement('div');
    toast.id = TOAST_ID;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    var label = document.createElement('span');
    label.textContent = 'A new version of Half-Light is ready.';

    var reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = 'Reload';
    reload.addEventListener('click', function () {
      var reloaded = false;
      function doReload() {
        if (reloaded) return;
        reloaded = true;
        window.location.reload();
      }
      try {
        navigator.serviceWorker.addEventListener('controllerchange', doReload, { once: true });
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      } catch (err) {
        doReload();
      }
      // Safety net if controllerchange never fires.
      window.setTimeout(doReload, 1800);
    });

    var later = document.createElement('button');
    later.type = 'button';
    later.className = 'pwa-later';
    later.textContent = 'Later';
    later.setAttribute('aria-label', 'Dismiss update notice');
    later.addEventListener('click', hideToast);

    toast.appendChild(label);
    toast.appendChild(reload);
    toast.appendChild(later);
    document.body.appendChild(toast);
  }

  function register() {
    if (!('serviceWorker' in navigator)) return;
    var host = window.location.hostname;
    var allowed =
      window.location.protocol === 'https:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]';
    if (!allowed) return;

    function start() {
      navigator.serviceWorker
        .register('sw.js', { scope: './' })
        .then(function (reg) {
          if (reg.waiting && navigator.serviceWorker.controller) {
            showUpdateToast(reg.waiting);
          }
          reg.addEventListener('updatefound', function () {
            var installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', function () {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdateToast(reg.waiting || installing);
              }
            });
          });
        })
        .catch(function () {
          /* Offline support is optional; never break the game. */
        });
    }

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  }

  try {
    register();
  } catch (err) {
    /* ignore */
  }
})();
