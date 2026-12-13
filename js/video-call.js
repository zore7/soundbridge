/* Conversation page: captions that persist, a reply box that can be handed to the other person. */
var vcState = { speakerEnabled: true, currentCategory: '__fav__', searchQuery: '', customReturnFocus: null, boardText: '' };
var CUSTOM_PHRASES_KEY = 'hearingAid_custom_phrases';
var CAPTION_LOG_KEY = 'hearingAid_caption_log';
var RECENT_KEY = 'hearingAid_recent_phrases';
var CAPTION_LIMIT = 50;
var RECENT_LIMIT = 20;
var EMERGENCY_PHRASES = [
  '我是听障人士，请用文字和我交流。',
  '请帮帮我，我需要帮助。',
  '我听不见，请写下来告诉我。',
  '我身体不舒服，需要看医生。',
  '请帮我拨打 120。',
  '请帮我拨打 110。'
];

/* Query expansion: a few synonyms beat a tag on every phrase. */
var SEARCH_ALIASES = {
  '挂号': ['预约', '取号', '门诊', '科室', '号'],
  '医院': ['就医', '医生', '看诊', '门诊'],
  '药': ['吃药', '服用', '剂量', '处方', '过敏'],
  '紧急': ['求助', '急救', '120', '110', '报警'],
  '电话': ['拨打', '联系', '号码', '手机'],
  '钱': ['多少钱', '价格', '收费', '费用', '付款'],
  '吃': ['点菜', '餐厅', '买单', '饭'],
  '车': ['打车', '地铁', '公交', '火车', '车站'],
  '工作': ['上班', '面试', '职场', '同事'],
  '谢谢': ['感谢', '多谢', '辛苦']
};

function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}

/* ---------- Persistence ---------- */
function loadJSON(key, fallback) {
  try { var v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; }
  catch (e) { return fallback; }
}
function loadCustomPhrases() { var v = loadJSON(CUSTOM_PHRASES_KEY, []); return Array.isArray(v) ? v : []; }
function saveCustomPhrases(list) {
  try { localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(list)); return true; }
  catch (e) { return false; }
}
function loadCaptionLog() { var v = loadJSON(CAPTION_LOG_KEY, []); return Array.isArray(v) ? v : []; }
function saveCaptionLog(list) {
  try { localStorage.setItem(CAPTION_LOG_KEY, JSON.stringify(list.slice(-CAPTION_LIMIT))); return true; }
  catch (e) { return false; }
}
function loadRecent() { var v = loadJSON(RECENT_KEY, []); return Array.isArray(v) ? v : []; }
function saveRecent(list) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_LIMIT))); return true; }
  catch (e) { return false; }
}
function pushRecent(text, id) {
  var list = loadRecent().filter(function (r) { return r.id !== id; });
  list.unshift({ id: id, text: text });
  saveRecent(list);
}

/* ---------- Speech ---------- */
function speakText(text) {
  if (!vcState.speakerEnabled || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.85;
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
    btn.textContent = vcState.speakerEnabled ? '朗读开' : '朗读关';
    btn.setAttribute('aria-pressed', String(vcState.speakerEnabled));
    btn.setAttribute('aria-label', vcState.speakerEnabled ? '关闭语音朗读' : '开启语音朗读');
  }
}

/* ---------- Caption log ---------- */
function captionTime(ts) {
  var d = new Date(ts);
  return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}
