/* ============================================================
   Settings — 听障沟通与办事支持平台
   All settings stored in localStorage with prefix "hearingAid_"
   ============================================================ */

const SETTINGS_PREFIX = "hearingAid_";

/**
 * Get a setting value from localStorage.
 * @param {string} key — setting name (without prefix)
 * @param {*} defaultValue — fallback if not found
 * @returns {*} parsed value or defaultValue
 */
function getSetting(key, defaultValue) {
  try {
    const raw = localStorage.getItem(SETTINGS_PREFIX + key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw);
  } catch (e) {
    return defaultValue;
  }
}

/**
 * Set a setting value to localStorage.
 * @param {string} key — setting name (without prefix)
 * @param {*} value — value to store (will be JSON-stringified)
 */
function setSetting(key, value) {
  try {
    localStorage.setItem(SETTINGS_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    // localStorage full or unavailable — fail silently
    console.warn("无法保存设置:", e.message);
  }
}

/**
 * Set font size and update CSS variable.
 * @param {number|string} size — 16, 18, 20, 22, or 24
 */
function setFontSize(size) {
  const validSizes = [16, 18, 20, 22, 24];
  const numSize = Number(size);
  if (!validSizes.includes(numSize)) return;
  setSetting("fontSize", numSize);
  document.documentElement.style.setProperty("--font-size-base", numSize + "px");
}

/**
 * Set line height and update CSS variable.
 * @param {number} height — 1.4, 1.6, 1.8, or 2.0
 */
function setLineHeight(height) {
  const validHeights = [1.4, 1.6, 1.8, 2.0];
  const numHeight = Number(height);
  if (!validHeights.includes(numHeight)) return;
  setSetting("lineHeight", numHeight);
  document.documentElement.style.setProperty("--line-height-base", String(numHeight));
}

/**
 * Save communication preferences (multi-select array).
 * @param {string[]} prefs — e.g. ["text", "lip-reading", "slow", "subtitle"]
 */
function setCommunicationPrefs(prefs) {
  if (!Array.isArray(prefs)) return;
  setSetting("communicationPrefs", prefs);
}

/**
 * Clear all settings with the hearingAid_ prefix.
 * Requires user confirmation before clearing.
 * @returns {boolean} true if data was cleared
 */
function clearAllData() {
  const confirmed = confirm(
    "确定要删除所有本地保存的设置和数据吗？此操作无法撤销。\n\n" +
    "注意：这不会影响您的浏览器书签或其他网站的数据。"
  );
  if (!confirmed) return false;

  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(SETTINGS_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(function (k) {
      localStorage.removeItem(k);
    });
    return true;
  } catch (e) {
    console.warn("清除数据失败:", e.message);
    return false;
  }
}

/**
 * Get all current settings as a plain object.
 * @returns {object}
 */
function getSettings() {
  return {
    fontSize: getSetting("fontSize", 18),
    lineHeight: getSetting("lineHeight", 1.6),
    communicationPrefs: getSetting("communicationPrefs", []),
  };
}

/**
 * Apply all saved settings on page load.
 * Should be called automatically.
 */
function applySettings() {
  var settings = getSettings();

  // Font size
  document.documentElement.style.setProperty(
    "--font-size-base",
    settings.fontSize + "px"
  );

  // Line height
  document.documentElement.style.setProperty(
    "--line-height-base",
    String(settings.lineHeight)
  );

}

// Auto-apply settings on page load
applySettings();
