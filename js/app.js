/* ============================================================
   App — 听障沟通与办事支持平台
   Global interactions: nav toggle, active page highlight,
   clipboard, print, favorites, dialogs.
   ============================================================ */

/* ============================================================
   1. Mobile Navigation Toggle
   ============================================================ */
function initNavToggle() {
  var toggleBtn = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");

  if (!toggleBtn || !nav) return;

  toggleBtn.addEventListener("click", function () {
    var expanded = toggleBtn.getAttribute("aria-expanded") === "true";
    toggleBtn.setAttribute("aria-expanded", String(!expanded));
    nav.classList.toggle("is-open");
  });
}

/* ============================================================
   2. Current Page Navigation Highlight
   ============================================================ */
function initActiveNav() {
  var currentPath = window.location.pathname;
  var navLinks = document.querySelectorAll(".site-nav a");

  navLinks.forEach(function (link) {
    var href = link.getAttribute("href");
    if (!href) return;

    // Normalize paths for comparison
    var linkPath = href.replace(/\/$/, "");
    var curPath = currentPath.replace(/\/$/, "");

    // Match: exact path ends, or index.html matches root
    if (
      curPath.endsWith(linkPath) ||
      (linkPath === "index.html" && (curPath === "" || curPath.endsWith("/"))) ||
      (linkPath === "../index.html" && (curPath === "" || curPath.endsWith("/")))
    ) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });
}

/* ============================================================
   3. Copy to Clipboard
   ============================================================ */
/**
 * Copy text to clipboard with visual feedback banner.
 * @param {string} text — text to copy
 */
function copyText(text) {
  var doCopy = function (text) {
    return new Promise(function (resolve, reject) {
      // Try Clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(resolve).catch(reject);
      } else {
        // Fallback: execCommand
        try {
          var textarea = document.createElement("textarea");
          textarea.value = text;
          textarea.style.position = "fixed";
          textarea.style.left = "-9999px";
          textarea.style.top = "-9999px";
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          var success = document.execCommand("copy");
          document.body.removeChild(textarea);
          if (success) {
            resolve();
          } else {
            reject(new Error("execCommand copy failed"));
          }
        } catch (err) {
          reject(err);
        }
      }
    });
  };

  doCopy(text).then(function () {
    showBanner("已复制到剪贴板", "success");
  }).catch(function () {
    showBanner("复制失败，请手动复制", "error");
  });
}

/**
 * Show a fixed-position banner that auto-dismisses.
 * @param {string} message — text to display
 * @param {string} type — "success" | "error" | "info"
 * @param {number} duration — ms before auto-dismiss (default 3000)
 */
function showBanner(message, type, duration) {
  type = type || "info";
  duration = duration || 3000;

  // Remove any existing banner
  var existing = document.querySelector(".banner-fixed");
  if (existing) {
    existing.remove();
  }

  var banner = document.createElement("div");
  banner.className = "banner banner-" + type + " banner-fixed";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");

  var icon = "";
  if (type === "success") icon = "✓ ";
  if (type === "error") icon = "✗ ";

  banner.textContent = icon + message;
  document.body.appendChild(banner);

  setTimeout(function () {
    if (banner.parentNode) {
      banner.remove();
    }
  }, duration);
}

/* ============================================================
   4. Print Helper
   ============================================================ */
function printPage() {
  window.print();
}

/* ============================================================
   5. Favorites
   ============================================================ */

/**
 * Toggle favorite status for an item.
 * @param {string} id — unique identifier for the item
 * @param {string} type — category type (e.g. "expression", "scenario")
 * @returns {boolean} new favorite status (true = favorited)
 */
function toggleFavorite(id, type) {
  var storageKey = "hearingAid_favorites";
  var favorites = {};

  try {
    var raw = localStorage.getItem(storageKey);
    if (raw) {
      favorites = JSON.parse(raw);
    }
  } catch (e) {
    favorites = {};
  }

  var typeKey = type || "default";
  if (!favorites[typeKey]) {
    favorites[typeKey] = [];
  }

  var index = favorites[typeKey].indexOf(id);
  var isNowFavorited;

  if (index > -1) {
    // Remove from favorites
    favorites[typeKey].splice(index, 1);
    isNowFavorited = false;
  } else {
    // Add to favorites
    favorites[typeKey].push(id);
    isNowFavorited = true;
  }

  try {
    localStorage.setItem(storageKey, JSON.stringify(favorites));
  } catch (e) {
    console.warn("保存收藏失败:", e.message);
  }

  return isNowFavorited;
}

/**
 * Check if an item is favorited.
 * @param {string} id
 * @param {string} type
 * @returns {boolean}
 */
