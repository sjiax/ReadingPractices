/* 安琪专用阅读页：译文/词注开关 + 单句播放高亮 */
(function () {
  'use strict';

  var tx = document.getElementById('tx');
  if (!tx) return;

  var zhBox = document.getElementById('anqiZh');
  var noteBox = document.getElementById('anqiNotes');

  function read(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : v === '1';
    } catch (e) {
      return fallback;
    }
  }

  function save(key, on) {
    try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function applyZh(on) {
    tx.classList.toggle('hide-zh', !on);
    if (zhBox) zhBox.checked = on;
  }

  function applyNotes(on) {
    tx.classList.toggle('hide-notes', !on);
    if (noteBox) noteBox.checked = on;
  }

  if (zhBox) {
    var zhOn = read('anqi.showZh', true);
    applyZh(zhOn);
    zhBox.addEventListener('change', function () {
      applyZh(zhBox.checked);
      save('anqi.showZh', zhBox.checked);
    });
  }

  if (noteBox) {
    var noteOn = read('anqi.showNotes', true);
    applyNotes(noteOn);
    noteBox.addEventListener('change', function () {
      applyNotes(noteBox.checked);
      save('anqi.showNotes', noteBox.checked);
    });
  }

  // 单句 ▶ 播放时高亮整行；自动朗读 / 双击句子由 app.js 负责高亮
  var main = document.getElementById('main');

  function clearPlaying() {
    Array.prototype.forEach.call(document.querySelectorAll('#text .tx-row.playing'), function (row) {
      row.classList.remove('playing');
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.lineplay') : null;
    if (!btn) return;
    clearPlaying();
    var row = btn.closest('.tx-row');
    if (row) row.classList.add('playing');
  });

  if (main) main.addEventListener('ended', clearPlaying);
})();
