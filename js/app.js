"use strict";

function postHref(p) {
  return p && p.url ? p.url : "post.html?id=" + encodeURIComponent(p.id);
}

/* ================= 首页 ================= */

function renderLedger(posts) {
  var setText = function (id, v) {
    var el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  var tags = new Set(posts.flatMap(function (p) { return p.tags || []; })).size;
  var minutes = posts.reduce(function (acc, p) {
    return acc + (p.minutes || readingMinutes(p.content));
  }, 0);
  setText("count-posts", posts.length);
  setText("count-tags", tags);
  setText("count-minutes", minutes);
}

async function initHome() {
  var posts = await getAllPostsAsync();
  var grid = document.getElementById("post-grid");
  var empty = document.getElementById("empty-tip");
  var search = document.getElementById("search-input");
  var tagWrap = document.getElementById("tag-filter");
  var sideRecent = document.getElementById("side-recent");

  if (!grid) return;

  var tagCounts = {};
  posts.forEach(function (p) {
    (p.tags || []).forEach(function (t) {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });
  var allTags = Object.keys(tagCounts).sort(function (a, b) {
    return tagCounts[b] - tagCounts[a] || a.localeCompare(b);
  });

  renderLedger(posts);

  if (tagWrap) {
    tagWrap.innerHTML =
      '<button type="button" class="tag-chip active" data-tag="">全部 <b class="count">' + posts.length + "</b></button>" +
      allTags
        .map(function (t) {
          return (
            '<button type="button" class="tag-chip" data-tag="' + escapeHtml(t) + '">' +
            escapeHtml(t) + ' <b class="count">' + tagCounts[t] + "</b></button>"
          );
        })
        .join("");
  }

  if (sideRecent) {
    sideRecent.innerHTML = posts
      .slice(0, 5)
      .map(function (p) {
        return (
          '<li><a href="' + postHref(p) + '">' + escapeHtml(p.title) + "</a>" +
          '<time datetime="' + escapeHtml(p.date) + '">' + formatDate(p.date) + "</time></li>"
        );
      })
      .join("");
  }

  var state = { tag: "", keyword: "" };

  function visible() {
    var kw = state.keyword.trim().toLowerCase();
    return posts.filter(function (p) {
      var ptags = p.tags || [];
      if (state.tag && ptags.indexOf(state.tag) === -1) return false;
      if (!kw) return true;
      var hay = (p.title + " " + p.summary + " " + p.content + " " + ptags.join(" ")).toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
  }

  function render() {
    var list = visible();
    grid.innerHTML = list
      .map(function (p) {
        var mins = p.minutes || readingMinutes(p.content);
        var pin = p.pinned ? '<span class="pin-pill">置顶</span>' : "";
        var tagsHtml = (p.tags || [])
          .map(function (t) { return '<span class="chip"># ' + escapeHtml(t) + "</span>"; })
          .join("");
        return (
          '<article class="post-card">' +
          '<a class="card-cover" href="' + postHref(p) + '">' +
          '<img src="' + escapeHtml(coverFor(p)) + '" alt="' + escapeHtml(p.title) + '" loading="lazy">' +
          pin +
          "</a>" +
          '<div class="card-body">' +
          '<div class="card-meta"><time datetime="' + escapeHtml(p.date) + '">' + formatDate(p.date) + "</time>" +
          '<span class="dot">·</span><span>' + mins + " 分钟</span></div>" +
          '<h3 class="card-title"><a href="' + postHref(p) + '">' + escapeHtml(p.title) + "</a></h3>" +
          '<p class="card-summary">' + escapeHtml(p.summary) + "</p>" +
          (tagsHtml ? '<div class="card-tags">' + tagsHtml + "</div>" : "") +
          "</div></article>"
        );
      })
      .join("");
    if (empty) empty.hidden = list.length !== 0;
  }

  if (search) {
    search.addEventListener("input", function (e) {
      state.keyword = e.target.value;
      render();
    });
  }
  if (tagWrap) {
    tagWrap.addEventListener("click", function (e) {
      var chip = e.target.closest(".tag-chip");
      if (!chip) return;
      state.tag = chip.dataset.tag || "";
      tagWrap.querySelectorAll(".tag-chip").forEach(function (c) {
        c.classList.toggle("active", (c.dataset.tag || "") === state.tag);
      });
      render();
    });
  }

  render();
}

/* ================= 文章详情页（本地实时渲染模式） ================= */

function renderPostNav(posts, idx) {
  var prevEl = document.getElementById("prev-post");
  var nextEl = document.getElementById("next-post");
  var prev = posts[idx + 1];
  var next = posts[idx - 1];

  if (prevEl) {
    if (prev) {
      prevEl.innerHTML = '<span class="nav-label">上一篇</span>' + escapeHtml(prev.title);
      prevEl.href = postHref(prev);
    } else {
      prevEl.textContent = "没有更早的文章了";
      prevEl.classList.add("disabled");
    }
  }
  if (nextEl) {
    if (next) {
      nextEl.innerHTML = '<span class="nav-label">下一篇</span>' + escapeHtml(next.title);
      nextEl.href = postHref(next);
    } else {
      nextEl.textContent = "已经是最新一篇了";
      nextEl.classList.add("disabled");
    }
  }
}

async function initPost() {
  var id = new URLSearchParams(location.search).get("id");
  var article = document.getElementById("post-article");
  var toc = document.getElementById("post-toc");
  if (!article) return;

  if (!id) {
    article.innerHTML = '<p class="empty-tip">缺少文章参数，请返回<a href="index.html">首页</a>浏览。</p>';
    if (toc) toc.hidden = true;
    return;
  }

  var posts = await getAllPostsAsync();
  var idx = posts.findIndex(function (p) { return p.id === id; });

  if (idx === -1) {
    article.innerHTML = '<p class="empty-tip">找不到这篇文章，返回<a href="index.html">首页</a>看看别的吧。</p>';
    if (toc) toc.hidden = true;
    return;
  }

  var p = posts[idx];
  document.title = p.title + " · yaolin 博客";

  var mins = p.minutes || readingMinutes(p.content);
  var pin = p.pinned ? '<span class="dot">·</span><span class="pin-pill">置顶</span>' : "";
  var tagsHtml = (p.tags || [])
    .map(function (t) { return '<span class="chip"># ' + escapeHtml(t) + "</span>"; })
    .join("");

  article.innerHTML =
    '<figure class="post-cover"><img src="' + escapeHtml(coverFor(p)) + '" alt="' + escapeHtml(p.title) + '"></figure>' +
    '<header class="post-head">' +
    "<h1>" + escapeHtml(p.title) + "</h1>" +
    '<div class="post-meta">' +
    '<time datetime="' + escapeHtml(p.date) + '">' + formatDate(p.date) + "</time>" +
    '<span class="dot">·</span><span>约 ' + mins + " 分钟阅读</span>" +
    pin +
    "</div>" +
    '<div class="card-tags">' + tagsHtml + "</div></header>" +
    '<div class="post-content">' + renderMarkdown(p.content) + "</div>";

  if (toc) {
    var headings = article.querySelectorAll(".post-content h2, .post-content h3");
    if (headings.length >= 2) {
      var h = '<h4 class="toc-title">目录</h4><ul class="toc-list">';
      headings.forEach(function (hd, i) {
        hd.id = "sec-" + i;
        h +=
          '<li class="toc-' + hd.tagName.toLowerCase() + '"><a href="#sec-' + i + '">' +
          escapeHtml(hd.textContent) + "</a></li>";
      });
      toc.innerHTML = h + "</ul>";
      toc.hidden = false;
    } else {
      toc.hidden = true;
    }
  }

  renderPostNav(posts, idx);
  document.dispatchEvent(new Event("post-rendered"));
}

function runPageInit() {
  var page = document.body.dataset.page;
  if (page === "index") initHome();
  else if (page === "post") initPost();
}

window.__yaolinInitPage = runPageInit;
runPageInit();
