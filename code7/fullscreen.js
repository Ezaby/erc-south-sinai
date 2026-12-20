/* CODE 7 — full-screen interaction (Mohamed 2026-12-10 pilot S1E1; rollout to all episodes 2026-12-11).
   «الشاشة كلها هي المشهد»: the decision scene fills the phone edge-to-edge,
   choices are actions anchored ON the people in the scene, first tap previews
   the action (camera pushes toward the subject + the exact words he will say),
   second tap confirms, and the consequence is the scene itself changing —
   a reaction-state frame crossfades in with a camera push. No chips, strips,
   rings or dots carry the meaning. Episode end = image cards + interaction.
   Scoring/meters/stars/voice/timer/two-tap all run through app.js unchanged;
   this module renders decision + end surfaces for every episode that has FS data (fs-data-s*.js). */
(function () {
  'use strict';

  /* Per-decision scene data. Anchors are fractions of the portrait frame.
     label = short action phrase (what the player will DO), say = the exact
     words shown in the preview bubble, cap = 3–5 word outcome caption. */
  var S1E1 = { know: 'سبعة مبادئ… مش تحفظهم، تعيشهم في كل قرار.', dec: [
    { base: 'assets/scenes/fs/s1e1-d1-base.webp', vol: { x: .70, y: .34 }, opts: [
      { x: .20, y: .26, label: 'أقوله: إحنا مع الحكومة', say: 'إحنا مع الحكومة.', cap: 'الناس بعدت بثقتها', frame: 'assets/scenes/fs/s1e1-d1-r0.webp' },
      { x: .70, y: .52, dy: -38, label: 'أهدّيه وأسمعه', say: 'إحنا مع أي حد محتاج، ومش بنقف في صف حد.', cap: 'هدي… ووثق فينا', frame: 'assets/scenes/fs/s1e1-d1-r1.webp' },
      { x: .22, y: .52, dy: 36, label: 'أسكت وماردش عليه', say: 'مش هرد على حد.', cap: 'غضبه زاد أكتر', frame: 'assets/scenes/fs/s1e1-d1-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e1-d2-base.webp', vol: { x: .55, y: .44 }, opts: [
      { x: .52, y: .40, label: 'أوافق وأقف للدعاية', say: 'أوافق، مفيش ضرر.', cap: 'الشارة بقت إعلان', frame: 'assets/scenes/fs/s1e1-d2-r0.webp' },
      { x: .22, y: .34, dy: -34, label: 'أرفض بلطف وأشرح', say: 'أرفض بلطف وأشرح إن الشارة بتحمي ومش للإعلان.', cap: 'احترم الرفض ومشينا', frame: 'assets/scenes/fs/s1e1-d2-r1.webp' },
      { x: .82, y: .42, dy: -48, label: 'أوافق لو دفع للفريق', say: 'أوافق بس لو دفع للفريق.', cap: 'الفلوس لوثت الشارة', frame: 'assets/scenes/fs/s1e1-d2-r2.webp' }
    ]},
    { base: 'assets/scenes/fs/s1e1-d3-base.webp', vol: { x: .78, y: .36 }, opts: [
      { x: .46, y: .56, dy: 64, label: 'آخد الفلوس عشان ما أحرجوش', say: 'أقبل عشان ما أحرجوش.', cap: 'الخدمة بقى لها تمن', frame: 'assets/scenes/fs/s1e1-d3-r0.webp' },
      { x: .78, y: .30, label: 'أشكره وأرفض بهدوء', say: 'أشكره وأرفض بهدوء. الخدمة تطوعية.', cap: 'شكرنا من قلبه', frame: 'assets/scenes/fs/s1e1-d3-r1.webp' },
      { x: .86, y: .60, dy: -12, label: 'آخدها في صندوق الفريق سرًا', say: 'أقبل وأحطها في صندوق الفريق من غير ما أقول.', cap: 'السر بيهد الثقة', frame: 'assets/scenes/fs/s1e1-d3-r2.webp' }
    ]}
  ] };
  /* Episode data lives in fs-data-s1..s4.js (window.C7FS_DATA[epId] =
     { know, knowImg?, dec: [ {base, vol:{x,y}, opts:[{x,y,dy?,label,say,cap,frame} x3]} x3 ] }).
     S1E1 seed above stays inline so the pilot never depends on a data file. */
  function epData() {
    var all = window.C7FS_DATA || {};
    return all[EP.ep.id] || (EP.ep.id === 's1e1' ? S1E1 : null);
  }
  function has(epId) {
    var all = window.C7FS_DATA || {};
    var d = all[epId] || (epId === 's1e1' ? S1E1 : null);
    return !!(d && d.dec && d.dec.length === 3);
  }
  var stage = null, pending = null, consTimer = null, consDoneCb = null, lastFrame = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function play() { return document.getElementById('scr-play'); }
  function enterFs() { var p = play(); if (p) p.classList.add('fs-mode'); }
  function exitFs() { var p = play(); if (p) p.classList.remove('fs-mode'); stage = null; pending = null; }

  /* label sits beside the person (never over the face); the dot marks the
     subject. Returns inline style + which edge the dot hangs on. */
  function labelStyle(o) {
    var dy = o.dy || 0, side, tx, ty;
    if (o.x < .34) { side = 'l'; tx = '16px'; ty = 'calc(-50% + ' + dy + 'px)'; }
    else if (o.x > .66) { side = 'r'; tx = 'calc(-100% - 16px)'; ty = 'calc(-50% + ' + dy + 'px)'; }
    else { side = 'b'; tx = '-50%'; ty = (18 + dy) + 'px'; }
    return { side: side, style: 'left:' + (o.x * 100) + '%;top:' + (o.y * 100) + '%;--tx:' + tx + ';--ty:' + ty };
  }
  function preload(src) {
    var im = new Image(); im.src = src;
    if (im.decode) im.decode().catch(function () {});
    return im;
  }

  /* ---------- decision surface ---------- */
  function renderDecision() {
    enterFs();
    var ep = EP.ep, d = ep.decisions[EP.idx], data = epData().dec[EP.idx];
    renderMeters();
    var body = el('playBody'); body.innerHTML = '';
    pending = null;
    stage = document.createElement('div');
    stage.className = 'fs-stage'; stage.id = 'fsStage';
    stage.innerHTML =
      '<div class="fs-cam" id="fsCam">' +
        (lastFrame && lastFrame !== data.base ? '<img class="fs-img fs-prev" src="' + lastFrame + '" alt="">' : '') +
        '<img class="fs-img fs-base" id="fsBase" alt="">' +
        '<img class="fs-img fs-react" id="fsReact" alt="">' +
      '</div>' +
      '<div class="fs-loading"><i></i><span>بنجهّز المشهد…</span></div>' +
      '<div class="fs-shade"></div>' +
      '<div class="fs-prompt"><b>قرار ' + AR(EP.idx + 1) + ' من ' + AR(ep.decisions.length) + '</b><span>' + esc(d.prompt) + '</span></div>' +
      '<div class="fs-timer" id="fsTimer" hidden><i id="fsTimerFill"></i></div>' +
      '<div class="fs-actions" id="fsActions"></div>' +
      '<div class="fs-say" id="fsSay" hidden></div>' +
      '<div class="fs-cap" id="fsCap" hidden></div>' +
      '<div class="feedback fs-feedback" id="epFeedback"></div>';
    body.appendChild(stage);
    /* Warm every frame of the episode up front (bases first): on a weak
       connection the next scene is already travelling while this one plays.
       The surface stays veiled (previous frame blurred / gradient + spinner)
       until the base frame is decoded — never a black void. */
    epData().dec.forEach(function (d2) { preload(d2.base); });
    data.opts.forEach(function (o) { preload(o.frame); });
    var readyDone = false;
    function markReady() {
      if (readyDone || !stage) return; readyDone = true;
      stage.classList.add('ready');
      runTimer(optsWrap);
    }
    var baseImg = stage.querySelector('#fsBase');
    var loadCap = setTimeout(markReady, 4500); /* slow network: play on the backdrop, frame fades in when it lands */
    baseImg.onload = function () {
      lastFrame = baseImg.getAttribute('src');
      if (stage) stage.classList.add('frame-on');
      if (baseImg.decode) baseImg.decode().then(function () { clearTimeout(loadCap); markReady(); }, markReady);
      else { clearTimeout(loadCap); markReady(); }
    };
    baseImg.onerror = function () {
      /* base failed: fall back to a reaction frame of the same scene */
      if (baseImg.dataset.fb) { clearTimeout(loadCap); markReady(); return; }
      baseImg.dataset.fb = '1'; baseImg.src = data.opts[1].frame;
    };
    baseImg.src = data.base;

    /* hidden option buttons: chooseOption()/applyOutcome() stay the single
       outcome path (points, meters, voice, gating) exactly as before */
    var optsWrap = document.createElement('div'); optsWrap.style.display = 'none';
    var optBtns = d.options.map(function (t) {
      var b = document.createElement('button'); b.className = 'opt'; b.textContent = t;
      optsWrap.appendChild(b); return b;
    });
    stage.appendChild(optsWrap);

    var actions = stage.querySelector('#fsActions');
    var order = shuffle(data.opts.map(function (o, i) { return i; }));
    order.forEach(function (i) {
      var o = data.opts[i];
      var b = document.createElement('button');
      var ls = labelStyle(o);
      b.className = 'fs-act'; b.dataset.i = i; b.dataset.side = ls.side;
      b.setAttribute('style', ls.style + ';animation-delay:' + (order.indexOf(i) * 90) + 'ms');
      b.innerHTML = '<span class="fs-act-dot"></span>' + esc(o.label);
      b.onclick = function () { tapAction(i, b, optsWrap, optBtns); };
      actions.appendChild(b);
    });

    if (SETTINGS.difficulty === 'calm') {
      var hb = document.createElement('button');
      hb.className = 'fs-hint'; hb.textContent = '💡 تلميح (−٣)';
      hb.onclick = function () {
        EP.hintUsed = true; hb.remove(); snd('click');
        var hint = pick([lineById('H-045'), lineById('H-046'), lineById('H-047')]);
        var w = document.createElement('div'); w.className = 'fs-hint-bubble'; stage.appendChild(w);
        setBubble(w, hint, 'haneen-focus.webp');
        setTimeout(function () { w.remove(); }, 9000);
      };
      stage.appendChild(hb);
    }
    /* timer starts in markReady(), once the scene is actually visible */
  }

  function runTimer(optsWrap) {
    var diff = DIFFS[SETTINGS.difficulty];
    if (diff.secs <= 0) return;
    var wrap = stage.querySelector('#fsTimer'), fill = stage.querySelector('#fsTimerFill');
    wrap.hidden = false;
    EP.remain = diff.secs * 10;
    heartbeat('normal');
    EP.timer = setInterval(function () {
      EP.remain--;
      if (EP.vitals != null) {
        EP.vitals = Math.max(0, EP.vitals - (SETTINGS.difficulty === 'nightmare' ? 0.16 : 0.09) * (EP.wxRisk === 'high' ? 1.5 : EP.wxRisk === 'watch' ? 1.25 : 1));
        updateVitals();
        alarm(EP.vitals < 30 && EP.vitals > 0);
        if (EP.vitals <= 0) { stopEpTimer(); snd('flatline'); chooseOption(-1, null, optsWrap); return; }
      }
      var frac = EP.remain / (diff.secs * 10);
      fill.style.width = (frac * 100) + '%';
      fill.style.background = frac < .25 ? 'var(--bad)' : 'var(--red)';
      heartbeat(frac > .5 ? 'normal' : frac > .25 ? 'slow' : 'dying');
      if (EP.remain <= 0) { stopEpTimer(); snd('flatline'); chooseOption(-1, null, optsWrap); }
    }, 100);
  }

  /* first tap = preview the action in the scene; second tap confirms */
  function tapAction(i, btn, optsWrap, optBtns) {
    if (!stage || btn.disabled) return;
    var data = epData().dec[EP.idx], o = data.opts[i];
    if (pending === i) {
      pending = null;
      stage.querySelectorAll('.fs-act').forEach(function (b) { b.disabled = true; b.classList.toggle('sel', b === btn); });
      var say = stage.querySelector('#fsSay'); if (say) say.hidden = true;
      snd('click');
      chooseOption(i, optBtns[i], optsWrap);
      return;
    }
    pending = i; snd('click');
    stage.querySelectorAll('.fs-act').forEach(function (b) { b.classList.toggle('sel', b === btn); });
    /* camera pushes toward the person the action acts on */
    var cam = stage.querySelector('#fsCam');
    cam.style.transformOrigin = (o.x * 100) + '% ' + (o.y * 100) + '%';
    cam.classList.add('push');
    /* the exact words he will say, in a bubble by the volunteer */
    var say = stage.querySelector('#fsSay');
    say.hidden = false;
    say.setAttribute('style', labelStyle({ x: data.vol.x, y: Math.max(.22, data.vol.y - .22) }).style);
    say.innerHTML = '<span class="fs-say-words">«' + esc(o.say) + '»</span>' +
      '<span class="fs-say-hint">دوس تاني على نفس الفعل للتأكيد</span>';
  }

  /* consequence = the scene itself changes: reaction frame crossfades in
     under a slow camera push; caption is 3–5 words, voice carries the rest */
  function playConsequence(chosen, timedOut, onDone) {
    if (!stage) { onDone(); return; }
    var data = epData().dec[EP.idx];
    var cam = stage.querySelector('#fsCam');
    var react = stage.querySelector('#fsReact');
    var cap = stage.querySelector('#fsCap');
    var actions = stage.querySelector('#fsActions');
    if (actions) actions.classList.add('gone');
    consDoneCb = onDone;
    if (timedOut || chosen == null || chosen < 0) {
      cam.classList.add('timeout');
      cap.hidden = false; cap.textContent = 'الوقت خلص من غير قرار';
    } else {
      var o = data.opts[chosen];
      lastFrame = o.frame;
      cam.style.transformOrigin = (o.x * 100) + '% ' + (o.y * 100) + '%';
      cam.classList.remove('push'); cam.classList.add('conseq');
      var showReact = function () { react.classList.add('on'); };
      react.onload = function () {
        if (react.decode) react.decode().then(showReact, showReact); else showReact();
      };
      react.onerror = function () { /* keep the base scene; caption + voice carry it */ };
      react.src = o.frame;
      if (react.complete && react.naturalWidth) showReact();
      cap.hidden = false; cap.textContent = o.cap;
    }
    clearTimeout(consTimer);
    consTimer = setTimeout(finishCurrent, 2400);
  }
  function finishCurrent() {
    clearTimeout(consTimer);
    if (stage) {
      var react = stage.querySelector('#fsReact');
      if (react && react.src) react.classList.add('on');
      var cam = stage.querySelector('#fsCam');
      if (cam) { cam.classList.remove('push'); cam.classList.add('conseq', 'settled'); }
    }
    if (consDoneCb) { var cb = consDoneCb; consDoneCb = null; cb(); }
  }

  /* ---------- episode end: image + interaction, no article ---------- */
  function endCardHTML(en, idx) {
    var data = epData().dec[idx];
    var frame = (en && !en.timedOut && en.chosenIdx != null && data.opts[en.chosenIdx])
      ? data.opts[en.chosenIdx].frame : data.base;
    var cap = en && en.timedOut ? 'الوقت خلص' : (en && data.opts[en.chosenIdx] ? data.opts[en.chosenIdx].cap : '');
    var mark = en && en.timedOut ? '⏱' : en && en.correct ? '✓' : '✗';
    var cls = en && en.timedOut ? 'to' : en && en.correct ? 'ok' : 'bad';
    return '<button class="fs-end-card ' + cls + '" data-dec="' + idx + '">' +
      '<img src="' + frame + '" alt="" onerror="this.style.display=\'none\'">' +
      '<span class="fs-end-mark">' + mark + '</span>' +
      '<span class="fs-end-cap">' + esc(cap) + '</span><span class="fs-end-play">▶ دوس تعيد اللحظة</span></button>';
  }

  function renderEnd(ctx) {
    enterFs();
    var ep = EP.ep;
    var body = el('playBody'); body.innerHTML = '';
    var wrap = document.createElement('div'); wrap.className = 'fs-end'; body.appendChild(wrap);
    var stars = '★'.repeat(ctx.stars) + '☆'.repeat(3 - ctx.stars);
    wrap.innerHTML =
      '<div class="fs-end-head"><div class="fs-end-stars">' + stars + '</div>' +
      '<div class="fs-end-nums"><span>🎯 ' + AR(EP.points) + ' نقطة</span><span>✓ ' + AR(EP.correctCount) + '/' + AR(ep.decisions.length) + '</span><span>🎖 ' + AR(ctx.rating) + '/١٠</span></div></div>' +
      '<div class="fs-voice" id="fsEndVoice"></div>' +
      '<div class="fs-end-cards">' + EP.log.map(function (en, i) { return endCardHTML(en, i); }).join('') + '</div>' +
      '<div class="fs-know"><img src="' + esc(epData().knowImg || ('assets/scenes/' + ep.id + '.webp')) + '" alt="" onerror="this.style.display=\'none\'">' +
      '<div><b>📖 ' + esc(ep.card ? ep.card.title : ep.title) + '</b><span>' + esc(epData().know || '') + '</span></div></div>' +
      (ctx.golden ? '<p class="fs-end-note fs-golden">✨ ' + esc(ctx.golden) + '</p>' : '') +
      (ctx.seasonEnd ? '<p class="fs-end-note">🏁 خلّصت موسم كامل! خد استراحة وارجع بكرة — الاستمرارية بتزوّد الستريك.</p>' : '') +
      (ctx.oath && ctx.oath.length ? '<div class="fs-oath">' + ctx.oath.map(function (o) { return '<p>✋ ' + esc(o.text) + '</p>'; }).join('') + '</div>' : '') +
      (ctx.discuss ? '<p class="fs-end-note">💬 سؤال نقاش مفتوح: ' + esc(ctx.discuss) + '</p>' : '') +
      '<div class="fs-commit" id="fsCommit"></div>' +
      (ctx.improved ? '<p class="fs-end-note ok">دي أحسن محاولة ليك في الحلقة دي ✅</p>' : '<p class="fs-end-note">نتيجتك المحفوظة أعلى — العب تاني وحسّنها.</p>') +
      (ctx.livingSummary ? '<p class="fs-end-note">' + esc(ctx.livingSummary) + '</p>' : '') +
      '<div id="fsEndBtns"></div>';
    setBubble(wrap.querySelector('#fsEndVoice'), ctx.outro || ctx.starLine,
      ctx.stars >= 2 ? 'haneen-celebrate.webp' : 'haneen-welcome.webp');
    if (ep.id.indexOf('s1') === 0) {
      var mw = document.createElement('div'); mw.className = 'fs-voice';
      wrap.querySelector('#fsEndVoice').after(mw);
      setBubble(mw, { id: null, text: ctx.stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.' },
        ctx.stars >= 2 ? 'malak-celebrate.webp' : 'malak-calm.webp');
      var _mw = mw.querySelector('.who'); if (_mw) _mw.textContent = 'ملك — متطوعة الموسم الأول';
      var _mi = mw.querySelector('.haneen-row img'); if (_mi) _mi.alt = 'ملك';
    }
    if (ep.id.indexOf('s2') === 0) {
      var gw = document.createElement('div'); gw.className = 'fs-voice';
      wrap.querySelector('#fsEndVoice').after(gw);
      setBubble(gw, { id: null, text: ctx.stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.' },
        ctx.stars >= 2 ? 'gharam-celebrate.webp' : 'gharam-calm.webp');
      var _gw = gw.querySelector('.who'); if (_gw) _gw.textContent = 'غرام — متطوعة الموسم الثاني';
      var _gi = gw.querySelector('.haneen-row img'); if (_gi) _gi.alt = 'غرام';
    }
    if (ep.id.indexOf('s4') === 0) {
      var rw = document.createElement('div'); rw.className = 'fs-voice';
      wrap.querySelector('#fsEndVoice').after(rw);
      setBubble(rw, { id: null, text: ctx.stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.' },
        ctx.stars >= 2 ? 'rahma-celebrate.webp' : 'rahma-calm.webp');
      var _rw = rw.querySelector('.who'); if (_rw) _rw.textContent = 'رحمة — متطوعة الموسم الرابع';
      var _ri = rw.querySelector('.haneen-row img'); if (_ri) _ri.alt = 'رحمة';
    }
    wrap.querySelectorAll('.fs-end-card').forEach(function (card) {
      card.onclick = function () { replayMoment(+card.dataset.dec); };
    });
    /* one self-commitment tap (spaced-retrieval debrief, kept as interaction) */
    try {
      var cm = wrap.querySelector('#fsCommit');
      if (cm && typeof COMMITMENTS !== 'undefined' && typeof LEARNING !== 'undefined') {
        cm.innerHTML = '<p>حاجة واحدة هعملها بشكل مختلف المرة الجاية:</p>';
        COMMITMENTS.forEach(function (c, ci) {
          var b = document.createElement('button');
          b.className = 'commit-chip' + (LEARNING.debrief[ep.id] === ci ? ' on' : '');
          b.textContent = c;
          b.onclick = function () {
            LEARNING.debrief[ep.id] = ci; saveLearning(); snd('click');
            cm.querySelectorAll('.commit-chip').forEach(function (x, xi) { x.classList.toggle('on', xi === ci); });
          };
          cm.appendChild(b);
        });
      }
    } catch (e) {}
    var btns = wrap.querySelector('#fsEndBtns');
    if (EP.livingLost > 0) offerReplayButton(btns);
    var done = document.createElement('button');
    done.className = 'btn btn-red'; done.textContent = ctx.nx ? 'كمّل الرحلة' : 'رجوع للرحلة';
    done.onclick = function () { exitFs(); renderHome(); show('scr-home'); };
    btns.appendChild(done);
    if (ctx.streakLine) { var w2 = document.createElement('div'); w2.className = 'fs-voice'; btns.appendChild(w2); setBubble(w2, ctx.streakLine, 'haneen-celebrate.webp', { silent: true }); }
    if (ctx.newRank !== ctx.oldRank) {
      var w3 = document.createElement('div'); w3.className = 'fs-voice'; btns.appendChild(w3);
      setBubble(w3, ctx.newRank === 'متطوع نشط' ? lineById('H-070') : ctx.newRank === 'مسعف ميداني' ? lineById('H-071') : lineById('H-072'), 'haneen-celebrate.webp', { silent: true });
      snd('success');
    }
  }

  /* tap a card: that moment replays full-screen with its voice line */
  function replayMoment(idx) {
    var en = EP.log[idx], d = EP.ep.decisions[idx], data = epData().dec[idx];
    if (!en || !d) return;
    snd('click');
    var frame = (!en.timedOut && en.chosenIdx != null && data.opts[en.chosenIdx])
      ? data.opts[en.chosenIdx].frame : data.base;
    var ov = document.createElement('div'); ov.className = 'fs-replay';
    ov.innerHTML = '<img class="fs-replay-img" src="' + frame + '" alt="" onerror="this.style.display=\'none\'">' +
      '<div class="fs-cap">' + esc(en.timedOut ? 'الوقت خلص من غير قرار' : data.opts[en.chosenIdx].cap) + '</div>' +
      '<div class="fs-voice fs-replay-voice"></div>' +
      '<button class="fs-replay-close">✕ ارجع للخلاصة</button>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add('on'); });
    var line = en.correct ? d.okLine : d.badLine;
    if (line) setBubble(ov.querySelector('.fs-replay-voice'), line, en.correct ? 'haneen-proud.webp' : 'haneen-serious.webp');
    ov.querySelector('.fs-replay-close').onclick = function () { stopLineAudio(); ov.remove(); };
  }

  function renderFail() {
    enterFs();
    var ep = EP.ep;
    var body = el('playBody'); body.innerHTML = '';
    var wrap = document.createElement('div'); wrap.className = 'fs-stage fs-fail';
    wrap.innerHTML = '<div class="fs-cam"><img class="fs-img" src="' + epData().dec[Math.min(EP.idx, 2)].base + '" alt="" onerror="this.style.display=\'none\'"></div>' +
      '<div class="fs-shade"></div><div class="fs-fail-box">' +
      '<div class="fs-voice" id="fsFailVoice"></div>' +
      '<p>الحلقة وقفت هنا — المحاولة دي مش هتتحسب.<br>راجع وارجع أقوى.</p><div id="fsFailBtns"></div></div>';
    body.appendChild(wrap);
    setBubble(wrap.querySelector('#fsFailVoice'), lineById('H-064'), 'haneen-serious.webp');
    var btns = wrap.querySelector('#fsFailBtns');
    var r = document.createElement('button'); r.className = 'btn btn-red'; r.textContent = 'إعادة الحلقة';
    r.onclick = function () { startEpisode(EP.season, ep); };
    btns.appendChild(r);
    offerReplayButton(btns);
    var h = document.createElement('button'); h.className = 'btn btn-ghost'; h.textContent = 'رجوع للرحلة';
    h.onclick = function () { exitFs(); renderHome(); show('scr-home'); };
    btns.appendChild(h);
  }

  window.C7FS = {
    has: has,
    isPilot: has,
    renderDecision: renderDecision,
    playConsequence: playConsequence,
    finishCurrent: finishCurrent,
    renderEnd: renderEnd,
    renderFail: renderFail,
    exit: exitFs
  };
})();
