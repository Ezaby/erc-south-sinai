/* CODE 7 v67 — «عالم جوا عوالم» (Mohamed 2026-12-20)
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
    { id: 'sim',     icon: 'bolt',     name: 'مواقف سريعة',  city: 'رأس سدر',     x: 92,  y: 152, face: 'reema-approve.webp',  who: 'ريما',   art: 'assets/reema-approve.webp',  btn: 'btnSim' },
    { id: 'weekly',  icon: 'calendar', name: 'مهمة الأسبوع', city: 'نويبع',       x: 322, y: 212, face: 'weekly-approve.webp', who: 'متطوعة الأسبوع', art: 'assets/weekly-approve.webp', btn: 'btnWeekly' },
    { id: 'lab',     icon: 'flask',    name: 'مختبر المهارات', city: 'دهب',       x: 310, y: 348, face: 'hana-approve.webp',   who: 'هنا',    art: 'assets/cpr-scene.webp',      btn: 'btnLab' },
    { id: 'seasons', icon: 'clapper',  name: 'المواسم',      city: 'سانت كاترين', x: 208, y: 402, face: 'haneen-welcome.webp', who: 'القائدة حنين', art: 'assets/haneen-welcome.webp', tab: 'seasons' },
    { id: 'free',    icon: 'target',   name: 'التدريب الحر', city: 'الطور',       x: 138, y: 528, face: 'hassan-approve.webp', who: 'حسن',    art: 'assets/hassan-approve.webp', btn: 'btnFree' },
    { id: 'hq',      icon: 'building', name: 'مقر الفرع',    city: 'الطور',       x: 222, y: 548, face: 'logo.png',            who: 'الهلال الأحمر', art: 'assets/scenes/s1e6.webp', hq: true },
    { id: 'camp',    icon: 'tent',     name: 'قائد مخيم',    city: 'شرم الشيخ',   x: 262, y: 648, face: 'camp-map-day.webp',   who: 'مخيمك',  art: 'assets/camp-map-day.webp',   btn: 'btnCamp' }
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
      '#wMapWrap{position:absolute;left:50%;top:0;transform:translateX(-50%);width:min(100%,520px,calc(100dvh * .5556));aspect-ratio:400/720}',
      '#wMapWrap svg{display:block;width:100%;height:100%}',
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
      '.w-faces{display:flex;gap:10px;margin-top:16px}',
      '.w-faces figure{margin:0;text-align:center}',
      '.w-faces img{width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:top center;border:2.5px solid #f3d489;display:block}',
      '.w-faces figcaption{font-size:11.5px;font-weight:900;margin-top:4px;color:#ffe9a8}',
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
    var part = daypart();
    var sea = { day: ['#1a7bab', '#0d5a86', '#083a5e'], dawn: ['#4a7d9b', '#2c5878', '#173a54'], sunset: ['#7a5a86', '#4a3a63', '#2a2142'], night: ['#0d3355', '#07223e', '#031426'] }[part];
    var land = { day: ['#e8c98a', '#cfa45e', '#a87c3e'], dawn: ['#d9b57e', '#b98f52', '#8f6633'], sunset: ['#d9a06a', '#b07a44', '#7d5527'], night: ['#8a6f45', '#6b5433', '#4a3820'] }[part];
    var seed = 987654;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var LAND = 'M52,10 C110,26 190,42 268,58 C322,69 362,80 384,92 C372,140 358,196 348,252 C340,300 334,344 326,392 C318,442 306,500 294,556 C286,596 276,640 264,684 C252,664 232,640 210,612 C186,582 162,552 146,522 C128,488 112,446 100,402 C88,356 76,308 66,258 C56,206 46,150 40,96 C36,60 40,30 52,10 Z';
    var COAST = 'M384,92 C372,140 358,196 348,252 C340,300 334,344 326,392 C318,442 306,500 294,556 C286,596 276,640 264,684 C252,664 232,640 210,612 C186,582 162,552 146,522 C128,488 112,446 100,402 C88,356 76,308 66,258 C56,206 46,150 40,96 C36,60 40,30 52,10';
    var peaks = '';
    [{ x: 212, y: 392, rx: 72, ry: 62, n: 120 }, { x: 316, y: 330, rx: 26, ry: 150, n: 90 }, { x: 252, y: 560, rx: 52, ry: 58, n: 70 }, { x: 168, y: 210, rx: 66, ry: 96, n: 55 }].forEach(function (r) {
      for (var i = 0; i < r.n; i++) {
        var a = rnd() * 6.283, d = Math.sqrt(rnd());
        var x = r.x + Math.cos(a) * r.rx * d, y = r.y + Math.sin(a) * r.ry * d, s2 = 4 + rnd() * 9, h = s2 * (1 + rnd() * .8);
        peaks += '<path d="M' + (x - s2).toFixed(0) + ',' + (y + s2 * .55).toFixed(0) + ' L' + x.toFixed(0) + ',' + (y - h).toFixed(0) + ' L' + (x + s2).toFixed(0) + ',' + (y + s2 * .55).toFixed(0) + 'Z" fill="rgba(110,70,32,' + (.2 + rnd() * .28).toFixed(2) + ')"/>' +
          '<path d="M' + x.toFixed(0) + ',' + (y - h).toFixed(0) + ' L' + (x + s2).toFixed(0) + ',' + (y + s2 * .55).toFixed(0) + ' L' + x.toFixed(0) + ',' + (y + s2 * .55).toFixed(0) + 'Z" fill="rgba(70,42,16,.3)"/>';
      }
    });
    var patches = '', tones = ['rgba(150,104,50,', 'rgba(232,201,138,', 'rgba(120,80,40,', 'rgba(244,226,180,'];
    for (var i = 0; i < 70; i++) {
      var px = 50 + rnd() * 320, py = 16 + rnd() * 660;
      patches += '<ellipse cx="' + px.toFixed(0) + '" cy="' + py.toFixed(0) + '" rx="' + (20 + rnd() * 58).toFixed(0) + '" ry="' + (10 + rnd() * 30).toFixed(0) + '" fill="' + tones[i % 4] + (.09 + rnd() * .12).toFixed(2) + ')"/>';
    }
    var spark = '';
    for (var j = 0; j < 70; j++) spark += '<circle class="w-spark" style="animation-delay:' + (rnd() * 2.8).toFixed(1) + 's" cx="' + (rnd() * 400).toFixed(0) + '" cy="' + (rnd() * 720).toFixed(0) + '" r="' + (.9 + rnd() * 1.6).toFixed(1) + '" fill="rgba(200,238,255,.7)"/>';
    var reefs = '';
    [[356, 250], [340, 380], [322, 510], [300, 630], [238, 640], [168, 560], [112, 430], [76, 280], [52, 140]].forEach(function (p) {
      for (var k = 0; k < 7; k++) reefs += '<circle cx="' + (p[0] + (rnd() - .5) * 24).toFixed(0) + '" cy="' + (p[1] + (rnd() - .5) * 24).toFixed(0) + '" r="' + (1.5 + rnd() * 2.8).toFixed(1) + '" fill="rgba(64,205,196,' + (.25 + rnd() * .4).toFixed(2) + ')"/>';
    });
    var roads = [
      'M86,118 C104,190 122,280 132,380 C136,440 138,490 138,528',
      'M138,528 C176,574 224,620 262,648',
      'M138,528 C160,482 186,438 208,402',
      'M208,402 C246,386 282,366 310,348',
      'M310,348 C322,300 326,254 322,212',
      'M322,212 C292,272 252,344 214,398',
      'M262,648 C288,548 304,448 310,348',
      'M322,212 C344,176 362,140 378,108',
      'M86,118 C150,180 196,300 208,402'
    ].map(function (d) {
      return '<path d="' + d + '" fill="none" stroke="rgba(96,68,34,.5)" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(248,236,205,.92)" stroke-width="2.4" stroke-linecap="round"/>';
    }).join('');
    var wadis = ['M208,402 C176,378 152,420 140,500', 'M322,212 C286,276 246,348 216,396', 'M310,348 C272,330 240,338 218,368', 'M262,648 C250,590 252,540 264,492']
      .map(function (d) { return '<path d="' + d + '" fill="none" stroke="rgba(244,226,180,.5)" stroke-width="6" stroke-linecap="round"/>'; }).join('');
    var routeSegs = [
      ['free', 'M138,528 C128,420 104,250 86,118'],
      ['sim', 'M86,118 C150,180 196,300 208,402'],
      ['seasons', 'M208,402 C246,386 282,366 310,348'],
      ['lab', 'M310,348 C322,300 326,254 322,212'],
      ['weekly', 'M322,212 C326,300 318,420 300,530 C288,586 274,624 262,648']
    ].map(function (seg) {
      var done = st[seg[0]] === 'done';
      return '<path d="' + seg[1] + '" fill="none" stroke="rgba(40,20,4,.45)" stroke-width="' + (done ? 8 : 6) + '" stroke-linecap="round"/>' +
        '<path class="' + (done ? '' : 'w-route') + '" d="' + seg[1] + '" fill="none" stroke="' + (done ? '#e8b84b' : 'rgba(255,255,255,.92)') + '" stroke-width="' + (done ? 4.6 : 3.2) + '" stroke-linecap="round"/>';
    }).join('');
    var clouds = [[70, 60], [300, 130], [150, 300], [330, 470], [90, 620]].map(function (c, i) {
      return '<g class="w-cloud" style="animation-delay:-' + (i * 9) + 's" fill="rgba(255,255,255,' + (part === 'night' ? .1 : .34) + ')">' +
        '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="34" ry="10"/><ellipse cx="' + (c[0] + 22) + '" cy="' + (c[1] - 6) + '" rx="24" ry="9"/><ellipse cx="' + (c[0] - 24) + '" cy="' + (c[1] - 4) + '" rx="20" ry="8"/></g>';
    }).join('');
    var sky = part === 'night'
      ? '<circle cx="352" cy="52" r="17" fill="#f4ecd2"/><circle cx="345" cy="47" r="14" fill="' + sea[2] + '"/>'
      : '<circle cx="352" cy="52" r="19" fill="' + (part === 'day' ? '#ffd95e' : '#ff9a4d') + '" opacity=".95"/><circle cx="352" cy="52" r="30" fill="' + (part === 'day' ? '#ffd95e' : '#ff9a4d') + '" opacity=".22"/>';
    return '<svg viewBox="0 0 400 720" role="img" aria-label="عالم جنوب سيناء">' +
      '<defs><linearGradient id="wSea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + sea[0] + '"/><stop offset=".5" stop-color="' + sea[1] + '"/><stop offset="1" stop-color="' + sea[2] + '"/></linearGradient>' +
      '<linearGradient id="wLand" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="' + land[0] + '"/><stop offset=".5" stop-color="' + land[1] + '"/><stop offset="1" stop-color="' + land[2] + '"/></linearGradient>' +
      '<radialGradient id="wMass" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(110,62,28,.8)"/><stop offset="1" stop-color="rgba(110,62,28,0)"/></radialGradient>' +
      '<clipPath id="wClip"><path d="' + LAND + '"/></clipPath></defs>' +
      '<rect width="400" height="720" fill="url(#wSea)"/>' + spark + sky +
      '<path d="' + COAST + '" fill="none" stroke="rgba(46,170,190,.22)" stroke-width="38" stroke-linecap="round"/>' +
      '<path d="' + COAST + '" fill="none" stroke="rgba(80,215,210,.3)" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="' + LAND + '" fill="none" stroke="rgba(3,20,36,.5)" stroke-width="8" transform="translate(3,6)"/>' +
      '<path d="' + LAND + '" fill="url(#wLand)"/>' +
      '<g clip-path="url(#wClip)"><ellipse cx="212" cy="392" rx="118" ry="96" fill="url(#wMass)"/><ellipse cx="318" cy="340" rx="56" ry="190" fill="url(#wMass)"/><ellipse cx="252" cy="566" rx="88" ry="84" fill="url(#wMass)"/>' +
      patches + wadis + peaks + roads + '</g>' +
      '<path d="' + LAND + '" fill="none" stroke="#f0d49a" stroke-width="2.2" stroke-linejoin="round"/>' + reefs +
      '<text x="26" y="400" font-size="15" font-weight="900" fill="rgba(205,238,255,.92)" transform="rotate(-82 26 400)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="3" paint-order="stroke">خليج السويس</text>' +
      '<text x="382" y="420" font-size="14" font-weight="900" fill="rgba(205,238,255,.92)" transform="rotate(76 382 420)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="3" paint-order="stroke">خليج العقبة</text>' +
      '<text x="196" y="44" font-size="19" font-weight="900" fill="#fff6dc" text-anchor="middle" stroke="rgba(70,44,10,.7)" stroke-width="3.5" paint-order="stroke">جنوب سيناء</text>' +
      '<text x="208" y="330" font-size="11.5" font-weight="800" fill="#fff2d2" text-anchor="middle" stroke="rgba(70,44,10,.65)" stroke-width="2.5" paint-order="stroke">جبال سانت كاترين</text>' +
      '<circle cx="112" cy="252" r="4.4" fill="#fff7e0" stroke="#7a5a16" stroke-width="1.8"/><text x="102" y="256" font-size="12.5" font-weight="800" fill="#fff" text-anchor="end" stroke="rgba(60,38,10,.7)" stroke-width="3" paint-order="stroke">أبو زنيمة</text>' +
      '<circle cx="366" cy="104" r="4.4" fill="#fff7e0" stroke="#7a5a16" stroke-width="1.8"/><text x="356" y="100" font-size="12.5" font-weight="800" fill="#fff" text-anchor="end" stroke="rgba(60,38,10,.7)" stroke-width="3" paint-order="stroke">طابا</text>' +
      routeSegs + clouds + '</svg>';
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
        '<span class="disc"><img src="assets/' + p.face + '" alt="" loading="lazy" onerror="this.remove()"></span>' +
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
    o.innerHTML = '<div class="box"><h3>عالمك في جنوب سيناء</h3>' +
      'كل مكان على الخريطة عالم لوحده، ووش المتطوع المسؤول عليه.<br>' +
      'المكان النابض بالأحمر هو محطتك الجاية، والذهبي خلصته، والمقفل بيفتح لما تخلص اللي قبله.<br>' +
      'مقر الفرع في الطور فيه غرفة العمليات والشهادات واللعب الجماعي.<br>' +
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
        [['gharam-approve.webp', 'غرام · ٢'], ['nour-approve.webp', 'نور · ٣'], ['rahma-approve.webp', 'رحمة · ٤']]
          .map(function (f) { return '<figure><img src="assets/' + f[0] + '" alt="' + f[1] + '"><figcaption>' + f[1] + '</figcaption></figure>'; }).join('') + '</div>';
    }
    var body;
    if (p.hq) {
      body = '<div class="w-grid">' +
        [['satellite', 'غرفة العمليات والشهادات', 'btnOps'], ['hand', 'لعب جماعي تعاوني', 'btnCoop'],
         ['map', 'وضع المناوبة', 'btnShift'], ['gamepad', 'ألعاب تدريب سريعة', 'btnGames'],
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
      '<div class="in"><button class="back" id="wBack">' + ic('back', 16) + 'العالم</button><div class="sp"></div>' +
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
    if (tb && tb.textContent !== 'العالم') tb.textContent = 'العالم';
    var panel = $('panel-seasons');
    if (panel && !$('wSeasonsBack')) {
      var bar = document.createElement('div'); bar.className = 'w-backbar';
      bar.innerHTML = '<button class="back" id="wSeasonsBack" style="display:flex;align-items:center;gap:6px;background:rgba(24,14,4,.85);border:1.5px solid rgba(243,212,137,.7);color:#ffe9a8;border-radius:99px;padding:9px 16px;font-family:inherit;font-weight:900;font-size:14px;cursor:pointer">' + ic('back', 16) + 'العالم — سانت كاترين</button>';
      panel.insertBefore(bar, panel.firstChild);
      $('wSeasonsBack').onclick = function () { try { setTab('home'); } catch (e) {} };
    }
  }

  setInterval(function () { render(); polish(); var h=$('scr-home'),p=$('panel-home'); document.body.classList.toggle('w-home',!!(h&&p&&!h.classList.contains('hidden')&&!p.classList.contains('hidden'))); }, 900);
  document.addEventListener('DOMContentLoaded', function () { render(); polish(); });
  window.C7World = { render: render, openPlace: openPlace };
})();
