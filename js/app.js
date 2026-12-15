/* Global interactions: navigation, clipboard, banners, favorites and dialogs. */
function initNavToggle() {
  var toggleBtn = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (!toggleBtn || !nav) return;

  function setOpen(open) {
    toggleBtn.setAttribute("aria-expanded", String(open));
    toggleBtn.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    nav.classList.toggle("is-open", open);
  }

  toggleBtn.addEventListener("click", function () {
    setOpen(toggleBtn.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggleBtn.focus();
    }
  });
  document.addEventListener("click", function (event) {
    if (window.innerWidth < 768 && nav.classList.contains("is-open") &&
        !event.target.closest(".site-header")) setOpen(false);
  });
  nav.addEventListener("click", function (event) {
    if (event.target.closest("a") && window.innerWidth < 768) setOpen(false);
  });
}

function initActiveNav() {
  var file = window.location.pathname.split("/").pop() || "index.html";
  /* 子页归到所属栏目：常用话/紧急/沟通页属于「沟通」，四个场景指南属于「办事」。 */
  var sectionOf = {
    "video-call.html": "communicate.html",
    "phrases.html": "communicate.html",
    "emergency.html": "communicate.html",
    "expressions.html": "communicate.html",
    "medical.html": "tasks.html",
    "government.html": "tasks.html",
    "employment.html": "tasks.html",
    "education.html": "tasks.html",
    "scenarios.html": "tasks.html",
    "policy.html": "support.html",
    "preference-card.html": "settings.html"
  };
  var section = sectionOf[file] || file;
  document.querySelectorAll(".site-nav a").forEach(function (link) {
    var href = link.getAttribute("href") || "";
    var target = href.split("/").pop().split("#")[0] || "index.html";
    if (target === section) {
      link.classList.add("active");
      link.setAttribute("aria-current", target === file ? "page" : "true");
    }
  });
}

/* ---------- Shared text-to-speech ----------
   One implementation for every page: cancel before speaking (no queue),
   prefer a local Chinese voice, keep the utterance referenced so iOS
   Safari does not garbage-collect it mid-sentence. Returns a status so
   callers can show visible feedback instead of failing silently. */
var sbUtterance = null;
function sbTtsSupported() {
  return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
}
function sbSpeakText(text, enabled) {
  if (!text) return "empty";
  if (enabled === false) return "disabled";
  if (!sbTtsSupported()) return "unsupported";
  var synth = window.speechSynthesis;
  /* iOS Safari：紧跟 cancel() 的 speak() 会被丢弃，所以只在真的在朗读时才取消。 */
  if (synth.speaking || synth.pending) synth.cancel();
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.85;
  var voices = synth.getVoices() || [];
  var zh = voices.filter(function (v) { return v && v.lang && v.lang.toLowerCase().indexOf("zh") === 0; });
  var local = zh.filter(function (v) { return v.localService; });
  if (local.length) utterance.voice = local[0];
  else if (zh.length) utterance.voice = zh[0];
  utterance.onend = function () { if (sbUtterance === utterance) sbUtterance = null; };
  utterance.onerror = function () { if (sbUtterance === utterance) sbUtterance = null; };
  sbUtterance = utterance;
  try { synth.speak(utterance); }
  catch (e) { sbUtterance = null; return "error"; }
  return "spoken";
}
function sbTtsFeedback(status) {
  if (status === "unsupported" || status === "error") {
    showBanner("这个浏览器不能朗读，请用大屏显示或复制这句话", "error", 5000);
  } else if (status === "disabled") {
    showBanner("朗读已关闭。点「朗读关」按钮可以重新打开", "info", 5000);
  }
}

