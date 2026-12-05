// 古文朗读页交互（古诗文朗读）：播放「原句 → 词条 → 译文」、词条卡、打印
// 依赖页面里的 window.GWDOC（build-guwen.cjs 生成）
(function () {
  'use strict';

  var DOC = window.GWDOC || { lines: [], notes: [] };
  var GAP = typeof DOC.gap === 'number' ? DOC.gap : 0.45;

  var audio = document.getElementById('main');
  var autoBtn = document.getElementById('autoRead');
  var autoLabel = autoBtn ? autoBtn.querySelector('.alabel') : null;
  var prevBtn = document.getElementById('readPrev');
  var nextBtn = document.getElementById('readNext');
  var stat = document.getElementById('gwstat');
  var showZh = document.getElementById('showZh');
  var plainMode = document.getElementById('plainMode');
  var lines = Array.prototype.slice.call(document.querySelectorAll('.gw-line'));
  var card = document.getElementById('gwc');
  var cardBody = document.getElementById('gwcBody');
  var cardClose = document.getElementById('gwcClose');
  var titleEl = document.querySelector('.txtitle');

  var steps = [];          // [{li, src, kind}]
  var stepIdx = -1;
  var curLine = 0;         // 当前句（0 基）
  var playing = false;     // 正在播一段
  var paused = false;
  var continuous = false;  // 自动朗读：播完一句继续下一句
  var token = 0;           // 防止旧的 canplaythrough 回调抢播
  var gapTimer = null;

  function pad2(n) { return String(n).padStart(2, '0'); }

  function buildSteps() {
    steps = [];
    var plain = !!(plainMode && plainMode.checked);
    // 第一步：标题 + 朝代 + 作者
    if (DOC.title) steps.push({ li: -1, src: DOC.title, kind: 't' });
    DOC.lines.forEach(function (l, li) {
      steps.push({ li: li, src: l.s, kind: 's' });
      if (!plain) {
        (l.c || []).forEach(function (src) { steps.push({ li: li, src: src, kind: 'c' }); });
        if (l.z) steps.push({ li: li, src: l.z, kind: 'z' });
      }
    });
  }

  function setStat() {
    if (stat) stat.textContent = curLine < 0 ? '标题' : '第 ' + (curLine + 1) + ' / ' + DOC.lines.length + ' 句';
    if (prevBtn) prevBtn.disabled = curLine <= 0;
    if (nextBtn) nextBtn.disabled = curLine >= DOC.lines.length - 1;
  }

  function highlight(li) {
    lines.forEach(function (el, i) { el.classList.toggle('playing', i === li); });
    if (titleEl) titleEl.classList.toggle('playing', li < 0);
  }

  function clearHighlight() {
    lines.forEach(function (el) { el.classList.remove('playing'); });
    if (titleEl) titleEl.classList.remove('playing');
  }

  function setAutoLabel(t) { if (autoLabel) autoLabel.textContent = t; }

  function firstStepOfLine(li) {
    for (var i = 0; i < steps.length; i++) if (steps[i].li === li) return i;
    return -1;
  }

  function stopAll(keepHighlight) {
    clearTimeout(gapTimer);
    gapTimer = null;
    token++;
    try { audio.pause(); } catch (e) { /* ignore */ }
    audio.removeAttribute('src');
    playing = false;
    paused = false;
    continuous = false;
    setAutoLabel('▶ 自动朗读');
    if (!keepHighlight) clearHighlight();
  }

  function playStep(i) {
    if (i < 0 || i >= steps.length) { stopAll(); return; }
    stepIdx = i;
    var st = steps[i];
    curLine = st.li;
    setStat();
    highlight(st.li);
    playing = true;
    paused = false;
    var my = ++token;
    audio.src = st.src;
    audio.playbackRate = currentRate();
    audio.load();
    var started = false;
    function go() {
      if (started || my !== token) return;
      started = true;
      audio.play().catch(function () { /* ignore */ });
    }
    audio.addEventListener('canplaythrough', go, { once: true });
    setTimeout(go, 4000); // 兜底：网慢也先试着播
  }

  function nextStep() {
    var next = stepIdx + 1;
    if (next >= steps.length) { stopAll(); return; }
    // 手动点句：播完这一句就停
    if (!continuous && steps[next].li !== curLine) { stopAll(); return; }
    gapTimer = setTimeout(function () { playStep(next); }, GAP * 1000);
  }

  audio.addEventListener('ended', nextStep);

  function startAt(li, cont) {
    stopAll(true);
    buildSteps();
    continuous = !!cont;
    setAutoLabel(cont ? '⏸ 暂停' : '▶ 自动朗读');
    var i;
    if (cont && li <= 0 && DOC.title) i = 0;   // 自动朗读从“标题+朝代+作者”开始
    else i = firstStepOfLine(Math.max(0, Math.min(li, DOC.lines.length - 1)));
    if (i >= 0) playStep(i);
  }

  function togglePause() {
    if (!playing) { startAt(curLine, true); return; }
    if (paused) {
      paused = false;
      setAutoLabel('⏸ 暂停');
      audio.play().catch(function () { /* ignore */ });
    } else {
      paused = true;
      setAutoLabel('▶ 继续');
      try { audio.pause(); } catch (e) { /* ignore */ }
    }
  }

  function currentRate() {
    var on = document.querySelector('.rate button.on');
    return on ? Number(on.getAttribute('data-rate')) || 1 : 1;
  }

  // ---------- 事件 ----------
  if (autoBtn) autoBtn.addEventListener('click', function () {
    if (!playing || !continuous) startAt(curLine, true);
    else togglePause();
  });

  if (prevBtn) prevBtn.addEventListener('click', function () {
    if (curLine <= 0) return;
    startAt(curLine - 1, false);
  });

  if (nextBtn) nextBtn.addEventListener('click', function () {
    if (curLine >= DOC.lines.length - 1) return;
    startAt(curLine + 1, false);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.rate button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.rate button'), function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      audio.playbackRate = currentRate();
    });
  });

  if (showZh) showZh.addEventListener('change', function () {
    document.body.classList.toggle('no-zh', !showZh.checked);
  });

  if (plainMode) plainMode.addEventListener('change', function () {
    var was = curLine;
    var wasPlaying = playing;
    var wasContinuous = continuous;
    if (playing) stopAll(true);
    buildSteps();
    curLine = was;
    setStat();
    if (wasPlaying) startAt(was, wasContinuous);
  });

  // 点句子：播这一句（原句 → 词条 → 译文）
  lines.forEach(function (el, li) {
    el.addEventListener('click', function (ev) {
      if (ev.target.closest('.gw-w')) return; // 点词走词条卡
      startAt(li, false);
    });
  });

  // 点标题：播「标题 + 朝代 + 作者」
  if (titleEl) titleEl.addEventListener('click', function () {
    if (!DOC.title) return;
    stopAll(true);
    buildSteps();
    continuous = false;
    setAutoLabel('▶ 自动朗读');
    playStep(0);
  });

  // 空格 / 方向键
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (e.code === 'Space') { e.preventDefault(); togglePause(); return; }
    if (e.key === 'ArrowRight' && nextBtn && !nextBtn.disabled) { e.preventDefault(); nextBtn.click(); return; }
    if (e.key === 'ArrowLeft' && prevBtn && !prevBtn.disabled) { e.preventDefault(); prevBtn.click(); return; }
    if (e.key === 'Escape') hideCard();
  });

  // ---------- 词条卡 ----------
  var TYPE_LABEL = { gu: '古今异义', tong: '通假字', huo: '词类活用', ci: '词义' };
  var TYPE_CLASS = { gu: 'tag-gu', tong: 'tag-tong', huo: 'tag-huo', ci: 'tag-ci' };
  var activeWord = null;

  function showCard(idx, el) {
    var n = DOC.notes[idx];
    if (!n || !card || !cardBody) return;
    if (activeWord) activeWord.classList.remove('on');
    activeWord = el;
    el.classList.add('on');

    var html = '';
    html += '<h4>' + esc(n.w) + '<span class="' + (TYPE_CLASS[n.type] || 'tag-gu') + '">' + (TYPE_LABEL[n.type] || '') + '</span></h4>';
    html += '<div class="py">' + esc(n.pinyin) + '</div>';
    html += '<div class="bd">';
    html += '<span><b>古义</b> ' + esc(n.gloss) + '</span>';
    html += '</div>';
    if (n.use) html += '<p class="use">' + esc(n.use) + '</p>';
    if (n.audio) html += '<button class="btn ghost play" type="button" id="gwcPlay">▶ 听这段解析</button>';
    cardBody.innerHTML = html;
    card.classList.add('on');
    card.setAttribute('aria-hidden', 'false');

    var p = document.getElementById('gwcPlay');
    if (p) p.addEventListener('click', function () { playCardAudio(n.audio); });
    if (n.audio) playCardAudio(n.audio);
  }

  function playCardAudio(src) {
    stopAll(true);
    var my = ++token;
    audio.src = src;
    audio.load();
    var started = false;
    function go() { if (!started && my === token) { started = true; audio.play().catch(function () { /* ignore */ }); } }
    audio.addEventListener('canplaythrough', go, { once: true });
    setTimeout(go, 3000);
  }

  function hideCard() {
    if (!card) return;
    card.classList.remove('on');
    card.setAttribute('aria-hidden', 'true');
    if (activeWord) { activeWord.classList.remove('on'); activeWord = null; }
  }

  document.addEventListener('click', function (e) {
    var w = e.target.closest('.gw-w');
    if (w) { showCard(Number(w.getAttribute('data-n')), w); return; }
    if (card && card.classList.contains('on') && !e.target.closest('#gwc')) hideCard();
  });

  if (cardClose) cardClose.addEventListener('click', hideCard);

  // ---------- 打印 ----------
  var printBtn = document.getElementById('printText');
  if (printBtn) {
    printBtn.addEventListener('click', function () {
      hideCard();
      document.body.classList.add('print-text');
      window.print();
    });
  }
  window.addEventListener('afterprint', function () {
    document.body.classList.remove('print-text');
  });

  // ---------- 右侧导航 ----------
  var nav = document.getElementById('pagenav');
  var navToggle = nav ? nav.querySelector('.pn-toggle') : null;
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
    });
  }
  var topBtn = document.getElementById('pnTop');
  if (topBtn) {
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      nav.classList.remove('open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  buildSteps();
  setStat();
})();