function makeCaptionNode(item, isMine) {
  var li = document.createElement('li');
  li.className = 'vc-cap' + (item.final === false ? ' is-interim' : '') + (isMine ? ' is-mine' : '');
  var time = document.createElement('span');
  time.className = 'vc-cap-time';
  time.textContent = isMine ? '我' : captionTime(item.t);
  var text = document.createElement('span');
  text.className = 'vc-cap-text';
  text.textContent = item.text;
  li.appendChild(time);
  li.appendChild(text);
  return li;
}
function clearHint() {
  var hint = document.getElementById('caption-hint');
  if (hint) hint.remove();
}
function renderSavedCaptions() {
  var list = loadCaptionLog();
  var log = document.getElementById('caption-list');
  if (!log || !list.length) return;
  clearHint();
  var divider = document.createElement('li');
  divider.className = 'vc-cap';
  divider.innerHTML = '<span class="vc-cap-time">上次</span><span class="vc-cap-text">' + list.length + ' 条记录，可以继续往上翻</span>';
  log.appendChild(divider);
  list.forEach(function (item) { log.appendChild(makeCaptionNode(item, false)); });
  log.scrollTop = log.scrollHeight;
}
function appendCaption(text, isFinal) {
  if (!text) return;
  var log = document.getElementById('caption-list');
  if (!log) return;
  clearHint();
  var interim = log.querySelector('.vc-cap.is-interim');
  if (isFinal) {
    var item = { t: Date.now(), text: text, final: true };
    if (interim) interim.remove();
    log.appendChild(makeCaptionNode(item, false));
    var rows = log.querySelectorAll('.vc-cap:not(.is-interim)');
    var extra = rows.length - CAPTION_LIMIT;
    for (var i = 0; i < extra; i++) {
      var firstRow = log.querySelector('.vc-cap:not(.is-interim)');
      if (firstRow) firstRow.remove();
    }
    var saved = loadCaptionLog();
    saved.push(item);
    saveCaptionLog(saved);
  } else {
    if (!interim) {
      interim = document.createElement('li');
      interim.className = 'vc-cap is-interim';
      interim.setAttribute('aria-hidden', 'true');
      interim.appendChild(Object.assign(document.createElement('span'), { className: 'vc-cap-time', textContent: '…' }));
      interim.appendChild(Object.assign(document.createElement('span'), { className: 'vc-cap-text' }));
      log.appendChild(interim);
    }
    interim.querySelector('.vc-cap-text').textContent = text;
  }
  log.scrollTop = log.scrollHeight;
}
function captionText() {
  return loadCaptionLog().map(function (item) { return captionTime(item.t) + ' ' + item.text; }).join('\n');
}
function copyCaptions() {
  var text = captionText();
  if (!text) { showBanner('还没有可复制的内容', 'info'); return; }
  copyText(text);
}
function exportCaptions() {
  var text = captionText();
  if (!text) { showBanner('还没有可导出的内容', 'info'); return; }
  var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '声桥-对话记录.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  showBanner('已导出文字文件', 'success');
  vibrate(30);
}
function clearCaptions() {
  var log = document.getElementById('caption-list');
  if (!log) return;
  var clear = function () {
    log.textContent = '';
    var hint = document.createElement('p');
    hint.className = 'vc-cap-hint';
    hint.id = 'caption-hint';
    hint.textContent = '点下面的「收听」，对方说的话会一句一句留在这里，可以往回翻。';
    log.appendChild(hint);
    saveCaptionLog([]);
    showBanner('对话记录已清空', 'success');
  };
  if (typeof openDialog === 'function') {
    var content = document.createElement('div');
    content.id = 'clear-caption-content';
    content.hidden = true;
    content.innerHTML = '<h2 id="clear-caption-content-title" class="dialog-title">清空对话记录</h2><div class="dialog-body"><p>清空后这 ' + loadCaptionLog().length + ' 条字幕不再保留，无法恢复。</p></div><div class="dialog-actions"><button class="btn btn-secondary" id="clear-caption-cancel" type="button">取消</button><button class="btn btn-danger" id="clear-caption-ok" type="button">清空</button></div>';
    document.body.appendChild(content);
    openDialog(content.id);
    content.remove();
    document.getElementById('clear-caption-cancel').addEventListener('click', function () { closeDialog(true); });
    document.getElementById('clear-caption-ok').addEventListener('click', function () { closeDialog(false); clear(); });
  } else {
    clear();
  }
}

/* ---------- Mic ---------- */
function syncMicButton() {
  var btn = document.getElementById('btn-mic'), label = document.getElementById('mic-label');
  if (!btn) return;
  var active = typeof SpeechRec !== 'undefined' && SpeechRec.isActive();
  btn.classList.toggle('is-listening', active);
  btn.textContent = active ? '■' : '🎤';
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', active ? '停止收听' : '开始收听');
  if (label) label.textContent = active ? '收听中' : '收听';
}
function startListening() {
  if (typeof SpeechRec === 'undefined') return;
  if (!SpeechRec.isSupported()) { showBanner('当前浏览器不支持语音识别，请用短语或打字回话', 'error'); return; }
  SpeechRec.toggle();
  vibrate(20);
}

