/* Shared scenario content and renderer. General preparation guidance, not official instructions. */
var GUIDE_CONTENT = {
  medical: {
    title: '就医指南', subtitle: '出门前把要问的想好，看病时把医生的话问清楚。',
    note: '这一页只帮你准备怎么沟通，不能代替看医生。情况紧急请马上打 120；具体流程以医院为准。',
    category: 'medical',
    prepare: ['带好身份证、医保卡和预约信息', '把正在吃的药和过敏的药记下来', '想好症状从什么时候开始、有什么变化', '需要的话，请一位家人或朋友陪着'],
    steps: [
      ['先看清挂的是哪一科', '提前查好科室、日期、院区和取号方式。到了医院，可以直接把预约信息给工作人员看。'],
      ['让医生知道怎么和你沟通', '看病时拿出沟通偏好卡，请医生面对你，把重要的信息写下来。'],
      ['把医生的话问清楚', '请医生写下是什么病、要做哪些检查、要注意什么。没看懂就继续问。'],
      ['拿药时再对一遍', '核对药名、一次吃多少、什么时候吃、有什么不能吃的。问清楚什么时候复诊、报告怎么取。']
    ]
  },
  government: {
    title: '政务指南', subtitle: '先查清楚带什么、去哪里办，办完记下窗口和编号。',
    note: '这一页只帮你提前准备。要带什么、收多少钱、多久办完，以当地部门的最新通知为准。',
    category: 'gov',
    prepare: ['先确认这件事叫什么、去哪个部门办、能不能网上办', '按官方清单把证件、照片和材料备齐', '记下预约号或受理编号', '需要帮忙时，提前问能不能用文字或手语沟通'],
    steps: [
      ['先查官方怎么说', '到当地政府官网或政务服务平台核对要带的材料，不要只看网上的帖子。'],
      ['取号时说明情况', '把沟通偏好卡给工作人员看，约定好用文字提醒还是叫号。'],
      ['材料一样一样对', '请工作人员写清楚还缺什么、怎么补交、多久能办好、以后怎么查。'],
      ['把凭证留好', '受理单和编号收好，以后查询用官方平台或窗口。']
    ]
  },
  employment: {
    title: '就业指南', subtitle: '面试和上班前，先说清楚怎么沟通最方便，重要的事都留成文字。',
    note: '这一页只帮你提前准备。招聘要求和劳动权益，以公司、当地人社部门或专业机构的答复为准。',
    category: 'work',
    prepare: ['准备一份文字版简历和能证明能力的材料', '想清楚哪种沟通方式对自己最方便', '面试前确认时间、地点、形式和联系人', '把重要任务、截止时间和工作反馈记下来'],
    steps: [
      ['投简历时就说清楚', '可以主动留下邮箱或文字聊天方式，不用等对方猜你需要什么。'],
      ['面试前问一句', '问对方能不能用文字出题、提供实时字幕，或者别的帮忙方式。'],
      ['上班后把任务写清楚', '职责、做到什么程度、什么时候交、开会说了什么，都留成能回头看的文字。'],
      ['遇到问题先留证据', '先跟主管或人事沟通，把事情记下来，必要时找正规机构咨询。']
    ]
  },
  education: {
    title: '学习指南', subtitle: '上课前说清楚需要什么，课上少漏掉内容。',
    note: '这一页只帮你提前准备。课程安排、考试便利和支持服务，以学校和教育局的答复为准。',
    phrases: ['请提前把课件或讲义发给我。', '视频课能配字幕吗？', '请把作业要求和交的日期写下来。', '小组讨论时，请把重要的内容用文字发一下。', '这段我没看清，能再放一遍吗？', '考试会提供文字说明吗？'],
    prepare: ['提前跟老师或学校说明自己需要什么', '问清楚课程有没有字幕、讲义或录播', '约定好作业通知和课堂提问用文字发', '重要的安排留成文字，再确认一遍'],
    steps: [
      ['上课前说清楚', '告诉老师自己需要字幕、讲义，或者要看着老师说话。'],
      ['上课时坐得看清一点', '坐在能看清老师和课件的地方，请同学或老师把重点用文字发一下。'],
      ['下课后再确认一遍', '用文字确认作业、考试和交的日期，不要只听口头通知。'],
      ['说说哪些管用', '告诉学校哪些方式有用、哪些还没解决，一起定一个能长期用的办法。']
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
  ['number', '办理编号', '例如 20261214-007'],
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
    '<p class="section-intro">窗口号、办理编号、还缺什么、下一步做什么。填完只存在这台手机上，复制出来可以直接发给别人。</p>' +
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
    var canSpeak=typeof sbTtsSupported==='function'&&sbTtsSupported();
    var btn=document.createElement('button');btn.type='button';btn.className='guide-phrase';btn.textContent=text;
    btn.title=canSpeak?'点击朗读这句话':'这个浏览器不能朗读';
    btn.setAttribute('aria-label',(canSpeak?'朗读：':'这句话是：')+text);
    btn.addEventListener('click',function(){
      var result=typeof sbSpeakText==='function'?sbSpeakText(text,true):'unsupported';
      if(result!=='spoken'&&typeof sbTtsFeedback==='function')sbTtsFeedback(result);
    });
    phraseRoot.appendChild(btn);
  });

  renderTripRecord(key);
}
