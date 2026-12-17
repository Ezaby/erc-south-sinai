/* CODE 7 — قائد مخيم (Camp Leader simulation)
   Module: campsim.js — self-contained IIFE. Screen: scr-camp, body: campBody, tile: btnCamp.
   Empire/Lords-style camp management with Sphere rules as game physics:
   3.5 m²/person covered, 15 L water/person/day, 1 toilet/20, isolation separate,
   toilets downhill & ≥30 m from water source. Days advance; each day 2 decisions
   (two-tap: preview then confirm) + nightly resource/indicator simulation.
   Voice: NO AI volunteer voice. Reaction slots are ready (CAMP_VOICE map, empty)
   for the real camp-leader volunteer to record later; text reactions show meanwhile.
   Graphics: rich canvas camp map (tents, buildings, roads, people, vehicles,
   day/night, rain, shadows) + existing realistic scene art as event backdrops,
   lazy-loaded. Points via window.c7Award (improvement over best only). */
(function () {
  'use strict';

  /* ---------- screen + tile registration (guarded, weekly.js pattern) ---------- */
  try {
    if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-camp') === -1) SCREENS.push('scr-camp');
  } catch (e) {}
  try {
    if (!document.getElementById('scr-camp')) {
      var sec = document.createElement('section');
      sec.id = 'scr-camp'; sec.className = 'screen hidden';
      sec.innerHTML = '<div class="topbar"><div class="brand"><img src="assets/logo.png" alt=""> قائد مخيم</div>' +
        '<button class="icon-btn" id="btnQuitCamp" title="رجوع">✕</button></div><div id="campBody"></div>';
      var anchor = document.getElementById('scr-weekly') || document.getElementById('scr-sim');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      else document.body.appendChild(sec);
      var qb = document.getElementById('btnQuitCamp');
      if (qb) qb.onclick = function () {
        click(); stopMap();
        try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
        try { show('scr-home'); } catch (e) {}
      };
    }
    if (!document.getElementById('btnCamp')) {
      var list = document.querySelector('#panel-home .feat-list');
      if (list) {
        var tile = document.createElement('button');
        tile.className = 'feat'; tile.id = 'btnCamp';
        tile.innerHTML = '<img class="feat-art" src="assets/safe-scene-flood.webp" alt="" loading="lazy" onerror="this.remove()">' +
          '<span class="feat-shade"></span><span class="feat-chip">محاكاة إدارة</span>' +
          '<span class="feat-body"><span class="feat-title">⛺ قائد مخيم</span>' +
          '<span class="feat-hook">انت قائد مخيم إيواء — خريطة حية وموارد وقرارات كل يوم بمعايير سفير</span></span>';
        list.appendChild(tile);
      }
    }
  } catch (e) {}

  /* ---------- helpers ---------- */
  function elG(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function ar(n) {
    try { if (typeof AR === 'function') return AR(n); } catch (e) {}
    return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function escG(x) {
    try { if (typeof esc === 'function') return esc(x); } catch (e) {}
    return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  function playSnd(n) { try { if (typeof snd === 'function') snd(n); } catch (e) {} }
  function userId() { try { return (typeof ME !== 'undefined' && ME && ME.userId) ? ME.userId : 'guest'; } catch (e) { return 'guest'; } }
  function body() { return elG('campBody'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sh(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* Voice slots for the real camp-leader volunteer (record later, never AI).
     Fill with audio paths when recordings arrive: {good:'audio/camp-good.mp3', ...} */
  var CAMP_VOICE = { good: null, bad: null, warn: null, win: null };
  function campVoice(kind) {
    var src = CAMP_VOICE[kind];
    if (!src) return; /* silent until the real volunteer records */
    try { var a = new Audio(src); a.play().catch(function () {}); } catch (e) {}
  }

  /* ================= GAME DATA =================
     Sphere constants: covered 3.5 m²/person; water 15 L/person/day;
     toilet 1/20 (acute 1/50); isolation separate with own toilets;
     toilets downhill ≥30 m from water. Indicators 0..100. */
  var SPHERE = { m2: 3.5, waterL: 15, perToilet: 20 };

  /* Zones on the map (relative coords 0..100 x, 0..62 y) */
  var ZONES = [
    { id: 'housing', name: 'السكن', icon: '⛺', x: 4, y: 6, w: 44, h: 34, color: '#2e5e8c' },
    { id: 'water', name: 'المياه', icon: '💧', x: 54, y: 6, w: 18, h: 16, color: '#1b7f9e' },
    { id: 'kitchen', name: 'المطبخ', icon: '🍲', x: 76, y: 6, w: 20, h: 16, color: '#b06a1e' },
    { id: 'medical', name: 'النقطة الطبية', icon: '✚', x: 54, y: 26, w: 18, h: 14, color: '#a31e34' },
    { id: 'store', name: 'المخزن', icon: '📦', x: 76, y: 26, w: 20, h: 14, color: '#5c5c66' },
    { id: 'toilets', name: 'الحمامات', icon: '🚻', x: 4, y: 46, w: 26, h: 13, color: '#4a7c59' },
    { id: 'isolation', name: 'العزل', icon: '🏥', x: 72, y: 46, w: 24, h: 13, color: '#7a3b8f' }
  ];

  /* Decisions: each option carries visible consequence + indicator/resource deltas.
     Correct option position is shuffled at runtime; option text lengths are kept
     comparable so longest-answer and always-first strategies fail. */
  var EVENTS = [
    { id: 'arrive1', day: 1, img: 'assets/safe-scene-crowd.webp', title: 'أول وصول',
      text: 'وصلت ٤٠ أسرة نازحة من السيول، والمخيم لسه بيجهز. أول خطوة؟',
      opts: [
        { t: 'تسجيل وتصنيف الأسر أولًا', fx: { health: 4, morale: 5, safety: 4, privacy: 3 }, react: 'التسجيل الأول يعني كل أسرة معروفة واحتياجها واضح.', good: true },
        { t: 'تسكين سريع في أي مكان فاضي جوه المخيم من غير انتظار', fx: { health: -3, morale: -2, safety: -4, privacy: -6 }, react: 'الفوضى الأولى بتفضل تلاحقك طول المخيم.' },
        { t: 'توزيع أكل ومياه على الكل قبل أي خطوة تانية خالص', fx: { health: 1, morale: 3, safety: -3, privacy: -2 }, react: 'الشبع مهم، بس من غير تسجيل التوزيع هيتكرر ويضيع.' }
      ] },
    { id: 'toilets-place', day: 1, img: 'assets/safe-scene-flood.webp', title: 'مكان الحمامات',
      text: 'هتركب حمامات متنقلة. الأرض بتنحدر من الشمال للجنوب، ومصدر المياه شمالي.',
      opts: [
        { t: 'جنوب المخيم أسفل الانحدار', fx: { health: 7, morale: 2, safety: 3, privacy: 2 }, react: 'حمامات أسفل مصدر المياه وبعيد ٣٠ متر على الأقل — دي قاعدة سفير.', good: true },
        { t: 'جنب خزان المياه على طول عشان الغسيل والتنضيف يبقوا سهلين', fx: { health: -9, morale: 0, safety: -3, privacy: 0 }, react: 'قرب الحمامات من المياه طريق مباشر للأوبئة.' },
        { t: 'في قلب السكن عشان قريبة من الكل', fx: { health: -4, morale: 2, safety: -2, privacy: -5 }, react: 'القرب مريح، بس الريحة والعدوى والخصوصية بيدفعوا التمن.' }
      ] },
    { id: 'rain', day: 2, img: 'assets/safe-scene-flood.webp', title: 'مطر وسيول', weather: 'rain',
      text: 'الأرصاد: مطر غزير الليلة، ومجرى سيل بيعدي شرق المخيم.',
      opts: [
        { t: 'نقل الخيام المنخفضة وحفر صرف', fx: { health: 5, morale: 4, safety: 8, privacy: 0 }, res: { volunteers: -2 }, react: 'الصرف قبل المطر بيحمي الخيام والمياه من التلوث.', good: true },
        { t: 'توزيع مشمعات بلاستيك على كل خيمة وتثبيتها كويس وخلاص', fx: { health: -2, morale: 2, safety: -4, privacy: 0 }, res: { blankets: -10 }, react: 'المشمع بيحمي السقف، بس المياه هتتجمع تحت الخيمة.' },
        { t: 'الانتظار ونشوف المطر هيعمل إيه', fx: { health: -6, morale: -5, safety: -9, privacy: -2 }, react: 'السيل ما بيستناش. الخيام المنخفضة غرقت.' }
      ] },
    { id: 'water-cut', day: 2, img: 'assets/safe-scene-convoy.webp', title: 'انقطاع المياه',
      text: 'الشبكة قطعت، والخزان فيه مياه يوم واحد بس بالمعدل الطبيعي.',
      opts: [
        { t: 'طلب تانكر وتقنين عادل', fx: { health: 4, morale: 3, safety: 4, privacy: 0 }, res: { water: 1500 }, react: '١٥ لتر للفرد معيار سفير، والتقنين العادل بيحفظ الثقة.', good: true },
        { t: 'توزيع المياه المتاحة على الأسر الأقرب للخزان عشان السرعة', fx: { health: -3, morale: -8, safety: -4, privacy: 0 }, react: 'التوزيع غير العادل بيولع التوتر في المخيم.' },
        { t: 'إلغاء الغسيل والحمامات لحد ما ترجع', fx: { health: -8, morale: -4, safety: -2, privacy: -3 }, react: 'النظافة خط الدفاع الأول ضد الأوبئة، ما بتتلغيش.' }
      ] },
    { id: 'sick', day: 3, img: 'assets/safe-scene-incident.webp', title: 'حالات إسهال',
      text: 'ظهرت حالات إسهال في بلوكين، ولسه مش معروف السبب.',
      opts: [
        { t: 'عزل الحالات وفحص المياه', fx: { health: 8, morale: 3, safety: 5, privacy: 2 }, react: 'عزل منفصل بحمامات خاصة وفحص مصدر المياه — احتواء صح.', good: true },
        { t: 'علاج الحالات في خيامها وسط أسرها مع متابعة طبية دورية', fx: { health: -8, morale: -2, safety: -4, privacy: -3 }, react: 'الاختلاط نشر العدوى لبلوكات تانية.' },
        { t: 'إغلاق المخيم ومنع الخروج والدخول', fx: { health: -2, morale: -9, safety: -3, privacy: -2 }, react: 'الحصار من غير عزل وفحص ما بيوقفش العدوى جوه.' }
      ] },
    { id: 'cold', day: 3, img: 'assets/safe-scene-briefing.webp', title: 'موجة برد', weather: 'cold',
      text: 'الليلة الحرارة هتنزل لـ ٦ درجات، والبطاطين أقل من عدد الأفراد.',
      opts: [
        { t: 'الأولوية للمسنين والرضع والمرضى', fx: { health: 6, morale: 5, safety: 3, privacy: 1 }, res: { blankets: -20 }, react: 'الأضعف أولًا — دي قاعدة التوزيع في الطوارئ.', good: true },
        { t: 'بطانية واحدة لكل خيمة بالتساوي التام بين كل الأسر', fx: { health: -3, morale: 1, safety: -2, privacy: 0 }, res: { blankets: -20 }, react: 'المساواة الشكلية ظلمت اللي جسمه ما بيتحملش البرد.' },
        { t: 'تجميع الكل في قاعة واحدة للتدفئة', fx: { health: -5, morale: -3, safety: -4, privacy: -8 }, react: 'الزحمة نشرت عدوى التنفس وضيعت الخصوصية.' }
      ] },
    { id: 'lost-kid', day: 4, img: 'assets/safe-scene-crowd.webp', title: 'طفل تايه',
      text: 'أم بتصرخ: ابنها ٥ سنين مش لاقياه من ساعة.',
      opts: [
        { t: 'نقطة لم شمل وفرق بحث', fx: { health: 2, morale: 8, safety: 7, privacy: 2 }, res: { volunteers: -2 }, react: 'لم الشمل من أول يوم، ونقطة ثابتة معروفة لكل الأسر.', good: true },
        { t: 'إعلان متكرر في الميكروفون وانتظار رجوعه من نفسه', fx: { health: 0, morale: -4, safety: -6, privacy: 0 }, react: 'الانتظار مع طفل صغير مخاطرة ما تتاخدش.' },
        { t: 'إرسال الأم تدور بنفسها في المخيم', fx: { health: -1, morale: -7, safety: -7, privacy: 0 }, react: 'الأم المذعورة لوحدها مش خطة بحث.' }
      ] },
    { id: 'rumor', day: 4, img: 'assets/safe-scene-briefing.webp', title: 'شائعة',
      text: 'شائعة منتشرة: «المساعدات هتتوقف بكرة»، والناس بتتزاحم على المخزن.',
      opts: [
        { t: 'بيان واضح بمواعيد التوزيع', fx: { health: 1, morale: 8, safety: 6, privacy: 1 }, react: 'المعلومة الصادقة بمواعيد ثابتة بتقتل الشائعة.', good: true },
        { t: 'توزيع استثنائي فوري من المخزن لتهدئة الناس المتزاحمة', fx: { health: -1, morale: 2, safety: -5, privacy: 0 }, res: { food: -60 }, react: 'التوزيع تحت الضغط كافأ الزحمة وخلص المخزون بدري.' },
        { t: 'تجاهل الشائعة لحد ما تهدى لوحدها', fx: { health: -2, morale: -8, safety: -7, privacy: 0 }, react: 'الشائعة كبرت والزحمة بقت اشتباك عند المخزن.' }
      ] },
    { id: 'arrive2', day: 5, img: 'assets/safe-scene-convoy.webp', title: 'وصول مفاجئ',
      text: 'وصلت ٦٠ أسرة جديدة بالليل، والمساحة المغطاة قربت تخلص.',
      opts: [
        { t: 'توسيع منظم ببلوك جديد', fx: { health: 5, morale: 5, safety: 5, privacy: 4 }, res: { volunteers: -3, blankets: -30 }, react: '٣.٥ متر للفرد حد أدنى، والتوسيع بخدماته مش خيام بس.', good: true },
        { t: 'حشر الأسر الجديدة جوه الخيام الموجودة لحد ما ييجي حل', fx: { health: -7, morale: -6, safety: -5, privacy: -9 }, react: 'الكثافة الزايدة يعني مرض وتوتر وانعدام خصوصية.' },
        { t: 'إسكانهم في المطبخ والمخزن مؤقتًا', fx: { health: -4, morale: -3, safety: -6, privacy: -6 }, react: 'تعطيل المطبخ والمخزن ضرب أكل المخيم كله.' }
      ] },
    { id: 'blankets', day: 5, img: 'assets/safe-scene-emblem.webp', title: 'نقص بطاطين',
      text: 'شحنة البطاطين اتأخرت، والمتاح يكفي نص المخيم بس.',
      opts: [
        { t: 'طلب عاجل من الفرع وأولويات', fx: { health: 4, morale: 4, safety: 3, privacy: 1 }, react: 'تتصل بمدير الفرع وقائد الفريق، والتوزيع بالأولوية لحد الشحنة.', good: true },
        { t: 'بيع البطاطين بسعر رمزي للتنظيم', fx: { health: -4, morale: -9, safety: -4, privacy: 0 }, react: 'المساعدة الإنسانية ما بتتباعش، والثقة انهارت.' },
        { t: 'حجز البطاطين المتاحة للي بيشتغل ويساعد في إدارة المخيم', fx: { health: -5, morale: -8, safety: -3, privacy: -2 }, react: 'ربط المساعدة بالشغل إقصاء للأضعف اللي ما يقدرش.' }
      ] },
    { id: 'privacy', day: 6, img: 'assets/safe-scene-checkpoint.webp', title: 'خصوصية النساء',
      text: 'شكاوى: حمامات النساء بلا إضاءة ولا قفل، والطريق لها مكشوف.',
      opts: [
        { t: 'إضاءة وأقفال وفواصل ساترة', fx: { health: 3, morale: 7, safety: 8, privacy: 9 }, res: { volunteers: -1 }, react: 'حمام آمن مضيء بقفل داخلي معيار حماية مش رفاهية.', good: true },
        { t: 'جدول مواعيد منفصلة تمامًا للنساء والرجال على مدار اليوم', fx: { health: 0, morale: -2, safety: -3, privacy: -4 }, react: 'الجدول ما بيصلحش قفل مكسور وطريق مظلم.' },
        { t: 'نقل حمامات النساء لأطراف المخيم', fx: { health: -2, morale: -5, safety: -8, privacy: 2 }, react: 'البعد عن السكن خطر أمان أكبر من المشكلة الأصلية.' }
      ] },
    { id: 'fire', day: 6, img: 'assets/safe-scene-armed.webp', title: 'خطر حريق', weather: 'wind',
      text: 'رياح قوية، وأسر بتطبخ جنب الخيام بمواقد مكشوفة.',
      opts: [
        { t: 'منطقة طبخ منفصلة وفواصل حريق', fx: { health: 3, morale: 3, safety: 9, privacy: 1 }, res: { volunteers: -2 }, react: 'فاصل ٣٠ متر كل ٣٠٠ متر وطبخ بعيد عن السكن — أمان حريق.', good: true },
        { t: 'منع الطبخ تمامًا في المخيم كله', fx: { health: -3, morale: -7, safety: 2, privacy: 0 }, react: 'المنع الكلي خلى الناس تطبخ سرًا في أماكن أخطر.' },
        { t: 'توزيع طفايات حريق على البلوكات وترك الطبخ زي ما هو', fx: { health: -2, morale: 1, safety: -6, privacy: 0 }, react: 'الطفاية علاج بعد الحريق، والوقاية فصل وفواصل.' }
      ] }
  ];

  /* ================= STATE ================= */
  var S = null;
  function newGame() {
    return {
      day: 1, maxDay: 6, people: 160, families: 40,
      ind: { health: 70, morale: 65, safety: 68, privacy: 60 },
      res: { water: 3600, food: 900, blankets: 220, volunteers: 14, toilets: 10, covered: 700 },
      weather: 'clear', phase: 'intro', evIdx: 0, decisions: [], score: 0, goodCount: 0,
      log: []
    };
  }
  function sphereCheck() {
    var need = {
      covered: Math.ceil(S.people * SPHERE.m2),
      waterDay: S.people * SPHERE.waterL,
      toilets: Math.ceil(S.people / SPHERE.perToilet),
      foodDay: S.people /* 1 ration/person/day in game units */
    };
    return {
      need: need,
      coveredOk: S.res.covered >= need.covered,
      waterOk: S.res.water >= need.waterDay,
      toiletsOk: S.res.toilets >= need.toilets,
      blanketsOk: S.res.blankets >= S.people
    };
  }

  /* ================= CANVAS MAP (rich, animated) ================= */
  var raf = null, peopleDots = [], vehicles = [], rainDrops = [], t0 = 0;
  function stopMap() { if (raf) cancelAnimationFrame(raf); raf = null; }
  function seedActors() {
    peopleDots = []; vehicles = []; rainDrops = [];
    for (var i = 0; i < 46; i++) peopleDots.push({
      x: 6 + Math.random() * 88, y: 10 + Math.random() * 46,
      vx: (Math.random() - .5) * .05, vy: (Math.random() - .5) * .03,
      c: ['#e8e3d8', '#c94f4f', '#4f7fc9', '#e8b84b', '#7fc94f'][i % 5], ph: Math.random() * 6.28
    });
    vehicles.push({ x: -8, y: 42.5, v: .09, c: '#d8d8de', tanker: true });
    vehicles.push({ x: 104, y: 44.5, v: -.06, c: '#b3202e', tanker: false });
    for (var j = 0; j < 130; j++) rainDrops.push({ x: Math.random(), y: Math.random(), s: .5 + Math.random() });
  }
  function drawMap(cv, ts) {
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var W = cv.width, H = cv.height, u = W / 100, v = H / 62;
    var night = S && S.phase === 'night';
    /* ground */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    if (night) { g.addColorStop(0, '#1a2233'); g.addColorStop(1, '#232b3d'); }
    else if (S && S.weather === 'rain') { g.addColorStop(0, '#5a6a72'); g.addColorStop(1, '#6e7d6a'); }
    else { g.addColorStop(0, '#c9b183'); g.addColorStop(1, '#a98f63'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* ground texture patches */
    ctx.globalAlpha = .12;
    for (var i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 ? '#000' : '#fff';
      ctx.beginPath(); ctx.ellipse(((i * 37) % 100) * u, ((i * 23) % 62) * v, 7 * u, 2.6 * v, .4, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    /* roads */
    ctx.strokeStyle = night ? '#39415a' : '#8a7a5c'; ctx.lineCap = 'round';
    ctx.lineWidth = 3.2 * v; ctx.beginPath(); ctx.moveTo(0, 43.5 * v); ctx.lineTo(W, 43.5 * v); ctx.stroke();
    ctx.lineWidth = 2.2 * v; ctx.beginPath(); ctx.moveTo(51 * u, 0); ctx.lineTo(51 * u, H); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = .35 * v; ctx.setLineDash([2 * u, 2 * u]);
    ctx.beginPath(); ctx.moveTo(0, 43.5 * v); ctx.lineTo(W, 43.5 * v); ctx.stroke(); ctx.setLineDash([]);
    /* zones */
    ZONES.forEach(function (z) {
      ctx.fillStyle = z.color + (night ? '55' : '33');
      ctx.strokeStyle = z.color; ctx.lineWidth = Math.max(1, .28 * u);
      roundRect(ctx, z.x * u, z.y * v, z.w * u, z.h * v, 1.6 * u); ctx.fill(); ctx.stroke();
    });
    /* tents in housing (rows, shadows, lit windows at night) */
    var tents = clamp(Math.round(S ? S.families / 2 : 20), 8, 42);
    for (var k = 0; k < tents; k++) {
      var col = k % 7, row = Math.floor(k / 7);
      var tx = (7 + col * 5.9) * u, ty = (10 + row * 5.2) * v, tw = 4.6 * u, th = 3.6 * v;
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.ellipse(tx + tw / 2, ty + th, tw / 2, th / 5, 0, 0, 6.29); ctx.fill();
      var tg = ctx.createLinearGradient(tx, ty, tx + tw, ty);
      tg.addColorStop(0, night ? '#8d99b5' : '#e8e2d2'); tg.addColorStop(.5, night ? '#aeb9cf' : '#f7f2e2'); tg.addColorStop(1, night ? '#77839e' : '#cfc4a8');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.moveTo(tx, ty + th); ctx.lineTo(tx + tw / 2, ty); ctx.lineTo(tx + tw, ty + th); ctx.closePath(); ctx.fill();
      ctx.fillStyle = night ? '#ffd76a' : 'rgba(90,70,50,.75)';
      ctx.beginPath(); ctx.moveTo(tx + tw * .38, ty + th); ctx.lineTo(tx + tw / 2, ty + th * .45); ctx.lineTo(tx + tw * .62, ty + th); ctx.closePath(); ctx.fill();
    }
    /* buildings: kitchen/store/medical/isolation blocks */
    building(ctx, 78, 8.5, 16, 11, night ? '#6b5636' : '#c8a06a', u, v, night);
    building(ctx, 78, 28.5, 16, 9, night ? '#4c4c58' : '#9a9aa2', u, v, night);
    building(ctx, 56, 28.5, 14, 9, night ? '#7d879c' : '#e6e6ea', u, v, night);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(62.4 * u, 30 * v, 1.2 * u, 4 * v); ctx.fillRect(61 * u, 31.4 * v, 4 * u, 1.2 * v);
    building(ctx, 75, 48, 18, 9, night ? '#5d4a6e' : '#b79ac9', u, v, night);
    /* water tanks */
    [58, 65].forEach(function (wx) {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse((wx + 2.4) * u, 19.6 * v, 2.6 * u, .8 * v, 0, 0, 6.29); ctx.fill();
      var wg = ctx.createLinearGradient(wx * u, 0, (wx + 5) * u, 0);
      wg.addColorStop(0, '#2a7fa8'); wg.addColorStop(.5, '#4db3dd'); wg.addColorStop(1, '#1f6589');
      ctx.fillStyle = wg; roundRect(ctx, wx * u, 9 * v, 5 * u, 10.5 * v, 1 * u); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect((wx + .7) * u, 9.6 * v, .9 * u, 9 * v);
    });
    /* toilets row */
    for (var q = 0; q < 6; q++) {
      var qx = (6 + q * 3.9) * u, qy = 49 * v;
      ctx.fillStyle = night ? '#3f5c48' : '#5e8f6e'; roundRect(ctx, qx, qy, 3.2 * u, 7 * v, .5 * u); ctx.fill();
      ctx.fillStyle = night ? '#2c4433' : '#48755a'; ctx.fillRect(qx, qy, 3.2 * u, 1.4 * v);
    }
    /* lamps */
    if (night) {
      [[25, 43], [51, 20], [85, 43], [51, 55]].forEach(function (p) {
        var rg = ctx.createRadialGradient(p[0] * u, p[1] * v, 0, p[0] * u, p[1] * v, 9 * u);
        rg.addColorStop(0, 'rgba(255,205,90,.5)'); rg.addColorStop(1, 'rgba(255,205,90,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p[0] * u, p[1] * v, 9 * u, 0, 6.29); ctx.fill();
      });
    }
    /* people */
    peopleDots.forEach(function (p) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 3 || p.x > 97) p.vx *= -1;
      if (p.y < 5 || p.y > 59) p.vy *= -1;
      var bob = Math.sin(ts / 180 + p.ph) * .18;
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.beginPath(); ctx.ellipse(p.x * u, (p.y + 1.15) * v, .55 * u, .22 * v, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = p.c; roundRect(ctx, (p.x - .45) * u, (p.y + bob) * v, .9 * u, 1.15 * v, .4 * u); ctx.fill();
      ctx.fillStyle = '#d9a878'; ctx.beginPath(); ctx.arc(p.x * u, (p.y - .35 + bob) * v, .42 * u, 0, 6.29); ctx.fill();
    });
    /* vehicles (support pickup + water tanker, never ambulance) */
    vehicles.forEach(function (veh) {
      veh.x += veh.v;
      if (veh.x > 112) veh.x = -12; if (veh.x < -12) veh.x = 112;
      var vx = veh.x * u, vy = (veh.y) * v, dir = veh.v > 0 ? 1 : -1;
      ctx.save(); ctx.translate(vx, vy); ctx.scale(dir, 1);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 1.7 * v, 4.4 * u, .5 * v, 0, 0, 6.29); ctx.fill();
      if (veh.tanker) {
        var tg2 = ctx.createLinearGradient(-4 * u, 0, 2 * u, 0);
        tg2.addColorStop(0, '#9fb6c4'); tg2.addColorStop(.5, '#e8f2f8'); tg2.addColorStop(1, '#8aa4b4');
        ctx.fillStyle = tg2; roundRect(ctx, -4.2 * u, -1.5 * v, 6.4 * u, 2.6 * v, 1.2 * u); ctx.fill();
        ctx.fillStyle = '#2a7fa8'; ctx.font = 'bold ' + (1.5 * v) + 'px sans-serif'; ctx.fillText('مياه', -2.6 * u, .4 * v);
      } else {
        ctx.fillStyle = veh.c; roundRect(ctx, -4.2 * u, -1.2 * v, 6.2 * u, 2.3 * v, .6 * u); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1 * u, -.1 * v, 1.05 * u, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(-1 * u, -.1 * v, .72 * u, .6, 5.7); ctx.arc(-.55 * u, -.1 * v, .58 * u, 5.7, .6, true); ctx.fill();
      }
      ctx.fillStyle = night ? '#5a6a86' : '#cfe4ef'; roundRect(ctx, 2.2 * u, -1.7 * v, 2 * u, 2.8 * v, .5 * u); ctx.fill();
      ctx.fillStyle = '#222'; [-2.6, 2.8].forEach(function (wx2) { ctx.beginPath(); ctx.arc(wx2 * u, 1.25 * v, .62 * u, 0, 6.29); ctx.fill(); });
      if (night) { ctx.fillStyle = 'rgba(255,230,150,.55)'; ctx.beginPath(); ctx.moveTo(4.2 * u, .4 * v); ctx.lineTo(9 * u, 1.6 * v); ctx.lineTo(9 * u, -.8 * v); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    });
    /* zone labels */
    ctx.font = 'bold ' + Math.max(10, 2.1 * v) + 'px Almarai, sans-serif';
    ctx.textAlign = 'center';
    ZONES.forEach(function (z) {
      var lx = (z.x + z.w / 2) * u, ly = (z.y + 2.6) * v;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      var label = z.icon + ' ' + z.name, twd = ctx.measureText(label).width + 12;
      roundRect(ctx, lx - twd / 2, ly - 2 * v, twd, 2.7 * v, 1.2 * v); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(label, lx, ly);
    });
    /* weather */
    if (S && S.weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,255,.65)'; ctx.lineWidth = Math.max(1, .16 * u);
      ctx.beginPath();
      rainDrops.forEach(function (d) {
        d.y += .012 * d.s; d.x += .002;
        if (d.y > 1) { d.y = 0; d.x = Math.random(); }
        ctx.moveTo(d.x * W, d.y * H); ctx.lineTo(d.x * W - 2, d.y * H + 9 * d.s);
      });
      ctx.stroke();
      ctx.fillStyle = 'rgba(70,90,110,.18)'; ctx.fillRect(0, 0, W, H);
    }
    if (S && S.weather === 'cold') { ctx.fillStyle = 'rgba(170,200,240,.14)'; ctx.fillRect(0, 0, W, H); }
    if (night) { ctx.fillStyle = 'rgba(8,12,30,.22)'; ctx.fillRect(0, 0, W, H); }
  }
  function building(ctx, x, y, w, h, color, u, v, night) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse((x + w / 2) * u, (y + h + .6) * v, w / 2 * u, 1 * v, 0, 0, 6.29); ctx.fill();
    var bg = ctx.createLinearGradient(x * u, y * v, x * u, (y + h) * v);
    bg.addColorStop(0, color); bg.addColorStop(1, shade(color, -28));
    ctx.fillStyle = bg; roundRect(ctx, x * u, y * v, w * u, h * v, .8 * u); ctx.fill();
    ctx.fillStyle = shade(color, -45); ctx.fillRect(x * u, y * v, w * u, 1.6 * v);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) {
      ctx.fillStyle = night ? '#ffd76a' : 'rgba(40,60,80,.8)';
      ctx.fillRect((x + 1.6 + i * (w - 3) / 4) * u, (y + 2.6 + j * (h - 4) / 2) * v, 1.7 * u, 1.7 * v);
    }
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function startMap() {
    stopMap(); seedActors();
    var cv = elG('campMap'); if (!cv) return;
    function fit() {
      var w = cv.clientWidth || 360;
      cv.width = Math.round(w * Math.min(2, window.devicePixelRatio || 1));
      cv.height = Math.round(cv.width * 62 / 100);
    }
    fit();
    var last = 0;
    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (ts - last < 33) return; /* ~30fps, kind to weak phones */
      last = ts;
      if (!document.body.contains(cv)) { stopMap(); return; }
      drawMap(cv, ts);
    }
    raf = requestAnimationFrame(loop);
  }

  /* ================= UI ================= */
  var CSS = '<style>' +
    '#campBody .camp-mapwrap{position:relative;border-radius:18px;overflow:hidden;border:1px solid #33333d;box-shadow:0 10px 30px rgba(0,0,0,.45)}' +
    '#campMap{width:100%;display:block;aspect-ratio:100/62}' +
    '#campBody .camp-hud{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}' +
    '#campBody .res{flex:1 1 30%;background:linear-gradient(180deg,#1e1e26,#16161d);border:1px solid #33333d;border-radius:12px;padding:7px 9px;font-size:12.5px}' +
    '#campBody .res b{display:block;font-size:16px}' +
    '#campBody .res.bad{border-color:#e8112d;color:#ffb3ba}' +
    '#campBody .ind-row{display:flex;gap:6px;margin-top:8px}' +
    '#campBody .ind{flex:1;background:#16161d;border:1px solid #2c2c36;border-radius:12px;padding:7px 8px;font-size:11.5px;text-align:center}' +
    '#campBody .ind .bar{height:7px;background:#26262f;border-radius:99px;margin-top:5px;overflow:hidden}' +
    '#campBody .ind .fill{height:100%;border-radius:99px;transition:width .8s ease}' +
    '#campBody .ev-img{width:100%;height:150px;object-fit:cover;border-radius:14px;border:1px solid #33333d}' +
    '#campBody .opt{display:block;width:100%;text-align:right;margin-top:9px;padding:14px;border-radius:14px;background:linear-gradient(180deg,#23232d,#191922);border:1.5px solid #3a3a48;color:#fff;font-size:15.5px;font-weight:700;line-height:1.5}' +
    '#campBody .opt.sel{border-color:#e8b84b;background:linear-gradient(180deg,#33290f,#241c08)}' +
    '#campBody .opt .prev{display:none;margin-top:8px;font-size:13px;color:#ffd76a;font-weight:800}' +
    '#campBody .opt.sel .prev{display:block}' +
    '#campBody .react{margin-top:12px;background:rgba(232,17,45,.1);border:1px solid rgba(232,17,45,.4);border-radius:14px;padding:13px;font-size:15px;line-height:1.7}' +
    '#campBody .day-chip{display:inline-block;background:rgba(232,184,75,.15);border:1px solid rgba(232,184,75,.5);color:#ffd76a;border-radius:99px;padding:4px 14px;font-weight:800;font-size:13px}' +
    '</style>';

  function hudHTML() {
    var c = sphereCheck();
    function res(icon, label, val, bad) {
      return '<div class="res' + (bad ? ' bad' : '') + '">' + icon + ' ' + label + '<b>' + ar(val) + '</b></div>';
    }
    var inds = [['health', '❤️ الصحة', '#e8112d'], ['morale', '😊 الرضا', '#e8b84b'], ['safety', '🛡️ الأمان', '#4db3dd'], ['privacy', '🔒 الخصوصية', '#7fc94f']];
    return '<div class="camp-hud">' +
      res('👥', 'النازحون', S.people, false) +
      res('💧', 'مياه (لتر)', S.res.water, !c.waterOk) +
      res('🍲', 'حصص أكل', S.res.food, S.res.food < c.need.foodDay) +
      res('🛏️', 'بطاطين', S.res.blankets, !c.blanketsOk) +
      res('🚻', 'حمامات', S.res.toilets + ' / ' + c.need.toilets, !c.toiletsOk) +
      res('⛺', 'مساحة مغطاة م²', S.res.covered + ' / ' + c.need.covered, !c.coveredOk) +
      '</div><div class="ind-row">' + inds.map(function (i) {
        var v = clamp(Math.round(S.ind[i[0]]), 0, 100);
        return '<div class="ind">' + i[1] + ' ' + ar(v) + '<div class="bar"><div class="fill" style="width:' + v + '%;background:' + i[2] + '"></div></div></div>';
      }).join('') + '</div>';
  }
  function shellHTML(inner) {
    return CSS + '<div style="padding:4px 2px 20px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0 10px">' +
      '<span class="day-chip">📅 اليوم ' + ar(S.day) + ' من ' + ar(S.maxDay) + '</span>' +
      '<span style="font-size:13px;color:#aaa">معايير سفير: ٣.٥م²/فرد · ١٥ لتر · حمام/٢٠</span></div>' +
      '<div class="camp-mapwrap"><canvas id="campMap"></canvas></div>' +
      hudHTML() + inner + '</div>';
  }

  function renderIntro() {
    S = newGame(); S.phase = 'intro'; dayQueue = []; dayStarted = false;
    body().innerHTML = shellHTML(
      '<div class="card"><h3 style="margin:0 0 8px">⛺ انت قائد مخيم الإيواء</h3>' +
      '<p style="line-height:1.8;margin:0">سيول ضربت المنطقة و٤٠ أسرة وصلت. عندك ٦ أيام تدير فيهم المخيم: مياه وأكل وبطاطين ومتطوعين محدودين، وناس جديدة هتوصل، والجو هيقلب. قراراتك بتحرك الصحة والرضا والأمان والخصوصية — وبمعايير سفير، مش بالحظ.</p>' +
      '<button class="btn btn-red" id="campStart" style="margin-top:14px">▶ ابدأ القيادة</button></div>');
    startMap();
    elG('campStart').onclick = function () { click(); nextEvent(); };
  }

  function dayEvents() { return EVENTS.filter(function (e) { return e.day === S.day; }); }
  var dayQueue = [], dayStarted = false;
  function nextEvent() {
    if (!dayQueue.length) {
      if (S.day > S.maxDay) return renderResult();
      if (dayStarted) return endDay();
      dayStarted = true;
      dayQueue = sh(dayEvents());
      if (!dayQueue.length) return endDay();
    }
    var ev = dayQueue.shift();
    S.phase = 'day'; S.weather = ev.weather || 'clear';
    var opts = sh(ev.opts);
    body().innerHTML = shellHTML(
      '<div class="card"><img class="ev-img" src="' + ev.img + '" alt="" loading="lazy" onerror="this.remove()">' +
      '<h3 style="margin:12px 0 6px">' + escG(ev.title) + '</h3>' +
      '<p style="line-height:1.8;margin:0">' + escG(ev.text) + '</p>' +
      '<div id="campOpts">' + opts.map(function (o, i) {
        return '<button class="opt" data-i="' + i + '">' + escG(o.t) +
          '<span class="prev">الإجراء: ' + escG(o.t) + ' — دوس تاني للتأكيد</span></button>';
      }).join('') + '</div><div id="campReact"></div></div>');
    startMap();
    var sel = -1, locked = false;
    Array.prototype.forEach.call(document.querySelectorAll('#campOpts .opt'), function (btn) {
      btn.onclick = function () {
        if (locked) return;
        var i = +btn.dataset.i;
        if (sel !== i) {
          sel = i; playSnd('click');
          Array.prototype.forEach.call(document.querySelectorAll('#campOpts .opt'), function (b) { b.classList.toggle('sel', +b.dataset.i === i); });
          return;
        }
        locked = true;
        applyDecision(ev, opts[i]);
      };
    });
  }
  function applyDecision(ev, o) {
    Object.keys(o.fx || {}).forEach(function (k) { S.ind[k] = clamp(S.ind[k] + o.fx[k], 0, 100); });
    Object.keys(o.res || {}).forEach(function (k) { S.res[k] = Math.max(0, S.res[k] + o.res[k]); });
    if (o.good) { S.goodCount++; S.score += 10; } else { S.score += 2; }
    S.decisions.push({ ev: ev.id, good: !!o.good });
    campVoice(o.good ? 'good' : 'bad');
    playSnd(o.good ? 'good' : 'bad');
    var deltas = Object.keys(o.fx || {}).map(function (k) {
      var names = { health: 'الصحة', morale: 'الرضا', safety: 'الأمان', privacy: 'الخصوصية' };
      var d = o.fx[k];
      return names[k] + ' ' + (d >= 0 ? '+' : '') + ar(d);
    }).join(' · ');
    var react = elG('campReact');
    react.innerHTML = '<div class="react">' + (o.good ? '✅ ' : '⚠️ ') + escG(o.react) +
      '<div style="margin-top:6px;font-size:13px;color:#ffd76a;font-weight:800">' + deltas + '</div></div>' +
      '<button class="btn btn-red" id="campNext" style="margin-top:12px">التالي ▶</button>';
    /* refresh HUD numbers in place */
    var hud = document.querySelector('#campBody .camp-hud');
    if (hud) { var tmp = document.createElement('div'); tmp.innerHTML = hudHTML(); hud.replaceWith(tmp.firstChild); 
      var indRow = document.querySelector('#campBody .ind-row'); if (indRow && tmp.children[1]) indRow.replaceWith(tmp.children[1]); }
    elG('campNext').onclick = function () { click(); nextEvent(); };
    react.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function endDay() {
    S.phase = 'night';
    var c = sphereCheck();
    var notes = [];
    /* nightly consumption */
    S.res.water = Math.max(0, S.res.water - c.need.waterDay);
    S.res.food = Math.max(0, S.res.food - c.need.foodDay);
    if (!c.waterOk) { S.ind.health = clamp(S.ind.health - 7, 0, 100); S.ind.morale = clamp(S.ind.morale - 5, 0, 100); notes.push('المياه أقل من ١٥ لتر للفرد — الصحة والرضا نزلوا.'); }
    if (!c.toiletsOk) { S.ind.health = clamp(S.ind.health - 6, 0, 100); notes.push('الحمامات أقل من حمام لكل ٢٠ — خطر أوبئة.'); }
    if (!c.coveredOk) { S.ind.privacy = clamp(S.ind.privacy - 6, 0, 100); S.ind.health = clamp(S.ind.health - 4, 0, 100); notes.push('المساحة أقل من ٣.٥م² للفرد — زحمة وعدوى.'); }
    if (!c.blanketsOk) { S.ind.morale = clamp(S.ind.morale - 4, 0, 100); notes.push('بطاطين أقل من عدد الأفراد.'); }
    if (S.res.food <= 0) { S.ind.morale = clamp(S.ind.morale - 8, 0, 100); S.ind.health = clamp(S.ind.health - 5, 0, 100); notes.push('الأكل خلص!'); }
    /* arrivals + resupply rhythm */
    var arrivals = [0, 20, 0, 40, 60, 0][S.day - 1] || 0;
    if (arrivals) { S.people += arrivals; S.families += Math.round(arrivals / 4); notes.push('وصل ' + ar(arrivals) + ' نازح جديد بالليل.'); }
    if (S.day % 2 === 0) { S.res.water += 2400; S.res.food += 500; notes.push('وصلت إمدادات: تانكر مياه وحصص أكل.'); }
    S.weather = 'clear';
    var finished = S.day >= S.maxDay;
    body().innerHTML = shellHTML(
      '<div class="card"><h3 style="margin:0 0 8px">🌙 نهاية اليوم ' + ar(S.day) + '</h3>' +
      (notes.length ? '<ul style="line-height:2;margin:0;padding-right:20px">' + notes.map(function (n) { return '<li>' + escG(n) + '</li>'; }).join('') + '</ul>'
        : '<p style="line-height:1.8;margin:0">ليلة هادية، والمعايير متحققة. المخيم بينام بأمان.</p>') +
      '<button class="btn btn-red" id="campDayNext" style="margin-top:14px">' + (finished ? 'النتيجة النهائية 🏁' : '▶ اليوم اللي بعده') + '</button></div>');
    startMap();
    elG('campDayNext').onclick = function () {
      click();
      if (finished) return renderResult();
      S.day++; dayQueue = []; dayStarted = false; nextEvent();
    };
  }

  function renderResult() {
    S.phase = 'result'; S.weather = 'clear';
    var avg = Math.round((S.ind.health + S.ind.morale + S.ind.safety + S.ind.privacy) / 4);
    var stars = avg >= 75 ? 3 : avg >= 58 ? 2 : avg >= 42 ? 1 : 0;
    var title = avg >= 75 ? 'قائد مخيم من الطراز الأول 🏆' : avg >= 58 ? 'مخيم صمد بكرامة' : avg >= 42 ? 'نجاة بصعوبة' : 'المخيم محتاج قائد أهدى';
    campVoice(stars >= 2 ? 'win' : 'warn');
    /* points: improvement over best only, anti-farm like weekly */
    var key = 'code7-camp-' + userId(), prev = 0;
    try { prev = (JSON.parse(localStorage.getItem(key) || '{}').best) || 0; } catch (e) {}
    var gained = Math.max(0, avg - prev);
    try { localStorage.setItem(key, JSON.stringify({ best: Math.max(prev, avg), stars: stars })); } catch (e) {}
    if (gained > 0 && typeof window.c7Award === 'function' && typeof P !== 'undefined' && P) { try { window.c7Award(gained); } catch (e) {} }
    body().innerHTML = shellHTML(
      '<div class="card" style="text-align:center">' +
      '<div style="font-size:52px">' + '★'.repeat(stars) + '<span style="color:#444">' + '★'.repeat(3 - stars) + '</span></div>' +
      '<h3 style="margin:6px 0">' + title + '</h3>' +
      '<p style="line-height:1.9;margin:0">أدرت مخيم ' + ar(S.people) + ' نازح لمدة ' + ar(S.maxDay) + ' أيام.<br>' +
      'قرارات صح: ' + ar(S.goodCount) + ' من ' + ar(S.decisions.length) + ' · متوسط المؤشرات: ' + ar(avg) + '%' +
      (gained ? '<br>+' + ar(gained) + ' نقطة' : '') + '</p>' +
      '<p style="font-size:13px;color:#aaa;line-height:1.8">السطر الذهبي: المخيم الناجح مش خيام كتير — تسجيل ومياه نظيفة وعزل وخصوصية من أول يوم.</p>' +
      '<button class="btn btn-red" id="campAgain">العب تاني</button>' +
      '<button class="btn btn-dark" id="campHome" style="margin-top:9px">رجوع</button></div>');
    startMap();
    elG('campAgain').onclick = function () { click(); renderIntro(); };
    elG('campHome').onclick = function () {
      click(); stopMap();
      try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
      try { show('scr-home'); } catch (e) {}
    };
  }

  function openCamp() {
    try { show('scr-camp'); } catch (e) {}
    var s = elG('scr-camp');
    if (s) s.classList.remove('hidden');
    renderIntro();
  }
  try {
    var bc = elG('btnCamp');
    if (bc) bc.onclick = function () { click(); openCamp(); };
  } catch (e) {}
  try { window.c7OpenCamp = openCamp; } catch (e) {}

  /* test hooks (adversarial playtest) */
  try {
    window.__campTest = {
      events: EVENTS,
      longestWins: function () {
        var n = 0;
        EVENTS.forEach(function (e) {
          var longest = e.opts.slice().sort(function (a, b) { return b.t.length - a.t.length; })[0];
          if (longest.good) n++;
        });
        return n + '/' + EVENTS.length;
      },
      firstWins: function () { return EVENTS.filter(function (e) { return e.opts[0].good; }).length + '/' + EVENTS.length + ' (shuffled at runtime)'; }
    };
  } catch (e) {}
})();