function copyText(text) {
  function fallbackCopy() {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    var success = document.execCommand("copy");
    textarea.remove();
    if (!success) throw new Error("copy failed");
  }

  var operation = navigator.clipboard && window.isSecureContext
    ? navigator.clipboard.writeText(text)
    : new Promise(function (resolve, reject) {
        try { fallbackCopy(); resolve(); } catch (e) { reject(e); }
      });
  operation.then(function () { showBanner("已复制到剪贴板", "success"); })
    .catch(function () { showBanner("复制失败，请选中文字手动复制", "error"); });
}

/* role="status" already implies a polite live region; do not add aria-live. */
function showBanner(message, type, duration) {
  type = type || "info";
  duration = duration || 3000;
  var existing = document.querySelector(".banner-fixed");
  if (existing) existing.remove();
  var banner = document.createElement("div");
  banner.className = "banner banner-" + type + " banner-fixed";
  banner.setAttribute("role", "status");
  banner.textContent = (type === "success" ? "✓ " : type === "error" ? "✗ " : "") + message;
  document.body.appendChild(banner);
  setTimeout(function () { if (banner.parentNode) banner.remove(); }, duration);
}

function printPage() { window.print(); }

/* Stored favorites must be a plain object of id arrays; anything else
   (corrupt JSON, wrong type, junk entries) is treated as empty. */
function loadFavorites() {
  var parsed;
  try { parsed = JSON.parse(localStorage.getItem("hearingAid_favorites")); }
  catch (e) { return {}; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  var clean = {};
  Object.keys(parsed).forEach(function (key) {
    if (Array.isArray(parsed[key])) {
      clean[key] = parsed[key].filter(function (id) {
        return typeof id === "string" || typeof id === "number";
      });
    }
  });
  return clean;
}

function toggleFavorite(id, type) {
  var favorites = loadFavorites();
  var typeKey = type || "default";
  if (!Array.isArray(favorites[typeKey])) favorites[typeKey] = [];
  var index = favorites[typeKey].indexOf(id);
  if (index > -1) favorites[typeKey].splice(index, 1);
  else favorites[typeKey].push(id);
  try { localStorage.setItem("hearingAid_favorites", JSON.stringify(favorites)); }
  catch (e) { console.warn("保存收藏失败:", e.message); }
  return index === -1;
}

function isFavorited(id, type) {
  var values = loadFavorites()[type || "default"] || [];
  return values.indexOf(id) > -1;
}

function getFavorites(type) {
  return loadFavorites()[type || "default"] || [];
}
function updateFavButton(btn, favorited) {
  if (!btn) return;
  btn.classList.toggle("is-favorited", favorited);
  var icon = btn.querySelector(".fav-icon");
  var text = btn.querySelector(".fav-text");
  if (icon) icon.textContent = favorited ? "★" : "☆";
  if (text) text.textContent = favorited ? "已收藏" : "收藏";
  btn.setAttribute("aria-pressed", String(favorited));
}

var dialogReturnFocus = null;
/* Returns true when the dialog opened. Callers must check: on false the
   cloned buttons do not exist, so binding to them would throw. */
function openDialog(contentId, triggerBtn) {
  var content = document.getElementById(contentId);
  if (!content || document.querySelector(".dialog-overlay")) return false;
  dialogReturnFocus = triggerBtn || document.activeElement;
  var overlay = document.createElement("div");
  overlay.className = "dialog-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", contentId + "-title");
  var dialog = document.createElement("div");
  dialog.className = "dialog";
  var close = document.createElement("button");
  close.className = "dialog-close";
  close.type = "button";
  close.setAttribute("aria-label", "关闭对话框");
  close.textContent = "×";
  var inner = document.createElement("div");
  inner.className = "dialog-inner";
  Array.prototype.slice.call(content.childNodes).forEach(function (node) {
    inner.appendChild(node.cloneNode(true));
  });
  dialog.appendChild(close);
  dialog.appendChild(inner);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  document.body.style.overflow = "hidden";
  var focusable = dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  var first = focusable[0] || close;
  var last = focusable[focusable.length - 1] || close;
  first.focus();
  overlay.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { event.preventDefault(); closeDialog(true); }
    if (event.key === "Tab" && focusable.length) {
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  overlay.addEventListener("click", function (event) { if (event.target === overlay) closeDialog(true); });
  close.addEventListener("click", function () { closeDialog(true); });
  return true;
}

function closeDialog(returnFocus) {
  var overlay = document.querySelector(".dialog-overlay");
  if (!overlay) return;
  overlay.remove();
  document.body.style.overflow = "";
  if (returnFocus && dialogReturnFocus) dialogReturnFocus.focus();
  dialogReturnFocus = null;
}

function increaseFontSize() {
  var sizes = (typeof FONT_SIZES !== "undefined") ? FONT_SIZES : [16, 18, 20, 22, 24];
  var current = Number(getSetting("fontSize", 18));
  var index = sizes.indexOf(current);
  if (index < 0) index = sizes.indexOf(18);
  if (index < sizes.length - 1) setFontSize(sizes[index + 1]);
  updateQuickFontLabel();
}

function decreaseFontSize() {
  var sizes = (typeof FONT_SIZES !== "undefined") ? FONT_SIZES : [16, 18, 20, 22, 24];
  var current = Number(getSetting("fontSize", 18));
  var index = sizes.indexOf(current);
  if (index < 0) index = sizes.indexOf(18);
  if (index > 0) setFontSize(sizes[index - 1]);
  updateQuickFontLabel();
}

function resetFontSize() { setFontSize(18); updateQuickFontLabel(); }
function updateQuickFontLabel() {
  var label = document.getElementById("quick-font-label");
  var sizes = (typeof FONT_SIZES !== "undefined") ? FONT_SIZES : [16, 18, 20, 22, 24];
  var labels = { 16: "小", 18: "标准", 20: "大", 22: "特大", 24: "最大" };
  var current = Number(getSetting("fontSize", 18));
  if (sizes.indexOf(current) < 0) current = 18;
  if (label) label.textContent = labels[current] || (current + "px");
  var decrease = document.getElementById("font-decrease");
  var increase = document.getElementById("font-increase");
  if (decrease) decrease.disabled = current <= sizes[0];
  if (increase) increase.disabled = current >= sizes[sizes.length - 1];
}

function initCopyText() {
  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy-text") || "");
    });
  });
}

