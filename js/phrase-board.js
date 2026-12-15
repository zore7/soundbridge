/* 常用话 page: sticky-note cards. Tap a note to read it out loud, star it to keep it close. */
var pbState = { speakerEnabled: loadJSON('hearingAid_speaker_enabled', true) !== false, category: '__fav__', query: '' };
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
function loadCustomPhrases() { var v = loadJSON(CUSTOM_PHRASES_KEY, []); return Array.isArray(v) ? v : []; }
function saveCustomPhrases(list) {
  try { localStorage.setItem(CUSTOM_PHRASES_KEY, JSON.stringify(list)); return true; }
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

function ttsSupported() {
  return typeof sbTtsSupported === "function" && sbTtsSupported();
}
function speakText(text, onDone) {
  var result = typeof sbSpeakText === "function" ? sbSpeakText(text, pbState.speakerEnabled, onDone) : "unsupported";
  if (result !== "spoken" && typeof sbTtsFeedback === "function") sbTtsFeedback(result);
  return result;
}
function phraseSayLabel(text) {
  if (!ttsSupported()) return text;
  if (!pbState.speakerEnabled) return text;
  return '朗读：' + text;
}
function refreshSayLabels() {
  document.querySelectorAll('.pb-note-text').forEach(function (btn) {
    if (btn.dataset.text) btn.setAttribute('aria-label', phraseSayLabel(btn.dataset.text));
  });
}

function toggleSpeaker() {
  pbState.speakerEnabled = !pbState.speakerEnabled;
  try { localStorage.setItem('hearingAid_speaker_enabled', JSON.stringify(pbState.speakerEnabled)); } catch (e) {}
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
  if (now) pushRecent(text, id);
  showBanner(now ? '已加入常用。' : '已取消常用。', 'success');
  renderBoard();
}

function expandQuery(query) {
  var tokens = [query];
  Object.keys(SEARCH_ALIASES).forEach(function (key) {
    if (query.indexOf(key) > -1 || key.indexOf(query) > -1) tokens = tokens.concat(SEARCH_ALIASES[key]);
  });
  return tokens;
}
function matchPhrase(text, query) {
  if (!query) return true;
  var lower = text.toLowerCase();
  return expandQuery(query).some(function (token) { return lower.indexOf(token.toLowerCase()) > -1; });
}

function getPhraseList() {
  var query = pbState.query;
  if (query) {
    var pool = PHRASES.slice();
    loadCustomPhrases().forEach(function (item) { pool.push({ category: '__custom__', text: item.text, id: item.id }); });
    return pool.filter(function (p) { return matchPhrase(p.text, query); });
  }
  if (pbState.category === '__custom__') {
    return loadCustomPhrases().filter(function (item) { return matchPhrase(item.text, query); })
      .map(function (item) { return { category: '__custom__', text: item.text, id: item.id }; });
  }
  if (pbState.category === '__fav__') {
    var favs = (typeof getFavorites === 'function' ? getFavorites('phrase') : []);
    return PHRASES.filter(function (p) { return favs.indexOf(phraseId(p)) > -1 && matchPhrase(p.text, query); });
  }
  if (pbState.category === '__recent__') {
    var recent = loadRecent();
    return PHRASES.filter(function (p) { return recent.some(function (r) { return r.id === phraseId(p); }) && matchPhrase(p.text, query); });
  }
  if (typeof PHRASES === 'undefined') return [];
  return PHRASES.filter(function (p) {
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
    { id: '__recent__', name: '最近' + (loadRecent().length ? ' ' + loadRecent().length : '') }
  ];
  (typeof PHRASE_CATEGORIES !== 'undefined' ? PHRASE_CATEGORIES : []).forEach(function (cat) {
    if (cat.id !== 'all') items.push({ id: cat.id, name: cat.name });
  });
  items.push({ id: 'all', name: '全部' });
  items.push({ id: '__custom__', name: '我的短语 ' + loadCustomPhrases().length });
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
      ? '暂无自定义短语。点击「添加短语」新增。'
      : pbState.category === '__fav__' && !pbState.query
        ? '暂无常用短语。点击 ☆ 加入常用。'
        : '未找到相关短语，请更换关键词。';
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
      note.classList.add('is-speaking');
      var done = function () { note.classList.remove('is-speaking'); };
      if (speakText(card.text, done) !== 'spoken') done();
      pushRecent(card.text, card.id || phraseId(card));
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
      del.addEventListener('click', function () {
        var before = loadCustomPhrases();
        saveCustomPhrases(before.filter(function (item) { return item.id !== card.id; }));
        renderBoard();
        if (typeof sbSnackbar === 'function') {
          sbSnackbar('已删除。', '撤销', function () { saveCustomPhrases(before); renderBoard(); sbToast('已恢复。'); });
        }
      });
      side.appendChild(del);
    }

    note.appendChild(say);
    note.appendChild(side);
    stack.appendChild(note);
  });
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
    input.setCustomValidity('保存失败，请重试。');
    input.reportValidity();
    return;
  }
  input.setCustomValidity('');
  pbState.category = '__custom__';
  closeCustomDialog();
  renderBoard();
  showBanner('已保存。', 'success');
}

function initPhraseBoard() {
  /* 第一次打开还没有收藏，先直接看全部，别让人面对一张空页面。 */
  var favs = (typeof getFavorites === 'function' ? getFavorites('phrase') : []);
  if (!favs.length && pbState.category === '__fav__') pbState.category = 'all';
  renderBoard();
  if (!pbState.speakerEnabled) {
    var speakerBtn0 = document.getElementById('btn-speaker');
    speakerBtn0.textContent = '朗读关';
    speakerBtn0.setAttribute('aria-pressed', 'false');
    speakerBtn0.setAttribute('aria-label', '开启语音朗读');
    refreshSayLabels();
  }
  if (!ttsSupported()) {
    var speakerBtn = document.getElementById('btn-speaker');
    speakerBtn.disabled = true;
    speakerBtn.textContent = '朗读不可用';
    speakerBtn.setAttribute('aria-pressed', 'false');
    speakerBtn.setAttribute('aria-label', '当前浏览器不支持朗读');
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
