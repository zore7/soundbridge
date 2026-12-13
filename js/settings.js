/* Settings: local-only persistence, no account and no tracking. */
const SETTINGS_PREFIX = "hearingAid_";
const FONT_SIZES = [16, 18, 20, 22, 24];
const LINE_HEIGHTS = [1.4, 1.6, 1.8, 2.0];

function getSetting(key, defaultValue) {
  try {
    const raw = localStorage.getItem(SETTINGS_PREFIX + key);
    return raw === null ? defaultValue : JSON.parse(raw);
  } catch (e) {
    return defaultValue;
  }
}

function setSetting(key, value) {
  try {
    localStorage.setItem(SETTINGS_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn("无法保存设置:", e.message);
    return false;
  }
}

function setFontSize(size) {
  const numSize = Number(size);
  if (!FONT_SIZES.includes(numSize)) return false;
  setSetting("fontSize", numSize);
  document.documentElement.style.setProperty("--font-size-base", numSize + "px");
  return true;
}

function setLineHeight(height) {
  const numHeight = Number(height);
  if (!LINE_HEIGHTS.includes(numHeight)) return false;
  setSetting("lineHeight", numHeight);
  document.documentElement.style.setProperty("--line-height-base", String(numHeight));
  return true;
}

function setCommunicationPrefs(prefs) {
  if (!Array.isArray(prefs)) return false;
  return setSetting("communicationPrefs", prefs);
}

/* Confirmation belongs to the UI layer; do not trigger a second native confirm. */
function clearAllData() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(SETTINGS_PREFIX)) keysToRemove.push(key);
    }
    keysToRemove.forEach(function (key) { localStorage.removeItem(key); });
    return true;
  } catch (e) {
    console.warn("清除数据失败:", e.message);
    return false;
  }
}

function getSettings() {
  const savedSize = Number(getSetting("fontSize", 18));
  const savedLineHeight = Number(getSetting("lineHeight", 1.6));
  return {
    fontSize: FONT_SIZES.includes(savedSize) ? savedSize : 18,
    lineHeight: LINE_HEIGHTS.includes(savedLineHeight) ? savedLineHeight : 1.6,
    communicationPrefs: getSetting("communicationPrefs", [])
  };
}

function applySettings() {
  const settings = getSettings();
  document.documentElement.style.setProperty("--font-size-base", settings.fontSize + "px");
  document.documentElement.style.setProperty("--line-height-base", String(settings.lineHeight));
}

applySettings();
