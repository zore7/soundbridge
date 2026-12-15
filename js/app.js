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
   pick the best-scoring Mandarin voice, keep the utterance referenced so
   iOS Safari does not garbage-collect it mid-sentence. Returns a status
   so callers can show visible feedback instead of failing silently. */
var sbUtterance = null;
function sbTtsSupported() {
  return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
}
/* 语速三档存于设置页，默认标准 1.0；读不到或值不合法时按标准。 */
function sbSpeechRate() {
  try {
    var rate = JSON.parse(localStorage.getItem("hearingAid_speechRate"));
    if ([0.85, 1, 1.15].indexOf(rate) > -1) return rate;
  } catch (e) { /* 存储不可用时用默认语速 */ }
  return 1;
}
/* 选声评分：大陆普通话优先，其次通用中文，最后才台湾/香港；
   同语言内优先已知自然音色，本地语音只作加分。无候选时返回 null，
   靠 utterance.lang 让浏览器自行匹配。 */
var SB_NATURAL_VOICES = ["xiaoxiao", "xiaoyi", "tingting", "ting-ting",
  "google 普通话", "google mandarin", "natural", "neural", "premium", "enhanced"];
function sbPickVoice(voices) {
  var best = null, bestScore = -1;
  (voices || []).forEach(function (voice) {
    if (!voice || !voice.lang) return;
    var lang = voice.lang.toLowerCase().replace("_", "-");
    if (lang.indexOf("zh") !== 0) return;
    var score = 0;
    if (lang === "zh-cn" || lang.indexOf("zh-cn-") === 0 || lang === "zh-hans") score += 60;
    else if (lang === "zh") score += 45;
    else if (lang.indexOf("zh-tw") === 0 || lang.indexOf("zh-hant") === 0) score += 25;
    else if (lang.indexOf("zh-hk") === 0) score += 10;
    else score += 15;
    var name = (voice.name || "").toLowerCase();
    for (var i = 0; i < SB_NATURAL_VOICES.length; i++) {
      if (name.indexOf(SB_NATURAL_VOICES[i]) > -1) { score += 20; break; }
    }
    if (voice.localService) score += 5;
    if (voice.default) score += 2;
    if (score > bestScore) { bestScore = score; best = voice; }
  });
  return best;
}
/* 朗读统一延迟 150ms 再开口：紧跟 cancel()、停语音识别后的音频焦点
   切换、引擎冷启动，都会在 Android Chrome 上吃掉第一个字，短暂等待
   让引擎就绪即可避免；不加任何填充字，内容不变。延迟期间只保留
   最新一条请求，被覆盖的旧请求立即回调 onDone，避免界面卡在朗读中。 */
var SB_SPEAK_DELAY_MS = 150;
var sbSpeakTimer = null;
var sbPendingDone = null;
var sbPendingRequest = null;
function sbClearPendingSpeak() {
  if (sbSpeakTimer) { clearTimeout(sbSpeakTimer); sbSpeakTimer = null; }
  /* 预热链也要一并作废：被覆盖的请求不能在预热结束后又开口。 */
  if (sbPendingRequest) { sbPendingRequest.cancelled = true; sbPendingRequest = null; }
  var done = sbPendingDone;
  sbPendingDone = null;
  if (done) done();
}
/* 外部取消朗读（关朗读开关、开始收听）时用这个，连同延迟中的请求一起取消。 */
function sbCancelSpeech() {
  sbClearPendingSpeak();
  sbUtterance = null;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
}
/* delayMs 可选：个别入口需要更长等待时传入，不传则用统一的 150ms。
   options.warmup 仅「我要说」使用：真实路径下引擎/音频路由冷启动会
   截断首字半个音，事前延迟盖不住。先无声朗读「。」唤醒引擎，
   再朗读带前导「。」的正文（前导停顿不发音，大屏仍显示原文），
   两道保险叠加；其他入口不传 options，行为不变。 */
function sbSpeakText(text, enabled, onDone, delayMs, options) {
  if (!text) return "empty";
  if (enabled === false) return "disabled";
  if (!sbTtsSupported()) return "unsupported";
  var synth = window.speechSynthesis;
  var warmup = !!(options && options.warmup);
  /* 新请求覆盖延迟中的旧请求；旧的 onDone 先回调，界面状态不残留。 */
  sbClearPendingSpeak();
  /* iOS Safari：紧跟 cancel() 的 speak() 会被丢弃，所以只在真的在朗读时才取消。 */
  if (synth.speaking || synth.pending) synth.cancel();
  var voice = null;
  try { voice = sbPickVoice(synth.getVoices()); } catch (e) { voice = null; }
  var makeUtterance = function (utterText, volume) {
    var u = new SpeechSynthesisUtterance(utterText);
    u.lang = "zh-CN";
    u.rate = sbSpeechRate();
    u.pitch = 1;
    if (volume !== undefined) u.volume = volume;
    if (voice) u.voice = voice;
    return u;
  };
  var utterance = makeUtterance(warmup ? "。" + text : text);
  var request = { cancelled: false };
  var finished = false;
  var finish = function () {
    if (finished) return;
    finished = true;
    if (sbPendingRequest === request) sbPendingRequest = null;
    if (sbUtterance === utterance) sbUtterance = null;
    if (onDone) onDone();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  sbUtterance = utterance;
  sbPendingDone = finish;
  sbPendingRequest = request;
  var speakMain = function () {
    if (request.cancelled || finished) return;
    try {
      /* paused 状态下 speak 会被吞，先恢复。 */
      if (synth.paused) synth.resume();
      synth.speak(utterance);
    } catch (e) { finish(); }
  };
  sbSpeakTimer = setTimeout(function () {
    sbSpeakTimer = null;
    if (request.cancelled) return;
    if (!warmup) {
      sbPendingDone = null;
      speakMain();
      return;
    }
    /* 无声预热：唤醒引擎与音频路由；onend 不来时 400ms 超时兜底，
       直接读正文，避免界面一直卡在「正在朗读…」。 */
    var warmed = false;
    var goMain = function () {
      if (warmed || request.cancelled) return;
      warmed = true;
      if (sbSpeakTimer) { clearTimeout(sbSpeakTimer); sbSpeakTimer = null; }
      sbPendingDone = null;
      speakMain();
    };
    var warm = makeUtterance("。", 0);
    warm.onend = goMain;
    warm.onerror = goMain;
    sbSpeakTimer = setTimeout(goMain, 400);
    try {
      if (synth.paused) synth.resume();
      synth.speak(warm);
    } catch (e) { goMain(); }
  }, (typeof delayMs === "number" && isFinite(delayMs) && delayMs >= 0)
    ? Math.min(delayMs, 1000) : SB_SPEAK_DELAY_MS);
  return "spoken";
}
function sbTtsFeedback(status) {
  if (status === "unsupported" || status === "error") {
    showBanner("当前浏览器不支持朗读。", "error", 5000);
  } else if (status === "disabled") {
    showBanner("朗读已关闭。", "info", 5000);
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
  operation.then(function () { showBanner("已复制。", "success"); })
    .catch(function () { showBanner("复制失败，请重试。", "error"); });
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
  if (!navigator.onLine) showBanner('当前离线。', 'info', 5000);
  
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initApp);
else initApp();