/* ---------- Big-text board ---------- */
function showBoard(text) {
  if (!text) return;
  vcState.boardText = text;
  var board = document.getElementById('board');
  document.getElementById('board-text').textContent = text;
  board.hidden = false;
  document.getElementById('board-close').focus();
}
function hideBoard() {
  var board = document.getElementById('board');
  board.hidden = true;
  var input = document.getElementById('reply-input');
  if (input) input.focus();
}

/* ---------- Phrase board ---------- */
function phraseId(p) { return p.id || (p.category + '::' + p.text); }
function isFav(id) { return typeof isFavorited === 'function' && isFavorited(id, 'phrase'); }
function toggleFav(id, text) {
  if (typeof toggleFavorite !== 'function') return;
  var now = toggleFavorite(id, 'phrase');
  if (now) pushRecent(text, id);
  showBanner(now ? '已加入常用' : '已取消常用', 'success');
  refreshFaceCards();
}
function expandQuery(query) {
  var tokens = [query];
  var extra = SEARCH_ALIASES[query];
  if (extra) tokens = tokens.concat(extra);
  return tokens;
}
function matchPhrase(text, query) {
  if (!query) return true;
  var lower = text.toLowerCase();
  return expandQuery(query).some(function (token) { return lower.indexOf(token.toLowerCase()) > -1; });
}
function getFaceCardList() {
  var query = vcState.searchQuery;
  /* A query always searches everything: people search to find a line, not to narrow a tab. */
  if (query) {
    var pool = PHRASES.slice();
    loadCustomPhrases().forEach(function (item) { pool.push({ category: '__custom__', text: item.text, id: item.id }); });
    return pool.filter(function (p) { return matchPhrase(p.text, query); });
  }
  if (vcState.currentCategory === '__custom__') {
    return loadCustomPhrases().filter(function (item) { return matchPhrase(item.text, query); })
      .map(function (item) { return { category: '__custom__', text: item.text, id: item.id }; });
  }
  if (vcState.currentCategory === '__fav__') {
    var favs = (typeof getFavorites === 'function' ? getFavorites('phrase') : []);
    return PHRASES.filter(function (p) { return favs.indexOf(phraseId(p)) > -1 && matchPhrase(p.text, query); });
  }
  if (vcState.currentCategory === '__recent__') {
    var recent = loadRecent();
    return PHRASES.filter(function (p) { return recent.some(function (r) { return r.id === phraseId(p); }) && matchPhrase(p.text, query); });
  }
  if (typeof PHRASES === 'undefined') return [];
  return PHRASES.filter(function (p) {
    return (vcState.currentCategory === 'all' || p.category === vcState.currentCategory) && matchPhrase(p.text, query);
  });
}
function renderFaceSidebar() {
  var sidebar = document.getElementById('face-sidebar');
  if (!sidebar) return;
  sidebar.textContent = '';
  var favCount = (typeof getFavorites === 'function' ? getFavorites('phrase') : []).length;
  var items = [
    { id: '__fav__', name: '常用' + (favCount ? ' ' + favCount : '') },
    { id: '__recent__', name: '最近' + (loadRecent().length ? ' ' + loadRecent().length : '') }
  ];
  (typeof PHRASE_CATEGORIES !== 'undefined' ? PHRASE_CATEGORIES : []).forEach(function (cat) {
    if (cat.id !== 'all') items.push({ id: cat.id, name: cat.name });
  });
  items.push({ id: 'all', name: '全部' });
  items.push({ id: '__custom__', name: '我的短语 (' + loadCustomPhrases().length + ')' });
  items.forEach(function (cat) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vc-face-sidebar-btn' + (cat.id === vcState.currentCategory ? ' is-active' : '');
    btn.dataset.category = cat.id;
    btn.textContent = cat.name;
    btn.setAttribute('aria-pressed', String(cat.id === vcState.currentCategory));
    sidebar.appendChild(btn);
  });
  var add = document.createElement('button');
  add.type = 'button';
  add.id = 'btn-add-custom';
  add.className = 'vc-face-sidebar-add';
  add.textContent = '＋ 添加自己的话';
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
    var empty = document.createElement('p');
    empty.className = 'vc-face-empty';
    empty.textContent = vcState.currentCategory === '__custom__' && !vcState.searchQuery
      ? '还没有自定义短语，点上面的「添加自己的话」。'
      : vcState.currentCategory === '__fav__' && !vcState.searchQuery
        ? '还没有常用短语。点短语右边的 ☆ 就能加进来。'
        : '没有找到匹配的短语，换个词试试。';
    container.appendChild(empty);
    return;
  }
  var groups = {};
  list.forEach(function (card) { if (!groups[card.category]) groups[card.category] = []; groups[card.category].push(card); });
  var order = [];
  if (groups['__custom__']) order.push({ id: '__custom__', name: '我的短语' });
  PHRASE_CATEGORIES.forEach(function (cat) { if (groups[cat.id]) order.push(cat); });
  var fragment = document.createDocumentFragment();
  order.forEach(function (cat) {
    var section = document.createElement('section');
    section.className = 'vc-face-category-section';
    var heading = document.createElement('h2');
    heading.className = 'vc-face-cat-heading';
    heading.textContent = cat.name;
    var grid = document.createElement('div');
    grid.className = 'vc-face-card-grid';
    groups[cat.id].forEach(function (card) {
      var wrap = document.createElement('div');
      wrap.className = 'vc-face-card-wrap';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vc-face-card-pg';
      btn.textContent = card.text;
      btn.setAttribute('aria-label', '朗读：' + card.text);
      btn.addEventListener('click', function () {
        speakText(card.text);
        pushRecent(card.text, card.id || phraseId(card));
        btn.classList.add('is-speaking');
        setTimeout(function () { btn.classList.remove('is-speaking'); }, 200);
      });
      wrap.appendChild(btn);
      if (card.category !== '__custom__') {
        var id = card.id || phraseId(card);
        var fav = document.createElement('button');
        fav.type = 'button';
        fav.className = 'vc-face-fav';
        fav.textContent = isFav(id) ? '★' : '☆';
        fav.setAttribute('aria-pressed', String(isFav(id)));
        fav.setAttribute('aria-label', (isFav(id) ? '取消常用：' : '加入常用：') + card.text);
        fav.addEventListener('click', function () { toggleFav(id, card.text); });
        wrap.appendChild(fav);
      }
      if (card.id) {
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'vc-delete-custom';
        del.textContent = '删除';
        del.setAttribute('aria-label', '删除短语：' + card.text);
        del.addEventListener('click', function () {
          saveCustomPhrases(loadCustomPhrases().filter(function (item) { return item.id !== card.id; }));
          refreshFaceCards();
        });
        wrap.appendChild(del);
      }
      grid.appendChild(wrap);
    });
    section.appendChild(heading);
    section.appendChild(grid);
    fragment.appendChild(section);
  });
  container.appendChild(fragment);
}

