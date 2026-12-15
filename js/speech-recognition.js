/* Speech recognition: one press keeps listening. Silence or a dropped session
   restarts quietly; only a real failure (mic denied, service unreachable) stops it. */
var SpeechRec = (function () {
  'use strict';
  var _instance = null, _listening = false;
  var _want = false;          /* user asked to listen; stays true across auto-restarts */
  var _fatal = false;         /* a real failure happened; do not auto-restart */
  var _restartTimer = null;
  var _quickEnds = 0;         /* sessions that died fast without any result */
  var _gotResult = false;
  var _startedAt = 0;
  var _resultCb = null, _errorCb = null, _stateCb = null;
  var _SpeechRecCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

  var FATAL_MESSAGES = {
    network: '语音服务连不上。换个浏览器试试（比如 Edge），或者用打字和短语。',
    'not-allowed': '麦克风权限未开启。请在浏览器设置中允许后重试。',
    'audio-capture': '没找到能用的麦克风。',
    'service-not-allowed': '这个浏览器不让网页用语音识别。换个浏览器试试（比如 Edge）。',
    'language-not-supported': '当前浏览器不支持中文语音识别。'
  };

  function _fireResult(text, isFinal) { if (typeof _resultCb === 'function') _resultCb(text, !!isFinal); }
  function _fireError(code, msg) { if (typeof _errorCb === 'function') _errorCb(code, msg); }
  function _fireState(state, msg) { if (typeof _stateCb === 'function') _stateCb(state, msg); }
  function _isSupported() { return !!_SpeechRecCtor; }

  function _fail(code, msg) {
    _want = false; _fatal = true; _listening = false;
    if (_restartTimer) { clearTimeout(_restartTimer); _restartTimer = null; }
    _fireError(code, msg);
    _fireState('error', msg);
  }

  function _newSession() {
    var rec = new _SpeechRecCtor();
    rec.lang = 'zh-CN'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    _startedAt = Date.now();
    rec.onstart = function () { _fireState('listening', '正在聆听…'); };
    rec.onresult = function (event) {
      _gotResult = true; _quickEnds = 0;
      var interim = '';
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var result = event.results[i];
        if (!result || !result[0]) continue;
        if (result.isFinal) {
          var finalText = result[0].transcript.trim();
          if (finalText) _fireResult(finalText, true);
        } else {
          interim += result[0].transcript;
        }
      }
      var interimText = interim.trim();
      if (interimText) _fireResult(interimText, false);
    };
    rec.onerror = function (event) {
      var msg = FATAL_MESSAGES[event.error];
      if (msg) { _fail(event.error, msg); return; }
      /* no-speech / aborted: not a failure. onend will quietly restart. */
    };
    rec.onend = function () {
      if (_instance === rec) _instance = null;
      if (_fatal || !_want) { _listening = false; if (!_fatal) _fireState('idle', ''); return; }
      /* The browser ended the session on its own (silence, timeout). Keep listening. */
      if (!_gotResult && Date.now() - _startedAt < 1500) {
        _quickEnds += 1;
        if (_quickEnds >= 6) {
          _fail('unstable', '语音识别一直连不稳。换个浏览器试试（比如 Edge），或者用打字和短语。');
          return;
        }
      } else {
        _quickEnds = 0;
      }
      _gotResult = false;
      _restartTimer = setTimeout(function () {
        _restartTimer = null;
        if (_want && !_fatal) _newSession();
      }, 300);
    };
    _instance = rec;
    try { rec.start(); _listening = true; }
    catch (e) {
      _instance = null;
      _fail('start-failed', '语音识别启动失败，请重试。');
    }
  }

  function start() {
    if (!_isSupported()) {
      _fireError('unsupported', '当前浏览器不支持语音识别。');
      _fireState('error', '当前浏览器不支持语音识别。');
      return;
    }
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      _fireError('https-required', '请用 https 地址打开这个页面，才能用语音识别。');
      _fireState('error', '语音识别需要 HTTPS 连接。');
      return;
    }
    if (_listening) return;
    if (typeof sbCancelSpeech === 'function') sbCancelSpeech(); else if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (_instance) { var old = _instance; _instance = null; old.onend = null; old.onerror = null; try { old.abort(); } catch (e) {} }
    _want = true; _fatal = false; _quickEnds = 0; _gotResult = false;
    _fireState('starting', '正在启动…');
    _newSession();
  }

  /* onStopped 可选：等识别真正结束（onend，麦克风/音频焦点已释放）再回调，
     供「停识别后立刻朗读」的入口使用，避免朗读首字被音频切换吃掉；
     onend 迟迟不来时 500ms 超时兜底，回调只触发一次。 */
  function stop(onStopped) {
    _want = false; _fatal = false;
    if (_restartTimer) { clearTimeout(_restartTimer); _restartTimer = null; }
    var current = _instance;
    _instance = null; _listening = false;
    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      if (typeof onStopped === 'function') onStopped();
    };
    if (current) {
      current.onerror = function () {};
      current.onend = finish;
      try { current.abort(); } catch (e1) { try { current.stop(); } catch (e2) {} }
      setTimeout(finish, 500);
    } else {
      finish();
    }
    _fireState('idle', '');
  }

  return {
    isSupported: _isSupported,
    start: start,
    stop: stop,
    toggle: function () { if (_listening || _want) stop(); else start(); },
    isActive: function () { return _listening || _want; },
    onResult: function (fn) { _resultCb = fn; },
    onError: function (fn) { _errorCb = fn; },
    onState: function (fn) { _stateCb = fn; }
  };
})();
