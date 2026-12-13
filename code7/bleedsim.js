/* CODE 7 — وقف النزيف (Skills Lab, REALISM REBUILD 2026-12-13)
   Module: bleedsim.js — window.C7BLEED.
   Mohamed rejected v1: repeated wound packing is not what a person in the
   street (or most ERC volunteers) can actually do, and the stage was a
   small 16:9 card. This rebuild:
   - FULL-SCREEN episode presentation (same language as safesim.js /
     fullscreen.js): portrait scene fills the phone, people speak first,
     choices are actions anchored ON the people/places in the scene, first
     tap previews the EXACT words + physical action, second tap confirms.
     «الاختيارات نصيًا» mirrors the same lines (C7TT two-tap).
   - REALISTIC STREET KIT ONLY: what the volunteer actually has — gloves,
     two gauze pads, one bandage roll, a phone. NO commercial tourniquet,
     NO haemostatic packing gauze. Bystanders, a belt and a clean wide
     cloth are what the street offers. Deep wound packing is named in the
     debrief as a trained/special-equipment skill, NOT taught as a street
     step. Elevation is a tempting wrong option: IFRC does not recommend
     elevation/pressure points for severe bleeding — direct pressure is.
   - FLOW: secure + delegate ١٢٣ to a named bystander → firm direct
     pressure (real press-and-hold on the wound, peek = coached + scored)
     → soaked pad: add on top, never remove → pressure bandage wrapped
     while a bystander keeps pressing, check toes → still spurting +
     ambulance delayed = improvised wide-cloth tourniquet with a stick
     twist (honest: less effective than a manufactured one, never thin
     cord, only for life-threatening limb bleeding pressure cannot stop)
     → placement above wound, not on joint (wrong = retry while bleeding)
     → twist until it stops, secure the stick → pain: never loosen →
     write the time, keep it visible, keep casualty warm + lying down,
     hand over with the facts.
   - Casualty stability drains while bleeding is uncontrolled; floor is
     critical-but-supported, never a deceased state («بنفضل شغالين لحد ما
     ييجي الإسعاف»). Haneen coaches in TEXT ONLY (voice untouchable).
   - Content basis: IFRC International First Aid, Resuscitation and
     Education Guidelines 2020 (severe bleeding: direct pressure; add pad
     on top; elevation/pressure points NOT recommended; manufactured
     tourniquet preferred, improvised wide band + windlass less effective
     but may be used if it is all you have, 5–7 cm above wound, not on a
     joint, tighten until bleeding stops, write time, leave in place) +
     ERC Guidelines 2025 First Aid (life-threatening bleeding ladder).
   - ERC rules: plain white pickup in scene, الإسعاف separate authority;
     casualty male treated by male volunteer; tap only.
   API: C7BLEED.start(container, opts, onDone) / stop() / active()
   opts: { speaker:{name,neutral,serious,proud,celebrate}, onQuit? }
   Result: {outcome:'controlled', grade:'great'|'mid'|'poor', stability,
   errors, peeks, seconds}. Awards NO points itself — lab maps 15/8/3 +
   «وقف النزيف» badge, like C7CPR/C7SAFE. */
