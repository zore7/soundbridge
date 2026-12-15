/* Settings: local-only persistence, no account and no tracking. */
const SETTINGS_PREFIX = "hearingAid_";
const FONT_SIZES = [16, 18, 20, 22, 24];
const LINE_HEIGHTS = [1.4, 1.6, 1.8, 2.0];
const SPEECH_RATES = [0.85, 1, 1.15];

function getSetting(key, defaultValue) {
  try {
    const raw = localStorage.getItem(SETTINGS_PREFIX + key);
    if (raw === null) return defaultValue;
    const value = JSON.parse(raw);
    /* Reject values whose type does not match the default: corrupt or
       hand-edited storage must not break page init downstream. */
    if (Array.isArray(defaultValue)) {
      return Array.isArray(value)
        ? value.filter(function (item) { return typeof item === "string"; })
        : defaultValue;
    }
    if (typeof defaultValue === "number") {
      return typeof value === "number" && isFinite(value) ? value : defaultValue;
    }
    return value === null || value === undefined ? defaultValue : value;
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

function setSpeechRate(rate) {
  const numRate = Number(rate);
  if (!SPEECH_RATES.includes(numRate)) return false;
  return setSetting("speechRate", numRate);
}

function setCommunicationPrefs(prefs) {
  if (!Array.isArray(prefs)) return false;
  return setSetting("communicationPrefs", prefs.filter(function (p) { return typeof p === "string"; }));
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
  const savedSpeechRate = Number(getSetting("speechRate", 1));
  return {
    fontSize: FONT_SIZES.includes(savedSize) ? savedSize : 18,
    lineHeight: LINE_HEIGHTS.includes(savedLineHeight) ? savedLineHeight : 1.6,
    speechRate: SPEECH_RATES.includes(savedSpeechRate) ? savedSpeechRate : 1,
    communicationPrefs: getSetting("communicationPrefs", [])
  };
}

function applySettings() {
  const settings = getSettings();
  document.documentElement.style.setProperty("--font-size-base", settings.fontSize + "px");
  document.documentElement.style.setProperty("--line-height-base", String(settings.lineHeight));
}

applySettings();
