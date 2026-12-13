/* CODE 7 — وقف النزيف (Skills Lab, 2026-12-13)
   Module: bleedsim.js — window.C7BLEED. Practical hands-on bleeding-control
   simulation beside CPR: one casualty, severe leg bleeding after a
   motorcycle fall, escalating exactly as the guidelines teach —
   safety + gloves + call ١٢٣ → firm direct pressure (real press-and-hold
   on the wound inside the scene, force builds while held, releasing to
   peek is coached and scored) → soaked pad: add on top, never remove →
   wound packing (3 gauze packs, press-and-hold each) → pressure again →
   bleeding still spurting = tourniquet decision → placement zones
   (٥–٧ سم فوق الجرح، مش على مفصل — wrong placement is retried while the
   casualty keeps bleeding) → tighten the windlass twist by twist
   (press-and-hold) until bleeding stops → pain complaint: never loosen →
   record the time, keep it uncovered, hand over to the ambulance crew.
   Decisions are in-scene zones gated by the two-tap rule (C7TT.arm) and
   mirrored behind «الاختيارات نصيًا»; the physical press-and-hold actions
   are exempt from two-tap like the CPR press (owner's standing rule).
   Casualty stability meter drains while bleeding is uncontrolled and
   slows/stops as each step lands. NO deceased/expectant state: the floor
   is critical-but-supported until the ambulance takes over («بنفضل شغالين
   لحد ما ييجي الإسعاف»). Haneen coaches in TEXT ONLY (voice untouchable).
   Content basis: ERC Guidelines 2025 First Aid (life-threatening bleeding:
   direct pressure → haemostatic/packed dressing → tourniquet 5–7 cm above
   injury, not over a joint, tighten until bleeding stops, write the time,
   do not release) + IFRC International First Aid Guidelines 2020 (severe
   bleeding) + WHO Community First Aid Response pocket guide + ACS Stop
   the Bleed. ERC vehicle rule honoured (plain white pickup in scene,
   الإسعاف separate authority); casualty is male, treated by a male
   volunteer. API: C7BLEED.start(container, opts, onDone) / stop() /
   active(). Result: {outcome:'controlled', grade:'great'|'mid'|'poor',
   stability, errors, peeks, seconds}. Awards NO points itself — the lab
   maps 15/8/3 + «وقف النزيف» badge, like C7CPR/C7SAFE. */