function initCopyPage() {
  document.querySelectorAll("[data-copy-page]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var main = document.querySelector("main");
      var title = btn.getAttribute("data-copy-page") || document.title;
      var lines = [title];
      if (main) {
        main.querySelectorAll("h2, h3, li, p").forEach(function (el) {
          var text = (el.textContent || "").replace(/\s+/g, " ").trim();
          if (text && lines.indexOf(text) === -1) lines.push(text);
        });
      }
      copyText(lines.join("\n"));
    });
  });
}
/* Register the service worker from every page, not just the home page.
   Pages live either at the site root or one level down in pages/, so the
   worker path (and therefore its scope) is derived from that structure
   instead of a hard-coded deployment path. */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  var inPages = /\/pages\/[^\/]+$/.test(window.location.pathname);
  var swPath = inPages ? "../sw.js" : "sw.js";
  navigator.serviceWorker.register(swPath).then(function (reg) {
    reg.addEventListener("updatefound", function () {
      var worker = reg.installing;
      if (!worker) return;
      worker.addEventListener("statechange", function () {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          showBanner("有新版本，刷新页面即可更新", "info", 6000);
        }
      });
    });
  }).catch(function () { /* offline support is best-effort */ });
}

function initApp() {
  registerServiceWorker();
  initNavToggle();
  initActiveNav();
  updateQuickFontLabel();
  initCopyText();
  initCopyPage();
  if (!navigator.onLine) showBanner('现在是离线状态，短语和偏好卡还能用', 'info', 5000);
  window.addEventListener("offline", function () { showBanner('现在是离线状态，短语和偏好卡还能用', 'info', 5000); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initApp);
else initApp();
