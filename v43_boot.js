/* Keep the error screen usable even if the full game cannot initialize. */
(function () {
  'use strict';
  if (!Array.prototype.at) {
    Object.defineProperty(Array.prototype, 'at', { configurable: true, writable: true, value: function (index) {
      var n = Math.trunc(Number(index)) || 0;
      if (n < 0) n += this.length;
      return n < 0 || n >= this.length ? undefined : this[n];
    } });
  }
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function () {
      var fragment = document.createDocumentFragment();
      for (var i = 0; i < arguments.length; i++) {
        var child = arguments[i];
        fragment.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
      }
      while (this.firstChild) this.removeChild(this.firstChild);
      this.appendChild(fragment);
    };
  }

  var ready = false;
  function report(title, detail) {
    var overlay = document.getElementById('webgl-error-overlay');
    var loader = document.getElementById('webgl-loading-overlay');
    var message = document.getElementById('webgl-error-message');
    if (!overlay || !loader || !message) return;
    message.textContent = title + ' · ' + detail;
    loader.classList.add('hidden');
    overlay.classList.remove('hidden');
    overlay.classList.add('flex');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var retry = document.getElementById('btn-webgl-retry');
    var safe = document.getElementById('btn-webgl-safemode');
    if (retry) retry.addEventListener('click', function () { location.reload(); });
    if (safe) safe.addEventListener('click', function () {
      var url = new URL(location.href);
      url.searchParams.set('safe', '1');
      location.replace(url.href);
    });
    window.addEventListener('load', function () {
      if (!ready && typeof window.showV29StartupError !== 'function') {
        report('Không nạp được mã trò chơi', 'Mở bằng Safari hoặc Chrome đã cập nhật và kiểm tra bộ file web trên máy chủ.');
      }
    });
  });
  window.addEventListener('error', function (event) {
    if (!ready && event.target && event.target.tagName === 'SCRIPT') {
      report('Thiếu file trò chơi', 'Kiểm tra đường dẫn các file JavaScript trong bản GitHub Pages.');
    }
    if (!ready && event.error) report('Mã trò chơi dừng khi khởi động', String(event.error.message || event.error));
  }, true);

  function mobileGpu() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
      (/Macintosh/i.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
  }

  function rendererFor(mobile, safe) {
    var modes = safe ? ['webgl', 'webgl2'] : ['webgl2', 'webgl'];
    var lastError;
    for (var i = 0; i < modes.length; i++) {
      var conservative = safe || i > 0;
      var canvas = document.createElement('canvas');
      var options = {
        alpha: false, depth: true, stencil: false, preserveDrawingBuffer: false,
        antialias: !mobile && !conservative, powerPreference: 'default',
        failIfMajorPerformanceCaveat: false
      };
      var context;
      try {
        context = canvas.getContext(modes[i], options);
        if (!context) continue;
        return {
          renderer: new THREE.WebGLRenderer(Object.assign({}, options, {
            canvas: canvas, context: context, precision: conservative ? 'mediump' : 'highp'
          })),
          tier: conservative ? 'tier2_safe' : 'tier1', profile: modes[i]
        };
      } catch (error) {
        lastError = error;
        var release = context && context.getExtension('WEBGL_lose_context');
        if (release) release.loseContext();
      }
    }
    throw lastError || new Error('WebGL 1 / WebGL 2 không khả dụng');
  }

  window.V43Boot = {
    report: report,
    ready: function () { ready = true; },
    mobileGpu: mobileGpu,
    rendererFor: rendererFor
  };
})();