/* ---------- Panels ---------- */
function openPhrases() {
  document.getElementById('panel-phrases').hidden = false;
  refreshFaceCards();
  document.getElementById('phrases-close').focus();
}
function closePhrases() {
  document.getElementById('panel-phrases').hidden = true;
  document.getElementById('btn-phrases').focus();
}
function openEmergency() {
  document.getElementById('sheet-emergency').hidden = false;
  document.getElementById('emergency-close').focus();
}
function closeEmergency() {
  document.getElementById('sheet-emergency').hidden = true;
  document.getElementById('btn-emergency').focus();
}
function renderEmergency() {
  var list = document.getElementById('emergency-list');
  if (!list) return;
  list.textContent = '';
  EMERGENCY_PHRASES.forEach(function (text) {
    var row = document.createElement('div');
    row.className = 'vc-emergency-item';
    var say = document.createElement('button');
    say.type = 'button';
    say.className = 'vc-emergency-text';
    say.textContent = text;
    say.setAttribute('aria-label', '朗读：' + text);
    say.addEventListener('click', function () {
      speakText(text);
      say.classList.add('is-speaking');
      setTimeout(function () { say.classList.remove('is-speaking'); }, 200);
    });
    var big = document.createElement('button');
    big.type = 'button';
    big.className = 'vc-emergency-big';
    big.textContent = '大屏';
    big.setAttribute('aria-label', '大屏显示：' + text);
    big.addEventListener('click', function () { closeEmergency(); showBoard(text); });
    row.appendChild(say);
    row.appendChild(big);
    list.appendChild(row);
  });
}

