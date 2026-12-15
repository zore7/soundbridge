/* 常用话 page: sticky-note cards. Tap a note to read it out loud, star it to keep it close. */
var pbState = { speakerEnabled: true, category: '__fav__', query: '' };
var CUSTOM_PHRASES_KEY = 'hearingAid_custom_phrases';
var RECENT_KEY = 'hearingAid_recent_phrases';
var RECENT_LIMIT = 20;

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

function loadJSON(key, fallback) {
  try { var v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; }
  catch (e) { return fallback; }
}
/* Drop malformed entries so corrupt storage cannot break search/render.
   Entries saved by older versions always have a numeric id; a missing id
   gets a position-based one so the phrase stays usable and deletable. */
function loadCustomPhrases() {
  var v = loadJSON(CUSTOM_PHRASES_KEY, []);
  if (!Array.isArray(v)) return [];
  var seen = {};
  var clean = [];
  v.forEach(function (item, index) {
    if (!item || typeof item !== "object" || typeof item.text !== "string" || !item.text.trim()) return;
    var id = (typeof item.id === "string" || typeof item.id === "number") ? item.id : "custom-" + index;
    if (seen[id]) return;
    seen[id] = true;
    clean.push({ id: id, text: item.text });
  });
  return clean;
}
function saveCustomPhrases(list) {
  try { localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(list)); return true; }
  catch (e) { return false; }
}
/* Recent entries are { id, text, t } newest first. Older data has no t:
   those entries keep their stored order (which was already newest first)
   and sort after timestamped ones, so migration loses nothing. */
function loadRecent() {
  var v = loadJSON(RECENT_KEY, []);
  if (!Array.isArray(v)) return [];
  var seen = {};
  var clean = [];
  v.forEach(function (item) {
    if (!item || typeof item !== "object") return;
    if (typeof item.id !== "string" && typeof item.id !== "number") return;
    if (seen[item.id]) return;
    seen[item.id] = true;
    clean.push({
      id: item.id,
      text: typeof item.text === "string" ? item.text : "",
      t: (typeof item.t === "number" && isFinite(item.t) && item.t > 0) ? item.t : 0
    });
  });
  clean.sort(function (a, b) { return b.t - a.t; });
  return clean.slice(0, RECENT_LIMIT);
}
function saveRecent(list) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_LIMIT))); return true; }
  catch (e) { return false; }
}
function pushRecent(text, id) {
  var list = loadRecent().filter(function (r) { return r.id !== id; });
  list.unshift({ id: id, text: text, t: Date.now() });
  saveRecent(list);
}
function removeRecent(id) {
  saveRecent(loadRecent().filter(function (r) { return r.id !== id; }));
}
function builtinPhrases() { return typeof PHRASES !== "undefined" && Array.isArray(PHRASES) ? PHRASES : []; }
/* Resolve recent entries against custom + built-in phrases, newest first.
   Entries whose phrase was deleted (or removed from the library) are skipped. */
function getRecentPhrases() {
  var custom = loadCustomPhrases();
  var result = [];
  loadRecent().forEach(function (entry) {
    var mine = custom.filter(function (item) { return item.id === entry.id; })[0];
    if (mine) { result.push({ category: "__custom__", text: mine.text, id: mine.id }); return; }
    var builtin = builtinPhrases().filter(function (p) { return phraseId(p) === entry.id; })[0];
    if (builtin) result.push(builtin);
  });
  return result;
}

function ttsSupported() {
  return typeof sbTtsSupported === "function" && sbTtsSupported();
}
function speakText(text) {
  var result = typeof sbSpeakText === "function" ? sbSpeakText(text, pbState.speakerEnabled) : "unsupported";
  if (result !== "spoken" && typeof sbTtsFeedback === "function") sbTtsFeedback(result);
  return result;
}
function phraseSayLabel(text) {
  if (!ttsSupported()) return '这句话是：' + text + '（这个浏览器不能朗读）';
  if (!pbState.speakerEnabled) return '朗读已关闭，这句话是：' + text;
  return '念出来：' + text;
}
function refreshSayLabels() {
  document.querySelectorAll('.pb-note-text').forEach(function (btn) {
    if (btn.dataset.text) btn.setAttribute('aria-label', phraseSayLabel(btn.dataset.text));
  });
}

