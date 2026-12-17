"use strict";

/* ============================================================
 * 全局交互细节（克制、清爽、不抢阅读视线）
 * - 顶栏滚动阴影
 * - 文章阅读进度条 & 目录高亮（scrollspy）
 * - 代码块一键复制
 * - 一言短句（淡入切换，去掉打字机方块光标）
 * - 8 枚柔和樱花花瓣（尊重 prefers-reduced-motion）
 * ============================================================ */

(function () {
  /* ---------- 顶栏滚动阴影 ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScrollHeader = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    window.addEventListener("scroll", onScrollHeader, { passive: true });
    onScrollHeader();
  }

  /* ---------- 文章阅读进度条 ---------- */
  var progressBar = document.getElementById("read-progress");
  function updateProgress() {
    if (!progressBar) return;
    var pg = document.body.dataset.page;
    var isPost = pg === "post" || pg === "static";
    if (!isPost) {
      progressBar.style.width = "0%";
      return;
    }
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }
  if (progressBar) {
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();
  }

  /* ---------- 目录当前章节高亮（Scrollspy） ---------- */
  var tocSyncFn = null;
  function setupTocSpy() {
    if (tocSyncFn) {
      window.removeEventListener("scroll", tocSyncFn);
      tocSyncFn = null;
    }
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc-list a"));
    if (!links.length) return;
    var items = links
      .map(function (a) {
        var hash = a.getAttribute("href") || "";
        var idx = hash.indexOf("#");
        var id = idx >= 0 ? hash.slice(idx + 1) : "";
        var el = id ? document.getElementById(id) : null;
        return el ? { a: a, el: el } : null;
      })
      .filter(Boolean);
    if (!items.length) return;

    tocSyncFn = function () {
      var y = window.scrollY + 110;
      var active = items[0];
      for (var i = 0; i < items.length; i++) {
        if (items[i].el.offsetTop <= y) active = items[i];
        else break;
      }
      items.forEach(function (it) {
        it.a.classList.toggle("is-active", it === active);
      });
    };
    window.addEventListener("scroll", tocSyncFn, { passive: true });
    tocSyncFn();
  }
  setupTocSpy();
  document.addEventListener("post-rendered", function () {
    setupTocSpy();
    updateProgress();
  });

  /* ---------- 代码块一键复制 ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".code-copy");
    if (!btn) return;
    var block = btn.closest(".code-block");
    var code = block && block.querySelector("pre code");
    if (!code) return;
    var text = code.textContent || "";
    var done = function () {
      btn.textContent = "已复制";
      btn.classList.add("copied");
      setTimeout(function () {
        btn.textContent = "复制";
        btn.classList.remove("copied");
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      ta.remove();
    }
  });

  /* ---------- 柔和樱花花瓣（克制 8 枚） ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    var container = document.createElement("div");
    container.className = "sakura-petals";
    container.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 8; i++) {
      var p = document.createElement("span");
      p.className = "petal";
      p.style.left = (8 + i * 11.5 + Math.random() * 5).toFixed(1) + "%";
      p.style.setProperty("--w", (7 + Math.random() * 4).toFixed(1) + "px");
      p.style.setProperty("--h", (10 + Math.random() * 5).toFixed(1) + "px");
      p.style.animationDuration = (14 + Math.random() * 12).toFixed(1) + "s";
      p.style.animationDelay = (-Math.random() * 20).toFixed(1) + "s";
      container.appendChild(p);
    }
    document.body.appendChild(container);
  }

  /* ---------- 一言短句（安静淡入，非打字机刷屏） ---------- */
  var FALLBACKS = [
    "把今天想到的东西记下来，以后翻到会挺开心。",
    "写代码的时候，听一首老歌也不错。",
    "慢慢折腾，总能跑起来的。",
    "雨停之后，天色总是很干净。",
    "风吹过窗台，适合泡杯茶。"
  ];
  var cachedHito = "";

  function loadHitokoto() {
    var hitoEl = document.getElementById("hitokoto");
    if (!hitoEl) return;
    if (cachedHito) {
      hitoEl.textContent = cachedHito;
      return;
    }
    var pickLocal = function () {
      return FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
    };
    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 6000) : null;
    fetch("https://v1.hitokoto.cn/?encode=json&c=a&c=c&c=d&lang=cn", ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (timer) clearTimeout(timer);
        var txt = (j && j.hitokoto) || pickLocal();
        var from = j && j.from ? " —— " + j.from : "";
        cachedHito = "「" + txt + "」" + from;
        var el = document.getElementById("hitokoto");
        if (!el) return;
        el.classList.add("fading");
        setTimeout(function () {
          el.textContent = cachedHito;
          el.classList.remove("fading");
        }, 200);
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        cachedHito = "「" + pickLocal() + "」";
        var el = document.getElementById("hitokoto");
        if (el) el.textContent = cachedHito;
      });
  }
  loadHitokoto();

  window.__yaolinRefreshEffects = function () {
    setupTocSpy();
    updateProgress();
    loadHitokoto();
  };
})();
