"use strict";

/* ============================================================
 * 「小窝」页面：站点运行时间 + 下一个春节倒计时
 * 「友链」页面：读取 posts/config.txt 的 friend= 行渲染卡片
 * ============================================================ */

(function () {
  function two(n) { return (n < 10 ? "0" : "") + n; }

  var CNY_DATES = [
    { year: 2026, date: "2026-02-17" },
    { year: 2027, date: "2027-02-06" },
    { year: 2028, date: "2028-01-26" },
    { year: 2029, date: "2029-02-13" },
    { year: 2030, date: "2030-02-03" },
    { year: 2031, date: "2031-01-23" },
    { year: 2032, date: "2032-02-11" },
    { year: 2033, date: "2033-01-31" },
    { year: 2034, date: "2034-02-19" },
    { year: 2035, date: "2035-02-08" },
    { year: 2036, date: "2036-01-28" },
    { year: 2037, date: "2037-02-15" },
    { year: 2038, date: "2038-02-04" },
    { year: 2039, date: "2039-01-24" },
    { year: 2040, date: "2040-02-12" }
  ].map(function (x) {
    return { year: x.year, date: x.date, ts: new Date(x.date + "T00:00:00").getTime() };
  });

  function renderClock() {
    var UP_Y = document.getElementById("up-y");
    if (!UP_Y) return;
    var now = Date.now();
    var up = Math.max(0, now - window.SITE_CONFIG.created);

    var springTs = window.SITE_CONFIG.spring;
    var springLabel = "";
    if (springTs <= now) {
      for (var i = 0; i < CNY_DATES.length; i++) {
        if (CNY_DATES[i].ts > now) {
          springTs = CNY_DATES[i].ts;
          springLabel = CNY_DATES[i].year + " 年春节（" + CNY_DATES[i].date + "）";
          break;
        }
      }
    } else {
      var ds = new Date(springTs);
      springLabel = ds.getFullYear() + " 年春节（" + ds.getFullYear() + "-" + two(ds.getMonth() + 1) + "-" + two(ds.getDate()) + "）";
    }

    var sp = Math.max(0, springTs - now);
    var upDays = Math.floor(up / 86400000);
    UP_Y.textContent = Math.floor(upDays / 365);
    document.getElementById("up-d").textContent = upDays % 365;
    document.getElementById("up-h").textContent = two(Math.floor(up / 3600000) % 24);
    document.getElementById("up-m").textContent = two(Math.floor(up / 60000) % 60);
    document.getElementById("up-s").textContent = two(Math.floor(up / 1000) % 60);

    document.getElementById("sp-d").textContent = Math.floor(sp / 86400000);
    document.getElementById("sp-h").textContent = two(Math.floor(sp / 3600000) % 24);
    document.getElementById("sp-m").textContent = two(Math.floor(sp / 60000) % 60);
    document.getElementById("sp-s").textContent = two(Math.floor(sp / 1000) % 60);

    var since = document.getElementById("live-since");
    if (since) {
      var d0 = new Date(window.SITE_CONFIG.created);
      since.textContent = d0.getFullYear() + "-" + two(d0.getMonth() + 1) + "-" + two(d0.getDate());
    }
    var spTarget = document.getElementById("spring-target");
    if (spTarget && springLabel) spTarget.textContent = springLabel;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; }
  }

  function renderFriends() {
    var grid = document.getElementById("friends-grid");
    if (!grid) return;
    var friends = (window.SITE_CONFIG && window.SITE_CONFIG.friends) || [];
    if (!friends.length) {
      grid.innerHTML = '<p class="friends-tip">还没有添加友链，可以在 <code>posts/config.txt</code> 里补充 <code>friend=</code> 行。</p>';
      return;
    }
    grid.innerHTML = "";
    friends.forEach(function (f) {
      var card = document.createElement("a");
      card.className = "friend-card";
      card.href = f.url;
      card.target = "_blank";
      card.rel = "noopener";
      if (f.img) {
        var img = document.createElement("img");
        img.src = f.img;
        img.alt = f.name;
        img.loading = "lazy";
        card.appendChild(img);
      } else {
        var ab = document.createElement("span");
        ab.className = "friend-ab";
        ab.textContent = f.name.charAt(0).toUpperCase();
        card.appendChild(ab);
      }
      var box = document.createElement("span");
      box.className = "friend-box";
      var b = document.createElement("b");
      b.textContent = f.name;
      var desc = document.createElement("p");
      desc.textContent = f.desc || "常来逛逛的朋友";
      var host = document.createElement("span");
      host.className = "friend-host";
      host.textContent = hostOf(f.url);
      box.appendChild(b);
      box.appendChild(desc);
      box.appendChild(host);
      card.appendChild(box);
      grid.appendChild(card);
    });
  }

  var clockTimer = null;

  function start() {
    renderClock();
    renderFriends();
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
    if (document.getElementById("up-y")) {
      clockTimer = setInterval(renderClock, 1000);
    }
  }

  window.__yaolinInitClock = function () {
    if (window.SITE_CONFIG && window.SITE_CONFIG.ready) start();
  };

  if (window.SITE_CONFIG && window.SITE_CONFIG.ready) start();
  else document.addEventListener("config-loaded", start);
})();
