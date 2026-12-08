/* CODE 7 — Living Casualties (مصابين أحياء بمؤشرات حيوية)
   Self-contained companion-casualty layer. It EXTENDS the main single-casualty
   vitals system in app.js (EP.vitals, governed exactly as before) with 1–3
   companion casualties per casualty episode, each with its own drifting state.
   Companion loss never ends the episode — the main casualty still governs that.
   Exposes window.C7Living: start(ep, EP), onOutcome(correct, EP), summaryHTML(), stop().
   Vanilla JS, ES2019, no dependencies. Everything is guarded: any failure hides
   the panel and leaves the game untouched. */
(function () {
  'use strict';

  /* ---------------- casualty sets (companions only — main casualty NOT here) ---------------- */
  var SETS = {
    s1e3: [
      { name: 'سائق الميكروباص — كسر في الساق', start: 78, kind: 'life' },
      { name: 'طفلة — جرح سطحي وخوف', start: 88, kind: 'life' },
      { name: 'رجل — إصابة في الكتف', start: 70, kind: 'life' }
    ],
    s1e4: [
      { name: 'الأم — صدمة وخوف', start: 82, kind: 'psych' },
      { name: 'طفل تاني — حرق بسيط في اليد', start: 90, kind: 'life' }
    ],
    s1e5: [
      { name: 'عدّاء تاني — إجهاد حراري', start: 74, kind: 'life' },
      { name: 'عدّاءة — دوخة وإعياء', start: 84, kind: 'life' }
    ],
    s2e3: [
      { name: 'مصاب — كسر مفتوح', start: 64, kind: 'life' },
      { name: 'مصابة — نزيف متحكم فيه', start: 72, kind: 'life' },
      { name: 'مصاب — إصابة رأس بسيطة', start: 80, kind: 'life' }
    ],
    s2e4: [
      { name: 'أخوه الأكبر — على الصخرة التانية', start: 76, kind: 'life' },
      { name: 'متطوع بيحاول يوصل — خطر الانجراف', start: 68, kind: 'life' }
    ],
    s2e5: [
      { name: 'أب الأسرة — قلق شديد', start: 78, kind: 'psych' },
      { name: 'بنت مراهقة — صامتة ومنعزلة', start: 72, kind: 'psych' }
    ],
    s3e4a: [
      { name: 'مصاب بحروق في الذراع', start: 70, kind: 'life' },
      { name: 'مصاب باختناق من الدخان', start: 62, kind: 'life' },
      { name: 'سائق الناقلة — جروح متوسطة', start: 80, kind: 'life' }
    ],
    s3e4b: [
      { name: 'سائق عربية ملاكي — هلع', start: 76, kind: 'psych' },
      { name: 'راكبة — تبكي ومنهارة', start: 70, kind: 'psych' }
    ],
    s4e4: [
      { name: 'مصاب تحت الركام — صوته بيضعف', start: 58, kind: 'life' },
      { name: 'أم المصاب — بره المبنى، منهارة', start: 74, kind: 'psych' },
      { name: 'مصاب تاني — كسر في الذراع', start: 84, kind: 'life' }
    ]
  };

  var ECG_PATH = 'M0 12h10l3-8 4 16 3-8h14l3-8 4 16 3-8h14l3-8 4 16 3-8h14l3-8 4 16 3-8h16';
  var FLAT_PATH = 'M0 12h120';

  var _state = null;   // [{name, start, value, kind, lost}]
  var _EP = null;      // episode state object passed to start()
  var _epId = null;
  var _timer = null;
  var _active = false;
  var _gen = 0;        // generation counter — cancels pending stagger timeouts on stop/start

  /* ---------------- small helpers (all guarded) ---------------- */
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function getDifficulty() {
    try { if (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.difficulty) return SETTINGS.difficulty; } catch (e) {}
    try { if (window.SETTINGS && window.SETTINGS.difficulty) return window.SETTINGS.difficulty; } catch (e) {}
    return 'pressure';
  }
  function globalEP() {
    try { if (typeof EP !== 'undefined') return EP; } catch (e) {}
    return undefined; // unavailable — caller skips the check
  }
  function playFlatline() {
    try { if (typeof snd === 'function') snd('flatline'); } catch (e) {}
  }
  function band(v) { return v >= 55 ? 2 : v >= 30 ? 1 : 0; } // 2 stable, 1 slipping, 0 critical
  function bandColor(v) { return v >= 55 ? 'var(--ok)' : v >= 30 ? '#f5a623' : 'var(--bad)'; }
  function ecgColor(v) { return v >= 55 ? '#2ecc71' : v >= 30 ? '#f5a623' : '#e63946'; }
  function ecgDur(v) { return v >= 55 ? '1s' : v >= 30 ? '0.6s' : '0.38s'; }
  function statusWord(c) {
    if (c.lost) return 'فقدناه';
    var v = c.value;
    return v >= 55 ? 'مستقر' : v >= 30 ? 'بيتراجع' : 'حرج';
  }
  function metaText(c) {
    var v = Math.max(0, Math.round(c.value));
    if (c.kind === 'psych') return 'التوتر: ' + (v >= 55 ? 'منخفض' : v >= 30 ? 'متوسط' : 'عالٍ جدًا');
    if (c.lost) return '—';
    var bpm = v >= 55 ? Math.round(72 + (100 - v) * 0.5) : Math.round(40 + v * 0.6);
    return arNum(bpm) + ' نبضة/دقيقة';
  }

  /* ---------------- CSS (injected once) ---------------- */
  function injectCSS() {
    if (byId('c7living-style')) return;
    var st = document.createElement('style');
    st.id = 'c7living-style';
    st.textContent =
      '.living-panel{margin-top:6px}' +
      '.c7l-count{color:#9a9aa5;font-size:.82rem;font-weight:700}' +
      '.c7l-row{padding:8px 2px 3px}' +
      '.c7l-row + .c7l-row{border-top:1px solid var(--line)}' +
      '.c7l-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}' +
      '.c7l-name{font-weight:800;font-size:.92rem;line-height:1.7}' +
      '.c7l-status{font-size:.82rem;font-weight:800;flex:none}' +
      '.c7l-meta{color:#9a9aa5;font-size:.78rem;font-weight:700;margin-top:1px}' +
      '.c7l-ecg{width:100%;height:15px;display:block;margin:2px 0}' +
      '.c7l-ecg path{fill:none;stroke:#2ecc71;stroke-width:2;stroke-dasharray:26 74;animation:c7lEcgMove 1s linear infinite}' +
      '@keyframes c7lEcgMove{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}' +
      '.c7l-row.psych .c7l-ecg{display:none}' +
      '.c7l-bar{height:7px;background:#26262e;border-radius:99px;overflow:hidden}' +
      '.c7l-fill{height:100%;border-radius:99px;transition:width .3s ease,background .3s ease}' +
      '.c7l-row.crit{border-radius:10px;animation:c7lPulse .5s ease-in-out infinite alternate}' +
      '@keyframes c7lPulse{from{box-shadow:0 0 0 rgba(230,57,70,0)}to{box-shadow:0 0 12px rgba(230,57,70,.45)}}' +
      '.c7l-row.lost{opacity:.55;filter:grayscale(.85)}' +
      '.c7l-row.lost .c7l-ecg path{animation:none;stroke:#8a8a93;stroke-dasharray:none}' +
      '.c7l-row.lost .c7l-fill{background:#55555e !important}' +
      '.c7l-row.flash{animation:c7lFlash .45s ease}' +
      '@keyframes c7lFlash{0%{background:rgba(255,80,64,0)}25%{background:rgba(255,80,64,.30)}100%{background:rgba(255,80,64,0)}}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------- panel DOM ---------------- */
  function ensurePanel() {
    var panel = byId('livingPanel');
    if (panel) return panel;
    injectCSS();
    panel = document.createElement('div');
    panel.id = 'livingPanel';
    panel.className = 'vitals living-panel hidden';
    var anchor = byId('vitalsPanel');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(panel, anchor.nextSibling);
    else {
      var play = byId('scr-play');
      if (play) play.appendChild(panel); else document.body.appendChild(panel);
    }
    return panel;
  }
  function hidePanel() {
    var panel = byId('livingPanel');
    if (panel) panel.classList.add('hidden');
  }

  function buildPanel() {
    var panel = ensurePanel();
    var html = '<div class="v-head"><span>مصابين تانيين في الموقع</span><span class="c7l-count" data-role="count"></span></div>';
    _state.forEach(function (c, i) {
      html += '<div class="c7l-row' + (c.kind === 'psych' ? ' psych' : '') + '" data-i="' + i + '">' +
        '<div class="c7l-head"><span class="c7l-name">' + esc(c.name) + '</span>' +
        '<span class="c7l-status" data-role="status"></span></div>' +
        '<div class="c7l-meta" data-role="meta"></div>' +
        '<svg class="c7l-ecg" viewBox="0 0 120 24" preserveAspectRatio="none"><path pathLength="100" d="' + ECG_PATH + '"/></svg>' +
        '<div class="c7l-bar"><div class="c7l-fill" data-role="fill"></div></div>' +
        '</div>';
    });
    panel.innerHTML = html;
    panel.classList.remove('hidden');
    renderAll();
  }

  function updateRow(row, c) {
    if (!row) return;
    var v = Math.max(0, Math.round(c.value));
    row.classList.toggle('lost', !!c.lost);
    row.classList.toggle('crit', !c.lost && c.value < 30);
    var status = row.querySelector('[data-role="status"]');
    if (status) { status.textContent = statusWord(c); status.style.color = c.lost ? '#8a8a93' : bandColor(c.value); }
    var meta = row.querySelector('[data-role="meta"]');
    if (meta) meta.textContent = metaText(c);
    var fill = row.querySelector('[data-role="fill"]');
    if (fill) { fill.style.width = v + '%'; fill.style.background = bandColor(c.value); }
    var path = row.querySelector('.c7l-ecg path');
    if (path) {
      path.setAttribute('d', c.lost ? FLAT_PATH : ECG_PATH);
      if (!c.lost) { path.style.animationDuration = ecgDur(c.value); path.style.stroke = ecgColor(c.value); }
    }
  }

  function renderAll() {
    var panel = byId('livingPanel');
    if (!panel || !_state) return;
    var rows = panel.querySelectorAll('.c7l-row');
    _state.forEach(function (c, i) { updateRow(rows[i], c); });
    var count = panel.querySelector('[data-role="count"]');
    if (count) {
      var alive = _state.filter(function (c) { return !c.lost; }).length;
      count.textContent = 'لسه معاك ' + arNum(alive) + ' من ' + arNum(_state.length);
    }
  }

  function rowEl(i) {
    var panel = byId('livingPanel');
    return panel ? panel.querySelector('.c7l-row[data-i="' + i + '"]') : null;
  }

  /* ---------------- loss handling (shared by drift + outcomes) ---------------- */
  function markLost(c, epState) {
    if (c.lost) return;
    c.lost = true;
    c.value = 0;
    var EPref = epState || _EP;
    playFlatline();
    if (EPref) {
      try {
        EPref.livingLost = (EPref.livingLost || 0) + 1;
        if (EPref.sealedIdx == null) { EPref.sealedIdx = EPref.idx; EPref.sealedByLiving = true; }
      } catch (e) {}
    }
  }

  function failSafe() {
    try { if (_timer) { clearInterval(_timer); _timer = null; } } catch (e) {}
    _active = false;
    try { hidePanel(); } catch (e) {}
  }

  /* ---------------- drift tick (1s) ---------------- */
  function tick() {
    try {
      if (!_active || !_state) return;
      var play = byId('scr-play');
      if (!play || play.classList.contains('hidden')) { stop(); return; }
      var g = globalEP();
      if (g === null) { stop(); return; }
      if (g && g.ep && g.ep.id && g.ep.id !== _epId) { stop(); return; }
      if (!_EP || !_EP.ep || _EP.ep.id !== _epId) { stop(); return; }

      var diff = getDifficulty();
      var timed = diff === 'pressure' || diff === 'nightmare';
      var rate = timed ? 0.14 : 0.05;
      var mainVitals = (_EP && typeof _EP.vitals === 'number') ? _EP.vitals : null;
      if (mainVitals != null && mainVitals < 30) rate *= 1.6; // chaos spreads
      _state.forEach(function (c) {
        if (c.lost) return;
        c.value = Math.max(0, c.value - rate);
        if (c.value <= 0) markLost(c, _EP);
      });
      renderAll();
    } catch (e) { failSafe(); }
  }

  /* ---------------- public API ---------------- */
  function start(ep, EPstate) {
    try {
      stop(); // clear any previous run (keeps nothing stale; state rebuilt below)
      // flexible args: start(epObject, EP) | start('epId', EP) | start(EP) where EP.ep.id resolves
      var epId = null;
      var state = EPstate || null;
      if (typeof ep === 'string') epId = ep;
      else if (ep && ep.id) epId = ep.id;
      else if (ep && ep.ep && ep.ep.id) { epId = ep.ep.id; if (!state) state = ep; }
      if (!epId && state && state.ep && state.ep.id) epId = state.ep.id;
      if (!epId && state && state.id) epId = state.id;

      var set = epId ? SETS[epId] : null;
      if (!set || !set.length) { _state = null; _EP = null; _epId = null; hidePanel(); return false; }

      _epId = epId;
      _EP = state;
      _state = set.map(function (d) {
        return { name: d.name, start: d.start, value: d.start, kind: d.kind || 'life', lost: false };
      });
      if (_EP) { try { _EP.livingLost = _EP.livingLost || 0; } catch (e) {} }
      buildPanel();
      _active = true;
      _gen++;
      _timer = setInterval(tick, 1000);
      return true;
    } catch (e) { failSafe(); return false; }
  }

  function onOutcome(correct, EPstate) {
    try {
      if (!_state || !_state.length) return;
      var EPref = EPstate || _EP;
      if (correct) {
        _state.forEach(function (c) { if (!c.lost) c.value = Math.min(100, c.value + 6); });
        renderAll();
        return;
      }
      // wrong: −16 per living companion, staggered flash ~120ms apart
      var gen = _gen;
      var order = [];
      _state.forEach(function (c, i) { if (!c.lost) order.push(i); });
      order.forEach(function (idx, k) {
        setTimeout(function () {
          try {
            if (!_active || gen !== _gen || !_state) return;
            var c = _state[idx];
            if (!c || c.lost) return;
            var row = rowEl(idx);
            if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
            c.value = Math.max(0, c.value - 16);
            if (c.value <= 0) markLost(c, EPref);
            renderAll();
            if (row) setTimeout(function () { try { row.classList.remove('flash'); } catch (e) {} }, 480);
          } catch (e) {}
        }, k * 120);
      });
    } catch (e) { failSafe(); }
  }

  function summaryHTML() {
    try {
      if (!_state || !_state.length) return '';
      var total = _state.length;
      var lost = _state.filter(function (c) { return c.lost; });
      var saved = total - lost.length;
      var line = 'المصابون اللي معاك: أنقذت ' + arNum(saved) + ' من ' + arNum(total);
      if (lost.length) {
        line += ' — فقدنا ' + lost.map(function (c) { return '«' + esc(c.name) + '»'; }).join('، ');
      } else {
        line += ' — كلهم عدّوا بخير';
      }
      return line;
    } catch (e) { return ''; }
  }

  function stop() {
    try { if (_timer) { clearInterval(_timer); _timer = null; } } catch (e) {}
    _active = false;
    _gen++;
    try { hidePanel(); } catch (e) {}
    // NOTE: _state is kept so summaryHTML() still works on the finish screen.
  }

  window.C7Living = { start: start, onOutcome: onOutcome, summaryHTML: summaryHTML, stop: stop };
})();