/* ---------- Custom phrase dialog ---------- */
function openCustomDialog() {
  var dlg = document.getElementById('custom-dialog'), input = document.getElementById('custom-input');
  vcState.customReturnFocus = document.activeElement;
  dlg.classList.remove('is-hidden');
  input.value = '';
  document.getElementById('custom-save').disabled = true;
  input.focus();
}
function closeCustomDialog() {
  document.getElementById('custom-dialog').classList.add('is-hidden');
  if (vcState.customReturnFocus) vcState.customReturnFocus.focus();
}
function saveCustomPhrase() {
  var input = document.getElementById('custom-input'), text = input.value.trim();
  if (!text) return;
  var list = loadCustomPhrases();
  list.push({ id: Date.now(), text: text });
  if (!saveCustomPhrases(list)) {
    input.setCustomValidity('保存失败，请检查浏览器存储空间');
    input.reportValidity();
    return;
  }
  input.setCustomValidity('');
  vcState.currentCategory = '__custom__';
  closeCustomDialog();
  refreshFaceCards();
  showBanner('已保存这句话', 'success');
  vibrate(30);
}

/* ---------- Reply ---------- */
function sendReply() {
  var input = document.getElementById('reply-input');
  var text = input.value.trim();
  if (!text) return;
  input.value = '';
  clearHint();
  var log = document.getElementById('caption-list');
  log.appendChild(makeCaptionNode({ t: Date.now(), text: text, final: true }, true));
  log.scrollTop = log.scrollHeight;
  pushRecent(text, 'mine::' + text);
  showBoard(text);
}

/* ---------- Wiring ---------- */
function bindEvents() {
  document.getElementById('btn-mic').addEventListener('click', startListening);
  document.getElementById('btn-speaker').addEventListener('click', toggleSpeaker);
  document.getElementById('btn-copy').addEventListener('click', copyCaptions);
  document.getElementById('btn-export').addEventListener('click', exportCaptions);
  document.getElementById('btn-clear-log').addEventListener('click', clearCaptions);
  document.getElementById('btn-phrases').addEventListener('click', openPhrases);
  document.getElementById('phrases-close').addEventListener('click', closePhrases);
  document.getElementById('btn-emergency').addEventListener('click', openEmergency);
  document.getElementById('emergency-close').addEventListener('click', closeEmergency);
  document.getElementById('board-close').addEventListener('click', hideBoard);
  document.getElementById('board-copy').addEventListener('click', function () { copyText(vcState.boardText); });
  document.getElementById('board').addEventListener('click', function (event) {
    if (event.target === this) hideBoard();
  });

  document.getElementById('reply-form').addEventListener('submit', function (event) { event.preventDefault(); sendReply(); });

  document.getElementById('face-sidebar').addEventListener('click', function (event) {
    var add = event.target.closest('#btn-add-custom');
    if (add) { openCustomDialog(); return; }
    var btn = event.target.closest('[data-category]');
    if (btn) { vcState.currentCategory = btn.dataset.category; refreshFaceCards(); }
  });

  var timer, search = document.getElementById('face-search');
  search.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      vcState.searchQuery = search.value.trim();
      refreshFaceCards();
    }, 200);
  });

  document.getElementById('custom-save').addEventListener('click', saveCustomPhrase);
  document.getElementById('custom-cancel').addEventListener('click', closeCustomDialog);
  document.getElementById('custom-input').addEventListener('input', function () {
    this.setCustomValidity('');
    document.getElementById('custom-save').disabled = !this.value.trim();
  });

  var dlg = document.getElementById('custom-dialog');
  dlg.addEventListener('click', function (event) { if (event.target === dlg) closeCustomDialog(); });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (!dlg.classList.contains('is-hidden')) { closeCustomDialog(); return; }
      if (!document.getElementById('board').hidden) { hideBoard(); return; }
      if (!document.getElementById('sheet-emergency').hidden) { closeEmergency(); return; }
      if (!document.getElementById('panel-phrases').hidden) { closePhrases(); return; }
    }
    if (event.key === 'Tab' && !dlg.classList.contains('is-hidden')) {
      var items = dlg.querySelectorAll('textarea, button:not(:disabled)');
      var first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
}

function initVideoCall() {
  if (typeof SpeechRec !== 'undefined') {
    SpeechRec.onResult(function (text, isFinal) { appendCaption(text, isFinal); });
    SpeechRec.onError(function (code, msg) { appendCaption(msg, true); vibrate([30, 60, 30]); });
    SpeechRec.onState(function (state, msg) {
      if (state === 'listening') vibrate(20);
      syncMicButton();
    });
  }
  renderEmergency();
  renderSavedCaptions();
  bindEvents();
  refreshFaceCards();
  syncMicButton();
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initVideoCall);
else initVideoCall();
