/* Speech recognition: explicit start/stop, persistent captions, no automatic retries. */
var SpeechRec = (function () {
  'use strict';
  var _instance = null, _listening = false;
  var _resultCb = null, _errorCb = null, _stateCb = null;
  var _SpeechRecCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

  function _fireResult(text, isFinal) { if (typeof _resultCb === 'function') _resultCb(text, !!isFinal); }
  function _fireError(code, msg) { if (typeof _errorCb === 'function') _errorCb(code, msg); }
  function _fireState(state, msg) { if (typeof _stateCb === 'function') _stateCb(state, msg); }
  function _isSupported() { return !!_SpeechRecCtor; }

  function start() {
    if (!_isSupported()) {
      _fireError('unsupported', '当前浏览器不支持语音识别，请改用面对面短语');
      _fireState('error', '当前浏览器不支持语音识别，请改用面对面短语');
      return;
    }
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      _fireError('https-required', '请使用 HTTPS 打开页面以启用语音识别');
      _fireState('error', '请使用 HTTPS 打开页面以启用语音识别');
      return;
    }
    if (_listening) return;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    if (_instance) { try { _instance.abort(); } catch (e) {} _instance = null; }
    var rec = new _SpeechRecCtor();
    rec.lang = 'zh-CN'; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
    rec.onstart = function () { _fireState('listening', '正在聆听，请开始说话'); };
    rec.onresult = function (event) {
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
      var messages = {
        network: '无法连接语音服务，请检查网络或改用面对面短语',
        'not-allowed': '请允许麦克风权限后重试',
        'audio-capture': '未找到可用麦克风',
        'service-not-allowed': '语音服务被浏览器阻止',
        'language-not-supported': '当前浏览器不支持中文语音识别'
      };
      var msg = messages[event.error];
      if (msg) { _fireError(event.error, msg); _fireState('error', msg); }
    };
    rec.onend = function () {
      /* A browser may end a continuous session. Keep caption text, but reset controls. */
      if (_instance === rec) _instance = null;
      _listening = false;
      _fireState('idle', '');
    };
    _instance = rec;
    try { rec.start(); _listening = true; _fireState('starting', '正在启动语音识别'); }
    catch (e) {
      _instance = null; _listening = false;
      _fireError('start-failed', '语音识别启动失败，请稍后重试');
      _fireState('error', '语音识别启动失败，请稍后重试');
    }
  }

  function stop() {
    var current = _instance;
    _instance = null; _listening = false;
    if (current) {
      current.onend = null;
      try { current.abort(); } catch (e1) { try { current.stop(); } catch (e2) {} }
    }
    _fireState('idle', '');
  }

  return {
    isSupported: _isSupported,
    start: start,
    stop: stop,
    toggle: function () { if (_listening) stop(); else start(); },
    isActive: function () { return _listening; },
    setTab: function () {},
    onResult: function (fn) { _resultCb = fn; },
    onError: function (fn) { _errorCb = fn; },
    onState: function (fn) { _stateCb = fn; },
    destroy: function () { stop(); _resultCb = null; _errorCb = null; _stateCb = null; }
  };
})();
