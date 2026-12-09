/* CODE 7 — وضع المناوبة (SHIFT MODE): مناوبة ١٠ دقائق في الزمن الحقيقي.
   غرفة عمليات على خريطة جنوب سيناء التخطيطية: بلاغات بتظهر في مدن مختلفة،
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
      '.sh-inc{margin-top:8px}';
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

  /* city: x/y on the schematic map (viewBox 0 0 400 470), travel = one-way seconds from El Tor HQ (gameplay-scaled) */
  var CITIES = {
    rassudr:   { name: 'رأس سدر',     x: 86,  y: 66,  travel: 70 },
    abuzenima: { name: 'أبو زنيمة',   x: 104, y: 138, travel: 50 },
    aburudeis: { name: 'أبو رديس',    x: 118, y: 208, travel: 35 },
    eltor:     { name: 'الطور',       x: 152, y: 300, travel: 10 },
    catherine: { name: 'سانت كاترين', x: 218, y: 232, travel: 55 },
    sharm:     { name: 'شرم الشيخ',   x: 222, y: 424, travel: 45 },
    dahab:     { name: 'دهب',         x: 302, y: 268, travel: 75 },
    nuweiba:   { name: 'نويبع',       x: 330, y: 168, travel: 95 },
    taba:      { name: 'طابا',        x: 348, y: 92,  travel: 110 }
  };

  /* incident pool: city, needed team type, title, severity 1..3 (decay speed) */
  var POOL = [
    { city: 'sharm',     type: 'med', sev: 2, title: 'حالة ضربة شمس وإجهاد حراري عند الشاطئ في شرم' },
    { city: 'dahab',     type: 'med', sev: 3, title: 'حادث طريق على طريق شرم–دهب: مصاب بنزيف في الرجل' },
    { city: 'eltor',     type: 'med', sev: 1, title: 'حالة إغماء في طابور توزيع بالطور' },
    { city: 'catherine', type: 'med', sev: 2, title: 'متسلق اتزحلق في جبل سانت كاترين: اشتباه كسر في الساق' },
    { city: 'nuweiba',   type: 'med', sev: 2, title: 'مصاب اتعوّر في مخيم على شاطئ نويبع وجرحه بينزف' },
    { city: 'aburudeis', type: 'med', sev: 1, title: 'عامل دوّار ومجهّد من الحر في موقع عمل بأبو رديس' },
    { city: 'rassudr',   type: 'med', sev: 3, title: 'حادث طريق عند مدخل رأس سدر: مصاب فاقد الوعي وتنفسه ضعيف' },
    { city: 'taba',      type: 'med', sev: 1, title: 'سائحة اتعوّرت في رجلها على شاطئ طابا' },
    { city: 'sharm',     type: 'med', sev: 3, title: 'مصاب خرج من المية في شرم: تنفسه ضعيف ومحتاج تقييم ونقل فوري' },
    { city: 'dahab',     type: 'med', sev: 2, title: 'طفل اتحرق بمية سخنة في مخيم بدهب — التبريد بمية جارية ٢٠ دقيقة' },
    { city: 'eltor',     type: 'sup', sev: 2, title: 'أسر في نقطة إيواء بالطور محتاجة بطاطين ومياه شرب' },
    { city: 'catherine', type: 'sup', sev: 3, title: 'سيل قطع الطريق عن قرية قرب سانت كاترين: أسر محتاجة مياه وأكل وبطاطين' },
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

  /* ---------- schematic map (built once per game) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function mapSVG() {
    var pins = '', routes = '';
    Object.keys(CITIES).forEach(function (k) {
      var c = CITIES[k];
      if (k !== 'eltor') routes += '<line x1="152" y1="300" x2="' + c.x + '" y2="' + c.y + '" stroke="#3d3d47" stroke-width="1" stroke-dasharray="3 4" opacity=".55"/>';
      var hq = k === 'eltor';
      pins += '<g>' +
        '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + (hq ? 9 : 6) + '" fill="' + (hq ? '#e8112d' : '#26262c') + '" stroke="' + (hq ? '#d9a441' : '#8a8a95') + '" stroke-width="' + (hq ? 2.5 : 1.5) + '"/>' +
        (hq ? '<text x="' + c.x + '" y="' + (c.y + 4) + '" text-anchor="middle" font-size="10" fill="#fff">⭐</text>' : '') +
        '<text x="' + c.x + '" y="' + (c.y - (hq ? 15 : 12)) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="#f4f4f5" style="paint-order:stroke" stroke="#0b0b0d" stroke-width="3">' + c.name + (hq ? ' — المقر' : '') + '</text>' +
        '</g>';
    });
    return '<svg class="sh-map" id="shSvg" viewBox="0 0 400 470" role="img" aria-label="خريطة جنوب سيناء التخطيطية">' +
      '<rect x="0" y="0" width="400" height="470" fill="#0c1a24"/>' +
      '<text x="30" y="270" font-size="12" fill="#5f8296" transform="rotate(-90 30 270)" text-anchor="middle">خليج السويس</text>' +
      '<text x="386" y="215" font-size="12" fill="#5f8296" transform="rotate(90 386 215)" text-anchor="middle">خليج العقبة</text>' +
      '<polygon points="60,40 170,16 300,24 356,58 368,98 346,166 326,232 308,296 268,376 228,446 204,428 168,360 140,308 118,238 100,172 74,112 52,64" fill="#1b1b21" stroke="#45454f" stroke-width="1.5"/>' +
      '<path d="M196 258 L218 224 L240 258 Z M228 262 L246 234 L262 262 Z" fill="#26262e" stroke="#3d3d47" stroke-width="1"/>' +
      routes + pins +
      '<g id="shMarkers"></g>' +
      '</svg>' +
      '<p class="footer-note" style="text-align:center">خريطة تخطيطية تقريبية لجنوب سيناء — ليست خريطة ملاحية</p>';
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
      '<br>٤- الهدف: العلاج يخلص وحالة المصاب لسه فوق النص. كل ما استجابتك أسرع، البونص أكبر.</p></div>' +
      '<div class="card"><h3>الفرق</h3><p style="line-height:2;margin:0">' +
      TEAMS.map(function (t) { return t.icon + ' <b>' + t.name + '</b>: ' + t.desc; }).join('<br>') +
      '</p><p style="line-height:1.9;color:var(--muted)">دور الهلال: نستجيب، نعالج، ننقل، وندعم — من نقطة آمنة، ومن غير دخول مناطق الخطر.</p></div>' +
      '<button class="btn btn-red" id="shGo">🚨 ابدأ المناوبة<small style="display:block;font-weight:400">أعلى نتيجة ليك: ' + AR(best()) + ' نقطة</small></button>';
    var go = el('shGo'); if (go) go.onclick = function () { play('click'); start(); };
  }

  /* ---------- game ---------- */
  var S = null;      /* shift state */
  var markers = {};  /* incident id -> SVG <g> */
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
      bornAt: S.elapsed, treating: false, assigned: null, bonus: 0
    };
    S.incs.push(inc); S.spawned++;
    S.msg = '📞 بلاغ جديد في ' + CITIES[tpl.city].name + ': «' + tpl.title + '» — محتاج ' + teamByKey(tpl.type).icon + ' ' + teamByKey(tpl.type).name;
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
      sel: null, seq: 0, spawned: 0, deck: sh(POOL),
      nextSpawn: fast ? 0 : 5, msg: 'المناوبة بدأت.. استنى أول بلاغ 📞 وخلّي عينك على الخريطة', lastTick: Date.now()
    };
    markers = {}; lastSig = '';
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
    S.msg = 'اخترت بلاغ ' + CITIES[inc.city].name + ': «' + inc.title + '» — محتاج ' + t.icon + ' ' + t.name + '. دوس على الفريق 👇';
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
    if (inc.assigned) { S.msg = 'في فريق متجه للحالة دي خلاص 🚗'; drawMsg(); return; }
    var travel = CITIES[inc.city].travel;
    var resp = S.elapsed - inc.bornAt;
    inc.bonus = resp <= 20 ? 10 : (resp <= 40 ? 5 : 0);
    inc.assigned = team.k;
    team.state = 'out'; team.remain = travel; team.travel = travel; team.incId = inc.id; team.city = inc.city;
    S.msg = meta.icon + ' ' + meta.name + ' اتحرك لـ' + CITIES[inc.city].name + '.. الوصول كمان ~' + AR(travel) + ' ثانية' +
      (inc.bonus > 0 ? ' — استجابة سريعة! بونص +' + AR(inc.bonus) + ' لو الحالة اتحلت ✅' : '');
    S.sel = null; play('click');
    lastSig = ''; buildLists();
  }

  function resolveLost(inc, why) {
    S.lost++;
    S.msg = '💔 فقدنا الحالة في ' + CITIES[inc.city].name + ': «' + inc.title + '»' + (why || '');
    play('flatline');
    S.teams.forEach(function (tm) {
      if (tm.incId === inc.id && (tm.state === 'out' || tm.state === 'treat')) {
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
    pts += inc.bonus || 0;
    S.score += pts;
    S.msg = txt + ' في ' + CITIES[inc.city].name + ': «' + inc.title + '» — +' + AR(pts) + ' نقطة' + (inc.bonus ? ' (منها بونص سرعة +' + AR(inc.bonus) + ')' : '');
    team.state = 'back'; team.remain = team.travel; team.incId = null;
    S.incs = S.incs.filter(function (x) { return x.id !== inc.id; });
  }

  function teamArrive(team) {
    var inc = S.incs.find(function (x) { return x.id === team.incId; });
    if (!inc) { team.state = 'back'; team.remain = team.travel; team.incId = null; return; }
    if (inc.type !== team.k) {
      var need = teamByKey(inc.type), got = teamByKey(team.k);
      S.msg = '😖 وصل ' + got.icon + ' ' + got.name + ' لـ' + CITIES[inc.city].name + ' واكتشف إن البلاغ محتاج ' + need.icon + ' ' + need.name + '.. راجع المقر والوقت ضاع!';
      play('wrong');
      inc.assigned = null;
      team.state = 'back'; team.remain = team.travel; team.incId = null;
      return;
    }
    inc.treating = true;
    team.state = 'treat';
    team.remain = 12 + inc.sev * 3 + Math.floor(Math.random() * 3); /* ~15–23s */
    S.msg = teamByKey(team.k).icon + ' ' + teamByKey(team.k).name + ' وصل ' + CITIES[inc.city].name + ' وبدأ العلاج.. الحالة بتستقر ببطء، ما تخليهاش توصل صفر';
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
        if (tm.state === 'idle') return;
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
    if (tm.state === 'treat') return '🩺 بيعالج — فاضل ' + AR(Math.max(0, Math.ceil(tm.remain))) + ' ث';
    return '↩ راجع المقر — فاضل ' + AR(Math.max(0, Math.ceil(tm.remain))) + ' ث';
  }
  function incStatus(inc) {
    if (inc.treating) return '🩺 الفريق بيعالج دلوقتي';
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
    tw.querySelectorAll('[data-team]').forEach(function (btn) { btn.onclick = function () { dispatch(+btn.getAttribute('data-team')); }; });
    if (!S.incs.length) {
      iw.innerHTML = '<div class="card"><p style="text-align:center;opacity:.75;margin:0">مفيش بلاغات مفتوحة دلوقتي.. استنى اللي جاي 📞</p></div>';
    } else {
      iw.innerHTML = S.incs.map(function (inc) {
        var c = CITIES[inc.city], t = teamByKey(inc.type);
        return '<button class="btn sh-inc ' + (S.sel === inc.id ? 'btn-red' : 'btn-dark') + '" data-inc="' + inc.id + '" style="text-align:right;width:100%">' +
          t.icon + ' <b>' + inc.title + '</b>' +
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
        var pulse = document.createElementNS(SVGNS, 'circle');
        pulse.setAttribute('cx', c.x); pulse.setAttribute('cy', c.y); pulse.setAttribute('r', 9);
        pulse.setAttribute('fill', '#e8112d'); pulse.setAttribute('class', 'sh-pulse');
        var core = document.createElementNS(SVGNS, 'circle');
        core.setAttribute('cx', c.x); core.setAttribute('cy', c.y); core.setAttribute('r', 8.5);
        core.setAttribute('fill', '#e8112d'); core.setAttribute('stroke', '#fff'); core.setAttribute('stroke-width', '1.2');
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

  function sig() {
    if (!S) return '';
    return S.incs.map(function (i) { return i.id + (i.treating ? 't' : '') + (i.assigned || '-'); }).join(',') +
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
      '<p style="line-height:1.9;color:var(--muted)">الحساب: إنقاذ ٣٠ نقطة · استقرار ١٥ · وبونص سرعة استجابة لحد ١٠ نقاط للحالة.</p>' +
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
