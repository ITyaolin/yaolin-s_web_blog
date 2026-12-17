"use strict";

/* ============================================================
 * 「小窝」今日一签（日系手账签文）
 * 默认按当天日期生成稳定签文，也可点击重抽
 * ============================================================ */

(function () {
  var SLIPS = [
    { rank: "大吉", verse: "编译一遍通过，测试全绿。", tip: "宜：提交早就想推的代码 · 忌：临睡前重构核心模块" },
    { rank: "中吉", verse: "风平浪静的一天，适合慢慢收拾手头的坑。", tip: "宜：泡杯热茶看两页文档 · 忌：同时开二十个标签页" },
    { rank: "小吉", verse: "卡了半天的 bug，散步回来就想通了。", tip: "宜：写点短日记 · 忌：硬熬到凌晨三点" },
    { rank: "吉", verse: "平常心最好，小事也能攒出好心情。", tip: "宜：听完整张专辑 · 忌：边吃饭边看报错日志" },
    { rank: "半吉", verse: "慢一点没关系，方向没偏就行。", tip: "宜：整理桌面和收藏夹 · 忌：盲目升级所有依赖" },
    { rank: "末吉", verse: "今天适合先歇一歇，把力气留给明天。", tip: "宜：早点关灯睡觉 · 忌：在终端里乱敲 rm" },
    { rank: "中吉", verse: "顺手记下的一条笔记，过几天正好派上用场。", tip: "宜：给旧项目补一段 README · 忌：忘记备份配置" },
    { rank: "大吉", verse: "灵感来得刚刚好，今天写字会很顺手。", tip: "宜：新开一篇随笔 · 忌：拖延症发作" }
  ];

  function daySeed() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  var currentIdx = daySeed() % SLIPS.length;

  function initOmikuji() {
    var stampEl = document.getElementById("omikuji-stamp");
    var verseEl = document.getElementById("omikuji-verse");
    var tipEl = document.getElementById("omikuji-tip");
    var btn = document.getElementById("omikuji-btn");
    if (!stampEl || !verseEl || !tipEl) return;

    function render(idx) {
      var s = SLIPS[idx];
      stampEl.textContent = s.rank;
      verseEl.textContent = s.verse;
      tipEl.textContent = s.tip;
    }

    render(currentIdx);

    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = "1";
      btn.addEventListener("click", function () {
        var next = Math.floor(Math.random() * SLIPS.length);
        if (next === currentIdx) next = (next + 1) % SLIPS.length;
        currentIdx = next;
        render(currentIdx);
      });
    }
  }

  window.__yaolinInitOmikuji = initOmikuji;
  initOmikuji();
})();