(function () {
  'use strict';

  /* ---------------- CSS: full-screen episode language ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7bleed', '2');
    st.textContent = [
      '.bl-fs{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,520px);height:100dvh;z-index:70;overflow:hidden;background:#0a0b10;color:#fff;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;font-family:inherit;touch-action:none}',
      '.bl-fs img{-webkit-user-drag:none}',
      '.bl-cam{position:absolute;inset:0;transition:transform 1.1s cubic-bezier(.22,.8,.3,1),filter .8s ease;will-change:transform}',
      '.bl-cam.push{transform:scale(1.13)}',
      '.bl-cam.conseq{transform:scale(1.08);transition-duration:2.2s}',
      '.bl-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
      '.bl-fs.fx-good .bl-img{filter:saturate(1.14) brightness(1.05)}',
      '.bl-fs.fx-part .bl-img{filter:saturate(.85) brightness(.93)}',
      '.bl-fs.fx-bad .bl-img{filter:saturate(.55) brightness(.76) contrast(1.08)}',
      '.bl-fs.fx-bad{animation:blShake .45s ease}',
      '@keyframes blShake{0%,100%{margin-left:0}20%{margin-left:-6px}45%{margin-left:5px}70%{margin-left:-3px}}',
      '.bl-shade{position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(180deg,rgba(4,5,9,.55) 0%,rgba(4,5,9,.12) 26%,rgba(4,5,9,0) 48%,rgba(4,5,9,.62) 100%)}',
      '.bl-vig{position:absolute;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,transparent 52%,rgba(180,10,25,.55) 100%)}',
      '.bl-fs.critical .bl-vig{opacity:1;animation:blPulse 1.1s ease-in-out infinite}',
      '@keyframes blPulse{0%,100%{opacity:.45}50%{opacity:1}}',
      '.bl-hud{position:absolute;top:0;right:0;left:0;z-index:10;padding:10px 12px 22px;background:linear-gradient(180deg,rgba(4,5,9,.72),transparent)}',
      '.bl-hud .row{display:flex;align-items:center;gap:8px}',
      '.bl-title{font-weight:800;font-size:14.5px;text-shadow:0 1px 8px rgba(0,0,0,.8);flex:1;line-height:1.5}',
      '.bl-quit{width:34px;height:34px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,18,.5);color:#fff;font-size:15px;cursor:pointer}',
      '.bl-prog{display:flex;gap:4px;margin-top:8px}',
      '.bl-prog i{flex:1;height:4px;border-radius:99px;background:rgba(255,255,255,.25)}',
      '.bl-prog i.on{background:#e8112d}.bl-prog i.done{background:#d9a441}',
      '.bl-meter{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:11.5px;font-weight:800;text-shadow:0 1px 6px rgba(0,0,0,.9)}',
      '.bl-meter .bar{flex:1;height:7px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}',
      '.bl-meter .fill{height:100%;border-radius:99px;transition:width .35s linear,background .6s ease}',
      '.bl-npc{pointer-events:none;position:absolute;top:122px;right:12px;left:12px;z-index:8;background:rgba(10,12,18,.78);backdrop-filter:blur(10px) saturate(1.3);-webkit-backdrop-filter:blur(10px) saturate(1.3);border:1px solid rgba(255,255,255,.18);border-radius:16px;border-bottom-right-radius:5px;padding:10px 13px;box-shadow:0 12px 32px rgba(0,0,0,.45);animation:blIn .4s cubic-bezier(.22,.8,.3,1)}',
      '.bl-npc .who{font-size:12px;font-weight:800;color:#ffd76a;margin-bottom:2px}',
      '.bl-npc .line{font-size:16px;font-weight:800;line-height:1.75}',
      '.bl-npc .sit{display:block;margin-top:5px;font-size:13px;font-weight:700;color:rgba(255,255,255,.85);line-height:1.7}',
      '@keyframes blIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}',
      '.bl-ask{position:absolute;right:14px;left:14px;bottom:118px;z-index:7;text-align:center;font-size:14px;font-weight:800;text-shadow:0 1px 10px rgba(0,0,0,.9);pointer-events:none}',
      '.bl-acts{position:absolute;inset:0;z-index:6}',
      '.bl-act{position:absolute;width:max-content;max-width:min(54%,230px);display:flex;align-items:center;gap:7px;text-align:right;background:rgba(10,12,18,.62);backdrop-filter:blur(12px) saturate(1.35);-webkit-backdrop-filter:blur(12px) saturate(1.35);color:#fff;border:1px solid rgba(255,255,255,.32);border-radius:14px;padding:8px 11px;font-family:inherit;font-size:13.5px;font-weight:800;line-height:1.55;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.42);transform:translate(var(--tx,0),var(--ty,-50%));transition:background .2s,border-color .2s;animation:blActIn .45s cubic-bezier(.22,.8,.3,1) backwards}',
      '@keyframes blActIn{from{opacity:0;transform:translate(var(--tx,0),calc(var(--ty,-50%) + 10px)) scale(.96)}to{opacity:1;transform:translate(var(--tx,0),var(--ty,-50%)) scale(1)}}',
      '.bl-act-dot{position:absolute;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:#ffd76a;box-shadow:0 0 0 3px rgba(255,215,106,.3),0 1px 6px rgba(0,0,0,.6);pointer-events:none}',
      '.bl-act[data-side="r"] .bl-act-dot{right:-15px}',
      '.bl-act[data-side="l"] .bl-act-dot{left:-15px}',
      '.bl-act[data-side="b"] .bl-act-dot{top:-15px;right:50%;margin:0 -4px 0 0}',
      '.bl-act.sel{background:rgba(64,46,6,.75);border-color:#ffd76a;box-shadow:0 0 0 2.5px rgba(255,230,150,1),0 8px 24px rgba(0,0,0,.5)}',
      '.bl-act:disabled{opacity:.45}.bl-act.sel:disabled{opacity:1}',
      '.bl-act.done-good{border-color:#2ecc71;background:rgba(10,60,35,.88)}',
      '.bl-act.done-part{border-color:#f5a623;background:rgba(70,45,5,.88)}',
      '.bl-act.done-bad{border-color:#ff5040;background:rgba(80,12,10,.9)}',
      '.bl-say{position:absolute;right:12px;left:12px;bottom:64px;z-index:9;background:rgba(255,255,255,.96);color:#141418;border-radius:16px;border-bottom-right-radius:5px;padding:10px 14px;box-shadow:0 14px 36px rgba(0,0,0,.5);animation:blIn .3s cubic-bezier(.22,.8,.3,1)}',
      '.bl-say .words{display:block;font-size:16px;font-weight:800;line-height:1.7}',
      '.bl-say .act{display:block;font-size:13px;font-weight:700;color:#444;line-height:1.65;margin-top:2px}',
      '.bl-say .hint{display:block;font-size:11.5px;font-weight:800;color:#a50d21;margin-top:4px}',
      '.bl-tools{position:absolute;bottom:14px;right:12px;left:12px;z-index:9;display:flex;gap:8px}',
      '.bl-tools button{flex:1;padding:11px;border-radius:13px;border:1px solid rgba(255,255,255,.3);background:rgba(10,12,18,.66);backdrop-filter:blur(10px);color:#fff;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer}',
      '.bl-txt{position:absolute;right:12px;left:12px;bottom:64px;z-index:11;display:flex;flex-direction:column;gap:8px;max-height:52dvh;overflow:auto}',
      '.bl-txt button{text-align:right;padding:11px 13px;border-radius:13px;border:1px solid rgba(255,255,255,.3);background:rgba(10,12,18,.88);color:#fff;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.65;cursor:pointer}',
      '.bl-cons{position:absolute;right:12px;left:12px;bottom:14px;z-index:10;background:rgba(10,12,18,.86);backdrop-filter:blur(12px) saturate(1.3);-webkit-backdrop-filter:blur(12px) saturate(1.3);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:12px 14px;box-shadow:0 14px 36px rgba(0,0,0,.5);animation:blIn .35s cubic-bezier(.22,.8,.3,1);max-height:56dvh;overflow:auto}',
      '.bl-cons .reply{font-size:14.5px;font-weight:800;line-height:1.7;margin-bottom:5px}',
      '.bl-cons .reply .who{display:block;font-size:11.5px;color:#ffd76a}',
      '.bl-cons .cap{font-size:14.5px;font-weight:700;line-height:1.8}',
      '.bl-panel{position:absolute;right:12px;left:12px;bottom:14px;z-index:10;background:rgba(10,12,18,.88);backdrop-filter:blur(12px) saturate(1.3);-webkit-backdrop-filter:blur(12px) saturate(1.3);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:14px;box-shadow:0 14px 36px rgba(0,0,0,.5);animation:blIn .35s cubic-bezier(.22,.8,.3,1);max-height:72dvh;overflow:auto;font-size:14.5px;line-height:1.85}',
      '.bl-panel h3{margin:0 0 6px;font-size:17px}',
      '.bl-panel .src{display:block;margin-top:8px;font-size:12px;color:#9aa3b2;font-weight:700;line-height:1.7}',
      '.bl-panel .kit{background:rgba(255,215,106,.1);border:1px solid rgba(255,215,106,.4);border-radius:12px;padding:9px 12px;margin:8px 0;line-height:1.8}',
      '.bl-coach{display:flex;gap:10px;align-items:flex-start;margin-top:10px}',
      '.bl-coach img{width:52px;height:52px;flex:none;border-radius:50%;object-fit:cover;border:2px solid rgba(255,215,106,.7)}',
      '.bl-coach .bub{flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:14px;border-bottom-right-radius:5px;padding:8px 11px}',
      '.bl-coach .who{font-size:11.5px;font-weight:800;color:#ffd76a}',
      '.bl-coach .txt{font-size:14px;font-weight:700;line-height:1.75}',
      '.bl-next{display:block;width:100%;margin-top:12px;padding:13px;border:none;border-radius:13px;background:#e8112d;color:#fff;font-family:inherit;font-size:15.5px;font-weight:800;cursor:pointer}',
      '.bl-burst{position:absolute;transform:translate(-50%,-50%);z-index:8;font-size:50px;pointer-events:none;animation:blBurst 1.5s ease forwards;text-shadow:0 6px 22px rgba(0,0,0,.6)}',
      '@keyframes blBurst{0%{opacity:0;scale:.4}22%{opacity:1;scale:1.25}45%{scale:1}100%{opacity:0;scale:1.05;translate:0 -26px}}',
      /* press-and-hold target: the wound / the stick itself */
      '.bl-press{position:absolute;transform:translate(-50%,-50%);z-index:6;width:46%;aspect-ratio:1.4;border-radius:50%;border:2.5px dashed rgba(255,210,90,.95);background:radial-gradient(ellipse at center,rgba(232,17,45,.2),rgba(232,17,45,0) 70%);cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}',
      '.bl-press .pl{position:absolute;left:50%;top:-38px;transform:translateX(-50%);white-space:nowrap;background:rgba(10,10,14,.88);color:#fff;border:1.5px solid rgba(255,210,90,.95);border-radius:99px;padding:5px 12px;font-size:13px;font-weight:800}',
      '.bl-press.holding{border-style:solid;border-color:#2ecc71;background:radial-gradient(ellipse at center,rgba(46,204,113,.32),rgba(46,204,113,0) 72%)}',
      '.bl-press.holding .pl{border-color:#2ecc71}',
      '.bl-force{position:absolute;right:12px;left:12px;bottom:14px;z-index:9;background:rgba(10,12,18,.82);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:11px 14px}',
      '.bl-force .m-head{display:flex;justify-content:space-between;font-weight:800;font-size:13px;margin-bottom:5px}',
      '.bl-force .m-bar{position:relative;height:12px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}',
      '.bl-force .zone-ok{position:absolute;top:0;bottom:0;left:55%;width:40%;background:rgba(46,204,113,.35)}',
      '.bl-force .m-fill{height:100%;border-radius:99px;transition:width .12s linear}',
      '@media (prefers-reduced-motion: reduce){.bl-fs.fx-bad{animation:none}.bl-fs.critical .bl-vig{animation:none}.bl-act{animation:none}}'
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
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var IMG_P = 'assets/bleed-fs-pressure.webp';
  var IMG_I = 'assets/bleed-fs-improv.webp';
  var STEPS = 9; /* أمان · ضغط · شاش · رباط · تصعيد · مكان · لف · ألم · تسليم */

  var cur = null;
  function stop() {
    if (!cur) return;
    var s = cur; cur = null; s.dead = true;
    (s.timers || []).forEach(function (t) { clearTimeout(t); });
    clearInterval(s.tick);
    try { if (window.C7TT) C7TT.clear(); } catch (e) {}
    if (s.root && s.root.parentNode) s.root.remove();
  }

  function start(container, opts, onDone) {
    stop();
    opts = opts || {};
    var spk = opts.speaker || { name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp' };
    var S = cur = {
      dead: false, finished: false, timers: [], tick: null, root: null,
      step: 0, stability: 100, drain: 0, errors: 0, peeks: 0,
      locked: false, pending: -1, t0: Date.now(),
      holding: false, force: 0, progress: 0, need: 0, holdDone: null,
      twists: 0, placed: false, loosened: false, lastTick: Date.now()
    };
    var root = document.createElement('div');
    root.className = 'bl-fs'; root.id = 'bleedFs';
    document.body.appendChild(root);
    S.root = root;

    function later(fn, ms) { var t = setTimeout(function () { if (!S.dead) fn(); }, ms); S.timers.push(t); return t; }
    function q(sel) { return root.querySelector(sel); }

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

    function coachImg(mood) {
      return 'assets/' + (mood === 'proud' ? (spk.proud || spk.neutral) :
        mood === 'celebrate' ? (spk.celebrate || spk.proud || spk.neutral) :
        mood === 'serious' ? (spk.serious || spk.neutral) : spk.neutral);
    }
    function coachHTML(text, mood) {
      return '<div class="bl-coach"><img src="' + coachImg(mood) + '" alt="">' +
        '<div class="bub"><div class="who">' + esc(spk.name || 'القائدة حنين') + '</div>' +
        '<div class="txt">' + esc(text) + '</div></div></div>';
    }
    function hud(title) {
      var prog = '';
      for (var i = 0; i < STEPS; i++) prog += '<i class="' + (i < S.step ? 'done' : i === S.step ? 'on' : '') + '"></i>';
      var s = Math.round(S.stability);
      var col = s >= 70 ? '#2fbf71' : s >= 45 ? '#f5a623' : '#ff5040';
      return '<div class="bl-hud"><div class="row"><div class="bl-title">' + esc(title) + '</div>' +
        '<button class="bl-quit" id="bleedQuit" aria-label="خروج">✕</button></div>' +
        '<div class="bl-prog">' + prog + '</div>' +
        '<div class="bl-meter"><span>🫀 استقرار المصاب</span><div class="bar"><div class="fill" id="bleedMeterFill" style="width:' + s + '%;background:' + col + '"></div></div>' +
        '<span id="bleedMeterVal">' + AR(s) + '٪' + (S.drain > 0.5 ? ' · بينزف' : S.drain > 0 ? ' · النزيف بيقل' : ' · النزيف واقف') + '</span></div></div>';
    }
    function wireQuit() {
      var b = q('#bleedQuit');
      if (b) b.onclick = function () {
        snd('click');
        if (S.finished) return; S.finished = true;
        stop();
        if (opts.onQuit) opts.onQuit();
        else if (onDone) onDone(result());
      };
    }
    function stage(img, title, inner) {
      root.className = 'bl-fs' + (S.stability < 45 && S.drain > 0 ? ' critical' : '');
      root.innerHTML = '<div class="bl-cam" id="bleedCam"><img class="bl-img" src="' + img + '" alt=""></div>' +
        '<div class="bl-shade"></div><div class="bl-vig"></div>' + hud(title) + inner;
      wireQuit();
    }
    function meter() {
      var f = q('#bleedMeterFill'), v = q('#bleedMeterVal');
      var s = Math.round(S.stability);
      if (f) { f.style.width = s + '%';
        f.style.background = s >= 70 ? '#2fbf71' : s >= 45 ? '#f5a623' : '#ff5040'; }
      if (v) v.textContent = AR(s) + '٪' + (S.drain > 0.5 ? ' · بينزف' : S.drain > 0 ? ' · النزيف بيقل' : ' · النزيف واقف');
      root.classList.toggle('critical', s < 45 && S.drain > 0);
    }
    function forceBar() {
      var f = q('#bleedForceFill'), v = q('#bleedForceVal');
      if (f) { f.style.width = Math.round(S.force) + '%';
        f.style.background = S.force >= 55 && S.force <= 97 ? '#2fbf71' : S.force > 97 ? '#f5a623' : '#8a93a5'; }
      if (v && S.need > 0) v.textContent = 'ثبّت… ' + AR(Math.round(clamp(S.progress / S.need, 0, 1) * 100)) + '٪';
    }
    function burst(x, y, icon) {
      var b = document.createElement('div');
      b.className = 'bl-burst'; b.style.left = (x * 100) + '%'; b.style.top = Math.max(14, y * 100 - 12) + '%';
      b.textContent = icon; root.appendChild(b);
    }

    /* ---- generic two-tap decision beat (in-scene acts + text mirror) ---- */
    function decision(cfg) {
      S.locked = false; S.pending = -1;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      stage(cfg.img, cfg.title,
        '<div class="bl-npc"><div class="who">' + esc(cfg.npc.who) + '</div>' +
        '<div class="line">«' + esc(cfg.npc.line) + '»</div>' +
        (cfg.sit ? '<span class="sit">' + esc(cfg.sit) + '</span>' : '') + '</div>' +
        '<div class="bl-acts" id="bleedActs"></div>' +
        '<div class="bl-ask" id="bleedAsk">' + esc(cfg.ask) + '</div>' +
        '<div id="bleedSay"></div><div id="bleedTxt"></div>' +
        '<div class="bl-tools"><button id="bleedTxtBtn">الاختيارات نصيًا</button></div>');
      var acts = q('#bleedActs'), actBtns = [];
      shuffle(cfg.opts.map(function (_, i) { return i; })).forEach(function (i, k) {
        var o = cfg.opts[i];
        var b = document.createElement('button');
        var side = o.x < .34 ? 'l' : o.x > .66 ? 'r' : 'b';
        var tx = side === 'l' ? '16px' : side === 'r' ? 'calc(-100% - 16px)' : '-50%';
        var ty = side === 'b' ? '18px' : '-50%';
        b.className = 'bl-act'; b.type = 'button'; b.dataset.i = i; b.dataset.side = side;
        b.setAttribute('style', 'left:' + (o.x * 100) + '%;top:' + (o.y * 100) + '%;--tx:' + tx + ';--ty:' + ty + ';animation-delay:' + (k * 90) + 'ms');
        b.innerHTML = '<span class="bl-act-dot"></span>' + esc(o.label);
        b.setAttribute('aria-label', o.label);
        b.onclick = function () { tapScene(cfg, i, b, actBtns); };
        acts.appendChild(b); actBtns[i] = b;
      });
      q('#bleedTxtBtn').onclick = function () {
        snd('click');
        var box = q('#bleedTxt');
        if (box.innerHTML) { box.innerHTML = ''; try { if (window.C7TT) C7TT.clear(); } catch (e) {} return; }
        var wrap = document.createElement('div'); wrap.className = 'bl-txt';
        shuffle(cfg.opts.map(function (_, i) { return i; })).forEach(function (i) {
          var o = cfg.opts[i];
          var tb = document.createElement('button');
          tb.type = 'button';
          tb.textContent = '«' + o.say + '» — ' + o.act;
          if (window.C7TT) C7TT.arm(tb, {
            key: 'bleed2:' + cfg.id + ':' + i,
            action: '«' + o.say + '» — ' + o.act,
            valid: function () { return !S.dead && !S.locked && document.contains(tb); }
          });
          tb.onclick = function () { pick(cfg, i, actBtns[i]); };
          wrap.appendChild(tb);
        });
        box.appendChild(wrap);
      };
    }
    function tapScene(cfg, i, btn, actBtns) {
      if (S.locked || S.dead || btn.disabled) return;
      if (S.pending === i) { pick(cfg, i, btn); return; }
      S.pending = i; snd('click'); buzz(15);
      actBtns.forEach(function (b) { if (b) b.classList.toggle('sel', b === btn); });
      var o = cfg.opts[i];
      var cam = q('#bleedCam');
      if (cam) { cam.style.transformOrigin = (o.x * 100) + '% ' + (o.y * 100) + '%'; cam.classList.add('push'); }
      var ask = q('#bleedAsk'); if (ask) ask.style.display = 'none';
      q('#bleedSay').innerHTML = '<div class="bl-say"><span class="words">«' + esc(o.say) + '»</span>' +
        '<span class="act">' + esc(o.act) + '</span>' +
        '<span class="hint">دوس تاني على نفس الفعل للتأكيد</span></div>';
    }
    function pick(cfg, i, btn) {
      if (S.locked || S.dead) return;
      S.locked = true; S.pending = -1;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      var o = cfg.opts[i];
      if (o.q === 0) { S.errors++; S.stability = clamp(S.stability - 7, 18, 100); }
      if (o.q === 1) { S.errors += 0.5; S.stability = clamp(S.stability - 3, 18, 100); }
      snd(o.q === 2 ? 'correct' : o.q === 1 ? 'click' : 'wrong');
      buzz(o.q === 2 ? 30 : o.q === 0 ? 120 : 50);
      root.classList.add(o.q === 2 ? 'fx-good' : o.q === 1 ? 'fx-part' : 'fx-bad');
      var cam = q('#bleedCam');
      if (cam) { cam.style.transformOrigin = (o.x * 100) + '% ' + (o.y * 100) + '%'; cam.classList.remove('push'); cam.classList.add('conseq'); }
      root.querySelectorAll('.bl-act').forEach(function (b) { b.disabled = true; });
      if (btn) btn.classList.add('sel', o.q === 2 ? 'done-good' : o.q === 1 ? 'done-part' : 'done-bad');
      burst(o.x, o.y, o.q === 2 ? '✅' : o.q === 1 ? '⚠️' : '🚨');
      ['#bleedSay', '#bleedTxt'].forEach(function (s) { var el = q(s); if (el) el.innerHTML = ''; });
      var tools = root.querySelector('.bl-tools'); if (tools) tools.remove();
      var ask = q('#bleedAsk'); if (ask) ask.remove();
      if (o.apply) o.apply();
      meter();
      later(function () {
        var cons = document.createElement('div');
        cons.className = 'bl-cons';
        cons.innerHTML =
          (o.reply ? '<div class="reply"><span class="who">' + esc(o.reply.who) + '</span>«' + esc(o.reply.line) + '»</div>' : '') +
          '<div class="cap">' + esc(o.cap) + '</div>' +
          coachHTML(o.coach, o.q === 2 ? 'proud' : o.q === 1 ? 'neutral' : 'serious') +
          '<button class="bl-next" id="bleedGo">' + esc(cfg.nextLabel || 'الخطوة اللي بعدها ←') + '</button>';
        root.appendChild(cons);
        q('#bleedGo').onclick = function () { snd('click'); cfg.after(o); };
      }, 800);
    }

    /* ---- press-and-hold beat: your finger IS the hand ---- */
    function holdBeat(cfg) {
      S.locked = false; S.progress = 0; S.need = cfg.seconds; S.force = 0;
      stage(cfg.img, cfg.title,
        '<div class="bl-npc"><div class="who">' + esc(cfg.npc.who) + '</div>' +
        '<div class="line">«' + esc(cfg.npc.line) + '»</div>' +
        (cfg.sit ? '<span class="sit">' + esc(cfg.sit) + '</span>' : '') + '</div>' +
        '<div class="bl-acts" id="bleedActs"></div>' +
        '<div class="bl-force"><div class="m-head"><span>✋ قوة الضغط</span><span id="bleedForceVal">دوس وثبّت صباعك</span></div>' +
        '<div class="m-bar"><div class="zone-ok"></div><div class="m-fill" id="bleedForceFill" style="width:0%"></div></div></div>');
      var p = document.createElement('div');
      p.className = 'bl-press'; p.id = 'bleedPress';
      p.style.left = (cfg.x * 100) + '%'; p.style.top = (cfg.y * 100) + '%';
      p.innerHTML = '<span class="pl">' + esc(cfg.label) + '</span>';
      p.setAttribute('role', 'button'); p.setAttribute('aria-label', cfg.label);
      q('#bleedActs').appendChild(p);
      var done = false;
      S.holdDone = function () {
        if (done || S.dead) return; done = true;
        S.holding = false; p.classList.remove('holding');
        snd('correct'); buzz(40);
        root.classList.add('fx-good');
        burst(cfg.x, cfg.y, cfg.doneIcon || '✅');
        if (cfg.apply) cfg.apply();
        meter();
        later(function () {
          var cons = document.createElement('div');
          cons.className = 'bl-cons';
          cons.innerHTML = '<div class="cap">' + esc(cfg.doneCap) + '</div>' +
            coachHTML(cfg.doneCoach, 'proud') +
            '<button class="bl-next" id="bleedGo">' + esc(cfg.nextLabel || 'الخطوة اللي بعدها ←') + '</button>';
          root.appendChild(cons);
          q('#bleedGo').onclick = function () { snd('click'); cfg.after(); };
        }, 500);
      };
      function down(e) {
        if (done || S.dead) return;
        e.preventDefault();
        try { p.setPointerCapture(e.pointerId); } catch (err) {}
        S.holding = true; p.classList.add('holding'); buzz(15);
        if (cfg.onHold) cfg.onHold();
      }
      function up() {
        if (!S.holding) return;
        S.holding = false; p.classList.remove('holding');
        if (done || S.dead) return;
        if (S.progress > 0.4 && S.progress < S.need) {
          S.peeks++; S.stability = clamp(S.stability - 2, 18, 100);
          S.progress = Math.max(0, S.progress - 1.2);
          buzz(80); meter();
          var npc = root.querySelector('.bl-npc .line');
          if (npc) npc.textContent = '«' + cfg.peekLine + '»';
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
      stage(IMG_P, '🩸 وقف النزيف — في الشارع',
        '<div class="bl-panel"><h3>حادث موتوسيكل… وانت اللي موجود</h3>' +
        'شاب واقع على الأسفلت وجرح في رجله بينزف جامد. انت متطوع هلال، بس انت في الشارع مش في عربية مجهزة.' +
        '<div class="kit"><b>اللي معاك فعلًا:</b> قفازات، شاشتين، رباط واحد، وموبايلك. <b>مفيش</b> تورنيكيت جاهز ولا شاش حشو خاص.<br>' +
        '<b>اللي حواليك:</b> ناس واقفة، مخروط، وحزام وقماشة نضيفة ممكن يتطلبوا.</div>' +
        'شغلك باللي في إيدك: أمّن واطلب ١٢٣، اضغط وثبّت، زوّد شاش فوق شاش، اربط، ولو الدم لسه بيندفع ومهدد حياته… اتصرف بالمتاح.' +
        '<span class="src">القرارات: أول دوسة تعرض كلامك وفعلك بالظبط والتانية تأكيد. الضغط نفسه: دوس وثبّت صباعك على الجرح في المشهد.</span>' +
        coachHTML('دي مهارة الشارع الحقيقية يا بطل: إيدك واللي حواليك، مش معدات مش معاك. جاهز؟', 'neutral') +
        '<button class="bl-next" id="bleedStart">ابدأ 🩸</button></div>');
      q('#bleedStart').onclick = function () { snd('click'); stepSafety(); };
    }

    function stepSafety() {
      S.step = 0; S.drain = 0.55;
      decision({
        id: 'safety', img: IMG_P, title: '١ · أول لحظة في الشارع',
        npc: { who: 'راجل واقف جنبك', line: 'يا كابتن الدم كتير أوي! نعمل إيه؟!' },
        sit: 'العربيات لسه ماشية جنبكم، والمصاب بينزف من رجله، وشنطتك الصغيرة في إيدك.',
        ask: 'أول حاجة هتعملها؟',
        opts: [
          { x: .4, y: .31, label: 'أكلّف واحد بعينه يطلب ١٢٣', q: 2,
            say: 'انت اللي لابس أبيض — اطلب الإسعاف ١٢٣ دلوقتي وقولهم حادث موتوسيكل ونزيف شديد، وخليك على الخط. وانت حط المخروط ورا ووقف العربيات.',
            act: 'تكلّف شخص بعينه بطلب ١٢٣، وتأمّن المكان بالمخروط، وتلبس قفازاتك وتبدأ الضغط فورًا',
            reply: { who: 'اللي لابس أبيض', line: 'تمام، بكلمهم دلوقتي… بيقولوا العربية اتحركت.' },
            cap: '✅ الإسعاف اتطلب بدري، المكان اتأمّن، وقفازاتك اتلبست. دلوقتي إيدك على الجرح.',
            coach: 'كده بالظبط: ما تقولش «حد يطلب الإسعاف» — كلّف واحد بعينه. وكل ده في ثواني وانت رايح للجرح.' },
          { x: .5, y: .68, label: 'أضغط فورًا بإيدي العارية', q: 1,
            say: 'وسعوا كده!',
            act: 'تجري تضغط على الجرح بإيدك العارية من غير قفازات ولا تأمين ولا طلب إسعاف',
            reply: { who: 'المصاب', line: 'آه… رجلي…' },
            cap: '⚠️ الضغط بدأ، بس إيدك مكشوفة للدم والعربيات لسه بتعدي جنبكم ومحدش طلب الإسعاف.',
            coach: 'الضغط السريع مهم، بس القفازات والتأمين وطلب ١٢٣ بياخدوا ثواني وبيحموا الكل. ما تضحيش بيهم.' },
          { x: .64, y: .31, label: 'أصوّر وأستنى الإسعاف', q: 0,
            say: 'استنوا الإسعاف، هو اللي هيعرف يتصرف.',
            act: 'تصوّر الحادث وتستنى من غير ما تلمس المصاب',
            reply: { who: 'راجل واقف', line: 'الدم بيزيد يا كابتن!' },
            cap: '❌ الدم بيندفع وكل ثانية بتفرق… الاستقرار بينزل بسرعة.',
            coach: 'لأ. النزيف الشديد ممكن يقتل قبل الإسعاف ما يوصل. إيدك على الجرح هي أول علاج، وده في إمكانيات أي حد.' }
        ],
        after: stepPressure
      });
    }

    function stepPressure() {
      S.step = 1; S.drain = 0.85;
      holdBeat({
        img: IMG_P, x: .5, y: .69, seconds: 6, label: '✋ دوس وثبّت على الجرح',
        title: '٢ · ضغط مباشر بإيدك',
        npc: { who: 'القائدة حنين (توجيه)', line: 'شاش على الجرح واضغط بوزن جسمك. القوة للمنطقة الخضرا وثبّت — وما ترفعش إيدك عشان تبص.' },
        sit: 'مفيش معدات خاصة هنا: شاشة واحدة وإيدك. ده اللي بيوقف أغلب النزيف فعلًا.',
        peekLine: 'رفعت إيدك! كل مرة تشيل الضغط الجلطة بتتفك والنزيف يرجع. ثبّت!',
        doneCap: '✅ الضغط ثابت وقوي… اندفاع الدم هدّي، بس الشاشة بدأت تتشرب دم.',
        doneCoach: 'شغل مظبوط. الضغط المباشر القوي والمستمر هو أول وأهم خطوة — ومتاح لأي حد في الشارع.',
        apply: function () { S.drain = 0.45; },
        onHold: function () { S.drain = 0.18; },
        onRelease: function () { if (S.step === 1) S.drain = 0.85; },
        after: stepSoak
      });
    }

    function stepSoak() {
      S.step = 2; S.drain = 0.5;
      decision({
        id: 'soak', img: IMG_P, title: '٣ · الشاشة اتشربت دم',
        npc: { who: 'اللي جنبك', line: 'الشاشة غرقت دم يا كابتن، نشيلها ونحط واحدة نضيفة؟' },
        sit: 'معاك شاشة تانية واحدة بس في الشنطة. الدم بدأ يطلع من فوق الشاشة اللي ضاغط بيها.',
        ask: 'هترد وتعمل إيه؟',
        opts: [
          { x: .5, y: .69, label: 'شاشة فوق شاشة وأضغط أقوى', q: 2,
            say: 'لأ، ما تشيلش حاجة. هات الشاشة التانية أحطها فوق دي وأضغط أقوى.',
            act: 'تحط الشاشة التانية فوق المشربة من غير ما تشيلها، وتزوّد الضغط',
            reply: { who: 'اللي جنبك', line: 'حاضر… أهي، اضغط انت وأنا ماسكها معاك.' },
            cap: '✅ طبقة جديدة فوق القديمة والضغط زاد… النزيف بيقل.',
            coach: 'صح. الشاشة المشربة ما تتشالش أبدًا — الجلطة لازقة فيها. الجديد فوق القديم دايمًا.' },
          { x: .3, y: .6, label: 'أبدّل الشاشة بواحدة نضيفة', q: 0,
            say: 'أيوه شيلها بسرعة وحط النضيفة.',
            act: 'تشيل الشاشة المشربة وتحط النضيفة مكانها',
            reply: { who: 'المصاب', line: 'آه! الدم رجع يطلع جامد!' },
            cap: '❌ شلت الشاشة فالجلطة اتفكت… الدم اندفع من تاني.',
            coach: 'غلط خطير وبيحصل كتير في الشارع. كل مرة تشيل الضمادة بترجع لنقطة الصفر.' },
          { x: .72, y: .58, label: 'أرفع وأبص الجرح عامل إيه', q: 0,
            say: 'استنى أبص بس الجرح شكله إيه.',
            act: 'ترفع الشاشة لحظة تبص على الجرح وبعدين تكمل ضغط',
            reply: { who: 'اللي جنبك', line: 'الدم اندفع تاني يا كابتن!' },
            cap: '❌ رفعت إيدك فالنزيف رجع يندفع… البصة دي كلفت دم.',
            coach: 'ما تبصش. البصة مش هتغير قرارك، بس هتفك الجلطة. ثبّت الضغط وكمل.' }
        ],
        after: stepBandage
      });
    }

    function stepBandage() {
      S.step = 3; S.drain = 0.42;
      decision({
        id: 'bandage', img: IMG_P, title: '٤ · الرباط الوحيد اللي معاك',
        npc: { who: 'اللي جنبك', line: 'إيدك تعبت يا كابتن. نربط الرباط اللي في الشنطة؟' },
        sit: 'النزيف قل بالضغط بس ما وقفش خالص. معاك رباط واحد، وإيدك مش هتفضل ضاغطة لحد الإسعاف ما يوصل.',
        ask: 'هتربط إزاي؟',
        opts: [
          { x: .5, y: .72, label: 'هو يضغط وأنا ألف رباط محكم', q: 2,
            say: 'حط إيدك هنا واضغط زي ما أنا ضاغط بالظبط، ما ترفعهاش. وأنا هلف الرباط محكم فوق الشاش.',
            act: 'تسلّم الضغط للي جنبك من غير ما يفك، وتلف الرباط محكم فوق الشاشتين، وبعدين تتأكد إن صوابع رجله دافية ولونها طبيعي وبيحس بيها',
            reply: { who: 'اللي جنبك', line: 'ضاغط… تمام، لف انت.' },
            cap: '✅ الرباط بقى هو اللي ضاغط، وصوابع رجله دافية وبيحركها. إيدك بقت فاضية تتابع المصاب.',
            coach: 'ده الشغل الواقعي: الضغط ما يفكش لحظة وانت بتربط، والرباط محكم بس مش خانق — والصوابع هي المؤشر.' },
          { x: .78, y: .8, label: 'رباط خفيف خوفًا على رجله', q: 1,
            say: 'اربطه خفيف عشان ما نقطعش الدم عن رجله.',
            act: 'تلف الرباط خفيف فوق الشاش وتشيل إيدك',
            reply: { who: 'اللي جنبك', line: 'الدم بدأ يطلع من تحت الرباط تاني…' },
            cap: '⚠️ الرباط الخفيف ما ضغطش كفاية، والنزيف رجع يزيد.',
            coach: 'الخوف مفهوم، بس رباط النزيف لازم يكون محكم فعلًا. الخفيف شكله حلو ومبيعملش حاجة.' },
          { x: .24, y: .82, label: 'أرفع رجله على الرصيف وأسيب الضغط', q: 0,
            say: 'ارفعوا رجله على الرصيف، كده الدم هيقل لوحده.',
            act: 'ترفع رجل المصاب وتسيب الضغط اعتمادًا على الرفع',
            reply: { who: 'المصاب', line: 'الدم بيطلع أكتر… دوخة…' },
            cap: '❌ سبت الضغط فالنزيف رجع يندفع… الاستقرار نزل بسرعة.',
            coach: 'رفع الطرف مش علاج للنزيف الشديد، وإرشادات الاتحاد الدولي ما بتوصيش بيه ولا بنقط الضغط. اللي بيوقف الدم هو الضغط المباشر، وبس.' }
        ],
        after: stepEscalate
      });
    }

    function stepEscalate() {
      S.step = 4; S.drain = 0.6;
      decision({
        id: 'escalate', img: IMG_I, title: '٥ · لسه بيندفع… والإسعاف بعيد',
        npc: { who: 'اللي بيكلم ١٢٣', line: 'بيقولوا العربية قدامها عشر دقايق على الأقل، الطريق زحمة!' },
        sit: 'رغم الضغط والشاشتين والرباط، الدم لسه بيندفع مع كل نبضة وبيغرق الرباط. ده نزيف مهدد للحياة. مفيش تورنيكيت جاهز معاك ولا مع أي حد واقف.',
        ask: 'هتتصرف بالمتاح إزاي؟',
        opts: [
          { x: .3, y: .38, label: 'قماشة عريضة وعصاية للف', q: 2,
            say: 'انت خليك ضاغط على الجرح ما ترفعش إيدك. وهاتولي قماشة عريضة نضيفة وعصاية قصيرة — هنعمل رباط ضاغط فوق الجرح ونلفه بالعصاية لحد ما الدم يقف.',
            act: 'تخلي اللي جنبك يكمل ضغط، وتجهز قماشة عريضة مطوية (مش رفيعة) وعصاية للف فوق الجرح',
            reply: { who: 'راجل واقف', line: 'معايا قماشة عريضة نضيفة… والعصاية أهي.' },
            cap: '✅ قرار التصعيد بالمتاح. القماشة العريضة والعصاية جاهزين، والضغط على الجرح ما فكش لحظة.',
            coach: 'ده آخر حل لما الضغط ما يوقفش نزيف مهدد للحياة في دراع أو رجل. المرتجل أقل كفاءة من الجاهز، بس هو اللي في إيدك دلوقتي — وعرض القماشة بيفرق.' },
          { x: .55, y: .66, label: 'أكمل ضغط لوحدي وأستنى', q: 1,
            say: 'خليكوا، أنا هفضل ضاغط لحد ما الإسعاف يوصل.',
            act: 'تكمل ضغط بإيدك لوحدك وتستنى العشر دقايق',
            reply: { who: 'اللي جنبك', line: 'إيدك بتترعش يا كابتن والدم لسه بيندفع…' },
            cap: '⚠️ إيدك تعبت والدم لسه بيندفع مع النبض… الاستقرار بيقل.',
            coach: 'الضغط لوحده مش مكفي هنا وإيدك هتخونك قبل الإسعاف. النزيف اللي بيندفع رغم كل ده محتاج تصعيد، مش صبر.' },
          { x: .78, y: .5, label: 'حبل رفيع أشد بيه جامد', q: 0,
            say: 'هات حبل أو سلك أشد بيه فوق الجرح على طول.',
            act: 'تربط حبل رفيع فوق الجرح وتشده',
            reply: { who: 'المصاب', line: 'آآه! بيقطع في رجلي!' },
            cap: '❌ الحبل الرفيع بيقطع الجلد والأعصاب ومبيقفلش الشريان صح… والألم زاد والنزيف مكمل.',
            coach: 'أبدًا حبل أو سلك رفيع. لو هترتجل، يبقى قماشة عريضة بس — العرض بيوزع الضغط وبيقفل الدم من غير ما يقطع.' }
        ],
        after: stepPlace
      });
    }

    function stepPlace() {
      S.step = 5; S.drain = 0.6;
      decision({
        id: 'place', img: IMG_I, title: '٦ · مكان القماشة',
        npc: { who: 'القائدة حنين (توجيه)', line: 'الجرح تحت الركبة. القماشة بتتلف فين؟ دوس على المكان.' },
        sit: 'القاعدة: فوق الجرح بينه وبين القلب، وبعيد عن المفصل.',
        ask: 'اختار مكان اللف',
        opts: [
          { x: .26, y: .4, label: 'على الفخذ فوق الجرح', q: 2,
            say: 'هنلفها هنا على الفخذ، فوق الجرح وبعيد عن الركبة.',
            act: 'تلف القماشة العريضة على الفخذ، ٥–٧ سم فوق الجرح، بعيد عن مفصل الركبة',
            reply: { who: 'اللي جنبك', line: 'تمام، أنا لسه ضاغط على الجرح.' },
            cap: '✅ مكانها صح: فوق الجرح وبعيد عن المفصل. دلوقتي اللف بالعصاية.',
            coach: 'مكان مظبوط. ٥–٧ سم فوق الجرح ومش على مفصل — كده اللف هيقفل الدم فعلًا.',
            apply: function () { S.placed = true; } },
          { x: .4, y: .52, label: 'على الركبة نفسها', q: 0,
            say: 'هنلفها على الركبة على طول.',
            act: 'تلف القماشة على مفصل الركبة نفسه',
            reply: { who: 'المصاب', line: 'ركبتي… الدم لسه بيطلع!' },
            cap: '❌ على المفصل! العضم بيحمي الشريان واللف مش هيقفل الدم.',
            coach: 'أبدًا على مفصل. الركبة والكوع بيحموا الشريان من الضغط. اطلع فوق الجرح على الفخذ.',
            apply: function () { S.placed = false; } },
          { x: .55, y: .7, label: 'فوق الرباط والجرح نفسه', q: 0,
            say: 'هنلفها فوق الرباط نفسه أضغط أكتر.',
            act: 'تلف القماشة فوق الجرح والرباط المشرب',
            reply: { who: 'اللي جنبك', line: 'الدم بيطلع من تحتها برضه يا كابتن!' },
            cap: '❌ فوق الجرح مش هيقفل مصدر الدم، وهيزود الألم والضرر.',
            coach: 'لأ. الرباط الضاغط المرتجل بيتلف فوق الجرح بينه وبين القلب، مش عليه. جرّب تاني — ولسه بينزف.',
            apply: function () { S.placed = false; } },
          { x: .74, y: .84, label: 'تحت الجرح ناحية القدم', q: 0,
            say: 'هنلفها تحت الجرح.',
            act: 'تلف القماشة تحت الجرح ناحية القدم',
            reply: { who: 'المصاب', line: 'لسه بينزف… حاسس بدوخة…' },
            cap: '❌ تحت الجرح ما بيوقفش الدم اللي جاي من القلب… النزيف مكمل.',
            coach: 'الاتجاه غلط. الدم جاي من القلب، فاللف لازم يكون بين القلب والجرح. اختار تاني.',
            apply: function () { S.placed = false; } }
        ],
        nextLabel: 'كمّل ←',
        after: function () { if (S.placed) stepTwist(); else stepPlace(); }
      });
    }

    function stepTwist(thenRecord) {
      S.step = 6; S.drain = 0.55; S.twists = 0;
      twistOne();
      function twistOne() {
        if (S.twists >= 2) return thenRecord ? stepRecord() : stepPain();
        holdBeat({
          img: IMG_I, x: .47, y: .37, seconds: 1.7, label: '🪵 دوس وثبّت ولف العصاية',
          title: '٧ · لف العصاية — لفة ' + AR(S.twists + 1),
          npc: { who: 'القائدة حنين (توجيه)', line: S.twists === 0 ?
            'عقدة، والعصاية فوقها، وعقدة تانية فوق العصاية. وبعدين لف… اللف الناقص أخطر من مفيش: بيقفل الوريد ويسيب الشريان مفتوح فيزود النزيف.' :
            'الدم قل بس لسه بينزف. لف كمان — الهدف مش عدد لفات، الهدف إن الدم يقف خالص.' },
          sit: S.twists === 0 ? 'اللي جنبك لسه ضاغط على الجرح وانت بتلف.' : 'المصاب بيصرخ من الوجع، والدم بيقل.',
          peekLine: 'ما تسيبش العصاية! لو فكت، كل اللف بيضيع والدم يرجع يندفع.',
          doneCap: S.twists + 1 >= 2 ? '✅ الدم وقف تمامًا! ثبّت العصاية بباقي القماشة عشان ما تفكش، وسيب الرباط باين.' :
            '⚠️ لفة خلصت والدم قل… بس لسه بينزف.',
          doneCoach: S.twists + 1 >= 2 ? 'وقف! كده المرتجل شغال. ثبّت العصاية وما تلمسهاش تاني، وخلي عينك على الرباط.' :
            'قربت. لفة كمان لحد ما الاندفاع يقف خالص.',
          doneIcon: '🪵',
          apply: function () {
            S.twists++;
            S.drain = S.twists >= 2 ? 0 : 0.3;
          },
          onHold: function () { S.drain = S.twists >= 1 ? 0.15 : 0.35; },
          nextLabel: S.twists >= 1 ? 'ثبّت العصاية ←' : 'لفة كمان ←',
          after: twistOne
        });
      }
    }

    function stepPain() {
      S.step = 7; S.drain = 0;
      decision({
        id: 'pain', img: IMG_I, title: '٨ · المصاب بيصرخ من الألم',
        npc: { who: 'المصاب', line: 'فكها شوية يا كابتن، رجلي هتموت من الوجع!' },
        sit: 'الدم واقف تمامًا، والإسعاف لسه في الطريق. اللي واقفين بيبصولك مستنيين قرارك.',
        ask: 'هترد وتعمل إيه؟',
        opts: [
          { x: .3, y: .4, label: 'ما أفكش وأطمنه', q: 2,
            say: 'عارف إنها بتوجع جدًا، وده متوقع. لو فكيتها الدم هيرجع يندفع وحياتك في خطر. الإسعاف قرب يوصل، وأنا جنبك ومش هسيبك.',
            act: 'ما ترخيش القماشة أبدًا، تطمنه، وتتابع تنفسه وحالته',
            reply: { who: 'المصاب', line: 'حاضر… حاضر، خليك جنبي بس.' },
            cap: '✅ القماشة فضلت مشدودة والدم واقف. طمّنته وكملت متابعة.',
            coach: 'صح، وده قرار صعب بس منقذ. الرباط الضاغط المشدود بيوجع جدًا — الألم مش معناه إنه غلط.' },
          { x: .5, y: .6, label: 'أرخي لفة واحدة بس', q: 0,
            say: 'حاضر، هرخيها لفة واحدة بس ترتاح.',
            act: 'ترخي العصاية لفة واحدة عشان يرتاح وبعدين تشد تاني',
            reply: { who: 'اللي جنبك', line: 'الدم اندفع تاني يا كابتن!' },
            cap: '❌ رخّيت فالدم اندفع والجلطات اتفكت… لازم تلف من الأول.',
            coach: 'أخطر غلطة. ما فيش «أرخي شوية». اللي اتلف ما يتفكش إلا بمعرفة الفريق الطبي في المستشفى.',
            apply: function () { S.loosened = true; S.drain = 0.55; } },
          { x: .72, y: .78, label: 'أشيلها وأكتفي بالرباط', q: 0,
            say: 'خلاص نشيل القماشة ونكتفي بالرباط اللي على الجرح.',
            act: 'تشيل القماشة الملفوفة وتكتفي بالرباط',
            reply: { who: 'المصاب', line: 'الدم رجع… دوخة جامدة…' },
            cap: '❌ شلتها فالنزيف رجع يندفع بقوة… الاستقرار بيقع.',
            coach: 'لأ. الرباط ما وقفش النزيف ده قبل كده، ومش هيوقفه دلوقتي. القماشة تفضل مكانها.',
            apply: function () { S.loosened = true; S.drain = 0.6; } }
        ],
        after: function () {
          if (S.loosened) { S.loosened = false; stepTwist(true); }
          else stepRecord();
        }
      });
    }

    function stepRecord() {
      S.step = 8; S.drain = 0;
      decision({
        id: 'record', img: IMG_I, title: '٩ · قبل ما الإسعاف يوصل',
        npc: { who: 'اللي بيكلم ١٢٣', line: 'العربية دخلت الشارع يا كابتن، دقيقة وتوصل!' },
        sit: 'الدم واقف والمصاب مستقر بس شاحب وبيترعش من البرد والصدمة. آخر حاجات تعملها قبل التسليم؟',
        ask: 'اختار آخر خطوة',
        opts: [
          { x: .3, y: .38, label: 'أكتب الوقت وأدفّيه', q: 2,
            say: 'هات قلم… هكتب وقت ما لفيت القماشة عليها وعلى رجله، وهنغطيه ببطانية تدفيه بس القماشة تفضل باينة. وانت قول للإسعاف: نزيف رجل، ضغط ورباط، وقماشة ملفوفة من الوقت ده.',
            act: 'تكتب وقت اللف على القماشة وجلد المصاب، تخليها باينة، تدفّي المصاب وهو نايم على ضهره، وتجهز التسليم بالوقائع',
            reply: { who: 'طاقم الإسعاف', line: 'تمام يا كابتن، الوقت مكتوب وباين. إحنا هنكمل من هنا.' },
            cap: '✅ الوقت اتكتب والقماشة باينة والمصاب دفيان. طاقم الإسعاف استلم بمعلومة كاملة.',
            coach: 'مظبوط. وقت اللف بيغير قرارات المستشفى، ولازم يفضل باين عشان محدش ينساه تحت بطانية. والتدفئة جزء من علاج الصدمة.' },
          { x: .6, y: .62, label: 'أغطيه كله بالبطانية', q: 1,
            say: 'غطوه بالبطانية من راسه لرجليه عشان يدفى.',
            act: 'تغطي المصاب كله بما فيه القماشة الملفوفة',
            reply: { who: 'طاقم الإسعاف', line: 'فيه رباط ضاغط على رجله؟ مش باين علينا…' },
            cap: '⚠️ التدفئة صح، بس القماشة اتغطت واختفت عن عين الفريق الطبي ووقتها مش مكتوب.',
            coach: 'دفّيه أيوه، بس القماشة تفضل باينة ووقتها مكتوب. اللي ما يتشافش بيتنسي.' },
          { x: .78, y: .8, label: 'أديله مية يشربها', q: 0,
            say: 'هاتوله مية يشرب، عطشان وشاحب.',
            act: 'تدي المصاب مية يشربها وهو في صدمة',
            reply: { who: 'المصاب', line: 'مش قادر… هرجع…' },
            cap: '❌ المية مع الصدمة واحتمال عملية خطر اختناق وترجيع، ومش هتعوض الدم اللي فقده.',
            coach: 'لأ. مصاب النزيف الشديد ما يشربش ولا ياكل حاجة. اللي يحتاجه تدفئة ومتابعة وتسليم سريع للإسعاف.' }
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
      stage(IMG_I, '🩸 التسليم',
        '<div class="bl-panel" style="max-height:88dvh"><h3>' + (r.grade === 'great' ? 'النزيف وقف — شغل منقذ بالمتاح!' : r.grade === 'mid' ? 'النزيف وقف… ولسه فيه تثبيت' : 'المحاكاة خلصت — راجع وجرّب تاني') + '</h3>' +
        'استقرار المصاب عند التسليم: <b>' + AR(r.stability) + '٪</b> · قرارات غلط: ' + AR(r.errors) + ' · مرات رفعت إيدك: ' + AR(r.peeks) + '<br>' +
        '<b>اللي عملته باللي معاك فعلًا:</b> أمّنت وكلفت واحد يطلب ١٢٣ ← ضغطت بإيدك وثبّت ← شاشة فوق شاشة ← رباط محكم من غير ما الضغط يفك ← ولما الدم فضل يندفع، قماشة عريضة وعصاية فوق الجرح ولف لحد ما وقف ← كتبت الوقت ودفّيته وسلّمت.' +
        '<div class="kit"><b>خليك فاكر حدود الشارع:</b> حشو الجرح العميق بشاش خاص مهارة متدربين ومعدات مخصوصة، مش مطلوبة منك وانت واقف في الشارع. ورفع الرجل مش علاج للنزيف الشديد. اللي مطلوب من أي متطوع: ضغط قوي ثابت، شاش فوق شاش، رباط محكم، وتصعيد بالمتاح بس لما الدم يهدد الحياة والضغط ما يوقفوش.</div>' +
        '<span class="src">المحتوى مبني على إرشادات الاتحاد الدولي للصليب والهلال الأحمر للإسعافات الأولية ٢٠٢٠ (النزيف الشديد: ضغط مباشر، إضافة شاش فوق المشرب، الرفع ونقط الضغط غير موصى بيهم، والتورنيكيت الجاهز مفضل والمرتجل العريض أقل كفاءة لكنه قد يستخدم لو هو المتاح) وإرشادات المجلس الأوروبي للإنعاش ٢٠٢٥. دي محاكاة تدريبية ومش بديل عن الكورس العملي مع مدرب.</span>' +
        coachHTML(r.grade === 'great' ? 'إيدك واللي حواليك وقفوا نزيف كان ممكن يقتل قبل الإسعاف ما يوصل. ده شغل الهلال الحقيقي.' :
                  r.grade === 'mid' ? 'النزيف وقف والمصاب اتسلّم مستقر، ولسه فيه قرارات تتثبت. راجع الخلاصة وجرّب تاني.' :
                  'المهم إن النزيف وقف في الآخر وفضلنا شغالين لحد الإسعاف. راجع الخطوات وجرّب تاني بهدوء — المهارة دي بتتبني بالتكرار.',
                  r.grade === 'great' ? 'celebrate' : r.grade === 'mid' ? 'proud' : 'serious') +
        '<button class="bl-next" id="bleedDone">شوف نتيجتك 🩸</button></div>');
      q('#bleedDone').onclick = function () {
        if (S.finished) return; S.finished = true; snd('click');
        var res = result(); stop();
        if (onDone) onDone(res);
      };
    }

    intro();
  }

  window.C7BLEED = { start: start, stop: stop, active: function () { return !!cur; } };
})();
