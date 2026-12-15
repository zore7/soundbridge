/* 声桥 UI v7 统一层：底部导航、反馈组件、弹窗焦点陷阱。不改变功能逻辑。 */
(function () {
  "use strict";
  var inPages = /\/pages\//.test(window.location.pathname);
  var root = inPages ? "../" : "";
  var page = window.location.pathname.split("/").pop() || "index.html";
  var sectionOf = {
    "video-call.html": "communicate", "phrases.html": "communicate", "emergency.html": "communicate",
    "expressions.html": "communicate", "medical.html": "tasks", "government.html": "tasks",
    "employment.html": "tasks", "education.html": "tasks", "scenarios.html": "tasks",
    "policy.html": "support", "preference-card.html": "settings", "for-others.html": "settings"
  };
  var current = sectionOf[page] || page.replace(".html", "");

  var ICONS = {
    index: '<path d="M4 11 12 4l8 7v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20Z"/>',
    communicate: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/>',
    tasks: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8.5 8.5h7M8.5 12.5h7"/>',
    support: '<path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.2 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21Z"/>',
    settings: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
  }

  function initBottomNav() {
    if (document.querySelector(".sb-bottom-nav")) return;
    var items = [
      ["index", "首页", root + "index.html"],
      ["communicate", "沟通", root + "pages/communicate.html"],
      ["tasks", "办事", root + "pages/tasks.html"],
      ["support", "求助", root + "pages/support.html"],
      ["settings", "我的", root + "pages/settings.html"]
    ];
    var nav = document.createElement("nav");
    nav.className = "sb-bottom-nav";
    nav.setAttribute("aria-label", "底部导航");
    items.forEach(function (item) {
      var a = document.createElement("a");
      a.href = item[2];
      a.innerHTML = icon(item[0]) + "<span></span>";
      a.querySelector("span").textContent = item[1];
      if (item[0] === current) {
        a.className = "on";
        a.setAttribute("aria-current", item[0] === page.replace(".html", "") ? "page" : "true");
      }
      nav.appendChild(a);
    });
    document.body.appendChild(nav);
  }

  /* Toast：纯告知，2.4 秒消失。Snackbar：带撤销，5 秒。Notice Bar：常驻状态。 */
  var toastTimer = null;
  window.sbToast = function (message, type) {
    var old = document.querySelector(".sb-toast,.sb-snackbar");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "sb-toast" + (type === "error" ? " is-error" : "");
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.textContent = message;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 2400);
  };
  window.sbSnackbar = function (message, undoLabel, onUndo) {
    var old = document.querySelector(".sb-toast,.sb-snackbar");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "sb-snackbar";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    var span = document.createElement("span");
    span.textContent = message;
    el.appendChild(span);
    if (onUndo) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = undoLabel || "撤销";
      btn.addEventListener("click", function () { el.remove(); onUndo(); });
      el.appendChild(btn);
    }
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 5000);
  };
  window.sbNotice = function (id, message, actionLabel, onAction) {
    var old = document.getElementById(id);
    if (old) return old;
    var el = document.createElement("div");
    el.className = "sb-notice";
    el.id = id;
    el.setAttribute("role", "status");
    var span = document.createElement("span");
    span.textContent = message;
    el.appendChild(span);
    if (actionLabel) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = actionLabel;
      btn.addEventListener("click", function () { if (onAction) onAction(); });
      el.appendChild(btn);
    }
    var header = document.querySelector(".site-header");
    if (header && header.parentNode) header.parentNode.insertBefore(el, header.nextSibling);
    else document.body.insertBefore(el, document.body.firstChild);
    return el;
  };

  /* 旧 showBanner 统一映射到 Toast；离线走 Notice Bar。文案在调用处已收紧。 */
  window.showBanner = function (message, type) {
    if (/离线/.test(message)) {
      window.sbNotice("sb-offline-notice", "当前离线。短语和偏好卡仍可使用。");
      return;
    }
    window.sbToast(message, type === "error" ? "error" : "info");
  };
  window.addEventListener("online", function () {
    var el = document.getElementById("sb-offline-notice");
    if (el) el.remove();
    window.sbToast("已恢复联网。");
  });
  window.addEventListener("offline", function () {
    window.sbNotice("sb-offline-notice", "当前离线。短语和偏好卡仍可使用。");
  });

  /* Bottom Sheet：常用话卡片更多操作。 */
  var sheetReturnFocus = null;
  window.sbBottomSheet = function (title, actions) {
    closeSheet();
    sheetReturnFocus = document.activeElement;
    var overlay = document.createElement("div");
    overlay.className = "sb-sheet-overlay";
    overlay.id = "sb-sheet-overlay";
    var sheet = document.createElement("div");
    sheet.className = "sb-sheet";
    sheet.id = "sb-sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", title);
    var handle = document.createElement("div");
    handle.className = "sb-sheet-handle";
    handle.setAttribute("aria-hidden", "true");
    sheet.appendChild(handle);
    var h = document.createElement("h2");
    h.textContent = title;
    sheet.appendChild(h);
    actions.forEach(function (action) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sb-sheet-item" + (action.danger ? " is-danger" : "");
      btn.textContent = action.label;
      btn.addEventListener("click", function () { closeSheet(); action.run(); });
      sheet.appendChild(btn);
    });
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "sb-sheet-item";
    cancel.textContent = "取消";
    cancel.addEventListener("click", closeSheet);
    sheet.appendChild(cancel);
    overlay.appendChild(sheet);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSheet(); });
    document.body.appendChild(overlay);
    var first = sheet.querySelector(".sb-sheet-item");
    if (first) first.focus();
  };
  function closeSheet() {
    var overlay = document.getElementById("sb-sheet-overlay");
    if (!overlay) return;
    overlay.remove();
    if (sheetReturnFocus && document.contains(sheetReturnFocus)) sheetReturnFocus.focus();
    sheetReturnFocus = null;
  }

  function initPhraseMore() {
    var stack = document.getElementById("note-stack");
    if (!stack) return;
    function enhance() {
      stack.querySelectorAll(".pb-note").forEach(function (note) {
        if (note.querySelector(".pb-more")) return;
        var say = note.querySelector(".pb-note-text");
        var side = note.querySelector(".pb-note-side");
        if (!say || !side) return;
        var more = document.createElement("button");
        more.type = "button";
        more.className = "pb-more";
        more.textContent = "⋯";
        more.setAttribute("aria-label", "更多操作：" + say.textContent);
        more.addEventListener("click", function () {
          var actions = [
            { label: "朗读", run: function () { say.click(); } },
            { label: "复制", run: function () { if (typeof copyText === "function") copyText(say.textContent); } }
          ];
          var fav = note.querySelector(".pb-note-fav");
          if (fav) actions.push({ label: fav.getAttribute("aria-pressed") === "true" ? "取消常用" : "加入常用", run: function () { fav.click(); } });
          var del = note.querySelector(".pb-note-del");
          if (del) actions.push({ label: "删除", danger: true, run: function () { del.click(); } });
          window.sbBottomSheet(say.textContent, actions);
        });
        side.appendChild(more);
      });
    }
    new MutationObserver(enhance).observe(stack, { childList: true });
    enhance();
  }

  /* Inline Error：自定义短语为空时原地提示。 */
  function initInlineError() {
    var input = document.getElementById("custom-input");
    if (!input) return;
    var error = document.createElement("p");
    error.className = "sb-inline-error";
    error.id = "custom-input-error";
    error.hidden = true;
    error.textContent = "请输入内容。";
    input.parentNode.insertBefore(error, input.nextSibling);
    input.setAttribute("aria-describedby", "custom-input-error");
    input.addEventListener("input", function () {
      var empty = !input.value.trim();
      error.hidden = !empty;
      input.setAttribute("aria-invalid", String(empty));
    });
    var add = document.getElementById("btn-add-custom");
    if (add) add.addEventListener("click", function () {
      error.hidden = true;
      input.removeAttribute("aria-invalid");
    });
  }

  /* Coach Mark：首次进沟通页只教一个动作。 */
  function initCoach() {
    if (page !== "video-call.html") return;
    try { if (localStorage.getItem("sb_coach_vc")) return; } catch (e) { return; }
    var voice = document.getElementById("voice-box");
    if (!voice) return;
    var coach = document.createElement("div");
    coach.className = "sb-coach";
    var p = document.createElement("p");
    p.textContent = "点击下方麦克风，开始聆听。";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "知道了";
    btn.addEventListener("click", function () {
      try { localStorage.setItem("sb_coach_vc", "1"); } catch (e) {}
      coach.remove();
    });
    coach.appendChild(p);
    coach.appendChild(btn);
    voice.parentNode.insertBefore(coach, voice.nextSibling);
  }

  /* Tooltip：桌面端纯图标按钮。移动端不依赖。 */
  function initTooltips() {
    document.querySelectorAll(".pb-note-fav,.vc-ctrl-btn,.nav-toggle").forEach(function (el) {
      var label = el.getAttribute("aria-label");
      if (label) el.setAttribute("data-tooltip", label);
    });
  }

  /* 弹窗焦点陷阱：统一覆盖大屏、自定义弹窗、通用 dialog、Bottom Sheet。 */
  var lastTrigger = null;
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("button,a");
    if (btn) lastTrigger = btn;
  }, true);
  function visibleDialog() {
    var dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
    for (var i = dialogs.length - 1; i >= 0; i--) {
      var d = dialogs[i];
      if (!d.hidden && !d.classList.contains("is-hidden") && d.offsetParent !== null) return d;
      if (!d.hidden && !d.classList.contains("is-hidden") && getComputedStyle(d).position === "fixed") return d;
    }
    return null;
  }
  function focusables(dialog) {
    return Array.prototype.slice.call(dialog.querySelectorAll(
      'button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  }
  document.addEventListener("keydown", function (e) {
    var dialog = visibleDialog();
    if (!dialog) return;
    if (e.key === "Escape" && dialog.id === "sb-sheet") { e.preventDefault(); closeSheet(); return; }
    if (e.key !== "Tab") return;
    var items = focusables(dialog);
    if (!items.length) { e.preventDefault(); return; }
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      e.preventDefault(); first.focus();
    }
  }, true);

  /* inert 背景 + 关闭后焦点返回触发点。 */
  var inerted = [];
  var openDialogEl = null;
  function syncDialogState() {
    var dialog = visibleDialog();
    if (dialog === openDialogEl) return;
    inerted.forEach(function (el) { el.removeAttribute("inert"); });
    inerted = [];
    if (dialog) {
      Array.prototype.forEach.call(document.body.children, function (child) {
        if (child !== dialog && !child.contains(dialog) && child.tagName !== "SCRIPT") {
          child.setAttribute("inert", "");
          inerted.push(child);
        }
      });
    } else if (openDialogEl && lastTrigger && document.contains(lastTrigger)) {
      lastTrigger.focus();
    }
    openDialogEl = dialog;
  }
  new MutationObserver(syncDialogState).observe(document.body, {
    childList: true, attributes: true, attributeFilter: ["hidden", "class"], subtree: true
  });

  function init() {
    initBottomNav();
    initPhraseMore();
    initInlineError();
    initCoach();
    initTooltips();
    if (!navigator.onLine) window.sbNotice("sb-offline-notice", "当前离线。短语和偏好卡仍可使用。");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
