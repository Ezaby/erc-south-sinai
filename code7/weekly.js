/* CODE 7 — مهمة الأسبوع (Weekly Mission)
   Module: weekly.js — self-contained IIFE. Screen: scr-weekly, body: weeklyBody, button: btnWeekly.
   Rotation: fetch data/weekly.json (no-store); current mission = missions[(isoWeek-1) % missions.length].
   Player mirrors the sim/episode flow in its own screen: scene image, scene text, 3 tap-only
   decisions (no timer, no drag), Haneen feedback as TEXT only, knowledge card + golden line at
   the end. A simple local «حالة الأهالي» bar moves +6 / -16 for flavour (NOT the EP system).
   Completion per user+week in localStorage 'code7-weekly-<userId>' -> {weekKey, missionId, score}
   (best score kept). Points go through window.c7Award (lab.js) when available — only the
   improvement over this week's previous best is awarded, so replays cannot farm points. */
(function () {
  'use strict';

  /* ---------- screen registration (guarded) ---------- */
  try {
    if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-weekly') === -1) SCREENS.push('scr-weekly');
  } catch (e) {}

  /* If index.html does not carry the screen yet, build it (weekly.js stays the only edit). */
  try {
    if (!document.getElementById('scr-weekly')) {
      var sec = document.createElement('section');
      sec.id = 'scr-weekly'; sec.className = 'screen hidden';
      sec.innerHTML = '<div class="topbar"><div class="brand"><img src="assets/logo.png" alt=""> مهمة الأسبوع</div>' +
        '<button class="icon-btn" id="btnQuitWeekly" title="رجوع">✕</button></div><div id="weeklyBody"></div>';
      var anchor = document.getElementById('scr-sim');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      else document.body.appendChild(sec);
      var qb = document.getElementById('btnQuitWeekly');
      if (qb) qb.onclick = function () {
        try { if (typeof snd === 'function') snd('click'); } catch (e) {}
        try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
        try { show('scr-home'); } catch (e) {}
      };
    }
  } catch (e) {}

  /* ---------- helpers (all guarded against missing globals) ---------- */
  function elG(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function ar(n) {
    try { if (typeof AR === 'function') return AR(n); } catch (e) {}
    return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function escG(x) {
    try { if (typeof esc === 'function') return esc(x); } catch (e) {}
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  function playSnd(name) { try { if (typeof snd === 'function') snd(name); } catch (e) {} }
  function sh(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function userId() { try { return (typeof ME !== 'undefined' && ME && ME.userId) ? ME.userId : ''; } catch (e) { return ''; } }
  function body() { return elG('weeklyBody'); }

  /* ISO week (Mon-Sun) + week key + Monday/Sunday of the current week */
  function isoWeekInfo(d) {
    var date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var day = (date.getDay() + 6) % 7; // Mon=0
    var monday = new Date(date); monday.setDate(date.getDate() - day);
    var sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    var thursday = new Date(monday); thursday.setDate(monday.getDate() + 3);
    var isoYear = thursday.getFullYear();
    var jan4 = new Date(isoYear, 0, 4);
    var jan4Day = (jan4.getDay() + 6) % 7;
    var week1Monday = new Date(jan4); week1Monday.setDate(jan4.getDate() - jan4Day);
    var week = Math.round((monday - week1Monday) / 604800000) + 1;
    return { year: isoYear, week: week, key: isoYear + '-W' + (week < 10 ? '0' : '') + week, monday: monday, sunday: sunday };
  }
  function fmtDate(d) {
    try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return d.toISOString().slice(0, 10); }
  }
  function weekRangeText(info) { return 'الأسبوع ' + ar(info.week) + ' · من ' + fmtDate(info.monday) + ' لـ' + fmtDate(info.sunday); }

  /* ---------- completion storage ---------- */
  function lsKey() { return 'code7-weekly-' + userId(); }
  function loadDone() {
    try {
      var raw = localStorage.getItem(lsKey());
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }
  function saveDone(rec) { try { localStorage.setItem(lsKey(), JSON.stringify(rec)); } catch (e) {} }
  function doneThisWeek(info, missionId) {
    var o = loadDone();
    return (o && o.weekKey === info.key && o.missionId === missionId) ? o : null;
  }

  /* ---------- volunteer bubble + recorded voice (pack 14, 2026-12-14) ----------
     Real volunteer recordings replace the text-only Haneen feedback.
     Her photo arrived 2026-12-14: 7-pose avatar weekly-*.webp is the face
     of the weekly mission + lab challenges. Name still pending from
     Mohamed: role label «متطوعة المهمة الأسبوعية» until he gives it. */
  var VOL_LABEL = 'متطوعة المهمة الأسبوعية';
  function volBubble(parent, text, ok, code, pose) {
    var img = pose || (ok === false ? 'weekly-warning.webp' : 'weekly-approve.webp');
    var wrap = document.createElement('div');
    try {
      if (typeof bubbleHTML === 'function') wrap.innerHTML = bubbleHTML(img, VOL_LABEL);
      else throw new Error('no bubbleHTML');
    } catch (e) {
      wrap.innerHTML = '<div class="haneen-row"><img src="assets/' + img + '" alt="' + VOL_LABEL + '">' +
        '<div class="bubble"><div class="who">' + VOL_LABEL + '</div><div class="txt"></div></div></div>';
    }
    var im = wrap.querySelector('.haneen-row img'); if (im) im.alt = VOL_LABEL;
    var node = wrap.querySelector('.txt');
    if (node) node.textContent = text;
    parent.appendChild(wrap);
    if (code) { try { if (typeof lineAudio === 'function') lineAudio(code); } catch (e) {} }
    return wrap;
  }
  function stopVolVoice() { try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {} }
  function sceneFigInto(parent, sceneImg) {
    try {
      if (typeof sceneFig === 'function') { sceneFig(parent, 'assets/scenes/' + sceneImg + '.webp'); return; }
    } catch (e) {}
    var fig = document.createElement('div'); fig.className = 'scene-fig';
    var im = document.createElement('img'); im.alt = ''; im.src = 'assets/scenes/' + sceneImg + '.webp';
    fig.appendChild(im); parent.appendChild(fig);
  }

  /* ---------- state («حالة الأهالي» flavour bar, local only) ---------- */
  function stateBarHTML(state) {
    var color = state >= 50 ? 'var(--ok)' : state >= 25 ? '#d9a441' : 'var(--bad)';
    return '<div class="card" style="margin-top:0;padding:10px 14px"><div style="display:flex;justify-content:space-between;font-weight:800;font-size:14px">' +
      '<span>حالة الأهالي</span><span>' + ar(state) + '٪</span></div>' +
      '<div style="height:10px;border-radius:5px;background:#26262c;margin-top:8px;overflow:hidden">' +
      '<div style="height:100%;width:' + state + '%;background:' + color + ';border-radius:5px;transition:width .5s ease"></div></div></div>';
  }

  /* ---------- data ---------- */
  var CACHE = null;
  function loadData(cb) {
    if (CACHE) { cb(CACHE); return; }
    try {
      fetch('data/weekly.json', { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('weekly fetch failed'); return r.json(); })
        .then(function (j) { CACHE = j; cb(j); })
        .catch(function () { cb(null); });
    } catch (e) { cb(null); }
  }

  /* ---------- screens ---------- */
  function showError() {
    var b = body(); if (!b) return;
    b.innerHTML = '';
    var c = document.createElement('div'); c.className = 'card';
    c.innerHTML = '<h3>📅 مهمة الأسبوع</h3><p style="line-height:1.9">المهمة غير متاحة دلوقتي — تأكد من الاتصال وارجع تاني.</p>';
    b.appendChild(c);
    var back = document.createElement('button'); back.className = 'btn btn-dark'; back.textContent = 'رجوع';
    back.onclick = function () { click(); try { show('scr-home'); } catch (e) {} };
    b.appendChild(back);
  }

  function openWeekly() {
    try { show('scr-weekly'); } catch (e) {}
    var b = body(); if (!b) return;
    b.innerHTML = '<div class="card"><p style="line-height:1.9">بنجهّز مهمة الأسبوع…</p></div>';
    loadData(function (data) {
      try {
        if (!data || !data.missions || !data.missions.length) { showError(); return; }
        renderMenu(data);
      } catch (e) { showError(); }
    });
  }

  function currentMission(data, info) {
    return data.missions[(info.week - 1) % data.missions.length];
  }

  function renderMenu(data) {
    var b = body(); if (!b) return;
    var info = isoWeekInfo(new Date());
    var m = currentMission(data, info);
    var done = doneThisWeek(info, m.id);
    b.innerHTML = '';
    var head = document.createElement('div'); head.className = 'card'; head.style.marginTop = '0';
    head.innerHTML = '<p class="q-count" style="margin-top:0">📅 مهمة الأسبوع</p>' +
      '<p style="color:var(--muted);margin:0 0 6px">' + escG(weekRangeText(info)) + '</p>' +
      '<h3 style="font-size:20px;line-height:1.7">' + escG(m.title) + '</h3>' +
      (done ? '<p style="font-weight:800;color:var(--ok)">لعبت مهمة الأسبوع ده ✅ — نتيجتك: ' + ar(done.score || 0) + ' نقطة. العب تاني وحسّنها، وأحسن نتيجة هي اللي بتفضل.</p>' : '');
    b.appendChild(head);
    var intro = volBubble(b, 'أنا معاك في مهمة الأسبوع ده — ٣ قرارات من واقعة حقيقية، وبعد كل قرار هقولك الصح وليه بصوتي.', true, null);
    var introImg = intro.querySelector('.haneen-row img');
    if (introImg) { introImg.style.width = '118px'; introImg.style.height = '158px'; }
    /* documentation card — من واقعة حقيقية */
    if (m.incident) {
      var facts = (m.incident.factsUsed || []).slice(0, 3);
      var dc = document.createElement('div'); dc.className = 'card';
      dc.innerHTML = '<h3>📜 من واقعة حقيقية</h3>' +
        '<p style="font-weight:800;color:var(--red-hi);margin:0 0 8px">' + escG(m.incident.name) + '</p>' +
        (facts.length ? '<ul style="margin:0;padding-inline-start:20px;line-height:2">' +
          facts.map(function (f) { return '<li>' + escG(f) + '</li>'; }).join('') + '</ul>' : '') +
        '<p style="font-size:12.5px;color:var(--muted);line-height:1.9;margin:10px 0 0">المصدر: ' + escG(m.incident.source || '') + '</p>';
      b.appendChild(dc);
    }
    var start = document.createElement('button'); start.className = 'btn btn-red';
    start.textContent = done ? '🔁 العب تاني' : '🚨 ابدأ المهمة';
    start.onclick = function () { click(); try { startMission(m, info); } catch (e) { showError(); } };
    b.appendChild(start);
    var note = document.createElement('p'); note.className = 'footer-note';
    note.textContent = 'مهمة تدريبية هادية: ٣ قرارات، من غير مؤقّت. المهمة بتتغيّر كل أسبوع.';
    b.appendChild(note);
  }

  /* ---------- player ---------- */
  var RUN = null;
  var METER_LABELS = { cas: 'سلامة المصابين', trust: 'ثقة المجتمع', team: 'سلامة الفريق', prin: 'الالتزام بالمبادئ' };

  function startMission(m, info) {
    RUN = { m: m, info: info, i: 0, correct: 0, state: 60, locked: false };
    var b = body(); if (!b) return;
    b.innerHTML = '';
    sceneFigInto(b, m.sceneImg || 's2e1');
    var sc = document.createElement('div'); sc.className = 'scene-txt';
    sc.textContent = m.intro || '';
    b.appendChild(sc);
    var bar = document.createElement('div'); bar.id = 'weeklyState'; bar.innerHTML = stateBarHTML(RUN.state);
    b.appendChild(bar);
    var go = document.createElement('button'); go.className = 'btn btn-red'; go.textContent = 'ابدأ القرارات';
    go.onclick = function () { click(); renderDecision(); };
    b.appendChild(go);
  }

  function renderDecision() {
    var b = body(); if (!b || !RUN) return;
    var m = RUN.m, d = m.decisions[RUN.i];
    RUN.locked = false;
    b.innerHTML = '';
    var head = document.createElement('p'); head.className = 'q-count';
    head.textContent = 'مهمة الأسبوع — قرار ' + ar(RUN.i + 1) + ' من ' + ar(m.decisions.length);
    b.appendChild(head);
    var bar = document.createElement('div'); bar.id = 'weeklyState'; bar.innerHTML = stateBarHTML(RUN.state);
    b.appendChild(bar);
    var strip = document.createElement('div');
    strip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:8px 0 2px"><img src="assets/weekly-approve.webp" alt="' + VOL_LABEL + '" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">' + VOL_LABEL + ' معاك</b><div style="font-size:13px;color:var(--muted)">هترد عليك بصوتها بعد قرارك</div></div></div>';
    b.appendChild(strip);
    // scenify (2026-12-09): every weekly decision gets its own scene image
    var fig = null;
    try { if (typeof sceneFig === 'function') fig = sceneFig(b, 'assets/scenes/weekly-dragon-d' + (RUN.i + 1) + '.webp'); } catch (e) {}
    if (!fig) { sceneFigInto(b, 'weekly-dragon-d' + (RUN.i + 1)); fig = b.querySelector('.scene-fig'); }
    var q = document.createElement('div'); q.className = 'dec-prompt'; q.textContent = d.prompt;
    b.appendChild(q);
    var wrap = document.createElement('div'); b.appendChild(wrap);
    var fb = document.createElement('div'); fb.className = 'feedback'; b.appendChild(fb);
    var opts = sh(d.options.map(function (t, i) { return { t: t, ok: i === d.correct }; }));
    opts.forEach(function (o, oi) {
      var btn = document.createElement('button');
      btn.className = 'opt'; btn.textContent = o.t;
      btn.onclick = function () { judge(o.ok, btn, wrap, fb, opts); };
      // two-tap (Mohamed 2026-12-09): first tap previews, second confirms
      if (window.C7TT) C7TT.arm(btn, { key: 'wk:' + RUN.i + ':' + oi, action: o.t,
        valid: function () { return !!RUN && !RUN.locked && !btn.disabled; } });
      wrap.appendChild(btn);
    });
    // scenify (2026-12-09): weekly decisions play in-scene; the text buttons
    // stay as the «الاختيارات نصيًا» fallback. Rendered options are shuffled,
    // so the authored spots (keyed by original option index) are remapped.
    try {
      if (fig && window.C7Hotspots && C7Hotspots.has('weekly-dragon', RUN.i)) {
        var authored = C7Hotspots.data['weekly-dragon'][RUN.i];
        var spots = [];
        opts.forEach(function (o, ri) {
          var oi = d.options.indexOf(o.t);
          for (var k = 0; k < authored.length; k++) if (authored[k].i === oi) {
            spots.push({ i: ri, x: authored[k].x, y: authored[k].y, w: authored[k].w, h: authored[k].h, label: authored[k].label, cap: authored[k].cap });
          }
        });
        if (spots.length === opts.length) {
          C7Hotspots.attach({ container: fig, spots: spots, actions: opts.map(function (o) { return o.t; }), onPick: function (ri) {
            var btn = wrap.children[ri];
            if (btn && !btn.disabled) btn.click();
          }});
          wrap.style.display = 'none';
          var tog = document.createElement('button');
          tog.className = 'btn btn-ghost small';
          tog.textContent = '✋ الاختيارات نصيًا';
          tog.style.marginTop = '10px';
          tog.onclick = function () {
            var showOpts = wrap.style.display === 'none';
            wrap.style.display = showOpts ? '' : 'none';
            tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
          };
          fig.after(tog);
        }
      }
    } catch (e) { /* text buttons remain the fallback */ }
  }

  function judge(ok, btn, wrap, fb, opts) {
    if (!RUN || RUN.locked) return;
    RUN.locked = true;
    var d = RUN.m.decisions[RUN.i];
    if (ok) { RUN.correct++; RUN.state = Math.min(100, RUN.state + 6); playSnd('correct'); }
    else { RUN.state = Math.max(0, RUN.state - 16); playSnd('wrong'); }
    var kids = wrap.children;
    for (var i = 0; i < kids.length; i++) {
      kids[i].disabled = true;
      if (opts[i].ok) kids[i].classList.add('picked-ok');
      else if (kids[i] === btn) kids[i].classList.add('picked-bad');
      else kids[i].classList.add('dim');
    }
    var bar = elG('weeklyState'); if (bar) bar.innerHTML = stateBarHTML(RUN.state);
    var vcode = 'WEEKLY-' + (RUN.i + 1) + '-' + (ok ? 'OK' : 'BAD');
    volBubble(fb, ok ? (d.okText || '') : (d.badText || ''), ok,
      (typeof RECORDED !== 'undefined' && RECORDED.has(vcode)) ? vcode : null);
    var meterName = METER_LABELS[d.meter] || '';
    if (meterName) {
      var mp = document.createElement('p');
      mp.style.cssText = 'font-weight:800;margin:10px 2px 0';
      mp.textContent = (ok ? '✅ قرار صح' : '✗ قرار محتاج مراجعة') + ' · العدّاد المتأثر: ' + meterName;
      fb.appendChild(mp);
    }
    var last = RUN.i >= RUN.m.decisions.length - 1;
    var next = document.createElement('button'); next.className = 'btn btn-red';
    next.textContent = last ? 'شوف النتيجة' : 'القرار اللي بعده';
    next.onclick = function () { stopVolVoice(); click(); RUN.i++; if (last) endMission(); else renderDecision(); };
    fb.appendChild(next);
    try { next.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

  async function endMission() {
    var b = body(); if (!b || !RUN) return;
    var m = RUN.m, info = RUN.info;
    var stars = RUN.correct >= 3 ? 3 : RUN.correct === 2 ? 2 : 1;
    var stateBonus = Math.round(RUN.state / 10);
    var score = RUN.correct * 10 + stateBonus;
    var prev = doneThisWeek(info, m.id);
    var prevBest = prev ? (prev.score || 0) : 0;
    var best = Math.max(prevBest, score);
    saveDone({ weekKey: info.key, missionId: m.id, score: best });
    var gained = 0;
    try {
      if (typeof window !== 'undefined' && typeof window.c7Award === 'function') {
        gained = await window.c7Award(Math.max(0, score - prevBest));
      }
    } catch (e) { gained = 0; }
    playSnd('success');
    b.innerHTML = '';
    var sum = document.createElement('div'); sum.className = 'card'; sum.style.marginTop = '0';
    sum.innerHTML = '<p class="q-count" style="margin-top:0">نتيجة مهمة الأسبوع</p>' +
      '<div class="stars-big">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' +
      '<div style="font-size:48px;font-weight:800;color:var(--gold);line-height:1.2">' + ar(score) + '</div>' +
      '<p style="line-height:1.9;margin:6px 0 0">' + ar(RUN.correct) + ' من ' + ar(m.decisions.length) + ' قرارات صح · حالة الأهالي خلصت عند ' + ar(RUN.state) + '٪' +
      '<br>النقاط: ' + ar(RUN.correct) + ' × ١٠ + مكافأة حالة ' + ar(stateBonus) + (best > score ? '<br>أحسن نتيجتك الأسبوع ده: ' + ar(best) + ' نقطة' : '') +
      (gained > 0 ? '<br>+' + ar(gained) + ' نقطة اتضافت لرصيدك' : (prev ? '<br>النتيجة دي ما زوّدتش رصيدك — أحسن نتيجة محفوظة من قبل.' : '')) + '</p>';
    b.appendChild(sum);
    volBubble(b, RUN.correct >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. الدرس ده بيتحفظ بالتجربة، وانت عشته.' : 'مهمة صعبة، بس كل قرار غلط هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.',
      RUN.correct >= 2, null, RUN.correct >= 2 ? 'weekly-celebrate.webp' : 'weekly-calm.webp');
    if (m.card) {
      var kc = document.createElement('div'); kc.className = 'know-card';
      kc.innerHTML = '<h4>📖 ' + escG(m.card.title || 'بطاقة معرفة') + '</h4><ul>' +
        (m.card.lines || []).map(function (l) { return '<li>' + escG(l) + '</li>'; }).join('') + '</ul>';
      var listen = document.createElement('button'); listen.className = 'btn btn-ghost small';
      listen.textContent = '🔊 اسمع البطاقة بصوت ' + VOL_LABEL;
      listen.style.marginTop = '10px';
      listen.onclick = function () {
        click();
        var idx = 0;
        var playNext = function () {
          idx++;
          if (idx > 5) return;
          var code = 'WEEKLY-CARD-' + idx;
          if (typeof RECORDED === 'undefined' || !RECORDED.has(code)) { playNext(); return; }
          var a = null;
          try { a = (typeof lineAudio === 'function') ? lineAudio(code) : null; } catch (e) {}
          if (a) a.addEventListener('ended', playNext, { once: true });
        };
        playNext();
      };
      kc.appendChild(listen);
      b.appendChild(kc);
    }
    if (m.goldenLine) {
      var gc = document.createElement('div'); gc.className = 'card review-card';
      gc.innerHTML = '<div class="rv"><span>السطر الذهبي</span><p class="gold-line">' + escG(m.goldenLine) + '</p></div>';
      b.appendChild(gc);
    }
    var again = document.createElement('button'); again.className = 'btn btn-red'; again.textContent = 'العب تاني';
    again.onclick = function () { stopVolVoice(); click(); try { startMission(m, info); } catch (e) { showError(); } };
    var back = document.createElement('button'); back.className = 'btn btn-dark'; back.textContent = 'رجوع';
    back.onclick = function () {
      click();
      loadData(function (data) { try { if (data) renderMenu(data); else showError(); } catch (e) { showError(); } });
    };
    b.appendChild(again); b.appendChild(back);
  }

  /* ---------- wiring (guarded) ---------- */
  try {
    var bw = elG('btnWeekly');
    if (bw) bw.onclick = function () { click(); openWeekly(); };
  } catch (e) {}
  try { window.c7OpenWeekly = openWeekly; } catch (e) {}
})();
