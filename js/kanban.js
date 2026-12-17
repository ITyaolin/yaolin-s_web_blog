"use strict";

/* ============================================================
 * Live2D 看板娘
 * 接入 stevenjoezhang/live2d-widget (live2d-widgets@1.0.1)
 * https://github.com/stevenjoezhang/live2d-widget
 * ============================================================ */

(function () {
  var LIVE2D_PATH = "https://fastly.jsdelivr.net/npm/live2d-widgets@1.0.1/dist/";

  function loadExternalResource(url, type) {
    return new Promise(function (resolve, reject) {
      var tag;
      if (type === "css") {
        tag = document.createElement("link");
        tag.rel = "stylesheet";
        tag.href = url;
      } else if (type === "js") {
        tag = document.createElement("script");
        tag.type = "module";
        tag.src = url;
      }
      if (!tag) return reject(new Error("unknown resource type"));
      tag.onload = function () { resolve(url); };
      tag.onerror = function () { reject(new Error("failed to load " + url)); };
      document.head.appendChild(tag);
    });
  }

  /* 避免跨域贴图在 WebGL / Canvas 中被污染 */
  var OriginalImage = window.Image;
  window.Image = function () {
    var img = new (Function.prototype.bind.apply(
      OriginalImage,
      [null].concat(Array.prototype.slice.call(arguments))
    ))();
    img.crossOrigin = "anonymous";
    return img;
  };
  window.Image.prototype = OriginalImage.prototype;

  Promise.all([
    loadExternalResource(LIVE2D_PATH + "waifu.css", "css"),
    loadExternalResource(LIVE2D_PATH + "waifu-tips.js", "js")
  ])
    .then(function () {
      if (typeof window.initWidget !== "function") return;
      window.initWidget({
        waifuPath: LIVE2D_PATH + "waifu-tips.json",
        cubism2Path: LIVE2D_PATH + "live2d.min.js",
        cubism5Path: "https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js",
        tools: ["hitokoto", "switch-model", "switch-texture", "photo", "info", "quit"],
        logLevel: "error",
        drag: true
      });
    })
    .catch(function () {
      /* 离线或 CDN 不可达时静默降级 */
    });
})();
