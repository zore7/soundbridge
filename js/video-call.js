/* Conversation page: captions + typed reply. Phrase cards live on their own page. */
var vcState = { speakerEnabled: true, customReturnFocus: null, boardText: '', tab: 'listen' };
var CAPTION_LOG_KEY = 'hearingAid_caption_log';
var CAPTION_LIMIT = 50;
/* iOS Safari 会回收局部 utterance，必须留一个引用。 */
var vcUtterance = null;

function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}

/* ---------- Persistence ---------- */
function loadJSON(key, fallback) {
  try { var v = JSON.parse(localStorage.getItem(key)); return v === null || v === undefined ? fallback : v; }
  catch (e) { return fallback; }
}
function loadCaptionLog() { var v = loadJSON(CAPTION_LOG_KEY, []); return Array.isArray(v) ? v : []; }
function saveCaptionLog(list) {
  try { localStorage.setItem(CAPTION_LOG_KEY, JSON.stringify(list.slice(-CAPTION_LIMIT))); return true; }
  catch (e) { return false; }
}

/* ---------- Speech ---------- */
function ttsSupported() {
  return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
}
function speakText(text) {
  if (!text || !vcState.speakerEnabled || !ttsSupported()) return;
  var synth = window.speechSynthesis;
  /* iOS Safari：紧跟 cancel() 的 speak() 会被丢弃，所以只在真的在朗读时才取消。 */
  if (synth.speaking || synth.pending) synth.cancel();
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.85;
  var voices = synth.getVoices() || [];
  var zh = voices.filter(function (v) { return v && v.lang && v.lang.toLowerCase().indexOf('zh') === 0; });
  var local = zh.filter(function (v) { return v.localService; });
  if (local.length) utterance.voice = local[0];
  else if (zh.length) utterance.voice = zh[0];
  utterance.onend = function () { if (vcUtterance === utterance) vcUtterance = null; };
  utterance.onerror = function () { if (vcUtterance === utterance) vcUtterance = null; };
  vcUtterance = utterance;
  try { synth.speak(utterance); }
  catch (e) { vcUtterance = null; }
}

/* ---------- Voice state: the orb and the words under it ---------- */
var VOICE_TEXT = {
  idle: '还没开始听。点下面的麦克风。',
  starting: '正在启动…',
  listening: '正在听，说话吧。',
  receiving: '听到了，正在转成字…',
  retry: '没听到声音，正在继续听…',
  error: ''
};
function setVoiceState(state, message) {
  var box = document.getElementById('voice-box');
  var text = document.getElementById('voice-text');
  if (!box || !text) return;
  if (VOICE_TEXT[state] === undefined) state = 'idle';
  box.dataset.state = state;
  text.textContent = message || VOICE_TEXT[state] || '';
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
    hint.textContent = '对方说的话会一句一句留在这里，可以往回翻。';
    log.appendChild(hint);
    saveCaptionLog([]);
    showBanner('对话记录已清空', 'success');
  };
  if (typeof openDialog === 'function') {
    var content = document.createElement('div');
    content.id = 'clear-caption-content';
    content.hidden = true;
    content.innerHTML = '<h2 id="clear-caption-content-title" class="dialog-title">清空对话记录</h2><div class="dialog-body"><p>清空后这 ' + loadCaptionLog().length + ' 条记录不再保留，无法恢复。</p></div><div class="dialog-actions"><button class="btn btn-secondary" id="clear-caption-cancel" type="button">取消</button><button class="btn btn-danger" id="clear-caption-ok" type="button">清空</button></div>';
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
  if (label) label.textContent = active ? '正在听' : '点一下开始听';
}
function startListening() {
  if (typeof SpeechRec === 'undefined') return;
  if (!SpeechRec.isSupported()) { showBanner('这个浏览器不支持语音识别，请用打字或短语', 'error'); return; }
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
  if (vcState.tab === 'say') {
    var input = document.getElementById('reply-input');
    if (input) input.focus();
  } else {
    var tab = document.getElementById('tab-' + (vcState.tab || 'listen'));
    if (tab) tab.focus();
  }
}

/* ---------- Folder tabs ---------- */
var VC_TABS = ['listen', 'say'];
function switchTab(name, focusTab) {
  if (VC_TABS.indexOf(name) < 0) name = 'listen';
  VC_TABS.forEach(function (t) {
    var tab = document.getElementById('tab-' + t);
    var pane = document.getElementById('panel-' + t);
    if (!tab || !pane) return;
    var active = t === name;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    pane.hidden = !active;
  });
  vcState.tab = name;
  if (name === 'say') {
    var input = document.getElementById('reply-input');
    if (input) input.focus();
  }
  if (focusTab) document.getElementById('tab-' + name).focus();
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
  showBoard(text);
}

/* ---------- Wiring ---------- */
function bindEvents() {
  document.getElementById('btn-mic').addEventListener('click', startListening);
  document.getElementById('btn-copy').addEventListener('click', copyCaptions);
  document.getElementById('btn-export').addEventListener('click', exportCaptions);
  document.getElementById('btn-clear-log').addEventListener('click', clearCaptions);
  VC_TABS.forEach(function (t) {
    document.getElementById('tab-' + t).addEventListener('click', function () { switchTab(t); });
  });
  document.querySelector('.vc-tabs').addEventListener('keydown', function (event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    var idx = VC_TABS.indexOf(vcState.tab || 'listen');
    var next = event.key === 'ArrowRight' ? (idx + 1) % VC_TABS.length : (idx + VC_TABS.length - 1) % VC_TABS.length;
    event.preventDefault();
    switchTab(VC_TABS[next], true);
  });
  document.getElementById('board-close').addEventListener('click', hideBoard);
  document.getElementById('board-copy').addEventListener('click', function () { copyText(vcState.boardText); });
  document.getElementById('board').addEventListener('click', function (event) {
    if (event.target === this) hideBoard();
  });
  document.getElementById('reply-form').addEventListener('submit', function (event) { event.preventDefault(); sendReply(); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !document.getElementById('board').hidden) { hideBoard(); }
  });
}

function initVideoCall() {
  if (typeof SpeechRec !== 'undefined') {
    SpeechRec.onResult(function (text, isFinal) {
      appendCaption(text, isFinal);
      setVoiceState(isFinal ? 'listening' : 'receiving');
    });
    SpeechRec.onError(function (code, msg) { appendCaption(msg, true); vibrate([30, 60, 30]); });
    SpeechRec.onState(function (state, msg) {
      if (state === 'listening') { vibrate(20); setVoiceState('listening'); }
      else if (state === 'starting') setVoiceState('starting');
      else if (state === 'error') setVoiceState('error', msg);
      else if (state === 'idle') setVoiceState('idle');
      syncMicButton();
    });
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () { window.speechSynthesis.getVoices(); };
  }
  renderSavedCaptions();
  bindEvents();
  switchTab('listen');
  syncMicButton();
  setVoiceState('idle');
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initVideoCall);
else initVideoCall();