(function () {
  'use strict';

  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7bleed', '1');
    st.textContent = [
      '.bleed-wrap{padding:12px;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}',
      '.bleed-wrap img{-webkit-user-drag:none}',
      '.bleed-stage{position:relative;border-radius:16px;overflow:hidden;border:1.5px solid #2a2a33;background:#14161d;aspect-ratio:16/9;touch-action:none}',
      '.bleed-scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:filter .6s ease}',
      '.bleed-stage.fx-good .bleed-scene{filter:saturate(1.12) brightness(1.05)}',
      '.bleed-stage.fx-bad .bleed-scene{filter:saturate(.6) brightness(.8) contrast(1.08)}',
      '.bleed-stage.fx-bad{animation:bleedShake .45s ease}',
      '@keyframes bleedShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}',
      '.bleed-vig{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s ease;background:radial-gradient(ellipse at center,transparent 50%,rgba(180,10,25,.6) 100%)}',
      '.bleed-stage.critical .bleed-vig{opacity:1;animation:bleedPulse 1.1s ease-in-out infinite}',
      '@keyframes bleedPulse{0%,100%{opacity:.45}50%{opacity:1}}',
      '.bleed-zone{position:absolute;transform:translate(-50%,-50%);z-index:6;background:rgba(10,10,14,.8);color:#fff;border:1.5px solid rgba(255,210,90,.95);border-radius:99px;padding:7px 12px;font-size:13px;font-weight:800;line-height:1.5;max-width:48%;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.5);cursor:pointer}',
      '.bleed-zone::before{content:"";position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);width:9px;height:9px;border-radius:50%;background:rgba(255,210,90,1);box-shadow:0 0 0 3px rgba(255,210,90,.35);animation:bleedDot 1.4s ease-in-out infinite}',
      '@keyframes bleedDot{0%,100%{box-shadow:0 0 0 2px rgba(255,210,90,.5)}50%{box-shadow:0 0 0 7px rgba(255,210,90,.12)}}',
      '.bleed-zone.done-good{border-color:#2ecc71;background:rgba(10,60,35,.9)}',
      '.bleed-zone.done-part{border-color:#f5a623;background:rgba(70,45,5,.9)}',
      '.bleed-zone.done-bad{border-color:#ff5040;background:rgba(80,12,10,.92)}',
      '.bleed-zone[disabled]{opacity:.92;pointer-events:none}',
      /* press-and-hold target: the wound / windlass itself */
      '.bleed-press{position:absolute;transform:translate(-50%,-50%);z-index:6;width:34%;aspect-ratio:1.5;border-radius:50%;border:2.5px dashed rgba(255,210,90,.95);background:radial-gradient(ellipse at center,rgba(232,17,45,.18),rgba(232,17,45,0) 70%);cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}',
      '.bleed-press .pl{position:absolute;left:50%;top:-34px;transform:translateX(-50%);white-space:nowrap;background:rgba(10,10,14,.85);color:#fff;border:1.5px solid rgba(255,210,90,.95);border-radius:99px;padding:5px 12px;font-size:13px;font-weight:800}',
      '.bleed-press.holding{border-style:solid;border-color:#2ecc71;background:radial-gradient(ellipse at center,rgba(46,204,113,.3),rgba(46,204,113,0) 72%)}',
      '.bleed-press.holding .pl{border-color:#2ecc71}',
      '.bleed-burst{position:absolute;transform:translate(-50%,-50%);z-index:8;font-size:50px;pointer-events:none;animation:bleedBurst 1.5s ease forwards;text-shadow:0 6px 22px rgba(0,0,0,.6)}',
      '@keyframes bleedBurst{0%{opacity:0;scale:.4}22%{opacity:1;scale:1.25}45%{scale:1}100%{opacity:0;scale:1.05;translate:0 -26px}}',
      '.bleed-cap{position:absolute;left:0;right:0;bottom:0;z-index:7;background:linear-gradient(180deg,transparent,rgba(5,5,8,.93) 40%);color:#fff;padding:26px 14px 11px;font-size:14.5px;font-weight:800;line-height:1.75;opacity:0;transform:translateY(8px);transition:opacity .4s ease,transform .4s ease;pointer-events:none}',
      '.bleed-cap.on{opacity:1;transform:none}',
      '.bleed-meter{margin-top:10px}',
      '.bleed-meter .m-head{display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-bottom:4px}',
      '.bleed-meter .m-bar{height:12px;border-radius:99px;background:#26262c;overflow:hidden}',
      '.bleed-meter .m-fill{height:100%;border-radius:99px;transition:width .35s linear,background .6s ease}',
      '.bleed-force{margin-top:8px}',
      '.bleed-force .m-bar{position:relative}',
      '.bleed-force .zone-ok{position:absolute;top:0;bottom:0;left:55%;width:40%;background:rgba(46,204,113,.35)}',
      '.bleed-prog{display:flex;gap:5px;margin:2px 0 10px}',
      '.bleed-prog i{flex:1;height:5px;border-radius:99px;background:#2c2c34}',
      '.bleed-prog i.on{background:var(--red,#e8112d)}',
      '.bleed-prog i.done{background:var(--gold,#d9a441)}',
      '.bleed-coach{margin-top:10px}',
      '.bleed-txtbtn{margin-top:8px}',
      '.bleed-debrief{margin-top:10px;background:#101318;border:1px solid #2a2f3a;border-radius:14px;padding:12px 14px;line-height:1.85;font-size:14.5px}',
      '.bleed-debrief b{color:rgba(255,210,90,1)}',
      '.bleed-debrief .src{display:block;margin-top:6px;font-size:12px;color:#9aa3b2;font-weight:700;line-height:1.7}',
      '@media (prefers-reduced-motion: reduce){.bleed-stage.fx-bad{animation:none}.bleed-zone::before{animation:none}.bleed-stage.critical .bleed-vig{animation:none}}'
    ].join('\n');
    var old = document.querySelector('style[data-c7bleed]');
    if (old) old.remove();
    document.head.appendChild(st);
  } catch (e) {}

  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function AR(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD[+c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snd(name) { try { if (typeof window.snd === 'function') window.snd(name); } catch (e) {} }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  var IMG_P = 'assets/bleed-scene-pressure.webp';
  var IMG_T = 'assets/bleed-scene-tourniquet.webp';
  var STEPS = 7; /* أمان · ضغط · شاش · حشو · تورنيكيت · شد · تسليم */

  var cur = null;
  function stop() { if (cur) { cur.dead = true; cur.timers.forEach(clearTimeout); clearInterval(cur.tick); cur = null; } }

  function start(container, opts, onDone) {
    stop();
    opts = opts || {};
    var spk = opts.speaker || { name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp' };
    var S = cur = {
      dead: false, finished: false, timers: [], tick: null,
      step: 0, stability: 100, drain: 0, /* stability points lost per second */
      errors: 0, peeks: 0, locked: false, t0: Date.now(),
      holding: false, force: 0, progress: 0, need: 0, releaseAt: 0,
      packs: 0, twists: 0, twistsNeed: 3, placed: false, loosened: false,
      holdDone: null, lastTick: Date.now()
    };

    function later(fn, ms) { var t = setTimeout(function () { if (!S.dead) fn(); }, ms); S.timers.push(t); return t; }
    function q(id) { return container.querySelector('#' + id); }

    /* casualty stability: drains while bleeding uncontrolled; floor is
       critical-but-supported, never a deceased state. */
    S.tick = setInterval(function () {
      if (S.dead) return;
      var now = Date.now(), dt = (now - S.lastTick) / 1000; S.lastTick = now;
      if (S.drain > 0) S.stability = clamp(S.stability - S.drain * dt, 18, 100);
      if (S.holding) {
        S.force = clamp(S.force + dt * 70, 0, 100);
        if (S.force >= 50 && S.need > 0) {
          S.progress += dt;
          if (S.progress >= S.need) { var cb = S.holdDone; S.need = 0; S.holdDone = null; if (cb) cb(); }
        }
      } else {
        S.force = clamp(S.force - dt * 160, 0, 100);
      }
      meter(); forceBar();
    }, 100);

    function coach(text, mood) {
      var img = q('bleedCoachImg'), txt = q('bleedCoachTxt');
      if (img) img.src = 'assets/' + (mood === 'proud' ? (spk.proud || spk.neutral) :
        mood === 'celebrate' ? (spk.celebrate || spk.proud || spk.neutral) :
        mood === 'serious' ? (spk.serious || spk.neutral) : spk.neutral);
      if (txt) txt.textContent = text;
    }
    function meter() {
      var f = q('bleedMeterFill'), v = q('bleedMeterVal'), stage = q('bleedStage');
      var s = Math.round(S.stability);
      if (f) { f.style.width = s + '%';
        f.style.background = s >= 70 ? 'var(--ok,#2fbf71)' : s >= 45 ? '#f5a623' : 'var(--bad,#ff5040)'; }
      if (v) v.textContent = AR(s) + '٪' + (S.drain > 0.5 ? ' · بينزف' : S.drain > 0 ? ' · النزيف بيقل' : ' · النزيف واقف');
      if (stage) stage.classList.toggle('critical', s < 45 && S.drain > 0);
    }
    function forceBar() {
      var f = q('bleedForceFill'), v = q('bleedForceVal');
      if (f) { f.style.width = Math.round(S.force) + '%';
        f.style.background = S.force >= 55 && S.force <= 97 ? 'var(--ok,#2fbf71)' : S.force > 97 ? '#f5a623' : '#8a93a5'; }
      if (v && S.need > 0) v.textContent = 'ثبّت الضغط… ' + AR(Math.round(clamp(S.progress / S.need, 0, 1) * 100)) + '٪';
    }
    function prog() {
      var p = q('bleedProg'); if (!p) return;
      var html = '';
      for (var i = 0; i < STEPS; i++) html += '<i class="' + (i < S.step ? 'done' : i === S.step ? 'on' : '') + '"></i>';
      p.innerHTML = html;
    }
    function shell(inner, force) {
      container.innerHTML =
        '<div class="card bleed-wrap"><h3 style="margin-top:0">🩸 وقف النزيف — محاكاة عملية</h3>' +
        '<div class="bleed-prog" id="bleedProg"></div>' + inner +
        '<div class="bleed-meter"><div class="m-head"><span>🫀 استقرار المصاب</span><span id="bleedMeterVal"></span></div>' +
        '<div class="m-bar"><div class="m-fill" id="bleedMeterFill"></div></div></div>' +
        (force ? '<div class="bleed-meter bleed-force"><div class="m-head"><span>✋ قوة الضغط</span><span id="bleedForceVal">دوس وثبّت إيدك على الجرح</span></div>' +
        '<div class="m-bar"><div class="zone-ok"></div><div class="m-fill" id="bleedForceFill" style="width:0%"></div></div></div>' : '') +
        '<div class="haneen-row bleed-coach"><img id="bleedCoachImg" src="assets/' + spk.neutral + '" alt="">' +
        '<div class="bubble"><div class="who">' + esc(spk.name || 'القائدة حنين') + '</div>' +
        '<div class="txt" id="bleedCoachTxt"></div></div></div></div>';
      prog(); meter();
    }
    function stage(img, cap) {
      return '<div class="bleed-stage" id="bleedStage"><img class="bleed-scene" src="' + img + '" alt="">' +
        '<div class="bleed-vig"></div><div id="bleedZones"></div>' +
        '<div class="bleed-cap' + (cap ? ' on' : '') + '" id="bleedCap">' + esc(cap || '') + '</div></div>' +
        '<div id="bleedNext"></div>';
    }
    function burst(x, y, icon) {
      var s = q('bleedStage'); if (!s) return;
      var b = document.createElement('div');
      b.className = 'bleed-burst'; b.style.left = x + '%'; b.style.top = Math.max(12, y - 14) + '%';
      b.textContent = icon; s.appendChild(b);
    }
    function fx(kind) {
      var s = q('bleedStage'); if (!s) return;
      s.classList.remove('fx-good', 'fx-bad');
      if (kind) s.classList.add(kind);
    }
    function cap(text) { var c = q('bleedCap'); if (c) { c.textContent = text; c.classList.add('on'); } }
    function nextBtn(label, fn, delay) {
      later(function () {
        var nx = q('bleedNext'); if (!nx) return;
        nx.innerHTML = '<button class="btn btn-red" id="bleedGo">' + label + '</button>';
        q('bleedGo').onclick = function () { snd('click'); fn(); };
      }, delay == null ? 900 : delay);
    }

    /* ---- generic two-tap decision beat (zones + text mirror) ---- */
    function decision(cfg) {
      S.locked = false;
      shell('<p style="font-weight:800;margin:0 0 4px">' + esc(cfg.title) + '</p>' +
        '<p style="line-height:1.85;margin:0 0 10px">' + esc(cfg.ask) + '</p>' +
        stage(cfg.img) +
        '<button class="btn btn-dark bleed-txtbtn" id="bleedTxtToggle">الاختيارات نصيًا</button>' +
        '<div id="bleedTxtOpts" class="hidden"></div>', false);
      coach(cfg.coach, 'neutral');
      var zones = q('bleedZones'), txtBox = q('bleedTxtOpts');
      cfg.opts.forEach(function (o, i) {
        var b = document.createElement('button');
        b.className = 'bleed-zone'; b.type = 'button';
        b.style.left = clamp(o.x, 19, 81) + '%'; b.style.top = o.y + '%';
        b.textContent = o.chip; b.setAttribute('aria-label', o.action);
        zones.appendChild(b);
        var tb = document.createElement('button');
        tb.className = 'btn btn-dark'; tb.type = 'button'; tb.textContent = o.action;
        txtBox.appendChild(tb);
        [b, tb].forEach(function (elBtn, k) {
          if (window.C7TT) C7TT.arm(elBtn, {
            key: 'bleed:' + cfg.id + ':' + i + (k ? ':txt' : ''), action: o.action,
            valid: function () { return !S.dead && !S.locked && document.contains(elBtn); }
          });
          elBtn.onclick = function () { pick(cfg, o, b, tb); };
        });
      });
      q('bleedTxtToggle').onclick = function () { snd('click'); txtBox.classList.toggle('hidden'); };
    }
    function pick(cfg, o, zoneBtn, txtBtn) {
      if (S.locked || S.dead) return;
      S.locked = true;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      if (o.q === 0) { S.errors++; S.stability = clamp(S.stability - 7, 18, 100); }
      if (o.q === 1) { S.errors += 0.5; S.stability = clamp(S.stability - 3, 18, 100); }
      snd(o.q === 2 ? 'correct' : o.q === 1 ? 'click' : 'wrong');
      buzz(o.q === 2 ? 30 : o.q === 0 ? 120 : 50);
      fx(o.q === 2 ? 'fx-good' : o.q === 0 ? 'fx-bad' : null);
      burst(o.x, o.y, o.q === 2 ? '✅' : o.q === 1 ? '⚠️' : '🚨');
      container.querySelectorAll('.bleed-zone').forEach(function (z) { z.disabled = true; });
      if (zoneBtn) zoneBtn.classList.add(o.q === 2 ? 'done-good' : o.q === 1 ? 'done-part' : 'done-bad');
      if (txtBtn) txtBtn.disabled = true;
      cap(o.cap);
      coach(o.coach, o.q === 2 ? 'proud' : o.q === 1 ? 'neutral' : 'serious');
      if (o.apply) o.apply();
      meter();
      nextBtn(cfg.nextLabel || 'الخطوة اللي بعدها ←', function () { cfg.after(o); });
    }

    /* ---- press-and-hold beat: your finger IS the hand on the wound ---- */
    function holdBeat(cfg) {
      S.locked = false; S.progress = 0; S.need = cfg.seconds; S.force = 0;
      shell('<p style="font-weight:800;margin:0 0 4px">' + esc(cfg.title) + '</p>' +
        '<p style="line-height:1.85;margin:0 0 10px">' + esc(cfg.ask) + '</p>' +
        stage(cfg.img), true);
      coach(cfg.coach, 'serious');
      var zones = q('bleedZones');
      var p = document.createElement('div');
      p.className = 'bleed-press'; p.id = 'bleedPress';
      p.style.left = cfg.x + '%'; p.style.top = cfg.y + '%';
      p.innerHTML = '<span class="pl">' + esc(cfg.label) + '</span>';
      p.setAttribute('role', 'button'); p.setAttribute('aria-label', cfg.label);
      zones.appendChild(p);
      var done = false;
      S.holdDone = function () {
        if (done || S.dead) return; done = true;
        S.holding = false; p.classList.remove('holding');
        snd('correct'); buzz(40); fx('fx-good');
        burst(cfg.x, cfg.y, cfg.doneIcon || '✅');
        cap(cfg.doneCap); coach(cfg.doneCoach, 'proud');
        if (cfg.apply) cfg.apply();
        meter();
        nextBtn(cfg.nextLabel || 'الخطوة اللي بعدها ←', cfg.after);
      };
      function down(e) {
        if (done || S.dead) return;
        e.preventDefault();
        try { p.setPointerCapture(e.pointerId); } catch (err) {}
        S.holding = true; p.classList.add('holding'); buzz(15);
        if (cfg.onHold) cfg.onHold();
      }
      function up(e) {
        if (!S.holding) return;
        S.holding = false; p.classList.remove('holding');
        if (done || S.dead) return;
        /* releasing mid-hold = lifting to peek: coached, progress decays */
        if (S.progress > 0.4 && S.progress < S.need) {
          S.peeks++; S.stability = clamp(S.stability - 2, 18, 100);
          S.progress = Math.max(0, S.progress - 1.2);
          cap('⚠️ رفعت إيدك! كل مرة تشيل الضغط، الجلطة اللي بتتكون بتتفك والنزيف يرجع.');
          coach('ما ترفعش إيدك عشان تبص. الضغط ثابت ومستمر لحد ما أقولك — إيدك هي السدادة دلوقتي.', 'serious');
          buzz(80);
        }
        if (cfg.onRelease) cfg.onRelease();
      }
      p.addEventListener('pointerdown', down);
      p.addEventListener('pointerup', up);
      p.addEventListener('pointercancel', up);
      p.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }

    /* ================= flow ================= */
    function intro() {
      S.step = 0; S.drain = 0;
      shell(stage(IMG_P, 'حادث موتوسيكل على الطريق… شاب واقع وجرح في رجله بينزف بغزارة، والدم بيندفع مع كل نبضة.') +
        '<div class="bleed-debrief"><b>النزيف الشديد بيقتل في دقايق</b> — أسرع من وصول الإسعاف. شغل إيدك هو اللي هيفرق:<br>' +
        '١) أمّن والبس قفازات واطلب ١٢٣ &nbsp; ٢) اضغط مباشرة وثبّت<br>' +
        '٣) احشو الجرح واربط &nbsp; ٤) لو لسه بيندفع: تورنيكيت فوق الجرح وشد لحد ما يقف<br>' +
        '<span class="src">القرارات: أول دوسة تعرض الإجراء بالظبط والتانية تأكيد. الضغط نفسه: دوس وثبّت صباعك على الجرح في المشهد — إيدك هي إيد المتطوع.</span></div>' +
        '<button class="btn btn-red" id="bleedStart">ابدأ 🩸</button>', false);
      coach('أهلًا بيك في مهارة وقف النزيف. هتشتغل بإيدك على مصاب حقيقي في المشهد، وكل ثانية تأخير هتبان على استقراره. جاهز؟', 'neutral');
      q('bleedStart').onclick = function () { snd('click'); stepSafety(); };
    }

    function stepSafety() {
      S.step = 0; S.drain = 0.55;
      decision({
        id: 'safety', img: IMG_P, title: '١ · أول لحظة',
        ask: 'وصلت لمكان الحادث. العربيات لسه ماشية جنبكم، والمصاب بينزف. أول حاجة تعملها؟',
        coach: 'بص على المشهد: خطر الطريق، دم بيندفع، وشنطة الإسعافات جنبك. رتّب أولوياتك.',
        opts: [
          { x: 24, y: 30, chip: '🧤 قفازات + تأمين', q: 2,
            action: 'أأمّن المكان بمثلث/كون، ألبس قفازات، وأخلي حد يطلب الإسعاف ١٢٣ — وبعدين أبدأ الضغط فورًا',
            cap: '✅ المكان اتأمّن، القفازات اتلبست، و١٢٣ في الطريق. دلوقتي إيدك على الجرح.',
            coach: 'كده بالظبط: سلامتك الأول، حماية من الدم، وطلب الإسعاف بدري — كل ده في ثواني، مش دقايق.' },
          { x: 54, y: 78, chip: '✋ اضغط فورًا', q: 1,
            action: 'أجري أضغط على الجرح بإيدي العارية فورًا من غير قفازات ولا تأمين ولا طلب إسعاف',
            cap: '⚠️ الضغط بدأ، بس إيدك مكشوفة للدم والعربيات لسه بتعدي جنبكم ومحدش طلب الإسعاف.',
            coach: 'الضغط السريع مهم، بس القفازات والتأمين وطلب ١٢٣ بياخدوا ثواني وبيحموا الكل. ما تضحيش بيهم.' },
          { x: 78, y: 34, chip: '📱 صوّر واستنى', q: 0,
            action: 'أصوّر الحادث وأستنى الإسعاف ييجي يتصرف، من غير ما ألمس المصاب',
            cap: '❌ الدم بيندفع وكل ثانية بتفرق… الاستقرار بينزل بسرعة.',
            coach: 'لأ. النزيف الشديد ممكن يقتل قبل الإسعاف ما يوصل. إيدك على الجرح هي أول علاج.' }
        ],
        after: stepPressure
      });
    }

    function stepPressure() {
      S.step = 1; S.drain = 0.85;
      holdBeat({
        img: IMG_P, x: 54, y: 80, seconds: 6, label: '✋ دوس وثبّت على الجرح',
        title: '٢ · ضغط مباشر',
        ask: 'حط شاش نضيف على الجرح واضغط بقوة بوزن جسمك. دوس وثبّت صباعك على الجرح نفسه وما ترفعش إيدك.',
        coach: 'اضغط جامد وثبّت. القوة لازم توصل للمنطقة الخضرا وتفضل ثابتة — وما ترفعش عشان تبص.',
        doneCap: '✅ الضغط ثابت وقوي… اندفاع الدم هدّي شوية، بس الشاش بدأ يتشرب.',
        doneCoach: 'شغل مظبوط. الضغط المباشر القوي والمستمر هو أول وأهم خطوة في وقف أي نزيف.',
        apply: function () { S.drain = 0.45; },
        onHold: function () { S.drain = 0.18; },
        onRelease: function () { if (S.step === 1) S.drain = 0.85; },
        after: stepSoak
      });
    }

    function stepSoak() {
      S.step = 2; S.drain = 0.5;
      decision({
        id: 'soak', img: IMG_P, title: '٣ · الشاش اتشرب دم',
        ask: 'الدم بدأ يطلع من فوق الشاش اللي ضاغط بيه. هتعمل إيه؟',
        coach: 'لحظة بتغلّط ناس كتير. فكّر: إيه اللي بيحصل للجلطة لو شلت الشاش؟',
        opts: [
          { x: 54, y: 76, chip: '🩹 شاش فوق شاش', q: 2,
            action: 'أحط شاش جديد فوق القديم من غير ما أشيله، وأضغط أقوى',
            cap: '✅ طبقة جديدة فوق القديمة والضغط زاد… النزيف بيقل.',
            coach: 'صح. الشاش المشرب ما يتشالش أبدًا — الجلطة لازقة فيه. زوّد فوقه واضغط أقوى.' },
          { x: 30, y: 62, chip: '🔄 بدّل الشاش', q: 0,
            action: 'أشيل الشاش المشرب وأحط واحد نضيف مكانه',
            cap: '❌ شلت الشاش فالجلطة اتفكت… الدم اندفع من تاني.',
            coach: 'غلط خطير. كل مرة تشيل الضمادة بترجع لنقطة الصفر. الجديد يتحط فوق القديم دايمًا.' },
          { x: 76, y: 60, chip: '👀 ارفع وبص', q: 0,
            action: 'أرفع الشاش لحظة أبص الجرح عامل إيه وبعدين أكمل ضغط',
            cap: '❌ رفعت إيدك فالنزيف رجع يندفع… البصة دي كلفت دم.',
            coach: 'ما تبصش. البصة مش هتغير قرارك، بس هتفك الجلطة. ثبّت الضغط وكمل.' }
        ],
        after: stepPack
      });
    }

    function stepPack() {
      S.step = 3; S.drain = 0.42; S.packs = 0;
      packOne();
      function packOne() {
        if (S.packs >= 3) return stepPressure2();
        holdBeat({
          img: IMG_P, x: 54, y: 80, seconds: 1.8, label: '🧻 احشو الشاش جوه الجرح',
          title: '٤ · حشو الجرح — طبقة ' + AR(S.packs + 1) + ' من ٣',
          ask: 'الجرح عميق. ادفع الشاش جوه الجرح نفسه طبقة فوق طبقة لحد ما يملى التجويف. دوس وثبّت عشان تحشو الطبقة دي.',
          coach: S.packs === 0 ? 'الحشو بيضغط على مصدر النزيف من جوه. ادفع الشاش لعمق الجرح، مش على السطح بس.' :
            'كمّل حشو — التجويف لازم يتملى على آخره، ومن غير ما تسيب ضغط الطبقة اللي قبلها.',
          doneCap: '✅ طبقة ' + AR(S.packs + 1) + ' اتحشت بإحكام جوه الجرح.',
          doneCoach: 'تمام. الحشو المحكم هو اللي بيوقف نزيف الجروح العميقة اللي الضغط السطحي ما بيوصلهاش.',
          doneIcon: '🧻',
          apply: function () { S.packs++; S.drain = Math.max(0.2, 0.42 - S.packs * 0.08); },
          onHold: function () { S.drain = 0.14; },
          onRelease: function () { if (S.step === 3) S.drain = 0.42; },
          nextLabel: S.packs >= 2 ? 'اضغط فوق الحشو ←' : 'الطبقة اللي بعدها ←',
          after: packOne
        });
      }
    }

    function stepPressure2() {
      S.step = 3; S.drain = 0.35;
      holdBeat({
        img: IMG_P, x: 54, y: 80, seconds: 4, label: '✋ اضغط فوق الحشو',
        title: '٤ · ضغط فوق الحشو',
        ask: 'الجرح اتملى شاش. دلوقتي اضغط فوقه بقوة وثبّت إيدك من غير ما ترفعها.',
        coach: 'الحشو لوحده مش كفاية — الضغط القوي فوقه هو اللي بيقفل مصدر النزيف. ثبّت.',
        doneCap: '⚠️ رغم الحشو والضغط، الدم لسه بيندفع مع النبض من تحت الشاش…',
        doneCoach: 'عملت الصح كله، ولسه بيندفع. ده نزيف شرياني مهدد للحياة — وقت التصعيد.',
        apply: function () { S.drain = 0.6; },
        onHold: function () { S.drain = 0.16; },
        onRelease: function () { if (S.step === 3) S.drain = 0.5; },
        after: stepEscalate
      });
    }

    function stepEscalate() {
      S.step = 4; S.drain = 0.6;
      decision({
        id: 'escalate', img: IMG_P, title: '٥ · لسه بيندفع',
        ask: 'ضغط وحشو ولسه الدم بيندفع مع كل نبضة. الإسعاف لسه في الطريق. قرارك؟',
        coach: 'النزيف اللي ما بيقفش بالضغط والحشو في دراع أو رجل… إيه الخطوة اللي بعدها في السلم؟',
        opts: [
          { x: 62, y: 52, chip: '🎗️ تورنيكيت', q: 2,
            action: 'أركّب تورنيكيت على الرجل فوق الجرح وأشد لحد ما النزيف يقف',
            cap: '✅ قرار التصعيد الصح. هات التورنيكيت وركّبه في المكان الصح.',
            coach: 'صح. نزيف مهدد للحياة في طرف وما وقفش بالضغط والحشو = تورنيكيت. ما تستناش أكتر.' },
          { x: 54, y: 80, chip: '✋ كمّل ضغط بس', q: 1,
            action: 'أفضل ضاغط بإيدي وأستنى الإسعاف من غير تورنيكيت',
            cap: '⚠️ إيدك تعبت والدم لسه بيندفع… الاستقرار بيقل.',
            coach: 'الضغط لوحده مش مكفي هنا، وإيدك هتتعب. التورنيكيت مش آخر حل يائس — هو الحل الصح للنزيف ده.' },
          { x: 36, y: 66, chip: '🦵 ارفع الرجل', q: 0,
            action: 'أرفع رجل المصاب على حاجة عالية وأفك الضمادة شوية عشان الدم يمشي',
            cap: '❌ فك الضمادة رجّع الاندفاع أقوى… الاستقرار نزل بسرعة.',
            coach: 'لأ. ما تفكش ضمادة ولا تعتمد على رفع الرجل في نزيف بيندفع. الحل تورنيكيت، وبسرعة.' }
        ],
        after: stepPlace
      });
    }

    function stepPlace() {
      S.step = 4; S.drain = 0.6;
      decision({
        id: 'place', img: IMG_T, title: '٥ · مكان التورنيكيت',
        ask: 'الجرح تحت الركبة. دوس على المكان اللي هتركّب فيه التورنيكيت على الرجل.',
        coach: 'القاعدة: فوق الجرح، بين الجرح والقلب، وبعيد عن المفصل. اختار المكان.',
        opts: [
          { x: 34, y: 48, chip: '🎗️ على الفخذ فوق الجرح', q: 2,
            action: 'أركّب التورنيكيت على الفخذ، ٥–٧ سم فوق الجرح، بعيد عن الركبة',
            cap: '✅ مكانه صح: فوق الجرح وبعيد عن المفصل. دلوقتي الشد.',
            coach: 'مكان مظبوط. ٥–٧ سم فوق الجرح ومش على مفصل — كده الشد هيقفل الشريان فعلًا.',
            apply: function () { S.placed = true; } },
          { x: 64, y: 62, chip: '🦵 على الركبة', q: 0,
            action: 'أركّب التورنيكيت على مفصل الركبة نفسه',
            cap: '❌ على المفصل! العضم بيحمي الشريان والشد مش هيقفل الدم.',
            coach: 'أبدًا على مفصل. الركبة والكوع بيحموا الشريان من الضغط. اطلع فوق الجرح على الفخذ.',
            apply: function () { S.placed = false; } },
          { x: 42, y: 84, chip: '🩹 على الجرح نفسه', q: 0,
            action: 'أركّب التورنيكيت فوق الجرح والضمادة نفسها',
            cap: '❌ فوق الجرح مش هيقفل مصدر الدم، وهيزود الألم والضرر.',
            coach: 'لأ. التورنيكيت بيتركب فوق الجرح بينه وبين القلب، مش عليه. جرّب تاني — ولسه بينزف.',
            apply: function () { S.placed = false; } },
          { x: 80, y: 86, chip: '⬇️ تحت الجرح', q: 0,
            action: 'أركّب التورنيكيت تحت الجرح ناحية القدم',
            cap: '❌ تحت الجرح ما بيوقفش الدم اللي جاي من القلب… النزيف مكمل.',
            coach: 'الاتجاه غلط. الدم جاي من القلب، فالتورنيكيت لازم يكون بين القلب والجرح. اختار تاني.',
            apply: function () { S.placed = false; } }
        ],
        nextLabel: 'كمّل ←',
        after: function () { if (S.placed) stepTighten(); else stepPlace(); }
      });
    }

    function stepTighten(keepTwists, thenRecord) {
      S.step = 5; S.drain = 0.55; if (!keepTwists) S.twists = 0; S.twistsNeed = 3;
      twistOne();
      function twistOne() {
        if (S.twists >= S.twistsNeed) return thenRecord ? stepRecord() : stepPain();
        holdBeat({
          img: IMG_T, x: 44, y: 34, seconds: 1.5, label: '🔩 لف العصاية وشد',
          title: '٦ · شد التورنيكيت — لفة ' + AR(S.twists + 1),
          ask: S.twists === 0 ? 'شد الحزام بإيدك الأول على آخره، وبعدين دوس وثبّت عشان تلف العصاية (الويندلاس).' :
            'الدم بيقل بس لسه بينزف. كمّل لف — الشد الكافي هو اللي بيوقف الدم تمامًا.',
          coach: S.twists === 0 ? 'الشد الناقص أخطر من مفيش: بيقفل الوريد ويسيب الشريان مفتوح فيزود النزيف. شد لحد ما يقف.' :
            'لف كمان. الهدف مش عدد لفات — الهدف إن الدم يقف خالص.',
          doneCap: S.twists + 1 >= S.twistsNeed ? '✅ الدم وقف تمامًا! ثبّت العصاية في مكانها عشان ما تفكش.' :
            '⚠️ لفة ' + AR(S.twists + 1) + ' خلصت والدم قل… بس لسه بينزف.',
          doneCoach: S.twists + 1 >= S.twistsNeed ? 'وقف! كده التورنيكيت شغال صح. ثبّت العصاية وما تلمسهاش تاني.' :
            'قربت. لفة كمان لحد ما الاندفاع يقف خالص.',
          doneIcon: '🔩',
          apply: function () {
            S.twists++;
            S.drain = S.twists >= S.twistsNeed ? 0 : Math.max(0.15, 0.55 - S.twists * 0.18);
          },
          onHold: function () { S.drain = Math.max(0.1, 0.55 - S.twists * 0.18); },
          nextLabel: S.twists >= S.twistsNeed - 1 ? 'ثبّت العصاية ←' : 'لفة كمان ←',
          after: twistOne
        });
      }
    }

    function stepPain() {
      S.step = 5; S.drain = 0;
      decision({
        id: 'pain', img: IMG_T, title: '٦ · المصاب بيصرخ من الألم',
        ask: 'المصاب بيقولك: «فكها شوية، رجلي هتموت من الوجع!» الدم واقف تمامًا. هتعمل إيه؟',
        coach: 'أصعب لحظة إنسانيًا. فكّر: إيه اللي هيحصل لو رخّيت التورنيكيت دلوقتي؟',
        opts: [
          { x: 44, y: 40, chip: '✋ ما تفكش', q: 2,
            action: 'ما أرخيش التورنيكيت أبدًا — أطمنه إن الألم متوقع وإن الإسعاف قرب يوصل',
            cap: '✅ التورنيكيت فضل مشدود والدم واقف. طمّنته وكملت متابعة.',
            coach: 'صح، وده قرار صعب بس منقذ. التورنيكيت المشدود بيوجع جدًا — الألم مش معناه إنه غلط. الفك بيرجع النزيف والجلطات بتتفك.' },
          { x: 62, y: 66, chip: '🔓 رخّي شوية', q: 0,
            action: 'أرخي التورنيكيت لفة واحدة بس عشان يرتاح، وبعدين أشد تاني',
            cap: '❌ رخّيت فالدم اندفع من تاني والجلطات اتفكت… لازم تشد من الأول.',
            coach: 'أخطر غلطة. ما فيش «أرخي شوية». التورنيكيت ما يتفكش إلا بمعرفة الفريق الطبي في المستشفى.',
            apply: function () { S.loosened = true; S.drain = 0.55; } },
          { x: 30, y: 74, chip: '🩹 شيله واربط', q: 0,
            action: 'أشيل التورنيكيت وأكتفي برباط ضاغط على الجرح',
            cap: '❌ شلته فالنزيف رجع يندفع بقوة… الاستقرار بيقع.',
            coach: 'لأ. الرباط ما وقفش النزيف ده قبل كده، ومش هيوقفه دلوقتي. التورنيكيت يفضل مكانه.',
            apply: function () { S.loosened = true; S.drain = 0.6; } }
        ],
        after: function () {
          if (S.loosened) { S.loosened = false; S.twists = S.twistsNeed - 1; stepTighten(true, true); }
          else stepRecord();
        }
      });
    }

    function stepRecord() {
      S.step = 6; S.drain = 0;
      decision({
        id: 'record', img: IMG_T, title: '٧ · قبل ما الإسعاف يوصل',
        ask: 'الدم واقف والمصاب مستقر. الإسعاف على بعد دقايق. آخر حاجات تعملها قبل التسليم؟',
        coach: 'فيه معلومة واحدة لو ضاعت، الفريق الطبي هيتأذى قراره. إيه هي؟',
        opts: [
          { x: 44, y: 36, chip: '🕐 اكتب الوقت', q: 2,
            action: 'أكتب وقت تركيب التورنيكيت عليه وعلى جلد المصاب، وأسيبه باين من غير ما أغطيه، وأدفّي المصاب وأتابعه',
            cap: '✅ الوقت اتكتب والتورنيكيت باين. طاقم الإسعاف هيستلم بمعلومة كاملة.',
            coach: 'مظبوط. وقت التركيب بيغير قرارات المستشفى، والتورنيكيت لازم يفضل باين عشان محدش ينساه تحت بطانية.' },
          { x: 66, y: 60, chip: '🛏️ غطّيه كله', q: 1,
            action: 'أغطي المصاب ببطانية من راسه لرجليه بما فيها التورنيكيت عشان يدفى',
            cap: '⚠️ التدفئة صح، بس التورنيكيت اتغطى واختفى عن عين الفريق الطبي.',
            coach: 'دفّيه أيوه، بس التورنيكيت يفضل باين ووقته مكتوب. اللي ما يتشافش بيتنسي.' },
          { x: 30, y: 70, chip: '⏱️ فك بعد ربع ساعة', q: 0,
            action: 'أستنى ربع ساعة وأفك التورنيكيت أجرب لو النزيف وقف لوحده',
            cap: '❌ فك التورنيكيت للتجربة بيرجع النزيف وبيهدد حياة المصاب.',
            coach: 'أبدًا. التورنيكيت ما يتفكش في الميدان ولا للتجربة — الفك قرار طبي في المستشفى بس.' }
        ],
        nextLabel: 'سلّم للإسعاف ←',
        after: finale
      });
    }

    function result() {
      var s = Math.round(S.stability);
      var grade = (s >= 76 && S.errors <= 1) ? 'great' : (s >= 52 && S.errors <= 3.5) ? 'mid' : 'poor';
      return { outcome: 'controlled', grade: grade, stability: s,
               errors: Math.round(S.errors), peeks: S.peeks,
               seconds: Math.round((Date.now() - S.t0) / 1000) };
    }

    function finale() {
      S.step = STEPS - 1; S.drain = 0;
      var r = result();
      shell(stage(IMG_T, 'الإسعاف وصل… سلّمت المصاب ووقت التورنيكيت مكتوب وباين، والنزيف واقف.') +
        '<div class="bleed-debrief"><b>الخلاصة:</b><br>' +
        'استقرار المصاب عند التسليم: ' + AR(r.stability) + '٪ · قرارات غلط: ' + AR(r.errors) +
        ' · مرات رفعت إيدك: ' + AR(r.peeks) + '<br>' +
        'السلم اللي مشيت عليه: أمان وقفازات و١٢٣ ← ضغط مباشر ثابت ← شاش فوق شاش ← حشو الجرح ← تورنيكيت ٥–٧ سم فوق الجرح مش على مفصل ← شد لحد ما الدم يقف ← اكتب الوقت وما تفكش أبدًا.' +
        '<span class="src">المحتوى مبني على إرشادات المجلس الأوروبي للإنعاش ٢٠٢٥ للإسعافات الأولية (النزيف المهدد للحياة) وإرشادات الاتحاد الدولي للصليب والهلال الأحمر ٢٠٢٠ وبرنامج Stop the Bleed. دي محاكاة تدريبية ومش بديل عن الكورس العملي مع مدرب — العمق والقوة الحقيقيين بيتدرّب عليهم بإيدك.</span></div>' +
        '<button class="btn btn-red" id="bleedDone">شوف نتيجتك 🩸</button>', false);
      coach(r.grade === 'great' ? 'شغل منقذ بجد. إيدك وقفت نزيف كان ممكن يقتل قبل الإسعاف ما يوصل.' :
            r.grade === 'mid' ? 'النزيف وقف والمصاب اتسلّم مستقر، ولسه فيه قرارات تتثبت. راجع الخلاصة وجرّب تاني.' :
            'المهم إن النزيف وقف في الآخر وفضلنا شغالين لحد الإسعاف. راجع السلم وجرّب تاني بهدوء — المهارة دي بتتبني بالتكرار.',
            r.grade === 'great' ? 'celebrate' : r.grade === 'mid' ? 'proud' : 'serious');
      q('bleedDone').onclick = function () {
        if (S.finished) return; S.finished = true; snd('click');
        var res = result(); stop();
        if (onDone) onDone(res);
      };
    }

    intro();
  }

  window.C7BLEED = { start: start, stop: stop, active: function () { return !!cur; } };
})();
