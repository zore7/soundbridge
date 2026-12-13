/* Shared scenario content and renderer. General preparation guidance, not official instructions. */
var GUIDE_CONTENT = {
  medical: {
    title: '就医指南', subtitle: '提前准备症状信息，确认挂号、问诊、检查和取药中的关键内容。',
    note: '以下内容用于沟通准备，不构成诊断或医疗建议。急症请立即联系当地急救服务；具体流程以就诊医院为准。',
    category: 'medical',
    prepare: ['证件、医保凭证和预约信息', '正在使用的药物及药物过敏史', '症状开始时间、变化和既往检查资料', '一位可协助沟通的家人或朋友（如需要）'],
    steps: [
      ['确认挂号信息', '提前查看科室、日期、院区与取号方式。到院后可用文字说明预约信息。'],
      ['说明沟通需求', '分诊或问诊时出示沟通偏好卡，请对方面对你、写下关键信息。'],
      ['确认诊疗内容', '请医生写下诊断、检查项目、注意事项；没看懂就继续追问。'],
      ['核对药物与复诊', '取药时核对药名、剂量、时间和禁忌，确认复诊时间与报告获取方式。']
    ]
  },
  government: {
    title: '政务指南', subtitle: '先核实办理渠道和材料，再记录窗口、编号与下一步。',
    note: '本页只提供通用准备建议，不代表具体办事承诺。材料、费用、时限和优惠政策以当地主管部门最新公布为准。',
    category: 'gov',
    prepare: ['确认事项名称、办理机构和线上办理入口', '按官方清单准备证件、照片与申请材料', '记录预约号或受理编号', '需要协助时提前询问文字交流或手语服务'],
    steps: [
      ['先查官方要求', '通过当地政府官网或政务服务平台的官方页面核对材料，不以陌生帖子为准。'],
      ['取号并说明需求', '向工作人员出示沟通偏好卡，约定文字提示或叫号提醒方式。'],
      ['逐项核对材料', '请对方写明缺少的材料、补交方式、办理时限和查询渠道。'],
      ['保存办理凭证', '保留受理单和编号；后续查询优先使用官方平台或窗口。']
    ]
  },
  employment: {
    title: '就业指南', subtitle: '提前约定面试与工作中的沟通方式，把任务和反馈落实到文字。',
    note: '本页用于求职与职场沟通准备。具体招聘要求、合理便利和劳动权益请向用人单位、当地人社部门或专业机构核实。',
    category: 'work',
    prepare: ['准备文字版简历、作品和可证明能力的材料', '写明方便自己的沟通方式', '面试前确认时间、地点、形式和联系人', '记录重要任务、截止时间与工作反馈'],
    steps: [
      ['求职前说明偏好', '可主动提供邮件、文字聊天等联系方式，不必等待对方猜测你的需求。'],
      ['面试前确认安排', '询问是否可以提供文字问题、实时字幕或其他可行协助。'],
      ['入职后确认任务', '把职责、交付标准、截止时间和会议纪要落实为可回看的文字。'],
      ['遇到问题留记录', '先与主管或人力资源部门沟通，保留事实记录，必要时咨询正规机构。']
    ]
  },
  education: {
    title: '学习指南', subtitle: '提前协调字幕、讲义与课堂互动，减少信息遗漏。',
    note: '本页为通用学习沟通建议。课程安排、考试便利和支持服务由所在学校或教育主管部门确认。',
    phrases: ['请提前发给我课件或讲义。', '视频课程可以配字幕吗？', '请把作业要求和截止时间写下来。', '小组讨论时请用文字补充关键内容。', '这段内容我没看清，可以再展示一次吗？', '请问考试是否提供文字说明？'],
    prepare: ['提前联系教师或学校支持部门说明需求', '确认课程是否提供字幕、讲义或录播', '约定作业通知和课堂提问的文字渠道', '重要安排保存文字记录并及时确认'],
    steps: [
      ['课前沟通', '说明自己需要字幕、讲义或面对教师读唇等具体支持。'],
      ['课中减少遗漏', '选择能看清教师与课件的位置，请同学或教师补充关键文字。'],
      ['课后核对要求', '用文字确认作业、考试和截止时间，不仅依赖口头通知。'],
      ['反馈实际效果', '说明哪些支持有效、哪些仍有问题，与学校协商可持续的安排。']
    ]
  }
};

function loadLocal(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    var value = JSON.parse(raw);
    return value === null || value === undefined ? fallback : value;
  } catch (e) { return fallback; }
}
function saveLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
function checklistKey(key) { return 'hearingAid_checklist_' + key; }
function tripKey(key) { return 'hearingAid_trip_' + key; }

/* Progress line: "3/4 已准备" next to the section heading. */
function updateProgress(key) {
  var el = document.getElementById('prepare-progress');
  if (!el) return;
  var saved = loadLocal(checklistKey(key), {});
  var boxes = document.querySelectorAll('#guide-prepare input[type="checkbox"]');
  var done = 0;
  boxes.forEach(function (box) { if (saved[box.dataset.item] === true) done++; });
  el.textContent = done + '/' + boxes.length + ' 已准备';
}

