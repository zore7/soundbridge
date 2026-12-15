/* Conversation page: captions + typed reply. Phrase cards live on their own page. */
var vcState = { speakerEnabled: true, customReturnFocus: null, boardText: '', tab: 'listen' };
var CAPTION_LOG_KEY = 'hearingAid_caption_log';
var CAPTION_LIMIT = 50;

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
  return typeof sbTtsSupported === "function" && sbTtsSupported();
}
function speakText(text) {
  if (typeof sbSpeakText !== "function") return "unsupported";
  return sbSpeakText(text, vcState.speakerEnabled);
}

/* ---------- Voice state: the orb and the words under it ---------- */
var VOICE_TEXT = {
  idle: '尚未开始。点击麦克风开始聆听。',
  starting: '正在启动…',
  listening: '正在聆听…',
  receiving: '对方说话中…',
  retry: '未识别到语音，继续聆听…',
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
  divider.innerHTML = '<span class="vc-cap-time">历史记录</span><span class="vc-cap-text">' + list.length + ' 条</span>';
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
  if (!text) { showBanner('暂无可复制内容。', 'info'); return; }
  copyText(text);
}
function exportCaptions() {
  var text = captionText();
  if (!text) { showBanner('暂无可导出内容。', 'info'); return; }
  var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '声桥-对话记录.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  showBanner('已导出。', 'success');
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
    hint.textContent = '字幕将显示在这里。最近 50 条记录保存在本机。';
    log.appendChild(hint);
    saveCaptionLog([]);
    showBanner('记录已清空。', 'success');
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
  if (label) label.textContent = active ? '正在聆听…' : '开始聆听';
}
var PRIVACY_NOTICE_KEY = 'hearingAid_privacy_notice_seen';
function startListening() {
  if (typeof SpeechRec === 'undefined') return;
  if (!SpeechRec.isSupported()) { showBanner('当前浏览器不支持语音识别。', 'error'); return; }
  /* 首次收听时提醒一次：识别由浏览器提供，可能联网；字幕记录存本机。 */
  if (!SpeechRec.isActive()) {
    var seen = false;
    try { seen = localStorage.getItem(PRIVACY_NOTICE_KEY) === '1'; } catch (e) {}
    if (!seen) {
      showBanner('语音识别由浏览器提供，部分浏览器会联网处理。记录保存在本机。', 'info', 7000);
      try { localStorage.setItem(PRIVACY_NOTICE_KEY, '1'); } catch (e) {}
    }
  }
  SpeechRec.toggle();
  vibrate(20);
}

/* ---------- Big-text board ---------- */
function showBoard(text, status) {
  if (!text) return;
  vcState.boardText = text;
  var board = document.getElementById('board');
  document.getElementById('board-text').textContent = text;
  var statusEl = document.getElementById('board-status');
  if (statusEl) statusEl.textContent = status || '';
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
  /* 朗读和收听互斥：正在收听时先停识别，避免手机听见自己的朗读。 */
  var stoppedListening = false;
  if (typeof SpeechRec !== 'undefined' && SpeechRec.isActive()) {
    SpeechRec.stop();
    stoppedListening = true;
    syncMicButton();
    setVoiceState('idle', '已停止聆听。');
  }
  var result = speakText(text);
  var status;
  if (result === 'spoken') {
    status = '正在朗读…';
  } else if (result === 'disabled') {
    status = '朗读已关闭。';
  } else {
    status = '当前浏览器不支持朗读。';
  }
  showBoard(text, status);
  vibrate(20);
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
    if (['ArrowRight','ArrowLeft','Home','End'].indexOf(event.key) === -1) return;
    var idx = VC_TABS.indexOf(vcState.tab || 'listen');
    var next = event.key === 'Home' ? 0 : event.key === 'End' ? VC_TABS.length - 1 : event.key === 'ArrowRight' ? (idx + 1) % VC_TABS.length : (idx + VC_TABS.length - 1) % VC_TABS.length;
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
