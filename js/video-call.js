/* ============================================================
   Video Call — 视频通话 + 面对面翻页闪卡 交互逻辑
   听障沟通与办事支持平台
   ============================================================ */

/* ============================================================
   1. State
   ============================================================ */
var vcState = {
  activeTab: 'call',
  isOnline: navigator.onLine,
  _flipTimer: null,
  /* TTS */
  speakerEnabled: true,
  /* 面对面闪卡 */
  currentCategory: 'all',
  _showingCustom: false,
  searchQuery: '',
  filteredCards: []
};

/* ============================================================
   2. Custom Phrases (localStorage)
   ============================================================ */
var CUSTOM_PHRASES_KEY = 'hearingAid_custom_phrases';

function loadCustomPhrases() {
  try {
    var raw = localStorage.getItem(CUSTOM_PHRASES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveCustomPhrases(list) {
  try {
    localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('存储空间不足，无法保存自定义短语');
  }
}

function addCustomPhrase(text) {
  var list = loadCustomPhrases();
  list.push({ id: Date.now(), text: text });
  saveCustomPhrases(list);
}

function deleteCustomPhrase(id) {
  var list = loadCustomPhrases();
  list = list.filter(function (item) { return item.id !== id; });
  saveCustomPhrases(list);
}

/* ============================================================
   3. Tab Switching
   ============================================================ */
function switchTab(tabId) {
  vcState.activeTab = tabId;

  /* 按钮状态 */
  var tabBtns = document.querySelectorAll('.vc-tab-btn');
  tabBtns.forEach(function (btn) {
    var match = btn.getAttribute('data-tab') === tabId;
    btn.classList.toggle('is-active', match);
    btn.setAttribute('aria-selected', String(match));
  });

  /* 面板可见性 */
  var panels = document.querySelectorAll('.vc-tab-panel');
  panels.forEach(function (p) {
    var panelId = p.id.replace('tab-', '');
    p.classList.toggle('is-active', panelId === tabId);
  });

  /* 字幕 + 控制栏：仅通话 Tab 可见 */
  var capsule = document.getElementById('subtitle-capsule');
  var ctrlBar = document.getElementById('control-bar');
  if (capsule) capsule.classList.toggle('is-hidden', tabId !== 'call');
  if (ctrlBar) ctrlBar.classList.toggle('is-hidden', tabId !== 'call');

  /* 同步 Tab 状态到语音识别模块 */
  if (typeof SpeechRec !== 'undefined') {
    if (tabId !== 'call') {
      SpeechRec.stop();
    }
    SpeechRec.setTab(tabId);
  }

  /* 切换到面对面 Tab 时初始化侧边栏 + 渲染卡片 */
  if (tabId === 'face') {
    renderFaceSidebar();
    renderFaceCardsAll();
  }
}

/* ============================================================
   4. Speech Recognition Bridge — 桥接 SpeechRec 独立模块
   ============================================================ */

/* 初始化桥接：模块事件 → UI 更新 */
(function _initSpeechBridge() {
  if (typeof SpeechRec === 'undefined') return;

  SpeechRec.onResult(function (text) {
    updateSubtitleCapsule(text || '🎤 正在聆听...');
  });

  SpeechRec.onError(function (code, msg) {
    updateSubtitleCapsule(msg);
  });

  SpeechRec.onState(function (state, msg) {
    /* 仅 listening/starting/error 状态更新字幕，idle 保持识别文字不动 */
    if (msg && state !== 'idle') updateSubtitleCapsule(msg);
    _syncMicButton();
  });

  /* 初始同步按钮状态 */
  _syncMicButton();
})();

function toggleMic() {
  if (typeof SpeechRec === 'undefined') return;
  SpeechRec.toggle();
}

function _syncMicButton() {
  var btn = document.getElementById('btn-mic');
  if (!btn) return;
  var active = (typeof SpeechRec !== 'undefined') ? SpeechRec.isActive() : false;
  btn.classList.toggle('is-listening', active);
  btn.textContent = active ? '🎙️' : '🎤';
  btn.setAttribute('aria-label', active ? '停止聆听' : '开始聆听');
}

function updateSubtitleCapsule(text) {
  /* 仅通话 Tab 更新字幕，防止面对面卡片文字污染 */
  if (vcState.activeTab !== 'call') return;
  var el = document.getElementById('subtitle-capsule');
  if (el) el.textContent = text;
}

/* ============================================================
   5. TTS (Web Speech API)
   ============================================================ */

/* iOS Safari 异步加载 voices 的缓存 */
var _ttsVoices = null;
var _ttsVoicesReady = false;

function _preloadVoices() {
  if (!window.speechSynthesis) return;
  _ttsVoices = window.speechSynthesis.getVoices();
  if (_ttsVoices && _ttsVoices.length > 0) {
    _ttsVoicesReady = true;
  }
}

function speakText(text) {
  /* 仅面对面 Tab 允许 TTS，防止在通话 Tab 干扰语音识别 */
  if (vcState.activeTab !== 'face') return;
  if (!vcState.speakerEnabled) return;
  if (!window.speechSynthesis) return;

  window.speechSynthesis.cancel();

  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.85;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  /* 优先选择中文语音（使用缓存或实时获取） */
  var voices = _ttsVoicesReady ? _ttsVoices : window.speechSynthesis.getVoices();
  var zhVoice = null;
  for (var i = 0; i < voices.length; i++) {
    if (voices[i].lang.indexOf('zh-CN') === 0) {
      zhVoice = voices[i];
      break;
    }
  }
  if (!zhVoice) {
    for (var j = 0; j < voices.length; j++) {
      if (voices[j].lang.indexOf('zh') === 0) {
        zhVoice = voices[j];
        break;
      }
    }
  }
  if (zhVoice) utterance.voice = zhVoice;

  /* iOS Safari：voices 可能尚未加载，speak() 在用户手势同步调用时仍能工作 */
  try {
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn('[TTS] speak() 失败:', e);
  }
}

function toggleSpeaker() {
  vcState.speakerEnabled = !vcState.speakerEnabled;
  var btn = document.getElementById('btn-speaker');
  if (!btn) return;
  btn.classList.toggle('is-muted', !vcState.speakerEnabled);
  btn.textContent = vcState.speakerEnabled ? '🔊' : '🔇';
  btn.setAttribute('aria-label', vcState.speakerEnabled ? '语音播报开启' : '语音播报已关闭');
}

/* ============================================================
   6. Face-to-Face: Sidebar Rendering
   ============================================================ */
function renderFaceSidebar() {
  var sidebar = document.getElementById('face-sidebar');
  if (!sidebar) return;

  var html = '';

  /* 系统分类 */
  if (typeof PHRASE_CATEGORIES !== 'undefined') {
    PHRASE_CATEGORIES.forEach(function (cat) {
      var isActive = cat.id === vcState.currentCategory && !vcState._showingCustom;
      html += '<button class="vc-face-sidebar-btn' + (isActive ? ' is-active' : '') +
        '" data-category="' + cat.id + '" type="button">' +
        cat.icon + ' ' + cat.name + '</button>';
    });
  }

  /* 分隔线 */
  html += '<div class="vc-face-sidebar-divider" aria-hidden="true"></div>';

  /* ⭐ 我的收藏 */
  var customCount = loadCustomPhrases().length;
  html += '<button class="vc-face-sidebar-btn' + (vcState._showingCustom ? ' is-active' : '') +
    '" data-category="__custom__" type="button">⭐ 我的 (' + customCount + ')</button>';

  /* ＋ 添加按钮 */
  html += '<button class="vc-face-sidebar-add" id="btn-add-custom" type="button">＋ 添加自定义</button>';

  sidebar.innerHTML = html;
}

/* ============================================================
   7. Face-to-Face: Card Rendering (Playful Geometric)
   ============================================================ */

/* 分类颜色映射 */
var CATEGORY_COLORS = {
  all: '#8B5CF6', medical: '#8B5CF6', shopping: '#F472B6',
  emergency: '#EF4444', gov: '#F97316', dining: '#34D399',
  transport: '#FBBF24', work: '#38BDF8', phone: '#818CF8',
  greetings: '#FB7185', common: '#94A3B8'
};

/* 获取当前过滤后的卡片列表 */
function getFaceCardList() {
  /* __custom__ 分类 → 自定义短语 */
  if (vcState._showingCustom) {
    return loadCustomPhrases().map(function (item) {
      return { category: '__custom__', text: item.text, _id: item.id };
    });
  }

  /* 系统分类 */
  if (typeof PHRASES === 'undefined') return [];

  return PHRASES.filter(function (p) {
    if (vcState.currentCategory !== 'all' && p.category !== vcState.currentCategory) {
      return false;
    }
    if (vcState.searchQuery && p.text.indexOf(vcState.searchQuery) === -1) {
      return false;
    }
    return true;
  });
}

/* 按分类分组渲染全部卡片 */
function renderFaceCardsAll() {
  var container = document.getElementById('face-card-list');
  if (!container) return;

  var list = vcState.filteredCards;
  if (list.length === 0) {
    container.innerHTML = '<p class="vc-face-empty">😅 没有找到匹配的常用语</p>';
    updateFaceCount();
    return;
  }

  /* 按分类分组 */
  var groups = {};
  for (var i = 0; i < list.length; i++) {
    var card = list[i];
    if (!groups[card.category]) groups[card.category] = [];
    groups[card.category].push(card);
  }

  /* 保持 PHRASE_CATEGORIES 中定义的分类顺序 */
  var orderedCategories = [];
  if (typeof PHRASE_CATEGORIES !== 'undefined') {
    for (var c = 0; c < PHRASE_CATEGORIES.length; c++) {
      if (groups[PHRASE_CATEGORIES[c].id]) {
        orderedCategories.push(PHRASE_CATEGORIES[c]);
      }
    }
  }

  /* 渲染 */
  var html = '';
  for (var j = 0; j < orderedCategories.length; j++) {
    var cat = orderedCategories[j];
    var cards = groups[cat.id];
    var color = CATEGORY_COLORS[cat.id] || '#8B5CF6';

    html += '<div class="vc-face-category-section" style="--cat-color:' + color + '">';
    html += '<h3 class="vc-face-cat-heading">' + cat.icon + ' ' + cat.name + '</h3>';
    html += '<div class="vc-face-card-grid">';

    for (var k = 0; k < cards.length; k++) {
      var text = cards[k].text;
      html += '<button class="vc-face-card-pg" data-text="' +
        text.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') +
        '" type="button">' + text + '</button>';
    }

    html += '</div></div>';
  }

  container.innerHTML = html;
  updateFaceCount();
}

/* 更新卡片计数 */
function updateFaceCount() {
  var el = document.getElementById('face-count');
  if (el) el.textContent = '共 ' + vcState.filteredCards.length + ' 张卡片';
}

/* 刷新卡片列表（搜索/分类切换时调用） */
function refreshFaceCards() {
  vcState.filteredCards = getFaceCardList();
  renderFaceCardsAll();
}

/* ============================================================
   8. Custom Phrase Dialog
   ============================================================ */
function openCustomDialog() {
  var dlg = document.getElementById('custom-dialog');
  var input = document.getElementById('custom-input');
  if (!dlg) return;

  dlg.classList.remove('is-hidden');

  if (input) {
    input.value = '';
    setTimeout(function () { input.focus(); }, 100);
  }

  var saveBtn = document.getElementById('custom-save');
  if (saveBtn) saveBtn.disabled = true;
}

function closeCustomDialog() {
  var dlg = document.getElementById('custom-dialog');
  if (dlg) dlg.classList.add('is-hidden');
}

function saveCustomPhrase() {
  var input = document.getElementById('custom-input');
  if (!input) return;
  var text = input.value.trim();
  if (!text) return;

  addCustomPhrase(text);
  closeCustomDialog();
  renderFaceSidebar();
  if (vcState._showingCustom) {
    refreshFaceCards();
  }
}

/* ============================================================
   9. Online Status
   ============================================================ */
function updateOnlineStatus() {
  vcState.isOnline = navigator.onLine;
}

/* ============================================================
   10. Event Binding
   ============================================================ */
function bindEvents() {
  /* Tab 按钮 */
  var tabBtns = document.querySelectorAll('.vc-tab-btn');
  tabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tabId = btn.getAttribute('data-tab');
      if (tabId) switchTab(tabId);
    });
  });

  /* 麦克风按钮 */
  var micBtn = document.getElementById('btn-mic');
  if (micBtn) micBtn.addEventListener('click', toggleMic);

  /* 扬声器按钮 */
  var spkBtn = document.getElementById('btn-speaker');
  if (spkBtn) spkBtn.addEventListener('click', toggleSpeaker);

  /* 分类侧边栏 — 事件委托 */
  var sidebar = document.getElementById('face-sidebar');
  if (sidebar) {
    sidebar.addEventListener('click', function (e) {
      var addBtn = e.target.closest('#btn-add-custom') || e.target.closest('.vc-face-sidebar-add');
      if (addBtn) {
        openCustomDialog();
        return;
      }

      var catBtn = e.target.closest('.vc-face-sidebar-btn');
      if (!catBtn) return;

      var catId = catBtn.getAttribute('data-category');
      vcState.currentCategory = catId;
      vcState._showingCustom = (catId === '__custom__');
      refreshFaceCards();
      renderFaceSidebar();
    });
  }

  /* 卡片列表点击 — 事件委托：TTS 朗读 + 高亮 */
  var cardList = document.getElementById('face-card-list');
  if (cardList) {
    cardList.addEventListener('click', function (e) {
      var card = e.target.closest('.vc-face-card-pg');
      if (!card) return;
      var text = card.getAttribute('data-text');
      if (!text) return;

      /* TTS 朗读 */
      speakText(text);

      /* 高亮动画 */
      card.classList.add('is-speaking');
      setTimeout(function () { card.classList.remove('is-speaking'); }, 150);
    });
  }

  /* 自定义弹窗 */
  var saveBtn = document.getElementById('custom-save');
  var cancelBtn = document.getElementById('custom-cancel');
  var dlg = document.getElementById('custom-dialog');
  if (saveBtn) saveBtn.addEventListener('click', saveCustomPhrase);
  if (cancelBtn) cancelBtn.addEventListener('click', closeCustomDialog);
  if (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) closeCustomDialog();
    });
  }

  /* 搜索 — 300ms 防抖 */
  var searchInput = document.getElementById('face-search');
  var searchTimer = null;
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        vcState.searchQuery = searchInput.value.trim();
        refreshFaceCards();
      }, 300);
    });
  }

  /* 自定义输入实时校验 */
  var customInput = document.getElementById('custom-input');
  if (customInput) {
    customInput.addEventListener('input', function () {
      var save = document.getElementById('custom-save');
      if (save) save.disabled = this.value.trim() === '';
    });
  }

  /* 键盘支持：ESC 关闭弹窗 */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var customDlg = document.getElementById('custom-dialog');
      if (customDlg && !customDlg.classList.contains('is-hidden')) {
        closeCustomDialog();
      }
    }
  });

  /* 在线/离线 */
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
}

/* ============================================================
   11. Initialization
   ============================================================ */
function initVideoCall() {
  renderFaceSidebar();
  refreshFaceCards();
  updateOnlineStatus();
  bindEvents();

  /* iOS Safari：预加载 TTS voices（异步加载，voiceschanged 事件触发后缓存） */
  if (window.speechSynthesis) {
    _preloadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', function () {
      _preloadVoices();
      console.log('[TTS] voices 已就绪，共 ' + (_ttsVoices ? _ttsVoices.length : 0) + ' 个');
    });
  }

  /* Hash 路由：video-call.html#face → 默认打开面对面 Tab */
  if (window.location.hash === '#face') {
    switchTab('face');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initVideoCall);
} else {
  initVideoCall();
}
