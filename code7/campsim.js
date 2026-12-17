/* CODE 7 — قائد مخيم (Camp Leader simulation)
   Module: campsim.js — self-contained IIFE. Screen: scr-camp, body: campBody, tile: btnCamp.
   Goodgame Empire-style camp city (original Red Crescent content/art) with Sphere rules as game physics:
   3.5 m²/person covered, 15 L water/person/day, 1 toilet/20, isolation separate,
   toilets downhill & ≥30 m from water source. Days advance; each day 2 decisions
   (two-tap: preview then confirm) + nightly resource/indicator simulation.
   Voice: NO AI volunteer voice. Reaction slots are ready (CAMP_VOICE map, empty)
   for the real camp-leader volunteer to record later; text reactions show meanwhile.
   City: pan/zoom isometric canvas, tappable buildings, build/upgrade timers,
   production collection, quests, region-map expeditions, incoming events. Points via window.c7Award (improvement over best only). */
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
        tile.innerHTML = '<img class="feat-art" src="assets/camp-map-day.webp" alt="" loading="lazy" onerror="this.remove()">' +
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

  /* ================= EMPIRE-STYLE CAMP CITY =================
     Original Red Crescent content and canvas-drawn buildings. The camp is the
     player's city: pan/zoom, tap buildings, build/upgrade with timers, collect
     production, complete quests, send expeditions on a region map, and answer
     the six days / twelve two-tap decisions inside the same world. */
  var BUILDINGS = [
    { id:'hq', name:'مقر القيادة', icon:'🏳️', gx:4.6, gy:0.5, size:1.55, start:1, prod:'materials', prodBase:45, desc:'تنسيق الفرق وخطط التوزيع وطلبات الفرع.', stat:'إنتاج مواد بناء ومهام قيادة' },
    { id:'housing', name:'بلوك خيام السكن', icon:'⛺', gx:1.3, gy:1.6, size:1.8, start:1, desc:'سكن الأسر بمساحة مغطاة وخصوصية.', stat:'مساحة مغطاة' },
    { id:'water', name:'خزانات المياه', icon:'💧', gx:9.2, gy:0.8, size:1.45, start:1, prod:'water', prodBase:550, desc:'تخزين وتوزيع مياه نظيفة بمعدل سفير.', stat:'سعة تخزين وإنتاج مياه' },
    { id:'kitchen', name:'المطبخ الميداني', icon:'🍲', gx:7.4, gy:2.7, size:1.45, start:1, prod:'food', prodBase:240, desc:'وجبات ساخنة وحصص يومية منظمة.', stat:'إنتاج حصص أكل' },
    { id:'medical', name:'النقطة الطبية', icon:'✚', gx:4.2, gy:3.2, size:1.35, start:1, desc:'فرز وعلاج أولي وإحالة آمنة.', stat:'دعم صحة المخيم' },
    { id:'store', name:'مخزن الإغاثة', icon:'📦', gx:9.1, gy:4.6, size:1.45, start:1, prod:'blankets', prodBase:30, desc:'بطاطين ومستلزمات أسر جاهزة للتوزيع.', stat:'إنتاج بطاطين ومستلزمات' },
    { id:'housing2', name:'بلوك سكن جديد', icon:'🏕️', gx:1.2, gy:4.5, size:1.65, start:0, desc:'أرض مجهزة لبلوك خيام إضافي عند وصول أسر جديدة.', stat:'مساحة مغطاة إضافية' },
    { id:'toilets', name:'الحمامات والغسيل', icon:'🚻', gx:1.6, gy:7.0, size:1.55, start:1, desc:'حمامات منفصلة مضيئة أسفل الانحدار وبعيد عن المياه.', stat:'عدد الحمامات' },
    { id:'toilets2', name:'بلوك حمامات جديد', icon:'🚿', gx:3.8, gy:7.2, size:1.35, start:0, desc:'أرض لبلوك حمامات وغسيل إضافي.', stat:'حمامات إضافية' },
    { id:'isolation', name:'منطقة العزل', icon:'🏥', gx:8.6, gy:6.8, size:1.55, start:1, desc:'عزل منفصل بحمامات خاصة ومسار دخول مستقل.', stat:'احتواء العدوى' },
    { id:'gate', name:'البوابة والسور', icon:'🚧', gx:5.5, gy:7.8, size:1.55, start:1, desc:'بوابة تسجيل وحركة منظمة وسور يحمي حدود المخيم.', stat:'أمان وتوسيع حدود المخيم' }
  ];
  var BUILD_COST = { hq:[0,70,115], housing:[0,55,95], water:[0,50,90], kitchen:[0,55,95], medical:[0,60,105], store:[0,50,90], housing2:[80,65,105], toilets:[0,40,75], toilets2:[55,60,95], isolation:[0,60,105], gate:[0,65,110] };
  var DESTINATIONS = [
    { id:'branch', name:'مخزن الفرع', icon:'🏬', x:82, y:18, mins:12, costFood:40, reward:{materials:90,blankets:40}, text:'تانكر وفريق يجلب مواد بناء وبطاطين.' },
    { id:'waterstation', name:'محطة المياه', icon:'💧', x:18, y:22, mins:10, costFood:30, reward:{water:1800}, text:'تانكر يملأ من محطة المياه ويرجع للمخيم.' },
    { id:'hospital', name:'المستشفى', icon:'🏥', x:76, y:78, mins:14, costFood:40, reward:{food:120}, health:4, text:'إحالة حالات وجلب مستلزمات طبية.' },
    { id:'village', name:'قرية قريبة', icon:'🏘️', x:16, y:76, mins:12, costFood:20, reward:{food:450,blankets:25}, text:'فريق تواصل يجلب دعمًا غذائيًا من الأهالي.' }
  ];
  var QUESTS = [
    { id:'collect3', icon:'🧺', name:'اجمع إنتاج ٣ مبانٍ', reward:{materials:30}, rewardText:'+٣٠ مواد بناء' },
    { id:'housing2lvl', icon:'⛺', name:'وسّع السكن قبل وصول الأسر', reward:{blankets:30}, rewardText:'+٣٠ بطانية' },
    { id:'toilets14', icon:'🚻', name:'وصّل الحمامات إلى حمام لكل ٢٠', reward:{food:180}, rewardText:'+١٨٠ حصة أكل' },
    { id:'expedition1', icon:'🚚', name:'ابعت أول فريق على خريطة المنطقة', reward:{materials:45}, rewardText:'+٤٥ مواد بناء' },
    { id:'good4', icon:'✅', name:'خد ٤ قرارات صح في الأحداث', reward:{volunteers:2}, rewardText:'+٢ متطوع' },
    { id:'gate2', icon:'🚧', name:'رقّي البوابة والسور للمستوى ٢', reward:{materials:35}, rewardText:'+٣٥ مواد بناء' }
  ];
  var RES_META = {
    people:{icon:'👥',label:'نازحون'}, water:{icon:'💧',label:'مياه'}, food:{icon:'🍲',label:'أكل'},
    blankets:{icon:'🛏️',label:'بطاطين'}, volunteers:{icon:'🦺',label:'متطوع'}, materials:{icon:'🧱',label:'مواد'}
  };

  var S = null, raf = null, tickTimer = null, selectedBuilding = null, currentPanel = null;
  var currentEvent = null, decisionOpts = [], decisionSel = -1, decisionLocked = false;
  var camera = { x:0, y:42, zoom:0.76 };
  var walkers = [], smoke = [], rainDrops = [], confetti = [], flash = 0, nextFlash = 0;
  var imgDay = new Image(); imgDay.src = 'assets/camp-map-day.webp';

  function nowMs(){ return Date.now(); }
  function defOf(id){ return BUILDINGS.filter(function(b){return b.id===id;})[0]; }
  function bState(id){ return S.buildings[id]; }
  function newGame(){
    var buildings = {};
    BUILDINGS.forEach(function(b){
      buildings[b.id] = { level:b.start, targetLevel:b.start, constructUntil:0, constructTotal:0,
        collectReadyAt:b.prod && b.start ? nowMs()+3500 : 0, notified:false };
    });
    return { day:1, maxDay:6, people:160, families:40,
      ind:{health:70,morale:65,safety:68,privacy:60},
      res:{water:3600,food:900,blankets:220,volunteers:14,materials:170},
      weather:'clear', phase:'city', decisions:[], score:0, goodCount:0, log:[],
      buildings:buildings, dayQueue:[], dayStarted:false, eventDueAt:0, nightReady:false,
      expedition:null, questsClaimed:{}, stats:{collected:0,built:0,expeditions:0} };
  }
  function capacities(){
    var h=bState('housing').level, h2=bState('housing2').level, t=bState('toilets').level, t2=bState('toilets2').level, w=bState('water').level;
    return {
      covered:[0,620,980,1380][h]+[0,360,620,900][h2],
      toilets:[0,8,14,20][t]+[0,6,10,14][t2],
      waterCap:[0,4200,6500,9000][w]
    };
  }
  function sphereCheck(){
    var cap=capacities();
    var need={covered:Math.ceil(S.people*SPHERE.m2),waterDay:S.people*SPHERE.waterL,toilets:Math.ceil(S.people/SPHERE.perToilet),foodDay:S.people};
    return {cap:cap,need:need,coveredOk:cap.covered>=need.covered,waterOk:S.res.water>=need.waterDay,
      toiletsOk:cap.toilets>=need.toilets,blanketsOk:S.res.blankets>=S.people,foodOk:S.res.food>=need.foodDay};
  }
  function busyVolunteers(){
    var n=0;
    BUILDINGS.forEach(function(b){ if(bState(b.id).constructUntil>nowMs()) n+=2; });
    if(S.expedition) n+=3;
    return n;
  }
  function availableVolunteers(){ return Math.max(0,S.res.volunteers-busyVolunteers()); }
  function productionAmount(b){
    var lvl=bState(b.id).level;
    return b.prodBase ? Math.round(b.prodBase*(1+(lvl-1)*0.65)) : 0;
  }
  function collectReady(b){
    var st=bState(b.id);
    return !!(b.prod && st.level>0 && !st.constructUntil && st.collectReadyAt<=nowMs());
  }
  function questDone(q){
    if(q.id==='collect3') return S.stats.collected>=3;
    if(q.id==='housing2lvl') return bState('housing').level>=2 || bState('housing2').level>=1;
    if(q.id==='toilets14') return capacities().toilets>=Math.ceil(S.people/SPHERE.perToilet) && capacities().toilets>=14;
    if(q.id==='expedition1') return S.stats.expeditions>=1;
    if(q.id==='good4') return S.goodCount>=4;
    if(q.id==='gate2') return bState('gate').level>=2;
    return false;
  }
  function claimableQuests(){ return QUESTS.filter(function(q){return questDone(q)&&!S.questsClaimed[q.id];}).length; }
  function addLog(t){ S.log.unshift('اليوم '+ar(S.day)+' — '+t); S.log=S.log.slice(0,18); }
  function rewardText(r){
    return Object.keys(r).map(function(k){return '+'+ar(r[k])+' '+(RES_META[k]?RES_META[k].label:k);}).join(' · ');
  }
  function applyReward(r){
    Object.keys(r).forEach(function(k){
      S.res[k]=(S.res[k]||0)+r[k];
      if(k==='water') S.res.water=Math.min(capacities().waterCap,S.res.water);
    });
  }

  var CSS = '<style>' +
  '#scr-camp{padding:0!important;overflow:hidden;background:#1b1208}' +
  '#scr-camp .topbar{margin:0;border-radius:0;padding:12px 14px 10px}' +
  '#campBody{height:calc(100dvh - 76px);min-height:540px}' +
  '.emp-stage{position:relative;height:100%;overflow:hidden;background:linear-gradient(#8fd3f4,#f7d99a 48%,#d9a960);font-family:Almarai,system-ui,sans-serif}' +
  '#campMap{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}' +
  '#campMap:active{cursor:grabbing}' +
  '.emp-resbar{position:absolute;top:8px;inset-inline:8px;z-index:12;display:flex;gap:6px;overflow-x:auto;padding:2px;scrollbar-width:none}' +
  '.emp-resbar::-webkit-scrollbar{display:none}' +
  '.emp-res{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:4px;background:linear-gradient(180deg,rgba(74,48,18,.96),rgba(43,28,10,.96));border:1.5px solid #d8ad55;border-bottom:3px solid #6e4c12;border-radius:13px;padding:5px 4px;color:#ffe9b0;box-shadow:0 4px 12px rgba(0,0,0,.4)}' +
  '.emp-res .ic{width:20px;height:20px;flex:0 0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff2bd,#c99635);font-size:11px;border:1px solid #ffe9b0}' +
  '.emp-res small{display:block;font-size:7.5px;line-height:1.25;white-space:nowrap;line-height:1;color:#e8d9b0}.emp-res b{font-size:12.5px;white-space:nowrap;line-height:1.25;color:#fff}' +
  '.emp-res.bad{border-color:#ff4055;animation:empPulse 1s infinite}.emp-res.bad b{color:#ffb3ba}' +
  '@keyframes empPulse{50%{box-shadow:0 0 16px 3px rgba(232,17,45,.65)}}' +
  '.emp-event{position:absolute;top:58px;left:50%;transform:translateX(-50%);z-index:11;border:1.5px solid #ffd76a;border-bottom:4px solid #7a0a1c;background:linear-gradient(180deg,#d81b35,#8f0d22);color:#fff;border-radius:99px;padding:8px 15px;font-weight:900;font-size:13.5px;box-shadow:0 8px 20px rgba(0,0,0,.45);white-space:nowrap}' +
  '.emp-event.ready{animation:empBounce 1s infinite}.emp-event.night{background:linear-gradient(180deg,#35456e,#1c2745);border-bottom-color:#0d1428}' +
  '@keyframes empBounce{50%{transform:translateX(-50%) translateY(-3px)}}' +
  '.emp-inds{position:absolute;top:104px;inset-inline-start:8px;z-index:10;width:112px;background:rgba(35,23,10,.82);border:1.5px solid rgba(216,173,85,.8);border-radius:14px;padding:8px;color:#ffe9b0;backdrop-filter:blur(4px)}' +
  '.emp-ind{font-size:10.5px;font-weight:800;margin-top:5px}.emp-ind:first-child{margin-top:0}.emp-ind .bar{height:7px;background:#160e05;border-radius:99px;overflow:hidden;margin-top:2px;border:1px solid #6e4c12}' +
  '.emp-ind .fill{height:100%;border-radius:99px;transition:width .7s}' +
  '.emp-day{position:absolute;top:104px;inset-inline-end:8px;z-index:10;background:rgba(35,23,10,.86);border:1.5px solid #d8ad55;color:#ffe9b0;border-radius:99px;padding:6px 12px;font-weight:900;font-size:12.5px}' +
  '.emp-zoom{position:absolute;inset-inline-end:9px;bottom:96px;z-index:11;display:flex;flex-direction:column;gap:7px}' +
  '.emp-zoom button{width:42px;height:42px;border-radius:50%;border:1.5px solid #d8ad55;border-bottom:3.5px solid #6e4c12;background:linear-gradient(180deg,#5a3d16,#2e2108);color:#ffe9b0;font-size:19px;font-weight:900;box-shadow:0 5px 13px rgba(0,0,0,.45)}' +
  '.emp-toolbar{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;z-index:13;display:flex;align-items:flex-end;gap:9px;padding:7px 10px;background:rgba(35,23,10,.72);border:1.5px solid rgba(216,173,85,.75);border-radius:99px;backdrop-filter:blur(6px);box-shadow:0 12px 28px rgba(0,0,0,.5)}' +
  '.emp-tool{position:relative;width:57px;height:57px;border-radius:50%;border:2px solid #e7c36d;border-bottom:5px solid #6e4c12;background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);color:#fff;font-size:10.5px;font-weight:900;line-height:1.1;box-shadow:0 7px 16px rgba(0,0,0,.5)}' +
  '.emp-tool span{display:block;font-size:22px;line-height:1.05}.emp-tool:active{transform:translateY(3px);border-bottom-width:2px}' +
  '.emp-tool.main{width:68px;height:68px;background:radial-gradient(circle at 35% 25%,#ff6072,#b30d25 72%);border-color:#ffd76a;border-bottom-color:#650716}' +
  '.emp-badge{position:absolute;top:-5px;inset-inline-end:-3px;min-width:21px;height:21px;border-radius:99px;background:#e8112d;border:2px solid #fff;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;padding:0 4px}' +
  '.emp-panel{position:absolute;z-index:30;inset-inline:10px;bottom:88px;max-height:calc(100% - 158px);overflow-y:auto;background-color:#f7e7bd;background-image:linear-gradient(180deg,#fff7df,#f3dfae);color:#34220c;border:2.5px solid #8a6424;border-bottom:6px solid #5e4212;border-radius:22px;padding:16px;box-shadow:0 24px 55px rgba(0,0,0,.62);animation:empIn .28s cubic-bezier(.2,1.25,.35,1)}' +
  '@keyframes empIn{from{transform:translateY(28px) scale(.97)}to{transform:none}}' +
  '.emp-panel h3{margin:0;font-size:20px;color:#4a2f0d}.emp-panel p{line-height:1.85}.emp-panel .sub{color:#72552a;font-size:13px;line-height:1.75}' +
  '.emp-close{float:left;width:36px;height:36px;border-radius:50%;border:1.5px solid #8a6424;background:#fff3d0;color:#5e4212;font-size:17px;font-weight:900}' +
  '.emp-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:12px}' +
  '.emp-card{background:rgba(255,255,255,.62);border:1.5px solid #c9a24b;border-bottom:4px solid #a8843a;border-radius:16px;padding:11px;text-align:right;color:#34220c;width:100%}' +
  '.emp-card b{font-size:14.5px}.emp-card small{display:block;color:#72552a;line-height:1.65;margin-top:3px}.emp-card .cost{color:#8f0d22;font-weight:900}' +
  '.emp-btn{display:block;width:100%;margin-top:12px;border:1.5px solid #ffd76a;border-bottom:5px solid #650716;border-radius:15px;padding:14px;background:linear-gradient(180deg,#f21c35,#a50d21);color:#fff;font-size:16px;font-weight:900;box-shadow:0 8px 18px rgba(165,13,33,.35)}' +
  '.emp-btn:active{transform:translateY(3px);border-bottom-width:2px}.emp-btn[disabled]{filter:grayscale(.7);opacity:.55}' +
  '.emp-btn.gold{background:linear-gradient(180deg,#e8b84b,#a87416);border-bottom-color:#5e4212;color:#34220c}' +
  '.emp-btn.dark{background:linear-gradient(180deg,#5a3d16,#2e2108);border-bottom-color:#160e05}' +
  '.emp-statgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.emp-stat{background:rgba(255,255,255,.62);border:1px solid #c9a24b;border-radius:13px;padding:9px;font-size:12.5px}.emp-stat b{display:block;font-size:16px;color:#4a2f0d}' +
  '.emp-progress{height:13px;background:#d8c493;border:1px solid #a8843a;border-radius:99px;overflow:hidden;margin-top:10px}.emp-progress i{display:block;height:100%;background:repeating-linear-gradient(45deg,#e8b84b 0 12px,#c99635 12px 24px);transition:width .4s}' +
  '.emp-quest{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.62);border:1.5px solid #c9a24b;border-radius:16px;padding:11px;margin-top:9px}.emp-quest .qi{font-size:28px}.emp-quest .qt{flex:1}.emp-quest small{color:#72552a;display:block;line-height:1.6}' +
  '.emp-claim{border:1.5px solid #ffd76a;border-bottom:4px solid #5e4212;background:linear-gradient(180deg,#e8b84b,#a87416);border-radius:12px;padding:10px 12px;font-weight:900;color:#34220c}.emp-claim[disabled]{filter:grayscale(.8);opacity:.5}' +
  '.emp-world{position:relative;height:310px;margin-top:12px;border:2px solid #8a6424;border-radius:20px;overflow:hidden;background:radial-gradient(circle at 50% 48%,#f7df9d 0 12%,transparent 13%),linear-gradient(145deg,#b8d77a,#e6c978 48%,#c99a58);box-shadow:inset 0 0 45px rgba(90,60,20,.35)}' +
  '.emp-world svg{position:absolute;inset:0;width:100%;height:100%}.emp-node{position:absolute;transform:translate(-50%,-50%);width:82px;border:none;background:none;color:#34220c;font-weight:900;font-size:12px;text-shadow:0 1px #fff8}' +
  '.emp-node .pin{width:54px;height:54px;margin:auto;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:27px;background:radial-gradient(circle at 35% 25%,#fff7df,#d8ad55);border:2.5px solid #8a6424;border-bottom:5px solid #5e4212;box-shadow:0 8px 16px rgba(0,0,0,.35)}' +
  '.emp-node.camp .pin{background:radial-gradient(circle at 35% 25%,#ff8090,#b30d25);border-color:#ffd76a}.emp-node:active .pin{transform:scale(.94)}' +
  '.emp-opt{display:block;width:100%;text-align:right;margin-top:10px;padding:14px;border-radius:15px;background:linear-gradient(180deg,#fffaf0,#f0d9a2);border:1.5px solid #a8843a;border-bottom:5px solid #7a5a1e;color:#34220c;font-size:15.5px;font-weight:900;line-height:1.55}' +
  '.emp-opt.sel{border-color:#e8112d;background:linear-gradient(180deg,#fff,#ffd9a8);box-shadow:0 0 0 3px rgba(232,17,45,.18)}' +
  '.emp-opt .prev{display:none;margin-top:7px;color:#a50d21;font-size:13px}.emp-opt.sel .prev{display:block}' +
  '.emp-evimg{width:100%;height:150px;object-fit:cover;border-radius:16px;border:2px solid #a8843a;margin-bottom:12px}' +
  '.emp-react{margin-top:12px;background:#fff8e6;border:1.5px solid #c9a24b;border-radius:15px;padding:12px;line-height:1.8}' +
  '.emp-toast{position:absolute;z-index:40;top:100px;left:50%;transform:translateX(-50%);max-width:88%;background:rgba(35,23,10,.94);border:1.5px solid #ffd76a;color:#ffe9b0;border-radius:99px;padding:9px 16px;font-weight:900;font-size:13.5px;text-align:center;box-shadow:0 12px 28px rgba(0,0,0,.5);animation:empIn .25s}' +
  '.emp-fly{position:absolute;z-index:45;font-size:30px;pointer-events:none;filter:drop-shadow(0 5px 8px rgba(0,0,0,.45))}' +
  '.emp-stars{font-size:58px;color:#e8a91c;text-shadow:0 3px 0 #8a6424,0 0 24px rgba(232,184,75,.75);letter-spacing:5px;text-align:center}.emp-stars .off{color:#cbb27c;text-shadow:none}' +
  '.emp-log{line-height:1.9;font-size:13.5px;padding-inline-start:18px}.emp-sphere{width:100%;border-collapse:collapse;margin-top:10px;font-size:13.5px}.emp-sphere td{padding:8px;border-bottom:1px solid #d8c493}.emp-ok{color:#177245;font-weight:900}.emp-bad{color:#b30d25;font-weight:900}' +
  '@media(max-width:430px){.emp-tool{width:52px;height:52px}.emp-tool.main{width:62px;height:62px}.emp-toolbar{gap:6px;padding:6px 8px}.emp-inds{width:98px}}' +
  '</style>';

  function resPill(key,val,bad,rate){
    var m=RES_META[key];
    return '<div class="emp-res'+(bad?' bad':'')+'" data-respill="'+key+'"><span class="ic">'+m.icon+'</span><span><small>'+m.label+(rate?' · '+rate:'')+'</small><b>'+ar(val)+'</b></span></div>';
  }
  function renderCity(){
    body().innerHTML = CSS + '<div class="emp-stage" id="campStage">' +
      '<canvas id="campMap" aria-label="خريطة مخيم تفاعلية"></canvas>' +
      '<div class="emp-resbar" id="campResbar"></div>' +
      '<button class="emp-event" id="campEventBtn"></button>' +
      '<div class="emp-inds" id="campInds"></div><div class="emp-day" id="campDay"></div>' +
      '<div class="emp-zoom"><button data-action="zoom-in" title="تقريب">＋</button><button data-action="zoom-out" title="إبعاد">−</button><button data-action="center" title="توسيط">⌖</button></div>' +
      '<div id="campPanelHost"></div><div id="campToastHost"></div>' +
      '<div class="emp-toolbar">' +
        '<button class="emp-tool" data-action="build-menu"><span>🔨</span>بناء</button>' +
        '<button class="emp-tool" data-action="quests"><span>📜</span>مهام<span class="emp-badge" id="questBadge" style="display:none"></span></button>' +
        '<button class="emp-tool main" data-action="main-action" id="campMainBtn"><span>⚠️</span>حدث</button>' +
        '<button class="emp-tool" data-action="reports"><span>📊</span>تقارير</button>' +
        '<button class="emp-tool" data-action="world"><span>🗺️</span>المنطقة</button>' +
      '</div></div>';
    bindStage(); startMap(); startTick(); updateUI();
  }
  function updateUI(){
    if(!S || !elG('campResbar')) return;
    var c=sphereCheck();
    elG('campResbar').innerHTML =
      resPill('people',S.people,false,'') +
      resPill('water',S.res.water,S.phase!=='result'&&!c.waterOk,'') +
      resPill('food',S.res.food,S.phase!=='result'&&!c.foodOk,'') +
      resPill('blankets',S.res.blankets,S.phase!=='result'&&!c.blanketsOk,'') +
      resPill('volunteers',availableVolunteers()+'/'+S.res.volunteers,availableVolunteers()===0,'') +
      resPill('materials',S.res.materials,S.res.materials<40,'');
    var inds=[['health','❤️ الصحة','#e8112d'],['morale','😊 الرضا','#e8a91c'],['safety','🛡️ الأمان','#2787b8'],['privacy','🔒 الخصوصية','#4d9b47']];
    elG('campInds').innerHTML=inds.map(function(i){
      var v=clamp(Math.round(S.ind[i[0]]),0,100);
      return '<div class="emp-ind">'+i[1]+' '+ar(v)+'<div class="bar"><div class="fill" style="width:'+v+'%;background:'+i[2]+'"></div></div></div>';
    }).join('');
    elG('campDay').textContent='📅 اليوم '+ar(S.day)+' من '+ar(S.maxDay);
    var eb=elG('campEventBtn'), main=elG('campMainBtn');
    if(S.phase==='result'){ eb.style.display='none'; main.innerHTML='<span>🏁</span>النتيجة'; }
    else if(S.nightReady){ eb.style.display=''; eb.className='emp-event night'; eb.textContent='🌙 خلصت أحداث اليوم — اضغط لإنهاء اليوم'; main.innerHTML='<span>🌙</span>إنهاء اليوم'; }
    else if(currentEvent){
      var secs=Math.max(0,Math.ceil((S.eventDueAt-nowMs())/1000));
      eb.style.display=''; eb.className='emp-event'+(secs<=10?' ready':'');
      eb.textContent='⚠️ حدث وارد: '+currentEvent.title+' · '+ar(secs)+' ث';
      main.innerHTML='<span>⚠️</span>الحدث';
    } else { eb.style.display='none'; main.innerHTML='<span>🏕️</span>المخيم'; }
    var qb=elG('questBadge'), n=claimableQuests();
    if(qb){ qb.style.display=n?'flex':'none'; qb.textContent=ar(n); }
  }
  function toast(t){
    var host=elG('campToastHost'); if(!host) return;
    host.innerHTML='<div class="emp-toast">'+escG(t)+'</div>';
    setTimeout(function(){ if(host) host.innerHTML=''; },3400);
  }
  function openPanel(html,type,id){
    currentPanel={type:type,id:id||null};
    elG('campPanelHost').innerHTML='<div class="emp-panel" id="campPanel">'+html+'</div>';
    var p=elG('campPanel'); if(p) p.scrollTop=0;
  }
  function closePanel(){ currentPanel=null; selectedBuilding=null; var h=elG('campPanelHost'); if(h) h.innerHTML=''; }
  function panelHead(icon,title,sub){
    return '<button class="emp-close" data-action="close-panel">✕</button><h3>'+icon+' '+escG(title)+'</h3>'+(sub?'<div class="sub">'+sub+'</div>':'');
  }
  function levelStars(l){ return l? '★'.repeat(l)+'<span style="color:#cbb27c">'+'★'.repeat(3-l)+'</span>' : 'غير مبني'; }
  function buildingStatText(b){
    var st=bState(b.id), cap=capacities(), c=sphereCheck();
    if(b.id==='housing'||b.id==='housing2') return 'مساحة مغطاة إجمالية: '+ar(cap.covered)+' م² / مطلوب '+ar(c.need.covered)+' م²';
    if(b.id==='toilets'||b.id==='toilets2') return 'حمامات إجمالية: '+ar(cap.toilets)+' / مطلوب '+ar(c.need.toilets);
    if(b.id==='water') return 'سعة التخزين: '+ar(cap.waterCap)+' لتر · احتياج اليوم '+ar(c.need.waterDay)+' لتر';
    if(b.id==='kitchen') return 'احتياج اليوم: '+ar(c.need.foodDay)+' حصة';
    if(b.id==='medical') return 'المستوى الأعلى يرفع صحة المخيم كل ليلة.';
    if(b.id==='isolation') return 'عزل منفصل بحمامات خاصة؛ المستوى الأعلى احتواء أقوى.';
    if(b.id==='gate') return 'المستوى الأعلى يوسع السور ويرفع الأمان.';
    if(b.id==='hq') return 'ينتج مواد بناء ويفتح تنسيقًا أفضل.';
    if(b.id==='store') return 'ينتج بطاطين ومستلزمات أسر.';
    return b.stat;
  }
  function openBuilding(id){
    selectedBuilding=id;
    var b=defOf(id), st=bState(id), target=st.level+1;
    var constructing=st.constructUntil>nowMs();
    var remain=constructing?Math.ceil((st.constructUntil-nowMs())/1000):0;
    var prog=constructing?clamp(100-(st.constructUntil-nowMs())/(st.constructTotal*10),0,100):0;
    var cost=target<=3?BUILD_COST[id][target-1]:0;
    var canBuild=!constructing && target<=3 && S.res.materials>=cost && availableVolunteers()>=2;
    var reason=constructing?'البناء شغال دلوقتي':target>3?'وصل لأعلى مستوى':S.res.materials<cost?'مواد البناء مش كفاية':availableVolunteers()<2?'مفيش متطوعين فاضيين للبناء':'';
    var prodHtml='';
    if(b.prod && st.level>0){
      var ready=collectReady(b), wait=Math.max(0,Math.ceil((st.collectReadyAt-nowMs())/1000));
      prodHtml='<div class="emp-stat"><span>الإنتاج الجاهز</span><b>'+RES_META[b.prod].icon+' +'+ar(productionAmount(b))+' '+RES_META[b.prod].label+'</b>'+(ready?'جاهز للجمع دلوقتي':'جاهز بعد '+ar(wait)+' ثانية')+'</div>';
    }
    openPanel(panelHead(b.icon,b.name,escG(b.desc))+
      '<div class="emp-statgrid"><div class="emp-stat"><span>المستوى</span><b>'+levelStars(st.level)+'</b>'+(st.level?'مستوى '+ar(st.level):'أرض فاضية')+'</div>'+
      '<div class="emp-stat"><span>'+escG(b.stat)+'</span><b>'+escG(buildingStatText(b))+'</b></div>'+prodHtml+
      '<div class="emp-stat"><span>فريق البناء</span><b>٢ متطوع</b>متاح الآن: '+ar(availableVolunteers())+'</div></div>'+
      (constructing?'<p><b>🔨 جارٍ '+(st.level?'الترقية':'البناء')+' للمستوى '+ar(st.targetLevel)+'</b> — باقي <span id="campConstructText">'+ar(remain)+'</span> ثانية</p><div class="emp-progress"><i id="campConstructBar" style="width:'+prog+'%"></i></div>':'')+
      (b.prod&&st.level>0?'<button class="emp-btn gold" data-action="collect" data-id="'+id+'" '+(collectReady(b)?'':'disabled')+'>🧺 اجمع الإنتاج</button>':'')+
      (target<=3?'<button class="emp-btn" data-action="upgrade" data-id="'+id+'" '+(canBuild?'':'disabled')+'>'+(st.level?'⬆️ ترقية للمستوى '+ar(target):'🔨 ابني المبنى')+' · 🧱 '+ar(cost)+' مواد · '+ar(6+target*3)+' ثوانٍ</button>'+(reason?'<div class="sub" style="text-align:center;margin-top:7px">'+reason+'</div>':'')
        :'<button class="emp-btn gold" disabled>🏆 أعلى مستوى</button>'),
      'building',id);
  }
  function openBuildMenu(){
    var cards=BUILDINGS.map(function(b){
      var st=bState(b.id), target=st.level+1, constructing=st.constructUntil>nowMs();
      var cost=target<=3?BUILD_COST[b.id][target-1]:0;
      var state=constructing?'🔨 بيتبني…':st.level===0?'أرض فاضية':'مستوى '+ar(st.level);
      var action=target<=3&&!constructing?(st.level?'ترقية':'بناء')+' · 🧱 '+ar(cost):constructing?'جارٍ التنفيذ':'أعلى مستوى';
      return '<button class="emp-card" data-action="open-building" data-id="'+b.id+'"><b>'+b.icon+' '+escG(b.name)+'</b><small>'+state+' · '+escG(b.stat)+'</small><small class="cost">'+action+'</small></button>';
    }).join('');
    openPanel(panelHead('🔨','قائمة البناء','اختار مبنى تبنيه أو ترقيه. البناء بيستهلك مواد و٢ متطوع طول مدة التنفيذ، والسعات بتتغير فور اكتماله.')+
      '<div class="emp-grid">'+cards+'</div>','build');
  }
  function openQuests(){
    openPanel(panelHead('📜','مهام قائد المخيم','مهام جانبية بمكافآت فورية تساعدك تبني وتوسع المخيم.')+
      QUESTS.map(function(q){
        var done=questDone(q), claimed=S.questsClaimed[q.id];
        return '<div class="emp-quest"><div class="qi">'+q.icon+'</div><div class="qt"><b>'+escG(q.name)+'</b><small>المكافأة: '+escG(q.rewardText)+'</small></div>'+
          '<button class="emp-claim" data-action="claim" data-id="'+q.id+'" '+(done&&!claimed?'':'disabled')+'>'+(claimed?'اتجمعت ✓':done?'اجمع':'لسه')+'</button></div>';
      }).join(''),'quests');
  }
  function openReports(){
    var c=sphereCheck();
    function row(name,val,ok){ return '<tr><td>'+name+'</td><td>'+val+'</td><td class="'+(ok?'emp-ok':'emp-bad')+'">'+(ok?'متحقق ✓':'ناقص ⚠️')+'</td></tr>'; }
    openPanel(panelHead('📊','تقارير المخيم','معايير سفير هي قواعد المدينة: ٣.٥م² للفرد، ١٥ لتر مياه، وحمام لكل ٢٠.')+
      '<table class="emp-sphere">'+
      row('المساحة المغطاة',ar(c.cap.covered)+' / '+ar(c.need.covered)+' م²',c.coveredOk)+
      row('مياه اليوم',ar(S.res.water)+' / '+ar(c.need.waterDay)+' لتر',c.waterOk)+
      row('الحمامات',ar(c.cap.toilets)+' / '+ar(c.need.toilets),c.toiletsOk)+
      row('البطاطين',ar(S.res.blankets)+' / '+ar(S.people),c.blanketsOk)+
      row('حصص الأكل',ar(S.res.food)+' / '+ar(c.need.foodDay),c.foodOk)+'</table>'+
      '<h3 style="margin-top:16px;font-size:16px">📋 سجل القيادة</h3>'+(S.log.length?'<ul class="emp-log">'+S.log.map(function(l){return '<li>'+escG(l)+'</li>';}).join('')+'</ul>':'<p class="sub">لسه مفيش تقارير.</p>'),
      'reports');
  }
  function openWorld(){
    var ex=S.expedition, remain=ex?Math.ceil((ex.endsAt-nowMs())/1000):0;
    var prog=ex?clamp(100-(ex.endsAt-nowMs())/(ex.total*10),0,100):0;
    var nodes=DESTINATIONS.map(function(d){
      return '<button class="emp-node" style="left:'+d.x+'%;top:'+d.y+'%" data-action="expedition" data-id="'+d.id+'"><span class="pin">'+d.icon+'</span>'+escG(d.name)+'</button>';
    }).join('');
    var cards=DESTINATIONS.map(function(d){
      var reward=rewardText(d.reward)+(d.health?' · صحة +'+ar(d.health):'');
      var can=!ex&&availableVolunteers()>=3&&S.res.food>=d.costFood;
      return '<div class="emp-card"><b>'+d.icon+' '+escG(d.name)+'</b><small>'+escG(d.text)+'</small><small>الفريق: ٣ متطوعين · '+ar(d.mins)+' ثوانٍ · تكلفة '+ar(d.costFood)+' حصة</small><small class="cost">العودة: '+reward+'</small><button class="emp-btn gold" style="padding:10px;margin-top:8px" data-action="expedition" data-id="'+d.id+'" '+(can?'':'disabled')+'>🚚 ابعت الفريق</button></div>';
    }).join('');
    openPanel(panelHead('🗺️','خريطة المنطقة','ابعت فريق أو تانكر لنقطة حول المخيم، وهيعود بموارد بعد وقت الرحلة. فريق واحد بس في الطريق.')+
      '<div class="emp-world"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 50 L82 18 M50 50 L18 22 M50 50 L76 78 M50 50 L16 76" stroke="#8a6424" stroke-width="1.2" stroke-dasharray="3 3" fill="none"/></svg>'+
      '<button class="emp-node camp" style="left:50%;top:50%" data-action="close-panel"><span class="pin">⛺</span>مخيمنا</button>'+nodes+'</div>'+
      (ex?'<p><b>🚚 فريق في الطريق إلى '+escG(ex.name)+'</b> — العودة بعد <span id="campExpText">'+ar(remain)+'</span> ثانية</p><div class="emp-progress"><i id="campExpBar" style="width:'+prog+'%"></i></div>':'')+
      '<div class="emp-grid">'+cards+'</div>','world');
  }
  function startConstruction(id){
    var b=defOf(id), st=bState(id), target=st.level+1;
    if(target>3||st.constructUntil>nowMs()) return;
    var cost=BUILD_COST[id][target-1];
    if(S.res.materials<cost){ toast('🧱 مواد البناء مش كفاية'); return; }
    if(availableVolunteers()<2){ toast('🦺 مفيش ٢ متطوع فاضيين للبناء'); return; }
    S.res.materials-=cost;
    st.targetLevel=target; st.constructTotal=6+target*3; st.constructUntil=nowMs()+st.constructTotal*1000;
    addLog('بدأ '+(st.level?'ترقية':'بناء')+' '+b.name+' للمستوى '+ar(target)+'.');
    playSnd('click'); updateUI(); openBuilding(id);
  }
  function collectBuilding(id,fromEl){
    var b=defOf(id), st=bState(id);
    if(!collectReady(b)) return;
    var amount=productionAmount(b), reward={}; reward[b.prod]=amount;
    applyReward(reward); S.stats.collected++;
    st.collectReadyAt=nowMs()+26000; st.notified=false;
    addLog('جمعت '+rewardText(reward)+' من '+b.name+'.');
    playSnd('good'); flyResource(b.prod,fromEl); updateUI();
    toast(RES_META[b.prod].icon+' +'+ar(amount)+' '+RES_META[b.prod].label);
    if(currentPanel&&currentPanel.type==='building'&&currentPanel.id===id) openBuilding(id);
  }
  function flyResource(key,fromEl){
    var stage=elG('campStage'), target=document.querySelector('[data-respill="'+key+'"]');
    if(!stage||!target) return;
    var sr=stage.getBoundingClientRect(), tr=target.getBoundingClientRect();
    var fr=fromEl&&fromEl.getBoundingClientRect?fromEl.getBoundingClientRect():{left:sr.left+sr.width/2,top:sr.top+sr.height/2,width:0,height:0};
    var s=document.createElement('div'); s.className='emp-fly'; s.textContent=RES_META[key].icon;
    s.style.left=(fr.left-sr.left+fr.width/2-15)+'px'; s.style.top=(fr.top-sr.top+fr.height/2-15)+'px';
    stage.appendChild(s);
    if(s.animate){
      s.animate([
        {transform:'translate(0,0) scale(1)',opacity:1},
        {transform:'translate('+((tr.left+tr.width/2)-(fr.left+fr.width/2))+'px,'+((tr.top+tr.height/2)-(fr.top+fr.height/2))+'px) scale(.55)',opacity:.25}
      ],{duration:750,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=function(){s.remove();};
    } else setTimeout(function(){s.remove();},500);
  }
  function claimQuest(id){
    var q=QUESTS.filter(function(x){return x.id===id;})[0];
    if(!q||!questDone(q)||S.questsClaimed[id]) return;
    S.questsClaimed[id]=true; applyReward(q.reward);
    addLog('أنجزت مهمة «'+q.name+'» وجمعت '+q.rewardText+'.');
    playSnd('good'); toast('📜 مكافأة المهمة: '+q.rewardText); updateUI(); openQuests();
  }
  function sendExpedition(id){
    var d=DESTINATIONS.filter(function(x){return x.id===id;})[0];
    if(!d||S.expedition) return;
    if(availableVolunteers()<3){ toast('🦺 محتاج ٣ متطوعين فاضيين'); return; }
    if(S.res.food<d.costFood){ toast('🍲 حصص الأكل مش كفاية للرحلة'); return; }
    S.res.food-=d.costFood;
    S.expedition={id:d.id,name:d.name,endsAt:nowMs()+d.mins*1000,total:d.mins};
    addLog('خرج فريق إلى '+d.name+'.');
    playSnd('click'); updateUI(); openWorld();
  }

  function dayEvents(){ return EVENTS.filter(function(e){return e.day===S.day;}); }
  function startDay(){
    S.dayStarted=true; S.nightReady=false; S.dayQueue=sh(dayEvents());
    prepareNextEvent();
  }
  function prepareNextEvent(){
    currentEvent=S.dayQueue.length?S.dayQueue[0]:null;
    S.nightReady=!currentEvent;
    S.weather=currentEvent&&currentEvent.weather?currentEvent.weather:'clear';
    S.eventDueAt=currentEvent?nowMs()+90000:0;
    if(currentEvent) addLog('حدث وارد: '+currentEvent.title+'.');
    updateUI();
  }
  function openEvent(){
    if(!currentEvent){ if(S.nightReady) endDay(); return; }
    decisionOpts=sh(currentEvent.opts); decisionSel=-1; decisionLocked=false;
    openPanel(panelHead('⚠️','حدث وارد — '+currentEvent.title,'اليوم '+ar(S.day)+' · اختار مرة للمعاينة ومرة تانية للتأكيد.')+
      '<img class="emp-evimg" src="'+currentEvent.img+'" alt="" loading="lazy" onerror="this.remove()">'+
      '<p style="font-size:16px;margin:0">'+escG(currentEvent.text)+'</p><div id="campOpts">'+
      decisionOpts.map(function(o,i){
        return '<button class="emp-opt" data-action="opt" data-i="'+i+'">'+escG(o.t)+'<span class="prev">الإجراء: '+escG(o.t)+' — دوس تاني للتأكيد</span></button>';
      }).join('')+'</div><div id="campReact"></div>','event');
  }
  function applyDecision(o){
    var volunteerCost=o.res&&o.res.volunteers?Math.abs(o.res.volunteers):0;
    var shortVolunteers=volunteerCost>availableVolunteers();
    Object.keys(o.fx||{}).forEach(function(k){S.ind[k]=clamp(S.ind[k]+o.fx[k],0,100);});
    Object.keys(o.res||{}).forEach(function(k){
      if(k==='volunteers') return; /* assigned for the task, not lost from the camp */
      S.res[k]=Math.max(0,(S.res[k]||0)+o.res[k]);
      if(k==='water') S.res.water=Math.min(capacities().waterCap,S.res.water);
    });
    if(shortVolunteers){ S.ind.morale=clamp(S.ind.morale-3,0,100); S.ind.safety=clamp(S.ind.safety-3,0,100); }
    if(o.good){S.goodCount++;S.score+=10;}else S.score+=2;
    S.decisions.push({ev:currentEvent.id,good:!!o.good});
    campVoice(o.good?'good':'bad'); playSnd(o.good?'good':'bad');
    var names={health:'الصحة',morale:'الرضا',safety:'الأمان',privacy:'الخصوصية'};
    var deltas=Object.keys(o.fx||{}).map(function(k){var d=o.fx[k];return names[k]+' '+(d>=0?'+':'')+ar(d);}).join(' · ');
    addLog('قرار «'+currentEvent.title+'»: '+(o.good?'صح':'غلط')+'.');
    S.dayQueue.shift();
    var react=elG('campReact');
    react.innerHTML='<div class="emp-react">'+(o.good?'✅ ':'⚠️ ')+escG(o.react)+
      (shortVolunteers?'<div style="color:#b30d25;font-weight:900;margin-top:5px">المتطوعون الفاضيون كانوا أقل من المطلوب، فالتنفيذ اتأخر.</div>':'')+
      '<div style="margin-top:6px;color:#8f0d22;font-weight:900">'+deltas+'</div></div>'+
      '<button class="emp-btn" data-action="decision-next">ارجع للمخيم ▶</button>';
    Array.prototype.forEach.call(document.querySelectorAll('#campOpts .emp-opt'),function(b){b.disabled=true;});
    currentEvent=null; updateUI();
  }
  function endDay(){
    S.phase='night'; S.weather='clear'; currentEvent=null;
    var c=sphereCheck(), notes=[];
    S.res.water=Math.max(0,S.res.water-c.need.waterDay);
    S.res.food=Math.max(0,S.res.food-c.need.foodDay);
    if(!c.coveredOk){
      var cr=1-c.cap.covered/c.need.covered;
      S.ind.health=clamp(S.ind.health-Math.ceil(cr*30),0,100);
      S.ind.privacy=clamp(S.ind.privacy-Math.ceil(cr*36),0,100);
      S.ind.morale=clamp(S.ind.morale-Math.ceil(cr*20),0,100);
      notes.push('المساحة أقل من ٣.٥م² للفرد — زحمة وخصوصية ضعيفة وخطر عدوى.');
    }
    if(!c.toiletsOk){
      var tr=1-c.cap.toilets/c.need.toilets;
      S.ind.health=clamp(S.ind.health-Math.ceil(tr*34),0,100);
      S.ind.morale=clamp(S.ind.morale-Math.ceil(tr*18),0,100);
      notes.push('الحمامات أقل من حمام لكل ٢٠ — طوابير وخطر أوبئة.');
    }
    if(!c.waterOk){S.ind.health=clamp(S.ind.health-8,0,100);S.ind.morale=clamp(S.ind.morale-6,0,100);notes.push('المياه أقل من ١٥ لتر للفرد.');}
    if(!c.foodOk){S.ind.health=clamp(S.ind.health-6,0,100);S.ind.morale=clamp(S.ind.morale-8,0,100);notes.push('حصص الأكل أقل من احتياج اليوم.');}
    if(!c.blanketsOk){S.ind.morale=clamp(S.ind.morale-5,0,100);S.ind.health=clamp(S.ind.health-3,0,100);notes.push('بطاطين أقل من عدد الأفراد.');}
    if(bState('medical').level>=2){S.ind.health=clamp(S.ind.health+1,0,100);notes.push('النقطة الطبية المطورة رفعت الصحة.');}
    if(bState('isolation').level>=2){S.ind.health=clamp(S.ind.health+1,0,100);notes.push('العزل المطور احتوى العدوى أفضل.');}
    if(bState('gate').level>=2){S.ind.safety=clamp(S.ind.safety+1,0,100);notes.push('السور والبوابة رفعا الأمان.');}
    if(bState('kitchen').level>=2){S.ind.morale=clamp(S.ind.morale+1,0,100);notes.push('المطبخ المطور رفع رضا الأسر.');}
    /* overnight staff production */
    applyReward({water:220*bState('water').level,food:70*bState('kitchen').level,blankets:8*bState('store').level,materials:18*bState('hq').level});
    var arrivals=[20,0,40,60,0,0][S.day-1]||0;
    if(arrivals){S.people+=arrivals;S.families+=Math.round(arrivals/4);notes.push('وصل '+ar(arrivals)+' نازح جديد بالليل.');}
    if(S.day%2===0){applyReward({water:1500,food:350});notes.push('وصلت إمدادات مجدولة: تانكر مياه وحصص أكل.');}
    addLog('انتهى اليوم '+ar(S.day)+'.');
    var finished=S.day>=S.maxDay;
    openPanel(panelHead('🌙','نهاية اليوم '+ar(S.day),'تقرير الليل بعد استهلاك المياه والأكل وفحص معايير سفير.')+
      (notes.length?'<ul class="emp-log">'+notes.map(function(n){return '<li>'+escG(n)+'</li>';}).join('')+'</ul>':'<p>ليلة هادية، والمعايير متحققة. المخيم بينام بأمان.</p>')+
      '<button class="emp-btn" data-action="night-next">'+(finished?'النتيجة النهائية 🏁':'▶ ابدأ اليوم اللي بعده')+'</button>','night');
    updateUI();
  }
  function renderResult(){
    S.phase='result'; S.weather='clear'; currentEvent=null;
    var avg=Math.round((S.ind.health+S.ind.morale+S.ind.safety+S.ind.privacy)/4);
    var stars=(avg>=75&&S.goodCount>=10)?3:(avg>=58&&S.goodCount>=8)?2:(avg>=42&&S.goodCount>=5)?1:0;
    var title=stars===3?'قائد مخيم من الطراز الأول 🏆':stars===2?'مخيم صمد بكرامة':stars===1?'نجاة بصعوبة':'المخيم محتاج قائد أهدى';
    campVoice(stars>=2?'win':'warn');
    var key='code7-camp-'+userId(), prev=0;
    try{prev=(JSON.parse(localStorage.getItem(key)||'{}').best)||0;}catch(e){}
    var gained=Math.max(0,avg-prev);
    try{localStorage.setItem(key,JSON.stringify({best:Math.max(prev,avg),stars:stars}));}catch(e){}
    if(gained>0&&typeof window.c7Award==='function'&&typeof P!=='undefined'&&P){try{window.c7Award(gained);}catch(e){}}
    var built=BUILDINGS.filter(function(b){return bState(b.id).level>0;}).length;
    openPanel('<div class="emp-stars">'+[0,1,2].map(function(i){return '<span class="'+(i<stars?'':'off')+'">★</span>';}).join('')+'</div>'+
      '<h3 style="text-align:center">'+title+'</h3><p style="text-align:center">أدرت مدينة مخيم فيها '+ar(S.people)+' نازح لمدة '+ar(S.maxDay)+' أيام.<br>'+
      'قرارات صح: '+ar(S.goodCount)+' من '+ar(S.decisions.length)+' · متوسط المؤشرات: '+ar(avg)+'%'+(gained?'<br>+'+ar(gained)+' نقطة':'')+'<br>'+
      'مبانٍ شغالة: '+ar(built)+' · ترقيات وبناء: '+ar(S.stats.built)+' · رحلات منطقة: '+ar(S.stats.expeditions)+'</p>'+
      '<p class="sub" style="text-align:center">السطر الذهبي: المخيم الناجح مش خيام كتير — تسجيل ومياه نظيفة وعزل وخصوصية من أول يوم.</p>'+
      '<button class="emp-btn" data-action="again">العب تاني</button><button class="emp-btn dark" data-action="home">رجوع</button>','result');
    updateUI();
  }
  function renderIntro(){
    S=newGame(); selectedBuilding=null; currentEvent=null; camera={x:0,y:42,zoom:0.76};
    renderCity(); startDay();
    openPanel(panelHead('⛺','انت قائد مدينة المخيم','سيول ضربت المنطقة و٤٠ أسرة وصلت. دي مدينتك: اسحب للتحريك، قرّب وبعّد، ودوس على أي مبنى.')+
      '<p>ابنِ ورقّي المباني، اجمع الإنتاج من الفقاعات، نفذ المهام، وابعت فرق على خريطة المنطقة. عندك ٦ أيام و١٢ حدثًا، وقواعد سفير بتحكم السعة: <b>٣.٥م² للفرد · ١٥ لتر مياه · حمام لكل ٢٠ · عزل منفصل</b>.</p>'+
      '<button class="emp-btn" data-action="close-panel">▶ ابدأ القيادة</button>','intro');
  }
  function completeTimers(){
    var changed=false;
    BUILDINGS.forEach(function(b){
      var st=bState(b.id);
      if(st.constructUntil&&st.constructUntil<=nowMs()){
        st.level=st.targetLevel; st.constructUntil=0; S.stats.built++; changed=true;
        if(b.prod) st.collectReadyAt=nowMs()+6000;
        addLog('اكتمل '+(st.level===1?'بناء':'ترقية')+' '+b.name+' للمستوى '+ar(st.level)+'.');
        toast(b.icon+' '+b.name+' بقى مستوى '+ar(st.level));
        playSnd('good');
        if(currentPanel&&currentPanel.type==='building'&&currentPanel.id===b.id) openBuilding(b.id);
        if(currentPanel&&currentPanel.type==='build') openBuildMenu();
      }
      if(collectReady(b)&&!st.notified){st.notified=true;changed=true;}
    });
    if(S.expedition&&S.expedition.endsAt<=nowMs()){
      var d=DESTINATIONS.filter(function(x){return x.id===S.expedition.id;})[0];
      S.expedition=null; S.stats.expeditions++; changed=true;
      if(d){applyReward(d.reward); if(d.health)S.ind.health=clamp(S.ind.health+d.health,0,100);
        addLog('رجع فريق '+d.name+' بـ '+rewardText(d.reward)+'.');
        toast('🚚 رجع فريق '+d.name+': '+rewardText(d.reward)); playSnd('good');}
      if(currentPanel&&currentPanel.type==='world') openWorld();
    }
    if(changed) updateUI();
  }
  function startTick(){
    stopTick();
    tickTimer=setInterval(function(){
      if(!S||!elG('campStage')){stopTick();return;}
      completeTimers(); updateUI();
      if(currentEvent&&nowMs()>=S.eventDueAt&&!currentPanel) openEvent();
      if(currentPanel&&currentPanel.type==='building'){
        var st=bState(currentPanel.id),ct=elG('campConstructText'),cb=elG('campConstructBar');
        if(st.constructUntil>nowMs()&&ct&&cb){ct.textContent=ar(Math.ceil((st.constructUntil-nowMs())/1000));cb.style.width=clamp(100-(st.constructUntil-nowMs())/(st.constructTotal*10),0,100)+'%';}
      }
      if(currentPanel&&currentPanel.type==='world'&&S.expedition){
        var et=elG('campExpText'),eb2=elG('campExpBar');
        if(et&&eb2){et.textContent=ar(Math.ceil((S.expedition.endsAt-nowMs())/1000));eb2.style.width=clamp(100-(S.expedition.endsAt-nowMs())/(S.expedition.total*10),0,100)+'%';}
      }
    },1000);
  }
  function stopTick(){ if(tickTimer) clearInterval(tickTimer); tickTimer=null; }
  function stopMap(){ if(raf) cancelAnimationFrame(raf); raf=null; stopTick(); }

  /* ================= CANVAS CITY ================= */
  var TILE_W=92,TILE_H=46;
  function iso(gx,gy){ return [(gx-gy)*TILE_W/2,(gx+gy)*TILE_H/2]; }
  function project(cv,gx,gy){
    var p=iso(gx,gy), r=cv.getBoundingClientRect();
    return [r.width/2+camera.x+p[0]*camera.zoom, r.height*0.47+camera.y+(p[1]-230)*camera.zoom];
  }
  function seedActors(){
    walkers=[];smoke=[];rainDrops=[];confetti=[];
    var paths=[[5,1.5,2,2.5],[5,1.5,8,2],[4.5,3.5,7,3.5],[2,5.5,5,7],[7,4.5,8.5,6],[5.5,7.5,5,4],[1.8,6.5,4,7]];
    for(var i=0;i<28;i++) walkers.push({p:paths[i%paths.length],t:Math.random(),sp:.012+Math.random()*.018,dir:i%2?1:-1,
      c:i%4===0?'#d81b35':['#f2ead8','#4f7fc9','#e8b84b','#7fc94f'][i%4],ph:Math.random()*6.28});
    for(var j=0;j<150;j++) rainDrops.push({x:Math.random(),y:Math.random(),s:.6+Math.random()});
    for(var k=0;k<100;k++) confetti.push({x:Math.random(),y:-Math.random()*.7,vy:.004+Math.random()*.006,vx:(Math.random()-.5)*.003,r:Math.random()*6.28,vr:(Math.random()-.5)*.2,c:['#e8112d','#e8b84b','#4db3dd','#7fc94f','#fff'][k%5]});
  }
  function poly(ctx,pts,fill,stroke,lw){
    ctx.beginPath();pts.forEach(function(p,i){i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);});ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||2;ctx.stroke();}
  }
  function diamond(ctx,gx,gy,w,d,fill,stroke){
    var pts=[iso(gx-w/2,gy-d/2),iso(gx+w/2,gy-d/2),iso(gx+w/2,gy+d/2),iso(gx-w/2,gy+d/2)];
    poly(ctx,pts,fill,stroke,2); return pts;
  }
  function isoBox(ctx,gx,gy,w,d,h,left,right,top){
    var a=iso(gx-w/2,gy-d/2),b=iso(gx+w/2,gy-d/2),c=iso(gx+w/2,gy+d/2),e=iso(gx-w/2,gy+d/2);
    var a2=[a[0],a[1]-h],b2=[b[0],b[1]-h],c2=[c[0],c[1]-h],e2=[e[0],e[1]-h];
    poly(ctx,[e,c,c2,e2],left,'rgba(80,50,20,.35)',1.5);
    poly(ctx,[b,c,c2,b2],right,'rgba(80,50,20,.35)',1.5);
    poly(ctx,[a,b,c,e].map(function(p){return [p[0],p[1]-h];}),top,'rgba(80,50,20,.3)',1.5);
    return {a:a,b:b,c:c,e:e,a2:a2,b2:b2,c2:c2,e2:e2};
  }
  function roof(ctx,gx,gy,w,d,h,rh,color){
    var a=iso(gx-w/2,gy-d/2),b=iso(gx+w/2,gy-d/2),c=iso(gx+w/2,gy+d/2),e=iso(gx-w/2,gy+d/2);
    var r1=iso(gx-w/2,gy),r2=iso(gx+w/2,gy);
    r1[1]-=h+rh;r2[1]-=h+rh;
    [a,b,c,e].forEach(function(p){p[1]-=h;});
    poly(ctx,[e,c,r2,r1],color,'rgba(80,40,15,.4)',1.5);
    poly(ctx,[b,c,r2],shade(color,-18),'rgba(80,40,15,.4)',1.5);
    poly(ctx,[a,e,r1],shade(color,14),'rgba(80,40,15,.35)',1.5);
  }
  function shade(hex,amt){
    var n=parseInt(hex.slice(1),16),r=clamp((n>>16)+amt,0,255),g=clamp((n>>8&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }
  function crescent(ctx,x,y,r,color,bg){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fill();
    ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x+r*.42,y-r*.12,r*.82,0,6.29);ctx.fill();
  }
  function flag(ctx,gx,gy,h,scale){
    var p=iso(gx,gy);ctx.strokeStyle='#6e4c12';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],p[1]-h);ctx.stroke();
    var wave=Math.sin(Date.now()/280+gx)*3*scale;
    poly(ctx,[[p[0],p[1]-h],[p[0]+34*scale,p[1]-h+5*scale+wave],[p[0]+34*scale,p[1]-h+22*scale+wave],[p[0],p[1]-h+18*scale]],'#fff','#c9a24b',1.5);
    crescent(ctx,p[0]+15*scale,p[1]-h+11*scale,7*scale,'#e8112d','#fff');
  }
  function tent(ctx,gx,gy,s,color){
    diamond(ctx,gx,gy,1.05*s,.9*s,'rgba(90,60,25,.18)');
    var l=iso(gx-.52*s,gy+.38*s),r=iso(gx+.52*s,gy+.38*s),back=iso(gx,gy-.48*s),front=iso(gx,gy+.42*s);
    var ridgeB=[back[0],back[1]-48*s],ridgeF=[front[0],front[1]-48*s];
    poly(ctx,[l,front,ridgeF],shade(color,-22),'rgba(90,60,25,.35)',1.5);
    poly(ctx,[r,front,ridgeF],color,'rgba(90,60,25,.35)',1.5);
    poly(ctx,[l,back,ridgeB,ridgeF],shade(color,12),'rgba(90,60,25,.3)',1.5);
    poly(ctx,[r,back,ridgeB,ridgeF],shade(color,-8),'rgba(90,60,25,.3)',1.5);
    var door=iso(gx,gy+.43*s);
    poly(ctx,[[door[0]-11*s,door[1]],[door[0]+11*s,door[1]],[door[0],door[1]-34*s]],'#5e4212');
  }
  function cylinder(ctx,gx,gy,r,h,color){
    var p=iso(gx,gy);
    ctx.fillStyle=shade(color,-25);ctx.fillRect(p[0]-r,p[1]-h,r*2,h);
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*.34,0,0,Math.PI);ctx.fill();
    ctx.fillStyle=shade(color,28);ctx.beginPath();ctx.ellipse(p[0],p[1]-h,r,r*.34,0,0,6.29);ctx.fill();
    ctx.strokeStyle='rgba(30,70,90,.45)';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(p[0]-r*.55,p[1]-h+5,r*.28,h-10);
  }
  function palm(ctx,gx,gy,s){
    var p=iso(gx,gy);ctx.strokeStyle='#7a5225';ctx.lineWidth=5*s;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo(p[0]+8*s,p[1]-34*s,p[0]+15*s,p[1]-58*s);ctx.stroke();
    ctx.strokeStyle='#3f8f3a';ctx.lineWidth=4*s;
    for(var i=0;i<7;i++){var a=-2.7+i*.48;ctx.beginPath();ctx.moveTo(p[0]+15*s,p[1]-58*s);ctx.quadraticCurveTo(p[0]+15*s+Math.cos(a)*30*s,p[1]-58*s+Math.sin(a)*18*s-12*s,p[0]+15*s+Math.cos(a)*46*s,p[1]-58*s+Math.sin(a)*28*s+8*s);ctx.stroke();}
  }
  function pickup(ctx,gx,gy,s){
    diamond(ctx,gx,gy,1.25*s,.62*s,'rgba(0,0,0,.18)');
    isoBox(ctx,gx-.18*s,gy,.82*s,.5*s,24*s,'#d8dde2','#f4f6f8','#ffffff');
    isoBox(ctx,gx+.38*s,gy,.42*s,.48*s,34*s,'#c7ced6','#eef2f5','#fff');
    var p=iso(gx+.38*s,gy);ctx.fillStyle='#7fc4dd';ctx.fillRect(p[0]-8*s,p[1]-31*s,17*s,13*s);
    crescent(ctx,iso(gx-.2*s,gy+.28*s)[0],iso(gx-.2*s,gy+.28*s)[1]-13*s,8*s,'#e8112d','#f4f6f8');
    [[-.42,.3],[.42,.3]].forEach(function(o){var w=iso(gx+o[0]*s,gy+o[1]*s);ctx.fillStyle='#222';ctx.beginPath();ctx.arc(w[0],w[1],8*s,0,6.29);ctx.fill();ctx.fillStyle='#bbb';ctx.beginPath();ctx.arc(w[0],w[1],3.5*s,0,6.29);ctx.fill();});
  }
  function drawBuilding(ctx,b,ts){
    var st=bState(b.id), lvl=st.level, constructing=st.constructUntil>nowMs();
    var scale=(0.9+Math.max(1,lvl)*0.09)*b.size/1.5;
    diamond(ctx,b.gx,b.gy,b.size*1.28,b.size*1.08,lvl?'rgba(245,220,165,.72)':'rgba(255,245,210,.42)','rgba(138,100,36,.55)');
    if(selectedBuilding===b.id){
      var sp=iso(b.gx,b.gy);ctx.strokeStyle='#ffd76a';ctx.lineWidth=4/camera.zoom;ctx.beginPath();ctx.ellipse(sp[0],sp[1]+8,b.size*58,b.size*25,0,0,6.29);ctx.stroke();
    }
    if(!lvl&&!constructing){
      ctx.save();ctx.setLineDash([8,7]);diamond(ctx,b.gx,b.gy,b.size,b.size*.82,null,'#8a6424');ctx.restore();
      var pp=iso(b.gx,b.gy);ctx.font='34px sans-serif';ctx.textAlign='center';ctx.fillText('🔨',pp[0],pp[1]-8);
      return;
    }
    var drawLvl=Math.max(1,lvl);
    if(b.id==='hq'){
      isoBox(ctx,b.gx,b.gy,1.35*scale,1.05*scale,58*scale,'#e8dcc2','#fff6df','#c94f4f');
      roof(ctx,b.gx,b.gy,1.48*scale,1.16*scale,58*scale,30*scale,'#b83a3a');
      flag(ctx,b.gx,b.gy-.1,112*scale,scale);
      isoBox(ctx,b.gx+.72*scale,b.gy+.35*scale,.45*scale,.42*scale,34*scale,'#d8c9a8','#f2e5c4','#8a6424');
      if(drawLvl>=2) isoBox(ctx,b.gx-.72*scale,b.gy+.32*scale,.42*scale,.4*scale,42*scale,'#d8c9a8','#fff0cf','#b83a3a');
      if(drawLvl>=3){flag(ctx,b.gx-.55*scale,b.gy+.45*scale,76*scale,scale*.75);flag(ctx,b.gx+.58*scale,b.gy+.48*scale,76*scale,scale*.75);}
    } else if(b.id==='housing'||b.id==='housing2'){
      var count=2+drawLvl*2, offs=[[-.48,-.25],[.42,-.3],[-.05,.28],[.62,.32],[-.68,.35],[.12,-.58],[-.35,.62],[.72,-.05]];
      for(var i=0;i<count;i++) tent(ctx,b.gx+offs[i][0]*scale,b.gy+offs[i][1]*scale,.72*scale,i%3?'#f4ead2':'#dfe9ef');
      flag(ctx,b.gx+.72*scale,b.gy-.55*scale,72*scale,scale*.8);
      if(drawLvl>=2){var a=iso(b.gx-.75*scale,b.gy+.65*scale),bb=iso(b.gx+.75*scale,b.gy+.65*scale);ctx.strokeStyle='#7a5a1e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a[0],a[1]-34*scale);ctx.lineTo(bb[0],bb[1]-34*scale);ctx.stroke();
        ['#e8112d','#4db3dd','#fff','#e8b84b'].forEach(function(c,j){var x=a[0]+(bb[0]-a[0])*(j+1)/5;ctx.fillStyle=c;ctx.fillRect(x-7*scale,a[1]-34*scale,14*scale,18*scale);});}
    } else if(b.id==='water'){
      cylinder(ctx,b.gx-.38*scale,b.gy,34*scale,66*scale,'#3d9bc4');
      cylinder(ctx,b.gx+.42*scale,b.gy+.12*scale,28*scale,54*scale,'#57b7d9');
      if(drawLvl>=2)cylinder(ctx,b.gx+.05*scale,b.gy-.48*scale,30*scale,76*scale,'#2f87b3');
      if(drawLvl>=3)cylinder(ctx,b.gx+.72*scale,b.gy-.35*scale,24*scale,62*scale,'#6fc7e8');
      var wp=iso(b.gx,b.gy+.62*scale);ctx.font='bold '+(24*scale)+'px sans-serif';ctx.textAlign='center';ctx.fillText('💧',wp[0],wp[1]);
    } else if(b.id==='kitchen'){
      isoBox(ctx,b.gx,b.gy,1.25*scale,.95*scale,50*scale,'#e5c99a','#fff0cf','#d97b36');
      roof(ctx,b.gx,b.gy,1.38*scale,1.05*scale,50*scale,25*scale,'#c96a2e');
      isoBox(ctx,b.gx+.45*scale,b.gy-.25*scale,.22*scale,.22*scale,82*scale,'#8a6a55','#a8846a','#5e4212');
      for(var k=0;k<drawLvl;k++) cylinder(ctx,b.gx-.55*scale+k*.42*scale,b.gy+.58*scale,15*scale,18*scale,'#777');
      if(Math.random()<.45)smoke.push({gx:b.gx+.45*scale,gy:b.gy-.25*scale,y:0,r:8,a:.3});
    } else if(b.id==='medical'){
      isoBox(ctx,b.gx,b.gy,1.25*scale,.95*scale,56*scale,'#e8edf0','#ffffff','#dfe8ec');
      roof(ctx,b.gx,b.gy,1.38*scale,1.05*scale,56*scale,24*scale,'#e8112d');
      var mp=iso(b.gx,b.gy+.52*scale);crescent(ctx,mp[0],mp[1]-30*scale,17*scale,'#e8112d','#fff');
      if(drawLvl>=2)isoBox(ctx,b.gx+.72*scale,b.gy+.25*scale,.45*scale,.45*scale,38*scale,'#e8edf0','#fff','#e8112d');
      if(drawLvl>=3)flag(ctx,b.gx-.6*scale,b.gy-.4*scale,88*scale,scale*.8);
    } else if(b.id==='store'){
      isoBox(ctx,b.gx,b.gy,1.35*scale,1.0*scale,54*scale,'#b9c0c7','#e8edf0','#7a8794');
      roof(ctx,b.gx,b.gy,1.48*scale,1.1*scale,54*scale,26*scale,'#5e7182');
      for(var s2=0;s2<2+drawLvl;s2++)isoBox(ctx,b.gx-.65*scale+(s2%3)*.38*scale,b.gy+.62*scale+Math.floor(s2/3)*.25*scale,.32*scale,.3*scale,24*scale,'#b98245','#d8a960','#8a5a2b');
      pickup(ctx,b.gx+.55*scale,b.gy+.72*scale,.72*scale);
    } else if(b.id==='toilets'||b.id==='toilets2'){
      var cabins=3+drawLvl*2;
      for(var t2=0;t2<cabins;t2++){
        var gx=b.gx-.72*scale+(t2%5)*.36*scale, gy=b.gy-.18*scale+Math.floor(t2/5)*.48*scale;
        isoBox(ctx,gx,gy,.3*scale,.34*scale,48*scale,'#4d8f6a','#69b985','#2f6b4a');
        var dp=iso(gx,gy+.19*scale);ctx.fillStyle='#24573c';ctx.fillRect(dp[0]-7*scale,dp[1]-38*scale,14*scale,38*scale);
      }
      var lp=iso(b.gx+.78*scale,b.gy+.45*scale);ctx.strokeStyle='#5e4212';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(lp[0],lp[1]);ctx.lineTo(lp[0],lp[1]-62*scale);ctx.stroke();
      ctx.fillStyle='#ffe9a8';ctx.beginPath();ctx.arc(lp[0],lp[1]-66*scale,8*scale,0,6.29);ctx.fill();
    } else if(b.id==='isolation'){
      ctx.save();ctx.setLineDash([7,6]);diamond(ctx,b.gx,b.gy,1.65*scale,1.25*scale,null,'#7a3b8f');ctx.restore();
      tent(ctx,b.gx-.38*scale,b.gy,.78*scale,'#f2e8f5');tent(ctx,b.gx+.45*scale,b.gy+.18*scale,.72*scale,'#e5d5ef');
      if(drawLvl>=2)tent(ctx,b.gx+.05*scale,b.gy-.48*scale,.68*scale,'#fff');
      isoBox(ctx,b.gx+.72*scale,b.gy+.55*scale,.3*scale,.3*scale,42*scale,'#7a3b8f','#9b5bb3','#5e2b70');
      flag(ctx,b.gx-.72*scale,b.gy-.5*scale,70*scale,scale*.72);
    } else if(b.id==='gate'){
      var left=iso(b.gx-.72*scale,b.gy),right=iso(b.gx+.72*scale,b.gy);
      isoBox(ctx,b.gx-.72*scale,b.gy,.34*scale,.4*scale,72*scale,'#c9b18a','#e8d5aa','#8a6424');
      isoBox(ctx,b.gx+.72*scale,b.gy,.34*scale,.4*scale,72*scale,'#c9b18a','#e8d5aa','#8a6424');
      ctx.strokeStyle='#8a6424';ctx.lineWidth=10*scale;ctx.beginPath();ctx.moveTo(left[0],left[1]-72*scale);ctx.quadraticCurveTo((left[0]+right[0])/2,(left[1]+right[1])/2-102*scale,right[0],right[1]-72*scale);ctx.stroke();
      crescent(ctx,(left[0]+right[0])/2,(left[1]+right[1])/2-88*scale,15*scale,'#e8112d','#f7d99a');
      ctx.strokeStyle='#e8112d';ctx.lineWidth=7*scale;ctx.beginPath();ctx.moveTo(left[0]+8,right[1]-24*scale);ctx.lineTo(right[0]-8,left[1]-38*scale);ctx.stroke();
      pickup(ctx,b.gx+.15*scale,b.gy+.72*scale,.78*scale);
      if(drawLvl>=2){flag(ctx,b.gx-.72*scale,b.gy,104*scale,scale*.8);flag(ctx,b.gx+.72*scale,b.gy,104*scale,scale*.8);}
    }
    if(constructing){
      var cp=iso(b.gx,b.gy), w=b.size*62;
      ctx.strokeStyle='rgba(122,82,37,.9)';ctx.lineWidth=3;
      [-w,w].forEach(function(dx){ctx.beginPath();ctx.moveTo(cp[0]+dx,cp[1]+18);ctx.lineTo(cp[0]+dx*.72,cp[1]-92*scale);ctx.stroke();});
      ctx.beginPath();ctx.moveTo(cp[0]-w*.72,cp[1]-92*scale);ctx.lineTo(cp[0]+w*.9,cp[1]-104*scale);ctx.stroke();
      ctx.beginPath();ctx.moveTo(cp[0]+w*.45,cp[1]-99*scale);ctx.lineTo(cp[0]+w*.45,cp[1]-58*scale);ctx.stroke();
      isoBox(ctx,b.gx+.45,b.gy-.35,.28,.28,20,'#b98245','#d8a960','#8a5a2b');
    }
  }
  function drawFence(ctx){
    var lvl=bState('gate').level, expand=(lvl-1)*.38;
    var min=-.15-expand,max=11.15+expand,minY=-.15-expand,maxY=9.15+expand;
    var corners=[iso(min,minY),iso(max,minY),iso(max,maxY),iso(min,maxY)];
    ctx.strokeStyle='rgba(122,82,37,.85)';ctx.lineWidth=3;
    corners.forEach(function(p,i){
      var q=corners[(i+1)%4];
      ctx.beginPath();ctx.moveTo(p[0],p[1]-18);ctx.lineTo(q[0],q[1]-18);ctx.stroke();
      ctx.beginPath();ctx.moveTo(p[0],p[1]-34);ctx.lineTo(q[0],q[1]-34);ctx.stroke();
      var steps=18;
      for(var s=0;s<=steps;s++){
        if(i===2&&s>=8&&s<=10)continue; /* gate opening */
        var x=p[0]+(q[0]-p[0])*s/steps,y=p[1]+(q[1]-p[1])*s/steps;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-42);ctx.stroke();
      }
    });
  }
  function drawCity(cv,ts){
    var ctx=cv.getContext('2d');if(!ctx)return;
    var W=cv.width,H=cv.height,dpr=cv._dpr||1;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var w=W/dpr,h=H/dpr,night=S&&(S.phase==='night'||S.phase==='result');
    var sky=ctx.createLinearGradient(0,0,0,h);
    if(night){sky.addColorStop(0,'#101a38');sky.addColorStop(.55,'#27345e');sky.addColorStop(1,'#5a4630');}
    else if(S&&S.weather==='rain'){sky.addColorStop(0,'#5d7d99');sky.addColorStop(.55,'#9db3ad');sky.addColorStop(1,'#c9b184');}
    else{sky.addColorStop(0,'#79c7ef');sky.addColorStop(.48,'#f7d99a');sky.addColorStop(1,'#dfae62');}
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    /* Sinai mountains */
    ctx.fillStyle=night?'rgba(35,42,72,.9)':'rgba(166,105,72,.72)';
    ctx.beginPath();ctx.moveTo(0,h*.34);
    [0,.12,.24,.38,.52,.67,.82,1].forEach(function(x,i){ctx.lineTo(w*x,h*(.34-[.12,.03,.16,.06,.18,.08,.14,.05][i]));});
    ctx.lineTo(w,h*.42);ctx.lineTo(0,h*.42);ctx.closePath();ctx.fill();
    ctx.fillStyle=night?'#f5edd0':'#fff2a8';ctx.beginPath();ctx.arc(w*.86,h*.13,night?18:27,0,6.29);ctx.fill();
    ctx.save();
    ctx.translate(w/2+camera.x,h*.47+camera.y);ctx.scale(camera.zoom,camera.zoom);ctx.translate(0,-230);
    /* ground tiles */
    for(var gy=-4;gy<17;gy++)for(var gx=-6;gx<18;gx++){
      var alt=(gx+gy)%2===0;
      diamond(ctx,gx,gy,1.02,1.02,night?(alt?'#5d5138':'#66593d'):(alt?'#e4bd76':'#dcb26c'));
    }
    /* green/scrub patches */
    [[0,0],[10,0],[0,8],[10,8],[5,4],[-2,11],[12,11],[5,13]].forEach(function(p){diamond(ctx,p[0],p[1],1.7,1.2,night?'rgba(70,105,62,.55)':'rgba(116,166,82,.5)');});
    /* roads */
    ctx.lineCap='round';
    var roads=[[5,1.4,5,7.8],[1.5,3,8.7,3],[1.5,6.8,8.7,6.8],[5,4.8,1.4,2],[5,4.8,8.7,1.5],[5,4.8,8.7,6.8]];
    roads.forEach(function(r){
      var a=iso(r[0],r[1]),b=iso(r[2],r[3]);
      ctx.strokeStyle='rgba(146,105,58,.82)';ctx.lineWidth=24;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
      ctx.strokeStyle='rgba(255,238,190,.55)';ctx.lineWidth=2;ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.setLineDash([]);
    });
    drawFence(ctx);
    /* decorations */
    palm(ctx,.1,3.4,.9);palm(ctx,10.3,3,.95);palm(ctx,3.2,.1,.8);palm(ctx,7.8,8.5,.85);palm(ctx,.2,8.6,.8);palm(ctx,-1.5,11,.95);palm(ctx,11.5,10.5,.9);palm(ctx,8.8,13,.85);palm(ctx,1.2,13.5,.8);
    [[2.8,5.8],[6.4,1.8],[9.8,5.8],[4,8.5]].forEach(function(p){var q=iso(p[0],p[1]);ctx.fillStyle='#9b8b78';ctx.beginPath();ctx.ellipse(q[0],q[1],18,10,0,0,6.29);ctx.fill();});
    var sorted=BUILDINGS.slice().sort(function(a,b){return (a.gx+a.gy)-(b.gx+b.gy);});
    sorted.forEach(function(b){drawBuilding(ctx,b,ts);});
    /* kitchen smoke */
    smoke=smoke.filter(function(p){return p.a>.015;});
    smoke.forEach(function(p){p.y+=.7;p.r+=.25;p.a*=.97;var q=iso(p.gx,p.gy);var rg=ctx.createRadialGradient(q[0],q[1]-92-p.y,0,q[0],q[1]-92-p.y,p.r*2);rg.addColorStop(0,'rgba(245,245,245,'+p.a+')');rg.addColorStop(1,'rgba(245,245,245,0)');ctx.fillStyle=rg;ctx.beginPath();ctx.arc(q[0],q[1]-92-p.y,p.r*2,0,6.29);ctx.fill();});
    /* people */
    walkers.forEach(function(p){
      p.t+=p.sp*p.dir/28;if(p.t>1){p.t=1;p.dir=-1;}if(p.t<0){p.t=0;p.dir=1;}
      var gx=p.p[0]+(p.p[2]-p.p[0])*p.t,gy=p.p[1]+(p.p[3]-p.p[1])*p.t,q=iso(gx,gy);
      var bob=Math.abs(Math.sin(ts/170+p.ph))*3;
      ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(q[0],q[1]+3,8,3.5,0,0,6.29);ctx.fill();
      ctx.fillStyle=p.c;ctx.beginPath();ctx.roundRect?ctx.roundRect(q[0]-6,q[1]-20-bob,12,20,6):ctx.rect(q[0]-6,q[1]-20-bob,12,20);ctx.fill();
      ctx.fillStyle='#d9a878';ctx.beginPath();ctx.arc(q[0],q[1]-25-bob,6,0,6.29);ctx.fill();
      if(p.c==='#d81b35')crescent(ctx,q[0],q[1]-11-bob,4,'#fff','#d81b35');
    });
    ctx.restore();
    /* labels, collect bubbles, construction bars in screen space */
    ctx.textAlign='center';
    BUILDINGS.forEach(function(b,i){
      var st=bState(b.id),p=project(cv,b.gx,b.gy);
      if(p[0]<-90||p[0]>w+90||p[1]<-70||p[1]>h+70)return;
      var SHORT={hq:'القيادة',housing:'السكن',housing2:'سكن جديد',water:'المياه',kitchen:'المطبخ',medical:'الطبية',store:'المخزن',toilets:'الحمامات',toilets2:'حمامات جديدة',isolation:'العزل',gate:'البوابة'};
      var label=b.icon+' '+(SHORT[b.id]||b.name)+(st.level?' '+'★'.repeat(st.level):'');
      ctx.font='800 11px Almarai,sans-serif';
      var tw=ctx.measureText(label).width+16;
      ctx.fillStyle='rgba(43,28,10,.82)';
      ctx.beginPath();ctx.roundRect?ctx.roundRect(p[0]-tw/2,p[1]-74*camera.zoom-18,tw,21,10):ctx.rect(p[0]-tw/2,p[1]-74*camera.zoom-18,tw,21);ctx.fill();
      ctx.strokeStyle='rgba(255,215,106,.9)';ctx.lineWidth=1.2;ctx.stroke();
      ctx.fillStyle='#ffe9b0';ctx.fillText(label,p[0],p[1]-74*camera.zoom-4);
      if(collectReady(b)){
        var by=p[1]-Math.max(62,118*camera.zoom)+Math.sin(ts/260+i)*4;
        ctx.fillStyle='rgba(255,215,106,.35)';ctx.beginPath();ctx.arc(p[0],by,23,0,6.29);ctx.fill();
        ctx.fillStyle='#fff7df';ctx.beginPath();ctx.arc(p[0],by,17,0,6.29);ctx.fill();
        ctx.strokeStyle='#c99635';ctx.lineWidth=2.5;ctx.stroke();
        ctx.font='17px sans-serif';ctx.fillText(RES_META[b.prod].icon,p[0],by+6);
        b._bubble=[p[0],by];
      } else b._bubble=null;
      if(st.constructUntil>nowMs()){
        var remain=Math.ceil((st.constructUntil-nowMs())/1000);
        var prog=clamp(1-(st.constructUntil-nowMs())/(st.constructTotal*1000),0,1);
        ctx.fillStyle='rgba(35,23,10,.88)';ctx.beginPath();ctx.roundRect?ctx.roundRect(p[0]-48,p[1]-104*camera.zoom,96,24,12):ctx.rect(p[0]-48,p[1]-104*camera.zoom,96,24);ctx.fill();
        ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.roundRect?ctx.roundRect(p[0]-44,p[1]-100*camera.zoom,88*prog,16,8):ctx.rect(p[0]-44,p[1]-100*camera.zoom,88*prog,16);ctx.fill();
        ctx.fillStyle='#34220c';ctx.font='900 11px Almarai,sans-serif';ctx.fillText('🔨 '+ar(remain)+' ث',p[0],p[1]-100*camera.zoom+12);
      }
    });
    /* weather + night + confetti */
    if(S&&S.weather==='cold'){ctx.fillStyle='rgba(120,165,225,.18)';ctx.fillRect(0,0,w,h);}
    if(S&&S.weather==='wind'){ctx.strokeStyle='rgba(232,205,160,.5)';ctx.lineWidth=2;ctx.beginPath();for(var d=0;d<24;d++){var dx=((d*173+ts*.12)%(w+100))-50,dy=70+(d*37)%(h-160);ctx.moveTo(dx,dy);ctx.lineTo(dx+52,dy-8);}ctx.stroke();}
    if(S&&S.weather==='rain'){
      ctx.fillStyle='rgba(38,54,78,.28)';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='rgba(195,225,255,.75)';ctx.lineWidth=1.6;ctx.beginPath();
      rainDrops.forEach(function(d){d.y+=.018*d.s;d.x+=.002;if(d.y>1){d.y=0;d.x=Math.random();}ctx.moveTo(d.x*w,d.y*h);ctx.lineTo(d.x*w-4,d.y*h+14*d.s);});
      ctx.stroke();
      if(ts>nextFlash){flash=1;nextFlash=ts+2800+Math.random()*4200;}
      if(flash>0){ctx.fillStyle='rgba(220,235,255,'+(flash*.38)+')';ctx.fillRect(0,0,w,h);flash*=.82;}
    }
    if(night){ctx.fillStyle='rgba(8,12,35,.24)';ctx.fillRect(0,0,w,h);}
    if(S&&S.phase==='result'){
      confetti.forEach(function(c){c.y+=c.vy;c.x+=c.vx;c.r+=c.vr;if(c.y>1.05){c.y=-.05;c.x=Math.random();}
        ctx.save();ctx.translate(c.x*w,c.y*h);ctx.rotate(c.r);ctx.fillStyle=c.c;ctx.fillRect(-3,-2,6,4);ctx.restore();});
    }
    var vg=ctx.createRadialGradient(w/2,h/2,h*.38,w/2,h/2,h*.92);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(35,20,5,.34)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
  }
  function startMap(){
    if(raf)cancelAnimationFrame(raf);
    seedActors();
    var cv=elG('campMap');if(!cv)return;
    function fit(){
      var r=cv.getBoundingClientRect();cv._dpr=Math.min(2,window.devicePixelRatio||1);
      cv.width=Math.round(r.width*cv._dpr);cv.height=Math.round(r.height*cv._dpr);
    }
    fit();setTimeout(fit,60);
    var last=0;
    function loop(ts){
      raf=requestAnimationFrame(loop);
      if(ts-last<33)return;last=ts;
      if(!document.body.contains(cv)){stopMap();return;}
      if(cv.clientWidth&&Math.abs(cv.width/cv._dpr-cv.clientWidth)>2)fit();
      drawCity(cv,ts);
    }
    raf=requestAnimationFrame(loop);
  }

  function bindStage(){
    var stage=elG('campStage'),cv=elG('campMap');
    stage.addEventListener('click',function(e){
      var btn=e.target.closest?e.target.closest('[data-action]'):null;
      if(btn){
        var action=btn.dataset.action,id=btn.dataset.id;
        click();
        if(action==='close-panel')closePanel();
        else if(action==='build-menu')openBuildMenu();
        else if(action==='quests')openQuests();
        else if(action==='reports')openReports();
        else if(action==='world')openWorld();
        else if(action==='open-building')openBuilding(id);
        else if(action==='upgrade')startConstruction(id);
        else if(action==='collect')collectBuilding(id,btn);
        else if(action==='claim')claimQuest(id);
        else if(action==='expedition')sendExpedition(id);
        else if(action==='main-action'){ if(S.phase==='result')return; if(S.nightReady)endDay(); else openEvent(); }
        else if(action==='zoom-in')camera.zoom=clamp(camera.zoom*1.18,.38,1.35);
        else if(action==='zoom-out')camera.zoom=clamp(camera.zoom/1.18,.38,1.35);
        else if(action==='center'){camera={x:0,y:42,zoom:.76};}
        else if(action==='opt'){
          if(decisionLocked)return;
          var i=+btn.dataset.i;
          if(decisionSel!==i){
            decisionSel=i;
            Array.prototype.forEach.call(document.querySelectorAll('#campOpts .emp-opt'),function(b){b.classList.toggle('sel',+b.dataset.i===i);});
          }else{decisionLocked=true;applyDecision(decisionOpts[i]);}
        }
        else if(action==='decision-next'){closePanel();prepareNextEvent();}
        else if(action==='night-next'){
          closePanel();
          if(S.day>=S.maxDay)renderResult();
          else{S.day++;S.phase='city';startDay();}
        }
        else if(action==='again')renderIntro();
        else if(action==='home'){
          stopMap();
          try{if(typeof renderHome==='function')renderHome();}catch(err){}
          try{show('scr-home');}catch(err){}
        }
        return;
      }
      if(e.target.id==='campEventBtn'){
        click(); if(S.nightReady)endDay(); else openEvent();
      }
    });
    var pointers={},drag=null,pinch=null;
    cv.addEventListener('pointerdown',function(e){
      cv.setPointerCapture(e.pointerId);
      pointers[e.pointerId]={x:e.clientX,y:e.clientY};
      var ids=Object.keys(pointers);
      if(ids.length===1)drag={x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y,moved:false};
      if(ids.length===2){
        var a=pointers[ids[0]],b=pointers[ids[1]];
        pinch={d:Math.hypot(a.x-b.x,a.y-b.y),zoom:camera.zoom};
        drag=null;
      }
    });
    cv.addEventListener('pointermove',function(e){
      if(!pointers[e.pointerId])return;
      pointers[e.pointerId]={x:e.clientX,y:e.clientY};
      var ids=Object.keys(pointers);
      if(ids.length===2&&pinch){
        var a=pointers[ids[0]],b=pointers[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);
        camera.zoom=clamp(pinch.zoom*d/Math.max(1,pinch.d),.38,1.35);
      }else if(drag){
        var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)>7)drag.moved=true;
        if(drag.moved){camera.x=clamp(drag.cx+dx,-360,360);camera.y=clamp(drag.cy+dy,-300,300);}
      }
    });
    function pointerEnd(e){
      var wasDrag=drag&&drag.moved;
      delete pointers[e.pointerId];
      if(Object.keys(pointers).length<2)pinch=null;
      if(!wasDrag&&e.type==='pointerup'){
        var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
        var hit=null,best=1e9;
        BUILDINGS.forEach(function(b){
          if(b._bubble&&Math.hypot(x-b._bubble[0],y-b._bubble[1])<30){hit={collect:b.id};best=-1;return;}
          var p=project(cv,b.gx,b.gy),d=Math.hypot(x-p[0],y-(p[1]-28*camera.zoom));
          if(d<best){best=d;hit={building:b.id};}
        });
        if(hit&&hit.collect){click();collectBuilding(hit.collect,{getBoundingClientRect:function(){return {left:e.clientX-15,top:e.clientY-15,width:30,height:30};}});}
        else if(hit&&best<64){click();openBuilding(hit.building);}
        else closePanel();
      }
      drag=null;
    }
    cv.addEventListener('pointerup',pointerEnd);
    cv.addEventListener('pointercancel',pointerEnd);
    cv.addEventListener('wheel',function(e){
      e.preventDefault();
      camera.zoom=clamp(camera.zoom*(e.deltaY<0?1.1:.9),.38,1.35);
    },{passive:false});
  }

  function openCamp(){
    try{show('scr-camp');}catch(e){}
    var s=elG('scr-camp');if(s)s.classList.remove('hidden');
    renderIntro();
  }
  try{
    var bc=elG('btnCamp');
    if(bc)bc.onclick=function(){click();openCamp();};
  }catch(e){}
  try{window.c7OpenCamp=openCamp;}catch(e){}

  /* test hooks (adversarial playtest) */
  try{
    window.__campTest={
      events:EVENTS,buildings:BUILDINGS,
      state:function(){return S;},
      camera:function(){return camera;},
      setCamera:function(x,y,z){camera={x:x,y:y,zoom:z};},
      completeTimers:function(){
        BUILDINGS.forEach(function(b){var st=bState(b.id);if(st.constructUntil)st.constructUntil=nowMs()-1;if(b.prod&&st.level)st.collectReadyAt=nowMs()-1;});
        if(S.expedition)S.expedition.endsAt=nowMs()-1;
        completeTimers();updateUI();
      },
      longestWins:function(){
        var n=0;EVENTS.forEach(function(e){var longest=e.opts.slice().sort(function(a,b){return b.t.length-a.t.length;})[0];if(longest.good)n++;});
        return n+'/'+EVENTS.length;
      },
      firstWins:function(){return EVENTS.filter(function(e){return e.opts[0].good;}).length+'/'+EVENTS.length+' (shuffled at runtime)';}
    };
  }catch(e){}
})();
