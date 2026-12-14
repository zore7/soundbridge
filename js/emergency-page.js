/* 紧急求助 page: a short list of lines that must be easy to hit under stress. */
var EMERGENCY_PHRASES = [
  '我是听障人士，请用文字和我交流。',
  '请帮帮我，我需要帮助。',
  '我听不见，请写下来告诉我。',
  '我身体不舒服，需要看医生。',
  '请帮我拨打 120。',
  '请帮我拨打 110。'
];
var emUtterance = null;

function emSpeak(text) {
  if (!(window.speechSynthesis && window.SpeechSynthesisUtterance)) return;
  var synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) synth.cancel();
  var utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'zh-CN';
  utterance.rate = 0.85;
  var voices = synth.getVoices() || [];
  var zh = voices.filter(function (v) { return v && v.lang && v.lang.toLowerCase().indexOf('zh') === 0; });
  var local = zh.filter(function (v) { return v.localService; });
  if (local.length) utterance.voice = local[0];
  else if (zh.length) utterance.voice = zh[0];
  utterance.onend = function () { if (emUtterance === utterance) emUtterance = null; };
  utterance.onerror = function () { if (emUtterance === utterance) emUtterance = null; };
  emUtterance = utterance;
  try { synth.speak(utterance); }
  catch (e) { emUtterance = null; }
}

function emShowBoard(text) {
  document.getElementById('board-text').textContent = text;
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
    say.setAttribute('aria-label', '念出来：' + text);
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
  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () { copyText(btn.getAttribute('data-copy-text')); });
  });
  if (window.speechSynthesis) window.speechSynthesis.getVoices();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initEmergency);
else initEmergency();
