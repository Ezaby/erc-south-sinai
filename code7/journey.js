/* CODE 7 — رحلة المتطوع (journey layer, Mohamed 2026-12-17 «نفذ»)
   Module: journey.js — self-contained IIFE, same pattern as weekly.js/campsim.js.
   Screen: scr-journey (injected). Home card injected into panel-home.
   The six sections become stations on one South Sinai map, opening in order:
   تدريب حر (الطور) ← مواقف سريعة (رأس سدر) ← مواسم (سانت كاترين) ←
   مختبر مهارات (دهب) ← مهمة أسبوعية (نويبع) ← قائد مخيم (شرم الشيخ).
   One volunteer profile: rank (existing RANK_STEPS), points, station badges.
   Cross-feed: a finished lab skill is flagged inside matching season
   decisions; camp points already flow through c7Award into the rank.
   Grandfather rule: whatever a player already achieved stays open forever —
   achievement is read from the sections' own stores, never re-locked.
   Visitors / owner / leader are never gated. Registration stays frozen.
   No AI voice; Haneen accompanies as a small seal, her voice untouched. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ar = function (n) { return (typeof AR === 'function') ? AR(n) : String(n); };
  var escJ = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function uid() { try { return (typeof ME !== 'undefined' && ME) ? ME.userId : ''; } catch (e) { return ''; } }
  /* v59 drawn icons (SVG paths, currentColor) — no emoji on main surfaces */
  var JR_ICONS = {
    target: 'M12 21 a9 9 0 1 0 0-18 9 9 0 0 0 0 18 Z M12 16.5 a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9 Z M12 12.8 a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6 Z',
    bolt: 'M13 2.5 L5 13.5 h5 L9.5 21.5 L19 10 h-5.5 Z',
    clapper: 'M3.5 9.5 h17 V20 h-17 Z M3.5 9.5 L5 4 h15.5 L19 9.5 M8 4.2 L10 9.5 M13 4.2 L15 9.5',
    flask: 'M10 3 h4 M10.8 3 v5.2 L5.6 18 a2.2 2.2 0 0 0 2 3.2 h8.8 a2.2 2.2 0 0 0 2-3.2 L13.2 8.2 V3 M7.8 14.5 h8.4',
    calendar: 'M4 6 h16 v14 H4 Z M4 10.5 h16 M8 3.5 V7 M16 3.5 V7',
    tent: 'M12 4 L22 20 H2 Z M12 12 L16.5 20 H7.5 Z',
    heart: 'M12 20 C6 16 3 12.6 3 9.2 A4.6 4.6 0 0 1 12 6.4 a4.6 4.6 0 0 1 9 2.8 C21 12.6 18 16 12 20 Z',
    drop: 'M12 3 C12 3 5.5 11 5.5 15.5 a6.5 6.5 0 0 0 13 0 C18.5 11 12 3 12 3 Z',
    shield: 'M12 3 L20 6 v6 c0 4.8-3.4 7.8-8 9 c-4.6-1.2-8-4.2-8-9 V6 Z M8.8 12 l2.2 2.2 4.2-4.4',
    lock: 'M6 11 h12 v9 H6 Z M9 11 V8 a3 3 0 0 1 6 0 v3 M12 14.5 v2',
    medal: 'M12 15.5 a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11 Z M8.8 14.8 L7 21 l5-2.6 L17 21 l-1.8-6.2',
    trophy: 'M7 4 h10 v5 a5 5 0 0 1-10 0 Z M7 5.5 H4 a3.5 3.5 0 0 0 3.6 5 M17 5.5 h3 a3.5 3.5 0 0 1-3.6 5 M12 14 v3.5 M8.5 20.5 h7 M10 17.5 h4 l.6 3 H9.4 Z',
    map: 'M9 4 L3 6 v14 l6-2 6 2 6-2 V4 l-6 2 Z M9 4 v14 M15 6 v14',
    star: 'M12 3.5 l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8 Z',
    play: 'M7 4.5 L19 12 L7 19.5 Z'
  };
  function jic(name) {
    return '<span class="jr-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (JR_ICONS[name] || JR_ICONS.map) + '"/></svg></span>';
  }
  /* station glyph drawn inside the map pin circle */
  function jGlyph(name, x, y) {
    return '<g transform="translate(' + (x - 9) + ',' + (y - 9) + ') scale(0.75)" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' + (JR_ICONS[name] || JR_ICONS.map) + '"/></g>';
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function ready() {
    try {
      return typeof ME !== 'undefined' && ME && typeof P !== 'undefined' && P &&
        typeof DATA !== 'undefined' && DATA.seasons && DATA.seasons.length > 0;
    } catch (e) { return false; }
  }
  function ungated() {
    try {
      if (ME && ME.type === 'visitor') return true;
      if (typeof isOwner === 'function' && isOwner()) return true;
      if (typeof isLeader === 'function' && isLeader()) return true;
    } catch (e) {}
    return false;
  }

  /* ---------- stations ---------- */
  var ST = [
    { id: 'free',    icon: 'target', name: 'التدريب الحر',    city: 'الطور',        x: 196, y: 339, lx: 148, ly: 334, la: 'middle', face: 'hassan-approve.webp',  who: 'حسن — متطوع التدريب الحر',
      desc: 'الأساس قبل الميدان: مواقف سريعة من بنك التدريب مع حسن، والغلط هنا للتعلم بس.',
      goal: 'أكمل جولة تدريب حر واحدة', badge: 'أساس ثابت' },
    { id: 'sim',     icon: 'bolt', name: 'مواقف سريعة',     city: 'رأس سدر',      x: 68, y: 70, lx: 126, ly: 54, la: 'middle', face: 'reema-approve.webp',   who: 'ريما — متطوعة المواقف السريعة',
      desc: 'قرار تحت ضغط الوقت مع ريما — ١٤ موقفًا ورد فعل سريع، وسطر ذهبي في الآخر.',
      goal: 'أكمل جولة مواقف سريعة', badge: 'رد فعل سريع' },
    { id: 'seasons', icon: 'clapper', name: 'المواسم',         city: 'سانت كاترين',  x: 249, y: 274, lx: 249, ly: 316, la: 'middle', face: 'haneen-welcome.webp',  who: 'القائدة حنين — قائدة المهمة',
      desc: 'مهمات حقيقية متدرجة في حلقات ومواسم، وكل قرار له تبعة باينة في المشهد.',
      goal: 'أكمل الموسم الأول', badge: 'رجل ميدان' },
    { id: 'lab',     icon: 'flask', name: 'مختبر المهارات',  city: 'دهب',          x: 322, y: 284, lx: 292, ly: 256, la: 'middle', face: 'weekly-approve.webp',  who: 'متطوعة المهمة الأسبوعية',
      desc: 'تخصصات بإيدك: إنعاش قلبي، وقف نزيف، سلامة ووصول آمن — وكل مهارة تخلصها بتتميز في قرارات المواسم.',
      goal: 'اخلص مهارة واحدة في المختبر', badge: 'إيد متخصصة' },
    { id: 'weekly',  icon: 'calendar', name: 'مهمة الأسبوع',    city: 'نويبع',        x: 343, y: 178, lx: 298, ly: 162, la: 'middle', face: 'weekly-approve.webp',  who: 'متطوعة المهمة الأسبوعية',
      desc: 'شغل الفرع الجاري: سيناريو جديد كل أسبوع من واقعة حقيقية موثقة، وبترد عليك بصوتها.',
      goal: 'أكمل مهمة أسبوع واحدة', badge: 'ابن الفرع' },
    { id: 'camp',    icon: 'tent', name: 'قائد مخيم',       city: 'شرم الشيخ',    x: 297, y: 402, lx: 250, ly: 390, la: 'middle', face: 'camp-map-day.webp',    who: 'قمة الرحلة — قائد فريق',
      desc: 'قمة الهرم: انت قائد مخيم إيواء، تبني وترقي وتدير موارد وناس على قواعد سفير، ونتيجتك بترفع رتبتك.',
      goal: 'أكمل إدارة مخيم واحدة', badge: 'قائد مخيم' }
  ];
  var CITIES = [ // non-station towns on the branch map (real positions)
    { n: 'أبو زنيمة', x: 124, y: 174 }, { n: 'أبو رديس', x: 136, y: 206 }, { n: 'طابا', x: 374, y: 94 }
  ];
  var SKILLS = [
    { id: 'cpr',   icon: 'heart', name: 'الإنعاش القلبي',   re: /إنعاش|ضغطات الصدر|فاقد الوعي|مش بيتنفس|لا يتنفس|توقف القلب/ },
    { id: 'bleed', icon: 'drop', name: 'وقف النزيف',       re: /نزيف|بينزف|نازف|الدم بي/ },
    { id: 'safe',  icon: 'shield', name: 'الوصول الآمن',     re: /كمين|توزيع المساعدات|قافلة|نقطة تفتيش|حاجز/ }
  ];

  /* ---------- achievement: read from each section's own store ---------- */
  function labStore() { return lsGet('code7-lab-' + uid()) || {}; }
  function achieved() {
    var a = { free: false, sim: false, seasons: false, lab: false, weekly: false, camp: false };
    try {
      var s1 = (typeof seasonDone === 'function') && DATA.seasons.length && seasonDone(1);
      a.free = !!s1 || (P.free_points || 0) > 0;
      var sb = lsGet('code7-sim-best') || {};
      a.sim = Object.keys(sb).length > 0;
      a.seasons = !!s1;
      var L = labStore();
      a.lab = (L.cpr || 0) >= 1 || (L.bleed || 0) >= 1 || (L.safe || 0) >= 1;
      a.weekly = !!lsGet('code7-weekly-' + uid());
      var camp = lsGet('code7-camp-' + uid()) || {};
      a.camp = (camp.best || 0) > 0;
    } catch (e) {}
    return a;
  }
  function skillsDone() {
    var L = labStore();
    return SKILLS.filter(function (s) { return (L[s.id] || 0) >= 1; });
  }
  /* entered-before detection: an old player mid-section is never re-locked,
     even if the station goal (e.g. season 1) is not finished yet */
  function entered() {
    var e = { free: false, sim: false, seasons: false, lab: false, weekly: false, camp: false };
    try {
      e.free = (P.free_points || 0) > 0;
      e.sim = Object.keys(lsGet('code7-sim-best') || {}).length > 0;
      e.seasons = Object.keys(P.episodes || {}).length > 0;
      var L = labStore();
      e.lab = (L.cpr || 0) > 0 || (L.bleed || 0) > 0 || (L.safe || 0) > 0 || (L.myth || 0) > 0 || Object.keys(L.seq || {}).length > 0;
      e.weekly = !!lsGet('code7-weekly-' + uid());
      e.camp = !!lsGet('code7-camp-' + uid());
    } catch (err) {}
    return e;
  }
  /* state per station: done | open | locked — achieved/entered never re-locked */
  function states() {
    var a = achieved(), en = entered(), out = {}, free2 = ungated();
    ST.forEach(function (s, i) {
      if (a[s.id]) out[s.id] = 'done';
      else if (free2 || i === 0 || a[ST[i - 1].id] || en[s.id]) out[s.id] = 'open';
      else out[s.id] = 'locked';
    });
    return { a: a, st: out };
  }
  function nextStation(st) {
    for (var i = 0; i < ST.length; i++) if (st[ST[i].id] !== 'done') return ST[i];
    return null;
  }

  /* ---------- journey store (baseline, awards, rank watch) ---------- */
  var store = null;
  function storeKey() { return 'code7-journey-' + uid(); }
  function loadStore() {
    store = lsGet(storeKey());
    if (!store) {
      var a = achieved();
      store = { seen: a, awarded: {}, rankLevel: rankLevel() };
      saveStore();
    }
    return store;
  }
  function saveStore() { try { localStorage.setItem(storeKey(), JSON.stringify(store)); } catch (e) {} }
  function rankLevel() {
    try { return rankInfo(totalPoints()).level; } catch (e) { return 0; }
  }

  /* ---------- CSS ---------- */
  function css() {
    if ($('journeyCss')) return;
    var st = document.createElement('style'); st.id = 'journeyCss';
    st.textContent = [
      '.jr-card{position:relative;border:2px solid #4a232c;border-radius:22px;overflow:hidden;margin:14px 0 4px;background:linear-gradient(200deg,#1d1016,#101014 72%);box-shadow:0 12px 28px rgba(0,0,0,.45)}',
      '.jr-card .jr-head{display:flex;align-items:center;gap:10px;padding:13px 15px 4px}',
      '.jr-card .jr-head b{font-size:19px;font-weight:900}',
      '.jr-card .jr-head .jr-prog{margin-inline-start:auto;font-weight:900;color:var(--gold);font-size:14px}',
      '.jr-card .jr-next{padding:0 15px 6px;color:#e8e8ee;font-size:14px;font-weight:700;line-height:1.8}',
      '.jr-map{display:block;width:100%;height:auto}',
      '.jr-open{margin:4px 15px 15px;width:calc(100% - 30px)}',
      '.jr-st{cursor:pointer}',
      '.jr-st .halo{fill:none;stroke:#ff3548;stroke-width:2.5;opacity:.9}',
      '.jr-st.cur .halo{animation:jrPulse 1.6s ease-in-out infinite}',
      '@keyframes jrPulse{0%,100%{r:19;opacity:.95}50%{r:25;opacity:.25}}',
      '@media (prefers-reduced-motion: reduce){.jr-st.cur .halo{animation:none}}',
      '.jr-prof{display:flex;gap:12px;align-items:center;background:linear-gradient(200deg,#241016,#121215 70%);border:1px solid #4a232c;border-radius:20px;padding:14px;margin:0 0 12px}',
      '.jr-prof .ava{width:58px;height:58px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#fff;background:radial-gradient(circle at 35% 30%,#ff3548,#a50d21 72%);border:3px solid var(--gold);box-shadow:0 6px 18px rgba(232,17,45,.45)}',
      '.jr-prof .nm{font-size:18px;font-weight:900;line-height:1.4}',
      '.jr-prof .rk{color:var(--gold);font-weight:900;font-size:14.5px}',
      '.jr-prof .pts{color:#d8d8e2;font-size:13.5px;font-weight:700;line-height:1.8}',
      '.jr-bar{height:9px;border-radius:99px;background:rgba(255,255,255,.13);overflow:hidden;margin-top:7px}',
      '.jr-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--red-dark),#ff3548,var(--gold));transition:width .6s ease}',
      '.jr-badges{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}',
      '.jr-badge{flex:1 1 27%;text-align:center;border:1.5px solid #33333d;border-radius:16px;padding:10px 4px;background:#141419;filter:grayscale(1);opacity:.45}',
      '.jr-badge.on{filter:none;opacity:1;border-color:var(--gold);background:radial-gradient(120% 130% at 50% 0%,#3a2a08,#171204 75%);box-shadow:0 6px 16px rgba(217,164,65,.28)}',
      '.jr-badge .bi{font-size:24px;display:block}',
      '.jr-badge .bn{font-size:12px;font-weight:900;line-height:1.6}',
      '.jr-sheet{background:linear-gradient(200deg,#1d1016,#121215 72%);border:2px solid #4a232c;border-radius:22px;padding:16px;margin:12px 0;box-shadow:0 14px 34px rgba(0,0,0,.5)}',
      '.jr-sheet .row{display:flex;gap:12px;align-items:center}',
      '.jr-sheet img.face{width:74px;height:96px;object-fit:cover;object-position:top center;border-radius:14px;border:2px solid var(--red);flex:none}',
      '.jr-sheet h3{margin:0;font-size:21px;font-weight:900;line-height:1.5}',
      '.jr-sheet .who{color:#ffb3bc;font-weight:800;font-size:13.5px}',
      '.jr-sheet p{line-height:1.95;font-size:15px;margin:10px 0 0}',
      '.jr-chip{display:inline-block;border:1.5px solid rgba(255,255,255,.35);border-radius:99px;padding:3px 12px;font-size:12.5px;font-weight:800;margin-top:8px}',
      '.jr-chip.done{border-color:var(--gold);color:var(--gold)}',
      '.jr-chip.lock{border-color:#55555f;color:#b9b9c6}',
      '.jr-skill{display:flex;align-items:center;gap:8px;background:linear-gradient(90deg,rgba(217,164,65,.22),rgba(217,164,65,.05));border:1.5px solid var(--gold);border-radius:14px;padding:9px 13px;margin:10px 0;font-weight:900;font-size:14.5px;color:#ffe9b0}',
      '.jr-toast{position:fixed;inset-inline:16px;bottom:96px;z-index:90;background:linear-gradient(200deg,#2a0a12,#141014);border:2px solid var(--gold);border-radius:18px;padding:14px 16px;font-weight:900;font-size:16px;line-height:1.8;box-shadow:0 18px 44px rgba(0,0,0,.6);text-align:center}',
      '.jr-rankup{position:fixed;inset:0;z-index:95;background:rgba(5,5,8,.82);display:flex;align-items:center;justify-content:center;padding:20px}',
      '.jr-rankup .box{position:relative;max-width:400px;width:100%;text-align:center;background:radial-gradient(120% 110% at 50% 0%,#3a2a08,#141014 68%);border:2px solid var(--gold);border-radius:26px;padding:26px 20px 20px;box-shadow:0 24px 60px rgba(0,0,0,.7)}',
      '.jr-rankup .stars{font-size:44px;color:var(--gold);letter-spacing:6px;text-shadow:0 0 24px rgba(217,164,65,.8)}',
      '.jr-rankup h3{margin:6px 0 0;font-size:25px;font-weight:900}',
      '.jr-rankup p{line-height:1.95;font-size:15.5px}',
      '.jr-rankup .seal{position:absolute;top:14px;inset-inline-end:14px;width:46px;height:58px;object-fit:cover;object-position:top center;border-radius:10px;border:2px solid rgba(255,110,125,.7)}',
      /* v59: journey screen must always show its content; drawn icons */
      '#scr-journey{padding-bottom:calc(118px + env(safe-area-inset-bottom))}',
      '#journeyBody{width:100%;max-width:520px;margin:0 auto}',
      '.jr-ic{display:inline-flex;vertical-align:-3px;line-height:0}.jr-ic svg{width:18px;height:18px}',
      '.jr-badge .bi .jr-ic svg{width:26px;height:26px}.jr-head .jr-ic svg{width:21px;height:21px}',
      '.jr-sheet h3 .jr-ic svg{width:21px;height:21px}.menu-grid .mi .jr-ic svg{width:23px;height:23px}',
      '.jr-empty{border:1.5px solid var(--gold-line,#d8ad55);border-radius:20px;padding:22px 18px;text-align:center;line-height:2;font-weight:800;background:linear-gradient(180deg,rgba(43,29,12,.96),rgba(26,18,8,.97));color:#f5ead2}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- South Sinai map: realistic terrain, drawn SVG (no tiles) ----------
     City positions projected from real lat/lon (lon 32.3–35.0, lat 27.6–29.9).
     Coast, gulfs, Catherine massif, wadis and inter-city roads follow the
     real geography approximately; journey route + station states overlay. */
  var mapSeq = 0;
  function mapSvg(st, big) {
    var u = 'jr' + (++mapSeq);
    var seed = 1234567;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    /* land outline: north border, Aqaba coast, Ras Mohammed tip, Suez coast */
    var LAND = 'M37,8 C80,18 120,30 160,40 C220,52 300,64 352,76 C370,80 382,84 386,88 ' +
      'C378,112 366,140 356,166 C350,182 346,196 342,216 C336,244 331,266 327,288 ' +
      'C322,318 314,352 306,384 C301,404 293,428 284,445 C278,436 268,428 254,414 ' +
      'C238,398 220,380 206,362 C198,352 192,344 188,336 C178,316 166,292 156,268 ' +
      'C146,244 136,222 128,202 C121,184 116,168 108,150 C96,124 82,98 66,72 ' +
      'C54,52 44,28 37,8 Z';
    var COAST = 'M386,88 C378,112 366,140 356,166 C350,182 346,196 342,216 C336,244 331,266 327,288 ' +
      'C322,318 314,352 306,384 C301,404 293,428 284,445 C278,436 268,428 254,414 ' +
      'C238,398 220,380 206,362 C198,352 192,344 188,336 C178,316 166,292 156,268 ' +
      'C146,244 136,222 128,202 C121,184 116,168 108,150 C96,124 82,98 66,72 C54,52 44,28 37,8';
    /* roads between the eight cities (approximate real alignments) */
    var ROADS = [
      'M68,70 C88,108 110,142 124,174 C132,196 142,232 154,264 C168,300 184,324 196,339',          // Ras Sedr -> El Tor (west coast)
      'M196,339 C216,366 244,394 272,420 C282,430 290,416 297,402',                                  // El Tor -> Sharm
      'M196,339 C200,306 198,272 205,245 C220,252 236,263 249,274',                                  // El Tor -> Catherine (Wadi Feiran)
      'M249,274 C276,282 300,284 322,284',                                                           // Catherine -> Dahab
      'M322,284 C334,248 340,214 343,178',                                                           // Dahab -> Nuweiba
      'M343,178 C318,204 290,240 260,266 C256,270 252,272 249,274',                                  // Nuweiba -> Catherine (Wadi Watir)
      'M297,402 C308,362 316,322 322,284',                                                           // Sharm -> Dahab (Aqaba coast)
      'M343,178 C360,150 372,120 380,96'                                                             // Nuweiba -> Taba
    ];
    var roads = ROADS.map(function (d) {
      return '<path d="' + d + '" fill="none" stroke="rgba(96,68,34,.55)" stroke-width="3.8" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(243,229,195,.9)" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="#c39a4a" stroke-width=".9" stroke-dasharray="5 5" stroke-linecap="round"/>';
    }).join('');
    /* wadis: pale branching valleys */
    var WADIS = [
      'M249,274 C226,258 210,250 205,245 C200,272 198,306 192,332',   // Feiran
      'M343,178 C316,202 288,238 262,264',                            // Watir
      'M322,284 C300,272 282,266 266,268',                            // Dahab
      'M297,402 C288,372 282,344 284,318',                            // Kid
      'M136,206 C160,196 184,190 206,192',                            // Isla
      'M68,70 C96,84 124,96 150,104',                                 // Sidr
      'M124,174 C150,162 176,154 200,152'                             // Baaba
    ];
    var wadis = WADIS.map(function (d) {
      return '<path d="' + d + '" fill="none" stroke="rgba(240,220,170,.5)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="rgba(140,104,52,.45)" stroke-width="1.4" stroke-linecap="round"/>';
    }).join('');
    /* mountain glyphs scattered in the real ranges */
    var ranges = [
      { x: 249, y: 268, rx: 64, ry: 46, n: 110 },   // Catherine massif
      { x: 318, y: 246, rx: 24, ry: 98, n: 85 },   // Aqaba coastal range
      { x: 258, y: 374, rx: 46, ry: 40, n: 65 },   // southern mountains
      { x: 176, y: 142, rx: 58, ry: 72, n: 45 },   // central plateau hills
      { x: 150, y: 292, rx: 30, ry: 44, n: 32 }    // western hills
    ];
    var peaks = '';
    ranges.forEach(function (r) {
      for (var i = 0; i < r.n; i++) {
        var a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
        var x = r.x + Math.cos(a) * r.rx * d, y = r.y + Math.sin(a) * r.ry * d;
        var s2 = 3.5 + rnd() * 7, h = s2 * (0.9 + rnd() * 0.7);
        peaks += '<path d="M' + (x - s2).toFixed(1) + ',' + (y + s2 * 0.55).toFixed(1) + ' L' + x.toFixed(1) + ',' + (y - h).toFixed(1) +
          ' L' + (x + s2).toFixed(1) + ',' + (y + s2 * 0.55).toFixed(1) + ' Z" fill="rgba(122,80,38,' + (0.22 + rnd() * 0.25).toFixed(2) + ')"/>' +
          '<path d="M' + x.toFixed(1) + ',' + (y - h).toFixed(1) + ' L' + (x + s2).toFixed(1) + ',' + (y + s2 * 0.55).toFixed(1) +
          ' L' + x.toFixed(1) + ',' + (y + s2 * 0.55).toFixed(1) + ' Z" fill="rgba(84,52,22,.28)"/>';
      }
    });
    /* mottled terrain tones (plateau, hamada, salt flats) */
    var patches = '';
    var tones = ['rgba(150,104,50,', 'rgba(226,192,128,', 'rgba(120,80,40,', 'rgba(240,222,175,', 'rgba(168,116,60,'];
    for (var pi = 0; pi < 80; pi++) {
      var px = 40 + rnd() * 340, py = 10 + rnd() * 430;
      patches += '<ellipse cx="' + px.toFixed(0) + '" cy="' + py.toFixed(0) + '" rx="' + (18 + rnd() * 55).toFixed(0) +
        '" ry="' + (9 + rnd() * 26).toFixed(0) + '" transform="rotate(' + (rnd() * 70 - 35).toFixed(0) + ' ' + px.toFixed(0) + ' ' + py.toFixed(0) +
        ')" fill="' + tones[pi % tones.length] + (0.1 + rnd() * 0.13).toFixed(2) + ')"/>';
    }
    /* contour rings around the high massif */
    var contours = [86, 68, 50, 34, 20].map(function (r, i) {
      return '<ellipse cx="249" cy="268" rx="' + r + '" ry="' + (r * 0.72).toFixed(0) + '" fill="none" stroke="rgba(110,72,30,' +
        (0.16 + i * 0.07).toFixed(2) + ')" stroke-width="1.3"/>';
    }).join('');
    /* sea sparkle + coral reefs along the coasts */
    var sparkle = '';
    for (var i2 = 0; i2 < 90; i2++) {
      sparkle += '<circle cx="' + (rnd() * 400).toFixed(0) + '" cy="' + (rnd() * 470).toFixed(0) + '" r="' +
        (0.8 + rnd() * 1.5).toFixed(1) + '" fill="rgba(190,230,255,' + (0.06 + rnd() * 0.14).toFixed(2) + ')"/>';
    }
    var reefPts = [[352,196],[340,246],[334,300],[318,356],[308,408],[292,438],[262,430],[210,378],[182,348],[140,238],[118,190],[92,118],[64,64]];
    var reefs = reefPts.map(function (p) {
      var o = '';
      for (var j = 0; j < 7; j++) o += '<circle cx="' + (p[0] + (rnd() - 0.5) * 22).toFixed(0) + '" cy="' + (p[1] + (rnd() - 0.5) * 22).toFixed(0) +
        '" r="' + (1.4 + rnd() * 2.6).toFixed(1) + '" fill="rgba(64,205,196,' + (0.25 + rnd() * 0.4).toFixed(2) + ')"/>';
      return o;
    }).join('');
    /* journey route: follows the roads between stations */
    var ROUTE = [
      'M196,339 C184,324 168,300 154,264 C142,232 132,196 124,174 C110,142 88,108 68,70',
      'M68,70 C120,104 178,168 220,232 C234,254 243,266 249,274',
      'M249,274 C276,282 300,284 322,284',
      'M322,284 C334,248 340,214 343,178',
      'M343,178 C340,214 334,248 322,284 C316,322 308,362 297,402'
    ];
    var segs = ROUTE.map(function (d, i) {
      var doneSeg = st[ST[i].id] === 'done';
      return '<path d="' + d + '" fill="none" stroke="rgba(40,20,4,.45)" stroke-width="' + (doneSeg ? 7 : 5) + '" stroke-linecap="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + (doneSeg ? '#e8b84b' : 'rgba(255,255,255,.85)') + '" stroke-width="' +
        (doneSeg ? 4 : 2.6) + '" stroke-dasharray="' + (doneSeg ? '0' : '2 8') + '" stroke-linecap="round"/>';
    }).join('');
    var cityDots = CITIES.map(function (c) {
      var anch = c.x > 300 ? 'end' : 'end', lx = c.x - 9;
      return '<circle cx="' + c.x + '" cy="' + c.y + '" r="4.2" fill="#fff7e0" stroke="#7a5a16" stroke-width="1.8"/>' +
        '<text x="' + lx + '" y="' + (c.y + 4) + '" font-size="13" font-weight="800" fill="#fff" text-anchor="' + anch +
        '" stroke="rgba(60,38,10,.7)" stroke-width="3" paint-order="stroke">' + c.n + '</text>';
    }).join('');
    var nx = nextStation(st);
    var marks = ST.map(function (s, idx) {
      var state = st[s.id], cur = nx && nx.id === s.id;
      var fill = state === 'done' ? 'url(#' + u + 'Gold)' : state === 'open' ? 'url(#' + u + 'Red)' : '#3a3a42';
      var ring = state === 'done' ? '#ffe9a8' : state === 'open' ? '#ffd3da' : '#6a6a76';
      var glyph = state === 'done'
        ? '<text x="' + s.x + '" y="' + (s.y + 7) + '" font-size="17" font-weight="900" fill="#fff" text-anchor="middle">✓</text>'
        : jGlyph(state === 'locked' ? 'lock' : s.icon, s.x, s.y);
      return '<g class="jr-st' + (cur ? ' cur' : '') + '" data-jr-st="' + s.id + '" role="button" aria-label="' + escJ(s.name) + '">' +
        (cur ? '<circle class="halo" cx="' + s.x + '" cy="' + s.y + '" r="18"/>' : '') +
        '<ellipse cx="' + s.x + '" cy="' + (s.y + 15) + '" rx="13" ry="4.5" fill="rgba(30,16,2,.4)"/>' +
        '<circle cx="' + s.x + '" cy="' + s.y + '" r="16.5" fill="' + fill + '" stroke="' + ring + '" stroke-width="3"/>' +
        '<ellipse cx="' + (s.x - 6) + '" cy="' + (s.y - 8) + '" rx="8" ry="5" fill="rgba(255,255,255,.35)"/>' +
        glyph +
        '<circle cx="' + (s.x + 13) + '" cy="' + (s.y - 13) + '" r="8" fill="#fff7e0" stroke="#7a5a16" stroke-width="1.6"/>' +
        '<text x="' + (s.x + 13) + '" y="' + (s.y - 9) + '" font-size="11" font-weight="900" fill="#5a3c08" text-anchor="middle">' + ar(idx + 1) + '</text>' +
        '<text x="' + s.lx + '" y="' + s.ly + '" font-size="14.5" font-weight="900" fill="#fff" text-anchor="' + s.la +
        '" stroke="rgba(50,30,6,.75)" stroke-width="3.5" paint-order="stroke">' + s.city + '</text>' +
        '<text x="' + s.lx + '" y="' + (s.ly + 16) + '" font-size="11.5" font-weight="800" fill="#ffe9a8" text-anchor="' + s.la +
        '" stroke="rgba(50,30,6,.75)" stroke-width="3" paint-order="stroke">' + s.name + '</text></g>';
    }).join('');
    return '<svg class="jr-map" viewBox="0 0 400 470" role="img" aria-label="خريطة رحلة المتطوع في جنوب سيناء">' +
      '<defs>' +
      '<linearGradient id="' + u + 'Sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14608e"/><stop offset=".45" stop-color="#0d4470"/><stop offset="1" stop-color="#072a4a"/></linearGradient>' +
      '<linearGradient id="' + u + 'Land" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e3c07e"/><stop offset=".45" stop-color="#c99e58"/><stop offset=".78" stop-color="#b08244"/><stop offset="1" stop-color="#8f6633"/></linearGradient>' +
      '<radialGradient id="' + u + 'Massif" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(110,62,28,.85)"/><stop offset=".6" stop-color="rgba(140,90,42,.4)"/><stop offset="1" stop-color="rgba(140,90,42,0)"/></radialGradient>' +
      '<radialGradient id="' + u + 'Plain" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(244,222,168,.65)"/><stop offset="1" stop-color="rgba(244,222,168,0)"/></radialGradient>' +
      '<radialGradient id="' + u + 'Red" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#ff5a6e"/><stop offset="1" stop-color="#a50d21"/></radialGradient>' +
      '<radialGradient id="' + u + 'Gold" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#f4d98c"/><stop offset="1" stop-color="#b9821e"/></radialGradient>' +
      '<radialGradient id="' + u + 'Vin" cx=".5" cy=".42" r=".85"><stop offset=".62" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(4,16,28,.42)"/></radialGradient>' +
      '<clipPath id="' + u + 'Clip"><path d="' + LAND + '"/></clipPath>' +
      '<filter id="' + u + 'Grain"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="7" stitchTiles="stitch"/>' +
      '<feColorMatrix type="matrix" values="0 0 0 0 .32  0 0 0 0 .2  0 0 0 0 .07  0 0 0 .6 0"/></filter>' +
      '</defs>' +
      '<rect width="400" height="470" fill="url(#' + u + 'Sea)"/>' + sparkle +
      /* shallow turquoise shelf + drop shadow along the coast */
      '<path d="' + COAST + '" fill="none" stroke="rgba(46,170,190,.20)" stroke-width="34" stroke-linecap="round"/>' +
      '<path d="' + COAST + '" fill="none" stroke="rgba(70,205,205,.30)" stroke-width="15" stroke-linecap="round"/>' +
      '<path d="' + LAND + '" fill="none" stroke="rgba(3,20,36,.5)" stroke-width="7" transform="translate(3,5)"/>' +
      '<path d="' + LAND + '" fill="url(#' + u + 'Land)"/>' +
      '<g clip-path="url(#' + u + 'Clip)">' +
      '<ellipse cx="120" cy="240" rx="95" ry="150" fill="url(#' + u + 'Plain)"/>' +      /* western coastal plain */
      '<ellipse cx="205" cy="120" rx="130" ry="80" fill="url(#' + u + 'Plain)"/>' +       /* northern plateau */
      '<ellipse cx="249" cy="268" rx="105" ry="80" fill="url(#' + u + 'Massif)"/>' +      /* Catherine massif */
      '<ellipse cx="320" cy="250" rx="52" ry="140" fill="url(#' + u + 'Massif)"/>' +      /* Aqaba range */
      '<ellipse cx="258" cy="380" rx="80" ry="66" fill="url(#' + u + 'Massif)"/>' +       /* southern mountains */
      patches + contours + wadis + peaks + roads +
      '<rect width="400" height="470" filter="url(#' + u + 'Grain)" opacity=".22"/>' +
      '</g>' +
      '<path d="' + LAND + '" fill="none" stroke="#f0d49a" stroke-width="2" stroke-linejoin="round"/>' +
      reefs +
      '<rect width="400" height="470" fill="url(#' + u + 'Vin)"/>' +
      '<text x="30" y="252" font-size="15" font-weight="900" fill="rgba(205,238,255,.92)" transform="rotate(-80 30 252)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="3" paint-order="stroke">خليج السويس</text>' +
      '<text x="380" y="308" font-size="14" font-weight="900" fill="rgba(205,238,255,.92)" transform="rotate(74 384 308)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="3" paint-order="stroke">خليج العقبة</text>' +
      '<text x="128" y="462" font-size="13" font-weight="800" fill="rgba(205,238,255,.85)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="3" paint-order="stroke">البحر الأحمر</text>' +
      '<text x="266" y="458" font-size="10.5" font-weight="800" fill="rgba(205,238,255,.8)" text-anchor="middle" stroke="rgba(4,30,50,.55)" stroke-width="2.5" paint-order="stroke">محمية رأس محمد</text>' +
      '<text x="198" y="34" font-size="18" font-weight="900" fill="#fff6dc" text-anchor="middle" stroke="rgba(70,44,10,.7)" stroke-width="3.5" paint-order="stroke">جنوب سيناء</text>' +
      '<text x="249" y="228" font-size="11" font-weight="800" fill="#fff2d2" text-anchor="middle" stroke="rgba(70,44,10,.65)" stroke-width="2.5" paint-order="stroke">جبال سانت كاترين</text>' +
      '<text x="186" y="296" font-size="10.5" font-weight="800" fill="#fff2d2" transform="rotate(-76 186 296)" text-anchor="middle" stroke="rgba(70,44,10,.6)" stroke-width="2.5" paint-order="stroke">وادي فيران</text>' +
      /* compass + scale */
      '<g><circle cx="30" cy="44" r="15" fill="rgba(6,32,54,.55)" stroke="rgba(205,238,255,.7)" stroke-width="1.4"/>' +
      '<path d="M30,33 L34.5,48 L30,44.5 L25.5,48 Z" fill="#ffe9a8"/><text x="30" y="26" font-size="11" font-weight="900" fill="#eaf6ff" text-anchor="middle">ش</text></g>' +
      '<g stroke="#eaf6ff" stroke-width="2.4"><line x1="16" y1="446" x2="91" y2="446"/></g>' +
      '<text x="53" y="438" font-size="10.5" font-weight="800" fill="#eaf6ff" text-anchor="middle" stroke="rgba(4,30,50,.6)" stroke-width="2.5" paint-order="stroke">٥٠ كم</text>' +
      segs + cityDots + marks + '</svg>';
  }

  /* ---------- profile + badges ---------- */
  function profileHtml(st) {
    var pts = 0, stars = 0;
    try { pts = totalPoints(); stars = totalStars(); } catch (e) {}
    var ri = { level: 0, cur: { name: 'متطوع جديد' }, next: null, pct: 0 };
    try { ri = rankInfo(pts); } catch (e) {}
    var doneN = ST.filter(function (s) { return st[s.id] === 'done'; }).length;
    var sk = skillsDone();
    var myName = (typeof ME !== 'undefined' && ME && ME.name) ? ME.name : 'متطوع';
    return '<div class="jr-prof"><div class="ava">' + escJ(myName.trim().charAt(0) || 'م') + '</div>' +
      '<div style="flex:1;min-width:0"><div class="nm">' + escJ(myName) + '</div>' +
      '<div class="rk">' + '★'.repeat(ri.level) + (ri.level ? ' ' : '') + 'الرتبة: ' + escJ(ri.cur.name) + '</div>' +
      '<div class="pts">' + jic('target') + ' ' + ar(pts) + ' نقطة · ' + jic('star') + ' ' + ar(stars) + ' نجمة · ' + jic('map') + ' محطات ' + ar(doneN) + '/' + ar(ST.length) +
      (sk.length ? '<br>مهارات مفعّلة: ' + sk.map(function (s) { return jic(s.icon) + ' ' + s.name; }).join(' · ') : '') + '</div>' +
      '<div class="jr-bar"><i style="width:' + ri.pct + '%"></i></div>' +
      '<div class="pts">' + (ri.next ? 'باقي ' + ar(ri.next.at - pts) + ' نقطة على رتبة «' + escJ(ri.next.name) + '»' : jic('trophy') + ' أعلى رتبة — قائد فريق') + '</div>' +
      '</div></div>';
  }
  function badgesHtml(st) {
    return '<div class="jr-badges">' + ST.map(function (s) {
      var on = st[s.id] === 'done';
      return '<div class="jr-badge' + (on ? ' on' : '') + '"><span class="bi">' + jic(s.icon) + '</span><span class="bn">' +
        escJ(s.badge) + '<br>' + (on ? jic('medal') + ' اتحققت' : escJ(s.city)) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- station sheet ---------- */
  var sheetId = null;
  function sheetHtml(s, st) {
    var state = st[s.id], idx = ST.indexOf(s);
    var prev = idx > 0 ? ST[idx - 1] : null;
    var chip = state === 'done' ? '<span class="jr-chip done">' + jic('medal') + ' محطة خلصت — شارة «' + escJ(s.badge) + '» معاك</span>'
      : state === 'open' ? '<span class="jr-chip">المحطة مفتوحة — الهدف: ' + escJ(s.goal) + '</span>'
      : '<span class="jr-chip lock">' + jic('lock') + ' مقفولة — بتفتح لما تخلص «' + escJ(prev.name) + '» في ' + escJ(prev.city) + '</span>';
    var btn = state === 'locked'
      ? '<button class="btn btn-gold" data-jr-go="' + prev.id + '">روح لمحطة «' + escJ(prev.name) + '» الأول</button>'
      : '<button class="btn btn-red" data-jr-go="' + s.id + '">' + jic('play') + ' ' + (state === 'done' ? 'العبها تاني' : 'ادخل المحطة') + '</button>';
    return '<div class="jr-sheet" id="jrSheet"><div class="row">' +
      '<img class="face" src="assets/' + s.face + '" alt="' + escJ(s.who) + '" onerror="this.remove()">' +
      '<div><h3>' + jic(s.icon) + ' ' + escJ(s.name) + ' — ' + escJ(s.city) + '</h3><div class="who">' + escJ(s.who) + '</div>' + chip + '</div></div>' +
      '<p>' + escJ(s.desc) + '</p>' + btn + '</div>';
  }

  /* ---------- entering a station (existing openers, untouched) ---------- */
  function enter(id) {
    try { if (typeof snd === 'function') snd('click'); } catch (e) {}
    if (id === 'free' && typeof openFree === 'function') return openFree();
    if (id === 'sim' && typeof openSim === 'function') return openSim();
    if (id === 'seasons' && typeof setTab === 'function') return setTab('seasons');
    if (id === 'weekly' && typeof window.c7OpenWeekly === 'function') return window.c7OpenWeekly();
    var btnId = { lab: 'btnLab', weekly: 'btnWeekly', camp: 'btnCamp' }[id];
    if (btnId && $(btnId)) return $(btnId).click();
  }

  /* ---------- screens / home card ---------- */
  var sig = '';
  function signature(st) {
    var pts = 0; try { pts = totalPoints(); } catch (e) {}
    return ST.map(function (s) { return st[s.id][0]; }).join('') + '|' + pts + '|' + (sheetId || '');
  }
  function ensureScreen() {
    if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-journey') === -1) SCREENS.push('scr-journey');
    if (!$('scr-journey')) {
      var sec = document.createElement('section');
      sec.id = 'scr-journey'; sec.className = 'screen hidden';
      sec.innerHTML = '<div class="topbar"><div class="brand"><img src="assets/logo.png" alt=""> رحلة المتطوع</div>' +
        '<button class="icon-btn" id="jrExit">✕</button></div><div id="journeyBody"></div>';
      var host = $('app') || document.body;
      host.appendChild(sec);
      $('jrExit').onclick = function () {
        try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
        try { if (typeof show === 'function') show('scr-home'); } catch (e) {}
        var home = $('scr-home');
        if (home && home.classList.contains('hidden')) { home.classList.remove('hidden'); sec.classList.add('hidden'); }
      };
    }
  }
  function renderJourney(st) {
    ensureScreen();
    var body = $('journeyBody'); if (!body) return;
    var sheet = sheetId ? ST.filter(function (s) { return s.id === sheetId; })[0] : null;
    body.innerHTML =
      '<p style="line-height:1.95;font-size:15px;margin:2px 2px 12px">انت متطوع جديد في فرع جنوب سيناء، ودي رحلتك محطة محطة على خريطة المحافظة — كل محطة تخلصها تفتح اللي بعدها، لحد ما تبقى قائد فريق. القائدة حنين معاك في الرحلة.</p>' +
      profileHtml(st) + badgesHtml(st) +
      '<div class="jr-card" style="margin-top:0">' + mapSvg(st, true) + '</div>' +
      (sheet ? sheetHtml(sheet, st) : '<p style="text-align:center;color:var(--muted);font-weight:800;line-height:1.9;margin:12px 8px">دوس على أي محطة في الخريطة عشان تعرف حكايتها وهدفها.</p>');
    wireJourney(body);
  }
  function renderHomeCard(st) {
    var panel = $('panel-home'); if (!panel) return;
    var card = $('jrHomeCard');
    if (!card) {
      card = document.createElement('div'); card.id = 'jrHomeCard';
      var title = document.createElement('div'); title.className = 'sec-title'; title.textContent = 'رحلة المتطوع';
      var bubble = $('homeBubble');
      if (bubble && bubble.parentNode === panel) { panel.insertBefore(title, bubble); panel.insertBefore(card, bubble); }
      else panel.appendChild(title), panel.appendChild(card);
    }
    var doneN = ST.filter(function (s) { return st[s.id] === 'done'; }).length;
    var nx = nextStation(st);
    var rank = ''; try { rank = rankFor(totalPoints()); } catch (e) {}
    card.innerHTML = '<div class="jr-card" style="margin-top:2px">' +
      '<div class="jr-head"><b>' + jic('map') + ' رحلة المتطوع</b><span class="jr-prog">' + ar(doneN) + '/' + ar(ST.length) + ' محطات · ' + escJ(rank) + '</span></div>' +
      '<div class="jr-next">' + (nx ? 'محطتك الجاية: ' + jic(nx.icon) + ' <b>' + escJ(nx.name) + '</b> في ' + escJ(nx.city) + ' — ' + escJ(nx.goal)
        : jic('trophy') + ' خلصت الرحلة كلها يا قائد فريق — كل المحطات مفتوحة للعب تاني') + '</div>' +
      mapSvg(st, false) +
      '<button class="btn btn-red jr-open" id="jrOpenBtn">افتح خريطة الرحلة وملفك</button></div>';
    wireJourney(card);
    var ob = $('jrOpenBtn');
    if (ob) ob.onclick = function () { openJourney(nx ? nx.id : null); };
  }
  function wireJourney(root) {
    root.querySelectorAll('[data-jr-st]').forEach(function (g) {
      g.addEventListener('click', function () { openJourney(g.getAttribute('data-jr-st')); });
    });
    root.querySelectorAll('[data-jr-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-jr-go');
        var st = states().st;
        if (st[id] === 'locked') { openJourney(id); return; }
        enter(id);
      });
    });
  }
  function openJourney(stationId) {
    css(); ensureScreen();
    if (!ready()) {
      /* v59: never a dark empty screen — show why + a way back, and keep
         retrying in the background (refresh loop re-renders when ready). */
      var body0 = $('journeyBody');
      if (body0) body0.innerHTML = '<div class="jr-empty">' + jic('map') +
        '<br>رحلة المتطوع بتتجهز…<br><span style="font-weight:700">لو الشاشة دي فضلت ظاهرة، سجل دخولك الأول وارجع افتح الرحلة من الرئيسية.</span></div>';
      forceShowJourney();
      return;
    }
    loadStore();
    sheetId = stationId || sheetId;
    var st = states().st;
    renderJourney(st);
    sig = signature(st);
    forceShowJourney();
    var sh = $('jrSheet');
    if (sh) setTimeout(function () { sh.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60);
  }
  function forceShowJourney() {
    try { if (typeof show === 'function') show('scr-journey'); } catch (e) {}
    var sec = $('scr-journey');
    if (sec && sec.classList.contains('hidden')) {
      /* show() failed or another module re-hid us: enforce visibility */
      document.querySelectorAll('.screen').forEach(function (x) { x.classList.toggle('hidden', x !== sec); });
    }
    var tb = $('tabbar'); if (tb) tb.classList.add('hidden');
    window.scrollTo(0, 0);
  }

  /* ---------- celebrations: station done / rank up ---------- */
  function toast(html) {
    var old = $('jrToast'); if (old) old.remove();
    var t = document.createElement('div'); t.id = 'jrToast'; t.className = 'jr-toast'; t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 5200);
  }
  function rankUpOverlay(name, level) {
    var old = $('jrRankUp'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'jrRankUp'; o.className = 'jr-rankup';
    o.innerHTML = '<div class="box"><img class="seal" src="assets/haneen-proud.webp" alt="القائدة حنين" onerror="this.remove()">' +
      '<div class="stars">' + '★'.repeat(Math.max(1, level)) + '</div>' +
      '<h3>ترقية رتبة!</h3><p>بقيت <b style="color:var(--gold)">' + escJ(name) + '</b> في رحلة متطوع جنوب سيناء.<br>القائدة حنين فخورة بيك — كمّل المحطة الجاية.</p>' +
      '<button class="btn btn-red" id="jrRankOk">كمّل الرحلة</button></div>';
    document.body.appendChild(o);
    try { if (typeof snd === 'function') snd('success'); } catch (e) {}
    $('jrRankOk').onclick = function () { o.remove(); openJourney(); };
  }
  function checkProgress() {
    if (!ready()) return;
    loadStore();
    var a = achieved(), changed = false;
    ST.forEach(function (s, i) {
      if (a[s.id] && !store.seen[s.id]) {
        store.seen[s.id] = true; changed = true;
        var nx = ST[i + 1];
        if (!store.awarded[s.id]) {
          store.awarded[s.id] = true;
          var award = (typeof window.c7Award === 'function') ? window.c7Award(15) : Promise.resolve(0);
          Promise.resolve(award).catch(function () {}).then(function (g) {
            toast('محطة «' + escJ(s.name) + '» خلصت — شارة «' + escJ(s.badge) + '»' +
              (g > 0 ? ' و+' + ar(g) + ' نقطة' : '') +
              (nx ? '<br>اتفتحت محطة «' + escJ(nx.name) + '» في ' + escJ(nx.city) : '<br>دي كانت آخر محطة يا قائد فريق'));
          });
        }
      }
    });
    var lvl = rankLevel();
    if (lvl > store.rankLevel) {
      store.rankLevel = lvl; changed = true;
      var name = ''; try { name = rankFor(totalPoints()); } catch (e) {}
      setTimeout(function () { rankUpOverlay(name, lvl); }, 350);
    } else if (lvl < store.rankLevel) { store.rankLevel = lvl; changed = true; }
    if (changed) saveStore();
  }

  /* ---------- gating: locked tiles explain themselves, never trap ---------- */
  var GATE = { btnSim: 'sim', btnLab: 'lab', btnWeekly: 'weekly', btnCamp: 'camp', btnResume: 'seasons' };
  document.addEventListener('click', function (ev) {
    if (!ready() || ungated()) return;
    var t = ev.target;
    var tab = t.closest ? t.closest('#tabbar [data-tab="seasons"]') : null;
    var btn = t.closest ? t.closest('button') : null;
    var id = tab ? 'seasons' : (btn && GATE[btn.id]);
    if (!id) return;
    if (states().st[id] === 'locked') {
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      openJourney(id);
    }
  }, true);

  /* free training is station one now: keep its tile enabled (renderHome
     still applies the old season-1 rule; the journey order replaces it) */
  function freeTile() {
    var b = $('btnFree'); if (!b) return;
    if (b.disabled) b.disabled = false;
    var note = $('freeNote');
    if (note && /بيتفتح/.test(note.textContent)) note.textContent = 'الأساس — ابدأ من هنا مع حسن';
  }

  /* ---------- cross-feed: lab skill flagged inside season decisions ---------- */
  function skillStrip() {
    var body = $('playBody'); if (!body || !ready()) return;
    if (body.querySelector('.jr-skill')) return;
    var text = body.textContent || '';
    var hit = skillsDone().filter(function (s) { return s.re.test(text); })[0];
    if (!hit) return;
    var d = document.createElement('div'); d.className = 'jr-skill';
    d.innerHTML = jic(hit.icon) + '<span>مهارة مختبر مفعّلة: ' + escJ(hit.name) + ' — انت متدرب عليها بإيدك، قرارك هنا له وزن.</span>';
    var prompt = body.querySelector('.dec-prompt');
    if (prompt && prompt.parentNode) prompt.parentNode.insertBefore(d, prompt);
    else body.insertBefore(d, body.firstChild);
  }

  /* ---------- refresh loop ---------- */
  function refresh() {
    if (!ready()) return;
    css(); loadStore(); freeTile();
    checkProgress();
    var st = states().st, s2 = signature(st);
    var homeVisible = $('scr-home') && !$('scr-home').classList.contains('hidden');
    var journeyVisible = $('scr-journey') && !$('scr-journey').classList.contains('hidden');
    var journeyEmpty = journeyVisible && (!$('journeyBody') || !$('journeyBody').querySelector('.jr-map'));
    if (s2 !== sig || (homeVisible && !$('jrHomeCard')) || journeyEmpty) {
      sig = s2;
      renderHomeCard(st);
      if (journeyVisible) renderJourney(st);
    }
    skillStrip();
  }
  setInterval(refresh, 1200);
  document.addEventListener('DOMContentLoaded', refresh);
  /* profile-panel entry (sibling surface) */
  setInterval(function () {
    var panel = $('panel-profile');
    if (!panel || $('jrProfileBtn') || !ready()) return;
    var grid = panel.querySelector('.menu-grid'); if (!grid) return;
    var b = document.createElement('button'); b.id = 'jrProfileBtn';
    b.innerHTML = '<span class="mi">' + jic('map') + '</span><span class="mt">رحلة المتطوع<small>خريطة جنوب سيناء · محطاتك وشاراتك ورتبتك</small></span><span class="chev">‹</span>';
    b.onclick = function () { openJourney(); };
    grid.insertBefore(b, grid.firstChild);
  }, 1500);

  window.C7Journey = { open: openJourney, states: states, refresh: refresh };
})();
