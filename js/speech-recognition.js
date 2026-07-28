/* ============================================================
   Speech Recognition Module — 独立语音识别模块
   听障沟通与办事支持平台

   完全私有状态，通过回调与 UI 层解耦。
   纯手动控制：用户点击开始/停止，无自动重试，无自动重启。
   识别结束后字幕保持显示，不清空。

   公开 API:
     SpeechRec.isSupported()           → boolean
     SpeechRec.start()                 → void
     SpeechRec.stop()                  → void
     SpeechRec.toggle()                → void
     SpeechRec.isActive()              → boolean
     SpeechRec.setTab(tab)             → void       ('call' | 'face')
     SpeechRec.onResult(fn)            → void       fn(text)
     SpeechRec.onError(fn)             → void       fn(code, message)
     SpeechRec.onState(fn)             → void       fn(state, message)
     SpeechRec.destroy()               → void
   ============================================================ */

var SpeechRec = (function () {
  'use strict';

  /* ============================================================
     Private State — 外部完全无法访问
     ============================================================ */
  var _instance = null;       /* 当前 SpeechRecognition 实例 */
  var _listening = false;     /* 是否正在监听 */
  var _activeTab = 'call';    /* 当前 Tab */
  var _resultCb = null;       /* onResult 回调 */
  var _errorCb = null;        /* onError 回调 */
  var _stateCb = null;        /* onState 回调 */

  /* 构造函数：iOS Safari 需 webkit 前缀 */
  var _SpeechRecCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!_SpeechRecCtor) {
    console.warn('[语音识别] 当前浏览器不支持 SpeechRecognition API（桌面端请使用 Chrome 或 Edge，移动端请使用 Safari 或 Chrome）');
  }

  /* ============================================================
     Internal Helpers
     ============================================================ */
  function _fireResult(text) {
    if (typeof _resultCb === 'function') {
      _resultCb(text);
    }
  }

  function _fireError(code, msg) {
    if (typeof _errorCb === 'function') {
      _errorCb(code, msg);
    }
  }

  function _fireState(state, msg) {
    if (typeof _stateCb === 'function') {
      _stateCb(state, msg);
    }
  }

  function _isSupported() {
    return !!_SpeechRecCtor;
  }

  /* ============================================================
     Core: Start Listening
     ============================================================ */
  function start() {
    if (!_isSupported()) {
      _fireError('unsupported', '⚠️ 你的浏览器不支持语音识别');
      _fireState('error', '⚠️ 你的浏览器不支持语音识别');
      return;
    }

    /* HTTPS 检测：移动端强制要求 HTTPS（localhost 除外） */
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      _fireError('https-required', '⚠️ 请使用 HTTPS 访问以启用语音识别');
      _fireState('error', '⚠️ 请使用 HTTPS 访问以启用语音识别');
      return;
    }

    if (_listening) return;

    /* 释放音频管道：防止 speechSynthesis 残留占用 */
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    /* 清理旧实例，防止僵尸回调污染状态 */
    if (_instance) {
      try { _instance.abort(); } catch (e) { /* 忽略 */ }
      _instance = null;
    }

    var rec = new _SpeechRecCtor();
    rec.lang = 'zh-CN';
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;

    /* ---- 生命周期回调 ---- */

    rec.onstart = function () {
      console.log('[语音识别] 已启动');
      _fireState('listening', '🎤 正在聆听...');
    };

    rec.onspeechstart = function () {
      console.log('[语音识别] 检测到语音');
    };

    rec.onspeechend = function () {
      console.log('[语音识别] 语音结束');
    };

    rec.onaudioend = function () {
      console.log('[语音识别] 音频捕获结束');
    };

    /* ---- 识别结果 ---- */
    rec.onresult = function (event) {
      var text = '';
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var r = event.results[i];
        if (r && r[0]) {
          text += r[0].transcript;
        }
      }
      console.log('[语音识别] 识别结果:', text);
      _fireResult(text);
    };

    /* ---- 错误处理 ---- */
    rec.onerror = function (event) {
      var err = event.error;
      var msg = '';

      switch (err) {
        case 'no-speech':
          /* 不致命，静默处理 */
          break;

        case 'network':
          msg = '⚠️ 无法连接语音服务，请检查网络或使用 VPN';
          break;

        case 'not-allowed':
          msg = '⚠️ 请允许麦克风权限后刷新页面';
          break;

        case 'audio-capture':
          msg = '⚠️ 未找到麦克风设备';
          break;

        case 'service-not-allowed':
          msg = '⚠️ 语音服务被阻止，请使用 HTTPS 打开页面';
          break;

        case 'aborted':
          /* 手动停止触发，正常流程，不报错 */
          break;

        case 'language-not-supported':
          msg = '⚠️ 当前浏览器不支持中文语音识别';
          break;

        default:
          msg = '⚠️ 语音识别出错: ' + err;
      }

      if (msg) {
        _fireError(err, msg);
        _fireState('error', msg);
      }

      _listening = false;

      console.warn('[语音识别] 错误:', err, msg ? '(有消息)' : '(静默)');
    };

    /* ---- 会话结束 ---- */
    rec.onend = function () {
      console.log('[语音识别] 会话结束');
      /* continuous 模式下由 Chrome 自行管理会话生命周期。
         不设置 _listening = false，保持模块状态 active。 */
    };

    /* ---- 启动 ---- */
    _instance = rec;

    try {
      rec.start();
      _listening = true;
      _fireState('starting', '🎤 正在启动语音识别...');
    } catch (e) {
      console.error('[语音识别] start() 失败:', e);
      _fireError('start-failed', '⚠️ 语音识别启动失败，请刷新页面重试');
      _fireState('error', '⚠️ 语音识别启动失败，请刷新页面重试');
      _listening = false;
      _instance = null;
    }
  }

  /* ============================================================
     Core: Stop Listening
     ============================================================ */
  function stop() {
    if (_instance) {
      /* 优先 abort() 避免触发 onend */
      try {
        _instance.abort();
      } catch (e1) {
        try {
          _instance.stop();
        } catch (e2) {
          /* 静默处理 */
        }
      }
      _instance = null;
    }

    _listening = false;
    _fireState('idle', '');
  }

  /* ============================================================
     Public API
     ============================================================ */
  return {
    isSupported: _isSupported,

    start: start,

    stop: stop,

    toggle: function () {
      if (_listening) {
        stop();
      } else {
        start();
      }
    },

    isActive: function () {
      return _listening;
    },

    setTab: function (tab) {
      _activeTab = tab;
    },

    onResult: function (fn) {
      _resultCb = fn;
    },

    onError: function (fn) {
      _errorCb = fn;
    },

    onState: function (fn) {
      _stateCb = fn;
    },

    destroy: function () {
      stop();
      _resultCb = null;
      _errorCb = null;
      _stateCb = null;
    }
  };
})();
