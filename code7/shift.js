/* CODE 7 — وضع المناوبة (SHIFT MODE): مناوبة ١٠ دقائق في الزمن الحقيقي.
   غرفة عمليات على خريطة عمليات جنوب سيناء الحقيقية المواضع: بلاغات بتظهر في مدن مختلفة،
   وكل حالة ليها «حالة مصاب» بتنقص مع الوقت. دورك تبعت الفريق الصح من مقر الطور،
   يوصل في زمن سفر، يعالج، ويرجع. الفريق الغلط بيروح ويرجع على الفاضي.
   Module: shift.js — self-contained. Screen: scr-shift, body: shiftBody, button: btnShift.
   Session-local + localStorage best only. Points go through window.c7Award (lab.js) when available.
   TEST HOOK (hidden): localStorage 'code7-shift-fast' === '1' → clock ×20 and first incident spawns immediately. */
(function () {
  'use strict';
  try { if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-shift') === -1) SCREENS.push('scr-shift'); } catch (e) {}

  /* ---------- minimal extra CSS ---------- */
  try {
    var st = document.createElement('style');
    st.textContent =
      '@keyframes shPulse{0%{transform:scale(.55);opacity:.85}100%{transform:scale(2.3);opacity:0}}' +
      '.sh-pulse{transform-box:fill-box;transform-origin:center;animation:shPulse 1.2s ease-out infinite;pointer-events:none}' +
      '.sh-map{width:100%;height:auto;display:block;border-radius:12px}' +
      '.sh-bar{height:8px;border-radius:4px;background:#26262c;overflow:hidden;margin-top:8px}' +
      '.sh-fill{height:100%;border-radius:4px;transition:width .25s linear}' +
      '.sh-teams{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px}' +
      '.sh-teams .btn{margin-top:0;padding:10px 4px}' +
      '.sh-inc{margin-top:8px}' +
      /* v11 immersion: living ops map */
      '@keyframes shDash{to{stroke-dashoffset:-26}}' +
      '.sh-route{stroke-dasharray:7 6;animation:shDash 1.1s linear infinite}' +
      '.sh-route-faint{stroke-dasharray:3 6;opacity:.5}' +
      '.sh-settled{pointer-events:none}' +
      '.sh-tdot{pointer-events:none}' +
      '.sh-basedot{pointer-events:none}';
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- helpers ---------- */
  var sh = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var body = function () { try { return el('shiftBody'); } catch (e) { return null; } };
  var bkey = function () { var uid = ''; try { uid = (typeof ME !== 'undefined' && ME) ? ME.userId : ''; } catch (e) {} return 'code7-shift-' + uid; };
  var best = function () { try { return +(localStorage.getItem(bkey()) || 0); } catch (e) { return 0; } };
  var saveBest = function (n) { try { if (n > best()) localStorage.setItem(bkey(), n); } catch (e) {} };
  var note = function (n) { return n > 0 ? '+' + AR(n) + ' نقطة' : 'وصلت سقف النقاط الحرة النهارده — بكرة تتجدد'; };
  var play = function (n) { try { if (typeof snd === 'function') snd(n); } catch (e) {} };
  async function awardPts(n) {
    try { if (typeof window !== 'undefined' && typeof window.c7Award === 'function') return await window.c7Award(n); } catch (e) {}
    return 0;
  }
  var pad2 = function (n) { return ('0' + n).slice(-2); };
  var mmss = function (sec) { sec = Math.max(0, Math.ceil(sec)); return AR(pad2(Math.floor(sec / 60))) + ':' + AR(pad2(sec % 60)); };

  /* ---------- data ---------- */
  var TEAMS = [
    { k: 'med', icon: '🚑', name: 'فريق إسعاف',    desc: 'إصابات وحالات طبية' },
    { k: 'sup', icon: '🧰', name: 'فريق لوجستيات', desc: 'مياه وبطاطين وإمدادات إيواء' },
    { k: 'psy', icon: '💛', name: 'فريق دعم نفسي', desc: 'خايف أو مصدوم أو محتاج دعم نفسي' },
    { k: 'fam', icon: '👨‍👩‍👧', name: 'فريق الروابط الأسرية', desc: 'طفل تايه أو مفقود أو لمّ شمل أسرة' }
  ];
  var teamByKey = function (k) { for (var i = 0; i < TEAMS.length; i++) if (TEAMS[i].k === k) return TEAMS[i]; return TEAMS[0]; };

  /* city: x/y on the operations map (viewBox 0 0 460 540). Positions are the REAL
     relative positions: real lat/lon scaled (x = (lon-32.05)*150, y = (30.10-lat)*180),
     so the map reads as South Sinai itself, not a diagram.
     travel = one-way seconds from El Tor HQ. TUNED 2026-12-10 (Aya playtest:
     «نقصر وقت أو مسافة المدينة اللي الفريق نازلها»): every leg scaled ×0.6 so
     teams arrive noticeably faster; the RELATIVE differences between cities
     are unchanged, and the shift stays 10 minutes. */
  var CITIES = {
    rassudr:   { name: 'رأس سدر',     x: 90,  y: 92,  travel: 42 },
    abuzenima: { name: 'أبو زنيمة',   x: 159, y: 166, travel: 30 },
    aburudeis: { name: 'أبو رديس',    x: 171, y: 216, travel: 21 },
    eltor:     { name: 'الطور',       x: 236, y: 335, travel: 6 },
    catherine: { name: 'سانت كاترين', x: 285, y: 277, travel: 33 },
    sharm:     { name: 'شرم الشيخ',   x: 342, y: 392, travel: 27 },
    dahab:     { name: 'دهب',         x: 371, y: 286, travel: 45 },
    nuweiba:   { name: 'نويبع',       x: 392, y: 191, travel: 57 },
    taba:      { name: 'طابا',        x: 428, y: 110, travel: 66 }
  };

  /* incident pool: city, needed team type, title, severity 1..3 (decay speed).
     need2 (2026-12-10, Aya playtest: «البلاغ يحتاج فريقين مع بعض»): the heavy
     incidents — treatment starts only when TWO teams are on scene together:
     the primary team of the needed type + any second team as support. Only a
     minority of the pool is need2; the rest stay single-team. */
  var POOL = [
    { city: 'sharm',     type: 'med', sev: 2, title: 'حالة ضربة شمس وإجهاد حراري عند الشاطئ في شرم' },
    { city: 'dahab',     type: 'med', sev: 3, need2: true, title: 'حادث طريق على طريق شرم–دهب: مصاب بنزيف في الرجل' },
    { city: 'eltor',     type: 'med', sev: 1, title: 'حالة إغماء في طابور توزيع بالطور' },
    { city: 'catherine', type: 'med', sev: 2, title: 'متسلق اتزحلق في جبل سانت كاترين: اشتباه كسر في الساق' },
    { city: 'nuweiba',   type: 'med', sev: 2, title: 'مصاب اتعوّر في مخيم على شاطئ نويبع وجرحه بينزف' },
    { city: 'aburudeis', type: 'med', sev: 1, title: 'عامل دوّار ومجهّد من الحر في موقع عمل بأبو رديس' },
    { city: 'rassudr',   type: 'med', sev: 3, need2: true, title: 'حادث طريق عند مدخل رأس سدر: مصاب فاقد الوعي وتنفسه ضعيف' },
    { city: 'taba',      type: 'med', sev: 1, title: 'سائحة اتعوّرت في رجلها على شاطئ طابا' },
    { city: 'sharm',     type: 'med', sev: 3, need2: true, title: 'مصاب خرج من المية في شرم: تنفسه ضعيف ومحتاج تقييم ونقل فوري' },
    { city: 'dahab',     type: 'med', sev: 2, title: 'طفل اتحرق بمية سخنة في مخيم بدهب — التبريد بمية جارية ٢٠ دقيقة' },
    { city: 'eltor',     type: 'sup', sev: 2, title: 'أسر في نقطة إيواء بالطور محتاجة بطاطين ومياه شرب' },
    { city: 'catherine', type: 'sup', sev: 3, need2: true, title: 'سيل قطع الطريق عن قرية قرب سانت كاترين: أسر محتاجة مياه وأكل وبطاطين' },
    { city: 'nuweiba',   type: 'sup', sev: 2, title: 'مخيمات شاطئ نويبع اتأثرت بالسيل: نقص خيام وبطاطين' },
    { city: 'abuzenima', type: 'sup', sev: 1, title: 'نقطة توزيع في أبو زنيمة محتاجة شاش ومطهرات ومياه' },
    { city: 'dahab',     type: 'sup', sev: 1, title: 'مركز إيواء صغير في دهب محتاج وجبات ومياه للأسر' },
    { city: 'dahab',     type: 'fam', sev: 2, title: 'طفل تايه على كورنيش دهب بيعيّط وبيدوّر على أهله' },
    { city: 'sharm',     type: 'fam', sev: 2, title: 'أم بتدوّر على ابنها اللي تاه بعد حادث طريق في شرم ومحتاجة لمّ شمل' },
    { city: 'nuweiba',   type: 'psy', sev: 1, title: 'أسرة مرعوبة بعد صوت السيل في وادي نويبع محتاجة طمأنة ودعم' },
    { city: 'eltor',     type: 'psy', sev: 1, title: 'متطوع جديد متوتر في أول مناوبة ليه بالطور' },
    { city: 'taba',      type: 'fam', sev: 2, title: 'طفلة تاهت عن أسرتها في طابا ومحتاجة لمّ شمل مع أهلها' },
    { city: 'nuweiba',   type: 'fam', sev: 2, title: 'طفل مفقود في مخيم على شاطئ نويبع وأسرته بتدوّر عليه' },
    { city: 'sharm',     type: 'psy', sev: 2, title: 'سيدة مصدومة وخايفة بعد حادث طريق في شرم محتاجة دعم نفسي وطمأنة' },
    { city: 'abuzenima', type: 'psy', sev: 1, title: 'عامل منهار وحزين بعد وفاة زميله في موقع عمل بأبو زنيمة محتاج دعم نفسي' }
  ];
  var DECAY = { 1: 100 / 160, 2: 100 / 115, 3: 100 / 85 }; /* state points lost per game-second */
  var SHIFT_LEN = 600, MAX_ACTIVE = 4, MAX_SPAWN = 14;

  /* ---------- timer management ---------- */
  var timer = null, running = false;
  function stopShift() { if (timer) { clearInterval(timer); timer = null; } running = false; }
  try { /* stop our timers whenever the player leaves the screen (same pattern as ops.js) */
    var _prevShow = (typeof show === 'function') ? show : null;
    if (_prevShow && !window.__c7ShiftShowWrapped) {
      window.__c7ShiftShowWrapped = 1;
      show = function (id) { stopShift(); return _prevShow(id); };
    }
  } catch (e) {}

  /* ---------- operations map of South Sinai (built once per game) ----------
     Real coastline drawn from the peninsula's actual geography: Gulf of Suez on
     the west, Gulf of Aqaba on the east, Ras Muhammad at the tip, the Catherine
     highlands in the interior, and the real road web suggested between cities.
     Pure inline SVG (offline PWA — no tile servers), CSS-animated only. */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function mapSVG() {
    var pins = '';
    Object.keys(CITIES).forEach(function (k) {
      var c = CITIES[k];
      var hq = k === 'eltor';
      pins += '<g>' +
        '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + (hq ? 9.5 : 6) + '" fill="' + (hq ? '#e8112d' : '#26262c') + '" stroke="' + (hq ? '#d9a441' : '#8a8a95') + '" stroke-width="' + (hq ? 2.5 : 1.5) + '"/>' +
        (hq ? '<text x="' + c.x + '" y="' + (c.y + 4) + '" text-anchor="middle" font-size="10" fill="#fff">⭐</text>' : '') +
        '<text x="' + c.x + '" y="' + (c.y - (hq ? 17 : 12)) + '" text-anchor="middle" font-size="' + (hq ? 13 : 12.5) + '" font-weight="' + (hq ? 800 : 700) + '" fill="#f4f4f5" style="paint-order:stroke" stroke="#0b0b0d" stroke-width="3">' + c.name + (hq ? ' — المقر' : '') + '</text>' +
        '</g>';
    });
    return '<svg class="sh-map" id="shSvg" viewBox="0 0 460 540" role="img" aria-label="خريطة عمليات جنوب سيناء">' +
      '<defs>' +
      '<linearGradient id="shWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2c40"/><stop offset=".55" stop-color="#0a2233"/><stop offset="1" stop-color="#071826"/></linearGradient>' +
      '<linearGradient id="shLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262229"/><stop offset=".6" stop-color="#1e1c22"/><stop offset="1" stop-color="#191920"/></linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="460" height="540" fill="url(#shWater)"/>' +
      /* far shores: mainland Egypt across the Suez gulf + the Aqaba far shore */
      '<path d="M0,40 C20,130 14,260 24,380 C29,448 22,500 27,540 L0,540 Z" fill="#123043" opacity=".55"/>' +
      '<path d="M460,0 L460,150 C450,105 441,55 447,0 Z" fill="#123043" opacity=".5"/>' +
      /* the peninsula coastline */
      '<path d="M88,88 C108,108 128,132 148,158 C156,178 162,196 171,216 C182,248 200,292 222,322 C228,330 232,333 236,335 C258,362 292,398 329,425 C334,410 338,400 342,392 C350,352 362,318 371,286 C378,248 386,218 392,191 C400,158 414,132 428,110 C380,76 300,60 214,56 C160,53 116,62 88,88 Z" fill="url(#shLand)" stroke="#55525e" stroke-width="1.6"/>' +
      /* Catherine highlands */
      '<g fill="#2b2733" stroke="#454052" stroke-width="1"><path d="M258,300 L283,252 L306,300 Z"/><path d="M292,304 L313,264 L332,304 Z" opacity=".85"/><path d="M240,306 L258,272 L274,306 Z" opacity=".7"/></g>' +
      /* day-progress sky tint (fill updated live by syncMapFx) */
      '<rect id="shSky" x="0" y="0" width="460" height="540" fill="rgb(255,176,92)" opacity=".13" pointer-events="none"/>' +
      /* road web */
      '<g fill="none" stroke="#5c5340" stroke-width="1.7" opacity=".75" stroke-linecap="round">' +
      '<path d="M90,94 C118,118 142,146 157,164 C164,188 168,200 170,214 C184,254 204,298 234,333"/>' +
      '<path d="M236,335 C268,348 302,368 342,392"/>' +
      '<path d="M236,335 C252,312 268,292 285,277"/>' +
      '<path d="M285,277 C318,272 348,278 371,286"/>' +
      '<path d="M342,392 C356,350 366,318 371,286 C380,240 388,214 392,191 C402,156 416,130 428,110"/>' +
      '<path d="M285,277 C322,246 360,216 392,191"/>' +
      '<path d="M90,92 C170,82 262,94 332,103 C372,108 404,110 428,110" stroke-dasharray="2 5" opacity=".6"/>' +
      '</g>' +
      '<text x="42" y="300" font-size="12.5" fill="#6d97ad" transform="rotate(-90 42 300)" text-anchor="middle" letter-spacing="2">خليج السويس</text>' +
      '<text x="441" y="268" font-size="12.5" fill="#6d97ad" transform="rotate(84 441 268)" text-anchor="middle" letter-spacing="2">خليج العقبة</text>' +
      '<g id="shRoute"></g>' +
      pins +
      '<g id="shBase"></g>' +
      '<g id="shSettled"></g>' +
      '<g id="shMarkers"></g>' +
      '<g id="shDots"></g>' +
      '<text x="452" y="532" text-anchor="end" font-size="9" fill="#7d7d88">خريطة عمليات تقريبية</text>' +
      '</svg>';
  }

  /* severity colour for live markers: 3 critical / 2 serious / 1 simple */
  function sevColor(inc) { return inc.sev >= 3 ? '#ff5040' : inc.sev === 2 ? '#ffb020' : '#35c26e'; }

  /* dispatch route path HQ -> city (gentle bow, follows no road exactly but reads as a route) */
  function routePath(cityKey) {
    var hq = CITIES.eltor, c = CITIES[cityKey];
    var dx = c.x - hq.x, dy = c.y - hq.y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 8) return null;
    var mx = (hq.x + c.x) / 2, my = (hq.y + c.y) / 2;
    var nx = -dy / len, ny = dx / len, off = len * 0.14;
    return 'M' + hq.x + ',' + hq.y + ' Q' + (mx + nx * off).toFixed(1) + ',' + (my + ny * off).toFixed(1) + ' ' + c.x + ',' + c.y;
  }

  /* ---------- menu ---------- */
  function menu() {
    stopShift();
    var b = body(); if (!b) return;
    b.innerHTML =
      '<div class="card"><h3>🗺 وضع المناوبة — مناوبة ١٠ دقائق</h3>' +
      '<p style="line-height:2;margin:0">أنت مسؤول المناوبة في غرفة عمليات الطور. البلاغات هتوصل من مدن جنوب سيناء كلها، وكل بلاغ وراه حالة بتتدهور مع الوقت.' +
      '<br>١- دوس على <b>البلاغ</b> (الكارت أو العلامة اللي بتنبض على الخريطة) عشان تختاره.' +
      '<br>٢- دوس على <b>الفريق الصح</b> عشان يتحرك من مقر الطور.' +
      '<br>٣- الفريق بيسافر، يوصل، يعالج، ويرجع المقر. لو بعتّ فريق غلط هيروح ويرجع على الفاضي والوقت بيضيع!' +
      '<br>٤- الهدف: العلاج يخلص وحالة المصاب لسه فوق النص. كل ما استجابتك أسرع، البونص أكبر.' +
      '<br>٥- بعض البلاغات التقيلة مكتوب عليها <b>«بيحتاج فريقين 👥»</b>: ابعت الفريق الأساسي الأول، وبعده أي فريق تاني للدعم — العلاج مش هيبدأ غير لما الاتنين يوصلوا مع بعض.</p></div>' +
      '<div class="card"><h3>الفرق</h3><p style="line-height:2;margin:0">' +
      TEAMS.map(function (t) { return t.icon + ' <b>' + t.name + '</b>: ' + t.desc; }).join('<br>') +
      '</p><p style="line-height:1.9;color:var(--muted)">دور الهلال: نستجيب، نعالج، ننقل، وندعم — من نقطة آمنة، ومن غير دخول مناطق الخطر.</p></div>' +
      '<button class="btn btn-red" id="shGo">🚨 ابدأ المناوبة<small style="display:block;font-weight:400">أعلى نتيجة ليك: ' + AR(best()) + ' نقطة</small></button>';
    var go = el('shGo'); if (go) go.onclick = function () { play('click'); start(); };
  }

  /* ---------- game ---------- */
  var S = null;      /* shift state */
  var markers = {};  /* incident id -> SVG <g> */
  var settledMarks = {}; /* settled entry id -> SVG <g> (calm fade-out markers) */
  var teamDots = {};     /* team key -> moving SVG <g> on its route */
  var baseDots = {};     /* team key -> HQ base-availability SVG <g> */
  var routeSig = '', skyBucket = -1;
  var lastSig = '';  /* DOM structure signature */

  function spawnInterval() {
    var late = S.timeLeft < 180; /* last 3 minutes: faster */
    return late ? 18 + Math.random() * 12 : 30 + Math.random() * 20;
  }

  function spawn() {
    if (!S.deck.length) S.deck = sh(POOL);
    var tpl = S.deck.pop();
    var inc = {
      id: ++S.seq, city: tpl.city, type: tpl.type, title: tpl.title, sev: tpl.sev,
      state: 100, rate: DECAY[tpl.sev] * (0.9 + Math.random() * 0.2),
      bornAt: S.elapsed, treating: false, assigned: null, bonus: 0,
      need2: !!tpl.need2, slot2: null, present: []
    };
    S.incs.push(inc); S.spawned++;
    S.msg = '📞 بلاغ جديد في ' + CITIES[tpl.city].name + ': «' + tpl.title + '» — محتاج ' + teamByKey(tpl.type).icon + ' ' + teamByKey(tpl.type).name +
      (inc.need2 ? ' — ⚠ بلاغ تقيل: بيحتاج فريقين مع بعض 👥' : '');
    play('click');
  }

  function start() {
    stopShift();
    var fast = false;
    try { fast = localStorage.getItem('code7-shift-fast') === '1'; } catch (e) {}
    S = {
      speed: fast ? 20 : 1,
      timeLeft: SHIFT_LEN, elapsed: 0, score: 0,
      saved: 0, partial: 0, lost: 0, open: 0,
      incs: [], teams: TEAMS.map(function (t) { return { k: t.k, state: 'idle', remain: 0, incId: null, city: null, travel: 0 }; }),
      settled: [], setSeq: 0,
      sel: null, seq: 0, spawned: 0, deck: sh(POOL),
      nextSpawn: fast ? 0 : 5, msg: 'المناوبة بدأت.. استنى أول بلاغ 📞 وخلّي عينك على الخريطة', lastTick: Date.now()
    };
    markers = {}; settledMarks = {}; teamDots = {}; baseDots = {}; routeSig = ''; skyBucket = -1; lastSig = '';
    var b = body(); if (!b) return;
    b.innerHTML =
      '<div class="card" style="margin-top:0"><div id="shHud" style="font-weight:800;font-size:17px"></div>' +
      '<div id="shMsg" style="margin:8px 0 0;min-height:26px;font-weight:700;line-height:1.8"></div></div>' +
      '<div class="card"><div id="shMapWrap">' + mapSVG() + '</div>' +
      '<p style="text-align:center;margin:10px 0 2px;font-weight:700">الفرق — دوس على الفريق بعد ما تختار بلاغ 👇</p>' +
      '<div class="sh-teams" id="shTeams"></div></div>' +
      '<div id="shIncs"></div>';
    var svg = document.getElementById('shSvg');
    if (svg) svg.addEventListener('click', function (ev) {
      try { var g = ev.target && ev.target.closest ? ev.target.closest('[data-inc]') : null; if (g) selectInc(+g.getAttribute('data-inc')); } catch (e) {}
    });
    buildLists();
    running = true;
    timer = setInterval(tick, 250);
    tick();
  }

  function selectInc(id) {
    if (!S) return;
    var inc = S.incs.find(function (x) { return x.id === id; });
    if (!inc) return;
    S.sel = id; play('click');
    var t = teamByKey(inc.type);
    S.msg = 'اخترت بلاغ ' + CITIES[inc.city].name + ': «' + inc.title + '» — محتاج ' + t.icon + ' ' + t.name + '. دوس على الفريق 👇' +
      (inc.need2 ? (inc.assigned && !inc.slot2 ? ' (الفريق الأول اتبعت — اختار فريق الدعم التاني 👥)' : ' (بلاغ تقيل — بيحتاج فريقين مع بعض 👥)') : '');
    lastSig = ''; buildLists();
  }

  function dispatch(ti) {
    if (!S || !running) return;
    var team = S.teams[ti];
    if (S.sel == null) { S.msg = 'اختار بلاغ الأول 📋 دوس على أي بلاغ أو علامة نابضة على الخريطة'; drawMsg(); return; }
    var inc = S.incs.find(function (x) { return x.id === S.sel; });
    if (!inc) { S.sel = null; lastSig = ''; buildLists(); return; }
    var meta = teamByKey(team.k);
    if (team.state !== 'idle') { S.msg = meta.icon + ' ' + meta.name + ' مشغول دلوقتي.. استنى يرجع المقر أو اختار بلاغ تاني'; drawMsg(); return; }
    /* two-team incidents: first dispatch fills the primary slot, a second
       dispatch (any other idle team) fills the support slot; a third is refused */
    var isSupport = false;
    if (inc.assigned) {
      if (!inc.need2 || inc.slot2) { S.msg = 'في فريق متجه للحالة دي خلاص 🚗'; drawMsg(); return; }
      isSupport = true;
    }
    var travel = CITIES[inc.city].travel;
    if (!isSupport) {
      var resp = S.elapsed - inc.bornAt;
      inc.bonus = resp <= 20 ? 10 : (resp <= 40 ? 5 : 0);
      inc.assigned = team.k;
    } else {
      inc.slot2 = team.k;
    }
    team.state = 'out'; team.remain = travel; team.travel = travel; team.incId = inc.id; team.city = inc.city;
    S.msg = meta.icon + ' ' + meta.name + ' اتحرك لـ' + CITIES[inc.city].name + '.. الوصول كمان ~' + AR(travel) + ' ثانية' +
      (!isSupport && inc.bonus > 0 ? ' — استجابة سريعة! بونص +' + AR(inc.bonus) + ' لو الحالة اتحلت ✅' : '') +
      (inc.need2 && !isSupport ? ' — ⚠ البلاغ ده بيحتاج فريقين: اختار البلاغ تاني وابعت فريق دعم 👥' : '') +
      (isSupport ? ' — فريق الدعم اتحرك 👥 العلاج هيبدأ لما الاتنين يوصلوا' : '');
    S.sel = null; play('click');
    lastSig = ''; buildLists();
  }

  function resolveLost(inc, why) {
    S.lost++;
    S.settled.push({ id: ++S.setSeq, city: inc.city, kind: 'lost', at: S.elapsed });
    S.msg = '💔 فقدنا الحالة في ' + CITIES[inc.city].name + ': «' + inc.title + '»' + (why || '');
    play('flatline');
    S.teams.forEach(function (tm) {
      if (tm.incId === inc.id && (tm.state === 'out' || tm.state === 'treat' || tm.state === 'wait')) {
        tm.state = 'back'; tm.remain = tm.travel; tm.incId = null;
      }
    });
    if (S.sel === inc.id) S.sel = null;
    S.incs = S.incs.filter(function (x) { return x.id !== inc.id; });
  }

  function completeTreatment(team, inc) {
    var pts = 0, txt = '';
    if (inc.state > 50) { S.saved++; pts = 30; txt = '✅ تم الإنقاذ'; play('success'); }
    else { S.partial++; pts = 15; txt = '🟡 حالة مستقرة بصعوبة'; play('correct'); }
    S.settled.push({ id: ++S.setSeq, city: inc.city, kind: inc.state > 50 ? 'saved' : 'partial', at: S.elapsed });
    pts += inc.bonus || 0;
    /* the pair resolves the incident ONCE (points are per incident, never per
       team) + a small coordination bonus for the two-team effort */
    var pairBonus = inc.need2 ? 5 : 0;
    pts += pairBonus;
    S.score += pts;
    S.msg = txt + ' في ' + CITIES[inc.city].name + ': «' + inc.title + '» — +' + AR(pts) + ' نقطة' +
      (inc.bonus ? ' (منها بونص سرعة +' + AR(inc.bonus) + ')' : '') +
      (pairBonus ? ' (منها بونص تنسيق فريقين +' + AR(pairBonus) + ' 👥)' : '');
    /* every team on this incident (primary + support) heads back together */
    S.teams.forEach(function (tm) {
      if (tm.incId === inc.id) { tm.state = 'back'; tm.remain = tm.travel; tm.incId = null; }
    });
    S.incs = S.incs.filter(function (x) { return x.id !== inc.id; });
  }

  /* treatment starts only when the full crew is on scene: the primary team of
     the needed type + (for need2 incidents) the support team. Teams that arrive
     early wait on scene (state 'wait') — the casualty keeps decaying at the
     full rate until treatment actually starts. */
  function startTreatment(inc) {
    inc.treating = true;
    var dur = 12 + inc.sev * 3 + Math.floor(Math.random() * 3); /* ~15–23s, shared by the whole crew */
    S.teams.forEach(function (tm) {
      if (tm.incId === inc.id && (tm.state === 'wait' || tm.state === 'out')) { tm.state = 'treat'; tm.remain = dur; }
    });
    S.msg = '🩺 الفريق' + (inc.need2 ? 'ين' : '') + ' وصلوا ' + CITIES[inc.city].name + ' وبدأ العلاج.. الحالة بتستقر ببطء، ما تخليهاش توصل صفر';
    play('correct');
  }

  function teamArrive(team) {
    var inc = S.incs.find(function (x) { return x.id === team.incId; });
    if (!inc) { team.state = 'back'; team.remain = team.travel; team.incId = null; return; }
    var isPrimaryType = inc.type === team.k;
    /* a non-primary team may stay ONLY as support for a two-team incident whose
       primary team is already committed (en route or on scene); anything else
       is the classic wrong-team bounce */
    var primaryCommitted = inc.assigned === inc.type || inc.slot2 === inc.type;
    if (!isPrimaryType && !(inc.need2 && primaryCommitted)) {
      var need = teamByKey(inc.type), got = teamByKey(team.k);
      S.msg = '😖 وصل ' + got.icon + ' ' + got.name + ' لـ' + CITIES[inc.city].name + ' واكتشف إن البلاغ محتاج ' + need.icon + ' ' + need.name + '.. راجع المقر والوقت ضاع!';
      play('wrong');
      if (inc.assigned === team.k) inc.assigned = null;
      if (inc.slot2 === team.k) inc.slot2 = null;
      team.state = 'back'; team.remain = team.travel; team.incId = null;
      return;
    }
    if (inc.present.indexOf(team.k) === -1) inc.present.push(team.k);
    var crewNeeded = inc.need2 ? 2 : 1;
    var primaryHere = inc.present.indexOf(inc.type) !== -1;
    if (primaryHere && inc.present.length >= crewNeeded) { startTreatment(inc); return; }
    /* on scene but the crew is incomplete: wait for the other team */
    team.state = 'wait'; team.remain = 0;
    S.msg = teamByKey(team.k).icon + ' ' + teamByKey(team.k).name + ' وصل ' + CITIES[inc.city].name +
      (primaryHere ? ' وبيستنى فريق الدعم — العلاج هيبدأ لما الفريق التاني يوصل 👥' : ' (دعم) وبيستنى الفريق الأساسي — العلاج هيبدأ لما يوصل 👥');
    play('correct');
  }

  function tick() {
    try {
      if (!running || !S) return;
      var scr = document.getElementById('scr-shift');
      if (scr && scr.classList.contains('hidden')) { stopShift(); return; }
      var now = Date.now();
      var dtReal = Math.min(0.6, (now - S.lastTick) / 1000); S.lastTick = now;
      var dt = dtReal * S.speed;
      S.elapsed += dt; S.timeLeft -= dt;

      /* spawns */
      S.nextSpawn -= dt;
      if (S.nextSpawn <= 0) {
        if (S.incs.length < MAX_ACTIVE && S.spawned < MAX_SPAWN && S.timeLeft > 30) spawn();
        S.nextSpawn = spawnInterval();
      }

      /* casualty decay */
      var lostNow = [];
      S.incs.forEach(function (inc) {
        inc.state -= inc.rate * (inc.treating ? 0.5 : 1) * dt;
        if (inc.state <= 0) lostNow.push(inc);
      });
      lostNow.forEach(function (inc) { resolveLost(inc); });

      /* teams */
      var arrived = [], treated = [];
      S.teams.forEach(function (tm) {
        if (tm.state === 'idle' || tm.state === 'wait') return; /* 'wait' = on scene, holding for the second team */
        tm.remain -= dt;
        if (tm.remain > 0) return;
        if (tm.state === 'out') arrived.push(tm);
        else if (tm.state === 'treat') treated.push(tm);
        else if (tm.state === 'back') { tm.state = 'idle'; tm.incId = null; tm.city = null; S.msg = teamByKey(tm.k).icon + ' ' + teamByKey(tm.k).name + ' رجع مقر الطور وبقى جاهز ✅'; }
      });
      arrived.forEach(teamArrive);
      treated.forEach(function (tm) {
        var inc = S.incs.find(function (x) { return x.id === tm.incId; });
        if (inc) completeTreatment(tm, inc);
        else { tm.state = 'back'; tm.remain = tm.travel; tm.incId = null; }
      });

      if (S.timeLeft <= 0) { endShift(); return; }
      drawDynamic();
    } catch (e) { /* never let a tick kill the game loop silently */ }
  }

  /* ---------- rendering ---------- */
  function stateColor(v) { return v > 50 ? 'var(--ok)' : (v > 25 ? 'var(--gold)' : 'var(--bad)'); }
  function teamStatus(tm) {
    if (tm.state === 'idle') return 'جاهز ✅';
    if (tm.state === 'out') return '🚗 في الطريق — فاضل ' + AR(Math.max(0, Math.ceil(tm.remain))) + ' ث';
    if (tm.state === 'wait') return '⏳ وصل وبيستنى الفريق التاني 👥';
    if (tm.state === 'treat') return '🩺 بيعالج — فاضل ' + AR(Math.max(0, Math.ceil(tm.remain))) + ' ث';
    return '↩ راجع المقر — فاضل ' + AR(Math.max(0, Math.ceil(tm.remain))) + ' ث';
  }
  function incStatus(inc) {
    if (inc.treating) return inc.need2 ? '🩺 الفريقين بيعالجوا دلوقتي 👥' : '🩺 الفريق بيعالج دلوقتي';
    if (inc.need2) {
      if (inc.present.length) return '⏳ فريق وصل وبيستنى التاني — العلاج لسه مبدأش 👥';
      if (inc.assigned && inc.slot2) return '🚗 فريقين في الطريق 👥';
      if (inc.assigned) return '🚗 ' + teamByKey(inc.assigned).name + ' في الطريق — لسه محتاج فريق دعم تاني 👥';
      return '⏳ منتظر فريقين — ابعت ' + teamByKey(inc.type).icon + ' ' + teamByKey(inc.type).name + ' الأول 👥';
    }
    if (inc.assigned) return '🚗 ' + teamByKey(inc.assigned).name + ' في الطريق';
    return '⏳ منتظر فريق — ابعت ' + teamByKey(inc.type).icon + ' ' + teamByKey(inc.type).name;
  }

  function buildLists() {
    if (!S) return;
    var tw = document.getElementById('shTeams'), iw = document.getElementById('shIncs');
    if (!tw || !iw) return;
    tw.innerHTML = TEAMS.map(function (t, i) {
      return '<button class="btn btn-dark" data-team="' + i + '">' + t.icon + '<small style="display:block;font-size:14px;font-weight:800">' + t.name + '</small><small class="sh-tstat" style="display:block;font-weight:400"></small></button>';
    }).join('');
    tw.querySelectorAll('[data-team]').forEach(function (btn) {
      btn.onclick = function () { dispatch(+btn.getAttribute('data-team')); };
      // two-tap (Mohamed 2026-12-09): selecting an incident stays single-tap
      // (it only opens it); the DISPATCH is the decision — first tap on a team
      // previews the assignment, second tap sends the team. Armed only while
      // the tap would really dispatch (incident selected, team free, incident
      // unassigned); otherwise the tap passes through to dispatch()'s hints.
      if (window.C7TT) {
        var ti = +btn.getAttribute('data-team');
        var live = function () {
          if (!S || S.sel == null) return null;
          var inc = S.incs.find(function (x) { return x.id === S.sel; });
          if (!inc || S.teams[ti].state !== 'idle') return null;
          /* two-team incident with only the primary slot filled: a second
             dispatch is still a real, armable decision (the support team) */
          if (inc.assigned && (!inc.need2 || inc.slot2)) return null;
          return inc;
        };
        C7TT.arm(btn, {
          key: 'shift:' + ti + ':' + S.sel,
          action: function () { var inc = live(); return (inc && inc.assigned ? 'دعم إضافي: ' : '') + teamByKey(S.teams[ti].k).name + ' هيروح لبلاغ: ' + (inc ? inc.title : ''); },
          when: function () { return !!live(); },
          valid: function () { return !!live(); }
        });
      }
    });
    if (!S.incs.length) {
      iw.innerHTML = '<div class="card"><p style="text-align:center;opacity:.75;margin:0">مفيش بلاغات مفتوحة دلوقتي.. استنى اللي جاي 📞</p></div>';
    } else {
      iw.innerHTML = S.incs.map(function (inc) {
        var c = CITIES[inc.city], t = teamByKey(inc.type);
        return '<button class="btn sh-inc ' + (S.sel === inc.id ? 'btn-red' : 'btn-dark') + '" data-inc="' + inc.id + '" style="text-align:right;width:100%">' +
          t.icon + ' <b>' + inc.title + '</b>' +
          (inc.need2 ? ' <span style="background:rgba(255,176,32,.18);border:1px solid #ffb020;color:#ffb020;border-radius:99px;padding:1px 8px;font-size:12px;font-weight:800;white-space:nowrap">👥 بيحتاج فريقين</span>' : '') +
          '<small style="display:block;font-weight:400">📍 ' + c.name + ' · محتاج: ' + t.name + ' · زمن الوصول ~' + AR(c.travel) + ' ث · <span class="sh-istat"></span></small>' +
          '<div class="sh-bar"><div class="sh-fill" data-fill="' + inc.id + '"></div></div>' +
          '<small style="display:block;font-weight:700;margin-top:4px">حالة المصاب: <span data-pct="' + inc.id + '"></span></small>' +
          '</button>';
      }).join('');
      iw.querySelectorAll('[data-inc]').forEach(function (btn) { btn.onclick = function () { selectInc(+btn.getAttribute('data-inc')); }; });
    }
    syncMarkers();
    drawDynamic();
  }

  function syncMarkers() {
    var layer = document.getElementById('shMarkers');
    if (!layer || !S) return;
    var alive = {};
    S.incs.forEach(function (inc) {
      alive[inc.id] = 1;
      var c = CITIES[inc.city], t = teamByKey(inc.type);
      var g = markers[inc.id];
      if (!g) {
        g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('data-inc', inc.id);
        g.setAttribute('style', 'cursor:pointer');
        var col = sevColor(inc);
        var pulse = document.createElementNS(SVGNS, 'circle');
        pulse.setAttribute('cx', c.x); pulse.setAttribute('cy', c.y); pulse.setAttribute('r', 9);
        pulse.setAttribute('fill', col); pulse.setAttribute('class', 'sh-pulse');
        var core = document.createElementNS(SVGNS, 'circle');
        core.setAttribute('cx', c.x); core.setAttribute('cy', c.y); core.setAttribute('r', 8.5);
        core.setAttribute('fill', col); core.setAttribute('stroke', '#fff'); core.setAttribute('stroke-width', '1.2');
        core.setAttribute('class', 'sh-core');
        var tx = document.createElementNS(SVGNS, 'text');
        tx.setAttribute('x', c.x); tx.setAttribute('y', c.y + 4); tx.setAttribute('text-anchor', 'middle');
        tx.setAttribute('font-size', '10.5'); tx.textContent = t.icon;
        g.appendChild(pulse); g.appendChild(core); g.appendChild(tx);
        layer.appendChild(g);
        markers[inc.id] = g;
      }
      var coreEl = g.querySelector('.sh-core');
      if (coreEl) coreEl.setAttribute('stroke-width', S.sel === inc.id ? '3' : '1.2');
    });
    Object.keys(markers).forEach(function (id) {
      if (!alive[id]) { try { markers[id].remove(); } catch (e) {} delete markers[id]; }
    });
  }

  /* ---------- living-map effects: routes, moving teams, base state, settled markers, sky ----------
     Runs every draw: cheap attribute writes only; the route layer rebuilds
     only when its signature changes. */
  var routePaths = {}; /* city key -> <path> currently in #shRoute */
  var SKY_STOPS = [[0, '255,176,92', .13], [.3, '150,190,255', .04], [.62, '255,150,80', .05], [.85, '255,110,60', .12], [1, '16,26,64', .26]];
  var BASE_OFF = { med: [-22, 21], sup: [0, 27], psy: [22, 21], fam: [0, 43] };

  function skyFor(p) {
    for (var i = 1; i < SKY_STOPS.length; i++) {
      if (p <= SKY_STOPS[i][0]) {
        var a = SKY_STOPS[i - 1], b = SKY_STOPS[i], t = (p - a[0]) / (b[0] - a[0]);
        var ca = a[1].split(',').map(Number), cb = b[1].split(',').map(Number);
        var rgb = ca.map(function (v, j) { return Math.round(v + (cb[j] - v) * t); }).join(',');
        return { fill: 'rgb(' + rgb + ')', op: (a[2] + (b[2] - a[2]) * t).toFixed(3) };
      }
    }
    var last = SKY_STOPS[SKY_STOPS.length - 1];
    return { fill: 'rgb(' + last[1] + ')', op: last[2] };
  }

  function syncMapFx() {
    if (!S) return;
    var svg = document.getElementById('shSvg'); if (!svg) return;
    var hq = CITIES.eltor;

    /* sky tint by shift progress */
    var bucket = Math.round((S.elapsed / SHIFT_LEN) * 40);
    if (bucket !== skyBucket) {
      skyBucket = bucket;
      var sky = document.getElementById('shSky');
      if (sky) { var sf = skyFor(Math.min(1, S.elapsed / SHIFT_LEN)); sky.setAttribute('fill', sf.fill); sky.setAttribute('opacity', sf.op); }
    }

    /* routes: faint for every moving team + a strong gold one for the selected incident */
    var selInc = S.sel != null ? S.incs.find(function (x) { return x.id === S.sel; }) : null;
    var rsig = (selInc ? selInc.city : '-') + '|' + S.teams.map(function (t) { return t.state === 'idle' ? '.' : t.k + '@' + t.city; }).join(',');
    if (rsig !== routeSig) {
      routeSig = rsig; routePaths = {};
      var rl = document.getElementById('shRoute');
      if (rl) {
        rl.innerHTML = '';
        var mk = function (city, strong) {
          if (routePaths[city]) { if (strong) routePaths[city].setAttribute('stroke', '#d9a441'), routePaths[city].setAttribute('stroke-width', '2.4'), routePaths[city].setAttribute('class', 'sh-route'); return; }
          var d = routePath(city); if (!d) return;
          var p = document.createElementNS(SVGNS, 'path');
          p.setAttribute('d', d); p.setAttribute('fill', 'none');
          if (strong) { p.setAttribute('stroke', '#d9a441'); p.setAttribute('stroke-width', '2.4'); p.setAttribute('class', 'sh-route'); }
          else { p.setAttribute('stroke', '#c8c8d2'); p.setAttribute('stroke-width', '1.6'); p.setAttribute('class', 'sh-route sh-route-faint'); }
          rl.appendChild(p); routePaths[city] = p;
        };
        S.teams.forEach(function (tm) { if (tm.state !== 'idle' && tm.city) mk(tm.city, false); });
        if (selInc) mk(selInc.city, true);
      }
    }

    /* moving team dots along their routes */
    var dl = document.getElementById('shDots');
    if (dl) {
      S.teams.forEach(function (tm) {
        var g = teamDots[tm.k];
        if (tm.state === 'idle' || !tm.city) { if (g) { try { g.remove(); } catch (e) {} delete teamDots[tm.k]; } return; }
        if (!g) {
          g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'sh-tdot');
          var cc = document.createElementNS(SVGNS, 'circle');
          cc.setAttribute('r', 8.5); cc.setAttribute('fill', '#f4f4f5'); cc.setAttribute('stroke', '#0b0b0d'); cc.setAttribute('stroke-width', '1.4');
          var tt = document.createElementNS(SVGNS, 'text');
          tt.setAttribute('text-anchor', 'middle'); tt.setAttribute('y', 3.5); tt.setAttribute('font-size', '9.5');
          tt.textContent = teamByKey(tm.k).icon;
          g.appendChild(cc); g.appendChild(tt); dl.appendChild(g); teamDots[tm.k] = g;
        }
        var prog = (tm.state === 'treat' || tm.state === 'wait') ? 1 : tm.state === 'back' ? (tm.travel ? tm.remain / tm.travel : 0) : (tm.travel ? 1 - tm.remain / tm.travel : 0);
        prog = Math.max(0, Math.min(1, prog));
        var pt = null, path = routePaths[tm.city];
        if (path && path.getTotalLength) { try { pt = path.getPointAtLength(path.getTotalLength() * prog); } catch (e) {} }
        if (!pt) { var c = CITIES[tm.city]; pt = { x: hq.x + (c.x - hq.x) * prog, y: hq.y + (c.y - hq.y) * prog }; }
        g.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
      });
    }

    /* team base-availability dots around HQ */
    var bl = document.getElementById('shBase');
    if (bl) {
      TEAMS.forEach(function (t) {
        var tm = S.teams.find(function (x) { return x.k === t.k; });
        var g = baseDots[t.k];
        if (!g) {
          g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'sh-basedot');
          var cc = document.createElementNS(SVGNS, 'circle');
          cc.setAttribute('cx', hq.x + BASE_OFF[t.k][0]); cc.setAttribute('cy', hq.y + BASE_OFF[t.k][1]); cc.setAttribute('r', 8);
          cc.setAttribute('class', 'sh-base-ring');
          var tt = document.createElementNS(SVGNS, 'text');
          tt.setAttribute('x', hq.x + BASE_OFF[t.k][0]); tt.setAttribute('y', hq.y + BASE_OFF[t.k][1] + 3); tt.setAttribute('text-anchor', 'middle'); tt.setAttribute('font-size', '8.5');
          tt.textContent = t.icon;
          g.appendChild(cc); g.appendChild(tt); bl.appendChild(g); baseDots[t.k] = g;
        }
        var ring = g.querySelector('.sh-base-ring'), idle = tm && tm.state === 'idle';
        if (ring) {
          ring.setAttribute('fill', idle ? '#12351f' : '#26262c');
          ring.setAttribute('stroke', idle ? '#2fbf71' : '#8a8a95');
          ring.setAttribute('stroke-width', idle ? '1.8' : '1.3');
          ring.setAttribute('stroke-dasharray', idle ? 'none' : '3 2');
        }
        g.setAttribute('opacity', idle ? '1' : '.6');
      });
    }

    /* settled markers: resolved incidents rest calmly, then fade away */
    var sl = document.getElementById('shSettled');
    if (sl) {
      var aliveS = {};
      S.settled = S.settled.filter(function (en) { return S.elapsed - en.at <= 6.5; });
      S.settled.forEach(function (en) {
        aliveS[en.id] = 1;
        var c = CITIES[en.city], g = settledMarks[en.id];
        if (!g) {
          g = document.createElementNS(SVGNS, 'g'); g.setAttribute('class', 'sh-settled');
          var cc = document.createElementNS(SVGNS, 'circle');
          cc.setAttribute('cx', c.x + 14); cc.setAttribute('cy', c.y + 12); cc.setAttribute('r', 7);
          cc.setAttribute('fill', '#141419'); cc.setAttribute('stroke-width', '1.6');
          cc.setAttribute('stroke', en.kind === 'saved' ? '#2fbf71' : en.kind === 'partial' ? '#d9a441' : '#8a8a95');
          var tt = document.createElementNS(SVGNS, 'text');
          tt.setAttribute('x', c.x + 14); tt.setAttribute('y', c.y + 15.5); tt.setAttribute('text-anchor', 'middle'); tt.setAttribute('font-size', '9.5');
          tt.setAttribute('fill', en.kind === 'saved' ? '#2fbf71' : en.kind === 'partial' ? '#d9a441' : '#a3a3ad');
          tt.textContent = en.kind === 'lost' ? '✕' : '✓';
          g.appendChild(cc); g.appendChild(tt); sl.appendChild(g); settledMarks[en.id] = g;
        }
        var age = S.elapsed - en.at;
        g.setAttribute('opacity', age <= 4 ? '.92' : Math.max(0, .92 * (1 - (age - 4) / 2)).toFixed(2));
      });
      Object.keys(settledMarks).forEach(function (id) {
        if (!aliveS[id]) { try { settledMarks[id].remove(); } catch (e) {} delete settledMarks[id]; }
      });
    }
  }

  function sig() {
    if (!S) return '';
    return S.incs.map(function (i) { return i.id + (i.treating ? 't' : '') + (i.assigned || '-') + '+' + (i.slot2 || '-') + 'p' + i.present.length; }).join(',') +
      '|sel' + S.sel + '|' + S.teams.map(function (t) { return t.state; }).join(',');
  }

  function drawMsg() { var m = document.getElementById('shMsg'); if (m && S) m.textContent = S.msg; }

  function drawDynamic() {
    if (!S) return;
    var hud = document.getElementById('shHud');
    if (hud) hud.innerHTML = '⏱ ' + mmss(S.timeLeft) + ' · النقاط: ' + AR(S.score) +
      ' · <span style="color:var(--ok)">أنقذنا ' + AR(S.saved) + '</span> · <span style="color:var(--gold)">استقرت ' + AR(S.partial) + '</span> · <span style="color:var(--bad)">فقدنا ' + AR(S.lost) + '</span>';
    drawMsg();
    if (sig() !== lastSig) { lastSig = sig(); buildLists(); return; }
    /* in-place updates: bars, percents, statuses, team states */
    S.incs.forEach(function (inc) {
      var f = document.querySelector('[data-fill="' + inc.id + '"]');
      if (f) { f.style.width = Math.max(0, inc.state) + '%'; f.style.background = stateColor(inc.state); }
      var p = document.querySelector('[data-pct="' + inc.id + '"]');
      if (p) p.textContent = AR(Math.max(0, Math.round(inc.state))) + '٪';
      var card = document.querySelector('#shIncs [data-inc="' + inc.id + '"] .sh-istat');
      if (card) card.textContent = incStatus(inc);
    });
    var tw = document.getElementById('shTeams');
    if (tw) tw.querySelectorAll('[data-team]').forEach(function (btn) {
      var tm = S.teams[+btn.getAttribute('data-team')];
      btn.style.opacity = tm.state === 'idle' ? '1' : '.55';
      var s = btn.querySelector('.sh-tstat'); if (s) s.textContent = teamStatus(tm);
    });
    syncMarkers();
    syncMapFx();
  }

  /* ---------- end ---------- */
  async function endShift() {
    stopShift();
    if (!S) return;
    S.open = S.incs.length;
    saveBest(S.score);
    var g = await awardPts(S.score);
    var b = body(); if (!b) return;
    var rank = S.score >= 300 ? 'قائد مناوبة 🏅' : S.score >= 180 ? 'منسّق عمليات' : S.score >= 90 ? 'مسؤول غرفة' : 'محتاج تدريب أكتر';
    b.innerHTML =
      '<div class="card"><h3>🏁 انتهت المناوبة</h3>' +
      '<p style="line-height:2;font-size:17px">✅ حالات تم إنقاذها: <b>' + AR(S.saved) + '</b><br>' +
      '🟡 حالات مستقرة بصعوبة: <b>' + AR(S.partial) + '</b><br>' +
      '💔 حالات فقدناها: <b>' + AR(S.lost) + '</b>' +
      (S.open ? '<br>📋 بلاغات لسه مفتوحة لما الوقت خلص: <b>' + AR(S.open) + '</b>' : '') +
      '</p>' +
      '<p style="font-size:20px;font-weight:800">إجمالي النقاط: ' + AR(S.score) + ' — ' + rank + '</p>' +
      '<p style="line-height:1.9">أحسن نتيجة ليك: ' + AR(best()) + ' نقطة<br>' + note(g) + '</p>' +
      '<p style="line-height:1.9;color:var(--muted)">الحساب: إنقاذ ٣٠ نقطة · استقرار ١٥ · وبونص سرعة استجابة لحد ١٠ نقاط للحالة · وبونص تنسيق +٥ للبلاغات اللي احتاجت فريقين.</p>' +
      '<button class="btn btn-red" id="shAgain">🗺 مناوبة جديدة</button>' +
      '<button class="btn btn-dark" id="shBack">رجوع</button></div>';
    var ag = el('shAgain'); if (ag) ag.onclick = function () { play('click'); start(); };
    var bk = el('shBack'); if (bk) bk.onclick = function () { play('click'); menu(); };
  }

  /* ---------- wiring ---------- */
  try {
    var btn = (typeof el === 'function') ? el('btnShift') : null;
    if (btn) btn.onclick = function () {
      play('click');
      try { menu(); } catch (e) {}
      try { if (typeof show === 'function') show('scr-shift'); } catch (e) {}
    };
  } catch (e) {}
})();
