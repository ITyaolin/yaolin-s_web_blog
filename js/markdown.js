"use strict";

/* ================= 工具函数（前后端与 tools/render.c 保持 1:1 一致） ================= */

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  var m = String(iso || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return Number(m[1]) + "年" + Number(m[2]) + "月" + Number(m[3]) + "日";
  var d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || "");
  return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
}

function todayISO() {
  var d = new Date();
  var pad = function (n) { return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

/* 阅读时长：中文约 400 字/分钟，英文约 180 词/分钟 */
function readingMinutes(text) {
  var cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  var words = (text.match(/[A-Za-z0-9]+/g) || []).length;
  return Math.max(1, Math.ceil(cjk / 400 + words / 180));
}

/* ================= Markdown 渲染器 ================= */
/* 支持：标题、加粗/斜体/删除线、行内代码、围栏代码块(``` 或 ~~~)、
   表格、任务列表、有序/无序列表、引用、分隔线、链接、图片 */

function splitTableRow(line) {
  var s = line.trim();
  if (s.indexOf("|") === -1) return null;
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map(function (c) { return c.trim(); });
}

function isTableSep(line) {
  var cols = splitTableRow(line);
  if (!cols || !cols.length) return false;
  return cols.every(function (c) { return /^:?-{2,}:?$/.test(c); });
}

function tableColAlign(sep) {
  if (!sep) return "";
  var l = sep.startsWith(":");
  var r = sep.endsWith(":");
  if (l && r) return ' style="text-align:center"';
  if (r) return ' style="text-align:right"';
  if (l) return ' style="text-align:left"';
  return "";
}

function emitCodeBlock(lang, code) {
  var lg = escapeHtml(lang || "text");
  return (
    '<div class="code-block">' +
    '<div class="code-head"><span class="code-lang">' + lg + "</span>" +
    '<button type="button" class="code-copy" aria-label="复制代码">复制</button></div>' +
    '<pre><code class="lang-' + lg + '">' + code + "</code></pre></div>"
  );
}

function renderMarkdown(md) {
  var lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  var html = "";
  var listType = null;
  var inQuote = false;
  var inCode = false;
  var codeLang = "";
  var codeBuf = [];

  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (m, c) {
      codes.push(c);
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    s = s
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/~~([^~]+)~~/g, "<del>$1</del>")
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    s = s.replace(/\u0000(\d+)\u0000/g, function (m, n) {
      return "<code>" + codes[+n] + "</code>";
    });
    return s;
  }

  function closeList() {
    if (listType) {
      html += "</" + listType + ">";
      listType = null;
    }
  }

  function closeQuote() {
    if (inQuote) {
      html += "</blockquote>";
      inQuote = false;
    }
  }

  for (var i = 0; i < lines.length; i++) {
    var raw = lines[i];

    if (/^(```|~~~)/.test(raw)) {
      if (!inCode) {
        closeList();
        closeQuote();
        inCode = true;
        codeLang = raw.slice(3).trim();
        codeBuf = [];
      } else {
        inCode = false;
        html += emitCodeBlock(codeLang, codeBuf.join("\n"));
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(escapeHtml(raw));
      continue;
    }

    var line = escapeHtml(raw);

    if (/^\s*$/.test(line)) {
      closeList();
      closeQuote();
      continue;
    }

    var h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      var lv = h[1].length;
      closeList();
      closeQuote();
      html += "<h" + lv + ">" + inline(h[2]) + "</h" + lv + ">";
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line)) {
      closeList();
      closeQuote();
      html += "<hr>";
      continue;
    }

    if (/^&gt;\s?/.test(line)) {
      closeList();
      if (!inQuote) {
        inQuote = true;
        html += "<blockquote>";
      }
      html += "<p>" + inline(line.replace(/^&gt;\s?/, "")) + "</p>";
      continue;
    }
    closeQuote();

    /* 表格 */
    if (line.indexOf("|") !== -1 && i + 1 < lines.length) {
      var nextLine = escapeHtml(lines[i + 1]);
      if (isTableSep(nextLine)) {
        closeList();
        var headers = splitTableRow(line);
        var aligns = splitTableRow(nextLine);
        html += '<div class="table-wrap"><table><thead><tr>';
        for (var ci = 0; ci < headers.length; ci++) {
          html += "<th" + tableColAlign(aligns[ci]) + ">" + inline(headers[ci]) + "</th>";
        }
        html += "</tr></thead><tbody>";
        i += 2;
        while (i < lines.length) {
          var rl = escapeHtml(lines[i]);
          if (/^\s*$/.test(rl) || rl.indexOf("|") === -1) {
            i--;
            break;
          }
          var cells = splitTableRow(rl) || [];
          html += "<tr>";
          for (var cj = 0; cj < headers.length; cj++) {
            html += "<td" + tableColAlign(aligns[cj]) + ">" + (cj < cells.length ? inline(cells[cj]) : "") + "</td>";
          }
          html += "</tr>";
          i++;
        }
        html += "</tbody></table></div>";
        continue;
      }
    }

    /* 列表（支持任务列表） */
    var ul = line.match(/^\s*[-*+]\s+(.*)$/);
    var ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      var t = ul ? "ul" : "ol";
      if (listType !== t) {
        closeList();
        listType = t;
        html += "<" + t + ">";
      }
      var itemText = (ul || ol)[1];
      var task = ul ? itemText.match(/^\[([ xX])\]\s+(.*)$/) : null;
      if (task) {
        var checked = task[1].toLowerCase() === "x";
        html +=
          '<li class="task-item"><span class="task-box' + (checked ? " checked" : "") + '" aria-hidden="true">' +
          (checked ? "✓" : "") + "</span>" + inline(task[2]) + "</li>";
      } else {
        html += "<li>" + inline(itemText) + "</li>";
      }
      continue;
    }
    closeList();

    html += "<p>" + inline(line) + "</p>";
  }

  closeList();
  closeQuote();
  if (inCode) {
    html += emitCodeBlock(codeLang, codeBuf.join("\n"));
  }
  return html;
}

function plainText(md) {
  return String(md || "")
    .replace(/^```[\s\S]*?```$/gm, "")
    .replace(/^~~~[\s\S]*?~~~$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/[*_~`#>-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function autoSummary(md, max) {
  var text = plainText(md);
  var len = max || 96;
  return text.length > len ? text.slice(0, len) + "…" : text || "（无摘要）";
}
