/* Quick communication: tabs, speech captions, phrase search, custom phrases and TTS. */
var vcState = { activeTab: 'call', speakerEnabled: true, currentCategory: 'all', searchQuery: '', customReturnFocus: null };
var CUSTOM_PHRASES_KEY = 'hearingAid_custom_phrases';
var CATEGORY_COLORS = { all:'#A78BFA', medical:'#A78BFA', shopping:'#F472B6', emergency:'#EF4444', gov:'#FB923C', dining:'#34D399', transport:'#FBBF24', work:'#38BDF8', phone:'#818CF8', greetings:'#FB7185', common:'#94A3B8', __custom__:'#FBBF24' };

function loadCustomPhrases() {
  try { var value = JSON.parse(localStorage.getItem(CUSTOM_PHRASES_KEY)); return Array.isArray(value) ? value : []; }
  catch (e) { return []; }
}
function saveCustomPhrases(list) {
  try { localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(list)); return true; }
  catch (e) { return false; }
}
function switchTab(tabId, focusTab) {
  if (tabId !== 'call' && tabId !== 'face') return;
  vcState.activeTab = tabId;
  document.querySelectorAll('.vc-tab-btn').forEach(function (btn) {
    var active = btn.dataset.tab === tabId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    btn.tabIndex = active ? 0 : -1;
    if (active && focusTab) btn.focus();
  });
  document.querySelectorAll('.vc-tab-panel').forEach(function (panel) {
    var active = panel.id === 'tab-' + tabId;
    panel.classList.toggle('is-active', active);
    panel.setAttribute('aria-hidden', String(!active));
  });
  var capsule = document.getElementById('subtitle-capsule');
  var controls = document.getElementById('control-bar');
  if (capsule) capsule.classList.toggle('is-hidden', tabId !== 'call');
  if (controls) controls.classList.toggle('is-hidden', tabId !== 'call');
  if (tabId !== 'call' && typeof SpeechRec !== 'undefined') SpeechRec.stop();
  if (window.location.hash !== '#' + tabId) history.replaceState(null, '', '#' + tabId);
  if (tabId === 'face') refreshFaceCards();
}
function updateSubtitleCapsule(text) {
  if (vcState.activeTab !== 'call') return;
  var el = document.getElementById('subtitle-capsule');
  if (el && text) el.textContent = text;
}
function syncMicButton() {
  var btn = document.getElementById('btn-mic'), label = document.getElementById('mic-label');
  if (!btn) return;
  var active = typeof SpeechRec !== 'undefined' && SpeechRec.isActive();
  btn.classList.toggle('is-listening', active);
  btn.textContent = active ? '■' : '🎤';
  btn.setAttribute('aria-label', active ? '停止聆听' : '开始聆听');
  if (label) label.textContent = active ? '停止识别' : '开始识别';
}
function speakText(text) {
  if (vcState.activeTab !== 'face' || !vcState.speakerEnabled || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN'; utterance.rate = .85;
  var voices = window.speechSynthesis.getVoices();
  var voice = voices.find(function (v) { return v.lang.toLowerCase().indexOf('zh') === 0; });
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}
function toggleSpeaker() {
  vcState.speakerEnabled = !vcState.speakerEnabled;
  if (!vcState.speakerEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
  var btn = document.getElementById('btn-speaker');
  if (btn) {
    btn.textContent = vcState.speakerEnabled ? '🔊 朗读开' : '🔇 朗读关';
    btn.setAttribute('aria-pressed', String(vcState.speakerEnabled));
    btn.setAttribute('aria-label', vcState.speakerEnabled ? '关闭语音朗读' : '开启语音朗读');
  }
}
function getFaceCardList() {
  var query = vcState.searchQuery.toLowerCase();
  if (vcState.currentCategory === '__custom__') {
    return loadCustomPhrases().filter(function (item) { return !query || item.text.toLowerCase().indexOf(query) > -1; })
      .map(function (item) { return { category:'__custom__', text:item.text, id:item.id }; });
  }
  if (typeof PHRASES === 'undefined') return [];
  return PHRASES.filter(function (p) {
    return (vcState.currentCategory === 'all' || p.category === vcState.currentCategory) &&
      (!query || p.text.toLowerCase().indexOf(query) > -1);
  });
}
function renderFaceSidebar() {
  var sidebar = document.getElementById('face-sidebar');
  if (!sidebar) return;
  sidebar.textContent = '';
  var categories = (typeof PHRASE_CATEGORIES !== 'undefined' ? PHRASE_CATEGORIES.slice() : []);
  categories.push({ id:'__custom__', icon:'✏️', name:'我的短语 (' + loadCustomPhrases().length + ')' });
  categories.forEach(function (cat) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vc-face-sidebar-btn' + (cat.id === vcState.currentCategory ? ' is-active' : '');
    btn.dataset.category = cat.id; btn.textContent = cat.icon + ' ' + cat.name;
    btn.setAttribute('aria-pressed', String(cat.id === vcState.currentCategory));
    sidebar.appendChild(btn);
  });
  var add = document.createElement('button');
  add.type = 'button'; add.id = 'btn-add-custom'; add.className = 'vc-face-sidebar-add'; add.textContent = '＋ 添加自己的话';
  sidebar.appendChild(add);
}
function refreshFaceCards() {
  renderFaceSidebar();
  var container = document.getElementById('face-card-list');
  if (!container) return;
  container.textContent = '';
  var list = getFaceCardList();
  var count = document.getElementById('face-count');
  if (count) count.textContent = '共 ' + list.length + ' 条';
  if (!list.length) {
    var empty = document.createElement('p'); empty.className = 'vc-face-empty';
    empty.textContent = vcState.currentCategory === '__custom__' && !vcState.searchQuery ? '还没有自定义短语，点击左侧“添加自己的话”。' : '没有找到匹配的短语，请换个关键词。';
    container.appendChild(empty); return;
  }
  var groups = {};
  list.forEach(function (card) { if (!groups[card.category]) groups[card.category] = []; groups[card.category].push(card); });
  var order = vcState.currentCategory === '__custom__' ? [{id:'__custom__',icon:'✏️',name:'我的短语'}] : PHRASE_CATEGORIES.filter(function (cat) { return groups[cat.id]; });
  var fragment = document.createDocumentFragment();
  order.forEach(function (cat) {
    var section = document.createElement('section'); section.className = 'vc-face-category-section';
    section.style.setProperty('--cat-color', CATEGORY_COLORS[cat.id] || '#A78BFA');
    var heading = document.createElement('h2'); heading.className = 'vc-face-cat-heading'; heading.textContent = cat.icon + ' ' + cat.name;
    var grid = document.createElement('div'); grid.className = 'vc-face-card-grid';
    groups[cat.id].forEach(function (card) {
      var wrap = document.createElement('div'); wrap.className = 'vc-face-card-wrap';
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'vc-face-card-pg'; btn.textContent = card.text;
      btn.setAttribute('aria-label', '朗读：' + card.text);
      btn.addEventListener('click', function () { speakText(card.text); btn.classList.add('is-speaking'); setTimeout(function(){btn.classList.remove('is-speaking');},200); });
      wrap.appendChild(btn);
      if (card.id) {
        var del = document.createElement('button'); del.type = 'button'; del.className = 'vc-delete-custom'; del.textContent = '删除'; del.setAttribute('aria-label', '删除短语：' + card.text);
        del.addEventListener('click', function () {
          saveCustomPhrases(loadCustomPhrases().filter(function (item) { return item.id !== card.id; })); refreshFaceCards();
        });
        wrap.appendChild(del);
      }
      grid.appendChild(wrap);
    });
    section.appendChild(heading); section.appendChild(grid); fragment.appendChild(section);
  });
  container.appendChild(fragment);
}
function openCustomDialog() {
  var dlg = document.getElementById('custom-dialog'), input = document.getElementById('custom-input');
  vcState.customReturnFocus = document.activeElement;
  dlg.classList.remove('is-hidden'); input.value = ''; document.getElementById('custom-save').disabled = true;
  input.focus();
}
function closeCustomDialog() {
  document.getElementById('custom-dialog').classList.add('is-hidden');
  if (vcState.customReturnFocus) vcState.customReturnFocus.focus();
}
function saveCustomPhrase() {
  var input = document.getElementById('custom-input'), text = input.value.trim();
  if (!text) return;
  var list = loadCustomPhrases(); list.push({id:Date.now(),text:text});
  if (!saveCustomPhrases(list)) { input.setCustomValidity('保存失败，请检查浏览器存储空间'); input.reportValidity(); return; }
  input.setCustomValidity(''); vcState.currentCategory = '__custom__'; closeCustomDialog(); refreshFaceCards();
}
function bindEvents() {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.vc-tab-btn'));
  tabs.forEach(function (btn, index) {
    btn.addEventListener('click', function () { switchTab(btn.dataset.tab, false); });
    btn.addEventListener('keydown', function (event) {
      var next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length : -1;
      if (next > -1) { event.preventDefault(); switchTab(tabs[next].dataset.tab, true); }
      if (event.key === 'Home') { event.preventDefault(); switchTab('call', true); }
      if (event.key === 'End') { event.preventDefault(); switchTab('face', true); }
    });
  });
  document.getElementById('btn-mic').addEventListener('click', function () { if (typeof SpeechRec !== 'undefined') SpeechRec.toggle(); });
  document.getElementById('btn-speaker').addEventListener('click', toggleSpeaker);
  document.getElementById('face-sidebar').addEventListener('click', function (event) {
    var add = event.target.closest('#btn-add-custom'); if (add) { openCustomDialog(); return; }
    var btn = event.target.closest('[data-category]'); if (btn) { vcState.currentCategory = btn.dataset.category; refreshFaceCards(); }
  });
  var timer, search = document.getElementById('face-search');
  search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function(){vcState.searchQuery=search.value.trim();refreshFaceCards();},250); });
  document.getElementById('custom-save').addEventListener('click', saveCustomPhrase);
  document.getElementById('custom-cancel').addEventListener('click', closeCustomDialog);
  document.getElementById('custom-input').addEventListener('input', function () { this.setCustomValidity(''); document.getElementById('custom-save').disabled = !this.value.trim(); });
  var dlg = document.getElementById('custom-dialog');
  dlg.addEventListener('click', function (event) { if (event.target === dlg) closeCustomDialog(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !dlg.classList.contains('is-hidden')) closeCustomDialog();
    if (event.key === 'Tab' && !dlg.classList.contains('is-hidden')) {
      var items = dlg.querySelectorAll('textarea, button:not(:disabled)'), first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
}
function initVideoCall() {
  if (typeof SpeechRec !== 'undefined') {
    SpeechRec.onResult(updateSubtitleCapsule); SpeechRec.onError(function (code,msg){updateSubtitleCapsule(msg);});
    SpeechRec.onState(function (state,msg) { if (msg && state !== 'idle') updateSubtitleCapsule(msg); syncMicButton(); });
  }
  bindEvents(); refreshFaceCards(); syncMicButton();
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
  switchTab(window.location.hash === '#face' ? 'face' : 'call', false);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initVideoCall);
else initVideoCall();