function toggleSpeaker() {
  pbState.speakerEnabled = !pbState.speakerEnabled;
  if (!pbState.speakerEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
  var btn = document.getElementById('btn-speaker');
  if (btn) {
    btn.textContent = pbState.speakerEnabled ? '朗读开' : '朗读关';
    btn.setAttribute('aria-pressed', String(pbState.speakerEnabled));
    btn.setAttribute('aria-label', pbState.speakerEnabled ? '关闭语音朗读' : '开启语音朗读');
  }
  refreshSayLabels();
}

function phraseId(p) { return p.id || (p.category + '::' + p.text); }
function isFav(id) { return typeof isFavorited === 'function' && isFavorited(id, 'phrase'); }
function toggleFav(id, text) {
  if (typeof toggleFavorite !== 'function') return;
  var now = toggleFavorite(id, 'phrase');
  showBanner(now ? '已加入常用' : '已取消常用', 'success');
  renderBoard();
}

function expandQuery(query) {
  var tokens = [query];
  var extra = SEARCH_ALIASES[query];
  if (extra) tokens = tokens.concat(extra);
  return tokens;
}
function matchPhrase(text, query) {
  if (!query) return true;
  var lower = String(text || "").toLowerCase();
  return expandQuery(query).some(function (token) { return lower.indexOf(token.toLowerCase()) > -1; });
}

function getPhraseList() {
  var query = pbState.query;
  if (query) {
    var pool = builtinPhrases().slice();
    loadCustomPhrases().forEach(function (item) { pool.push({ category: '__custom__', text: item.text, id: item.id }); });
    return pool.filter(function (p) { return matchPhrase(p.text, query); });
  }
  if (pbState.category === '__custom__') {
    return loadCustomPhrases().filter(function (item) { return matchPhrase(item.text, query); })
      .map(function (item) { return { category: '__custom__', text: item.text, id: item.id }; });
  }
  if (pbState.category === '__fav__') {
    var favs = (typeof getFavorites === 'function' ? getFavorites('phrase') : []);
    return builtinPhrases().filter(function (p) { return favs.indexOf(phraseId(p)) > -1 && matchPhrase(p.text, query); });
  }
  if (pbState.category === '__recent__') {
    return getRecentPhrases().filter(function (p) { return matchPhrase(p.text, query); });
  }
  return builtinPhrases().filter(function (p) {
    return (pbState.category === 'all' || p.category === pbState.category) && matchPhrase(p.text, query);
  });
}

function renderChips() {
  var bar = document.getElementById('chips');
  if (!bar) return;
  bar.textContent = '';
  var favCount = (typeof getFavorites === 'function' ? getFavorites('phrase') : []).length;
  var items = [
    { id: '__fav__', name: '常用' + (favCount ? ' ' + favCount : '') },
    { id: '__recent__', name: '最近' + (getRecentPhrases().length ? ' ' + getRecentPhrases().length : '') }
  ];
  (typeof PHRASE_CATEGORIES !== 'undefined' ? PHRASE_CATEGORIES : []).forEach(function (cat) {
    if (cat.id !== 'all') items.push({ id: cat.id, name: cat.name });
  });
  items.push({ id: 'all', name: '全部' });
  items.push({ id: '__custom__', name: '我的短语 (' + loadCustomPhrases().length + ')' });
  items.forEach(function (cat) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pb-chip' + (cat.id === pbState.category ? ' is-active' : '');
    btn.dataset.category = cat.id;
    btn.textContent = cat.name;
    btn.setAttribute('aria-pressed', String(cat.id === pbState.category));
    bar.appendChild(btn);
  });
}

function renderBoard() {
  renderChips();
  var stack = document.getElementById('note-stack');
  if (!stack) return;
  stack.textContent = '';
  var list = getPhraseList();
  var count = document.getElementById('face-count');
  if (count) count.textContent = '共 ' + list.length + ' 条';

  if (!list.length) {
    var empty = document.createElement('p');
    empty.className = 'pb-empty';
    empty.textContent = pbState.category === '__custom__' && !pbState.query
      ? '还没有自己的话，点「添加自己的话」加一句。紧急联系人电话、家庭地址、发票抬头这类只属于你的信息，都可以填好保存成自己的话。'
      : pbState.category === '__fav__' && !pbState.query
        ? '还没有常用的话。点便签右边的 ☆ 就能加进来。'
        : pbState.category === '__recent__' && !pbState.query
          ? '还没有最近用过的话。点一句话朗读后，它会出现在这里。'
          : '没有找到这句话，换个词试试。';
    stack.appendChild(empty);
    return;
  }

  list.forEach(function (card, index) {
    var note = document.createElement('div');
    note.className = 'pb-note';
    note.style.setProperty('--tilt', (index % 2 === 0 ? '-0.35' : '0.35') + 'deg');

    var say = document.createElement('button');
    say.type = 'button';
    say.className = 'pb-note-text';
    say.textContent = card.text;
    say.dataset.text = card.text;
    say.setAttribute('aria-label', phraseSayLabel(card.text));
    say.addEventListener('click', function () {
      speakText(card.text);
      pushRecent(card.text, card.id || phraseId(card));
      note.classList.add('is-speaking');
      setTimeout(function () { note.classList.remove('is-speaking'); }, 200);
    });

    var side = document.createElement('div');
    side.className = 'pb-note-side';
    if (card.category !== '__custom__') {
      var id = card.id || phraseId(card);
      var fav = document.createElement('button');
      fav.type = 'button';
      fav.className = 'pb-note-fav';
      fav.textContent = isFav(id) ? '★' : '☆';
      fav.setAttribute('aria-pressed', String(isFav(id)));
      fav.setAttribute('aria-label', (isFav(id) ? '取消常用：' : '加入常用：') + card.text);
      fav.addEventListener('click', function () { toggleFav(id, card.text); });
      side.appendChild(fav);
    }
    if (card.id) {
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'pb-note-del';
      del.textContent = '删除';
      del.setAttribute('aria-label', '删除：' + card.text);
      del.addEventListener('click', function () { confirmDeleteCustom(card); });
      side.appendChild(del);
    }

    note.appendChild(say);
    note.appendChild(side);
    stack.appendChild(note);
  });
}