function isFavorited(id, type) {
  try {
    var raw = localStorage.getItem("hearingAid_favorites");
    if (!raw) return false;
    var favorites = JSON.parse(raw);
    var typeKey = type || "default";
    return !!(favorites[typeKey] && favorites[typeKey].indexOf(id) > -1);
  } catch (e) {
    return false;
  }
}

/**
 * Update a favorite button's display state.
 * Call this after toggleFavorite to keep UI in sync.
 * @param {HTMLElement} btn — the favorite button element
 * @param {boolean} favorited — current state
 */
function updateFavButton(btn, favorited) {
  if (favorited) {
    btn.classList.add("is-favorited");
    btn.querySelector(".fav-icon").textContent = "★";
    btn.querySelector(".fav-text").textContent = "已收藏";
  } else {
    btn.classList.remove("is-favorited");
    btn.querySelector(".fav-icon").textContent = "☆";
    btn.querySelector(".fav-text").textContent = "收藏";
  }
}

/* ============================================================
   6. Dialog Manager (Focus Trap + ESC close)
   ============================================================ */

/** @type {HTMLElement|null} element that had focus before dialog opened */
var dialogReturnFocus = null;

/**
 * Open a dialog by content element ID.
 * @param {string} contentId — ID of the content element to show in dialog
 * @param {HTMLElement} triggerBtn — the button that triggered the dialog
 */
function openDialog(contentId, triggerBtn) {
  var content = document.getElementById(contentId);
  if (!content) return;

  // Save return focus target
  dialogReturnFocus = triggerBtn || document.activeElement;

  // Create overlay
  var overlay = document.createElement("div");
  overlay.className = "dialog-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", contentId + "-title");

  // Clone content into dialog
  var dialog = document.createElement("div");
  dialog.className = "dialog";
  dialog.innerHTML =
    '<button class="dialog-close" aria-label="关闭对话框" type="button">&times;</button>' +
    '<div class="dialog-inner">' + content.innerHTML + "</div>";

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  // Prevent body scroll
  document.body.style.overflow = "hidden";

  // Focus trap
  var closeBtn = dialog.querySelector(".dialog-close");
  var focusableElements = dialog.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  var firstFocusable = focusableElements[0] || closeBtn;
  var lastFocusable =
    focusableElements[focusableElements.length - 1] || closeBtn;

  if (firstFocusable) firstFocusable.focus();

  // ESC to close
  overlay.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDialog(true);
    }

    // Focus trap: Tab / Shift+Tab
    if (e.key === "Tab") {
      if (focusableElements.length === 0) {
        e.preventDefault();
        return;
      }
      if (e.shiftKey) {
        if (document.activeElement === firstFocusable) {
          e.preventDefault();
          lastFocusable.focus();
        }
      } else {
        if (document.activeElement === lastFocusable) {
          e.preventDefault();
          firstFocusable.focus();
        }
      }
    }
  });

  // Click overlay to close
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) {
      closeDialog(true);
    }
  });

  // Close button click
  closeBtn.addEventListener("click", function () {
    closeDialog(true);
  });
}

/**
 * Close the currently open dialog.
 * @param {boolean} returnFocus — whether to return focus to trigger element
 */
function closeDialog(returnFocus) {
  var overlay = document.querySelector(".dialog-overlay");
  if (!overlay) return;

  overlay.remove();
  document.body.style.overflow = "";

  if (returnFocus && dialogReturnFocus) {
    dialogReturnFocus.focus();
    dialogReturnFocus = null;
  }
}

/* ============================================================
   7. Font Size Quick Controls (for index.html quick settings bar)
   ============================================================ */
function increaseFontSize() {
  var current = getSetting("fontSize", 18);
  var sizes = [16, 18];
  var idx = sizes.indexOf(current);
  if (idx < sizes.length - 1) {
    setFontSize(sizes[idx + 1]);
  }
  updateQuickFontLabel();
}

function decreaseFontSize() {
  var current = getSetting("fontSize", 18);
  var sizes = [16, 18];
  var idx = sizes.indexOf(current);
  if (idx > 0) {
    setFontSize(sizes[idx - 1]);
  }
  updateQuickFontLabel();
}

function resetFontSize() {
  setFontSize(18);
  updateQuickFontLabel();
}

function updateQuickFontLabel() {
  var label = document.getElementById("quick-font-label");
  if (label) {
    label.textContent = "字体 " + getSetting("fontSize", 18) + "px";
  }
}

/* ============================================================
   8. Entrance Animations (Intersection Observer)
   ============================================================ */
function initEntranceAnimations() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

  document.querySelectorAll('.card, .feature-card, .placeholder-section, .quick-settings')
    .forEach(function(el) { observer.observe(el); });
}

/* ============================================================
   9. Initialize Everything on DOM Ready
   ============================================================ */
function initApp() {
  initNavToggle();
  initActiveNav();
  updateQuickFontLabel();
  initEntranceAnimations();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
