/* 阅读学习包 · 交互脚本（无依赖） */
(function () {
  'use strict';

  var DOC = window.DOC || { words: [], phrases: [] };
  var audio = document.getElementById('main');
  var card = document.getElementById('card');
  var autoSound = document.getElementById('autoSound');
  var fx = new Audio();
  fx.preload = 'auto';

  var rate = 1;
  var currentRow = null;
  var cardEl = null;
  var hideTimer = null;
  var lastFocus = null;

  /* ---------- 右侧悬浮站内导航 ---------- */
  (function () {
    var nav = document.getElementById('pagenav');
    if (!nav) return;
    var toggle = nav.querySelector('.pn-toggle');
    var links = Array.prototype.slice.call(nav.querySelectorAll('.pn-list a[data-sec]'));
    var secs = links.map(function (a) { return document.getElementById(a.getAttribute('data-sec')); }).filter(Boolean);

    function setOpen(open) {
      nav.classList.toggle('open', open);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    if (toggle) {
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        setOpen(!nav.classList.contains('open'));
      });
    }
    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });

    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var t = document.getElementById(a.getAttribute('data-sec'));
        // 用 scrollIntoView + CSS scroll-margin-top，宽屏放大（zoom）下也准
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setOpen(false);
        setTimeout(spy, 650); // 平滑滚动结束后补一拍，高亮不用等下一个 scroll 事件
        try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) { /* ignore */ }
      });
    });

    var topBtn = nav.querySelector('.pn-top');
    if (topBtn) {
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setOpen(false);
        try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
      });
    }

    // 滚动时高亮“当前所在区块”
    function spy() {
      var thr = 130 * pageZoom;
      var idx = 0;
      secs.forEach(function (s, i) {
        if (s.getBoundingClientRect().top <= thr) idx = i;
      });
      links.forEach(function (a, i) { a.classList.toggle('on', i === idx); });
    }
    var lastSpy = 0;
    window.addEventListener('scroll', function () {
      var now = Date.now();
      if (now - lastSpy < 90) return;
      lastSpy = now;
      spy();
    }, { passive: true });
    window.addEventListener('resize', spy);
    spy();
  })();
  // 每套音频在 assets/audio/<key>/ 下，结构与默认套一致：
  //   full.mp3、title.mp3、s/NN.mp3、w/NN-word.mp3、p/NN-phrase.mp3
  // 切换时把页面上所有 [data-play] 和生词卡的音频路径换成新套的前缀，并更新按钮时长与页脚。
  var voiceSets = (DOC && DOC.sets && DOC.sets.length) ? DOC.sets : [];
  var voiceSel = document.getElementById('voiceSel');
  var voiceLineEl = document.getElementById('voiceLine');

  function relAudio(path) {
    var m = String(path || '').match(/^assets\/audio\/[^/]+\/(.+)$/);
    return m ? m[1] : path;
  }

  function applyVoice(key, persist) {
    var set = null;
    for (var i = 0; i < voiceSets.length; i += 1) {
      if (voiceSets[i].key === key) { set = voiceSets[i]; break; }
    }
    if (!set) return;

    Array.prototype.forEach.call(document.querySelectorAll('[data-play]'), function (el) {
      var rel = el.getAttribute('data-rel') || relAudio(el.getAttribute('data-play'));
      el.setAttribute('data-rel', rel);
      el.setAttribute('data-play', set.base + rel);
    });
    // 原文的句子行用 data-say（整行双击播放），换音色时同样要换路径
    Array.prototype.forEach.call(document.querySelectorAll('[data-say]'), function (el) {
      var rel = el.getAttribute('data-rel') || relAudio(el.getAttribute('data-say'));
      el.setAttribute('data-rel', rel);
      el.setAttribute('data-say', set.base + rel);
    });
    (DOC.words || []).forEach(function (w) {
      w.rel = w.rel || relAudio(w.audio);
      w.audio = set.base + w.rel;
    });
    (DOC.phrases || []).forEach(function (p) {
      p.rel = p.rel || relAudio(p.audio);
      p.audio = set.base + p.rel;
    });

    var durFull = document.querySelector('[data-dur="full"] small');
    if (durFull) durFull.textContent = set.durFull + 's';
    if (voiceLineEl) voiceLineEl.textContent = '朗读：' + set.voiceLine;
    if (voiceSel) voiceSel.value = set.key;

    if (persist) {
      try { localStorage.setItem('rp.voice', set.key); } catch (err) { /* ignore */ }
      // 正在播的是上一套的音色，切完就停，避免声音和选择对不上
      if (typeof autoStop === 'function' && readState && readState.on) autoStop();
      try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (err) { /* ignore */ }
      try { fx.pause(); fx.removeAttribute('src'); } catch (err) { /* ignore */ }
    }
  }

  if (voiceSets.length > 1) {
    var savedVoice = null;
    try { savedVoice = localStorage.getItem('rp.voice'); } catch (err) { savedVoice = null; }
    var initVoice = voiceSets[0].key;
    voiceSets.forEach(function (s) { if (s.key === savedVoice) initVoice = s.key; });
    // 没存过偏好时默认女声 ava（老页面不用重建也能生效）
    if (!savedVoice) {
      for (var vi = 0; vi < voiceSets.length; vi += 1) {
        if (voiceSets[vi].key === 'ava') { initVoice = 'ava'; break; }
      }
    }
    if (voiceSel) {
      voiceSel.value = initVoice;
      voiceSel.addEventListener('change', function () { applyVoice(voiceSel.value, true); });
    }
    applyVoice(initVoice, false);
  }

  /* ---------- 播放 ---------- */
  // 网慢时直接 play() 只响前半段：统一等 canplaythrough（整段能连续播）再开声，
  // 超时兜底先播，避免点了没反应。句子/短语走 #main（点击播），生词卡走 fx（自动播）。
  var playSeq = 0;
  var wordSeq = 0;

  function playWhenReady(el, src, isCurrent, timeoutMs, prep) {
    function start() {
      if (prep) prep();
      try { el.currentTime = 0; } catch (err) { /* 还没元数据时忽略 */ }
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
    }

    if (el.getAttribute('src') === src && el.readyState >= 4) {
      start();
      return;
    }

    el.pause();
    el.src = src;
    el.load();

    if (el.readyState >= 4) {
      start();
      return;
    }

    var done = false;
    var timer = null;
    function go() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.removeEventListener('canplaythrough', go);
      if (!isCurrent()) return;
      start();
    }
    el.addEventListener('canplaythrough', go);
    timer = setTimeout(go, timeoutMs || 4000);
  }

  function play(src, row) {
    if (!src) return;
    var seq = ++playSeq;

    if (currentRow && currentRow !== row) currentRow.classList.remove('playing');
    currentRow = row || null;
    if (currentRow) currentRow.classList.add('playing');

    playWhenReady(audio, src, function () { return seq === playSeq; }, 4000, function () {
      audio.playbackRate = rate;
    });
  }

  function playWord(src) {
    if (!src) return;
    var seq = ++wordSeq;
    playWhenReady(fx, src, function () { return seq === wordSeq; }, 3000);
  }

  /* ---------- 自动逐句朗读（空格暂停 / 继续） ---------- */
  var autoBtn = document.getElementById('autoRead');
  var autoLabel = autoBtn ? autoBtn.querySelector('.alabel') : null;
  var readState = { on: false, paused: false, idx: 0, timer: null, waitingNext: false };

  function autoText(t) { if (autoLabel) autoLabel.textContent = t; }

  function autoItems() {
    var arr = [];
    var t = document.querySelector('#text .titletext[data-say]');
    if (t) arr.push(t);
    Array.prototype.forEach.call(document.querySelectorAll('#text .sent'), function (s) { arr.push(s); });
    return arr;
  }

  function autoHighlight(el) {
    Array.prototype.forEach.call(document.querySelectorAll('#text .playing'), function (s) {
      s.classList.remove('playing');
    });
    if (el) el.classList.add('playing');
  }

  function autoStop() {
    readState.on = false;
    readState.paused = false;
    readState.waitingNext = false;
    readState.resumeRestart = false;
    playSeq += 1; // 取消还在等 canplaythrough 的那一次
    if (readState.timer) { clearTimeout(readState.timer); readState.timer = null; }
    autoHighlight(null);
    if (currentRow) { currentRow.classList.remove('playing'); currentRow = null; }
    autoText('▶ 自动朗读');
    if (autoBtn) autoBtn.classList.remove('on');
    try { audio.pause(); } catch (err) { /* ignore */ }
    autoNav();
  }

  function autoPlay(i) {
    var nodes = autoItems();
    if (!readState.on) return;
    if (i >= nodes.length) { autoStop(); return; }
    if (readState.timer) { clearTimeout(readState.timer); readState.timer = null; }
    readState.idx = i;
    readState.waitingNext = false;
    var el = nodes[i];
    autoHighlight(el);
    var r = el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > window.innerHeight - 40) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    autoText('⏸ 暂停');
    if (autoBtn) autoBtn.classList.add('on');
    autoNav();
    play(el.getAttribute('data-say'), el);
  }

  function autoStart() {
    if (!autoItems().length) return;
    readState.on = true;
    readState.paused = false;
    readState.idx = 0;
    autoPlay(0);
  }

  function autoPause() {
    if (!readState.on || readState.paused) return;
    readState.paused = true;
    playSeq += 1; // 还没等到 canplaythrough 的那次不要偷偷播出来
    readState.resumeRestart = audio.readyState < 3;
    if (readState.timer) {
      clearTimeout(readState.timer);
      readState.timer = null;
      readState.waitingNext = true;
    }
    try { audio.pause(); } catch (err) { /* ignore */ }
    autoText('▶ 继续');
    if (autoBtn) autoBtn.classList.remove('on');
  }

  function autoResume() {
    if (!readState.on || !readState.paused) return;
    readState.paused = false;
    autoText('⏸ 暂停');
    if (autoBtn) autoBtn.classList.add('on');
    if (readState.waitingNext) {
      readState.waitingNext = false;
      autoPlay(readState.idx + 1);
      return;
    }
    if (readState.resumeRestart || !audio.getAttribute('src')) {
      readState.resumeRestart = false;
      autoPlay(readState.idx);
      return;
    }
    readState.resumeRestart = false;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});
  }

  var prevBtn = document.getElementById('readPrev');
  var nextBtn = document.getElementById('readNext');

  function autoNav() {
    if (!prevBtn || !nextBtn) return;
    var items = autoItems();
    prevBtn.disabled = readState.on && readState.idx <= 0;
    nextBtn.disabled = readState.on && readState.idx >= items.length - 1;
  }

  function autoStep(delta) {
    if (!readState.on) { autoStart(); return; }
    var items = autoItems();
    var target = readState.idx + delta;
    if (target < 0) target = 0;
    if (target >= items.length) {
      if (delta > 0) autoStop();
      return;
    }
    readState.paused = false;
    autoPlay(target);
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { autoStep(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { autoStep(1); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var t = e.target;
    var tag = t && t.tagName ? t.tagName : '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (t && t.isContentEditable)) return;
    if (!document.getElementById('text')) return;
    e.preventDefault();
    autoStep(e.key === 'ArrowLeft' ? -1 : 1);
  });

  if (autoBtn) {
    autoBtn.addEventListener('click', function () {
      if (!readState.on) autoStart();
      else if (readState.paused) autoResume();
      else autoPause();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    if (e.repeat) return;
    var t = e.target;
    var tag = t && t.tagName ? t.tagName : '';
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(tag) || (t && t.isContentEditable)) return;
    if (t && t.closest && t.closest('.w, .ph')) return;
    if (!document.getElementById('text')) return;
    e.preventDefault();
    if (!readState.on) autoStart();
    else if (readState.paused) autoResume();
    else autoPause();
  });

  audio.addEventListener('ended', function () {
    if (!readState.on || readState.paused) return;
    readState.timer = setTimeout(function () {
      readState.timer = null;
      if (!readState.on || readState.paused) return;
      autoPlay(readState.idx + 1);
    }, Math.max(0, (DOC.readGap || 0.05) * 1000));
  });

  audio.addEventListener('ended', function () {
    if (currentRow) currentRow.classList.remove('playing');
    currentRow = null;
  });

  /* ---------- 语速 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (btn) {
    btn.addEventListener('click', function () {
      rate = parseFloat(btn.getAttribute('data-rate')) || 1;
      audio.playbackRate = rate;
      Array.prototype.forEach.call(document.querySelectorAll('[data-rate]'), function (b) {
        b.classList.toggle('on', b === btn);
      });
    });
  });

  /* ---------- 译文与注解开关（总开关 + 每句的单行开关） ---------- */
  function setRowToggle(row, show) {
    if (!row) return;
    row.classList.toggle('row-hide', !show);
    var b = row.querySelector('.snote');
    if (b) {
      b.classList.toggle('off', !show);
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
    }
  }

  function allRowsShown() {
    var rows = document.querySelectorAll('.s');
    for (var i = 0; i < rows.length; i += 1) {
      if (rows[i].classList.contains('row-hide')) return false;
    }
    return true;
  }

  function setAllRows(show) {
    Array.prototype.forEach.call(document.querySelectorAll('.s'), function (row) {
      setRowToggle(row, show);
    });
  }

  var showNotes = document.getElementById('showNotes');
  if (showNotes) {
    var savedNotes = null;
    try { savedNotes = localStorage.getItem('rp.showNotes'); } catch (err) { savedNotes = null; }
    // 首次打开（没有存过）默认全部收起；存过 '1' 才全开
    var startShown = savedNotes === '1';
    setAllRows(startShown);
    showNotes.checked = startShown;
    showNotes.addEventListener('change', function () {
      setAllRows(showNotes.checked);
      try { localStorage.setItem('rp.showNotes', showNotes.checked ? '1' : '0'); } catch (err) { /* ignore */ }
    });
  }

  /* ---------- 答案：展开后才标出正确项 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.q details'), function (d) {
    d.addEventListener('toggle', function () {
      var q = d.closest('.q');
      if (q) q.classList.toggle('revealed', d.open);
    });
  });

  /* ---------- 点击：生词弹卡；句子只有点 ▶ 才朗读；短语只有点 ▶ 才播放 ---------- */
  // 划词翻译时（已有选中文本），不要误开生词/短语卡片
  function hasTextSelection() {
    var sel = window.getSelection ? window.getSelection() : null;
    return !!(sel && !sel.isCollapsed && String(sel).trim().length);
  }

  document.addEventListener('click', function (e) {
    // 每句右侧的单行开关：只收/放这一行的译文与注解（总开关全开/全关时同样有效）
    var rowBtn = e.target.closest ? e.target.closest('.snote') : null;
    if (rowBtn) {
      var row = rowBtn.closest('.s');
      if (row) {
        setRowToggle(row, row.classList.contains('row-hide'));
        if (showNotes) showNotes.checked = allRowsShown();
      }
      return;
    }

    var word = e.target.closest ? e.target.closest('.w') : null;
    if (word) {
      // 双击（第二次 click 的 detail > 1）交给 dblclick 播放；划词时也不弹卡
      if (e.detail > 1 || hasTextSelection()) return;
      if (readState.on) autoStop();
      toggleCard(word);
      return;
    }

    var phrase = e.target.closest ? e.target.closest('.ph') : null;
    if (phrase) {
      if (e.detail > 1 || hasTextSelection()) return;
      if (readState.on) autoStop();
      toggleCard(phrase);
      return;
    }

    if (!(e.target.closest && e.target.closest('#card'))) hideCard();
    // 只有带 data-play 的按钮（句子的 ▶、短语的 ▶、生词表的 ▶、播放条按钮）才播放
    var btn = e.target.closest ? e.target.closest('[data-play]') : null;
    if (btn) {
      if (readState.on) autoStop();
      // 只有句子的播放键才给整句高亮，短语/单词按钮不点亮句子
      play(btn.getAttribute('data-play'), btn.classList.contains('play') ? btn.closest('.s') : null);
    }
  });

  /* ---------- 双击：原文句子播整句，生词播单词，短语播短语（不阻止浏览器选中） ---------- */
  document.addEventListener('dblclick', function (e) {
    if (readState.on) autoStop();
    var word = e.target.closest ? e.target.closest('.w') : null;
    if (word) {
      var tw = itemOf(word);
      if (tw.word) playWord(tw.word.audio);
      return;
    }
    var phrase = e.target.closest ? e.target.closest('.ph') : null;
    if (phrase) {
      var tp = itemOf(phrase);
      if (tp.phrase) playWord(tp.phrase.audio);
      return;
    }
    var row = e.target.closest ? e.target.closest('.tx-row, .sent') : null;
    if (row) play(row.getAttribute('data-say'), row);
  });

  /* ---------- 原文：显示 / 收起译文与生词注 ---------- */
  (function () {
    var box = document.getElementById('tx');
    var cb = document.getElementById('txZh');
    if (!box || !cb) return;
    var saved = null;
    try { saved = localStorage.getItem('rp.txZh'); } catch (err) { saved = null; }
    var on = saved !== '0'; // 原文默认展开
    box.classList.toggle('hidezh', !on);
    cb.checked = on;
    cb.addEventListener('change', function () {
      box.classList.toggle('hidezh', !cb.checked);
      try { localStorage.setItem('rp.txZh', cb.checked ? '1' : '0'); } catch (err) { /* ignore */ }
    });
  })();

  /* ---------- 只打印原文：给 body 加 print-text，打印样式只留 #text ---------- */
  (function () {
    var btn = document.getElementById('printText');
    if (!btn) return;
    btn.addEventListener('click', function () {
      document.body.classList.add('print-text');
      var cleanup = function () {
        document.body.classList.remove('print-text');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      // 让 class 先应用，再叫出打印面板
      setTimeout(function () { window.print(); }, 60);
      setTimeout(cleanup, 15000); // 兜底：个别浏览器不触发 afterprint
    });
  })();

  /* ---------- 悬停卡片 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function itemOf(el) {
    var wi = el.getAttribute('data-w');
    var pi = el.getAttribute('data-p');
    return {
      word: wi == null ? null : (DOC.words || [])[Number(wi)],
      phrase: pi == null ? null : (DOC.phrases || [])[Number(pi)]
    };
  }

  function wordBlock(it) {
    var head = '<span class="cw">' + esc(it.w) + '</span><span class="cipa">' + esc(it.ipa) + '</span>' +
      '<span class="cpos">' + esc(it.pos) + '</span>';

    // 构词拆解 + 记忆提示
    var extra = '';
    if (it.form && it.form.length) {
      extra += '<div class="cform"><span class="clabel">构词</span><span class="cparts">';
      extra += it.form.map(function (f) {
        return '<span class="cpart"><b>' + esc(f[0]) + '</b><i>' + esc(f[1]) + '</i></span>';
      }).join('<span class="cplus">+</span>');
      extra += '</span></div>';
    }
    if (it.infl) {
      extra += '<div class="cinfl"><span class="clabel">变形</span><span class="cnotetext">' + esc(it.infl) + '</span></div>';
    }
    if (it.note) {
      extra += '<div class="cnote"><span class="clabel">记</span><span class="cnotetext">' + esc(it.note) + '</span></div>';
    }

    return '<div>' + head + '</div>' +
      '<div class="czh">' + esc(it.zh) + '</div>' +
      extra +
      '<div class="cex">' + esc(it.ex) + '<div class="cexz">' + esc(it.exZh) + '</div></div>';
  }

  function phraseBlock(p, sep) {
    return '<div class="cphrase' + (sep ? ' sep' : '') + '">' +
      '<div class="cphead"><span class="cpw">' + esc(p.p) + '</span><span class="cbadge">短语</span></div>' +
      '<div class="czh">' + esc(p.zh) + '</div>' +
      (p.note ? '<div class="cnote"><span class="clabel">用法</span><span class="cnotetext">' + esc(p.note) + '</span></div>' : '') +
      '<div class="cex">' + esc(p.ex) + '<div class="cexz">' + esc(p.exZh) + '</div></div>' +
      '</div>';
  }

  // 卡片里的词 / 短语本身可点，点一下听发音
  function bindSayable(el, audio) {
    if (!el || !audio) return;
    el.classList.add('sayable');
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('title', '点一下听发音');
    el.addEventListener('click', function (ev) {
      ev.stopPropagation();
      playWord(audio);
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        ev.stopPropagation();
        playWord(audio);
      }
    });
  }

  function fillCard(el) {
    var t = itemOf(el);
    var w = t.word;
    var p = t.phrase;
    if (!w && !p) return false;

    var html = '<button class="cclose" type="button" aria-label="关闭" title="关闭">✕</button>';
    if (w) html += wordBlock(w);
    if (p) html += phraseBlock(p, !!w);
    html += '<div class="cfoot"><span class="tip">' +
      (p ? '点词或短语听发音' : '点单词听发音') + ' · 点空白处关闭</span></div>';

    card.innerHTML = html;
    card.classList.toggle('phrase', !w && !!p);

    var closeBtn = card.querySelector('.cclose');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        hideCard();
      });
    }

    if (w) bindSayable(card.querySelector('.cw'), w.audio);
    if (p) bindSayable(card.querySelector('.cpw'), p.audio);
    return true;
  }

  // 宽屏时样式里用 zoom 把整页放大（--rp-zoom）。getBoundingClientRect 返回的是放大后的坐标，
  // 而 fixed 元素的 left/top、offsetWidth 用的是未放大的布局坐标，需要按这个比例换算。
  var pageZoom = 1;
  (function () {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rp-zoom'));
    if (isFinite(v) && v > 0) pageZoom = v;
  })();

  function placeCard(el) {
    var r = el.getBoundingClientRect();
    var cw = card.offsetWidth;
    var ch = card.offsetHeight;
    var vw = window.innerWidth / pageZoom;
    var vh = window.innerHeight / pageZoom;
    var left = Math.min(Math.max(12, r.left / pageZoom + r.width / pageZoom / 2 - cw / 2), vw - cw - 12);
    var top = r.bottom / pageZoom + 10;
    if (top + ch > vh - 14) top = Math.max(12, r.top / pageZoom - ch - 10);
    card.style.left = Math.round(left) + 'px';
    card.style.top = Math.round(top) + 'px';
  }

  function showCard(el) {
    clearTimeout(hideTimer);
    if (cardEl && cardEl !== el) cardEl.classList.remove('on');
    cardEl = el;
    el.classList.add('on');
    if (!fillCard(el)) return;
    card.classList.add('show');
    placeCard(el);
    if (soundOn()) soundWord(el);
  }

  function soundWord(el) {
    var t = itemOf(el);
    var audio = t.word ? t.word.audio : (t.phrase ? t.phrase.audio : '');
    if (audio) playWord(audio);
  }

  function hideCard() {
    card.classList.remove('show');
    if (cardEl) cardEl.classList.remove('on');
    cardEl = null;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideCard, 180);
  }

  function toggleCard(el) {
    if (cardEl === el && card.classList.contains('show')) hideCard();
    else showCard(el);
  }

  function soundOn() {
    return !autoSound || autoSound.checked;
  }

  /* 卡片跟随滚动/缩放，点空白处或 Esc 关闭 */
  window.addEventListener('scroll', function () {
    if (cardEl && card.classList.contains('show')) placeCard(cardEl);
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (cardEl && card.classList.contains('show')) placeCard(cardEl);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideCard(); });

  /* 键盘：Tab 到生词或短语上按 Enter 或空格，与鼠标点击一致 */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest ? e.target.closest('.w, .ph') : null;
    if (!el) return;
    e.preventDefault();
    toggleCard(el);
  });

  /* 键盘：原文句子行按 Enter 或空格，播放整句 */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var row = e.target.closest ? e.target.closest('.tx-row') : null;
    if (!row || (e.target.closest && e.target.closest('.w, .ph'))) return;
    e.preventDefault();
    play(row.getAttribute('data-say'), row);
  });

  /* ---------- 溢出诊断（?debug=overflow） ---------- */
  if (/[?&]debug=overflow/.test(location.search || '')) {
    var maxR = 0, who = '';
    Array.prototype.forEach.call(document.querySelectorAll('body *'), function (el) {
      if (el.id === 'card') return;
      var r = el.getBoundingClientRect();
      if (r.right > maxR) { maxR = r.right; who = el.tagName + '|' + (el.className || '') + '|' + Math.round(r.width); }
    });
    var offs = [];
    Array.prototype.forEach.call(document.querySelectorAll('section[id]'), function (s) {
      offs.push(s.id + '=' + Math.round(s.getBoundingClientRect().top + window.pageYOffset));
    });
    document.title = 'SW=' + document.documentElement.scrollWidth +
      ' IW=' + window.innerWidth +
      ' BH=' + document.body.offsetHeight +
      ' MAX=' + Math.round(maxR) + ' ' + who +
      ' | ' + offs.join(' ');
  }

  /* ---------- 截图定位（?scroll=words / quiz） ---------- */
  var sc = /[?&]scroll=([a-z]+)/.exec(location.search || '');
  if (sc) {
    var sec = document.getElementById(sc[1]);
    if (sec) {
      setTimeout(function () {
        window.scrollTo(0, sec.getBoundingClientRect().top + window.pageYOffset - 30);
      }, 80);
    }
  }

  /* ---------- 演示：展开第一题答案（?demo=open） ---------- */
  if (/[?&]demo=open/.test(location.search || '')) {
    var firstQ = document.querySelector('.q details');
    if (firstQ) setTimeout(function () { firstQ.open = true; }, 100);
  }

  /* ---------- 演示：模拟点击某个生词（?demo=c16） ---------- */
  var cdemo = /[?&]demo=c(\d+)/.exec(location.search || '');
  if (cdemo) {
    var ctarget = document.querySelector('[data-w="' + cdemo[1] + '"]');
    if (ctarget) setTimeout(function () {
      ctarget.scrollIntoView({ block: 'center' });
      ctarget.click();
    }, 150);
  }

  var demo = /[?&]demo=w(\d+)/.exec(location.search || '');
  if (demo) {
    var target = document.querySelector('[data-w="' + demo[1] + '"]');
    if (target) {
      setTimeout(function () {
        card.style.transition = 'none';
        showCard(target);
        card.style.left = '140px';
        card.style.top = '200px';
      }, 200);
    }
  }
})();
