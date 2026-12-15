/* Scenario guide pages: all copy (subtitle, note, checklist, steps and the
   hand-picked sentences) lives in the HTML, so the page is complete even
   if this file fails to load. JS only adds enhancement: tickable checklist
   with progress, tap-to-speak + copy on sentences, and the trip record. */

function loadLocalObject(key) {
  try {
    var raw = localStorage.getItem(key);
    if (raw === null) return {};
    var value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value;
  } catch (e) { return {}; }
}
function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
function checklistKey(key) { return 'hearingAid_checklist_' + key; }
function tripKey(key) { return 'hearingAid_trip_' + key; }
/* Only boolean ticks survive; corrupt entries are ignored, never rendered. */
function loadChecklist(key) {
  var raw = loadLocalObject(checklistKey(key));
  var clean = {};
  Object.keys(raw).forEach(function (k) { if (typeof raw[k] === "boolean") clean[k] = raw[k]; });
  return clean;
}
/* Only string fields survive. */
function loadTrip(key) {
  var raw = loadLocalObject(tripKey(key));
  var clean = {};
  Object.keys(raw).forEach(function (k) { if (typeof raw[k] === "string") clean[k] = raw[k]; });
  return clean;
}

/* Progress line: "3/4 已准备" next to the section heading. */
function updateProgress(key) {
  var el = document.getElementById('prepare-progress');
  if (!el) return;
  var saved = loadChecklist(key);
  var boxes = document.querySelectorAll('#guide-prepare input[type="checkbox"]');
  var done = 0;
  boxes.forEach(function (box) { if (saved[box.dataset.item] === true) done++; });
  el.textContent = done + '/' + boxes.length + ' 已准备';
}

/* Turn the static checklist items into real checkboxes in place.
   Idempotent: items that already have a checkbox are left alone. */
function enhanceChecklist(key) {
  var list = document.getElementById('guide-prepare');
  if (!list) return;
  list.classList.add('is-checkable');
  var saved = loadChecklist(key);
  Array.prototype.forEach.call(list.querySelectorAll('li'), function (li, index) {
    if (li.querySelector('input[type="checkbox"]')) return;
    var text = li.textContent.trim();
    var label = document.createElement('label');
    label.className = 'checkbox-label';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.item = 'p' + index;
    box.checked = saved['p' + index] === true;
    box.addEventListener('change', function () {
      var current = loadChecklist(key);
      current['p' + index] = box.checked;
      saveLocal(checklistKey(key), current);
      updateProgress(key);
    });
    var span = document.createElement('span');
    span.textContent = text;
    label.appendChild(box);
    label.appendChild(span);
    li.textContent = '';
    li.appendChild(label);
  });
  var section = list.closest('.section');
  var title = section ? section.querySelector('.section-title') : null;
  if (title && !document.getElementById('prepare-progress')) {
    var progress = document.createElement('span');
    progress.className = 'check-progress';
    progress.id = 'prepare-progress';
    title.appendChild(progress);
  }
  updateProgress(key);
}

/* Sentences are static buttons: tap speaks, the 复制 button copies. */
function enhancePhrases() {
  var canSpeak = typeof sbTtsSupported === 'function' && sbTtsSupported();
  document.querySelectorAll('[data-guide-phrase]').forEach(function (btn) {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    var text = btn.textContent.trim();
    btn.title = canSpeak ? '点击朗读这句话' : '这个浏览器不能朗读，可以点旁边的复制';
    btn.setAttribute('aria-label', (canSpeak ? '朗读：' : '这句话是：') + text);
    btn.addEventListener('click', function () {
      var result = typeof sbSpeakText === 'function' ? sbSpeakText(text, true) : 'unsupported';
      if (result !== 'spoken' && typeof sbTtsFeedback === 'function') sbTtsFeedback(result);
    });
  });
  document.querySelectorAll('[data-copy-phrase]').forEach(function (btn) {
    if (btn.dataset.bound) return;
    btn.dataset.bound = 'true';
    btn.addEventListener('click', function () {
      var item = btn.closest('.guide-phrase-item');
      var phrase = item ? item.querySelector('[data-guide-phrase]') : null;
      if (phrase && typeof copyText === 'function') copyText(phrase.textContent.trim());
    });
  });
}

var TRIP_FIELDS = [
  ['window', '窗口号', '例如 3 号窗口'],
  ['number', '办理编号', '例如 20261214-007'],
  ['missing', '还缺什么材料', '例如 身份证复印件'],
  ['next', '下一步', '例如 等短信通知']
];

function renderTripRecord(key) {
  var root = document.querySelector('[data-guide-content]');
  var phrasesSection = document.getElementById('guide-phrases');
  if (!root || !phrasesSection || document.getElementById('trip-record')) return;
  var section = document.createElement('section');
  section.className = 'section';
  section.id = 'trip-record';
  section.innerHTML = '<h2 class="section-title">本趟记录</h2>' +
    '<p class="section-intro">记录保存在本机，可复制发送。</p>' +
    '<div class="trip-grid" id="trip-grid"></div>' +
    '<div class="inline-actions no-print"><button class="btn btn-secondary" id="trip-copy" type="button">复制记录</button>' +
    '<button class="btn btn-ghost" id="trip-clear" type="button">清空</button></div>';
  root.insertBefore(section, phrasesSection.closest('.section'));

  var saved = loadTrip(key);
  var grid = document.getElementById('trip-grid');
  TRIP_FIELDS.forEach(function (field) {
    var wrap = document.createElement('label');
    wrap.className = 'trip-field';
    var label = document.createElement('span');
    label.textContent = field[1];
    var input = document.createElement('input');
    input.type = 'text';
    input.id = 'trip-' + field[0];
    input.setAttribute('data-trip', field[0]);
    input.name = 'trip-' + field[0];
    input.autocomplete = 'off';
    input.placeholder = field[2];
    input.value = saved[field[0]] || '';
    input.addEventListener('input', function () {
      var current = loadTrip(key);
      current[field[0]] = input.value;
      saveLocal(tripKey(key), current);
    });
    wrap.appendChild(label);
    wrap.appendChild(input);
    grid.appendChild(wrap);
  });

  document.getElementById('trip-copy').addEventListener('click', function () {
    var data = loadTrip(key);
    var lines = TRIP_FIELDS.map(function (field) {
      var value = (data[field[0]] || '').trim();
      return value ? field[1] + '：' + value : '';
    }).filter(Boolean);
    if (!lines.length) { showBanner('暂无记录内容。', 'info'); return; }
    copyText(lines.join('\n'));
  });
  document.getElementById('trip-clear').addEventListener('click', function () {
    saveLocal(tripKey(key), {});
    TRIP_FIELDS.forEach(function (field) {
      var input = document.getElementById('trip-' + field[0]);
      if (input) input.value = '';
    });
    showBanner('记录已清空。', 'success');
  });
}

function renderGuide(key) {
  if (!document.querySelector('[data-guide-content]')) return;
  enhanceChecklist(key);
  enhancePhrases();
  renderTripRecord(key);
}
