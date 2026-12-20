/* CODE 7 v69 — «عالم جوا عوالم» (Mohamed 2026-12-20)
   Home = one living South Sinai world map. Every section is a place on the
   map with its volunteer's face; entering a place zooms into its inner
   world. No logic removed: places trigger the existing openers/buttons.
   Journey states (done/open/locked) come from journey.js; Haneen's voice,
   frozen registration and every section stay untouched. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ar = function (n) { return (typeof AR === 'function') ? AR(n) : String(n); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var IC = {
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0-3.7a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Z',
    bolt: 'M13 2.5 5 13.5h5L9.5 21.5 19 10h-5.5Z',
    clapper: 'M3.5 9.5h17V20h-17Zm0 0L5 4h15.5L19 9.5M8 4.2l2 5.3M13 4.2l2 5.3',
    flask: 'M10 3h4m-3.2 0v5.2L5.6 18a2.2 2.2 0 0 0 2 3.2h8.8a2.2 2.2 0 0 0 2-3.2L13.2 8.2V3M7.8 14.5h8.4',
    calendar: 'M4 6h16v14H4Zm0 4.5h16M8 3.5V7m8-3.5V7',
    tent: 'M12 4 22 20H2Zm0 8 4.5 8h-9Z',
    building: 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16m0 0h4V10h-4M3 21h18M12 7v6m-3-3h6',
    lock: 'M6 11h12v9H6Zm3 0V8a3 3 0 0 1 6 0v3m-3 3.5v2',
    check: 'm4.5 12.5 5 5 10-11',
    play: 'M7 4.5 19 12 7 19.5Z',
    star: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8Z',
    satellite: 'M13 7a5 5 0 0 1 5 5M13 3a9 9 0 0 1 9 9M6 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm1.5-2.5L14 9m-9.5 9.5 3-1-2-2Z',
    hand: 'M8 12V6a1.6 1.6 0 0 1 3.2 0V5a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v6c0 5-2.8 8-7 8s-6-2-7.6-6L2 10.6c-.4-1 .8-1.9 1.7-1.3L5 10V7a1.6 1.6 0 0 1 3 0Z',
    map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Zm0 0v14m6-12v14',
    book: 'M5 4h13v16H5Zm0 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2m13-16v16',
    gamepad: 'M7 8h10a5 5 0 0 1 5 5c0 2.8-2.2 5-5 5-1.6 0-2.6-.7-3.6-1.7H10.6C9.6 17.3 8.6 18 7 18a5 5 0 0 1-5-5 5 5 0 0 1 5-5Zm-1 3v4m-2-2h4m7.5-.5h.01M18 14h.01',
    compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5Z',
    medal: 'M12 15.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Zm-3.2-.7L7 21l5-2.6L17 21l-1.8-6.2',
    sound: 'M4 9v6h4l6 5V4L8 9Zm13 .5a4.5 4.5 0 0 1 0 5m2.5-8a8 8 0 0 1 0 11',
    mute: 'M4 9v6h4l6 5V4L8 9Zm12 1 5 5m0-5-5 5',
    back: 'm14.5 5-7 7 7 7'
  };
  function ic(name, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (IC[name] || IC.map) + '"/></svg>';
  }

  /* places on the world map (viewBox 400x720) */
  var PLACES = [
    { id: 'sim',     icon: 'bolt',     name: 'مواقف سريعة',  city: '', x: 72, y: 310, face: 'reema-approve.webp',  who: 'ريما',   art: 'assets/reema-approve.webp',  btn: 'btnSim' },
    { id: 'weekly',  icon: 'calendar', name: 'مهمة الأسبوع', city: '', x: 80, y: 454, face: 'weekly-approve.webp', who: 'متطوعة الأسبوع', art: 'assets/weekly-approve.webp', btn: 'btnWeekly' },
    { id: 'lab',     icon: 'flask',    name: 'مختبر المهارات', city: '', x: 312, y: 194, face: 'hana-approve.webp',   who: 'هنا',    art: 'assets/cpr-scene.webp',      btn: 'btnLab' },
    { id: 'seasons', icon: 'clapper',  name: 'المواسم',      city: '', x: 96, y: 173, face: 'haneen-welcome.webp', who: 'القائدة حنين', art: 'assets/seasons-bg.webp', tab: 'seasons' },
    { id: 'free',    icon: 'target',   name: 'التدريب الحر', city: '', x: 328, y: 310, face: 'hassan-approve.webp', who: 'حسن',    art: 'assets/hassan-approve.webp', btn: 'btnFree' },
    { id: 'hq',      icon: 'building', name: 'غرفة العمليات',    city: '', x: 200, y: 547, face: 'logo.png',            who: 'الهلال الأحمر', art: 'assets/scenes/s1e6.webp', hq: true },
    { id: 'camp',    icon: 'tent',     name: 'قائد مخيم',    city: '', x: 320, y: 454, face: 'esfir-explain.webp', who: 'اسفير', art: 'assets/esfir-explain.webp',   btn: 'btnCamp' }
  ];
  var ORDER = ['free', 'sim', 'seasons', 'lab', 'weekly', 'camp'];
  var PREV = { sim: 'free', seasons: 'sim', lab: 'seasons', weekly: 'lab', camp: 'weekly' };

  function states() {
    try { if (window.C7Journey && C7Journey.states) return C7Journey.states().st; } catch (e) {}
    return { free: 'open', sim: 'open', seasons: 'open', lab: 'open', weekly: 'open', camp: 'open' };
  }
  function nextId(st) { for (var i = 0; i < ORDER.length; i++) if (st[ORDER[i]] !== 'done') return ORDER[i]; return null; }
  function ready() { try { return typeof ME !== 'undefined' && ME && typeof P !== 'undefined' && P; } catch (e) { return false; } }
  function daypart() { var h = new Date().getHours(); return h < 5 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : h < 20 ? 'sunset' : 'night'; }

  /* ---------- CSS ---------- */
  function css() {
    if ($('worldCss')) return;
    var s = document.createElement('style'); s.id = 'worldCss';
    s.textContent = [
      /* home becomes the world: old lobby pieces stay in DOM (openers) but unseen */
      '#scr-home.world-on{padding:0!important;overflow:hidden}',
      '#scr-home.world-on #panel-home{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,520px);z-index:5;overflow:hidden}',
      '#scr-home.world-on #panel-home>.hero8,#scr-home.world-on #homeBubble,#scr-home.world-on #reviewSlot,#scr-home.world-on #panel-home>.sec-title,#scr-home.world-on #panel-home>.feat-list,#scr-home.world-on #panel-home>.footer-note,#scr-home.world-on #jrHomeCard{display:none!important}',
      '#tabbar [data-tab="seasons"],#tabbar [data-tab="training"]{display:none!important}',
      'body.w-home #voiceSkip{display:none!important}',
      '#wWorld{position:absolute;inset:0;overflow:hidden;background:#072a4a}',
      '#wWorld.dawn{background:#274b63}#wWorld.day{background:#0d5a86}#wWorld.sunset{background:#3a2c4a}#wWorld.night{background:#04182e}',
      '#wMapWrap{position:absolute;inset:0;width:100%;height:100%}',
      '#wMapWrap svg{display:block;width:100%;height:100%}',
      '#wMapWrap .w-mapimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
      '#wMapWrap .w-overlay{position:absolute;inset:0}',
      '.w-route{stroke-dasharray:2 9;animation:wDash 1.4s linear infinite}',
      '@keyframes wDash{to{stroke-dashoffset:-11}}',
      '.w-cloud{animation:wCloud 46s linear infinite alternate}',
      '@keyframes wCloud{from{transform:translateX(-14px)}to{transform:translateX(20px)}}',
      '.w-spark{animation:wSpark 2.8s ease-in-out infinite alternate}',
      '@keyframes wSpark{from{opacity:.25}to{opacity:.85}}',
      /* place pins */
      '.w-pin{position:absolute;transform:translate(-50%,-50%);background:none;border:none;padding:0;cursor:pointer;z-index:6;width:72px;text-align:center;color:#fff;font-family:inherit;display:flex;flex-direction:column;align-items:center}',
      '.w-pin .disc{display:block;position:relative;width:52px;height:52px;margin:0 auto;border-radius:50%;border:3px solid #f3d489;overflow:hidden;background:#2a1c08;box-shadow:0 8px 20px rgba(0,0,0,.55),inset 0 0 0 2px rgba(0,0,0,.35);transition:transform .18s ease}',
      '.w-pin:active .disc{transform:scale(.92)}',
      '.w-pin .disc img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}',
      '.w-pin .badge{position:absolute;top:34px;inset-inline-end:6px;width:22px;height:22px;border-radius:50%;background:#a50d21;border:2px solid #f3d489;color:#fff;display:flex;align-items:center;justify-content:center;z-index:2}',
      '.w-pin .lbl{margin-top:5px;display:inline-block;background:rgba(24,14,4,.82);border:1px solid rgba(243,212,137,.65);border-radius:99px;padding:2px 10px 3px;font-size:11.5px;font-weight:900;line-height:1.5;text-shadow:0 1px 4px #000;white-space:nowrap}',
      '.w-pin .lbl small{display:block;font-size:9.5px;color:#f3d489;font-weight:800;line-height:1.3}',
      '.w-pin.next .disc{border-color:#ff5a6e;animation:wPulse 1.7s ease-in-out infinite}',
      '@keyframes wPulse{0%,100%{box-shadow:0 0 0 0 rgba(232,17,45,.55),0 8px 20px rgba(0,0,0,.55)}50%{box-shadow:0 0 0 15px rgba(232,17,45,0),0 8px 20px rgba(0,0,0,.55)}}',
      '.w-pin.done .disc{border-color:#e8b84b}',
      '.w-pin.done .badge{background:#b9821e}',
      '.w-pin.locked{opacity:.62}.w-pin.locked .disc{filter:grayscale(.85)}',
      '.w-pin.locked .badge{background:#3a3a42}',
      /* HUD */
      '#wHud{position:absolute;top:calc(8px + env(safe-area-inset-top));inset-inline:10px;z-index:8;display:flex;align-items:center;gap:8px;pointer-events:none}',
      '#wHud>*{pointer-events:auto}',
      '.w-player{display:flex;align-items:center;gap:9px;background:rgba(24,14,4,.78);border:1.5px solid rgba(243,212,137,.7);border-radius:99px;padding:4px 14px 4px 5px;backdrop-filter:blur(6px);color:#fff;cursor:pointer;font-family:inherit;max-width:62%}',
      '.w-player .ava{width:38px;height:38px;border-radius:50%;overflow:hidden;flex:none;border:2px solid #e8b84b;background:#a50d21;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px}',
      '.w-player .ava img{width:100%;height:100%;object-fit:cover;display:block}',
      '.w-player .nm{display:block;font-weight:900;font-size:14px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:start}',
      '.w-player .rk{display:block;font-size:11px;color:#f3d489;font-weight:800;line-height:1.3;text-align:start;white-space:nowrap}',
      '.w-chip{display:flex;align-items:center;gap:5px;background:rgba(24,14,4,.78);border:1.5px solid rgba(243,212,137,.7);border-radius:99px;padding:8px 12px;color:#ffe9a8;font-weight:900;font-size:13.5px;backdrop-filter:blur(6px)}',
      '.w-round{width:42px;height:42px;flex:none;border-radius:50%;background:rgba(24,14,4,.78);border:1.5px solid rgba(243,212,137,.7);color:#ffe9a8;display:flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(6px);font-weight:900;font-size:17px;font-family:inherit}',
      '.w-spacer{flex:1}',
      '#wResume{position:absolute;bottom:calc(96px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:8;border:2px solid #f3d489;border-radius:99px;background:linear-gradient(180deg,#f21c35,#a50d21);color:#fff;font-family:inherit;font-weight:900;font-size:17px;padding:13px 34px;box-shadow:0 14px 34px rgba(165,13,33,.55);cursor:pointer;display:flex;align-items:center;gap:9px;white-space:nowrap}',
      '#wResume small{font-size:11.5px;font-weight:800;color:#ffd3da}',
      '#wResume:active{transform:translateX(-50%) scale(.97)}',
      '#wReview{position:absolute;bottom:calc(158px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:8;border:1.5px solid #e8b84b;border-radius:99px;background:rgba(43,29,8,.92);color:#ffe9a8;font-family:inherit;font-weight:900;font-size:13px;padding:8px 18px;cursor:pointer}',
      /* inner world */
      '#wInner{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,520px);z-index:80;overflow:hidden;background:#120a04;color:#fff;animation:wZoom .38s cubic-bezier(.22,.8,.3,1)}',
      '@keyframes wZoom{from{opacity:0;transform:translateX(-50%) scale(1.14)}to{opacity:1;transform:translateX(-50%) scale(1)}}',
      '#wInner .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;opacity:.55}',
      '#wInner .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,6,2,.55),rgba(10,6,2,.12) 34%,rgba(12,7,3,.88) 72%,#120a04)}',
      '#wInner .in{position:relative;height:100%;overflow-y:auto;display:flex;flex-direction:column;padding:calc(14px + env(safe-area-inset-top)) 18px calc(26px + env(safe-area-inset-bottom))}',
      '#wInner .back{align-self:flex-start;display:flex;align-items:center;gap:6px;background:rgba(24,14,4,.8);border:1.5px solid rgba(243,212,137,.7);color:#ffe9a8;border-radius:99px;padding:9px 16px;font-family:inherit;font-weight:900;font-size:14px;cursor:pointer}',
      '#wInner .sp{flex:1}',
      '#wInner .face{width:96px;height:96px;border-radius:50%;object-fit:cover;object-position:top center;border:3.5px solid #f3d489;box-shadow:0 16px 38px rgba(0,0,0,.6)}',
      '#wInner h2{margin:12px 0 0;font-size:31px;font-weight:900;text-shadow:0 3px 16px rgba(0,0,0,.8);line-height:1.4}',
      '#wInner .city{color:#f3d489;font-weight:900;font-size:15px;margin-top:2px}',
      '#wInner .who{color:#ffd3da;font-weight:800;font-size:13.5px;margin-top:3px}',
      '.w-prog{display:flex;gap:6px;margin:16px 0 4px}',
      '.w-prog i{flex:1;height:7px;border-radius:99px;background:rgba(255,255,255,.22)}',
      '.w-prog i.on{background:linear-gradient(90deg,#e8112d,#e8b84b)}',
      '.w-faces{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap;justify-content:center}',
      '.w-faces figure{margin:0;text-align:center}',
      '.w-faces img{width:52px;height:52px;margin:0 auto;border-radius:50%;object-fit:cover;object-position:top center;border:2.5px solid #f3d489;display:block}',
      '#panel-seasons{background:linear-gradient(180deg,rgba(8,10,20,.55),rgba(8,10,20,.88)),url(assets/seasons-bg.webp) center top/cover fixed;border-radius:18px;padding:12px}'+
      '.w-faces figcaption{font-size:11px;max-width:78px;font-weight:900;margin-top:4px;color:#ffe9a8}',
      '.w-play{margin-top:20px;width:100%;border:2px solid #f3d489;border-radius:18px;background:linear-gradient(180deg,#f21c35,#a50d21);color:#fff;font-family:inherit;font-weight:900;font-size:20px;padding:17px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 16px 38px rgba(165,13,33,.5)}',
      '.w-play:active{transform:scale(.98)}',
      '.w-play[disabled]{background:#3a3a42;border-color:#6a6a76;box-shadow:none;cursor:default}',
      '.w-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}',
      '.w-grid button{display:flex;flex-direction:column;align-items:flex-start;gap:9px;background:rgba(24,14,4,.82);border:1.5px solid rgba(243,212,137,.55);border-radius:16px;padding:15px;color:#fff;font-family:inherit;font-weight:900;font-size:15.5px;cursor:pointer;text-align:start;backdrop-filter:blur(5px)}',
      '.w-grid button svg{color:#f3d489}',
      '.w-grid button:active{transform:scale(.97)}',
      /* help */
      '#wHelp{position:fixed;inset:0;z-index:90;background:rgba(5,3,1,.78);display:flex;align-items:center;justify-content:center;padding:22px}',
      '#wHelp .box{background:#1d1206;border:2px solid #d8ad55;border-radius:22px;padding:22px;max-width:400px;width:100%;color:#f5ead2;line-height:2;font-weight:800;font-size:15px}',
      '#wHelp h3{margin:0 0 8px;font-size:19px;color:#ffe9a8}',
      '#wHelp button{margin-top:14px;width:100%}',
      '.w-backbar{margin:0 0 12px}',
      '@media (prefers-reduced-motion: reduce){.w-route,.w-cloud,.w-spark,.w-pin.next .disc,#wInner{animation:none!important}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- world map SVG ---------- */
  function mapSvg(st) {
    return '<img class="w-mapimg" src="assets/base-world-v69.webp" alt="مقر الهلال">';
  }

  /* ---------- render world ---------- */
  var sig = '';
  function playerHtml() {
    var name = 'متطوع', rank = '', pts = 0;
    try { name = ME.name || name; rank = rankFor(totalPoints()); pts = totalPoints(); } catch (e) {}
    var img = '';
    var pc = $('pcAvatar');
    if (pc && pc.querySelector('img')) img = '<img src="' + pc.querySelector('img').src + '" alt="">';
    return { name: name, rank: rank, pts: pts, ava: img || esc(name.trim().charAt(0) || 'م') };
  }
  function render() {
    if (!ready()) return;
    css();
    var home = $('scr-home'), panel = $('panel-home');
    if (!home || !panel) return;
    home.classList.add('world-on');
    var st = states(), nx = nextId(st);
    var pl = playerHtml();
    var reviewBtn = document.querySelector('#reviewSlot button');
    var muted = false; try { muted = !!SETTINGS.muted; } catch (e) {}
    var s2 = ORDER.map(function (id) { return st[id][0]; }).join('') + '|' + pl.pts + '|' + pl.name + '|' + daypart() + '|' + (reviewBtn ? 1 : 0) + '|' + (muted ? 1 : 0);
    var world = $('wWorld');
    if (world && s2 === sig) return;
    sig = s2;
    if (!world) { world = document.createElement('div'); world.id = 'wWorld'; panel.appendChild(world); }
    world.className = daypart();
    var pins = PLACES.map(function (p) {
      var state = p.hq ? 'open' : st[p.id];
      var cls = 'w-pin' + (state === 'done' ? ' done' : state === 'locked' ? ' locked' : '') + (nx === p.id ? ' next' : '');
      var badge = state === 'done' ? ic('check', 13) : state === 'locked' ? ic('lock', 12) : ic(p.icon, 13);
      return '<button class="' + cls + '" data-w-place="' + p.id + '" style="left:' + (p.x / 4) + '%;top:' + (p.y / 7.2) + '%" aria-label="' + esc(p.name) + ' — ' + esc(p.city) + '">' +
         '<span class="disc"><img src="assets/' + p.face + '" alt="" loading="lazy"' + (p.hq ? ' style="object-fit:contain;background:#fff;padding:6px;box-sizing:border-box"' : '') + ' onerror="this.remove()"></span>' +
        '<span class="badge">' + badge + '</span>' +
        '<span class="lbl">' + esc(p.city) + '<small>' + esc(p.name) + '</small></span></button>';
    }).join('');
    world.innerHTML =
      '<div id="wMapWrap">' + mapSvg(st) + pins + '</div>' +
      '<div id="wHud">' +
      '<button class="w-player" id="wPlayer" aria-label="حسابي"><span class="ava">' + pl.ava + '</span><span><span class="nm">' + esc(pl.name) + '</span><span class="rk">' + esc(pl.rank) + '</span></span></button>' +
      '<span class="w-chip">' + ic('star', 15) + ar(pl.pts) + '</span>' +
      '<span class="w-spacer"></span>' +
      '<button class="w-round" id="wMute" aria-label="الصوت">' + ic(muted ? 'mute' : 'sound', 19) + '</button>' +
      '<button class="w-round" id="wHelpBtn" aria-label="مساعدة">؟</button></div>' +
      (reviewBtn ? '<button id="wReview">مراجعة ما فات</button>' : '') +
      '<button id="wResume">' + ic('play', 18) + 'كمّل<small id="wResumeSub"></small></button>';
    var rb = $('btnResume'), sub = $('wResumeSub');
    if (rb && sub) {
      var small = rb.querySelector('small');
      sub.textContent = small ? small.textContent : '';
    }
    $('wResume').onclick = function () { var b = $('btnResume'); if (b) b.click(); };
    $('wPlayer').onclick = function () { try { setTab('profile'); } catch (e) {} };
    $('wMute').onclick = function () { var b = $('btnMute'); if (b) b.click(); sig = ''; setTimeout(render, 60); };
    $('wHelpBtn').onclick = help;
    var rv = $('wReview');
    if (rv) rv.onclick = function () { var b = document.querySelector('#reviewSlot button'); if (b) b.click(); };
    world.querySelectorAll('[data-w-place]').forEach(function (b) {
      b.onclick = function () { openPlace(b.getAttribute('data-w-place')); };
    });
  }

  function help() {
    if ($('wHelp')) return;
    var o = document.createElement('div'); o.id = 'wHelp';
    o.innerHTML = '<div class="box"><h3>مقر الهلال</h3>' +
      'كل بوابة في المقر عالم لوحده، ووش المتطوع المسؤول عليها.<br>' +
      'البوابة النابضة بالأحمر هي اللي جاية، والذهبية خلصتها، والمقفولة بتفتح لما تخلص اللي قبلها.<br>' +
      'بوابة غرفة العمليات فيها الوردية والشهادات واللعب الجماعي.<br>' +
      'زر «كمّل» بيرجعك لآخر نقطة وقفت عندها.' +
      '<button class="btn btn-red" id="wHelpOk">تمام</button></div>';
    document.body.appendChild(o);
    $('wHelpOk').onclick = function () { o.remove(); };
    o.onclick = function (e) { if (e.target === o) o.remove(); };
  }

  /* ---------- inner world ---------- */
  function progressHtml(p, st) {
    var idx = ORDER.indexOf(p.id);
    if (idx < 0) return '';
    return '<div class="w-prog">' + ORDER.map(function (id, i) {
      return '<i class="' + (st[id] === 'done' || i < idx ? 'on' : '') + '"></i>';
    }).join('') + '</div>';
  }
  function openPlace(id) {
    var p = PLACES.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    try { if (typeof snd === 'function') snd('click'); } catch (e) {}
    var st = states(), state = p.hq ? 'open' : st[p.id];
    var old = $('wInner'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'wInner';
    var extra = '';
    if (p.id === 'seasons') {
      extra = '<div class="w-faces">' +
        [['malak-approve.webp', 'الشارة — مع ملك'], ['gharam-approve.webp', 'السيل — مع غرام'], ['nour-approve.webp', 'ليلة على الدائري — مع نور'], ['rahma-approve.webp', '٣:٠٩ — مع رحمة']]
          .map(function (f) { return '<figure><img src="assets/' + f[0] + '" alt="' + f[1] + '"><figcaption>' + f[1] + '</figcaption></figure>'; }).join('') + '</div>' +
        '<img src="assets/code7-poster.webp?v=75" alt="بوستر أبطال CODE 7" style="width:min(300px,80vw);border-radius:16px;border:2px solid #d9a441;margin-top:16px;box-shadow:0 14px 40px rgba(0,0,0,.6)">';
    }
    var body;
    if (p.hq) {
      body = '<div class="w-grid">' +
        [['satellite', 'غرفة العمليات', 'btnOps'], ['hand', 'لعب جماعي تعاوني', 'btnCoop'],
         ['gamepad', 'ألعاب تدريب سريعة', 'btnGames'],
         ['book', 'مكتبة المعرفة', 'btnLibrary'], ['compass', 'مسيرتي', 'btnCareer']]
          .map(function (g) { return '<button data-w-btn="' + g[2] + '">' + ic(g[0], 24) + esc(g[1]) + '</button>'; }).join('') + '</div>';
    } else if (state === 'locked') {
      var prev = PLACES.filter(function (x) { return x.id === PREV[p.id]; })[0];
      body = '<button class="w-play" disabled>' + ic('lock', 20) + 'مقفول</button>' +
        '<button class="w-play" data-w-place-go="' + prev.id + '" style="background:linear-gradient(180deg,#8a6424,#5a3c08)">' + ic('play', 18) + 'روح ' + esc(prev.city) + ' الأول</button>';
    } else {
      body = '<button class="w-play" data-w-enter="' + p.id + '">' + ic('play', 20) + (state === 'done' ? 'العب تاني' : 'ادخل') + '</button>';
    }
    o.innerHTML = '<img class="art" src="' + p.art + '" alt="" onerror="this.remove()"><div class="shade"></div>' +
      '<div class="in"><button class="back" id="wBack">' + ic('back', 16) + 'عالم Code7</button><div class="sp"></div>' +
      '<img class="face" src="assets/' + p.face + '" alt="' + esc(p.who) + '" onerror="this.style.display=\'none\'">' +
      '<h2>' + esc(p.name) + '</h2><div class="city">' + esc(p.city) + '</div><div class="who">مع ' + esc(p.who) + '</div>' +
      progressHtml(p, st) + extra + body + '</div>';
    document.body.appendChild(o);
    $('wBack').onclick = function () { o.remove(); };
    o.querySelectorAll('[data-w-enter]').forEach(function (b) {
      b.onclick = function () { o.remove(); enter(p); };
    });
    o.querySelectorAll('[data-w-btn]').forEach(function (b) {
      b.onclick = function () { o.remove(); var t = $(b.getAttribute('data-w-btn')); if (t) t.click(); };
    });
    o.querySelectorAll('[data-w-place-go]').forEach(function (b) {
      b.onclick = function () { openPlace(b.getAttribute('data-w-place-go')); };
    });
  }
  function enter(p) {
    if (p.tab) { try { setTab(p.tab); } catch (e) {} return; }
    var b = $(p.btn);
    if (b) { if (b.disabled) b.disabled = false; b.click(); }
  }

  /* back-to-world bar on the seasons inner panel + tab labels */
  function polish() {
    var tb = document.querySelector('#tabbar [data-tab="home"] .tl');
    if (tb && tb.textContent !== 'عالم Code7') tb.textContent = 'عالم Code7';
    var panel = $('panel-seasons');
    if (panel && !$('wSeasonsBack')) {
      var bar = document.createElement('div'); bar.className = 'w-backbar';
      bar.innerHTML = '<button class="back" id="wSeasonsBack" style="display:flex;align-items:center;gap:6px;background:rgba(24,14,4,.85);border:1.5px solid rgba(243,212,137,.7);color:#ffe9a8;border-radius:99px;padding:9px 16px;font-family:inherit;font-weight:900;font-size:14px;cursor:pointer">' + ic('back', 16) + 'رجوع لعالم Code7</button>';
      panel.insertBefore(bar, panel.firstChild);
      $('wSeasonsBack').onclick = function () { try { setTab('home'); } catch (e) {} };
    }
  }

  setInterval(function () { render(); polish(); var h=$('scr-home'),p=$('panel-home'); document.body.classList.toggle('w-home',!!(h&&p&&!h.classList.contains('hidden')&&!p.classList.contains('hidden'))); }, 900);
  document.addEventListener('DOMContentLoaded', function () { render(); polish(); });
  window.C7World = { render: render, openPlace: openPlace };
})();