/* Deleting your own phrase asks first; the phrase text is inserted via
   textContent because it is user input. */
function confirmDeleteCustom(card) {
  var doDelete = function () {
    saveCustomPhrases(loadCustomPhrases().filter(function (item) { return item.id !== card.id; }));
    removeRecent(card.id);
    renderBoard();
    showBanner('已删除这句话', 'success');
  };
  if (typeof openDialog !== 'function') { doDelete(); return; }
  var content = document.createElement('div');
  content.id = 'delete-custom-content';
  content.hidden = true;
  var title = document.createElement('h2');
  title.id = 'delete-custom-content-title';
  title.className = 'dialog-title';
  title.textContent = '删除这句话';
  var body = document.createElement('div');
  body.className = 'dialog-body';
  var p = document.createElement('p');
  p.textContent = '「' + card.text + '」删掉后找不回来，确定删除吗？';
  body.appendChild(p);
  var actions = document.createElement('div');
  actions.className = 'dialog-actions';
  var cancel = document.createElement('button');
  cancel.className = 'btn btn-secondary';
  cancel.id = 'delete-custom-cancel';
  cancel.type = 'button';
  cancel.textContent = '取消';
  var ok = document.createElement('button');
  ok.className = 'btn btn-danger';
  ok.id = 'delete-custom-ok';
  ok.type = 'button';
  ok.textContent = '删除';
  actions.appendChild(cancel);
  actions.appendChild(ok);
  content.appendChild(title);
  content.appendChild(body);
  content.appendChild(actions);
  document.body.appendChild(content);
  var opened = openDialog(content.id);
  content.remove();
  if (!opened) return;
  document.getElementById('delete-custom-cancel').addEventListener('click', function () { closeDialog(true); });
  document.getElementById('delete-custom-ok').addEventListener('click', function () { closeDialog(false); doDelete(); });
}

function openCustomDialog() {
  var dlg = document.getElementById('custom-dialog'), input = document.getElementById('custom-input');
  dlg.classList.remove('is-hidden');
  input.value = '';
  document.getElementById('custom-save').disabled = true;
  input.focus();
}
function closeCustomDialog() {
  document.getElementById('custom-dialog').classList.add('is-hidden');
  var add = document.getElementById('btn-add-custom');
  if (add) add.focus();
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
  pbState.category = '__custom__';
  closeCustomDialog();
  renderBoard();
  showBanner('已保存这句话', 'success');
}

function initPhraseBoard() {
  /* 第一次打开还没有收藏，先直接看全部，别让人面对一张空页面。 */
  var favs = (typeof getFavorites === 'function' ? getFavorites('phrase') : []);
  if (!favs.length && pbState.category === '__fav__') pbState.category = 'all';
  renderBoard();
  if (!ttsSupported()) {
    var speakerBtn = document.getElementById('btn-speaker');
    speakerBtn.disabled = true;
    speakerBtn.textContent = '朗读不可用';
    speakerBtn.setAttribute('aria-pressed', 'false');
    speakerBtn.setAttribute('aria-label', '这个浏览器不支持朗读');
    pbState.speakerEnabled = false;
    refreshSayLabels();
  }
  document.getElementById('btn-speaker').addEventListener('click', toggleSpeaker);
  document.getElementById('btn-add-custom').addEventListener('click', openCustomDialog);
  document.getElementById('custom-save').addEventListener('click', saveCustomPhrase);
  document.getElementById('custom-cancel').addEventListener('click', closeCustomDialog);
  document.getElementById('custom-input').addEventListener('input', function () {
    this.setCustomValidity('');
    document.getElementById('custom-save').disabled = !this.value.trim();
  });

  document.getElementById('chips').addEventListener('click', function (event) {
    var btn = event.target.closest('[data-category]');
    if (btn) { pbState.category = btn.dataset.category; renderBoard(); }
  });

  var timer, search = document.getElementById('face-search');
  search.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      pbState.query = search.value.trim();
      renderBoard();
    }, 200);
  });

  var dlg = document.getElementById('custom-dialog');
  dlg.addEventListener('click', function (event) { if (event.target === dlg) closeCustomDialog(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !dlg.classList.contains('is-hidden')) { closeCustomDialog(); }
  });

  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () { window.speechSynthesis.getVoices(); };
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPhraseBoard);
else initPhraseBoard();
