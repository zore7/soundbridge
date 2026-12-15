/* 紧急求助 page: a short list of lines that must be easy to hit under stress. */
var EMERGENCY_PHRASES = [
  '我是听障人士，请用文字和我交流。',
  '请帮帮我，我需要帮助。',
  '我听不见，请写下来告诉我。',
  '我身体不舒服，需要看医生。',
  '请帮我拨打 120。',
  '请帮我拨打 110。'
];

function emSpeak(text) {
  var result = typeof sbSpeakText === "function" ? sbSpeakText(text, true) : "unsupported";
  if (result !== "spoken") {
    /* 念不出来时直接大屏显示，紧急时不能没反应。 */
    emShowBoard(text, '这个浏览器不能朗读，已整屏显示给对方看。');
    if (typeof sbTtsFeedback === "function") sbTtsFeedback(result);
  }
  return result;
}

function emShowBoard(text, status) {
  document.getElementById('board-text').textContent = text;
  var statusEl = document.getElementById('board-status');
  if (statusEl) statusEl.textContent = status || '';
  document.getElementById('board').hidden = false;
  document.getElementById('board-close').focus();
}

function initEmergency() {
  var list = document.getElementById('emergency-list');
  if (!list) return;
  EMERGENCY_PHRASES.forEach(function (text, index) {
    var note = document.createElement('div');
    note.className = 'pb-note';
    note.style.setProperty('--tilt', (index % 2 === 0 ? '-0.35' : '0.35') + 'deg');

    var say = document.createElement('button');
    say.type = 'button';
    say.className = 'pb-note-text';
    say.textContent = text;
    say.setAttribute('aria-label', (typeof sbTtsSupported === 'function' && sbTtsSupported() ? '念出来：' : '大屏显示：') + text);
    say.addEventListener('click', function () {
      emSpeak(text);
      note.classList.add('is-speaking');
      setTimeout(function () { note.classList.remove('is-speaking'); }, 200);
    });

    var side = document.createElement('div');
    side.className = 'pb-note-side';
    var big = document.createElement('button');
    big.type = 'button';
    big.className = 'pb-note-del';
    big.textContent = '大屏';
    big.setAttribute('aria-label', '大屏显示：' + text);
    big.addEventListener('click', function () { emShowBoard(text); });
    side.appendChild(big);

    note.appendChild(say);
    note.appendChild(side);
    list.appendChild(note);
  });

  document.getElementById('board-close').addEventListener('click', function () {
    document.getElementById('board').hidden = true;
    var first = document.querySelector('#emergency-list .pb-note-text');
    if (first) first.focus();
  });
  document.getElementById('board-copy').addEventListener('click', function () {
    copyText(document.getElementById('board-text').textContent || '');
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') document.getElementById('board').hidden = true;
  });
  /* 复制按钮由 app.js 的 initCopyText() 统一绑定，这里不再重复绑定。 */
  if (typeof sbTtsSupported === 'function' && !sbTtsSupported()) {
    var subtitle = document.querySelector('.page-subtitle');
    if (subtitle) subtitle.textContent = '这个浏览器不能朗读。点一句话或「大屏」，把字放大给对方看。';
  }
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initEmergency);
else initEmergency();
