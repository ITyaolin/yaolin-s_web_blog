"use strict";

/* ============================================================
 * 文章仓库与全局主题
 * - 数据源 1：posts.json（tools/render.c 构建产物，静态托管和本地预览均可用）
 * - 数据源 2：posts/ 目录自动扫描（本地 python http.server 写完即看，无需先构建）
 * - 封面壁纸池 COVERS 由 tools/render.c 启动时同步读取，保持单一事实来源
 * ============================================================ */

function parseBool(v) {
  return /^(true|1|yes)$/i.test(String(v || "").trim());
}

/* ---------- Markdown 文件解析（与 tools/render.c 保持一致） ---------- */
function parseMdFile(name, text) {
  var id = name.replace(/\.(md|txt)$/i, "");
  var front = null;
  var body = text;
  var m = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/);
  if (m) {
    front = {};
    m[1].split(/\r?\n/).forEach(function (line) {
      var kv = line.match(/^([\w\u4e00-\u9fa5]+)\s*:\s*(.*)$/);
      if (kv) {
        var v = kv[2].trim();
        if (/^\[.*\]$/.test(v)) {
          v = v
            .slice(1, -1)
            .split(",")
            .map(function (s) { return s.trim().replace(/^"|"$/g, ""); })
            .filter(Boolean);
        } else {
          v = v.replace(/^"|"$/g, "");
        }
        front[kv[1]] = v;
      }
    });
    body = text.slice(m[0].length);
  }
  var title =
    (front && front.title) ||
    (body.match(/^#\s+(.+)$/m) || [])[1] ||
    id;
  var date = (front && front.date) || todayISO();
  var tags = (front && front.tags) || [];
  if (typeof tags === "string") tags = tags ? [tags] : [];
  return {
    id: id,
    title: title.trim(),
    date: date,
    tags: tags,
    summary: (front && front.summary) || autoSummary(body, 96),
    cover: (front && front.cover) || "",
    pinned: !!(front && (parseBool(front.pin) || parseBool(front.pinned))),
    draft: !!(front && parseBool(front.draft)),
    content: body.trim(),
  };
}

function isConfigFile(name) {
  return name === "config.txt" || name === "config.md";
}

/* 读取 tools/render.c 生成的 posts.json */
async function loadManifestPosts() {
  try {
    var res = await fetch("posts.json", { cache: "no-store" });
    if (!res.ok) return [];
    var arr = await res.json();
    if (!Array.isArray(arr)) return [];
    return arr.filter(function (m) { return m && m.id && m.content; });
  } catch (e) {
    return [];
  }
}

/* 本地开发服务器扫描 posts/ 目录列表 */
async function scanFolderPosts() {
  var out = [];
  var seen = {};
  try {
    var res = await fetch("posts/", { cache: "no-store" });
    if (!res.ok) return out;
    var html = await res.text();
    var re = /href="([^"#?]+\.(?:md|txt))"/gi;
    var mm;
    var files = [];
    while ((mm = re.exec(html)) !== null) {
      var name = decodeURIComponent(mm[1]).split("/").pop();
      if (isConfigFile(name)) continue;
      if (!seen[name]) {
        seen[name] = 1;
        files.push(name);
      }
    }
    for (var i = 0; i < files.length; i++) {
      var r = await fetch("posts/" + encodeURIComponent(files[i]), { cache: "no-store" });
      if (!r.ok) continue;
      var p = parseMdFile(files[i], await r.text());
      if (p && p.content && !p.draft) out.push(p);
    }
  } catch (e) {}
  return out;
}

/* 汇总文章：优先使用预渲染清单（带静态页链接），本地新增尚未渲染的 .md 自动合并进来 */
async function getAllPostsAsync() {
  var map = new Map();
  var manifest = await loadManifestPosts();
  manifest.forEach(function (p) { map.set(p.id, p); });

  /* 若在本地支持目录列表的服务器上预览，补充未渲染的新文件并同步最新内容 */
  var folder = await scanFolderPosts();
  folder.forEach(function (p) {
    var existing = map.get(p.id);
    if (existing && existing.url && existing.content === p.content) return;
    map.set(p.id, p);
  });

  return Array.from(map.values()).sort(function (a, b) {
    var pa = a.pinned ? 1 : 0;
    var pb = b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    var da = Date.parse(String(a.date || "").replace(/-/g, "/")) || 0;
    var db = Date.parse(String(b.date || "").replace(/-/g, "/")) || 0;
    if (db !== da) return db - da;
    return String(a.id).localeCompare(String(b.id));
  });
}

/* ---------- 封面壁纸池（tools/render.c 运行时也会读取此数组） ---------- */
var COVERS = [
  "img/hero.jpg",
  "img/hero2.jpg",
  "img/banner-slime.jpg",
  "img/banner-muse.jpg",
  "img/banner-okayu.jpg",
  "img/banner-blue.jpg",
  "img/banner-dark.jpg",
  "img/banner-pink.jpg",
  "img/banner-white.jpg",
  "img/banner-wide.jpg",
  "img/banner-dress.jpg",
  "img/portrait-lamy.jpg",
  "img/portrait-nao.jpg",
  "img/105126065_p0.jpg",
  "img/106330900_p0.png",
  "img/106330900_p1.png",
  "img/109358771_p0.jpg",
  "img/109680262_p0.png",
  "img/109996357_p0.jpg",
  "img/111032213_p0.png",
  "img/112021041_p0.jpg",
  "img/112023645_p0.png",
  "img/112124459_p0.jpg",
  "img/112390438_p0.jpg",
  "img/113534777_p0.jpg",
  "img/113612055_p0.jpg",
  "img/114566909_p1.jpg",
  "img/114742561_p0.png",
  "img/115540123_p0.jpg",
  "img/115709793_p0.png",
  "img/116135803_p0.jpg",
  "img/116590666_p0.png",
  "img/116808607_p0.jpg",
  "img/118122283_p0.jpg",
  "img/118362740_p0.jpg",
  "img/119185212_p0.png",
  "img/119896322_p0.png",
  "img/120024712_p0.png",
  "img/120051214_p0.jpg",
  "img/120465455_p0.jpg",
  "img/120465627_p1.jpg",
  "img/120498462_p0.jpg",
  "img/120709189_p0.png",
  "img/121369907_p0.png",
  "img/121801937_p0.jpg",
  "img/123557086_p0.jpg",
  "img/123787817_p0.png",
  "img/123895702_p0.jpg",
  "img/125126536_p0.jpg",
  "img/125134980_p0.jpg",
  "img/125185919_p0.jpg",
  "img/125275185_p0.jpg",
  "img/125475371_p0.jpg",
  "img/125585398_p0.png",
  "img/125975786_p0.jpg",
  "img/126335918_p0.png",
  "img/126375185_p0.jpg",
  "img/126460102_p0.png",
  "img/126460214_p0.png",
  "img/126680468_p0.png",
  "img/126690382_p2.png",
  "img/126753481_p0.jpg",
  "img/1396456.png",
  "img/1767868104042.jpeg",
  "img/20250506081829174649070940211.jpg",
  "img/20250626070451175089269182323.jpg",
  "img/2bffc5f8f6bc454458efa79055484eccaa2c95f8.jpg",
  "img/69ba4616e7aa87d469c6ccfb97f46130.png",
  "img/88386138_p0.png",
  "img/89970255_p0.jpg",
  "img/90527548_p0.png",
  "img/90537724_p0.png",
  "img/97385469_p0.jpg",
  "img/98210678_p0.png",
  "img/98210678_p3.png",
  "img/99764972_p0.jpg",
  "img/bi.jpg",
  "img/biqi.jpg",
  "img/boqi.jpg",
  "img/oqi.jpg",
  "img/miku.jpg",
  "img/miku.jpeg",
  "img/hatsune-miku-vocaloid-wallpaper-3554x1999_53.jpg",
  "img/wallhaven-9mjoy1.png",
  "img/wallhaven-k8x2zd.jpg",
  "img/wallhaven-l3x1ky.jpg",
  "img/wallhaven-m9q6e9.jpg",
  "img/wallhaven-qr2wd5.png",
  "img/wallhaven-vpq7m8.png",
  "img/wallhaven-y8622k.jpg",
  "img/wallhaven-yq8w67.jpg",
  "img/Wallpaper Alchemy - 初音未来 4K 数字动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来变体动漫4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来彩带庆典4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来车站音乐工作室壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来灯笼节动漫壁纸 4K.jpg",
  "img/Wallpaper Alchemy - 初音未来动漫 4K 高清壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来动漫暗水壁纸 4K.jpg",
  "img/Wallpaper Alchemy - 初音未来动漫校服少女4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来动漫战士4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来 风与鸟 动漫壁纸 4K.jpg",
  "img/Wallpaper Alchemy - 初音未来服务器机房赛博朋克壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来复古电视房间动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来故障效果动漫4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来故障艺术数字壁纸(1).jpg",
  "img/Wallpaper Alchemy - 初音未来故障艺术数字壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来花卉幻想动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来录音室动漫壁纸 4K(1).jpg",
  "img/Wallpaper Alchemy - 初音未来录音室动漫壁纸 4K.jpg",
  "img/Wallpaper Alchemy - 初音未来旅行冒险动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来猫耳雪夜壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来千年孤寂动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来秋季和服动漫4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来赛博朋克动漫4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来赛博朋克故障艺术壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来声音进化动漫壁纸 4K.jpg",
  "img/Wallpaper Alchemy - 初音未来水晶幻想4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来水晶魔法4K动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来雨天动漫4K壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来雨夜动漫壁纸.jpg",
  "img/Wallpaper Alchemy - 初音未来 Windows XP 动漫壁纸 4K.jpg",
  "img/【哲风壁纸】二次元-初音未来.png",
  "img/【哲风壁纸】二次元-初音.png",
  "img/【哲风壁纸】少女-校园背景.png",
  "img/【哲风壁纸】Hololive-二次元.png"
];

function coverFor(p) {
  if (p && p.cover) return p.cover;
  var h = 0;
  var s = (p && p.id) || "x";
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COVERS[h % COVERS.length];
}

/* ---------- 主题切换 ---------- */
function setupTheme() {
  var saved =
    localStorage.getItem("yaolin-theme") ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = saved;

  var btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("yaolin-theme", next);
  });
}

if (!window.__yaolinThemeInit) {
  window.__yaolinThemeInit = true;
  setupTheme();
}