function renderChecklist(key, items) {
  var list = document.getElementById('guide-prepare');
  if (!list) return;
  list.classList.add('is-checkable');
  var saved = loadLocal(checklistKey(key), {});
  items.forEach(function (text, index) {
    var li = document.createElement('li');
    var label = document.createElement('label');
    label.className = 'checkbox-label';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.item = 'p' + index;
    box.checked = saved['p' + index] === true;
    box.addEventListener('change', function () {
      var current = loadLocal(checklistKey(key), {});
      current['p' + index] = box.checked;
      saveLocal(checklistKey(key), current);
      updateProgress(key);
    });
    var span = document.createElement('span');
    span.textContent = text;
    label.appendChild(box);
    label.appendChild(span);
    li.appendChild(label);
    list.appendChild(li);
  });
  var title = document.querySelector('#guide-prepare') ? document.querySelector('.section-title') : null;
  var progress = document.createElement('span');
  progress.className = 'check-progress';
  progress.id = 'prepare-progress';
  if (title && !document.getElementById('prepare-progress')) title.appendChild(progress);
  updateProgress(key);
}

var TRIP_FIELDS = [
  ['window', '窗口号', '例如 3 号窗口'],
  ['number', '受理编号', '例如 20261214-007'],
  ['missing', '还缺什么材料', '例如 身份证复印件'],
  ['next', '下一步', '例如 等短信通知']
];

function renderTripRecord(key) {
  var root = document.querySelector('[data-guide-content]');
  var phrasesSection = document.getElementById('guide-phrases');
  if (!root || !phrasesSection) return;
  var section = document.createElement('section');
  section.className = 'section';
  section.id = 'trip-record';
  section.innerHTML = '<h2 class="section-title">本趟要记的</h2>' +
    '<p class="section-intro">窗口号、受理编号、缺什么材料、下一步。填了就存在本机，复制出来可以直接发给别人。</p>' +
    '<div class="trip-grid" id="trip-grid"></div>' +
    '<div class="inline-actions no-print"><button class="btn btn-secondary" id="trip-copy" type="button">复制这四项</button>' +
    '<button class="btn btn-ghost" id="trip-clear" type="button">清空</button></div>';
  root.insertBefore(section, phrasesSection.closest('.section'));

  var saved = loadLocal(tripKey(key), {});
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
    input.placeholder = field[2];
    input.value = saved[field[0]] || '';
    input.addEventListener('input', function () {
      var current = loadLocal(tripKey(key), {});
      current[field[0]] = input.value;
      saveLocal(tripKey(key), current);
    });
    wrap.appendChild(label);
    wrap.appendChild(input);
    grid.appendChild(wrap);
  });

  document.getElementById('trip-copy').addEventListener('click', function () {
    var data = loadLocal(tripKey(key), {});
    var lines = TRIP_FIELDS.map(function (field) {
      var value = (data[field[0]] || '').trim();
      return value ? field[1] + '：' + value : '';
    }).filter(Boolean);
    if (!lines.length) { showBanner('还没有填写内容', 'info'); return; }
    copyText(lines.join('\n'));
  });
  document.getElementById('trip-clear').addEventListener('click', function () {
    saveLocal(tripKey(key), {});
    TRIP_FIELDS.forEach(function (field) {
      var input = document.getElementById('trip-' + field[0]);
      if (input) input.value = '';
    });
    showBanner('本趟记录已清空', 'success');
  });
}

function renderGuide(key) {
  var guide = GUIDE_CONTENT[key], root = document.querySelector('[data-guide-content]');
  if (!guide || !root) return;
  document.getElementById('guide-title').textContent = guide.title;
  document.getElementById('guide-subtitle').textContent = guide.subtitle;
  document.getElementById('guide-note').textContent = guide.note;

  renderChecklist(key, guide.prepare);

  var steps = document.getElementById('guide-steps');
  guide.steps.forEach(function (item, index) {
    var li=document.createElement('li');li.className='step-item';
    var number=document.createElement('span');number.className='step-number';number.textContent=('0'+(index+1)).slice(-2);number.setAttribute('aria-hidden','true');
    var content=document.createElement('div');content.className='step-content';
    var title=document.createElement('h3');title.textContent=item[0];
    var desc=document.createElement('p');desc.textContent=item[1];
    content.appendChild(title);content.appendChild(desc);li.appendChild(number);li.appendChild(content);steps.appendChild(li);
  });

  var phrases = guide.phrases || (typeof PHRASES !== 'undefined' ? PHRASES.filter(function(p){return p.category===guide.category;}).slice(0,6).map(function(p){return p.text;}) : []);
  var phraseRoot=document.getElementById('guide-phrases');
  phrases.forEach(function(text){
    var btn=document.createElement('button');btn.type='button';btn.className='guide-phrase';btn.textContent=text;btn.title='点击朗读这句话';btn.setAttribute('aria-label','朗读：'+text);
    btn.addEventListener('click',function(){if(window.speechSynthesis){window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.85;window.speechSynthesis.speak(u);}});
    phraseRoot.appendChild(btn);
  });

  renderTripRecord(key);
}
