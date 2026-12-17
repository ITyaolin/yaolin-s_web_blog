"use strict";

/* ============================================================
 * 轻量 PJAX 无刷新切页
 * - 切页时只替换 #pjax-container 内部内容
 * - 音乐播放器 <audio> 与 Live2D 看板娘常驻 DOM，切歌/切页零中断
 * - 统一管理 <base href> 站点根路径，解决 posts/ 子目录相对路径问题
 * ============================================================ */

(function () {
  if (location.protocol === "file:") return;
  if (!window.history || !window.history.pushState || !window.DOMParser) return;

  /* 启动时锁定站点根目录（posts/p-*.html 已带 <base href="../">，根页面用当前目录） */
  var existingBase = document.querySelector("base[href]");
  var SITE_ROOT = existingBase ? document.baseURI : new URL("./", location.href).href;
  if (!existingBase) {
    var baseEl = document.createElement("base");
    baseEl.href = SITE_ROOT;
    document.head.insertBefore(baseEl, document.head.firstChild);
  } else {
    existingBase.href = SITE_ROOT;
  }

  var container = document.getElementById("pjax-container");
  if (!container) return;

  var navToken = 0;

  function normalizePath(u) {
    var p = u.pathname;
    if (p.endsWith("/index.html")) p = p.slice(0, -10) || "/";
    if (p === "") p = "/";
    return p;
  }

  function sameDocument(a, b) {
    return a.origin === b.origin && normalizePath(a) === normalizePath(b) && a.search === b.search;
  }

  function updateNavActive(targetUrl) {
    var curPath = normalizePath(targetUrl);
    document.querySelectorAll(".site-nav a").forEach(function (a) {
      try {
        var u = new URL(a.href, SITE_ROOT);
        var p = normalizePath(u);
        var active = p === curPath || (p === "/" && curPath.indexOf("/posts/") === 0);
        a.classList.toggle("active", active);
      } catch (e) {}
    });
  }

  function scrollToHash(hash) {
    if (!hash || hash === "#") return false;
    var id = decodeURIComponent(hash.slice(1));
    var target = document.getElementById(id);
    if (!target) return false;
    target.scrollIntoView({ behavior: "smooth" });
    return true;
  }

  function reinitPage() {
    if (typeof window.__yaolinInitPage === "function") window.__yaolinInitPage();
    if (typeof window.__yaolinInitClock === "function") window.__yaolinInitClock();
    if (typeof window.__yaolinInitOmikuji === "function") window.__yaolinInitOmikuji();
    if (typeof window.__yaolinRefreshEffects === "function") window.__yaolinRefreshEffects();
    if (typeof window.__yaolinSyncMusicUI === "function") window.__yaolinSyncMusicUI();
  }

  async function navigate(href, opts) {
    opts = opts || {};
    var targetUrl;
    try {
      targetUrl = new URL(href, SITE_ROOT);
    } catch (e) {
      return false;
    }

    if (targetUrl.origin !== location.origin) return false;
    if (/\.xml$/i.test(targetUrl.pathname)) return false;

    /* 站内锚点跳转（同一文档内） */
    var curUrl = new URL(location.href);
    if (sameDocument(targetUrl, curUrl)) {
      if (targetUrl.hash) {
        if (opts.push !== false) history.pushState({ pjax: true }, "", targetUrl.href);
        scrollToHash(targetUrl.hash);
        return true;
      }
      if (opts.push !== false) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return true;
      }
    }

    var myToken = ++navToken;
    container.classList.add("is-loading");

    try {
      var res = await fetch(targetUrl.href, { headers: { "X-PJAX": "1" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var html = await res.text();
      if (myToken !== navToken) return true;

      var doc = new DOMParser().parseFromString(html, "text/html");
      var nextBox = doc.getElementById("pjax-container");
      if (!nextBox) throw new Error("missing #pjax-container");

      document.title = doc.title || document.title;
      document.body.dataset.page = (doc.body && doc.body.dataset && doc.body.dataset.page) || "";
      container.innerHTML = nextBox.innerHTML;

      if (opts.push !== false) {
        history.pushState({ pjax: true }, "", targetUrl.href);
      }

      updateNavActive(targetUrl);
      reinitPage();

      if (targetUrl.hash) {
        setTimeout(function () { scrollToHash(targetUrl.hash); }, 30);
      } else {
        window.scrollTo(0, 0);
      }
      return true;
    } catch (e) {
      if (myToken === navToken) {
        location.href = targetUrl.href;
      }
      return false;
    } finally {
      if (myToken === navToken) {
        container.classList.remove("is-loading");
      }
    }
  }

  /* 拦截站内链接点击 */
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a[href]");
    if (!a) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("download")) return;

    var rawHref = a.getAttribute("href") || "";
    if (!rawHref || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

    /* 纯 #hash 锚点：在当前页面直接平滑滚动，避免 <base> 导致跳回首页 */
    if (rawHref.charAt(0) === "#") {
      e.preventDefault();
      var u = new URL(location.href);
      u.hash = rawHref;
      history.pushState({ pjax: true }, "", u.href);
      scrollToHash(rawHref);
      return;
    }

    var resolved;
    try {
      resolved = new URL(a.href, SITE_ROOT);
    } catch (err) {
      return;
    }
    if (resolved.origin !== location.origin) return;
    if (/\.xml$/i.test(resolved.pathname)) return;

    e.preventDefault();
    navigate(resolved.href, { push: true });
  });

  /* 浏览器前进 / 后退 */
  window.addEventListener("popstate", function () {
    navigate(location.href, { push: false });
  });

  window.__yaolinPjaxNavigate = navigate;
})();
