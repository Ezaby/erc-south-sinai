/* CODE 7 — قائد مخيم (Camp Leader simulation)
   Module: campsim.js — self-contained IIFE. Screen: scr-camp, body: campBody, tile: btnCamp.
   Goodgame Empire-style camp city (original Red Crescent content/art) with Sphere rules as game physics:
   3.5 m²/person covered, 15 L water/person/day, 1 toilet/20, isolation separate,
   toilets downhill & ≥30 m from water source. Days advance; each day 2 decisions
   (two-tap: preview then confirm) + nightly resource/indicator simulation.
   Voice: NO AI volunteer voice. Reaction slots are ready (CAMP_VOICE map, empty)
   for the real camp-leader volunteer to record later; text reactions show meanwhile.
   City: pan/zoom painted isometric world (generated day/sunset/night plates + sprite overlays), tappable buildings, build/upgrade timers,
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
        tile.innerHTML = '<span class="feat-art" style="background:linear-gradient(160deg,#f2c879,#c98d4b 55%,#8a5a2b)"></span>' +
          '<span class="feat-shade"></span><span class="feat-chip">محاكاة إدارة</span>' +
          '<span class="feat-body"><span class="feat-title">قائد مخيم</span>' +
          '<span class="feat-hook">أرض فاضية و٤٠ أسرة وصلت — ابنِ المخيم خيمة خيمة ومبنى مبنى بمعايير اسفير</span></span>';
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

  /* Drawn SVG icons (no emoji on camp surfaces): one stroke style, currentColor. */
  var ICONS={
    tent:'<path d="M3 20 12 5l9 15"/><path d="M12 12 8.6 20M12 12l3.4 8"/><path d="M2 20h20"/>',
    flag:'<path d="M6 21V4"/><path d="M6 5h11l-3 4 3 4H6"/>',
    drop:'<path d="M12 3.5c0 0-6 6.6-6 10.4a6 6 0 0 0 12 0C18 10.1 12 3.5 12 3.5Z"/>',
    bowl:'<path d="M3.5 13h17c-.4 4-4 7-8.5 7S3.9 17 3.5 13Z"/><path d="M8.5 9.5c0-2 2-2.2 2-4.5M13.5 9.5c0-2 2-2.2 2-4.5"/>',
    cross:'<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z"/>',
    box:'<path d="M4 8l8-4 8 4v8l-8 4-8-4Z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    toilet:'<circle cx="12" cy="5" r="2.2"/><path d="M12 8v6M8.5 21l2-7M15.5 21l-2-7M8 11h8"/>',
    shield:'<path d="M12 3l7 2.6V12c0 4.2-3 7.2-7 9-4-1.8-7-4.8-7-9V5.6Z"/>',
    hammer:'<path d="m13.5 4.5 6 6M11 7l6 6-2.8 2.8-6-6Z"/><path d="m10.6 11.4-6.4 6.4 2.4 2.4 6.4-6.4"/>',
    scroll:'<path d="M7 4h11v16H7z"/><path d="M10 8.5h5M10 12h5M10 15.5h3.5"/>',
    alert:'<path d="M12 4 2.8 20h18.4Z"/><path d="M12 10v4.6M12 17.6h.01"/>',
    chart:'<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V8M16.5 16v-3"/>',
    map:'<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
    people:'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 20c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 15.2c2.2.2 3.7 1.7 4.1 4.3"/>',
    bed:'<path d="M3 18v-7M3 15h18v3M3 15v3"/><path d="M3 13.5h18"/><path d="M6 13.5V11h5v2.5"/>',
    vest:'<path d="M9 4 5 7l2 3v10h10V10l2-3-4-3a3 3 0 0 1-6 0Z"/><path d="M12 7.2V20M7.5 14h9"/>',
    brick:'<rect x="3" y="7" width="18" height="10" rx="1"/><path d="M3 12h18M9 7v5M15 12v5M15 7v5M9 12v5"/>',
    heart:'<path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.4A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.4c0 3.8-3.5 7.1-8.5 11.1Z"/>',
    smile:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2M9 9.5h.01M15 9.5h.01"/>',
    lock:'<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2"/>',
    check:'<path d="m4.5 12.5 5 5L19.5 6.5"/>',
    truck:'<path d="M3 7h11v10H3zM14 10h4l3 3.5V17h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    basket:'<path d="M5 10h14l-1.6 9.5H6.6Z"/><path d="M8.5 10 12 4l3.5 6M9.5 13.5v3.5M14.5 13.5v3.5"/>',
    trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5.5H5a3 3 0 0 0 3.2 4M16 5.5h3a3 3 0 0 1-3.2 4M12 13v4M8.5 20h7M12 17v3"/>',
    moon:'<path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5Z"/>',
    home:'<path d="m4 11 8-7 8 7"/><path d="M6.5 9.5V20h11V9.5M10 20v-5h4v5"/>',
    store:'<path d="M4.5 10 6 4.5h12L19.5 10"/><path d="M4.5 10a2.4 2.4 0 0 0 5 0 2.4 2.4 0 0 0 5 0 2.4 2.4 0 0 0 5 0"/><path d="M6 13v7h12v-7M10 20v-4h4v4"/>',
    pin:'<path d="M12 21s-6.5-5.4-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.3"/>',
    mega:'<path d="m4 11 13-5v12L4 13Z"/><path d="M7 13.5V19a1.8 1.8 0 0 0 3.6 0v-4.2M20 9.5a4 4 0 0 1 0 5"/>',
    compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
    book:'<path d="M12 6c-1.8-1.6-4.2-2.2-7-2v14c2.8-.2 5.2.4 7 2 1.8-1.6 4.2-2.2 7-2V4c-2.8-.2-5.2.4-7 2Z"/><path d="M12 6v14"/>'
  };
  function ic(name){return '<svg class="emp-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||ICONS.tent)+'</svg>';}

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
        { t: 'جنوب المخيم أسفل الانحدار', fx: { health: 7, morale: 2, safety: 3, privacy: 2 }, react: 'حمامات أسفل مصدر المياه وبعيد ٣٠ متر على الأقل — دي قاعدة اسفير.', good: true },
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
        { t: 'طلب تانكر وتقنين عادل', fx: { health: 4, morale: 3, safety: 4, privacy: 0 }, res: { water: 1500 }, react: '١٥ لتر للفرد معيار اسفير، والتقنين العادل بيحفظ الثقة.', good: true },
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

  /* Endless-mode side events (after the core 6 days / 12 decisions). */
  var EXTRA_EVENTS = [
    { id:'official-visit', day:0, img:'assets/safe-scene-briefing.webp', title:'زيارة مسؤول',
      text:'مسؤول جاي يزور المخيم بعد ساعة، واللجان عايزة تعرض الاحتياجات.',
      opts:[
        { t:'جولة مع ممثلي البلوك واللجان', fx:{morale:5,safety:3,privacy:2,health:1}, react:'صوت الأسر وصل بنفسه، والاحتياجات اتسجلت بترتيب واضح.', good:true },
        { t:'تجهيز واجهة جميلة وإخفاء المشاكل مؤقتًا', fx:{morale:-6,safety:-3,privacy:-2,health:0}, react:'الصورة الحلوة ما بتصلحش حمام ولا بتجيب مياه.' },
        { t:'منع الأسر من الكلام أثناء الزيارة خالص', fx:{morale:-8,safety:-4,privacy:-3,health:0}, react:'إسكات الناس كسر الثقة وخلى الشكاوى تكبر.' }
      ] },
    { id:'aid-convoy', day:0, img:'assets/safe-scene-convoy.webp', title:'قافلة مساعدات',
      text:'وصلت قافلة فيها أكل وبطاطين ومواد بناء، والمخزن قرب يمتلئ.',
      opts:[
        { t:'جرد وتوزيع حسب قوائم الاحتياج', fx:{health:3,morale:6,safety:4,privacy:1}, res:{food:350,blankets:60,materials:45}, react:'الجرد منع الازدواج، وكل بلوك خد نصيبه المعلن.', good:true },
        { t:'توزيع فوري من العربية لأي حد واقف قريب', fx:{health:-2,morale:-5,safety:-6,privacy:0}, res:{food:200,blankets:30}, react:'الزحمة حول العربية ضيعت حق الأسر البعيدة.' },
        { t:'تخزين كل حاجة لحد ما تيجي تعليمات جديدة', fx:{health:-3,morale:-7,safety:-2,privacy:0}, res:{food:350,blankets:60,materials:45}, react:'المخزن مليان والناس محتاجة — التأخير نفسه قرار غلط.' }
      ] },
    { id:'generator', day:0, img:'assets/safe-scene-incident.webp', title:'عطل مولد',
      text:'المولد وقف، وإضاءة الحمامات والطريق للعزل انقطعت.',
      opts:[
        { t:'كشافات مؤقتة وفني صيانة فورًا', fx:{health:2,morale:3,safety:8,privacy:5}, res:{materials:-25}, react:'الإضاءة رجعت للحمامات والعزل قبل الليل.', good:true },
        { t:'الاكتفاء بضوء القمر لحد الصبح بدري', fx:{health:-2,morale:-5,safety:-9,privacy:-6}, react:'الطريق المظلم خطر حماية حقيقي، خصوصًا للنساء.' },
        { t:'تشغيل كل الأحمال على مولد صغير احتياطي', fx:{health:-3,morale:-2,safety:-7,privacy:-2}, react:'الحمل الزائد وقّع المولد الاحتياطي كمان.' }
      ] },
    { id:'heatwave', day:0, img:'assets/safe-scene-crowd.webp', title:'موجة حر',
      text:'الحرارة عدت ٤٢، والخيام سخنة جدًا وقت الظهر.',
      opts:[
        { t:'ظل ومياه إضافية وفحص المسنين', fx:{health:7,morale:5,safety:4,privacy:1}, res:{water:-700}, react:'الظل والترطيب والمتابعة منعوا ضربات الشمس.', good:true },
        { t:'إلغاء نقاط المياه الظهر لتوفير المخزون', fx:{health:-9,morale:-6,safety:-4,privacy:0}, react:'تقليل المياه في الحر خطر مباشر على الحياة.' },
        { t:'تجميع الكل تحت أكبر خيمة طول اليوم', fx:{health:-5,morale:-4,safety:-3,privacy:-7}, react:'الزحمة رفعت الحرارة وانتشار العدوى.' }
      ] },
    { id:'committee-dispute', day:0, img:'assets/safe-scene-briefing.webp', title:'خلاف لجان',
      text:'لجنة المياه ولجنة الشكاوى مختلفين على أولوية الإصلاحات.',
      opts:[
        { t:'اجتماع بلوك وترتيب أولويات معلن', fx:{health:2,morale:7,safety:4,privacy:2}, react:'القرار المشترك قلل الشكاوى وخلى التنفيذ أسرع.', good:true },
        { t:'فرض قرارك من غير سماع أي لجنة خالص', fx:{health:0,morale:-7,safety:-3,privacy:-2}, react:'القيادة من فوق كسرت مشاركة الأسر.' },
        { t:'تأجيل كل الإصلاحات لحد ما يتفقوا لوحدهم', fx:{health:-4,morale:-5,safety:-4,privacy:-1}, react:'التأجيل خلى العطل الصغير يكبر.' }
      ] },
    { id:'school-day', day:0, img:'assets/safe-scene-crowd.webp', title:'مساحة الأطفال',
      text:'الأطفال مالهمش مكان لعب آمن، وبيجروا بين العربيات.',
      opts:[
        { t:'ركن لعب مسيّج بعيد عن الطريق', fx:{health:3,morale:7,safety:8,privacy:2}, res:{materials:-30}, react:'مساحة صديقة للطفل بعيد عن الحركة — أمان وبهجة.', good:true },
        { t:'منع اللعب بره الخيام طول اليوم كله', fx:{health:-2,morale:-7,safety:1,privacy:-3}, react:'المنع الكلي خنق الأطفال وما حلش الخطر.' },
        { t:'ترك اللعب في الطريق مع تنبيه السائقين', fx:{health:-3,morale:1,safety:-9,privacy:0}, react:'التنبيه ما بيغنيش عن فصل الأطفال عن العربيات.' }
      ] }
  ];

  /* ================= EMPIRE-STYLE CAMP CITY =================
     Original Red Crescent content and canvas-drawn buildings. The camp is the
     player's city: pan/zoom, tap buildings, build/upgrade with timers, collect
     production, complete quests, send expeditions on a region map, and answer
     the six days / twelve two-tap decisions inside the same world. */
  /* The camp starts as EMPTY LAND and the player builds one structure at a
     time, in any order he chooses. Nothing stands before it is built;
     housing tents appear one by one while building. */
  var BUILDINGS = [
    { id:'hq', name:'مقر القيادة والتسجيل', icon:'flag', gx:4.6, gy:0.5, size:1.55, start:0, prod:'materials', prodBase:18, desc:'نقطة قيادة وتسجيل الأسر وتنسيق الفرق وطلبات الفرع. التسجيل يعني كل أسرة معروفة واحتياجها واضح.', stat:'إنتاج مواد بناء ومهام قيادة' },
    { id:'water', name:'خزانات المياه', icon:'drop', gx:9.2, gy:0.8, size:1.45, start:0, prod:'water', prodBase:260, desc:'تخزين وتوزيع مياه نظيفة بمعدل اسفير ١٥ لتر للفرد في اليوم، ونقطة المياه قريبة من السكن.', stat:'سعة تخزين وإنتاج مياه' },
    { id:'toilets', name:'الحمامات والغسيل', icon:'toilet', gx:1.6, gy:7.0, size:1.55, start:0, desc:'حمامات منفصلة للرجال والنساء، مضيئة وبأقفال داخلية، أسفل الانحدار وبعيد ٣٠ متر على الأقل عن مصدر المياه.', stat:'عدد الحمامات' },
    { id:'housing', name:'بلوك أ — خيام السكن', icon:'tent', gx:1.3, gy:1.6, size:1.8, start:0, desc:'الخيام بتقوم خيمة خيمة: كل مستوى وحدة (مجتمع) ١٦ أسرة حول حماماتها ونقطة مياهها، وكل ترقية تضيف وحدة كاملة.', stat:'مساحة مغطاة' },
    { id:'kitchen', name:'المطبخ الميداني', icon:'bowl', gx:7.4, gy:2.7, size:1.45, start:0, prod:'food', prodBase:90, desc:'وجبات ساخنة وحصص يومية منظمة بعيد عن السكن بمسافة أمان حريق.', stat:'إنتاج حصص أكل' },
    { id:'medical', name:'النقطة الطبية', icon:'cross', gx:4.2, gy:3.2, size:1.35, start:0, desc:'فرز وعلاج أولي وإحالة آمنة.', stat:'دعم صحة المخيم' },
    { id:'store', name:'مخزن الإغاثة', icon:'box', gx:9.1, gy:4.6, size:1.45, start:0, prod:'blankets', prodBase:12, desc:'بطاطين ومستلزمات أسر جاهزة للتوزيع المنظم.', stat:'إنتاج بطاطين ومستلزمات' },
    { id:'isolation', name:'منطقة العزل', icon:'shield', gx:8.6, gy:6.8, size:1.55, start:0, desc:'عزل منفصل بحمامات خاصة ومسار دخول مستقل، جنب النقطة الطبية.', stat:'احتواء العدوى' },
    { id:'gate', name:'البوابة والسور', icon:'home', gx:5.5, gy:7.8, size:1.55, start:0, desc:'بوابة تسجيل وحركة منظمة وسور يحمي حدود المخيم.', stat:'أمان وتوسيع حدود المخيم' },
    { id:'housing2', name:'بلوك ب — سكن جديد', icon:'tent', gx:1.2, gy:4.5, size:1.65, start:0, desc:'أرض بلوك ثانٍ: كل مستوى وحدة ١٦ أسرة، وكل ترقية تضيف وحدة كاملة بخدماتها.', stat:'وحدات سكنية إضافية' },
    { id:'toilets2', name:'بلوك حمامات جديد', icon:'toilet', gx:3.8, gy:7.2, size:1.35, start:0, desc:'حمامات وغسيل إضافي، أسفل الانحدار وبعيد ٣٠ متر على الأقل عن المياه.', stat:'حمامات إضافية' }
  ];
  var BUILD_COST = { hq:[25,70,115], water:[30,50,90], toilets:[25,40,75], housing:[40,55,95], kitchen:[30,55,95], medical:[35,60,105], store:[25,50,90], isolation:[35,60,105], gate:[25,65,110], housing2:[80,65,105], toilets2:[55,60,95] };
  var BUILD_TIME = { hq:8, water:10, toilets:8, housing:14, kitchen:10, medical:12, store:9, isolation:11, gate:9, housing2:16, toilets2:10 };
  function buildTime(id,target){ return BUILD_TIME[id]+(target-1)*5; }
  /* Free building (Mohamed's order): no prerequisites and no build order.
     The player is the decision-maker and may build anything in any order;
     Sphere consequences (indicators, night report, committee reports)
     teach the lesson instead of a lock. Guidance lives in the Sphere book. */
  function maxBuildTeams(){return bState('hq').level>=2?2:1;}
  function constructingCount(){ return BUILDINGS.filter(function(b){return bState(b.id).constructUntil>nowMs();}).length; }
  var DESTINATIONS = [
    { id:'branch', name:'مخزن الفرع', icon:'store', x:82, y:18, mins:24, costFood:55, reward:{materials:55,blankets:22}, text:'تانكر وفريق يجلب مواد بناء وبطاطين.' },
    { id:'waterstation', name:'محطة المياه', icon:'drop', x:18, y:22, mins:20, costFood:45, reward:{water:950}, text:'تانكر يملأ من محطة المياه ويرجع للمخيم.' },
    { id:'hospital', name:'المستشفى', icon:'cross', x:76, y:78, mins:26, costFood:50, reward:{food:70}, health:3, text:'إحالة حالات وجلب مستلزمات طبية.' },
    { id:'village', name:'قرية قريبة', icon:'home', x:16, y:76, mins:22, costFood:35, reward:{food:210,blankets:12}, text:'فريق تواصل يجلب دعمًا غذائيًا من الأهالي.' }
  ];
  var QUESTS = [
    { id:'collect3', icon:'basket', name:'اجمع إنتاج ٣ مبانٍ', reward:{materials:16}, rewardText:'+١٦ مواد بناء' },
    { id:'housing2lvl', icon:'tent', name:'وسّع السكن بوحدة جديدة', reward:{blankets:16}, rewardText:'+١٦ بطانية' },
    { id:'toilets14', icon:'toilet', name:'وصّل الحمامات إلى حمام لكل ٢٠', reward:{food:90}, rewardText:'+٩٠ حصة أكل' },
    { id:'expedition1', icon:'truck', name:'ابعت أول فريق على خريطة المنطقة', reward:{materials:24}, rewardText:'+٢٤ مواد بناء' },
    { id:'good4', icon:'check', name:'خد ٤ قرارات صح في الأحداث', reward:{volunteers:2}, rewardText:'+٢ متطوع' },
    { id:'gate2', icon:'shield', name:'رقّي البوابة والسور للمستوى ٢', reward:{materials:18}, rewardText:'+١٨ مواد بناء' },
    { id:'collect8', icon:'basket', name:'اجمع إنتاج ٨ مبانٍ', reward:{materials:28}, rewardText:'+٢٨ مواد بناء' },
    { id:'expedition3', icon:'truck', name:'ابعت ٣ فرق على خريطة المنطقة', reward:{blankets:22}, rewardText:'+٢٢ بطانية' },
    { id:'rankblock', icon:'home', name:'اوصل لرتبة قائد بلوك', reward:{volunteers:2}, rewardText:'+٢ متطوع' },
    { id:'sphereall', icon:'check', name:'حقّق كل معايير اسفير في يوم واحد', reward:{food:130}, rewardText:'+١٣٠ حصة أكل' }
  ];
  var RES_META = {
    people:{icon:'people',label:'نازحون'}, water:{icon:'drop',label:'مياه'}, food:{icon:'bowl',label:'أكل'},
    blankets:{icon:'bed',label:'بطاطين'}, volunteers:{icon:'vest',label:'متطوعون'}, materials:{icon:'brick',label:'مواد'}
  };

  var S = null, raf = null, tickTimer = null, selectedBuilding = null, currentPanel = null;
  var placingId=null, movingId=null, demolishArm=null;
  var currentEvent = null, decisionOpts = [], decisionSel = -1, decisionLocked = false;
  var camera = { x:-42, y:115, zoom:0.5 };
  var walkers = [], smoke = [], rainDrops = [], confetti = [], flash = 0, nextFlash = 0;
  var imgDay = new Image(); /* v63: camp city is 100% code-drawn; no generated plate is loaded */
  var imgNight = new Image(), imgSunset = new Image(), artRequested = {};
  var SPRITES = {};
  function loadArt(key,src){ if(artRequested[key])return; artRequested[key]=true; var im=new Image(); im.decoding='async'; im.src=src; SPRITES[key]=im; }
  function ensureCampArt(night,sunset){ /* v63 heavy code-drawn graphics: no generated sprites/plates */ }
  function spriteReady(key){var im=SPRITES[key];return im&&im.complete&&im.naturalWidth?im:null;}

  function nowMs(){ return Date.now(); }
  function defOf(id){ return BUILDINGS.filter(function(b){return b.id===id;})[0]; }
  function bState(id){ return S.buildings[id]; }
  function placed(id){ var st=bState(id); return st&&st.gx!=null&&st.gy!=null; }
  function posOf(b){ var st=bState(b.id); return st&&st.gx!=null?{gx:st.gx,gy:st.gy}:null; }
  function distIds(a,b){ if(!placed(a)||!placed(b))return null; var x=bState(a),y=bState(b); return Math.hypot(x.gx-y.gx,x.gy-y.gy); }
  function moveCost(id){ var st=bState(id); return Math.max(5,Math.round((8+st.level*6)*(st.constructUntil>nowMs()||st.level===0?.5:1))); }
  function spatialLessons(){
    var out=[],lvl=function(id){return bState(id).level;};
    var any=function(ids){return ids.filter(function(id){return lvl(id)>0&&placed(id);});};
    var housings=any(['housing','housing2']),toilets=any(['toilets','toilets2']);
    function minDist(a,bs){var m=null;bs.forEach(function(b){var d=distIds(a,b);if(d!=null&&(m==null||d<m))m=d;});return m;}
    function add(fx,note){Object.keys(fx).forEach(function(k){S.ind[k]=clamp(S.ind[k]+fx[k],0,100);});out.push(note);}
    toilets.forEach(function(t){
      var dw=distIds(t,'water');
      if(lvl('water')>0&&dw!=null&&dw<2)add({health:-7,morale:-2},'درس الليلة: الحمامات قريبة قوي من المياه — أقل من ٣٠ متر، وخطر تلوث المياه والعدوى عالي. (كتاب اسفير: صفحة الحمامات)');
      if(lvl('water')>0&&placed('water')&&bState(t).gy<bState('water').gy-.25)add({health:-5},'درس الليلة: الحمامات أعلى الانحدار من المياه، فأي تسرب بينزل على مصدر الشرب. (كتاب اسفير: صفحتا الأرض والحمامات)');
      var dk=distIds(t,'kitchen');
      if(lvl('kitchen')>0&&dk!=null&&dk<2)add({health:-5,morale:-2},'درس الليلة: الحمامات لازقة في المطبخ — ريحة وذباب وخطر تسمم غذائي. (كتاب اسفير: صفحتا الحمامات والمطبخ)');
      housings.forEach(function(h){
        var d=distIds(t,h);
        if(d!=null&&d<1.35)add({health:-4,privacy:-5,morale:-3},'درس الليلة: الحمامات قريبة قوي من خيام السكن — ريحة وخصوصية ضايعة طول الليل. (كتاب اسفير: صفحة الحمامات)');
        if(d!=null&&d>3.4)add({health:-3,privacy:-4,safety:-3},'درس الليلة: الحمامات بعيدة قوي عن السكن — مشوار طويل وخطير بالليل، والمعيار أقل من ٥٠ متر. (كتاب اسفير: صفحة الحمامات)');
        if(bState(t).gx+bState(t).gy<bState(h).gx+bState(h).gy-1.2)add({health:-3,morale:-3},'درس الليلة: الريح جايبة ريحة الحمامات على السكن لأنها في مهب الريح قبله. (كتاب اسفير: صفحتا الأرض والحمامات)');
      });
    });
    housings.forEach(function(h){
      var st=bState(h);
      if(st.gy>8.15-st.gx*.06)add({health:-5,safety:-7,morale:-3},'درس الليلة: السكن في المنخفض ومجرى المياه — المطر جمع حوالين الخيام والطين دخلها. (كتاب اسفير: صفحة اختيار الأرض)');
      var dw=distIds(h,'water');
      if(lvl('water')>0&&dw!=null&&dw>5.2)add({health:-3,morale:-4},'درس الليلة: نقطة المياه بعيدة قوي عن السكن — طوابير ومشاوير طويلة بالجرادل. (كتاب اسفير: صفحة المياه)');
      var dk=distIds(h,'kitchen');
      if(lvl('kitchen')>0&&dk!=null&&dk<1.8)add({safety:-6,health:-2},'درس الليلة: المطبخ لازق في الخيام — نار الطبخ قريبة قوي من القماش وخطر الحريق عالي. (كتاب اسفير: صفحة المطبخ)');
      var dm=distIds(h,'medical');
      if(lvl('medical')>0&&dm!=null&&dm>5.2)add({health:-3,safety:-2},'درس الليلة: النقطة الطبية بعيدة قوي عن السكن — الإحالة والوصول في الطوارئ بقوا أبطأ. (كتاب اسفير: صفحة الصحة والعزل)');
    });
    if(housings.length===2){var dh=distIds(housings[0],housings[1]);
      if(dh!=null&&dh<2.25)add({privacy:-6,safety:-5,health:-3},'درس الليلة: بلوكا السكن لازقين في بعض — مفيش مسافة أمان ولا خصوصية، والحريق أو العدوى ينتشروا بسرعة. (كتاب اسفير: صفحة الخيام)');}
    if(lvl('isolation')>0&&placed('isolation')){
      housings.forEach(function(h){var d=distIds('isolation',h);
        if(d!=null&&d<2.3)add({health:-6,privacy:-3},'درس الليلة: العزل جنب سكن الأسر — الاختلاط نشر العدوى بدل احتوائها. (كتاب اسفير: صفحة الصحة والعزل)');});
      var dm2=distIds('isolation','medical');
      if(lvl('medical')>0&&dm2!=null&&dm2>4.2)add({health:-4},'درس الليلة: العزل بعيد قوي عن النقطة الطبية — المتابعة والعلاج اتأخروا. (كتاب اسفير: صفحة الصحة والعزل)');
      housings.forEach(function(h){if(bState('isolation').gx+bState('isolation').gy<bState(h).gx+bState(h).gy-1.4)add({health:-3},'درس الليلة: الريح شايلة من العزل ناحية السكن. (كتاب اسفير: صفحتا الأرض والصحة والعزل)');});
    }
    return out;
  }
  function campPrefs(){
    try{return JSON.parse(localStorage.getItem('code7-camp-prefs-'+userId())||'{}');}catch(e){return {};}
  }
  function snapshot(day){
    return {day:day,health:Math.round(S.ind.health),morale:Math.round(S.ind.morale),safety:Math.round(S.ind.safety),privacy:Math.round(S.ind.privacy),people:S.people};
  }
  /* Public camp snapshot for the shared map/cooperation module (campcoop.js):
     camp name, rank, people, indicators only — no personal data. */
  function saveCampPublic(){
    try{
      if(!S||!S.buildings) return;
      var avg=Math.round((S.ind.health+S.ind.morale+S.ind.safety+S.ind.privacy)/4);
      localStorage.setItem('code7-camp-public-'+userId(),JSON.stringify({
        camp_name:S.campName,rank_name:rankOf().name,people:S.people,housing:housingTotal(),
        flag_color:S.flagColor,day:S.day,built:BUILDINGS.filter(function(b){return bState(b.id).level>0;}).length,communities:communities(),health:Math.round(S.ind.health),morale:Math.round(S.ind.morale),
        safety:Math.round(S.ind.safety),privacy:Math.round(S.ind.privacy),avg_ind:avg}));
    }catch(e){}
  }

  /* ===== v62 realism systems: forecast, disease, vulnerable arrivals,
     supply-chain friction, wear/maintenance, trust/rumours. No guidance:
     the player decides; coupled consequences teach. ===== */
  var WEATHER_AR={clear:'صافي',rain:'مطر وسيول',cold:'برد',wind:'رياح',heat:'موجة حر'};
  function seeded(day,salt){var x=Math.sin(day*127.1+salt*311.7)*43758.5453;return x-Math.floor(x);}
  function makeForecast(){
    var kinds=['clear','clear','wind','cold','rain','heat','clear'],out=[];
    for(var d=1;d<=9;d++){var r=seeded(d,7);out.push(kinds[Math.floor(r*kinds.length)]);}
    return out;
  }
  function forecastText(){
    if(!S||!S.forecast)return '';
    var a=S.forecast[S.day-1]||'clear',b=S.forecast[S.day]||'clear';
    return 'طقس اليوم: '+(WEATHER_AR[S.weather]||S.weather)+' · توقع بكره: '+(WEATHER_AR[b]||b)+' (التوقع ممكن يغلط)';
  }
  function conditionOf(id){var st=bState(id);return st&&st.condition!=null?st.condition:100;}
  function effectiveness(id){var c=conditionOf(id);return c>=70?1:c>=40?.65:.3;}
  function realismNight(notes,c,dayWeather){
    var lvl=function(id){return bState(id).level;};
    /* weather changes real needs */
    if(dayWeather==='heat'){var extra=Math.ceil(S.people*3);S.res.water=Math.max(0,S.res.water-extra);notes.push('موجة الحر رفعت احتياج المياه ٣ لتر إضافية للفرد، واتخصم '+ar(extra)+' لتر من المخزون.');}
    if(dayWeather==='cold'){var bneed=Math.ceil(S.vulnerable*.6);if(S.res.blankets<bneed){S.ind.health=clamp(S.ind.health-5,0,100);notes.push('البرد ضرب الفئات الأضعف أولًا: البطاطين ما كفتش المسنين والأطفال والحوامل.');}else notes.push('البرد عدّى بأمان نسبي لأن بطاطين الفئات الأضعف كانت متغطية.');}
    if(dayWeather==='rain'){notes.push('المطر اختبر الأرض: المنخفضات ومجرى المياه أخطر أماكن للسكن والحمامات.');}
    /* disease dynamics: density + WASH deficits spread; isolation+medical contain */
    var density=c.cap.covered>0?clamp(c.need.covered/Math.max(1,c.cap.covered),0,2.2):2.2;
    var washRisk=(c.toiletsOk?0:.9)+(c.waterOk?0:.8)+(lvl('toilets')+lvl('toilets2')===0?.7:0);
    var contain=(lvl('isolation')*effectiveness('isolation')*.55)+(lvl('medical')*effectiveness('medical')*.4);
    var spread=Math.max(0,(density-0.85)*.55+washRisk*.35-contain*.28);
    var newCases=Math.round(S.sick*spread + (washRisk>1?3:0));
    var recovered=Math.round(S.sick*(.22+contain*.12));
    S.sick=clamp(S.sick+newCases-recovered,0,Math.round(S.people*.45));
    if(newCases>0){S.ind.health=clamp(S.ind.health-Math.min(12,2+newCases),0,100);notes.push('العدوى: '+ar(newCases)+' حالة جديدة، و'+ar(recovered)+' تعافوا. المرضى دلوقتي '+ar(S.sick)+' — الكثافة ونقص المياه/الحمامات بينشروا، والعزل والطبية بيحتووا.');}
    else if(S.sick>0)notes.push('العدوى تحت السيطرة الليلة: المرضى '+ar(S.sick)+' وبيقلوا بالعزل والمتابعة.');
    if(S.sick>Math.max(8,S.people*.06)&&lvl('isolation')===0){S.ind.morale=clamp(S.ind.morale-5,0,100);notes.push('شائعة مرض منتشرة لأن مفيش عزل واضح، والخوف أسرع من العدوى.');S.rumor=clamp(S.rumor+18,0,100);}
    /* vulnerable people need more, not equal shares */
    var medCap=lvl('medical')*18*effectiveness('medical');
    if(S.vulnerable>medCap+30){S.ind.health=clamp(S.ind.health-3,0,100);notes.push('الفئات الأضعف ('+ar(S.vulnerable)+' مسن وطفل وحامل وذو إعاقة) أكتر من قدرة النقطة الطبية على المتابعة اليومية.');}
    /* wear and breakdown */
    BUILDINGS.forEach(function(b){var st=bState(b.id);if(st.level>0){st.condition=clamp((st.condition==null?100:st.condition)-(2+st.level+(dayWeather==='rain'||dayWeather==='wind'?2:0)),0,100);
      if(st.condition<40)notes.push('اهتراء: '+b.name+' حالته '+ar(Math.round(st.condition))+'٪ وكفاءته نزلت — الصيانة أرخص من الانهيار.');}});
    /* trust and rumours: registration + committees + fairness */
    var trustDelta=(lvl('hq')>0?3:-4)+(S.committeeDay===S.day?3:0)-(c.foodOk?0:4)-(c.waterOk?0:4);
    S.trust=clamp(S.trust+trustDelta,0,100);
    if(S.trust<35){S.rumor=clamp(S.rumor+15,0,100);S.ind.morale=clamp(S.ind.morale-4,0,100);notes.push('الثقة نزلت لـ'+ar(Math.round(S.trust))+'٪ والشائعات بتكبر: الناس مش عارفة مين خد إيه وليه. التسجيل واللجان والتوزيع المعلن بيهدّوا الشائعة.');}
    else if(S.rumor>0){S.rumor=clamp(S.rumor-10,0,100);notes.push('الثقة '+ar(Math.round(S.trust))+'٪، والشائعات بتهدى لما المعلومة تبقى معلنة.');}
    /* destination stocks replenish slowly */
    Object.keys(S.destStock||{}).forEach(function(k){S.destStock[k]=clamp(S.destStock[k]+18,0,100);});
  }
  function maintainBuilding(id){
    var b=defOf(id),st=bState(id);if(!st||st.level===0)return;
    var cost=Math.max(6,Math.round((100-conditionOf(id))*.35));
    if(S.res.materials<cost){toast('مواد الصيانة مش كفاية');return;}
    if(availableVolunteers()<1){toast('محتاج متطوع فاضي للصيانة');return;}
    S.res.materials-=cost;st.condition=100;
    addLog('صيانة '+b.name+' رجعت حالته ١٠٠٪ بتكلفة '+ar(cost)+' مواد.');
    toast('اتصلح '+b.name);playSnd('good');updateUI();openBuilding(id);
  }
  function newGame(){
    var buildings = {};
    BUILDINGS.forEach(function(b){
      buildings[b.id] = { level:b.start, targetLevel:b.start, constructUntil:0, constructTotal:0, gx:null, gy:null,
        collectReadyAt:b.prod && b.start ? nowMs()+3500 : 0, notified:false, condition:100 };
    });
    return { day:1, maxDay:6, people:160, families:40,
      ind:{health:70,morale:65,safety:68,privacy:60},
      res:{water:1200,food:320,blankets:90,volunteers:8,materials:70},
      weather:'clear', phase:'city', decisions:[], score:0, goodCount:0, log:[],
      buildings:buildings, dayQueue:[], dayStarted:false, eventDueAt:0, nightReady:false,
      expedition:null, questsClaimed:{}, stats:{collected:0,built:0,expeditions:0}, rankSeen:0,
      endless:false, history:[], committeeDay:0, committeeSel:-1, visualHour:8,
      campName:(campPrefs().name||'مخيم الهلال الأحمر'), flagColor:(campPrefs().flag||'#e8112d'),
      sick:4, vulnerable:28, trust:55, rumor:0, forecast:makeForecast(), destStock:{branch:100,waterstation:100,hospital:100,village:100} };
  }
  /* Modular layout: community (وحدة) = 16 families ~80 people, own latrines
     (1/20 = 4) + tap stand. The camp starts EMPTY: zero communities and zero
     toilets until the player builds them. Block = 16 communities in the
     reference; the game compresses the ladder into playable ranks. */
  function communities(){ return bState('housing').level+bState('housing2').level; }
  function capacities(){
    var t=bState('toilets').level, t2=bState('toilets2').level, w=bState('water').level, comm=communities();
    return {
      communities:comm,
      covered:comm*310,
      toilets:[0,8,14,20][t]+[0,6,10,14][t2],
      waterCap:1500+[0,2700,5000,7500][w]
    };
  }
  /* Leadership ladder (Mohamed's system): 4 tents -> unit 16 -> block 16x16 ->
     sector 4 blocks -> camp. Rank grows with housing built; each rank unlocks
     its level's services and a short educational card. */
  var RANKS=[
    {min:0,icon:'pin',name:'مؤسس المخيم',scope:'أرض فاضية',services:'تسجيل الأسر وتخطيط الأرض: مياه وحمامات أسفل الانحدار قبل السكن.',lesson:'المخيم بيبدأ من أرض فاضية وتخطيط: ٤٥م² للفرد شاملة الخدمات، وميل ٢–٤٪، والحمامات أسفل مصدر المياه وبعيد ٣٠ متر على الأقل.'},
    {min:1,icon:'tent',name:'قائد خيمة',scope:'٤ خيام',services:'تعرف أسرك بالاسم، وترفع احتياجاتهم لقائد الوحدة.',lesson:'أصغر وحدة تخطيط هي الأسرة: ٤–٦ أفراد في خيمة/قطعة، و٣.٥م² مغطاة للفرد على الأقل.'},
    {min:2,icon:'tent',name:'قائد وحدة',scope:'وحدة ١٦ خيمة',services:'حمامات ودشات مضيئة أقل من ٥٠م ونقطة مياه للوحدة.',lesson:'الوحدة (المجتمع) ١٦ أسرة حوالي ٨٠ فرد حول حمامات ونقطة مياه مشتركة، وبين الخيام مترين على الأقل ويفضل ضعف الارتفاع.'},
    {min:3,icon:'home',name:'قائد بلوك',scope:'بلوك ١٦×١٦',services:'حنفيات أكثر ومساحة اجتماع وممثلا بلوك (رجل وامرأة).',lesson:'البلوك ١٦ وحدة حوالي ١٢٥٠ فرد. لكل بلوك ممثلان منتخبان أو بالتوافق، ومساحة اجتماع، وفاصل حريق ٣٠م كل ٣٠٠م.'},
    {min:5,icon:'map',name:'قائد قطاع',scope:'قطاع ٤ بلوك',services:'مدرسة ومساحة صديقة للطفل ومساحة آمنة للنساء ونقطة صحية ونقطة توزيع.',lesson:'القطاع ٤ بلوكات حوالي ٥٠٠٠ فرد: مدرسة لكل قطاع، ومساحات آمنة للنساء والأطفال، ونقطة صحية وتوزيع قريبة.'},
    {min:6,icon:'flag',name:'قائد مخيم',scope:'المخيم كله',services:'مركز صحي وإدارة وسوق واستقبال ومخازن ولجان قطاعية.',lesson:'المخيم ٤ قطاعات بحد أقصى ٢٠٠٠٠ فرد و٤٥م² للفرد شاملة الخدمات. مدير موقع ولجنة مركزية ولجان (مياه، صحة، أمان، شكاوى) ومدونة سلوك.'}
  ];
  function housingTotal(){ return bState('housing').level+bState('housing2').level; }
  function rankOf(){ var r=RANKS[0]; RANKS.forEach(function(x){ if(housingTotal()>=x.min) r=x; }); return r; }
  function rankIndex(){ return RANKS.indexOf(rankOf()); }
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
    return b.prodBase ? Math.round(b.prodBase*(1+(lvl-1)*0.65)*effectiveness(b.id)) : 0;
  }
  function collectReady(b){
    var st=bState(b.id);
    return !!(b.prod && st.level>0 && !st.constructUntil && st.collectReadyAt<=nowMs());
  }
  function questDone(q){
    if(q.id==='collect3') return S.stats.collected>=3;
    if(q.id==='housing2lvl') return bState('housing').level>=2 || bState('housing2').level>=1; /* first expansion beyond the founding unit */
    if(q.id==='toilets14') return capacities().toilets>=Math.ceil(S.people/SPHERE.perToilet) && capacities().toilets>=14;
    if(q.id==='expedition1') return S.stats.expeditions>=1;
    if(q.id==='good4') return S.goodCount>=4;
    if(q.id==='gate2') return bState('gate').level>=2;
    if(q.id==='collect8') return S.stats.collected>=8;
    if(q.id==='expedition3') return S.stats.expeditions>=3;
    if(q.id==='rankblock') return rankIndex()>=3;
    if(q.id==='sphereall'){var c=sphereCheck();return c.coveredOk&&c.waterOk&&c.toiletsOk&&c.blanketsOk&&c.foodOk;}
    return false;
  }
  function claimableQuests(){ return QUESTS.filter(function(q){return questDone(q)&&!S.questsClaimed[q.id];}).length; }
  function addLog(t){ S.log.unshift('اليوم '+ar(S.day)+' — '+t); S.log=S.log.slice(0,18); }
  function rewardText(r){
    return Object.keys(r).map(function(k){return '+'+ar(r[k])+' '+(RES_META[k]?RES_META[k].label:k);}).join(' · ');
  }
  function storageCaps(){
    return {
      water:1500+[0,2700,5000,7500][bState('water').level],
      food:520+bState('kitchen').level*260+bState('store').level*220,
      blankets:170+bState('store').level*130,
      materials:130+bState('hq').level*70+bState('store').level*90,
      volunteers:99
    };
  }
  function applyReward(r){
    var caps=storageCaps(),lost=[];
    Object.keys(r).forEach(function(k){
      var before=S.res[k]||0,after=before+r[k];
      if(caps[k]!=null&&after>caps[k]){lost.push(RES_META[k].label);after=caps[k];}
      S.res[k]=Math.max(0,after);
    });
    if(lost.length)addLog('التخزين امتلأ وضاع فائض: '+lost.join('، ')+'. وسّع المخزن أو الخزانات قبل الجمع الجاي.');
    return lost;
  }

  var CSS = '<style>' +
  '.emp-ic{width:1.05em;height:1.05em;vertical-align:-.16em;flex:0 0 auto}.emp-panel h3 .emp-ic{width:22px;height:22px;color:#8f0d22}.emp-card .emp-ic{width:17px;height:17px;color:#8f0d22}.emp-quest .qi .emp-ic{width:27px;height:27px;color:#8f0d22}.emp-node .pin .emp-ic{width:26px;height:26px;color:#5e4212}.emp-node.camp .pin .emp-ic{color:#fff}.emp-ind .emp-ic{width:13px;height:13px}.emp-day .emp-ic{width:14px;height:14px}.emp-event .emp-ic{width:16px;height:16px}.emp-btn .emp-ic{width:18px;height:18px}.emp-fly .emp-ic{width:30px;height:30px;color:#e8a91c;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}' +
  '#scr-camp{padding:0!important;overflow:hidden;background:#1b1208}' +
  '#scr-camp .topbar{margin:0;border-radius:0;padding:12px 14px 10px}' +
  '#campBody{height:calc(100dvh - 76px);min-height:540px}' +
  '.emp-stage{position:relative;height:100%;overflow:hidden;background:linear-gradient(#8fd3f4,#f7d99a 48%,#d9a960);font-family:Almarai,system-ui,sans-serif}' +
  '#campMap{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}' +
  '#campMap:active{cursor:grabbing}' +
  '.emp-resbar{position:absolute;top:8px;inset-inline:6px;z-index:12;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:2px}' +
  '.emp-resbar::-webkit-scrollbar{display:none}' +
  '.emp-res{min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;background:linear-gradient(180deg,rgba(74,48,18,.96),rgba(43,28,10,.96));border:1.5px solid #d8ad55;border-bottom:3px solid #6e4c12;border-radius:13px;padding:4px 1px 5px;color:#ffe9b0;box-shadow:0 4px 12px rgba(0,0,0,.4);text-align:center}' +
  '.emp-res .ic{width:19px;height:19px;flex:0 0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff2bd,#c99635);color:#5e4212;border:1px solid #ffe9b0}.emp-res .ic .emp-ic{width:12px;height:12px}' +
  '.emp-res small{display:block;font-size:8px;white-space:nowrap;line-height:1.15;color:#e8d9b0}.emp-res b{display:block;font-size:13px;white-space:nowrap;line-height:1.2;color:#fff;font-variant-numeric:tabular-nums}' +
  '.emp-res.bad{border-color:#ff4055;animation:empPulse 1s infinite}.emp-res.bad b{color:#ffb3ba}' +
  '@keyframes empPulse{50%{box-shadow:0 0 16px 3px rgba(232,17,45,.65)}}' +
  '.emp-event{position:absolute;top:66px;left:50%;transform:translateX(-50%);z-index:11;border:1.5px solid #ffd76a;border-bottom:4px solid #7a0a1c;background:linear-gradient(180deg,#d81b35,#8f0d22);color:#fff;border-radius:99px;padding:8px 15px;font-weight:900;font-size:13.5px;box-shadow:0 8px 20px rgba(0,0,0,.45);white-space:nowrap}' +
  '.emp-event.ready{animation:empBounce 1s infinite}.emp-event.night{background:linear-gradient(180deg,#35456e,#1c2745);border-bottom-color:#0d1428}' +
  '@keyframes empBounce{50%{transform:translateX(-50%) translateY(-3px)}}' +
  '.emp-inds{position:absolute;top:112px;inset-inline-start:8px;z-index:10;width:112px;background:rgba(35,23,10,.82);border:1.5px solid rgba(216,173,85,.8);border-radius:14px;padding:8px;color:#ffe9b0;backdrop-filter:blur(4px)}' +
  '.emp-ind{font-size:10.5px;font-weight:800;margin-top:5px}.emp-ind:first-child{margin-top:0}.emp-ind .bar{height:7px;background:#160e05;border-radius:99px;overflow:hidden;margin-top:2px;border:1px solid #6e4c12}' +
  '.emp-ind .fill{height:100%;border-radius:99px;transition:width .7s}' +
  '.emp-day{position:absolute;top:112px;inset-inline-end:8px;z-index:10;background:rgba(35,23,10,.86);border:1.5px solid #d8ad55;color:#ffe9b0;border-radius:99px;padding:6px 12px;font-weight:900;font-size:12.5px}' +
  '.emp-zoom{position:absolute;inset-inline-end:9px;bottom:96px;z-index:11;display:flex;flex-direction:column;gap:7px}' +
  '.emp-zoom button{width:42px;height:42px;border-radius:50%;border:1.5px solid #d8ad55;border-bottom:3.5px solid #6e4c12;background:linear-gradient(180deg,#5a3d16,#2e2108);color:#ffe9b0;font-size:19px;font-weight:900;box-shadow:0 5px 13px rgba(0,0,0,.45)}' +
  '.emp-toolbar{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;z-index:13;display:flex;align-items:flex-end;gap:5px;padding:6px 7px;max-width:calc(100% - 10px);box-sizing:border-box;background:rgba(35,23,10,.72);border:1.5px solid rgba(216,173,85,.75);border-radius:99px;backdrop-filter:blur(6px);box-shadow:0 12px 28px rgba(0,0,0,.5)}' +
  '.emp-tool{position:relative;width:52px;height:52px;flex:0 0 auto;border-radius:50%;border:2px solid #e7c36d;border-bottom:5px solid #6e4c12;background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);color:#fff;font-size:10.5px;font-weight:900;line-height:1.1;box-shadow:0 7px 16px rgba(0,0,0,.5)}' +
  '.emp-tool span{display:block;line-height:1.05}.emp-tool .emp-ic{width:21px;height:21px}.emp-tool .tl{display:block;font-size:9.5px;line-height:1.15}.emp-tool .tl2{font-size:8.5px;line-height:1.1}.emp-tool:active{transform:translateY(3px);border-bottom-width:2px}' +
  '.emp-tool.main{width:60px;height:60px;background:radial-gradient(circle at 35% 25%,#ff6072,#b30d25 72%);border-color:#ffd76a;border-bottom-color:#650716}' +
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
  '.emp-toast{position:absolute;z-index:40;bottom:94px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(300px,calc(100% - 132px));background:rgba(35,23,10,.94);border:1.5px solid #ffd76a;color:#ffe9b0;border-radius:16px;padding:7px 12px;font-weight:900;font-size:12.5px;line-height:1.55;text-align:center;box-shadow:0 12px 28px rgba(0,0,0,.5);animation:empToastIn .25s}@keyframes empToastIn{from{transform:translate(-50%,8px);opacity:.4}to{transform:translate(-50%,0);opacity:1}}' +
  '.emp-fly{position:absolute;z-index:45;font-size:30px;pointer-events:none;filter:drop-shadow(0 5px 8px rgba(0,0,0,.45))}' +
  '.emp-stars{font-size:58px;color:#e8a91c;text-shadow:0 3px 0 #8a6424,0 0 24px rgba(232,184,75,.75);letter-spacing:5px;text-align:center}.emp-stars .off{color:#cbb27c;text-shadow:none}' +
  '.emp-log{line-height:1.9;font-size:13.5px;padding-inline-start:18px}.emp-sphere{width:100%;border-collapse:collapse;margin-top:10px;font-size:13.5px}.emp-sphere td{padding:8px;border-bottom:1px solid #d8c493}.emp-ok{color:#177245;font-weight:900}.emp-bad{color:#b30d25;font-weight:900}' +
  '.emp-input{width:100%;box-sizing:border-box;padding:12px;border-radius:13px;border:1.5px solid #a8843a;background:#fffaf0;color:#34220c;font:inherit;font-weight:800}' +
  '.emp-swatches{display:flex;gap:9px;margin-top:9px}.emp-swatch{flex:1;height:42px;border-radius:13px;border:2.5px solid #8a6424;color:#fff;font-weight:900;text-shadow:0 1px 3px #0008}.emp-swatch.sel{outline:3px solid #e8112d;outline-offset:2px}' +
  '.emp-placebar{position:absolute;top:112px;left:50%;transform:translateX(-50%);z-index:14;display:none;align-items:center;gap:8px;background:rgba(35,23,10,.92);border:1.5px solid #ffd76a;color:#ffe9b0;border-radius:99px;padding:7px 8px 7px 14px;font-weight:900;font-size:12.5px;box-shadow:0 8px 20px rgba(0,0,0,.45);white-space:nowrap}.emp-placebar button{border:0;border-radius:99px;background:#e8112d;color:#fff;font-weight:900;padding:6px 11px}' +
  '.emp-chart{width:100%;height:150px;background:rgba(255,255,255,.55);border:1.5px solid #c9a24b;border-radius:15px;margin-top:8px}' +
  '.emp-legend{display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;font-weight:900;margin-top:5px}' +
  '.emp-book{background:linear-gradient(180deg,#fffaf0,#f7e7bd);border:2px solid #8a6424;border-radius:18px;padding:14px;margin-top:12px;box-shadow:inset 0 0 0 4px rgba(201,162,75,.25)}' +
  '.emp-book .stage{display:inline-block;background:#8f0d22;color:#ffe9b0;border-radius:99px;padding:3px 12px;font-size:12px;font-weight:900}' +
  '.emp-book h4{margin:9px 0 4px;font-size:19px;color:#4a2f0d}.emp-book ul{margin:8px 0;padding-inline-start:20px;line-height:1.95;font-size:14.5px}' +
  '.emp-book .ingame{background:rgba(232,17,45,.08);border:1.5px dashed #c94f4f;border-radius:13px;padding:9px 12px;line-height:1.8;font-size:13.5px;margin-top:10px}' +
  '.emp-book .src{color:#72552a;font-size:11.5px;margin-top:9px;line-height:1.7}' +
  '.emp-booknav{display:flex;gap:8px;margin-top:12px}.emp-booknav button{flex:1;padding:12px;border-radius:13px;border:1.5px solid #a8843a;border-bottom:4px solid #7a5a1e;background:linear-gradient(180deg,#fffaf0,#f0d9a2);font-weight:900;color:#34220c;font-size:14px}' +
  '.emp-booknav button[disabled]{opacity:.45}.emp-booknav .pg{flex:0 0 auto;align-self:center;font-weight:900;color:#72552a;font-size:13px}' +
  '.emp-toc{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.emp-toc button{text-align:right;padding:10px;border-radius:13px;border:1.5px solid #c9a24b;background:rgba(255,255,255,.62);color:#34220c;font-weight:800;font-size:13px;line-height:1.6}' +
  '.emp-toc button.cur{border-color:#e8112d;background:#fff3d0}.emp-toc button.locked{opacity:.55}' +
  '.emp-diagram{width:100%;height:auto;background:rgba(255,255,255,.55);border:1.5px solid #c9a24b;border-radius:14px;margin-top:10px}' +
  '@media(max-width:430px){.emp-tool{width:46px;height:46px}.emp-tool.main{width:54px;height:54px}.emp-toolbar{gap:4px;padding:6px}.emp-inds{width:98px}.emp-day{font-size:11.5px;padding:6px 9px}}' +
  '.safir-row{display:flex;gap:12px;align-items:flex-start;margin-top:12px}.emp-book .emp-diagram{max-height:96px}' +
  '.safir-fig{flex:none;text-align:center}.safir-fig svg{display:block;filter:drop-shadow(0 8px 16px rgba(0,0,0,.35))}' +
  '.safir-fig .nm{display:inline-block;background:#8f0d22;color:#ffe9b0;border-radius:99px;padding:2px 12px;font-size:12px;font-weight:900;margin-top:4px}' +
  '.safir-bubble{position:relative;flex:1;background:#fffdf6;border:2px solid #d8ad55;border-radius:18px;border-bottom-right-radius:5px;padding:13px 15px;font-size:16px;line-height:1.95;font-weight:700;color:#34220c;box-shadow:0 8px 20px rgba(0,0,0,.14)}' +
  '.safir-bubble .who{color:#8f0d22;font-weight:900;font-size:12.5px;margin-bottom:3px}' +
  '.safir-lesson{display:flex;gap:10px;align-items:flex-end;margin-top:10px}' +
  '.safir-lesson .safir-bubble{font-size:14.5px;padding:10px 13px}' +
  '.emp-toast.safir{display:flex;gap:10px;align-items:center;text-align:right}' +
  '</style>';

  function resPill(key,val,bad,rate){
    var m=RES_META[key];
    return '<div class="emp-res'+(bad?' bad':'')+'" data-respill="'+key+'"><span class="ic">'+ic(m.icon)+'</span><small>'+m.label+(rate?' · '+rate:'')+'</small><b>'+ar(val)+'</b></div>';
  }
  function renderCity(){
    body().innerHTML = CSS + '<div class="emp-stage" id="campStage">' +
      '<canvas id="campMap" aria-label="خريطة مخيم تفاعلية"></canvas>' +
      '<div class="emp-resbar" id="campResbar"></div>' +
      '<button class="emp-event" id="campEventBtn"></button>' +
       '<div class="emp-placebar" id="campPlaceBar"></div>' +
      '<div class="emp-inds" id="campInds"></div><div class="emp-day" id="campDay"></div>' +
      '<div class="emp-zoom"><button data-action="zoom-in" title="تقريب">＋</button><button data-action="zoom-out" title="إبعاد">−</button><button data-action="center" title="توسيط">⌖</button></div>' +
      '<div id="campPanelHost"></div><div id="campToastHost"></div>' +
      '<div class="emp-toolbar">' +
        '<button class="emp-tool" data-action="build-menu"><span>'+ic('hammer')+'</span><span class="tl">بناء</span></button>' +
        '<button class="emp-tool" data-action="quests"><span>'+ic('scroll')+'</span><span class="tl">مهام</span><span class="emp-badge" id="questBadge" style="display:none"></span></button>' +
        '<button class="emp-tool" data-action="book" title="كتاب اسفير" aria-label="كتاب اسفير"><span>'+ic('book')+'</span><span class="tl">الكتاب</span><span class="emp-badge" id="bookBadge" style="display:none"></span></button>' +
        '<button class="emp-tool main" data-action="main-action" id="campMainBtn"><span>'+ic('alert')+'</span><span class="tl">حدث</span></button>' +
        '<button class="emp-tool" data-action="reports"><span>'+ic('chart')+'</span><span class="tl">تقارير</span></button>' +
        '<button class="emp-tool" data-action="world"><span>'+ic('map')+'</span><span class="tl">المنطقة</span></button>' +
        '<button class="emp-tool" data-action="camp-coop" title="خريطة المخيمات" aria-label="خريطة المخيمات"><span>'+ic('pin')+'</span><span class="tl tl2">خريطة<br>المخيمات</span></button>' +
      '</div></div>';
    bindStage(); startMap(); startTick(); updateUI();
  }
  function updateUI(){
    if(!S || !elG('campResbar')) return;
    var c=sphereCheck();
    elG('campResbar').innerHTML =
      resPill('people',S.people,false,'') +
      resPill('water',S.res.water,S.phase!=='result'&&!c.waterOk,'سقف '+ar(storageCaps().water)) +
      resPill('food',S.res.food,S.phase!=='result'&&!c.foodOk,'') +
      resPill('blankets',S.res.blankets,S.phase!=='result'&&!c.blanketsOk,'') +
      resPill('volunteers',availableVolunteers()+'/'+S.res.volunteers,availableVolunteers()===0,'') +
      resPill('materials',S.res.materials,S.res.materials<25,'سقف '+ar(storageCaps().materials));
    var inds=[['health','heart','الصحة','#e8112d'],['morale','smile','الرضا','#e8a91c'],['safety','shield','الأمان','#2787b8'],['privacy','lock','الخصوصية','#4d9b47']];
    elG('campInds').innerHTML=inds.map(function(i){
      var v=clamp(Math.round(S.ind[i[0]]),0,100);
      return '<div class="emp-ind">'+ic(i[1])+' '+i[2]+' '+ar(v)+'<div class="bar"><div class="fill" style="width:'+v+'%;background:'+i[3]+'"></div></div></div>';
    }).join('');
    elG('campDay').innerHTML=ic(rankOf().icon)+' '+rankOf().name+' · '+(S.endless?'اليوم '+ar(S.day)+' · وضع مفتوح':'اليوم '+ar(S.day)+' من '+ar(S.maxDay))+'<br><small>'+forecastText()+' · مرضى '+ar(S.sick)+' · ثقة '+ar(Math.round(S.trust))+'٪</small>';
    var eb=elG('campEventBtn'), main=elG('campMainBtn');
    if(S.phase==='result'){ eb.style.display='none'; main.innerHTML='<span>'+ic('trophy')+'</span><span class="tl">النتيجة</span>'; }
    else if(S.nightReady){ eb.style.display=''; eb.className='emp-event night'; eb.innerHTML=ic('moon')+' خلصت أحداث اليوم — اضغط لإنهاء اليوم'; main.innerHTML='<span>'+ic('moon')+'</span><span class="tl">إنهاء اليوم</span>'; }
    else if(currentEvent){
      var secs=Math.max(0,Math.ceil((S.eventDueAt-nowMs())/1000));
      eb.style.display=''; eb.className='emp-event'+(secs<=10?' ready':'');
      eb.innerHTML=ic('alert')+' حدث وارد: '+escG(currentEvent.title)+' · '+ar(secs)+' ث';
      main.innerHTML='<span>'+ic('alert')+'</span><span class="tl">الحدث</span>';
    } else { eb.style.display='none'; main.innerHTML='<span>'+ic('tent')+'</span><span class="tl">المخيم</span>'; }
    var pb=elG('campPlaceBar');
    if(pb){var pid=placingId||movingId; if(pid){pb.style.display='flex';pb.innerHTML='<span>'+(movingId?'انقل ':'حط ')+escG(defOf(pid).name)+' — دوس على الأرض في المكان اللي تختاره</span><button data-action="cancel-place">إلغاء</button>';}else pb.style.display='none';}
    var qb=elG('questBadge'), n=claimableQuests();
    if(qb){ qb.style.display=n?'flex':'none'; qb.textContent=ar(n); }
    var bb=elG('bookBadge'), bn=bookUnread();
    if(bb){ bb.style.display=bn?'flex':'none'; bb.textContent=ar(bn); }
  }
  function toast(t){
    var host=elG('campToastHost'); if(!host) return;
    var guide=/اسفير|درس|حمامات|مياه|عزل/.test(t);
    host.innerHTML=guide?'<div class="emp-toast safir">'+safirAvatar(44)+'<span>'+escG(t)+'</span></div>':'<div class="emp-toast">'+escG(t)+'</div>';
    setTimeout(function(){ if(host) host.innerHTML=''; },guide?5200:3400);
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
    if(b.id==='housing'||b.id==='housing2'){
      var comms=st.level;
      return 'وحدات: '+ar(comms)+' × ١٦ أسرة = '+ar(comms*16)+' أسرة ≈ '+ar(comms*80)+' فرد · مساحة مغطاة إجمالية '+ar(cap.covered)+' م² / مطلوب '+ar(c.need.covered)+' م²';
    }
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
    var teamsFull=constructingCount()>=maxBuildTeams();
    var canBuild=!constructing && target<=3 && !teamsFull && S.res.materials>=cost && availableVolunteers()>=2;
    var reason=constructing?'البناء شغال دلوقتي':target>3?'وصل لأعلى مستوى':teamsFull?'فريق البناء مشغول دلوقتي — استنى مبنى يخلص':S.res.materials<cost?'مواد البناء مش كفاية':availableVolunteers()<2?'مفيش متطوعين فاضيين للبناء':'';
    var prodHtml='';
    if(b.prod && st.level>0){
      var ready=collectReady(b), wait=Math.max(0,Math.ceil((st.collectReadyAt-nowMs())/1000));
      prodHtml='<div class="emp-stat"><span>الإنتاج الجاهز</span><b>'+ic(RES_META[b.prod].icon)+' +'+ar(productionAmount(b))+' '+RES_META[b.prod].label+'</b>'+(ready?'جاهز للجمع دلوقتي':'جاهز بعد '+ar(wait)+' ثانية')+'</div>';
    }
    openPanel(panelHead(ic(b.icon),b.name,escG(b.desc))+
      '<div class="emp-statgrid"><div class="emp-stat"><span>المستوى</span><b>'+levelStars(st.level)+'</b>'+(st.level?'مستوى '+ar(st.level):(constructing?'بيتبني في المكان اللي اخترته':'لسه ما اتبناش'))+'</div>'+
      '<div class="emp-stat"><span>'+escG(b.stat)+'</span><b>'+escG(buildingStatText(b))+'</b></div>'+prodHtml+
      '<div class="emp-stat"><span>فريق البناء</span><b>٢ متطوع</b>متاح الآن: '+ar(availableVolunteers())+'</div>'+(st.level?'<div class="emp-stat"><span>حالة المبنى</span><b>'+ar(Math.round(conditionOf(id)))+'٪</b>الكفاءة '+ar(Math.round(effectiveness(id)*100))+'٪ — الاهتراء بيقلل الإنتاج والخدمة</div>':'')+'</div>'+
      (constructing?'<p><b>'+ic('hammer')+' جارٍ '+(st.level?'الترقية':'البناء')+' للمستوى '+ar(st.targetLevel)+'</b> — باقي <span id="campConstructText">'+ar(remain)+'</span> ثانية</p><div class="emp-progress"><i id="campConstructBar" style="width:'+prog+'%"></i></div>':'')+
      (b.prod&&st.level>0?'<button class="emp-btn gold" data-action="collect" data-id="'+id+'" '+(collectReady(b)?'':'disabled')+'>'+ic('basket')+' اجمع الإنتاج</button>':'')+
      (target<=3&&st.level>0?'<button class="emp-btn" data-action="upgrade" data-id="'+id+'" '+(canBuild?'':'disabled')+'>'+ic('hammer')+' ترقية للمستوى '+ar(target)+' · '+ar(cost)+' مواد · '+ar(buildTime(id,target))+' ثوانٍ</button>'+(reason?'<div class="sub" style="text-align:center;margin-top:7px">'+reason+'</div>':'')
        :target>3?'<button class="emp-btn gold" disabled>'+ic('trophy')+' أعلى مستوى</button>':'')+
      (st.level&&conditionOf(id)<100?'<button class="emp-btn gold" data-action="maintain-building" data-id="'+id+'">صيانة المبنى · '+ar(Math.max(6,Math.round((100-conditionOf(id))*.35)))+' مواد</button>':'')+
      (placed(id)?'<button class="emp-btn dark" data-action="move-building" data-id="'+id+'" '+(S.res.materials>=moveCost(id)?'':'disabled')+'>انقل المبنى لمكان تاني · '+ar(moveCost(id))+' مواد</button>'+
      '<button class="emp-btn dark" data-action="demolish-building" data-id="'+id+'">'+(demolishArm===id?'متأكد؟ دوس تاني للهدم':'اهدم المبنى')+'</button>'+
      (demolishArm===id?'<div class="sub" style="text-align:center;margin-top:7px">الهدم بيرجع نص مواد البناء وبيشيل المبنى من الأرض.</div>':''):'')
      ,'building',id);
  }
  function openBuildMenu(){
    var cards=BUILDINGS.map(function(b){
      var st=bState(b.id), target=st.level+1, constructing=st.constructUntil>nowMs();
      var cost=target<=3?BUILD_COST[b.id][target-1]:0;
      var state=constructing?'بيتبني دلوقتي…':st.level===0?'لسه ما اتبناش':'مستوى '+ar(st.level);
      var action=target<=3&&!constructing?(st.level?'ترقية':'اختار مكانه على الأرض')+' · '+ar(cost)+' مواد · '+ar(buildTime(b.id,target))+' ث':constructing?'جارٍ التنفيذ':'أعلى مستوى';
      return '<button class="emp-card" data-action="'+(st.level===0&&!constructing?'place-building':'open-building')+'" data-id="'+b.id+'"><b>'+ic(b.icon)+' '+escG(b.name)+'</b><small>'+state+' · '+escG(b.stat)+'</small><small class="cost">'+action+'</small></button>';
    }).join('');
    openPanel(panelHead(ic('hammer'),'قائمة البناء','انت صاحب القرار: اختار المبنى وبعدين دوس على الأرض في المكان اللي انت تختاره، بأي ترتيب، والنتائج هتعلمك. التوجيه في كتاب اسفير — افتحه من زر «الكتاب». فريق بناء واحد في الأول، والتاني بييجي مع تطوير مقر القيادة، وكل بناء بيستهلك مواد و٢ متطوع طول مدة التنفيذ.')+
      '<div class="emp-grid">'+cards+'</div>','build');
  }
  /* ================= كتاب اسفير الإلكتروني =================
     The only guidance in camp leader: an electronic book, page by page.
     Methodology and numbers are Sphere 2018 / UNHCR Emergency Handbook /
     CCCM Minimum Standards 2021, translated into game steps. Pages unlock
     as the player progresses; locked pages show only their title and the
     unlock condition. No build order is enforced anywhere. */
  var BOOK_PAGES=[
    {stage:'البداية',icon:'book',title:'كتاب اسفير — دليل قائد المخيم',unlock:{built:0},diagram:'cover',
     say:'أنا اسفير، مرشدك في المخيم. مفيش حد هيقولك «ابني هنا» — انت صاحب القرار، والغلط هيعلمك في تقرير كل ليلة. كل صفحة هنا مرحلة بمعايير حقيقية، في جملتين تلاتة.',
     points:['الكتاب ده هو التوجيه الوحيد في اللعبة: مفيش حد هيقولك «ابني هنا وابني هنا».',
       'انت صاحب القرار: ابنِ أي حاجة بأي ترتيب، ولو غلطت النتائج هتعلمك — مؤشرات بتنزل، ولجان بتبلغك، وتقرير كل ليلة بيشرح اللي حصل.',
       'كل صفحة مرحلة من مراحل المخيم بمعايير اسفير الحقيقية، ومترجمة لخطوة عملية في اللعبة.',
       'الصفحات بتتفتح مع تقدمك في البناء والأيام، وارجع للكتاب في أي وقت من زر «الكتاب».'],
     ingame:'في اللعبة: الأرقام اللي في الكتاب هي نفسها اللي بتحكم السعة والمؤشرات كل ليلة.'},
    {stage:'المرحلة ١ — الأرض',icon:'compass',title:'اختيار الأرض وتخطيطها',unlock:{built:0},diagram:'land',
     say:'الأرض كلها ٤٥م² للفرد شاملة الخدمات، وميلها المثالي ٢–٤٪ عشان المطر يتصرف بعيد عن الخيام. ابعد عن مجرى السيل والمنخفض، وخلي فاصل حريق ٣٠م كل ٣٠٠م. هنا الانحدار شمال لجنوب والريح من الشمال الغربي.',
     points:['المساحة الكلية للموقع: ٤٥ متر مربع للفرد شاملة الطرق والخدمات، و٣٠ متر مربع لو الخدمات الجماعية بره الموقع.',
       'ميل الأرض المثالي من ٢٪ لـ٤٪ عشان تصريف مياه المطر، والمقبول من ١٪ لـ٥٪.',
       'ابعد عن مجاري السيول والمنحدرات الخطرة وأماكن تجمع المياه.',
       'اعرف اتجاه الريح السائد: الحمامات والعزل في اتجاه الريح بعيد عن السكن، وفتحات الخيام بعيد عن الريح والمطر.',
       'فاصل حريق ٣٠ متر كل ٣٠٠ متر من المنطقة المبنية.'],
     ingame:'في اللعبة: الأرض فاضية من غير قطع ولا لافتات، وانت اللي تختار مكان كل مبنى. الانحدار نازل من الشمال للجنوب، والريح جاية من الشمال الغربي، والمنخفض ومجرى المياه في الجنوب — والعواقب هتبان في تقرير الليلة.'},
    {stage:'المرحلة ٢ — القيادة والتسجيل',icon:'flag',title:'خيمة القائد والتسجيل',unlock:{built:0},diagram:'register',
     say:'سجّل كل أسرة بالاسم والاحتياج قبل أي توزيع، والأضعف أولًا: أطفال غير مصحوبين ومسنين وذوي إعاقة وحوامل. الأسرة ٤–٦ أفراد، ولمّ الشمل بيبدأ من أول يوم.',
     points:['خيمة/نقطة القيادة هي قلب المخيم: تنسيق الفرق، طلبات الفرع، ومتابعة اللجان.',
       'التسجيل والتصنيف قبل التوزيع: كل أسرة معروفة بالاسم وعدد أفرادها واحتياجها، عشان المساعدة توصل بعدل.',
       'الأولوية في التسجيل والخدمة: الأطفال غير المصحوبين، الأسر اللي تعولها نساء، المسنون، ذوو الإعاقة، والحوامل.',
       'لمّ شمل الأسر المنفصلة بيبدأ من أول يوم عن طريق الروابط الأسرية.',
       'الأسرة هي أصغر وحدة: من ٤ لـ٦ أفراد في خيمة أو قطعة سكن واحدة.'],
     ingame:'في اللعبة: مقر القيادة والتسجيل بينتج مواد بناء ويرفع تنسيقك، وقرارات التسجيل الصح بترفع الصحة والرضا والأمان.'},
    {stage:'المرحلة ٣ — السكن',icon:'tent',title:'الخيام: المساحة والمسافات',unlock:{built:1},diagram:'tents',
     say:'كل فرد له ٣.٥م² مغطاة على الأقل، وسقف حوالي ٢.٦م في الحر للتهوية. بين كل خيمة وخيمة مترين على الأقل، والأفضل ضعف الارتفاع، وفاصل حريق ٣٠م كل ٣٠٠م.',
     points:['المساحة المغطاة للسكن: ٣.٥ متر مربع للفرد على الأقل في الجو الدافئ، من غير المطبخ والحمامات.',
       'ارتفاع السقف الداخلي مترين على الأقل، وحوالي ٢.٦ متر في الجو الحار عشان التهوية.',
       'بين كل خيمة وخيمة مترين على الأقل، والأفضل ضعف ارتفاع الخيمة، عشان الخصوصية ومنع انتشار الحريق.',
       'السكن الأسري المنفصل أفضل من السكن الجماعي، وكل أسرة ليها خصوصيتها ومدخلها.',
       'فاصل حريق ٣٠ متر كل ٣٠٠ متر مبني، وطرق وصول لعربيات الإغاثة والإطفاء.'],
     ingame:'في اللعبة: كل مستوى سكن وحدة كاملة ١٦ أسرة حوالي ٨٠ فرد و٣١٠ متر مربع مغطاة. لو السكن أقل من ٣.٥م² للفرد، الخصوصية والصحة بينزلوا كل ليلة.'},
    {stage:'المرحلة ٤ — المياه',icon:'drop',title:'المياه: الكمية والقرب',unlock:{built:1},diagram:'water',
     say:'كل فرد ١٥ لتر مياه في اليوم على الأقل. نقطة المياه أقل من ٥٠٠م من السكن والطابور أقل من ٣٠ دقيقة، والكلور المتبقي ٠.٢–٠.٥ ملليجرام/لتر بيحمي المياه بعد التوزيع.',
     points:['الحد الأدنى ١٥ لتر مياه للفرد في اليوم للشرب والطبخ والنظافة.',
       'نقطة المياه على بعد أقل من ٥٠٠ متر من السكن، ووقت الانتظار في الطابور أقل من ٣٠ دقيقة.',
       'المياه المكلورة بكلور متبقٍ من ٠.٢ لـ٠.٥ ملليجرام/لتر بتحمي من التلوث بعد التوزيع.',
       'التخزين الآمن في خزانات نظيفة ومغطاة، وحنفيات كفاية عشان الطوابير ما تطولش.',
       'المياه المعدنية حل أول ٤٨–٧٢ ساعة بس، ومش بديل لمحلول معالجة الجفاف.'],
     ingame:'في اللعبة: خزانات المياه بتخزن وتنتج، واحتياج اليوم ١٥ لتر × عدد النازحين. لو المياه قليلة، الصحة والرضا بينزلوا كل ليلة.'},
    {stage:'المرحلة ٥ — الصرف الصحي',icon:'toilet',title:'الحمامات: العدد والمكان',unlock:{built:2},diagram:'toilets',
     say:'حمام لكل ٥٠ في الأول وبعدين لكل ٢٠ فرد، وأقل من ٥٠م من السكن. النساء للرجال ٣ لـ١، وبعيد ٣٠م على الأقل وأسفل الانحدار من مصدر المياه، مع أقفال وإضاءة وغسيل إيدين.',
     points:['حمام لكل ٥٠ فرد في المرحلة الحادة الأولى، وبعدين حمام لكل ٢٠ فرد.',
       'الحمامات على بعد أقل من ٥٠ متر من السكن، ومنفصلة للرجال والنساء بنسبة ٣ للنساء مقابل ١ للرجال.',
       'بعيد ٣٠ متر على الأقل عن مصدر المياه وأسفل الانحدار منه، عشان ما تلوثش المياه.',
       'أقفال داخلية وإضاءة ومداخل مهيأة لذوي الإعاقة، وغسيل إيدين بالمياه والصابون جنبها.',
       'مكان الحمامات واتجاه الريح بيفرقوا في الريحة وانتشار العدوى.'],
     ingame:'في اللعبة: كل مستوى حمامات بيضيف عددًا معروفًا، والمعيار حمام لكل ٢٠. السكن من غير حمامات كفاية بيوقع الصحة والخصوصية كل ليلة.'},
    {stage:'المرحلة ٦ — الغذاء',icon:'bowl',title:'المطبخ والحصص',unlock:{built:3},diagram:'kitchen',
     say:'كل فرد ٢١٠٠ سعرة في اليوم، بروتين ١٠–١٢٪ ودهون ١٧٪ على الأقل — السعرات لوحدها مش كفاية. الحصة النموذجية: حبوب ٤٥٠غ وبقول ٥٠غ وزيت ٣٠غ وملح مدعم ٥غ وسكر ٢٠غ.',
     points:['الاحتياج الغذائي ٢١٠٠ سعرة حرارية للفرد في اليوم.',
       'البروتين من ١٠٪ لـ١٢٪ من الطاقة، والدهون ١٧٪ على الأقل — السعرات لوحدها مش كفاية.',
       'حصة نموذجية: حبوب ٤٥٠ جرام + بقول ٥٠ جرام + زيت ٣٠ جرام + ملح مدعم باليود ٥ جرام + سكر ٢٠ جرام.',
       'المطبخ بعيد عن السكن بمسافة أمان حريق، ونظافة الأيدي والأواني قبل الطبخ والتوزيع.',
       'التوزيع بالكشوف وحسب الاحتياج، والأضعف أولًا.'],
     ingame:'في اللعبة: المطبخ بينتج حصص أكل، واحتياج اليوم حصة لكل فرد. الأكل القليل بيوقع الصحة والرضا.'},
    {stage:'المرحلة ٧ — الصحة والعزل',icon:'cross',title:'النقطة الطبية ومنطقة العزل',unlock:{built:3},diagram:'isolation',
     say:'النقطة الطبية للفرز والإحالة، ومرضى العدوى في عزل منفصل بحمامات خاصة ومسار دخول مستقل. العزل جنب النقطة الطبية للمتابعة، وبعيد عن سكن الأسر واتجاه الريح.',
     points:['النقطة الطبية للفرز والعلاج الأولي والإحالة الآمنة للمستشفى.',
       'مرضى العدوى في منطقة عزل منفصلة بحمامات خاصة ومسار دخول مستقل، والأكل يوصلهم من غير اختلاط.',
       'العزل جنب النقطة الطبية عشان المتابعة، وبعيد عن سكن الأسر واتجاه الريح.',
       'التطعيم والترصد للأمراض المعدية من أول أيام المخيم.',
       'الدعم النفسي والاجتماعي جزء من الاستجابة، ولمّ الشمل من أول يوم.'],
     ingame:'في اللعبة: النقطة الطبية والعزل المطورين بيرفعوا الصحة كل ليلة، والعزل من غير نقطة طبية متابعته ضعيفة.'},
    {stage:'المرحلة ٨ — التقسيمة والإدارة',icon:'people',title:'تقسيمة المخيم واللجان',unlock:{housing:1},diagram:'hierarchy',
     say:'التقسيمة: أسرة ٤–٦ ← وحدة ١٦ أسرة حوالي ٨٠ ← بلوك حوالي ١٢٥٠ ← قطاع حوالي ٥٠٠٠ ← مخيم بحد أقصى ٢٠٠٠٠. لكل بلوك ممثلان ولجان مياه وصحة وأمان وشكاوى صوتها مسموع.',
     points:['التقسيمة المعتمدة: أسرة ٤–٦ أفراد ← وحدة (مجتمع) ١٦ أسرة حوالي ٨٠ فرد حول حمامات ونقطة مياه ← بلوك ١٦ وحدة حوالي ١٢٥٠ فرد ← قطاع ٤ بلوك حوالي ٥٠٠٠ فرد ← مخيم ٤ قطاعات بحد أقصى ٢٠٠٠٠ فرد.',
       'لكل بلوك ممثلان (رجل وامرأة) ومساحة اجتماع، ولجان مياه وصحة وأمان وشكاوى.',
       'مجموعات نساء وشباب وذوي إعاقة صوتهم مسموع في القرارات.',
       'مصفوفة 4W: مين بيقدم إيه وفين وامتى، عشان ما تتكررش المساعدة وتتنسي بلوكات.',
       'متابعة شهرية للمعايير وتعديل الخطة حسب الشكاوى والأرقام.'],
     ingame:'في اللعبة: رتبتك بتكبر مع وحدات السكن من قائد خيمة لقائد مخيم، واللجان بتبلغك في التقارير وقرار لجان كل يوم.'},
    {stage:'المرحلة ٩ — الأمان والخصوصية',icon:'shield',title:'الأمان والخصوصية والكرامة',unlock:{built:5},diagram:'safety',
     say:'إضاءة وأقفال داخلية للحمامات والخيام، ومساحة آمنة للنساء وصديقة للطفل في كل قطاع. الخصوصية كرامة مش رفاهية، وآلية الشكاوى سرية وآمنة.',
     points:['إضاءة طرق وحمامات ومداخل، وأقفال داخلية للحمامات والخيام.',
       'مساحة آمنة للنساء ومساحة صديقة للطفل في كل قطاع.',
       'بوابة وسور وحركة منظمة، ومداخل مهيأة لذوي الإعاقة والمسنين.',
       'خصوصية الأسر في السكن والحمامات والغسيل كرامة مش رفاهية.',
       'مدونة سلوك للعاملين والمتطوعين، وآلية شكاوى سرية وآمنة.'],
     ingame:'في اللعبة: البوابة والسور المطورين بيرفعوا الأمان، وقرارات الإضاءة والخصوصية باينة في مؤشرات الأمان والخصوصية.'},
    {stage:'المرحلة ١٠ — الفحص اليومي',icon:'check',title:'قائمة فحص القائد كل يوم',unlock:{built:6},diagram:'checklist',
     say:'راجع كل يوم: سكن ٣.٥م²، مياه ١٥ لتر، حمام لكل ٢٠، غذاء ٢١٠٠ سعرة، أرض ٤٥م² للفرد. واسمع اللجان وممثلي البلوك قبل ما تعدّل خطة بكرة.',
     points:['سكن: ٣.٥ متر مربع مغطاة للفرد، ومترين على الأقل بين الخيام.',
       'مياه: ١٥ لتر للفرد، ونقطة المياه أقل من ٥٠٠ متر والطابور أقل من ٣٠ دقيقة.',
       'حمامات: حمام لكل ٢٠، أقل من ٥٠ متر من السكن، و٣٠ متر أسفل مصدر المياه.',
       'غذاء: ٢١٠٠ سعرة للفرد، وبطانية لكل فرد على الأقل.',
       'أرض: ٤٥ متر مربع للفرد شاملة الخدمات، وفاصل حريق ٣٠ متر كل ٣٠٠ متر.',
       'اسمع اللجان وممثلي البلوك، وراجع الشكاوى، وعدّل خطة بكرة.'],
     ingame:'في اللعبة: دي نفس أرقام جدول اسفير في التقارير. حققها كلها في يوم واحد وتاخد مكافأة المهمة.'}
  ];
  function builtCount(){ return BUILDINGS.filter(function(b){return bState(b.id).level>0;}).length; }
  function bookUnlocked(p){
    var u=p.unlock||{};
    if(u.built!=null) return builtCount()>=u.built;
    if(u.housing!=null) return housingTotal()>=u.housing;
    if(u.day!=null) return S.day>=u.day;
    return true;
  }
  function bookUnlockText(p){
    var u=p.unlock||{};
    if(u.built!=null) return 'تتفتح بعد ما تبني '+ar(u.built)+' مبانٍ (بنيت '+ar(builtCount())+')';
    if(u.housing!=null) return 'تتفتح بعد ما تبني '+ar(u.housing)+' وحدة سكن';
    if(u.day!=null) return 'تتفتح في اليوم '+ar(u.day);
    return '';
  }
  function bookReadSet(){
    try{return JSON.parse(localStorage.getItem('code7-camp-book-'+userId())||'[]');}catch(e){return [];}
  }
  function markBookRead(i){
    try{var r=bookReadSet(); if(r.indexOf(i)<0){r.push(i);localStorage.setItem('code7-camp-book-'+userId(),JSON.stringify(r));}}catch(e){}
  }
  function bookUnread(){
    var r=bookReadSet();
    return BOOK_PAGES.filter(function(p,i){return bookUnlocked(p)&&r.indexOf(i)<0;}).length;
  }
  function bookDiagram(type){
    var tent=function(x,y,s,c){return '<path d="M'+x+' '+(y+34*s)+' L'+(x+26*s)+' '+y+' L'+(x+52*s)+' '+(y+34*s)+' Z" fill="'+c+'" stroke="#8a6424" stroke-width="2"/><path d="M'+(x+26*s)+' '+(y+14*s)+' L'+(x+18*s)+' '+(y+34*s)+' M'+(x+26*s)+' '+(y+14*s)+' L'+(x+34*s)+' '+(y+34*s)+'" stroke="#8a6424" fill="none"/>';};
    var person=function(x,y,c){return '<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+c+'"/><path d="M'+x+' '+(y+6)+' v16 M'+(x-8)+' '+(y+13)+' h16 M'+x+' '+(y+22)+' l-7 14 M'+x+' '+(y+22)+' l7 14" stroke="'+c+'" stroke-width="3.4" fill="none" stroke-linecap="round"/>';};
    var label=function(x,y,t){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="12.5" font-weight="800" fill="#4a2f0d">'+t+'</text>';};
    var inner='';
    if(type==='cover') inner=tent(46,26,1.5,'#fff3d0')+tent(196,26,1.5,'#ffe9b0')+person(160,42,'#b30d25')+'<path d="M160 18 v-8 M160 10 h30 l-7 6 7 6 h-30" stroke="#8a6424" stroke-width="3" fill="#e8112d"/>'+label(160,112,'مخيم بمعايير اسفير');
    else if(type==='land') inner='<path d="M20 88 L300 44" stroke="#8a6424" stroke-width="4"/><path d="M60 78 l26 4 M140 66 l26 4 M220 54 l26 4" stroke="#2787b8" stroke-width="3.4"/><path d="M36 30 q30 -14 58 0 M210 22 q30 -14 58 0" stroke="#7a9b47" stroke-width="3.4" fill="none"/>'+tent(120,34,1,'#fff3d0')+label(160,112,'ميل ٢–٤٪ · تصريف بعيد عن السكن · اتجاه الريح');
    else if(type==='register') inner=tent(34,20,1.4,'#fff3d0')+'<rect x="150" y="34" width="96" height="52" rx="8" fill="#fffaf0" stroke="#8a6424" stroke-width="2.4"/><path d="M164 52 h68 M164 68 h68" stroke="#c9a24b" stroke-width="4"/>'+person(282,44,'#2787b8')+label(160,112,'تسجيل وتصنيف قبل التوزيع');
    else if(type==='tents') inner=tent(18,30,1.25,'#fff3d0')+tent(128,30,1.25,'#ffe9b0')+tent(238,30,1.25,'#fff3d0')+'<path d="M86 88 h36 M196 88 h36" stroke="#b30d25" stroke-width="3"/><path d="M86 82 v12 M122 82 v12 M196 82 v12 M232 82 v12" stroke="#b30d25" stroke-width="3"/>'+label(160,114,'٣.٥م² للفرد · مترين على الأقل بين كل خيمة وخيمة');
    else if(type==='water') inner='<path d="M96 14 c0 0 -30 34 -30 52 a30 30 0 0 0 60 0 c0 -18 -30 -52 -30 -52Z" fill="#4db3dd" stroke="#2787b8" stroke-width="2.6"/><rect x="176" y="34" width="86" height="54" rx="10" fill="#d9eefb" stroke="#2787b8" stroke-width="2.6"/><path d="M190 62 h58" stroke="#2787b8" stroke-width="5"/>'+label(160,114,'١٥ لتر للفرد يوميًا · نقطة المياه أقل من ٥٠٠ متر');
    else if(type==='toilets') inner='<rect x="46" y="26" width="62" height="62" rx="9" fill="#fffaf0" stroke="#8a6424" stroke-width="2.6"/><rect x="126" y="26" width="62" height="62" rx="9" fill="#fffaf0" stroke="#8a6424" stroke-width="2.6"/><rect x="206" y="26" width="62" height="62" rx="9" fill="#fffaf0" stroke="#8a6424" stroke-width="2.6"/>'+person(77,44,'#c96a9b')+person(157,44,'#c96a9b')+person(237,44,'#2787b8')+label(160,114,'حمام لكل ٢٠ · نساء : رجال = ٣ : ١ · أقل من ٥٠ متر');
    else if(type==='kitchen') inner='<path d="M70 62 h110 c-4 30 -28 44 -55 44 s-51 -14 -55 -44Z" fill="#e8b84b" stroke="#8a6424" stroke-width="2.6"/><path d="M104 48 q-8 -14 0 -26 M140 48 q-8 -14 0 -26" stroke="#b30d25" stroke-width="4" fill="none" stroke-linecap="round"/>'+person(238,40,'#7a9b47')+label(160,114,'٢١٠٠ سعرة للفرد · بروتين ودهون مش سعرات بس');
    else if(type==='isolation') inner='<rect x="30" y="30" width="96" height="58" rx="10" fill="#fffaf0" stroke="#8a6424" stroke-width="2.6"/><path d="M70 42 h16 v12 h12 v16 h-12 v12 h-16 v-12 h-12 v-16 h12Z" fill="#e8112d"/><path d="M146 60 h44" stroke="#8a6424" stroke-width="3.4" stroke-dasharray="7 6"/>'+tent(212,30,1.2,'#ffe9b0')+label(160,114,'عزل منفصل بحمامات خاصة ومسار دخول مستقل');
    else if(type==='hierarchy') inner=[0,1,2,3].map(function(r){return [0,1,2,3].map(function(c){return '<rect x="'+(52+c*56)+'" y="'+(14+r*24)+'" width="46" height="18" rx="4" fill="'+(r===0&&c===0?'#e8112d':'#f3dfae')+'" stroke="#8a6424" stroke-width="1.8"/>';}).join('');}).join('')+label(160,114,'أسرة ← وحدة ١٦ ← بلوك ١٦×١٦ ← قطاع ← مخيم');
    else if(type==='safety') inner='<path d="M160 12 l44 16 v34 c0 30 -20 44 -44 54 c-24 -10 -44 -24 -44 -54 v-34Z" fill="#f3dfae" stroke="#8a6424" stroke-width="2.8"/><rect x="144" y="52" width="32" height="26" rx="5" fill="#8f0d22"/><path d="M150 52 v-8 a10 10 0 0 1 20 0 v8" stroke="#8f0d22" stroke-width="4" fill="none"/>'+label(160,114,'إضاءة وأقفال ومساحات آمنة وكرامة');
    else inner='<rect x="86" y="14" width="148" height="84" rx="12" fill="#fffaf0" stroke="#8a6424" stroke-width="2.6"/><path d="M106 38 l8 8 14 -16 M106 66 l8 8 14 -16" stroke="#177245" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M142 40 h66 M142 68 h66" stroke="#c9a24b" stroke-width="5"/>'+label(160,114,'راجع الأرقام واسمع اللجان كل يوم');
    return '<svg class="emp-diagram" viewBox="0 0 320 124" role="img" aria-label="رسم توضيحي">'+inner+'</svg>';
  }

  /* اسفير: drawn guide character (temporary) until a real volunteer records
     these lines in his own voice and becomes the section's face. Silent/text
     only — no generated voice claiming to be a real volunteer. */
  function safirAvatar(size){
    size=size||92;
    return '<svg width="'+size+'" height="'+Math.round(size*1.18)+'" viewBox="0 0 100 118" role="img" aria-label="اسفير">'+
      '<ellipse cx="50" cy="112" rx="30" ry="5" fill="rgba(0,0,0,.25)"/>'+
      '<path d="M22 118c0-22 10-34 28-34s28 12 28 34Z" fill="#e8112d"/>'+
      '<path d="M38 86h24l-4 32H42Z" fill="#fff7e8"/>'+
      '<path d="M50 94a9 9 0 1 0 6 15.6A11 11 0 0 1 50 94Z" fill="#e8112d"/>'+
      '<rect x="24" y="100" width="52" height="6" rx="3" fill="#f3d489"/>'+
      '<circle cx="50" cy="52" r="27" fill="#e8b58a"/>'+
      '<path d="M23 50c-2-20 12-30 27-30s29 10 27 30c-6-12-14-16-27-16s-21 4-27 16Z" fill="#3a2810"/>'+
      '<circle cx="40" cy="54" r="3.2" fill="#2a1c08"/><circle cx="60" cy="54" r="3.2" fill="#2a1c08"/>'+
      '<path d="M34 46q6-3 12 0M54 46q6-3 12 0" stroke="#3a2810" stroke-width="2.6" fill="none" stroke-linecap="round"/>'+
      '<path d="M50 56v7q0 3-4 3" stroke="#c98d5a" stroke-width="2.4" fill="none" stroke-linecap="round"/>'+
      '<path d="M40 72q10 8 20 0" stroke="#8a4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>'+
      '<circle cx="33" cy="66" r="4.5" fill="rgba(232,17,45,.22)"/><circle cx="67" cy="66" r="4.5" fill="rgba(232,17,45,.22)"/>'+
      '<path d="M24 92q-12 8-10 22M76 92q14-4 16-18" stroke="#e8112d" stroke-width="11" fill="none" stroke-linecap="round"/>'+
      '<circle cx="93" cy="70" r="6" fill="#e8b58a"/></svg>';
  }
  function safirSay(text,big){
    return '<div class="safir-row"><div class="safir-fig">'+safirAvatar(big?96:64)+'<span class="nm">اسفير</span></div>'+
      '<div class="safir-bubble"><div class="who">اسفير — مرشد المخيم</div>'+escG(text)+'</div></div>';
  }
  var bookPage=0;
  function openBook(i){
    if(i==null) i=bookPage;
    i=clamp(i,0,BOOK_PAGES.length-1); bookPage=i;
    var p=BOOK_PAGES[i], unlocked=bookUnlocked(p);
    if(unlocked) markBookRead(i);
    var toc=BOOK_PAGES.map(function(q,j){
      var un=bookUnlocked(q);
      return '<button data-action="book-goto" data-i="'+j+'" class="'+(j===i?'cur ':'')+(un?'':'locked')+'">'+ic(un?q.icon:'lock')+' '+ar(j+1)+' · '+escG(q.title)+(un?'':'<br><small>'+escG(bookUnlockText(q))+'</small>')+'</button>';
    }).join('');
    var bodyHtml=unlocked
      ? '<div class="emp-book"><span class="stage">'+escG(p.stage)+'</span><h4>'+ic(p.icon)+' '+escG(p.title)+'</h4>'+bookDiagram(p.diagram)+
        safirSay(p.say||p.points[0],true)+
        '<div class="src">المصدر: اسفير ٢٠١٨ · مفوضية اللاجئين · CCCM ٢٠٢١ — أرقام دنيا، والسياق المحلي بيعدل التطبيق.</div></div>'
      : '<div class="emp-book" style="text-align:center"><div style="font-size:44px;color:#8a6424">'+ic('lock')+'</div><span class="stage">'+escG(p.stage)+'</span><h4>'+escG(p.title)+'</h4><p class="sub">الصفحة دي لسه مقفولة.<br>'+escG(bookUnlockText(p))+'</p></div>';
    openPanel(panelHead(ic('book'),'كتاب اسفير','اسفير بيقولك الخلاصة في كل صفحة. القرار قرارك.')+
      bodyHtml+
      '<div class="emp-booknav"><button data-action="book-prev" '+(i===0?'disabled':'')+'>الصفحة اللي قبلها</button><span class="pg">'+ar(i+1)+' / '+ar(BOOK_PAGES.length)+'</span><button data-action="book-next" '+(i===BOOK_PAGES.length-1?'disabled':'')+'>الصفحة اللي بعدها</button></div>'+
      '<h3 style="margin-top:16px;font-size:16px">'+ic('scroll')+' فهرس الكتاب</h3><div class="emp-toc">'+toc+'</div>','book');
    updateUI();
  }

  function openQuests(){
    openPanel(panelHead(ic('scroll'),'مهام قائد المخيم','مهام جانبية بمكافآت فورية تساعدك تبني وتوسع المخيم.')+
      QUESTS.map(function(q){
        var done=questDone(q), claimed=S.questsClaimed[q.id];
        return '<div class="emp-quest"><div class="qi">'+ic(q.icon)+'</div><div class="qt"><b>'+escG(q.name)+'</b><small>المكافأة: '+escG(q.rewardText)+'</small></div>'+
          '<button class="emp-claim" data-action="claim" data-id="'+q.id+'" '+(done&&!claimed?'':'disabled')+'>'+(claimed?'اتجمعت ✓':done?'اجمع':'لسه')+'</button></div>';
      }).join(''),'quests');
  }
  /* CCCM governance: block leaders (man+woman per block) and sector
     committees report live problems derived from the Sphere check. */
  function governanceReports(){
    var c=sphereCheck(), out=[];
    if(bState('housing').level===0) out.push('ممثلو الأسر: لسه مفيش سكن، والأسر نايمة في العراء — الخصوصية والصحة بيتأثروا كل ليلة.');
    else out.push('ممثلا بلوك أ (رجل وامرأة): '+(c.coveredOk?'السكن مستقر، والأسر بتطلب إضاءة أكثر بين الخيام.':'الزحمة زايدة — الأسر بتشتكي من الخصوصية وبتطلب وحدة جديدة.'));
    if(bState('housing2').level>0) out.push('ممثلا بلوك ب: الوحدة الجديدة استقرت، وبيطلبوا نقطة مياه أقرب وحنفية إضافية.');
    out.push('لجنة المياه: '+(c.waterOk?'المياه مكفية معيار ١٥ لتر للفرد.':'المياه أقل من ١٥ لتر للفرد — محتاجين تانكر أو ترقية خزانات.'));
    out.push('لجنة الصحة: '+(c.toiletsOk?'الحمامات عند معيار حمام لكل ٢٠.':'الحمامات أقل من حمام لكل ٢٠ — طوابير وخطر أوبئة بيزيد كل ليلة.'));
    out.push('لجنة الأمان: '+(bState('gate').level>=2?'البوابة والسور مطمئنين الأسر.':'الأسر بتطلب إضاءة وسور أقوى حول البوابة.'));
    out.push('لجنة الشكاوى: '+(S.ind.morale>=60?'الشكاوى قليلة وبتترد عليها في اجتماع البلوك.':'شكاوى كتير عن التوزيع — اعمل اجتماع بلوك ووضح المواعيد.'));
    out.push('مجموعات النساء والشباب وذوي الإعاقة: بيطلبوا مساحة آمنة للنساء ومساحة صديقة للطفل ومداخل مهيأة.');
    return out;
  }

  var COMMITTEE_OPTS=[
    {id:'water',icon:'drop',t:'لجنة المياه: إصلاح حنفيات وتقليل الطوابير',cost:{materials:25},fx:{health:4,morale:2},react:'الطوابير قلت والمياه بقت أعدل بين الوحدات.'},
    {id:'safety',icon:'shield',t:'لجنة الأمان: إضاءة طرق وحمامات إضافية',cost:{materials:20},fx:{safety:5,privacy:2},react:'الطرق والحمامات بقت أأمن بالليل.'},
    {id:'complaints',icon:'mega',t:'لجنة الشكاوى: اجتماع بلوك وردود معلنة',cost:{food:80},fx:{morale:6,safety:2},react:'الناس سمعت الردود بنفسها والثقة رجعت.'}
  ];
  function historyChart(){
    var h=S.history.length?S.history:[snapshot(S.day)];
    var keys=[['health','#e8112d','الصحة'],['morale','#e8a91c','الرضا'],['safety','#2787b8','الأمان'],['privacy','#4d9b47','الخصوصية']];
    var W=320,H=140,pad=18,maxDay=Math.max(6,h[h.length-1].day);
    function X(d){return pad+(W-pad*2)*((d-1)/Math.max(1,maxDay-1));}
    function Y(v){return H-pad-(H-pad*2)*(v/100);}
    var grid=[0,25,50,75,100].map(function(v){return '<line x1="'+pad+'" y1="'+Y(v)+'" x2="'+(W-pad)+'" y2="'+Y(v)+'" stroke="#c9a24b" stroke-opacity=".35"/><text x="2" y="'+(Y(v)+4)+'" font-size="9" fill="#72552a">'+ar(v)+'</text>';}).join('');
    var lines=keys.map(function(k){
      var pts=h.map(function(x){return X(x.day)+','+Y(x[k[0]]);}).join(' ');
      var dots=h.map(function(x){return '<circle cx="'+X(x.day)+'" cy="'+Y(x[k[0]])+'" r="3" fill="'+k[1]+'"/>';}).join('');
      return '<polyline points="'+pts+'" fill="none" stroke="'+k[1]+'" stroke-width="2.6" stroke-linejoin="round"/>'+dots;
    }).join('');
    return '<svg class="emp-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="رسم بياني للمؤشرات عبر الأيام">'+grid+lines+'</svg>'+
      '<div class="emp-legend">'+keys.map(function(k){return '<span style="color:'+k[1]+'">● '+k[2]+'</span>';}).join('')+'</div>';
  }
  function committeeHtml(){
    if(S.phase!=='city') return '';

    if(S.committeeDay===S.day) return '<h3 style="margin-top:16px;font-size:16px">'+ic('compass')+' قرار لجان اليوم</h3><p class="sub">اتاخد قرار لجان النهاردة. بكرة اللجان هترفع أولوية جديدة.</p>';
    return '<h3 style="margin-top:16px;font-size:16px">'+ic('compass')+' قرار لجان اليوم</h3><p class="sub">ممثلو الأسر واللجان رفعوا ٣ أولويات. اختار مرة للمعاينة ومرة للتأكيد — قرار واحد كل يوم وله تكلفة.</p>'+
      COMMITTEE_OPTS.map(function(o,i){
        var cost=Object.keys(o.cost).map(function(k){return ar(o.cost[k])+' '+RES_META[k].label;}).join(' · ');
        var fx=Object.keys(o.fx).map(function(k){return {health:'الصحة',morale:'الرضا',safety:'الأمان',privacy:'الخصوصية'}[k]+' +'+ar(o.fx[k]);}).join(' · ');
        return '<button class="emp-opt'+(S.committeeSel===i?' sel':'')+'" data-action="committee-opt" data-i="'+i+'">'+ic(o.icon)+' '+escG(o.t)+'<span class="prev">التكلفة: '+cost+' · الأثر: '+fx+' — دوس تاني للتأكيد</span></button>';
      }).join('');
  }
  function applyCommittee(i){
    var o=COMMITTEE_OPTS[i]; if(!o||S.committeeDay===S.day) return;
    var lack=Object.keys(o.cost).filter(function(k){return (S.res[k]||0)<o.cost[k];});
    if(lack.length){toast('الموارد مش كفاية لقرار اللجنة');return;}
    Object.keys(o.cost).forEach(function(k){S.res[k]-=o.cost[k];});
    Object.keys(o.fx).forEach(function(k){S.ind[k]=clamp(S.ind[k]+o.fx[k],0,100);});
    S.committeeDay=S.day; S.committeeSel=-1;
    addLog('قرار لجان: '+o.t+'.'); playSnd('good'); toast(o.react); updateUI(); openReports();
  }
  function openReports(){
    var c=sphereCheck();
    function row(name,val,ok){ return '<tr><td>'+name+'</td><td>'+val+'</td><td class="'+(ok?'emp-ok':'emp-bad')+'">'+(ok?'متحقق ✓':'ناقص')+'</td></tr>'; }
    openPanel(panelHead(ic('chart'),'تقارير المخيم','معايير اسفير هي قواعد المدينة: ٣.٥م² للفرد، ١٥ لتر مياه، وحمام لكل ٢٠.')+
      '<table class="emp-sphere">'+
      row('المساحة المغطاة',ar(c.cap.covered)+' / '+ar(c.need.covered)+' م²',c.coveredOk)+
      row('مياه اليوم',ar(S.res.water)+' / '+ar(c.need.waterDay)+' لتر',c.waterOk)+
      row('الحمامات',ar(c.cap.toilets)+' / '+ar(c.need.toilets),c.toiletsOk)+
      row('البطاطين',ar(S.res.blankets)+' / '+ar(S.people),c.blanketsOk)+
      row('حصص الأكل',ar(S.res.food)+' / '+ar(c.need.foodDay),c.foodOk)+'</table>'+
      '<h3 style="margin-top:16px;font-size:16px">'+ic('compass')+' تقسيمة المخيم ورتبتك</h3>'+
      '<p class="sub">رتبتك دلوقتي: <b>'+ic(rankOf().icon)+' '+rankOf().name+'</b> ('+rankOf().scope+') — '+rankOf().services+'<br>'+
      'السلم: أسرة ٤–٦ ← وحدة ١٦ أسرة ≈٨٠ فرد ← بلوك ١٦ وحدة ≈١٢٥٠ ← قطاع ٤ بلوك ≈٥٠٠٠ ← مخيم ٤ قطاعات بحد أقصى ٢٠٠٠٠. '+
      'وحداتك المبنية: '+ar(c.cap.communities)+' وحدة ('+ar(c.cap.communities*16)+' أسرة). مساحة شاملة ٤٥م²/فرد، مغطاة ٣.٥م²، فاصل حريق ٣٠م كل ٣٠٠م، ميل الأرض المثالي ٢–٤٪.</p>'+
            '<h3 style="margin-top:16px;font-size:16px">'+ic('alert')+' واقع المخيم الحي</h3><div class="emp-statgrid">'+
      '<div class="emp-stat"><span>المرضى</span><b>'+ar(S.sick)+' حالة</b>العزل والطبية والمياه والحمامات بيحددوا الانتشار</div>'+
      '<div class="emp-stat"><span>الفئات الأضعف</span><b>'+ar(S.vulnerable)+' فرد</b>مسنون وأطفال وحوامل وذوو إعاقة — احتياجهم أعلى من الحصة العادية</div>'+
      '<div class="emp-stat"><span>ثقة الأسر</span><b>'+ar(Math.round(S.trust))+'٪</b>شائعات '+ar(Math.round(S.rumor))+'٪ — التسجيل واللجان بيهدّوها</div>'+
      '<div class="emp-stat"><span>الطقس</span><b>'+escG(forecastText())+'</b>الحر يزود المياه، والبرد يضرب الأضعف، والمطر يختبر المنخفضات</div></div>'+
      committeeHtml()+
      '<h3 style="margin-top:16px;font-size:16px">'+ic('chart')+' المؤشرات عبر الأيام</h3>'+historyChart()+
      '<div class="emp-statgrid"><div class="emp-stat"><span>قرارات صح</span><b>'+ar(S.goodCount)+' / '+ar(S.decisions.length)+'</b></div><div class="emp-stat"><span>وحدات مبنية</span><b>'+ar(c.cap.communities)+' وحدة</b>'+ar(c.cap.communities*16)+' أسرة</div><div class="emp-stat"><span>جمع إنتاج</span><b>'+ar(S.stats.collected)+' مرة</b></div><div class="emp-stat"><span>رحلات منطقة</span><b>'+ar(S.stats.expeditions)+' رحلة</b></div></div>'+
      (S.endless?'<button class="emp-btn dark" data-action="finish-endless">إنهاء الوضع المفتوح والنتيجة</button>':'')+
      '<h3 style="margin-top:14px;font-size:16px">'+ic('people')+' قادة البلوك واللجان تبلغك</h3><ul class="emp-log">'+governanceReports().map(function(l){return '<li>'+escG(l)+'</li>';}).join('')+'</ul>'+
      '<h3 style="margin-top:16px;font-size:16px">'+ic('scroll')+' سجل القيادة</h3>'+(S.log.length?'<ul class="emp-log">'+S.log.map(function(l){return '<li>'+escG(l)+'</li>';}).join('')+'</ul>':'<p class="sub">لسه مفيش تقارير.</p>'),
      'reports');
  }
  function openWorld(){
    var ex=S.expedition, remain=ex?Math.ceil((ex.endsAt-nowMs())/1000):0;
    var prog=ex?clamp(100-(ex.endsAt-nowMs())/(ex.total*10),0,100):0;
    var nodes=DESTINATIONS.map(function(d){
      return '<button class="emp-node" style="left:'+d.x+'%;top:'+d.y+'%" data-action="expedition" data-id="'+d.id+'"><span class="pin">'+ic(d.icon)+'</span>'+escG(d.name)+'</button>';
    }).join('');
    var cards=DESTINATIONS.map(function(d){
      var stock=S.destStock?S.destStock[d.id]:100; var reward=rewardText(d.reward)+(d.health?' · صحة +'+ar(d.health):'');
      var can=!ex&&availableVolunteers()>=3&&S.res.food>=d.costFood;
      return '<div class="emp-card"><b>'+ic(d.icon)+' '+escG(d.name)+'</b><small>'+escG(d.text)+'</small><small>الفريق: ٣ متطوعين · '+ar(d.mins)+' ثوانٍ · تكلفة '+ar(d.costFood)+' حصة · مخزون الوجهة '+ar(Math.round(stock))+'٪'+(S.weather==='rain'||S.weather==='wind'?' · الطريق متأثر بالطقس':'')+'</small><small class="cost">العودة: '+reward+'</small><button class="emp-btn gold" style="padding:10px;margin-top:8px" data-action="expedition" data-id="'+d.id+'" '+(can?'':'disabled')+'>'+ic('truck')+' ابعت الفريق</button></div>';
    }).join('');
    openPanel(panelHead(ic('map'),'خريطة المنطقة','ابعت فريق أو تانكر لنقطة حول المخيم، وهيعود بموارد بعد وقت الرحلة. فريق واحد بس في الطريق.')+
      '<div class="emp-world"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 50 L82 18 M50 50 L18 22 M50 50 L76 78 M50 50 L16 76" stroke="#8a6424" stroke-width="1.2" stroke-dasharray="3 3" fill="none"/></svg>'+
      '<button class="emp-node camp" style="left:50%;top:50%" data-action="close-panel"><span class="pin">'+ic('tent')+'</span>مخيمنا</button>'+nodes+'</div>'+
      (ex?'<p><b>فريق في الطريق إلى '+escG(ex.name)+'</b> — العودة بعد <span id="campExpText">'+ar(remain)+'</span> ثانية</p><div class="emp-progress"><i id="campExpBar" style="width:'+prog+'%"></i></div>':'')+
      '<div class="emp-grid">'+cards+'</div>','world');
  }
  function startPlacement(id,move){
    var st=bState(id);
    if(!move&&(st.level>0||st.constructUntil>nowMs())){openBuilding(id);return;}
    if(move&&S.res.materials<moveCost(id)){toast('مواد البناء مش كفاية للنقل');return;}
    placingId=move?null:id; movingId=move?id:null; demolishArm=null;
    closePanel(); updateUI();
    toast('دوس على الأرض في المكان اللي تختاره');
  }
  function cancelPlacement(){placingId=null;movingId=null;updateUI();}
  function occupiedAt(id,gx,gy){
    return BUILDINGS.some(function(b){return b.id!==id&&placed(b.id)&&Math.hypot(bState(b.id).gx-gx,bState(b.id).gy-gy)<1.18;});
  }
  function placeAt(gx,gy){
    var id=placingId||movingId; if(!id)return false;
    gx=clamp(Math.round(gx*4)/4,.35,10.85); gy=clamp(Math.round(gy*4)/4,.35,8.85);
    if(occupiedAt(id,gx,gy)){toast('المكان ده مشغول بمبنى تاني — اختار مكان فاضي');return true;}
    var b=defOf(id),st=bState(id);
    if(movingId){
      var cost=moveCost(id);
      if(S.res.materials<cost){toast('مواد البناء مش كفاية للنقل');cancelPlacement();return true;}
      S.res.materials-=cost; st.gx=gx; st.gy=gy;
      if(st.constructUntil>nowMs())st.constructUntil+=3000;
      addLog('نقلت '+b.name+' لمكان جديد من اختيارك.');
      toast('اتنقل '+b.name+' — العواقب هتبان في تقرير الليلة');
      movingId=null;placingId=null;playSnd('click');updateUI();saveCampPublic();return true;
    }
    placingId=null;
    return startConstruction(id,gx,gy);
  }
  function demolishBuilding(id){
    var b=defOf(id),st=bState(id);
    if(demolishArm!==id){demolishArm=id;openBuilding(id);return;}
    demolishArm=null;
    var invested=0;for(var i=0;i<st.level;i++)invested+=BUILD_COST[id][i];
    if(st.constructUntil>nowMs())invested+=BUILD_COST[id][st.targetLevel-1];
    var refund=Math.floor(invested/2);
    S.res.materials+=refund;
    st.level=0;st.targetLevel=0;st.constructUntil=0;st.constructTotal=0;st.gx=null;st.gy=null;st.collectReadyAt=0;st.notified=false;
    addLog('هديت '+b.name+' ورجع '+ar(refund)+' مواد بناء.');
    toast('اتهد '+b.name+' ورجع '+ar(refund)+' مواد');
    playSnd('click');closePanel();updateUI();saveCampPublic();
  }
  function startConstruction(id,gx,gy){
    var b=defOf(id), st=bState(id), target=st.level+1;
    if(target>3||st.constructUntil>nowMs()) return false;
    if(st.level===0&&(gx==null||gy==null)){startPlacement(id,false);return true;}
    if(constructingCount()>=maxBuildTeams()){ toast('فريق البناء مشغول — استنى مبنى يخلص'); return true; }
    var cost=BUILD_COST[id][target-1];
    if(S.res.materials<cost){ toast('مواد البناء مش كفاية'); return true; }
    if(availableVolunteers()<2){ toast('مفيش ٢ متطوع فاضيين للبناء'); return true; }
    S.res.materials-=cost;
    if(st.level===0){st.gx=gx;st.gy=gy;}
    st.targetLevel=target; st.constructTotal=buildTime(id,target); st.constructUntil=nowMs()+st.constructTotal*1000;
    addLog('بدأ '+(st.level?'ترقية':'بناء')+' '+b.name+' للمستوى '+ar(target)+' في المكان اللي اخترته.');
    playSnd('click'); updateUI(); openBuilding(id); return true;
  }
  function collectBuilding(id,fromEl){
    var b=defOf(id), st=bState(id);
    if(!collectReady(b)) return;
    var amount=productionAmount(b), reward={}; reward[b.prod]=amount;
    applyReward(reward); S.stats.collected++;
    st.collectReadyAt=nowMs()+45000; st.notified=false;
    addLog('جمعت '+rewardText(reward)+' من '+b.name+'.');
    playSnd('good'); flyResource(b.prod,fromEl); updateUI();
    toast('+'+ar(amount)+' '+RES_META[b.prod].label+' من '+b.name);
    if(currentPanel&&currentPanel.type==='building'&&currentPanel.id===id) openBuilding(id);
  }
  function flyResource(key,fromEl){
    var stage=elG('campStage'), target=document.querySelector('[data-respill="'+key+'"]');
    if(!stage||!target) return;
    var sr=stage.getBoundingClientRect(), tr=target.getBoundingClientRect();
    var fr=fromEl&&fromEl.getBoundingClientRect?fromEl.getBoundingClientRect():{left:sr.left+sr.width/2,top:sr.top+sr.height/2,width:0,height:0};
    var s=document.createElement('div'); s.className='emp-fly'; s.innerHTML=ic(RES_META[key].icon);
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
    playSnd('good'); toast('مكافأة المهمة: '+q.rewardText); updateUI(); openQuests();
  }
  function sendExpedition(id){
    var d=DESTINATIONS.filter(function(x){return x.id===id;})[0];
    if(!d||S.expedition) return;
    if(availableVolunteers()<3){ toast('محتاج ٣ متطوعين فاضيين'); return; }
    if(S.res.food<d.costFood){ toast('حصص الأكل مش كفاية للرحلة'); return; }
    S.res.food-=d.costFood;
    var roadDelay=(S.weather==='rain'?10:S.weather==='wind'?6:S.weather==='heat'?4:0);
    var stockFactor=S.destStock?clamp(S.destStock[d.id]/100,.25,1):1;
    S.expedition={id:d.id,name:d.name,endsAt:nowMs()+(d.mins+roadDelay)*1000,total:d.mins+roadDelay,stockFactor:stockFactor};
    if(S.destStock)S.destStock[d.id]=clamp(S.destStock[d.id]-45,0,100);
    if(roadDelay)addLog('الطريق إلى '+d.name+' اتأخر بسبب الطقس.');
    addLog('خرج فريق إلى '+d.name+'.');
    playSnd('click'); updateUI(); openWorld();
  }

  function dayEvents(){ return EVENTS.filter(function(e){return e.day===S.day;}); }
  function startDay(){
    S.dayStarted=true; S.nightReady=false; S.visualHour=8; S.committeeSel=-1;
    S.dayQueue=S.endless?sh(EXTRA_EVENTS).slice(0,2):sh(dayEvents());
    prepareNextEvent();
  }
  function prepareNextEvent(){
    currentEvent=S.dayQueue.length?S.dayQueue[0]:null;
    S.nightReady=!currentEvent;
    S.weather=currentEvent&&currentEvent.weather?currentEvent.weather:(S.forecast[S.day-1]||'clear');
    S.eventDueAt=currentEvent?nowMs()+90000:0;
    if(currentEvent) addLog('حدث وارد: '+currentEvent.title+'.');
    updateUI();
  }
  function openEvent(){
    if(!currentEvent){ if(S.nightReady) endDay(); return; }
    decisionOpts=sh(currentEvent.opts); decisionSel=-1; decisionLocked=false;
    openPanel(panelHead(ic('alert'),'حدث وارد — '+currentEvent.title,'اليوم '+ar(S.day)+' · اختار مرة للمعاينة ومرة تانية للتأكيد.')+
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
      if(k==='water'&&capacities().waterCap>0) S.res.water=Math.min(capacities().waterCap,S.res.water);
    });
    if(shortVolunteers){ S.ind.morale=clamp(S.ind.morale-3,0,100); S.ind.safety=clamp(S.ind.safety-3,0,100); }
    if(o.good){S.goodCount++;S.score+=10;}else S.score+=2;
    S.decisions.push({ev:currentEvent.id,good:!!o.good});
    campVoice(o.good?'good':'bad'); playSnd(o.good?'good':'bad');
    var names={health:'الصحة',morale:'الرضا',safety:'الأمان',privacy:'الخصوصية'};
    var deltas=Object.keys(o.fx||{}).map(function(k){var d=o.fx[k];return names[k]+' '+(d>=0?'+':'')+ar(d);}).join(' · ');
    addLog('قرار «'+currentEvent.title+'»: '+(o.good?'صح':'غلط')+'.');
    S.dayQueue.shift(); S.visualHour=S.dayQueue.length?13:18;
    var react=elG('campReact');
    react.innerHTML='<div class="emp-react">'+ic(o.good?'check':'alert')+' '+escG(o.react)+
      (shortVolunteers?'<div style="color:#b30d25;font-weight:900;margin-top:5px">المتطوعون الفاضيون كانوا أقل من المطلوب، فالتنفيذ اتأخر.</div>':'')+
      '<div style="margin-top:6px;color:#8f0d22;font-weight:900">'+deltas+'</div></div>'+
      '<button class="emp-btn" data-action="decision-next">ارجع للمخيم</button>';
    Array.prototype.forEach.call(document.querySelectorAll('#campOpts .emp-opt'),function(b){b.disabled=true;});
    currentEvent=null; updateUI();
  }
  function endDay(){
    var dayWeather=S.weather; S.phase='night'; S.weather='clear'; currentEvent=null; S.visualHour=21;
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
    /* Mistakes teach: risky combinations carry visible consequences and
       point at the book page that explains them. Nothing is ever blocked. */
    var lvl=function(id){return bState(id).level;};
    var housingLv=lvl('housing')+lvl('housing2'), toiletsLv=lvl('toilets')+lvl('toilets2');
    if(housingLv>0&&toiletsLv===0){S.ind.health=clamp(S.ind.health-6,0,100);S.ind.privacy=clamp(S.ind.privacy-6,0,100);S.ind.morale=clamp(S.ind.morale-4,0,100);notes.push('درس الليلة: الأسر سكنت من غير حمامات — طوابير في العراء وخطر عدوى وخصوصية ضايعة. (كتاب اسفير: صفحة الحمامات)');}
    if(housingLv>0&&lvl('water')===0){S.ind.health=clamp(S.ind.health-5,0,100);S.ind.morale=clamp(S.ind.morale-4,0,100);notes.push('درس الليلة: سكن من غير خزانات مياه — الأسر بتشيل المياه من بعيد وغسيل الإيدين واقف. (كتاب اسفير: صفحة المياه)');}
    if(toiletsLv>0&&lvl('water')===0){S.ind.health=clamp(S.ind.health-4,0,100);notes.push('درس الليلة: حمامات من غير مياه — مفيش غسيل إيدين ولا نظافة، والعدوى بتزيد. (كتاب اسفير: صفحتا المياه والحمامات)');}
    if(lvl('kitchen')>0&&lvl('water')===0){S.ind.health=clamp(S.ind.health-4,0,100);notes.push('درس الليلة: مطبخ بيطبخ من غير مياه نظيفة — خطر تسمم غذائي. (كتاب اسفير: صفحة المطبخ)');}
    if(lvl('isolation')>0&&lvl('medical')===0){S.ind.health=clamp(S.ind.health-3,0,100);notes.push('درس الليلة: عزل من غير نقطة طبية — المرضى معزولين بس محدش بيتابعهم. (كتاب اسفير: صفحة الصحة والعزل)');}
    if(housingLv===0&&S.day>=2){S.ind.morale=clamp(S.ind.morale-4,0,100);notes.push('درس الليلة: يوم تاني والأسر لسه من غير سكن — النوم في العراء بيكسر الرضا والكرامة. (كتاب اسفير: صفحة الخيام)');}
    spatialLessons().forEach(function(n){notes.push(n);});
    realismNight(notes,c,dayWeather);
    /* overnight staff production */
    applyReward({water:120*bState('water').level,food:38*bState('kitchen').level,blankets:4*bState('store').level,materials:9*bState('hq').level});
    S.res.blankets=Math.max(0,S.res.blankets-Math.ceil(S.people*.04));
    if(builtCount()>0)S.res.materials=Math.max(0,S.res.materials-Math.ceil(builtCount()*1.5));
    var arrivals=S.endless?(S.day%3===0?40:S.day%3===1?20:0):([20,0,40,60,0,0][S.day-1]||0);
    if(arrivals){S.people+=arrivals;S.families+=Math.round(arrivals/4);var vul=Math.round(arrivals*.38);S.vulnerable+=vul;notes.push('وصل '+ar(arrivals)+' نازح جديد بالليل، منهم '+ar(vul)+' من الفئات الأضعف.');
      if(bState('hq').level===0){var leak=Math.round(arrivals*.5);S.res.food=Math.max(0,S.res.food-leak);S.trust=clamp(S.trust-6,0,100);notes.push('من غير تسجيل، توزيع الوافدين اتلخبط: ازدواج وناس اتنسيت، وضاع '+ar(leak)+' حصة في الزحمة.');}
      else notes.push('التسجيل استقبل الوافدين بالاسم والاحتياج، فالتوزيع راح لمستحقيه.');}
    if(S.day%2===0&&bState('hq').level>0){applyReward({water:650,food:150});notes.push('وصلت إمدادات منسقة عن طريق مقر القيادة: مياه وحصص أكل.');}
    else if(S.day%2===0)notes.push('عدّت قافلة إمداد من غير ما تقف — مفيش مقر قيادة ينسق الاستلام والتسجيل.');
    S.history.push(snapshot(S.day));
    addLog('انتهى اليوم '+ar(S.day)+'.');
    saveCampPublic();
    var finished=!S.endless&&S.day>=S.maxDay;
    openPanel(panelHead(ic('moon'),'نهاية اليوم '+ar(S.day),'تقرير الليل بعد استهلاك المياه والأكل وفحص معايير اسفير.')+
      (notes.length?notes.map(function(n){
        if(n.indexOf('درس الليلة:')===0) return '<div class="safir-lesson"><div class="safir-fig">'+safirAvatar(58)+'<span class="nm">اسفير</span></div><div class="safir-bubble"><div class="who">درس الليلة</div>'+escG(n.replace('درس الليلة:','').trim())+'</div></div>';
        return '<p class="sub" style="margin-top:10px">'+escG(n)+'</p>';
      }).join(''):safirSay('ليلة هادية، والمعايير متحققة. المخيم بينام بأمان، كمّل كده يا قائد.',false))+
      '<button class="emp-btn" data-action="night-next">'+(finished?'النتيجة النهائية':'ابدأ اليوم اللي بعده')+'</button>','night');
    updateUI();
  }
  function renderResult(){
    S.phase='result'; S.weather='clear'; currentEvent=null;
    var avg=Math.round((S.ind.health+S.ind.morale+S.ind.safety+S.ind.privacy)/4);
    var stars=(avg>=75&&S.goodCount>=10)?3:(avg>=58&&S.goodCount>=8)?2:(avg>=42&&S.goodCount>=5)?1:0;
    var title=stars===3?'قائد مخيم من الطراز الأول':stars===2?'مخيم صمد بكرامة':stars===1?'نجاة بصعوبة':'المخيم محتاج قائد أهدى';
    campVoice(stars>=2?'win':'warn');
    var key='code7-camp-'+userId(), prev=0;
    try{prev=(JSON.parse(localStorage.getItem(key)||'{}').best)||0;}catch(e){}
    var gained=Math.max(0,avg-prev);
    try{localStorage.setItem(key,JSON.stringify({best:Math.max(prev,avg),stars:stars}));}catch(e){}
    if(gained>0&&typeof window.c7Award==='function'&&typeof P!=='undefined'&&P){try{window.c7Award(gained);}catch(e){}}
    saveCampPublic();
    var built=BUILDINGS.filter(function(b){return bState(b.id).level>0;}).length;
    openPanel('<div class="emp-stars">'+[0,1,2].map(function(i){return '<span class="'+(i<stars?'':'off')+'">★</span>';}).join('')+'</div>'+
      '<h3 style="text-align:center">'+title+'</h3><p style="text-align:center">أدرت «'+escG(S.campName)+'» وفيه '+ar(S.people)+' نازح لمدة '+ar(S.maxDay)+' أيام.<br>'+
      'رتبتك النهائية: '+rankOf().name+' · قرارات صح: '+ar(S.goodCount)+' من '+ar(S.decisions.length)+' · متوسط المؤشرات: '+ar(avg)+'%'+(gained?'<br>+'+ar(gained)+' نقطة':'')+'<br>'+
      'مبانٍ شغالة: '+ar(built)+' · ترقيات وبناء: '+ar(S.stats.built)+' · رحلات منطقة: '+ar(S.stats.expeditions)+'</p>'+
      '<p class="sub" style="text-align:center">السطر الذهبي: المخيم الناجح مش خيام كتير — تسجيل ومياه نظيفة وعزل وخصوصية من أول يوم.</p>'+
            (S.endless?'':'<button class="emp-btn gold" data-action="endless">كمّل في وضع مفتوح: أيام وأحداث جديدة</button>')+
      '<button class="emp-btn" data-action="again">العب تاني</button><button class="emp-btn dark" data-action="home">رجوع</button>','result');
    updateUI();
  }
  function renderIntro(){
    S=newGame(); S.history=[snapshot(1)]; selectedBuilding=null; placingId=null; movingId=null; demolishArm=null; currentEvent=null; camera={x:-42,y:115,zoom:0.5};
    renderCity(); startDay();
    openPanel(panelHead(ic('tent'),'أرض فاضية — و٤٠ أسرة وصلت','سيول ضربت المنطقة، والأرض قدامك فاضية تمامًا: مفيش مخيم جاهز ولا خيمة واحدة منصوبة. انت اللي هتبنيه من الصفر.')+
      '<p>مفيش ترتيب إجباري ومفيش حد هيقولك «ابني هنا»: <b>انت صاحب القرار</b>، ابنِ أي حاجة بأي ترتيب من زر <b>بناء</b>، ولو غلطت النتائج هتعلمك — مؤشرات بتنزل، ولجان بتبلغك، وتقرير كل ليلة بيقولك إيه اللي حصل وليه. التوجيه الوحيد هو <b>كتاب اسفير</b> في زر «الكتاب»: صفحة لكل مرحلة بمعايير الإيواء الحقيقية. الطقس والعدوى والوافدون الجدد واهتراء المباني والشائعات وسلاسل الإمداد كلها شغالة وبتتفاعل مع قراراتك. مواردك في الأول شحيحة ومش هتكفي كل حاجة: هتختار أولوياتك، وتنتج وتجمع وتبعت فرق للمنطقة، وتخزينك له سقف بيكبر بالمخزن والخزانات. كل مبنى له تكلفة مواد ووقت بناء وفريق من ٢ متطوع، وفريق بناء واحد بس في الأول.</p>'+
      '<p>عندك ٦ أيام و١٢ حدثًا بلمستين (معاينة ثم تأكيد)، وقواعد اسفير بتحكم السعة: <b>٣.٥م² للفرد · ١٥ لتر مياه · حمام لكل ٢٠ · عزل منفصل</b>. اسحب لتحريك الأرض، قرّب وبعّد، واختار المبنى من زر بناء وبعدين دوس على الأرض في المكان اللي تختاره.</p>'+'<p>سلم قيادتك: <b>مؤسس المخيم (أرض فاضية) ← قائد خيمة (٤ خيام) ← قائد وحدة (١٦) ← قائد بلوك (١٦×١٦) ← قائد قطاع (٤ بلوك) ← قائد مخيم</b>. كل مستوى سكن يضيف وحدة ١٦ أسرة بحماماتها ونقطة مياهها.</p>'+
      '<label style="display:block;margin-top:12px;font-weight:900">اسم مخيمك</label><input class="emp-input" id="campNameInput" maxlength="28" value="'+escG(S.campName)+'">'+
      '<label style="display:block;margin-top:10px;font-weight:900">لون أعلام المخيم</label><div class="emp-swatches">'+
      [['#e8112d','أحمر'],['#2787b8','أزرق'],['#2e8b57','أخضر'],['#e8a91c','ذهبي']].map(function(c){return '<button class="emp-swatch'+(S.flagColor===c[0]?' sel':'')+'" data-action="flag-color" data-color="'+c[0]+'" style="background:'+c[0]+'">'+c[1]+'</button>';}).join('')+'</div>'+
      '<button class="emp-btn" data-action="start-camp">ابدأ التأسيس من الأرض الفاضية</button>','intro');
  }
  function completeTimers(){
    var changed=false;
    BUILDINGS.forEach(function(b){
      var st=bState(b.id);
      if(st.constructUntil&&st.constructUntil<=nowMs()){
        st.level=st.targetLevel; st.constructUntil=0; S.stats.built++; changed=true;
        if(b.prod) st.collectReadyAt=nowMs()+18000;
        addLog('اكتمل '+(st.level===1?'بناء':'ترقية')+' '+b.name+' للمستوى '+ar(st.level)+'.');
        toast(b.name+' اكتمل — بقى مستوى '+ar(st.level));
        if((b.id==='housing'||b.id==='housing2')&&bState('toilets').level+bState('toilets2').level===0)
          setTimeout(function(){toast('الأسر سكنت ولسه مفيش حمامات — شوف العاقبة في تقرير الليلة، والشرح في كتاب اسفير');},3600);
        if((b.id==='toilets'||b.id==='toilets2')&&bState('water').level===0)
          setTimeout(function(){toast('حمامات من غير مياه — غسيل الإيدين واقف، والشرح في كتاب اسفير');},3600);
        if((b.id==='housing'||b.id==='housing2')&&rankIndex()>S.rankSeen){
          S.rankSeen=rankIndex(); var r=rankOf();
          addLog('ترقية قيادة: بقيت '+r.name+' ('+r.scope+').');
          setTimeout(function(){
            openPanel(panelHead(ic(r.icon),'ترقية: بقيت '+r.name,'نطاقك دلوقتي: '+r.scope)+
              '<p>'+escG(r.lesson)+'</p><p><b>مسؤوليات وخدمات مستواك:</b> '+escG(r.services)+'</p>'+
              '<p class="sub">السلم: قائد خيمة (٤ خيام) ← قائد وحدة (١٦) ← قائد بلوك (١٦×١٦) ← قائد قطاع (٤ بلوك) ← قائد مخيم.</p>'+
              '<button class="emp-btn" data-action="close-panel">أكمل القيادة</button>','rankup');
          },650);
        }
        playSnd('good');
        if(currentPanel&&currentPanel.type==='building'&&currentPanel.id===b.id) openBuilding(b.id);
        if(currentPanel&&currentPanel.type==='build') openBuildMenu();
      }
      if(collectReady(b)&&!st.notified){st.notified=true;changed=true;}
    });
    if(S.expedition&&S.expedition.endsAt<=nowMs()){
      var d=DESTINATIONS.filter(function(x){return x.id===S.expedition.id;})[0];
      var exStockFactor=S.expedition.stockFactor||1; S.expedition=null; S.stats.expeditions++; changed=true;
      if(d){var scaled={};Object.keys(d.reward).forEach(function(k){scaled[k]=Math.round(d.reward[k]*(exStockFactor||1));});applyReward(scaled); if(d.health)S.ind.health=clamp(S.ind.health+d.health,0,100);
        addLog('رجع فريق '+d.name+' بـ '+rewardText(scaled)+(exStockFactor<1?' — مخزون الوجهة كان ناقص فالعائد أقل.':'.'));
        toast('رجع فريق '+d.name+': '+rewardText(scaled)); playSnd('good');}
      if(currentPanel&&currentPanel.type==='world') openWorld();
    }
    if(changed){updateUI();saveCampPublic();}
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

  /* ================= CANVAS CITY (rich painted isometric) =================
     Modular camp layout (UNHCR Emergency Handbook / Sphere, IFRC Shelter Cluster):
     family 4-6 -> community 16 families (~80) around latrines+water point ->
     block 16 communities (~1,250) -> sector 4 blocks (~5,000) -> camp 4 sectors (<=20,000).
     45 m²/person site, 3.5 m² covered, 30 m firebreak every 300 m, >=2 m between
     shelters (ideally twice height), gradient 2-4%. Housing upgrades add a whole
     community with its own latrine mini-block + tap stand. */
  var TILE_W=92,TILE_H=46;
  function iso(gx,gy){ return [(gx-gy)*TILE_W/2,(gx+gy)*TILE_H/2]; }
  function project(cv,gx,gy){
    var p=iso(gx,gy), r=cv.getBoundingClientRect();
    return [r.width/2+camera.x+p[0]*camera.zoom, r.height*0.47+camera.y+(p[1]-230)*camera.zoom];
  }
  /* Painted-world hotspots in the generated 1280x794 camp plate. */
  var IMG_POS={
    hq:[535,302],housing:[205,405],water:[675,438],kitchen:[812,358],medical:[438,462],store:[882,208],
    housing2:[1118,500],toilets:[1052,288],toilets2:[1012,548],isolation:[1048,612],gate:[1082,398]
  };
  var IMG_SIZE={hq:190,housing:300,water:190,kitchen:190,medical:170,store:230,housing2:230,toilets:150,toilets2:150,isolation:190,gate:150};
  function photoReady(){return !!(imgDay.complete&&imgDay.naturalWidth);}
  function photoTransform(cv){
    var r=cv.getBoundingClientRect(), w=r.width,h=r.height;
    var base=Math.max(w/1280,h/794), scale=base*clamp(camera.zoom/.54,1,2.5);
    return {w:w,h:h,scale:scale,ox:w/2+camera.x-640*scale,oy:h*.52+camera.y-430*scale};
  }
  function imgPoint(cv,x,y){var t=photoTransform(cv);return [t.ox+x*t.scale,t.oy+y*t.scale,t.scale];}
  function projectBuilding(cv,b){
    var st=bState(b.id);
    if(!st||st.gx==null)return [-9999,-9999];
    return project(cv,st.gx,st.gy);
  }
  function unproject(cv,x,y){
    var r=cv.getBoundingClientRect();
    var isoX=(x-r.width/2-camera.x)/camera.zoom;
    var isoY=(y-r.height*.47-camera.y)/camera.zoom+230;
    var diff=isoX/(TILE_W/2), sum=isoY/(TILE_H/2);
    return {gx:(sum+diff)/2,gy:(sum-diff)/2};
  }
  /* deterministic texture scatter */
  var TEX=[];(function(){var s=1234567;function rnd(){s=(s*1103515245+12345)%2147483648;return s/2147483648;}
    for(var i=0;i<900;i++)TEX.push({x:-7+rnd()*26,y:-5+rnd()*24,r:.6+rnd()*2.2,k:rnd()});
  })();
  var clouds=[];for(var ci=0;ci<7;ci++)clouds.push({x:Math.random(),y:.04+Math.random()*.16,s:.6+Math.random()*.9,v:.00004+Math.random()*.00006});
  var birds=[];for(var bi=0;bi<9;bi++)birds.push({x:Math.random(),y:.08+Math.random()*.14,v:.00025+Math.random()*.0003,ph:Math.random()*6.28});
  var truck={t:0,dir:1};
  function seedActors(){
    walkers=[];smoke=[];rainDrops=[];confetti=[];
    var paths=[[5,1.5,2,2.5],[5,1.5,8,2],[4.5,3.5,7,3.5],[2,5.5,5,7],[7,4.5,8.5,6],[5.5,7.5,5,4],[1.8,6.5,4,7],[5,4.8,2,6.8],[5,4.8,8.6,6.8]];
    var cols=['#f2ead8','#4f7fc9','#e8b84b','#7fc94f','#c96a9b','#8a6fd6','#e07b39'];
    for(var i=0;i<34;i++) walkers.push({p:paths[i%paths.length],t:Math.random(),sp:.010+Math.random()*.016,dir:i%2?1:-1,
      c:i%5===0?'#d81b35':cols[i%cols.length],ph:Math.random()*6.28,kid:i%7===3,woman:i%4===1});
    /* v55 natural rain: continuous depth (mostly far/fine drops, few near),
       every drop carries its own speed/length/alpha jitter so no two
       streaks match and no regular striped pattern can form. */
    for(var j=0;j<300;j++){var z=Math.pow(Math.random(),1.55);
      rainDrops.push({x:Math.random()*1.12-.06,y:Math.random(),z:z,
        sp:.82+Math.random()*.36,ln:.78+Math.random()*.5,
        al:.72+Math.random()*.55,sl:.8+Math.random()*.45});}
    for(var k=0;k<110;k++) confetti.push({x:Math.random(),y:-Math.random()*.7,vy:.004+Math.random()*.006,vx:(Math.random()-.5)*.003,r:Math.random()*6.28,vr:(Math.random()-.5)*.2,c:['#e8112d','#e8b84b','#4db3dd','#7fc94f','#fff'][k%5]});
  }

  /* ===== v63 HEAVY CODE-DRAWN GRAPHICS =====
     Terrain is pre-rendered once per lighting state to an offscreen canvas
     (noise, contours, wadi stones, scrub) and blitted each frame; only
     actors, weather and light move. No generated images anywhere. */
  var GFX={night:false,sunset:false,weather:'clear',hour:10,ts:0};
  function hash2(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
  function noise2(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
    var u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    return hash2(xi,yi)*(1-u)*(1-v)+hash2(xi+1,yi)*u*(1-v)+hash2(xi,yi+1)*(1-u)*v+hash2(xi+1,yi+1)*u*v;}
  function fbm(x,y){return noise2(x,y)*.55+noise2(x*2.3,y*2.3)*.3+noise2(x*5.1,y*5.1)*.15;}
  var terrainCache={key:'',canvas:null};
  function terrainFor(night,sunset,rain){
    var key=(night?'n':sunset?'s':'d')+(rain?'r':'');
    if(terrainCache.key===key&&terrainCache.canvas)return terrainCache.canvas;
    var c=document.createElement('canvas');c.width=2400;c.height=1500;
    var x=c.getContext('2d');x.translate(1200,330);
    var pal=night?['#4a3f2a','#55482f','#3f3626','#5d5138']:sunset?['#d99a58','#e5aa63','#c98a4e','#eebd7d']:rain?['#b99a68','#c4a572','#ab8c5c','#cdb07e']:['#e3b96f','#ecc47c','#d9ab5f','#f2d18c'];
    for(var gy=-7;gy<20;gy++)for(var gx=-9;gx<21;gx++){
      for(var sy2=0;sy2<2;sy2++)for(var sx2=0;sx2<2;sx2++){
        var px2=gx+sx2*.5,py2=gy+sy2*.5;
        var n=fbm(px2*.55,py2*.55),m=fbm(px2*1.7+9,py2*1.7+9);
        var base=shade(pal[Math.min(3,Math.floor(n*4))],Math.round((m-.5)*12));
        diamond(x,px2,py2,.54,.54,base);
      }
      var mm=fbm(gx*1.7+9,gy*1.7+9);
      if(mm>.78){var q=iso(gx,gy);x.fillStyle=night?'rgba(70,95,55,.22)':'rgba(110,155,75,.18)';
        x.beginPath();x.ellipse(q[0],q[1],22+mm*16,9+mm*6,0,0,6.29);x.fill();}
    }
    /* soft tonal wash so no tile grid can read */
    for(var tw2=0;tw2<130;tw2++){var q6=iso(-8+hash2(tw2,101)*28,-6+hash2(tw2,103)*25);
      var rg2=x.createRadialGradient(q6[0],q6[1],0,q6[0],q6[1],70+hash2(tw2,107)*110);
      var warm=hash2(tw2,109)>.5;
      rg2.addColorStop(0,warm?'rgba(255,220,160,.13)':'rgba(160,110,60,.13)');rg2.addColorStop(1,'rgba(160,110,60,0)');
      x.fillStyle=rg2;x.save();x.translate(q6[0],q6[1]);x.scale(1,.45);x.translate(-q6[0],-q6[1]);
      x.beginPath();x.arc(q6[0],q6[1],70+hash2(tw2,107)*110,0,6.29);x.fill();x.restore();}
    /* contour lines following the slope */
    x.strokeStyle=night?'rgba(255,235,190,.10)':'rgba(122,82,37,.20)';x.lineWidth=1.6;
    for(var cl=0;cl<14;cl++){x.beginPath();
      for(var t=0;t<=40;t++){var gx2=-8+t*.75,gy2=cl*1.15-4+Math.sin(t*.5+cl)*.35+fbm(gx2*.4,cl)*.8;
        var q2=iso(gx2,gy2);t?x.lineTo(q2[0],q2[1]):x.moveTo(q2[0],q2[1]);}
      x.stroke();}
    /* southern wadi: carved bed, wet stones, banks */
    var wadi=[[0,8.15],[3,7.95],[6,7.8],[9,7.62],[11,7.49],[11,9.4],[0,9.4]];
    poly(x,wadi.map(function(q){return iso(q[0],q[1]);}),night?'rgba(52,78,105,.55)':rain?'rgba(84,140,180,.6)':'rgba(150,170,150,.4)');
    x.strokeStyle=night?'rgba(140,180,220,.35)':'rgba(255,250,230,.5)';x.lineWidth=3;x.beginPath();
    wadi.slice(0,5).forEach(function(q,i){var p2=iso(q[0],q[1]);i?x.lineTo(p2[0],p2[1]):x.moveTo(p2[0],p2[1]);});x.stroke();
    for(var wi=0;wi<260;wi++){var wx=hash2(wi,3)*11,wy=7.7+hash2(wi,7)*1.6,q3=iso(wx,wy);
      x.fillStyle='rgba(90,95,100,'+(.25+hash2(wi,11)*.4)+')';
      x.beginPath();x.ellipse(q3[0],q3[1],2+hash2(wi,13)*5,1.2+hash2(wi,17)*2.4,hash2(wi,19)*3,0,6.29);x.fill();}
    /* gravel, pebbles, scrub, dry grass — thousands of code-drawn marks */
    for(var i=0;i<5200;i++){
      var px=-8+hash2(i,21)*28,py=-6+hash2(i,23)*25,q4=iso(px,py),k=hash2(i,29);
      if(k<.5){x.fillStyle=night?'rgba(25,20,12,.5)':'rgba(140,95,45,'+(.18+hash2(i,31)*.3)+')';
        x.beginPath();x.arc(q4[0],q4[1],.7+hash2(i,37)*2.1,0,6.29);x.fill();}
      else if(k<.72){x.fillStyle=night?'rgba(210,190,150,.28)':'rgba(255,242,205,'+(.25+hash2(i,41)*.35)+')';
        x.beginPath();x.arc(q4[0],q4[1],.6+hash2(i,43)*1.6,0,6.29);x.fill();}
      else if(k<.9){x.strokeStyle=night?'rgba(80,115,65,.8)':'rgba(100,150,70,'+(.5+hash2(i,47)*.4)+')';x.lineWidth=1.5;
        x.beginPath();for(var b2=-2;b2<3;b2++){x.moveTo(q4[0],q4[1]);x.quadraticCurveTo(q4[0]+b2*2.4,q4[1]-6,q4[0]+b2*4,q4[1]-9-hash2(i+b2,53)*5);}x.stroke();}
      else{x.strokeStyle=night?'rgba(150,125,80,.7)':'rgba(190,155,90,.8)';x.lineWidth=1.3;
        x.beginPath();x.moveTo(q4[0]-5,q4[1]);x.quadraticCurveTo(q4[0],q4[1]-4,q4[0]+6,q4[1]-1);x.stroke();}
    }
    /* worn earth patches where feet would go */
    for(var wp=0;wp<46;wp++){var q5=iso(hash2(wp,59)*11,hash2(wp,61)*9);
      var rg=x.createRadialGradient(q5[0],q5[1],0,q5[0],q5[1],34+hash2(wp,67)*46);
      rg.addColorStop(0,night?'rgba(40,32,20,.34)':'rgba(170,125,70,.30)');rg.addColorStop(1,'rgba(170,125,70,0)');
      x.fillStyle=rg;x.save();x.translate(q5[0],q5[1]);x.scale(1,.42);x.translate(-q5[0],-q5[1]);
      x.beginPath();x.arc(q5[0],q5[1],34+hash2(wp,67)*46,0,6.29);x.fill();x.restore();}
    terrainCache={key:key,canvas:c};return c;
  }
  function longShadow(ctx,gx,gy,rx,ry){
    var p=iso(gx,gy),f=clamp((GFX.hour-6)/13,0,1);
    var dx=GFX.night?rx*.25:(f-.5)*rx*2.4,dy=ry*.55;
    ctx.save();ctx.translate(p[0]+dx,p[1]+dy);ctx.rotate(GFX.night?.15:(f-.5)*.5);ctx.scale(1,ry/rx);
    var g=ctx.createRadialGradient(0,0,0,0,0,rx);
    g.addColorStop(0,'rgba(52,30,8,'+(GFX.night?.3:.4)+')');g.addColorStop(.65,'rgba(52,30,8,.18)');g.addColorStop(1,'rgba(52,30,8,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,6.29);ctx.fill();ctx.restore();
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
  function shade(hex,amt){
    var n=parseInt(hex.slice(1),16),r=clamp((n>>16)+amt,0,255),g=clamp((n>>8&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
    return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }
  function grad(ctx,x0,y0,x1,y1,c0,c1){var g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,c0);g.addColorStop(1,c1);return g;}
  function softShadow(ctx,gx,gy,rx,ry,alpha){
    if(rx>30){longShadow(ctx,gx,gy,rx,ry);return;}
    var p=iso(gx,gy);ctx.save();ctx.translate(p[0]+rx*.35,p[1]+ry*.5);ctx.scale(1,ry/rx);
    var g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'rgba(60,35,10,'+(alpha||.34)+')');g.addColorStop(1,'rgba(60,35,10,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,6.29);ctx.fill();ctx.restore();
  }
  function isoBox(ctx,gx,gy,w,d,h,left,right,top){
    var a=iso(gx-w/2,gy-d/2),b=iso(gx+w/2,gy-d/2),c=iso(gx+w/2,gy+d/2),e=iso(gx-w/2,gy+d/2);
    var a2=[a[0],a[1]-h],b2=[b[0],b[1]-h],c2=[c[0],c[1]-h],e2=[e[0],e[1]-h];
    poly(ctx,[e,c,c2,e2],grad(ctx,e[0],e2[1],c[0],c[1],shade(left,16),shade(left,-20)),'rgba(80,50,20,.35)',1.5);
    poly(ctx,[b,c,c2,b2],grad(ctx,b[0],b2[1],c[0],c[1],shade(right,20),shade(right,-12)),'rgba(80,50,20,.35)',1.5);
    poly(ctx,[a2,b2,c2,e2],grad(ctx,a2[0],a2[1],c2[0],c2[1],shade(top,24),shade(top,-14)),'rgba(80,50,20,.3)',1.5);
    /* ambient occlusion at the foot + sunlit corner + plaster speckle */
    ctx.fillStyle='rgba(60,38,14,.28)';
    poly(ctx,[e,c,[c[0],c[1]-h*.14],[e[0],e[1]-h*.14]],'rgba(60,38,14,.28)');
    poly(ctx,[b,c,[c[0],c[1]-h*.14],[b[0],b[1]-h*.14]],'rgba(60,38,14,.20)');
    ctx.strokeStyle='rgba(255,246,220,.55)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(c[0],c[1]);ctx.lineTo(c2[0],c2[1]);ctx.stroke();
    ctx.fillStyle='rgba(90,60,25,.20)';
    for(var sp=0;sp<14;sp++){var sf=hash2(gx*10+sp,gy*10),sf2=hash2(gy*10+sp,gx*10);
      ctx.fillRect(e[0]+(c[0]-e[0])*sf,e[1]+(c[1]-e[1])*sf-h*sf2,1.8,1.8);}
    /* wall texture lines */
    ctx.strokeStyle='rgba(90,60,25,.16)';ctx.lineWidth=1;
    for(var i=1;i<4;i++){var f=i/4;
      ctx.beginPath();ctx.moveTo(e[0],e[1]-h*f);ctx.lineTo(c[0],c[1]-h*f);ctx.stroke();
      ctx.beginPath();ctx.moveTo(b[0],b[1]-h*f);ctx.lineTo(c[0],c[1]-h*f);ctx.stroke();}
    return {a:a,b:b,c:c,e:e,a2:a2,b2:b2,c2:c2,e2:e2};
  }
  function roof(ctx,gx,gy,w,d,h,rh,color){
    var a=iso(gx-w/2,gy-d/2),b=iso(gx+w/2,gy-d/2),c=iso(gx+w/2,gy+d/2),e=iso(gx-w/2,gy+d/2);
    var r1=iso(gx-w/2,gy),r2=iso(gx+w/2,gy);
    r1[1]-=h+rh;r2[1]-=h+rh;
    [a,b,c,e].forEach(function(p){p[1]-=h;});
    poly(ctx,[e,c,r2,r1],grad(ctx,r1[0],r1[1],c[0],c[1],shade(color,26),shade(color,-16)),'rgba(80,40,15,.45)',1.5);
    poly(ctx,[b,c,r2],grad(ctx,r2[0],r2[1],c[0],c[1],shade(color,-4),shade(color,-34)),'rgba(80,40,15,.45)',1.5);
    poly(ctx,[a,e,r1],shade(color,16),'rgba(80,40,15,.35)',1.5);
    /* roof tiles */
    ctx.strokeStyle='rgba(70,30,10,.28)';ctx.lineWidth=1.2;
    for(var i=1;i<5;i++){var f=i/5;
      ctx.beginPath();ctx.moveTo(e[0]+(r1[0]-e[0])*f,e[1]+(r1[1]-e[1])*f);ctx.lineTo(c[0]+(r2[0]-c[0])*f,c[1]+(r2[1]-c[1])*f);ctx.stroke();}
    ctx.strokeStyle='rgba(70,30,10,.22)';ctx.lineWidth=1.1;
    for(var sh2=1;sh2<9;sh2++){var f2=sh2/9;
      ctx.beginPath();ctx.moveTo(e[0]+(c[0]-e[0])*f2,e[1]+(c[1]-e[1])*f2);
      ctx.lineTo(r1[0]+(r2[0]-r1[0])*f2,r1[1]+(r2[1]-r1[1])*f2);ctx.stroke();}
    ctx.strokeStyle='rgba(255,230,190,.5)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(e[0],e[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();
    ctx.strokeStyle=shade(color,-40);ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(r1[0],r1[1]);ctx.lineTo(r2[0],r2[1]);ctx.stroke();
  }
  function crescent(ctx,x,y,r,color,bg){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,6.29);ctx.fill();
    ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x+r*.42,y-r*.12,r*.82,0,6.29);ctx.fill();
  }
  function flag(ctx,gx,gy,h,scale){
    var p=iso(gx,gy);ctx.strokeStyle='#6e4c12';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],p[1]-h);ctx.stroke();
    ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(p[0],p[1]-h-2,3.2*scale,0,6.29);ctx.fill();
    var wave=Math.sin(Date.now()/260+gx*2)*3.4*scale, wave2=Math.sin(Date.now()/260+gx*2+1.1)*4.4*scale;
    ctx.beginPath();ctx.moveTo(p[0],p[1]-h);
    ctx.quadraticCurveTo(p[0]+18*scale,p[1]-h+2*scale+wave,p[0]+36*scale,p[1]-h+6*scale+wave2);
    ctx.lineTo(p[0]+36*scale,p[1]-h+24*scale+wave2);
    ctx.quadraticCurveTo(p[0]+18*scale,p[1]-h+20*scale+wave,p[0],p[1]-h+19*scale);
    ctx.closePath();ctx.fillStyle=grad(ctx,p[0],p[1]-h,p[0]+36*scale,p[1]-h+24*scale,'#ffffff','#e8e2d2');ctx.fill();
    ctx.strokeStyle='#c9a24b';ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle=(S&&S.flagColor)||'#e8112d';ctx.fillRect(p[0]+2*scale,p[1]-h+18*scale+wave*.5,33*scale,4*scale);
    crescent(ctx,p[0]+16*scale,p[1]-h+11*scale+wave*.6,7.4*scale,'#e8112d','#f7f2e4');
  }
  function window_(ctx,x,y,w,h,night){
    ctx.fillStyle=night?'#ffd76a':'#9fd3e8';ctx.fillRect(x-w/2,y-h/2,w,h);
    ctx.strokeStyle='rgba(80,50,20,.6)';ctx.lineWidth=1.4;ctx.strokeRect(x-w/2,y-h/2,w,h);
    ctx.beginPath();ctx.moveTo(x,y-h/2);ctx.lineTo(x,y+h/2);ctx.stroke();
    if(night){var g=ctx.createRadialGradient(x,y,0,x,y,w*2.2);g.addColorStop(0,'rgba(255,200,90,.5)');g.addColorStop(1,'rgba(255,200,90,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,w*2.2,0,6.29);ctx.fill();}
  }
  function door(ctx,x,y,w,h,color){
    ctx.fillStyle=color||'#6e4c12';ctx.beginPath();ctx.moveTo(x-w/2,y);ctx.lineTo(x-w/2,y-h+w/2);ctx.quadraticCurveTo(x,y-h-w/2,x+w/2,y-h+w/2);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(50,30,8,.6)';ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(x+w/4,y-h/2,2,0,6.29);ctx.fill();
  }
  function tent(ctx,gx,gy,s,color,night){
    softShadow(ctx,gx,gy,46*s,17*s,.3);
    var l=iso(gx-.52*s,gy+.38*s),r=iso(gx+.52*s,gy+.38*s),back=iso(gx,gy-.48*s),front=iso(gx,gy+.42*s);
    var ridgeB=[back[0],back[1]-50*s],ridgeF=[front[0],front[1]-50*s];
    poly(ctx,[l,back,ridgeB,ridgeF],grad(ctx,ridgeB[0],ridgeB[1],l[0],l[1],shade(color,22),shade(color,-8)),'rgba(90,60,25,.35)',1.5);
    poly(ctx,[r,back,ridgeB,ridgeF],grad(ctx,ridgeB[0],ridgeB[1],r[0],r[1],shade(color,4),shade(color,-26)),'rgba(90,60,25,.35)',1.5);
    poly(ctx,[l,front,ridgeF],shade(color,-24),'rgba(90,60,25,.4)',1.5);
    poly(ctx,[r,front,ridgeF],grad(ctx,ridgeF[0],ridgeF[1],r[0],r[1],shade(color,12),shade(color,-14)),'rgba(90,60,25,.4)',1.5);
    /* seams + guy ropes + pegs */
    ctx.strokeStyle='rgba(90,60,25,.4)';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(ridgeB[0],ridgeB[1]);ctx.lineTo(ridgeF[0],ridgeF[1]);ctx.stroke();
    [[l,-16],[r,16]].forEach(function(o){ctx.beginPath();ctx.moveTo(o[0][0],o[0][1]-16*s);ctx.lineTo(o[0][0]+o[1]*s,o[0][1]+6*s);ctx.stroke();});
    var d=iso(gx,gy+.43*s);
    poly(ctx,[[d[0]-12*s,d[1]],[d[0]+12*s,d[1]],[d[0],d[1]-36*s]],night?'#7a5a20':'#4a3410');
    if(night){ctx.fillStyle='rgba(255,205,100,.85)';ctx.beginPath();ctx.moveTo(d[0]-5*s,d[1]);ctx.lineTo(d[0]+5*s,d[1]);ctx.lineTo(d[0],d[1]-22*s);ctx.closePath();ctx.fill();}
    /* canvas stripes, flap, pegs, lantern glow */
    ctx.strokeStyle='rgba(120,90,50,.30)';ctx.lineWidth=1.2;
    for(var ts2=1;ts2<4;ts2++){var tf=ts2/4;
      ctx.beginPath();ctx.moveTo(l[0]+(front[0]-l[0])*tf,l[1]+(front[1]-l[1])*tf);
      ctx.lineTo(ridgeB[0]+(ridgeF[0]-ridgeB[0])*tf,ridgeB[1]+(ridgeF[1]-ridgeB[1])*tf);ctx.stroke();
      ctx.beginPath();ctx.moveTo(r[0]+(front[0]-r[0])*tf,r[1]+(front[1]-r[1])*tf);
      ctx.lineTo(ridgeB[0]+(ridgeF[0]-ridgeB[0])*tf,ridgeB[1]+(ridgeF[1]-ridgeB[1])*tf);ctx.stroke();}
    ctx.fillStyle=shade(color,-34);
    poly(ctx,[[d[0]+2*s,d[1]],[d[0]+17*s,d[1]-3*s],[d[0]+3*s,d[1]-34*s]],shade(color,-34),'rgba(90,60,25,.4)',1.2);
    ctx.strokeStyle='#6e4c12';ctx.lineWidth=2.2*s;
    [[l,-20],[r,20]].forEach(function(o){ctx.beginPath();ctx.moveTo(o[0][0]+o[1]*s,o[0][1]+7*s);ctx.lineTo(o[0][0]+o[1]*s,o[0][1]+13*s);ctx.stroke();});
    if(night){var lg3=ctx.createRadialGradient(d[0],d[1]-14*s,0,d[0],d[1]-14*s,44*s);
      lg3.addColorStop(0,'rgba(255,205,100,.5)');lg3.addColorStop(1,'rgba(255,205,100,0)');
      ctx.fillStyle=lg3;ctx.beginPath();ctx.arc(d[0],d[1]-14*s,44*s,0,6.29);ctx.fill();}
    crescent(ctx,front[0]+16*s,front[1]-30*s,5.4*s,'#e8112d',shade(color,2));
  }
  function cylinder(ctx,gx,gy,r,h,color){
    softShadow(ctx,gx,gy,r*1.25,r*.5,.3);
    var p=iso(gx,gy);
    ctx.fillStyle=grad(ctx,p[0]-r,0,p[0]+r,0,shade(color,-34),shade(color,26));ctx.fillRect(p[0]-r,p[1]-h,r*2,h);
    ctx.fillStyle=shade(color,-18);ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*.34,0,0,Math.PI);ctx.fill();
    ctx.fillStyle=grad(ctx,p[0]-r,p[1]-h-r*.34,p[0]+r,p[1]-h+r*.34,shade(color,42),shade(color,2));
    ctx.beginPath();ctx.ellipse(p[0],p[1]-h,r,r*.34,0,0,6.29);ctx.fill();
    ctx.strokeStyle='rgba(25,65,85,.55)';ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='rgba(25,65,85,.35)';ctx.lineWidth=1.4;
    [.33,.66].forEach(function(f){ctx.beginPath();ctx.ellipse(p[0],p[1]-h*f,r,r*.34,0,0,Math.PI);ctx.stroke();});
    ctx.fillStyle='rgba(255,255,255,.42)';ctx.fillRect(p[0]-r*.58,p[1]-h+6,r*.26,h-12);
    ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(p[0]-r*.72,p[1]-h*.58,r*1.44,r*.5);
    crescent(ctx,p[0],p[1]-h*.58+r*.25,r*.2,'#e8112d','#ffffff');
  }
  function palm(ctx,gx,gy,s,ts){
    softShadow(ctx,gx,gy,30*s,11*s,.26);
    var p=iso(gx,gy),sway=Math.sin((ts||0)/900+gx)*2.2*s;
    ctx.strokeStyle='#7a5225';ctx.lineWidth=6*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo(p[0]+9*s,p[1]-36*s,p[0]+16*s+sway,p[1]-62*s);ctx.stroke();
    ctx.strokeStyle='rgba(60,38,15,.5)';ctx.lineWidth=1.6;
    for(var r=1;r<5;r++){ctx.beginPath();ctx.moveTo(p[0]+r*3.4*s,p[1]-r*13*s);ctx.lineTo(p[0]+r*3.4*s+6*s,p[1]-r*13*s+3*s);ctx.stroke();}
    var tx=p[0]+16*s+sway,ty=p[1]-62*s;
    for(var i=0;i<9;i++){var a=-2.9+i*.42;
      ctx.strokeStyle=i%2?'#357a30':'#47963e';ctx.lineWidth=4.4*s;
      ctx.beginPath();ctx.moveTo(tx,ty);
      ctx.quadraticCurveTo(tx+Math.cos(a)*32*s,ty+Math.sin(a)*20*s-14*s,tx+Math.cos(a)*50*s,ty+Math.sin(a)*30*s+10*s);ctx.stroke();
      ctx.lineWidth=1.6;ctx.strokeStyle='rgba(53,122,48,.7)';
      for(var f=1;f<4;f++){var fx=tx+Math.cos(a)*50*s*f/4,fy=ty+(Math.sin(a)*30*s+10*s)*f/4-8*s;
        ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+5*s,fy+9*s);ctx.stroke();}}
    ctx.fillStyle='#c96a2e';[[-5,4],[4,6],[0,9]].forEach(function(o){ctx.beginPath();ctx.arc(tx+o[0]*s,ty+o[1]*s,3.6*s,0,6.29);ctx.fill();});
  }
  function rock(ctx,gx,gy,s){
    softShadow(ctx,gx,gy,26*s,10*s,.28);
    var p=iso(gx,gy);
    poly(ctx,[[p[0]-24*s,p[1]],[p[0]-10*s,p[1]-20*s],[p[0]+8*s,p[1]-26*s],[p[0]+24*s,p[1]]],grad(ctx,p[0],p[1]-26*s,p[0],p[1],'#b3a28a','#7d6f5c'),'rgba(70,58,42,.5)',1.5);
    poly(ctx,[[p[0]-10*s,p[1]-20*s],[p[0]+8*s,p[1]-26*s],[p[0]+4*s,p[1]-6*s],[p[0]-8*s,p[1]-4*s]],'rgba(255,244,220,.35)');
    poly(ctx,[[p[0]+14*s,p[1]],[p[0]+22*s,p[1]-12*s],[p[0]+34*s,p[1]]],'#8d7d68','rgba(70,58,42,.45)',1.2);
  }
  function crate(ctx,gx,gy,s,color){
    isoBox(ctx,gx,gy,.34*s,.32*s,26*s,shade(color,-18),color,shade(color,20));
    var p=iso(gx,gy+.17*s);ctx.strokeStyle='rgba(80,50,20,.55)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(p[0]-13*s,p[1]-24*s);ctx.lineTo(p[0]+13*s,p[1]-2*s);ctx.moveTo(p[0]+13*s,p[1]-24*s);ctx.lineTo(p[0]-13*s,p[1]-2*s);ctx.stroke();
  }
  function barrel(ctx,gx,gy,s,color){
    var p=iso(gx,gy);
    ctx.fillStyle=grad(ctx,p[0]-11*s,0,p[0]+11*s,0,shade(color,-30),shade(color,24));
    ctx.fillRect(p[0]-11*s,p[1]-26*s,22*s,26*s);
    ctx.fillStyle=shade(color,34);ctx.beginPath();ctx.ellipse(p[0],p[1]-26*s,11*s,4*s,0,0,6.29);ctx.fill();
    ctx.strokeStyle='rgba(40,40,40,.4)';ctx.lineWidth=1.6;
    [.35,.7].forEach(function(f){ctx.beginPath();ctx.ellipse(p[0],p[1]-26*s*f,11*s,4*s,0,0,Math.PI);ctx.stroke();});
  }
  function lamp(ctx,gx,gy,s,night){
    var p=iso(gx,gy);
    ctx.strokeStyle='#4a3a20';ctx.lineWidth=3.4*s;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],p[1]-66*s);ctx.stroke();
    if(night){var g=ctx.createRadialGradient(p[0],p[1]-70*s,0,p[0],p[1]-70*s,74*s);
      g.addColorStop(0,'rgba(255,214,120,.75)');g.addColorStop(1,'rgba(255,214,120,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(p[0],p[1]-70*s,74*s,0,6.29);ctx.fill();
      ctx.fillStyle='rgba(255,214,120,.22)';ctx.beginPath();ctx.ellipse(p[0],p[1]+4,52*s,17*s,0,0,6.29);ctx.fill();}
    ctx.fillStyle=night?'#ffe9a8':'#d8e2e8';ctx.beginPath();ctx.arc(p[0],p[1]-70*s,8.4*s,0,6.29);ctx.fill();
    ctx.strokeStyle='#8a6424';ctx.lineWidth=2;ctx.stroke();
  }
  function pickup(ctx,gx,gy,s,flip){
    softShadow(ctx,gx,gy,58*s,20*s,.32);
    var f=flip?-1:1;
    isoBox(ctx,gx-.20*s*f,gy,.86*s,.52*s,26*s,'#cfd6dd','#f4f6f8','#ffffff');
    isoBox(ctx,gx+.40*s*f,gy,.44*s,.50*s,37*s,'#bcc6cf','#eef2f5','#ffffff');
    var p=iso(gx+.40*s*f,gy);
    ctx.fillStyle=grad(ctx,p[0]-10*s,p[1]-34*s,p[0]+10*s,p[1]-18*s,'#bfe6f5','#5d9dbd');
    ctx.fillRect(p[0]-10*s,p[1]-34*s,20*s,15*s);
    ctx.strokeStyle='rgba(60,80,95,.6)';ctx.lineWidth=1.4;ctx.strokeRect(p[0]-10*s,p[1]-34*s,20*s,15*s);
    var side=iso(gx-.20*s*f,gy+.27*s);
    crescent(ctx,side[0],side[1]-14*s,9*s,'#e8112d','#f4f6f8');
    ctx.fillStyle='#e8112d';ctx.fillRect(side[0]-26*s,side[1]-7*s,52*s,4*s);
    /* crates in bed */
    crate(ctx,gx-.42*s*f,gy-.05*s,.62*s,'#c98d4b');crate(ctx,gx-.12*s*f,gy-.08*s,.55*s,'#b98245');
    if(GFX.night){var hp=iso(gx+.66*s*f,gy+.2*s);
      var hg=ctx.createLinearGradient(hp[0],hp[1]-16*s,hp[0]+f*90*s,hp[1]+8*s);
      hg.addColorStop(0,'rgba(255,232,165,.6)');hg.addColorStop(1,'rgba(255,232,165,0)');
      ctx.fillStyle=hg;ctx.beginPath();ctx.moveTo(hp[0],hp[1]-20*s);
      ctx.lineTo(hp[0]+f*96*s,hp[1]-6*s);ctx.lineTo(hp[0]+f*96*s,hp[1]+16*s);ctx.closePath();ctx.fill();}
    [[-.45,.31],[.45,.31]].forEach(function(o){var w=iso(gx+o[0]*s*f,gy+o[1]*s);
      ctx.fillStyle='#1c1c1e';ctx.beginPath();ctx.arc(w[0],w[1],9.5*s,0,6.29);ctx.fill();
      ctx.fillStyle='#c8ccd2';ctx.beginPath();ctx.arc(w[0],w[1],4.2*s,0,6.29);ctx.fill();
      ctx.fillStyle='#555';ctx.beginPath();ctx.arc(w[0],w[1],1.8*s,0,6.29);ctx.fill();});
  }
  function signPost(ctx,gx,gy,text,s){
    var p=iso(gx,gy);
    ctx.strokeStyle='#6e4c12';ctx.lineWidth=3.4*s;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],p[1]-40*s);ctx.stroke();
    ctx.font='900 '+(13*s)+'px Almarai,sans-serif';ctx.textAlign='center';
    var tw=ctx.measureText(text).width+16*s;
    ctx.fillStyle=grad(ctx,p[0],p[1]-58*s,p[0],p[1]-36*s,'#fff7df','#ecd9a8');
    ctx.beginPath();ctx.roundRect?ctx.roundRect(p[0]-tw/2,p[1]-59*s,tw,23*s,7*s):ctx.rect(p[0]-tw/2,p[1]-59*s,tw,23*s);ctx.fill();
    ctx.strokeStyle='#8a6424';ctx.lineWidth=1.8;ctx.stroke();
    ctx.fillStyle='#7a0a1c';ctx.fillText(text,p[0],p[1]-42*s);
  }
  /* one community = 16 families around shared latrine + tap stand (drawn cluster) */
  function community(ctx,cx,cy,s,label,night,ts,frac){
    diamond(ctx,cx,cy,1.72*s,1.34*s,'rgba(255,240,200,.34)','rgba(138,100,36,.5)');
    var cols=['#f4ead2','#dfe9ef','#f7e8d2','#e9f0e2'];
    var offs=[[-.62,-.34],[-.2,-.44],[.24,-.44],[.64,-.32],[-.66,.08],[.68,.1],[-.6,.5],[-.16,.58],[.3,.58],[.66,.48]];
    var tentN=frac==null?offs.length:Math.max(0,Math.ceil(frac*offs.length));
    offs.slice(0,tentN).forEach(function(o,i){tent(ctx,cx+o[0]*s,cy+o[1]*s,.6*s,cols[i%4],night);});
    if(frac!=null&&frac<.55)return;
    /* shared tap stand + queue */
    var tp=iso(cx,cy+.02*s);
    ctx.strokeStyle='#5d7d99';ctx.lineWidth=4*s;ctx.beginPath();ctx.moveTo(tp[0],tp[1]);ctx.lineTo(tp[0],tp[1]-30*s);ctx.lineTo(tp[0]+12*s,tp[1]-30*s);ctx.stroke();
    ctx.fillStyle='#4db3dd';ctx.beginPath();ctx.arc(tp[0]+12*s,tp[1]-24*s,3.4*s,0,6.29);ctx.fill();
    barrel(ctx,cx-.24*s,cy+.16*s,.72*s,'#3d9bc4');barrel(ctx,cx+.3*s,cy+.2*s,.62*s,'#57b7d9');
    /* shared latrine mini-block (separate, lit) */
    isoBox(ctx,cx+.52*s,cy-.02*s,.3*s,.34*s,40*s,'#4d8f6a','#69b985','#2f6b4a');
    lamp(ctx,cx-.44*s,cy-.08*s,.72*s,night);
    if(frac==null||frac>=.9)signPost(ctx,cx-.72*s,cy+.62*s,label,.66*s);
  }

  /* A building under construction from empty land: foundation, scaffold frame
     rising with progress, and for housing the tents themselves going up one
     by one. The finished structure never shows before completion. */
  function drawConstructionSite(ctx,b,ts,night){
    var st=bState(b.id);
    var prog=clamp(1-(st.constructUntil-nowMs())/(st.constructTotal*1000),0,1);
    var scale=b.size/1.5, BGX=bState(b.id).gx, BGY=bState(b.id).gy, cp=iso(BGX,BGY);
    diamond(ctx,BGX,BGY,b.size*1.16,b.size*.96,'rgba(226,204,160,.85)','rgba(138,100,36,.7)');
    if(b.id==='housing'||b.id==='housing2'){
      var blockName=b.id==='housing'?'بلوك أ':'بلوك ب';
      community(ctx,BGX,BGY,.86*scale,blockName+' · وحدة ١',night,ts,prog);
    } else if(b.id==='water'){
      cylinder(ctx,BGX-.42*scale,BGY,36*scale,Math.max(8,72*scale*prog),'#3d9bc4');
      if(prog>.45)cylinder(ctx,BGX+.46*scale,BGY+.14*scale,30*scale,Math.max(8,58*scale*(prog-.45)/.55),'#57b7d9');
    } else if(b.id==='toilets'||b.id==='toilets2'){
      var cabins=Math.ceil(prog*6);
      for(var t2=0;t2<cabins;t2++){
        var gx=BGX-.78*scale+(t2%5)*.39*scale, gy=BGY-.2*scale+Math.floor(t2/5)*.52*scale;
        isoBox(ctx,gx,gy,.32*scale,.36*scale,52*scale,t2%2?'#47855f':'#4d8f6a',t2%2?'#5da878':'#69b985','#2f6b4a');
      }
    } else {
      /* foundation slab + walls rising with progress */
      isoBox(ctx,BGX,BGY,1.24*scale,.96*scale,Math.max(7,54*scale*prog),'#d8c9a8','#f2e5c4','#c9b183');
    }
    /* scaffold frame + crane arm + workers */
    var w=b.size*58, topY=cp[1]-(34+66*prog)*scale;
    ctx.strokeStyle='rgba(122,82,37,.95)';ctx.lineWidth=3.2;
    [-w,w].forEach(function(dx){
      ctx.beginPath();ctx.moveTo(cp[0]+dx,cp[1]+18);ctx.lineTo(cp[0]+dx*.72,topY);ctx.stroke();
      ctx.beginPath();ctx.moveTo(cp[0]+dx,cp[1]+18);ctx.lineTo(cp[0]+dx*.15,cp[1]-30*scale);ctx.stroke();
    });
    ctx.beginPath();ctx.moveTo(cp[0]-w*.72,topY);ctx.lineTo(cp[0]+w*1.02,topY-9*scale);ctx.stroke();
    var hookY=topY+34*scale+Math.sin(ts/550)*5;
    ctx.beginPath();ctx.moveTo(cp[0]+w*.5,topY-5*scale);ctx.lineTo(cp[0]+w*.5,hookY);ctx.stroke();
    crate(ctx,BGX+.52,BGY-.42,.8*scale,'#c98d4b');
    crate(ctx,BGX-.62*scale,BGY+.58*scale,.75*scale,'#b98245');
    barrel(ctx,BGX+.68*scale,BGY+.5*scale,.8*scale,'#8a97a5');
    [.18,-.34].forEach(function(off,wi){
      var wp=iso(BGX+off,BGY+.78),bob=Math.abs(Math.sin(ts/180+wi*2))*2;
      ctx.fillStyle='rgba(60,35,10,.3)';ctx.beginPath();ctx.ellipse(wp[0],wp[1]+2,8,3,0,0,6.29);ctx.fill();
      ctx.strokeStyle='#3a3f4a';ctx.lineWidth=3.6;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(wp[0]-2,wp[1]-11-bob);ctx.lineTo(wp[0]-5,wp[1]);ctx.moveTo(wp[0]+2,wp[1]-11-bob);ctx.lineTo(wp[0]+5,wp[1]);ctx.stroke();
      ctx.fillStyle=wi?'#e8a91c':'#d81b35';ctx.fillRect(wp[0]-6,wp[1]-26-bob,12,16);
      ctx.fillStyle='#d9a878';ctx.beginPath();ctx.arc(wp[0],wp[1]-31-bob,5.6,0,6.29);ctx.fill();
      ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(wp[0],wp[1]-33-bob,6,Math.PI,6.29);ctx.fill();
    });
  }
  function drawBuilding(ctx,b,ts,night){
    var st=bState(b.id), lvl=st.level, constructing=st.constructUntil>nowMs();
    if(st.gx==null)return; var BGX=st.gx,BGY=st.gy;
    var scale=(0.92+Math.max(1,lvl)*0.08)*b.size/1.5;
    diamond(ctx,BGX,BGY,b.size*1.34,b.size*1.12,lvl?'rgba(248,226,172,.66)':'rgba(255,245,210,.4)','rgba(138,100,36,.55)');
    if(selectedBuilding===b.id){
      var sp=iso(BGX,BGY);ctx.strokeStyle='#ffd76a';ctx.lineWidth=4/camera.zoom;
      ctx.beginPath();ctx.ellipse(sp[0],sp[1]+8,b.size*62,b.size*27,0,0,6.29);ctx.stroke();
      ctx.strokeStyle='rgba(255,215,106,.45)';ctx.lineWidth=9/camera.zoom;
      ctx.beginPath();ctx.ellipse(sp[0],sp[1]+8,b.size*66,b.size*29,0,0,6.29);ctx.stroke();
    }
    if(!lvl&&!constructing)return;
    if(!lvl&&constructing){ drawConstructionSite(ctx,b,ts,night); return; }
    var L=Math.max(1,lvl);
    if(b.id==='hq'){
      softShadow(ctx,BGX,BGY,86*scale,30*scale,.34);
      isoBox(ctx,BGX,BGY,1.4*scale,1.08*scale,62*scale,'#e2d2ae','#fff6df','#c94f4f');
      roof(ctx,BGX,BGY,1.54*scale,1.2*scale,62*scale,32*scale,'#b83a3a');
      var fp=iso(BGX,BGY+.55*scale);
      door(ctx,fp[0],fp[1],26*scale,44*scale,'#7a3b2e');
      window_(ctx,fp[0]-38*scale,fp[1]-34*scale,20*scale,22*scale,night);
      window_(ctx,fp[0]+38*scale,fp[1]-34*scale,20*scale,22*scale,night);
      /* sign board with crescent */
      ctx.fillStyle='#fff';ctx.fillRect(fp[0]-34*scale,fp[1]-66*scale,68*scale,17*scale);
      ctx.strokeStyle='#c9a24b';ctx.lineWidth=1.6;ctx.strokeRect(fp[0]-34*scale,fp[1]-66*scale,68*scale,17*scale);
      crescent(ctx,fp[0],fp[1]-57.5*scale,6.4*scale,'#e8112d','#ffffff');
      flag(ctx,BGX,BGY-.12*scale,122*scale,scale);
      isoBox(ctx,BGX+.78*scale,BGY+.38*scale,.46*scale,.42*scale,36*scale,'#d8c9a8','#f2e5c4','#8a6424');
      /* solar panel */
      var sol=iso(BGX-.5*scale,BGY+.62*scale);
      poly(ctx,[[sol[0]-24*scale,sol[1]-6*scale],[sol[0]+2*scale,sol[1]-20*scale],[sol[0]+26*scale,sol[1]-8*scale],[sol[0],sol[1]+6*scale]],grad(ctx,sol[0],sol[1]-20*scale,sol[0],sol[1]+6*scale,'#3d6fb8','#1e3f6e'),'rgba(20,40,70,.6)',1.5);
      if(L>=2){isoBox(ctx,BGX-.78*scale,BGY+.34*scale,.44*scale,.42*scale,46*scale,'#d8c9a8','#fff0cf','#b83a3a');
        var wp2=iso(BGX-.78*scale,BGY+.56*scale);window_(ctx,wp2[0],wp2[1]-26*scale,16*scale,18*scale,night);}
      if(L>=3){flag(ctx,BGX-.6*scale,BGY+.5*scale,82*scale,scale*.78);flag(ctx,BGX+.64*scale,BGY+.54*scale,82*scale,scale*.78);}
      lamp(ctx,BGX+.62*scale,BGY+.72*scale,.85*scale,night);
    } else if(b.id==='housing'||b.id==='housing2'){
      /* block = communities; each level adds one full community with services */
      var blockName=b.id==='housing'?'بلوك أ':'بلوك ب';
      var comms=constructing?st.targetLevel:L; /* each level = one community of 16 families */
      var spots=comms===1?[[0,0]]:comms===2?[[-.52,-.18],[.52,.22]]:comms===3?[[-.58,-.3],[.56,-.22],[0,.46]]:[[-.58,-.34],[.56,-.3],[-.54,.42],[.58,.46]];
      var cs=comms<=2?.86:.68;
      var progH=constructing?clamp(1-(st.constructUntil-nowMs())/(st.constructTotal*1000),0,1):1;
      spots.forEach(function(o,i){
        var isNew=constructing&&i===spots.length-1;
        community(ctx,BGX+o[0]*scale,BGY+o[1]*scale,cs*scale,blockName+' · وحدة '+ar(i+1),night,ts,isNew?progH:null);
      });
      flag(ctx,BGX+.86*scale,BGY-.62*scale,80*scale,scale*.82);
      /* laundry line */
      var a=iso(BGX-.85*scale,BGY+.78*scale),bb=iso(BGX+.85*scale,BGY+.78*scale);
      ctx.strokeStyle='#7a5a1e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a[0],a[1]-36*scale);ctx.quadraticCurveTo((a[0]+bb[0])/2,(a[1]+bb[1])/2-28*scale,bb[0],bb[1]-36*scale);ctx.stroke();
      ['#e8112d','#4db3dd','#ffffff','#e8b84b','#7fc94f'].forEach(function(c,j){
        var f=(j+1)/6,x=a[0]+(bb[0]-a[0])*f,y=a[1]+(bb[1]-a[1])*f-34*scale+Math.sin(f*3.14)*6*scale;
        ctx.fillStyle=c;ctx.fillRect(x-6*scale,y,12*scale,15*scale);});
    } else if(b.id==='water'){
      cylinder(ctx,BGX-.42*scale,BGY,36*scale,72*scale,'#3d9bc4');
      cylinder(ctx,BGX+.46*scale,BGY+.14*scale,30*scale,58*scale,'#57b7d9');
      if(L>=2)cylinder(ctx,BGX+.04*scale,BGY-.52*scale,32*scale,84*scale,'#2f87b3');
      if(L>=3)cylinder(ctx,BGX+.8*scale,BGY-.38*scale,26*scale,68*scale,'#6fc7e8');
      /* pipes + tap stand row */
      ctx.strokeStyle='#5d7d99';ctx.lineWidth=5*scale;ctx.lineCap='round';
      var p1=iso(BGX-.42*scale,BGY+.3*scale),p2=iso(BGX+.5*scale,BGY+.62*scale);
      ctx.beginPath();ctx.moveTo(p1[0],p1[1]-8*scale);ctx.lineTo(p2[0],p2[1]-8*scale);ctx.stroke();
      for(var ti=0;ti<3+L;ti++){
        var tp=iso(BGX-.5*scale+ti*.34*scale,BGY+.68*scale);
        ctx.strokeStyle='#7a97ad';ctx.lineWidth=3.4*scale;
        ctx.beginPath();ctx.moveTo(tp[0],tp[1]);ctx.lineTo(tp[0],tp[1]-24*scale);ctx.lineTo(tp[0]+9*scale,tp[1]-24*scale);ctx.stroke();
        ctx.fillStyle='rgba(110,200,240,.85)';ctx.beginPath();ctx.arc(tp[0]+9*scale,tp[1]-15*scale,2.8*scale,0,6.29);ctx.fill();
        barrel(ctx,BGX-.5*scale+ti*.34*scale+.14*scale,BGY+.8*scale,.55*scale,'#3d9bc4');
      }
      lamp(ctx,BGX-.78*scale,BGY+.5*scale,.8*scale,night);
    } else if(b.id==='kitchen'){
      softShadow(ctx,BGX,BGY,82*scale,29*scale,.34);
      isoBox(ctx,BGX,BGY,1.3*scale,.98*scale,54*scale,'#dfbd8a','#fff0cf','#d97b36');
      roof(ctx,BGX,BGY,1.44*scale,1.1*scale,54*scale,27*scale,'#c96a2e');
      isoBox(ctx,BGX+.48*scale,BGY-.28*scale,.24*scale,.24*scale,90*scale,'#8a6a55','#a8846a','#5e4212');
      var kp=iso(BGX,BGY+.5*scale);
      door(ctx,kp[0]-30*scale,kp[1],22*scale,38*scale,'#7a4a20');
      window_(ctx,kp[0]+26*scale,kp[1]-32*scale,30*scale,20*scale,night);
      /* serving counter + pots + tables */
      isoBox(ctx,BGX+.1*scale,BGY+.72*scale,.9*scale,.3*scale,20*scale,'#b98245','#d8a960','#8a5a2b');
      for(var k=0;k<2+L;k++)cylinder(ctx,BGX-.62*scale+k*.4*scale,BGY+.62*scale,16*scale,20*scale,'#8a929c');
      crate(ctx,BGX+.72*scale,BGY+.55*scale,.8*scale,'#c98d4b');barrel(ctx,BGX-.8*scale,BGY+.3*scale,.9*scale,'#c96a2e');
      if(Math.random()<.55)smoke.push({gx:BGX+.48*scale,gy:BGY-.28*scale,y:0,r:8,a:.32});
      lamp(ctx,BGX-.72*scale,BGY+.72*scale,.8*scale,night);
    } else if(b.id==='medical'){
      softShadow(ctx,BGX,BGY,80*scale,28*scale,.34);
      isoBox(ctx,BGX,BGY,1.3*scale,.98*scale,60*scale,'#dde5ea','#ffffff','#dfe8ec');
      roof(ctx,BGX,BGY,1.44*scale,1.1*scale,60*scale,26*scale,'#e8112d');
      var mp=iso(BGX,BGY+.5*scale);
      door(ctx,mp[0]-28*scale,mp[1],24*scale,42*scale,'#5d7d99');
      window_(ctx,mp[0]+30*scale,mp[1]-36*scale,22*scale,22*scale,night);
      ctx.fillStyle='#fff';ctx.fillRect(mp[0]-26*scale,mp[1]-72*scale,52*scale,20*scale);
      ctx.strokeStyle='#c9a24b';ctx.lineWidth=1.6;ctx.strokeRect(mp[0]-26*scale,mp[1]-72*scale,52*scale,20*scale);
      crescent(ctx,mp[0],mp[1]-62*scale,7.4*scale,'#e8112d','#ffffff');
      /* ramp + stretcher */
      var rp=iso(BGX-.28*scale,BGY+.78*scale);
      poly(ctx,[[rp[0]-20*scale,rp[1]],[rp[0]+20*scale,rp[1]],[rp[0]+12*scale,rp[1]-12*scale],[rp[0]-12*scale,rp[1]-12*scale]],'#c8ccd2','rgba(90,90,90,.5)',1.2);
      if(L>=2){isoBox(ctx,BGX+.8*scale,BGY+.28*scale,.48*scale,.46*scale,42*scale,'#e8edf0','#ffffff','#e8112d');
        var mp2=iso(BGX+.8*scale,BGY+.52*scale);window_(ctx,mp2[0],mp2[1]-24*scale,16*scale,17*scale,night);}
      if(L>=3)flag(ctx,BGX-.66*scale,BGY-.44*scale,96*scale,scale*.82);
      lamp(ctx,BGX+.66*scale,BGY+.74*scale,.85*scale,night);
    } else if(b.id==='store'){
      softShadow(ctx,BGX,BGY,86*scale,30*scale,.34);
      isoBox(ctx,BGX,BGY,1.42*scale,1.04*scale,58*scale,'#aeb8c2','#e8edf0','#7a8794');
      roof(ctx,BGX,BGY,1.56*scale,1.16*scale,58*scale,28*scale,'#5e7182');
      var stp=iso(BGX,BGY+.53*scale);
      /* roller door */
      ctx.fillStyle=grad(ctx,stp[0],stp[1]-46*scale,stp[0],stp[1],'#9fb0be','#6e7f8f');
      ctx.fillRect(stp[0]-30*scale,stp[1]-46*scale,60*scale,46*scale);
      ctx.strokeStyle='rgba(50,65,80,.55)';ctx.lineWidth=1.4;
      for(var rl=1;rl<6;rl++){ctx.beginPath();ctx.moveTo(stp[0]-30*scale,stp[1]-46*scale+rl*7.6*scale);ctx.lineTo(stp[0]+30*scale,stp[1]-46*scale+rl*7.6*scale);ctx.stroke();}
      crescent(ctx,stp[0]+44*scale,stp[1]-34*scale,9*scale,'#e8112d','#e8edf0');
      for(var s2=0;s2<3+L*2;s2++)crate(ctx,BGX-.78*scale+(s2%4)*.4*scale,BGY+.66*scale+Math.floor(s2/4)*.3*scale,.85*scale,s2%2?'#c98d4b':'#b98245');
      barrel(ctx,BGX+.86*scale,BGY+.3*scale,.95*scale,'#4d8f6a');barrel(ctx,BGX+.62*scale,BGY+.52*scale,.85*scale,'#3d9bc4');
      pickup(ctx,BGX+.42*scale,BGY+.92*scale,.78*scale,false);
    } else if(b.id==='toilets'||b.id==='toilets2'){
      var cabins=4+L*2;
      for(var t2=0;t2<cabins;t2++){
        var gx=BGX-.78*scale+(t2%5)*.39*scale, gy=BGY-.2*scale+Math.floor(t2/5)*.52*scale;
        softShadow(ctx,gx,gy,24*scale,9*scale,.26);
        isoBox(ctx,gx,gy,.32*scale,.36*scale,52*scale,t2%2?'#47855f':'#4d8f6a',t2%2?'#5da878':'#69b985','#2f6b4a');
        var dp=iso(gx,gy+.19*scale);
        ctx.fillStyle='#24573c';ctx.fillRect(dp[0]-8*scale,dp[1]-42*scale,16*scale,42*scale);
        ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(dp[0]+4*scale,dp[1]-21*scale,2*scale,0,6.29);ctx.fill();
        ctx.fillStyle='#fff';ctx.font='900 '+(11*scale)+'px Almarai,sans-serif';ctx.textAlign='center';
        ctx.fillText(t2%2?'♀':'♂',dp[0],dp[1]-46*scale);
      }
      /* wash basins row */
      for(var wi=0;wi<3;wi++){var wp3=iso(BGX-.5*scale+wi*.42*scale,BGY+.66*scale);
        ctx.fillStyle='#e8edf0';ctx.beginPath();ctx.ellipse(wp3[0],wp3[1]-16*scale,15*scale,6*scale,0,0,6.29);ctx.fill();
        ctx.strokeStyle='#8a97a5';ctx.lineWidth=1.6;ctx.stroke();
        ctx.fillStyle='#8a97a5';ctx.fillRect(wp3[0]-3*scale,wp3[1]-16*scale,6*scale,16*scale);}
      lamp(ctx,BGX+.86*scale,BGY+.5*scale,.9*scale,night);
      lamp(ctx,BGX-.92*scale,BGY+.42*scale,.8*scale,night);
    } else if(b.id==='isolation'){
      ctx.save();ctx.setLineDash([8,6]);diamond(ctx,BGX,BGY,1.78*scale,1.36*scale,'rgba(155,91,179,.12)','#7a3b8f');ctx.restore();
      tent(ctx,BGX-.42*scale,BGY-.05*scale,.84*scale,'#f2e8f5',night);
      tent(ctx,BGX+.5*scale,BGY+.2*scale,.78*scale,'#e5d5ef',night);
      if(L>=2)tent(ctx,BGX+.02*scale,BGY-.55*scale,.72*scale,'#ffffff',night);
      if(L>=3)tent(ctx,BGX-.66*scale,BGY+.5*scale,.66*scale,'#efe2f7',night);
      isoBox(ctx,BGX+.8*scale,BGY+.6*scale,.32*scale,.32*scale,46*scale,'#7a3b8f','#9b5bb3','#5e2b70');
      var ip=iso(BGX+.8*scale,BGY+.77*scale);ctx.fillStyle='#fff';ctx.font='900 '+(12*scale)+'px Almarai,sans-serif';ctx.textAlign='center';ctx.fillText('♀♂',ip[0],ip[1]-34*scale);
      signPost(ctx,BGX-.86*scale,BGY+.66*scale,'عزل',.85*scale);
      flag(ctx,BGX-.8*scale,BGY-.56*scale,76*scale,scale*.74);
      lamp(ctx,BGX+.3*scale,BGY+.82*scale,.8*scale,night);
    } else if(b.id==='gate'){
      var left=iso(BGX-.78*scale,BGY),right=iso(BGX+.78*scale,BGY);
      softShadow(ctx,BGX,BGY,92*scale,30*scale,.32);
      isoBox(ctx,BGX-.78*scale,BGY,.38*scale,.44*scale,80*scale,'#bfa67e','#e8d5aa','#8a6424');
      isoBox(ctx,BGX+.78*scale,BGY,.38*scale,.44*scale,80*scale,'#bfa67e','#e8d5aa','#8a6424');
      roof(ctx,BGX-.78*scale,BGY,.46*scale,.52*scale,80*scale,18*scale,'#b83a3a');
      roof(ctx,BGX+.78*scale,BGY,.46*scale,.52*scale,80*scale,18*scale,'#b83a3a');
      var lw=iso(BGX-.78*scale,BGY+.23*scale),rw=iso(BGX+.78*scale,BGY+.23*scale);
      window_(ctx,lw[0],lw[1]-52*scale,17*scale,20*scale,night);
      window_(ctx,rw[0],rw[1]-52*scale,17*scale,20*scale,night);
      ctx.strokeStyle='#8a6424';ctx.lineWidth=12*scale;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(left[0],left[1]-80*scale);ctx.quadraticCurveTo((left[0]+right[0])/2,(left[1]+right[1])/2-116*scale,right[0],right[1]-80*scale);ctx.stroke();
      /* arch sign */
      var midX=(left[0]+right[0])/2,midY=(left[1]+right[1])/2-104*scale;
      ctx.font='900 '+(15*scale)+'px Almarai,sans-serif';ctx.textAlign='center';
      var tw2=ctx.measureText('مخيم الهلال الأحمر').width+22*scale;
      ctx.fillStyle=grad(ctx,midX,midY-14*scale,midX,midY+14*scale,'#ffffff','#f0e6cf');
      ctx.beginPath();ctx.roundRect?ctx.roundRect(midX-tw2/2,midY-14*scale,tw2,28*scale,9*scale):ctx.rect(midX-tw2/2,midY-14*scale,tw2,28*scale);ctx.fill();
      ctx.strokeStyle='#c9a24b';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#7a0a1c';ctx.fillText('مخيم الهلال الأحمر',midX,midY+5*scale);
      crescent(ctx,midX-tw2/2+15*scale,midY,8*scale,'#e8112d','#ffffff');
      /* barrier */
      ctx.strokeStyle='#e8112d';ctx.lineWidth=8*scale;
      ctx.beginPath();ctx.moveTo(left[0]+10*scale,left[1]-26*scale);ctx.lineTo(right[0]-10*scale,right[1]-40*scale);ctx.stroke();
      ctx.strokeStyle='#fff';ctx.lineWidth=8*scale;ctx.setLineDash([16*scale,16*scale]);
      ctx.beginPath();ctx.moveTo(left[0]+10*scale,left[1]-26*scale);ctx.lineTo(right[0]-10*scale,right[1]-40*scale);ctx.stroke();ctx.setLineDash([]);
      pickup(ctx,BGX+.2*scale,BGY+.82*scale,.82*scale,false);
      if(L>=2){flag(ctx,BGX-.78*scale,BGY,118*scale,scale*.82);flag(ctx,BGX+.78*scale,BGY,118*scale,scale*.82);}
      lamp(ctx,BGX-1.05*scale,BGY+.6*scale,.85*scale,night);
      lamp(ctx,BGX+1.08*scale,BGY+.6*scale,.85*scale,night);
    }
    if(constructing){
      var cp=iso(BGX,BGY), w=b.size*64;
      ctx.strokeStyle='rgba(122,82,37,.95)';ctx.lineWidth=3.4;
      [-w,w].forEach(function(dx){ctx.beginPath();ctx.moveTo(cp[0]+dx,cp[1]+20);ctx.lineTo(cp[0]+dx*.7,cp[1]-100*scale);ctx.stroke();
        ctx.beginPath();ctx.moveTo(cp[0]+dx,cp[1]+20);ctx.lineTo(cp[0]+dx*.2,cp[1]-52*scale);ctx.stroke();});
      ctx.beginPath();ctx.moveTo(cp[0]-w*.7,cp[1]-100*scale);ctx.lineTo(cp[0]+w*.95,cp[1]-112*scale);ctx.stroke();
      var hookY=cp[1]-70*scale+Math.sin(Date.now()/600)*7;
      ctx.beginPath();ctx.moveTo(cp[0]+w*.45,cp[1]-106*scale);ctx.lineTo(cp[0]+w*.45,hookY);ctx.stroke();
      crate(ctx,BGX+.5,BGY-.4,.9,'#c98d4b');
      /* workers */
      [.2,-.3].forEach(function(off,wi){var wp4=iso(BGX+off,BGY+.75);
        ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(wp4[0],wp4[1]-27,6,0,6.29);ctx.fill();
        ctx.fillStyle='#d81b35';ctx.fillRect(wp4[0]-6,wp4[1]-21,12,15);
        ctx.strokeStyle='#3a3a3a';ctx.lineWidth=3.4;ctx.beginPath();
        ctx.moveTo(wp4[0]-3,wp4[1]-6);ctx.lineTo(wp4[0]-5,wp4[1]);ctx.moveTo(wp4[0]+3,wp4[1]-6);ctx.lineTo(wp4[0]+5,wp4[1]);ctx.stroke();});
    }
  }
  function drawFence(ctx,night){
    var lvl=bState('gate').level;
    if(!lvl)return; /* no fence on empty land before the gate is built */
    var expand=(lvl-1)*.4;
    var min=-.2-expand,max=11.2+expand,minY=-.2-expand,maxY=9.2+expand;
    var corners=[iso(min,minY),iso(max,minY),iso(max,maxY),iso(min,maxY)];
    corners.forEach(function(p,i){
      var q=corners[(i+1)%4];
      ctx.strokeStyle='rgba(150,150,155,.55)';ctx.lineWidth=1.4;
      for(var m=0;m<3;m++){ctx.beginPath();ctx.moveTo(p[0],p[1]-14-m*11);ctx.lineTo(q[0],q[1]-14-m*11);ctx.stroke();}
      ctx.strokeStyle='rgba(110,76,34,.92)';ctx.lineWidth=3.2;
      ctx.beginPath();ctx.moveTo(p[0],p[1]-38);ctx.lineTo(q[0],q[1]-38);ctx.stroke();
      var steps=20;
      for(var s=0;s<=steps;s++){
        if(i===2&&s>=9&&s<=11)continue;
        var x=p[0]+(q[0]-p[0])*s/steps,y=p[1]+(q[1]-p[1])*s/steps;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-44);ctx.stroke();
      }
    });
  }
  /* ===== v67 camp people: heavy code-drawn articulated figures =====
     Metric proportions (adult ~1.7m, child ~1.15m, bigger child head),
     jointed arms/legs with a logical walk cycle, simple convincing faces,
     hijab/abaya, reflective crescent vests, contact shadows. Density and
     behaviour follow displaced count, time of day and weather. Cap ~46
     visible figures so a weak phone keeps its frame rate. Stylised
     realism by code — not photoreal. */
  var SKINS=['#e8b58a','#d9a878','#c98d5a','#a96f3f','#8a5527'];
  var GARMENTS=['#f2ead8','#4f7fc9','#e8b84b','#7fc94f','#c96a9b','#8a6fd6','#e07b39','#3f8f7a','#b5524a'];
  function drawFigure(ctx,x,y,s,o,ts){
    var kid=o.kid, H=(kid?34:46)*s;               /* figure height px */
    var moving=o.moving&&!o.seated;
    var rain=S&&S.weather==='rain';
    var freq=rain?95:150;
    var ph=ts/freq+o.ph;
    var bob=moving?Math.abs(Math.sin(ph))*2.6*s:(o.seated?Math.sin(ts/420+o.ph)*.8*s:Math.sin(ts/900+o.ph)*.7*s);
    var swing=moving?Math.sin(ph):0;
    var dir=o.dir||1;
    /* contact shadow, stretched by sun hour */
    var hour=S?S.visualHour:10, shDx=(clamp((hour-6)/13,0,1)-.5)*16*s;
    ctx.fillStyle='rgba(45,28,10,.34)';
    ctx.beginPath();ctx.ellipse(x+shDx*.4,y+2.5*s,(o.seated?13:9.5)*s,3.4*s,0,0,6.29);ctx.fill();
    var hipY=y-H*.46-bob, shY=y-H*.78-bob, headR=(kid?H*.17:H*.135), headY=shY-headR*.92;
    var skin=o.skin||SKINS[0], cloth=o.c;
    ctx.lineCap='round';ctx.lineJoin='round';
    /* legs: thigh + shin + shoe, knees bend with the stride */
    function leg(side,phase){
      var sw=moving?Math.sin(ph+phase):0;
      var footX=x+side*3.4*s+sw*7.5*s, footY=y-(moving?Math.max(0,Math.cos(ph+phase))*3.4*s:0);
      var kneeX=x+side*3.8*s+sw*3.6*s+dir*1.6*s, kneeY=(hipY+footY)/2+1*s;
      if(o.seated){footX=x+side*11*s;footY=y-1*s;kneeX=x+side*6*s;kneeY=y-H*.2;}
      ctx.strokeStyle=o.woman?shade(cloth,-34):'#343a45';ctx.lineWidth=(kid?3.4:4.2)*s;
      ctx.beginPath();ctx.moveTo(x+side*3*s,hipY);ctx.lineTo(kneeX,kneeY);ctx.lineTo(footX,footY-1.5*s);ctx.stroke();
      ctx.fillStyle='#2a2118';ctx.beginPath();ctx.ellipse(footX+dir*2*s,footY-.6*s,3.6*s,1.7*s,0,0,6.29);ctx.fill();
    }
    if(!o.woman||o.seated){leg(-1,0);leg(1,Math.PI);}
    /* torso garment: abaya trapezoid for women, shirt for men/kids */
    var tw=(kid?8.5:10.5)*s;
    ctx.fillStyle=cloth;ctx.beginPath();
    if(o.woman&&!o.seated){
      ctx.moveTo(x-tw*.72,shY);ctx.lineTo(x+tw*.72,shY);
      ctx.lineTo(x+tw*1.06,y-3*s);ctx.quadraticCurveTo(x,y+1.5*s,x-tw*1.06,y-3*s);ctx.closePath();
    }else{
      ctx.moveTo(x-tw*.78,shY);ctx.lineTo(x+tw*.78,shY);
      ctx.lineTo(x+tw*.66,hipY+3*s);ctx.lineTo(x-tw*.66,hipY+3*s);ctx.closePath();
    }
    ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.16)';ctx.fillRect(x-tw*.78,shY,tw*.34,(hipY-shY)+3*s);
    ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(x+tw*.44,shY,tw*.34,(hipY-shY)+3*s);
    /* reflective crescent vest for volunteers */
    if(o.vest){
      ctx.fillStyle='#d81b35';ctx.beginPath();
      ctx.moveTo(x-tw*.8,shY+1*s);ctx.lineTo(x+tw*.8,shY+1*s);ctx.lineTo(x+tw*.68,hipY+3*s);ctx.lineTo(x-tw*.68,hipY+3*s);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.85)';
      ctx.fillRect(x-tw*.76,shY+H*.16,tw*1.52,2.4*s);ctx.fillRect(x-tw*.7,hipY-1*s,tw*1.4,2.4*s);
      crescent(ctx,x,shY+H*.1,4.6*s,'#ffffff','#d81b35');
    }
    /* arms: upper + forearm + hand; carrying pose holds the prop */
    function arm(side,phase){
      var sw=moving?Math.sin(ph+phase):Math.sin(ts/900+o.ph+phase)*.12;
      var sx=x+side*tw*.74, sy=shY+2.5*s;
      var ex=sx+side*3.4*s-sw*3*s, ey=sy+H*.2;
      var hx=ex+side*1.4*s-sw*4.6*s, hy=ey+H*.19;
      if(o.prop&&side===dir){ex=sx+side*4.6*s;ey=sy+H*.22;hx=ex+side*2*s;hy=ey+H*.2;}
      if(o.seated){ex=sx+side*4*s;ey=sy+H*.24;hx=x+side*5*s;hy=y-H*.16;}
      ctx.strokeStyle=shade(cloth,-16);ctx.lineWidth=(kid?3.2:4)*s;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.fillStyle=skin;ctx.beginPath();ctx.arc(hx,hy,2.3*s,0,6.29);ctx.fill();
      return [hx,hy];
    }
    arm(-1,Math.PI);
    var hand=arm(1,0);
    /* head + face */
    ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x,headY,headR,0,6.29);ctx.fill();
    ctx.fillStyle='rgba(0,0,0,.1)';ctx.beginPath();ctx.arc(x+headR*.45,headY,headR*.62,-1.1,1.1);ctx.fill();
    var eyeY=headY-headR*.08, eyeDx=headR*.38;
    ctx.fillStyle='#241a10';
    ctx.beginPath();ctx.arc(x-eyeDx,eyeY,headR*.09,0,6.29);ctx.arc(x+eyeDx,eyeY,headR*.09,0,6.29);ctx.fill();
    ctx.strokeStyle='rgba(36,26,16,.8)';ctx.lineWidth=Math.max(.8,1.1*s);
    ctx.beginPath();
    ctx.moveTo(x-eyeDx-headR*.16,eyeY-headR*.3);ctx.lineTo(x-eyeDx+headR*.16,eyeY-headR*.34);
    ctx.moveTo(x+eyeDx-headR*.16,eyeY-headR*.34);ctx.lineTo(x+eyeDx+headR*.16,eyeY-headR*.3);ctx.stroke();
    ctx.strokeStyle='rgba(120,72,40,.75)';
    ctx.beginPath();ctx.moveTo(x,eyeY+headR*.1);ctx.lineTo(x-headR*.08,eyeY+headR*.34);ctx.stroke();
    ctx.strokeStyle='rgba(110,52,34,.85)';
    ctx.beginPath();ctx.arc(x,headY+headR*.42,headR*.3,.25,Math.PI-.25);ctx.stroke();
    if(o.woman){
      /* hijab draped over head and shoulders, face framed */
      ctx.fillStyle=o.hijab||shade(cloth,-22);
      ctx.beginPath();ctx.arc(x,headY-headR*.16,headR*1.24,Math.PI*.92,Math.PI*2.08);ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x-headR*1.24,headY-headR*.1);ctx.lineTo(x-headR*1.05,shY+H*.14);
      ctx.quadraticCurveTo(x,shY+H*.2,x+headR*1.05,shY+H*.14);
      ctx.lineTo(x+headR*1.24,headY-headR*.1);
      ctx.quadraticCurveTo(x,headY+headR*1.05,x-headR*1.24,headY-headR*.1);ctx.closePath();ctx.fill();
      ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(x,headY,headR*.8,headR*.92,0,0,6.29);ctx.fill();
      ctx.fillStyle='#241a10';
      ctx.beginPath();ctx.arc(x-eyeDx*.85,eyeY,headR*.09,0,6.29);ctx.arc(x+eyeDx*.85,eyeY,headR*.09,0,6.29);ctx.fill();
      ctx.strokeStyle='rgba(110,52,34,.85)';ctx.lineWidth=Math.max(.8,1.1*s);
      ctx.beginPath();ctx.arc(x,headY+headR*.42,headR*.28,.25,Math.PI-.25);ctx.stroke();
    }else if(o.cap){
      ctx.fillStyle=o.cap;ctx.beginPath();ctx.arc(x,headY-headR*.28,headR*1.02,Math.PI,6.29);ctx.fill();
      ctx.fillRect(x-headR*.2,headY-headR*.42,headR*1.5,headR*.2);
    }else{
      ctx.fillStyle=o.hair||'#2e2118';
      ctx.beginPath();ctx.arc(x,headY-headR*.3,headR*.98,Math.PI*.98,Math.PI*2.02);ctx.fill();
      if(o.beard){ctx.beginPath();ctx.arc(x,headY+headR*.34,headR*.78,.15,Math.PI-.15);ctx.fill();
        ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(x,headY+headR*.3,headR*.42,headR*.3,0,0,6.29);ctx.fill();}
    }
    /* props: jerrycan / bag / ball */
    if(o.prop==='jerrycan'){
      var jx=hand[0]+dir*4*s,jy=hand[1]+2*s;
      ctx.fillStyle='#2f87b3';ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(jx-5.5*s,jy,11*s,14*s,2.5*s);else ctx.rect(jx-5.5*s,jy,11*s,14*s);
      ctx.fill();ctx.fillStyle='#9fd3e8';ctx.fillRect(jx-5.5*s,jy,11*s,3.4*s);
      ctx.strokeStyle='#1d5a78';ctx.lineWidth=1.6*s;ctx.beginPath();
      ctx.moveTo(jx-3.5*s,jy);ctx.lineTo(jx-3.5*s,jy-3.4*s);ctx.lineTo(jx+3.5*s,jy-3.4*s);ctx.lineTo(jx+3.5*s,jy);ctx.stroke();
    }else if(o.prop==='bag'){
      ctx.fillStyle='#c9a24b';ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(hand[0]-6*s,hand[1]+1*s,12*s,13*s,3*s);else ctx.rect(hand[0]-6*s,hand[1]+1*s,12*s,13*s);
      ctx.fill();ctx.strokeStyle='#8a6424';ctx.lineWidth=1.6*s;ctx.strokeRect(hand[0]-6*s,hand[1]+5*s,12*s,2*s);
    }else if(o.prop==='ball'){
      var by=y-6*s-Math.abs(Math.sin(ts/210+o.ph))*15*s;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+dir*15*s,by,6.4*s,0,6.29);ctx.fill();
      ctx.strokeStyle='#e8112d';ctx.lineWidth=1.7*s;ctx.stroke();
      ctx.beginPath();ctx.arc(x+dir*15*s,by,6.4*s,.4,2.2);ctx.stroke();
    }
  }
  function person(ctx,p,ts){
    var gx=p.p[0]+(p.p[2]-p.p[0])*p.t,gy=p.p[1]+(p.p[3]-p.p[1])*p.t,q=iso(gx,gy);
    var vest=p.c==='#d81b35';
    drawFigure(ctx,q[0],q[1],p.kid?.78:.92,{
      c:vest?'#f2ead8':p.c,skin:SKINS[Math.floor(p.ph*3)%SKINS.length],
      woman:p.woman,kid:p.kid,vest:vest,ph:p.ph,moving:true,
      dir:(p.p[2]-p.p[0])*(p.dir||1)>=0?1:-1,
      hijab:p.woman?GARMENTS[Math.floor(p.ph*5)%GARMENTS.length]:null,
      cap:!p.woman&&Math.floor(p.ph*7)%4===0?'#8f0d22':null,
      beard:!p.woman&&!p.kid&&Math.floor(p.ph*11)%3===0,
      prop:p.prop||null},ts);
  }
  /* living camp life around placed buildings: water/distribution queues
     with metre spacing, seated family groups, children playing, a block
     meeting, jerrycan carriers. Density scales with displaced count;
     night thins out, rain sends people hurrying for cover. */
  function campLife(ctx,ts,night){
    if(!S)return;
    var rain=S.weather==='rain';
    var density=clamp(.35+S.people/420,.35,1.15)*(night?.38:1)*(rain?.45:1);
    var budget=Math.round(40*density), used=0;
    function fig(gx,gy,s,o){ if(used>=budget)return; used++; var q=iso(gx,gy); drawFigure(ctx,q[0],q[1],s,o,ts); }
    function base(i){return {c:GARMENTS[i%GARMENTS.length],skin:SKINS[i%SKINS.length],ph:i*1.37,woman:i%3===1,kid:false,
      hijab:GARMENTS[(i+3)%GARMENTS.length],beard:i%4===2,cap:i%5===3?'#8f0d22':null};}
    function queue(id,n,prop){
      if(!placed(id)||bState(id).level===0)return;
      var st=bState(id),m=Math.max(2,Math.round(n*density));
      for(var i=0;i<m;i++){var o=base(i+id.length);o.moving=false;o.prop=i%2?prop:null;o.dir=-1;
        fig(st.gx+.9+i*.34,st.gy+.75+i*.3,.88,o);}
    }
    queue('water',7,'jerrycan');
    queue('kitchen',6,'bag');
    /* seated family groups on mats near housing */
    ['housing','housing2'].forEach(function(id,hi){
      if(!placed(id)||bState(id).level===0)return;
      var st=bState(id),groups=Math.max(1,Math.round(2*density));
      for(var g=0;g<groups;g++){
        var mx=st.gx-1.15+g*2.1,my=st.gy+1.25;
        var mq=iso(mx,my);
        ctx.fillStyle=g%2?'rgba(178,52,58,.75)':'rgba(63,120,150,.75)';
        ctx.beginPath();ctx.ellipse(mq[0],mq[1]+3,34,11,0,0,6.29);ctx.fill();
        ctx.strokeStyle='rgba(255,240,200,.5)';ctx.lineWidth=1.4;ctx.stroke();
        for(var i=0;i<4;i++){var o=base(i+g*4+hi*7);o.seated=true;o.kid=i===3;o.dir=i%2?1:-1;
          fig(mx+(i-1.5)*.42,my+(i%2)*.3-.12,o.kid?.72:.86,o);}
      }
      /* children playing in a loose circle, one with a ball */
      if(!night&&!rain){
        var kids=Math.max(2,Math.round(5*density));
        for(var k=0;k<kids;k++){
          var ang=ts/2400+k*6.283/kids;
          var o2=base(k+2);o2.kid=true;o2.woman=false;o2.moving=true;o2.dir=Math.cos(ang)>=0?1:-1;
          o2.prop=k===0?'ball':null;
          fig(st.gx+Math.cos(ang)*1.05,st.gy+1.9+Math.sin(ang)*.5,.74,o2);
        }
      }
    });
    /* block meeting: seated semicircle, two volunteers standing */
    if(placed('hq')&&bState('hq').level>0&&!rain){
      var hs=bState('hq'),m2=Math.max(3,Math.round(7*density));
      for(var i2=0;i2<m2;i2++){
        var a=Math.PI*(.08+.84*i2/Math.max(1,m2-1));
        var o3=base(i2+5);o3.seated=i2>=2;o3.vest=i2<2;o3.c=i2<2?'#f2ead8':o3.c;o3.dir=-1;
        fig(hs.gx+Math.cos(a)*1.25,hs.gy+1.55+Math.sin(a)*.55,.88,o3);
      }
    }
    /* jerrycan carriers between water point and housing */
    if(placed('water')&&bState('water').level>0&&(placed('housing')||placed('housing2'))){
      var w=bState('water'),h=bState(placed('housing')?'housing':'housing2');
      var carriers=Math.max(1,Math.round(3*density));
      for(var c=0;c<carriers;c++){
        var t=(Math.sin(ts/(rain?5200:9000)+c*2.1)*.5+.5);
        var o4=base(c+8);o4.moving=true;o4.prop='jerrycan';o4.vest=c===0;
        if(c===0)o4.c='#f2ead8';
        o4.dir=Math.cos(ts/(rain?5200:9000)+c*2.1)>=0?1:-1;
        fig(w.gx+(h.gx-w.gx)*t,w.gy+.9+(h.gy+.9-w.gy-.9)*t,.9,o4);
      }
    }
  }
  /* small drawn resource glyph for the collect bubble (canvas, no emoji) */
  function drawResGlyph(ctx,key,x,y){
    ctx.save();ctx.strokeStyle='#8f0d22';ctx.fillStyle='#8f0d22';ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';
    if(key==='water'){ctx.beginPath();ctx.moveTo(x,y-9);ctx.quadraticCurveTo(x-7,y-1,x-6,y+3);ctx.quadraticCurveTo(x-5,y+9,x,y+9);ctx.quadraticCurveTo(x+5,y+9,x+6,y+3);ctx.quadraticCurveTo(x+7,y-1,x,y-9);ctx.fill();}
    else if(key==='food'){ctx.beginPath();ctx.arc(x,y-1,8,0,Math.PI);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(x-4,y-6);ctx.quadraticCurveTo(x-2,y-10,x-4,y-12);ctx.moveTo(x+3,y-6);ctx.quadraticCurveTo(x+5,y-10,x+3,y-12);ctx.stroke();}
    else if(key==='blankets'){ctx.strokeRect(x-9,y-5,18,10);ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.stroke();}
    else{ctx.strokeRect(x-9,y-6,18,12);ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x-3,y-6);ctx.lineTo(x-3,y);ctx.moveTo(x+3,y);ctx.lineTo(x+3,y+6);ctx.stroke();}
    ctx.restore();
  }
  function drawCityOverlays(ctx,cv,ts,w,h,night,sunset){
    /* labels, collect bubbles, construction bars — every plot is labelled
       with its name only (no build-order hints); labels clamped on screen. */
    ctx.textAlign='center';
    var labelBoxes=[];
    BUILDINGS.forEach(function(b,i){
      var st=bState(b.id);
      if(st.gx==null){b._bubble=null;return;}
      var p=projectBuilding(cv,b);
      var constructing=st.constructUntil>nowMs();
      var SHORT={hq:'القيادة',housing:'بلوك أ',housing2:'بلوك ب',water:'المياه',kitchen:'المطبخ',medical:'الطبية',store:'المخزن',toilets:'الحمامات',toilets2:'حمامات جديدة',isolation:'العزل',gate:'البوابة'};
      var label=(SHORT[b.id]||b.name)+(st.level?' '+'★'.repeat(st.level):'');
      ctx.font='800 11.5px Almarai,sans-serif';
      var tw=ctx.measureText(label).width+18;
      var lx=clamp(p[0],tw/2+4,Math.max(tw/2+4,w-tw/2-4));
      var ly=clamp(p[1]-(86*camera.zoom+20),150,Math.max(150,h-118));
      for(var tries=0;tries<6;tries++){
        var hit=labelBoxes.some(function(q){return Math.abs(q[0]-lx)<(q[2]+tw)/2+4&&Math.abs(q[1]-ly)<26;});
        if(!hit)break; ly-=27; if(ly<150){ly=150+tries*27;lx=clamp(lx+(tries%2?46:-46),tw/2+4,Math.max(tw/2+4,w-tw/2-4));}
      }
      labelBoxes.push([lx,ly,tw]);
      ctx.fillStyle=st.level?'rgba(43,28,10,.86)':'rgba(122,74,10,.92)';
      ctx.beginPath();ctx.roundRect?ctx.roundRect(lx-tw/2,ly,tw,22,11):ctx.rect(lx-tw/2,ly,tw,22);ctx.fill();
      ctx.strokeStyle='rgba(255,215,106,.95)';ctx.lineWidth=1.3;ctx.stroke();
      ctx.fillStyle='#ffe9b0';ctx.fillText(label,lx,ly+15);
      if(collectReady(b)){
        var bx=clamp(p[0],24,w-24);
        var by=clamp(p[1]-112+Math.sin(ts/260+i)*4.5,176,h-128);
        var bg2=ctx.createRadialGradient(bx,by,0,bx,by,30);
        bg2.addColorStop(0,'rgba(255,215,106,.65)');bg2.addColorStop(1,'rgba(255,215,106,0)');
        ctx.fillStyle=bg2;ctx.beginPath();ctx.arc(bx,by,30,0,6.29);ctx.fill();
        ctx.fillStyle='#fff7df';ctx.beginPath();ctx.arc(bx,by,18,0,6.29);ctx.fill();
        ctx.strokeStyle='#c99635';ctx.lineWidth=2.6;ctx.stroke();
        drawResGlyph(ctx,b.prod,bx,by+1);
        b._bubble=[bx,by];
      } else b._bubble=null;
      if(constructing){
        var remain=Math.ceil((st.constructUntil-nowMs())/1000);
        var prog=clamp(1-(st.constructUntil-nowMs())/(st.constructTotal*1000),0,1);
        var cx2=clamp(p[0],54,w-54), cy2=clamp(ly-30,120,h-150);
        ctx.fillStyle='rgba(35,23,10,.9)';ctx.beginPath();ctx.roundRect?ctx.roundRect(cx2-50,cy2,100,25,12):ctx.rect(cx2-50,cy2,100,25);ctx.fill();
        ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.roundRect?ctx.roundRect(cx2-46,cy2+4,92*prog,17,8):ctx.rect(cx2-46,cy2+4,92*prog,17);ctx.fill();
        ctx.fillStyle='#fff7df';ctx.font='900 11.5px Almarai,sans-serif';ctx.fillText('بيتبني · '+ar(remain)+' ث',cx2,cy2+17);
      }
    });
    /* terrain compass: wind and slope are facts of the land, not instructions */
    ctx.fillStyle='rgba(35,23,10,.82)';ctx.beginPath();ctx.roundRect?ctx.roundRect(8,150,108,44,13):ctx.rect(8,150,108,44);ctx.fill();
    ctx.strokeStyle='rgba(216,173,85,.85)';ctx.lineWidth=1.3;ctx.stroke();
    ctx.fillStyle='#ffe9b0';ctx.font='800 11px Almarai,sans-serif';ctx.textAlign='center';
    ctx.fillText('الريح ↘ · الانحدار ↓',62,177);
    /* weather */
    if(S&&S.weather==='cold'){ctx.fillStyle='rgba(120,165,225,.2)';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='rgba(255,255,255,.85)';
      for(var fi=0;fi<60;fi++){var fx=(fi*167+ts*.02)%w,fy=(fi*89+ts*.05)%h;ctx.beginPath();ctx.arc(fx,fy,2.2,0,6.29);ctx.fill();}}
    if(S&&S.weather==='wind'){ctx.strokeStyle='rgba(232,205,160,.55)';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();
      for(var d=0;d<28;d++){var dx=((d*173+ts*.16)%(w+120))-60,dy=70+(d*37)%(h-160);ctx.moveTo(dx,dy);ctx.lineTo(dx+58,dy-9);}ctx.stroke();}
    if(S&&S.weather==='rain'){
      /* v54 storm: dark moving cloud deck, wind-slanted layered rain,
         splashes, mist, wadi flash-flood stream, branched lightning.
         Must read as heavy rain at first glance. */
      var gust=.72+.28*Math.sin(ts/1400)+.12*Math.sin(ts/430);
      var dark=ctx.createLinearGradient(0,0,0,h);
      dark.addColorStop(0,'rgba(16,26,44,.62)');dark.addColorStop(.45,'rgba(24,38,58,.42)');dark.addColorStop(1,'rgba(20,30,46,.34)');
      ctx.fillStyle=dark;ctx.fillRect(0,0,w,h);
      /* storm cloud deck rolling in from the northwest */
      for(var ci2=0;ci2<9;ci2++){
        var cx2=((ci2*197+ts*.028*(1+ci2%3*.35))%(w+340))-170;
        var cy2=-26+(ci2%3)*30+Math.sin(ts/900+ci2)*5;
        var cr=95+(ci2%4)*38;
        var cg=ctx.createRadialGradient(cx2,cy2,0,cx2,cy2,cr);
        cg.addColorStop(0,'rgba(38,50,70,.88)');cg.addColorStop(.7,'rgba(48,62,84,.62)');cg.addColorStop(1,'rgba(48,62,84,0)');
        ctx.fillStyle=cg;ctx.beginPath();ctx.ellipse(cx2,cy2,cr,cr*.42,0,0,6.29);ctx.fill();
        ctx.fillStyle='rgba(24,34,52,.55)';
        ctx.beginPath();ctx.ellipse(cx2+cr*.34,cy2+cr*.2,cr*.55,cr*.24,0,0,6.29);ctx.fill();
      }
      /* flash-flood stream down the wadi (east side): a soft-edged water
         band with drifting foam flecks — no dashed ribbon */
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      var wadi=[[.945,.27],[.905,.4],[.93,.53],[.95,.66],[.905,.8],[.885,.93],[.9,1.05]];
      [[30,.09],[19,.13],[10,.17]].forEach(function(pass){
        ctx.strokeStyle='rgba(118,176,222,'+pass[1]+')';
        ctx.lineWidth=pass[0]*(w/520);
        ctx.beginPath();
        wadi.forEach(function(p,i){i?ctx.lineTo(p[0]*w,p[1]*h):ctx.moveTo(p[0]*w,p[1]*h);});
        ctx.stroke();
      });
      ctx.fillStyle='rgba(226,244,252,.3)';
      for(var fm=0;fm<42;fm++){
        var ft=(fm/42+ts/14000)%1, seg=Math.min(wadi.length-2,Math.floor(ft*(wadi.length-1))),
            fr=ft*(wadi.length-1)-seg,
            fx=(wadi[seg][0]+(wadi[seg+1][0]-wadi[seg][0])*fr)*w+Math.sin(fm*12.9)*7*(w/520),
            fy=(wadi[seg][1]+(wadi[seg+1][1]-wadi[seg][1])*fr)*h;
        ctx.beginPath();ctx.ellipse(fx,fy,1.6+(fm%3),.8+(fm%3)*.4,0,0,6.29);ctx.fill();
      }
      ctx.restore();
      /* puddles with expanding ripple rings + light reflections */
      var pud=[[640,560,86],[850,455,68],[430,610,76],[1010,520,60],[560,430,54],[300,520,58],[760,640,72]];
      pud.forEach(function(q,i){
        var px=photoReady()?(q[0]/1280)*w:(i*211)%w;
        var py=photoReady()?(q[1]/794)*h:h*.45+(i*97)%(h*.5);
        var rw=(photoReady()?q[2]*(w/900):34+(i%4)*12);
        /* elliptical fade (scaled gradient) so no hard disc edge shows */
        ctx.save();ctx.translate(px,py);ctx.scale(1,.25);
        var rg2=ctx.createRadialGradient(0,0,0,0,0,rw);
        rg2.addColorStop(0,'rgba(190,222,242,.24)');rg2.addColorStop(.65,'rgba(130,180,222,.12)');rg2.addColorStop(1,'rgba(130,180,222,0)');
        ctx.fillStyle=rg2;ctx.beginPath();ctx.arc(0,0,rw,0,6.29);ctx.fill();ctx.restore();
        for(var rr=0;rr<2;rr++){
          var rip=((ts/11+i*53+rr*37)%Math.max(20,rw*.8));
          ctx.strokeStyle='rgba(225,242,252,'+(.3*(1-rip/Math.max(20,rw*.8)))+')';ctx.lineWidth=1;
          ctx.beginPath();ctx.ellipse(px+(i%3-1)*rw*.3,py,rip,rip*.26,0,0,6.29);ctx.stroke();
        }
        /* soft lamp sheen on the water, not a solid bar */
        var sheen=ctx.createRadialGradient(px,py,0,px,py,rw*.42);
        sheen.addColorStop(0,'rgba(255,215,140,.16)');sheen.addColorStop(1,'rgba(255,215,140,0)');
        ctx.fillStyle=sheen;ctx.beginPath();ctx.ellipse(px,py,rw*.42,rw*.13,0,0,6.29);ctx.fill();
      });
      /* v55 natural rain — short, thin, translucent drops, never stripes:
         far drops are 4–7px hairlines at ~10% opacity, the few near ones
         reach ~15px at ~34%; a gentle ~10° wind slant with per-drop jitter;
         each streak fades along its length (faint tail, slightly stronger
         head) the way real rain photographs. The storm mood is carried by
         the cloud deck, darkening and mist above, not by bright lines. */
      var windSlope=(.13+.05*gust); /* horizontal drift per unit of fall */
      ctx.lineCap='round';
      rainDrops.forEach(function(d){
        var fall=(6.5+10.5*d.z)*d.sp; /* px per frame at ~20fps */
        d.y+=fall/h; d.x-=fall*windSlope*d.sl/w;
        if(d.y>1.02||d.x<-.08){d.y=-.02-Math.random()*.05;d.x=Math.random()*1.12-.02;}
        var x=d.x*w,y=d.y*h;
        var len=(4.5+10*d.z)*d.ln;
        var dx=-len*windSlope*d.sl;
        var alpha=(.09+.26*d.z)*d.al;
        ctx.lineWidth=.65+.55*d.z;
        /* faint tail */
        ctx.strokeStyle='rgba(186,214,236,'+(alpha*.45)+')';
        ctx.beginPath();ctx.moveTo(x-dx,y-len);ctx.lineTo(x-dx*.45,y-len*.45);ctx.stroke();
        /* head */
        ctx.strokeStyle='rgba(205,228,246,'+alpha+')';
        ctx.beginPath();ctx.moveTo(x-dx*.45,y-len*.45);ctx.lineTo(x,y);ctx.stroke();
      });
      /* fine drizzle haze: sparse near-invisible specks for depth */
      ctx.fillStyle='rgba(200,224,244,.14)';
      for(var dz=0;dz<90;dz++){
        var dzx=((dz*197.3+ts*.012*(1+dz%5*.13))%(w+30))-15;
        var dzy=((dz*131.7+ts*.09*(1+dz%4*.17))%(h+20))-10;
        ctx.fillRect(dzx,dzy,1,2.4);
      }
      /* ground splashes: a few small expanding rings, no crown glyphs */
      for(var sp=0;sp<26;sp++){
        var cyc=Math.floor(ts/620)+sp*7;
        var sx2=((sp*167.3+cyc*61.7)%w), sy2=h*.44+((sp*89.1+cyc*37.3)%(h*.52));
        var ph=((ts/620+sp*.618)%1);
        ctx.strokeStyle='rgba(220,240,252,'+(.3*(1-ph))+')';ctx.lineWidth=.9;
        ctx.beginPath();ctx.ellipse(sx2,sy2,1.5+4.5*ph,(1.5+4.5*ph)*.3,0,0,6.29);ctx.stroke();
      }
      /* drifting mist bands */
      for(var mi2=0;mi2<3;mi2++){
        var my=h*(.34+mi2*.2)+Math.sin(ts/1600+mi2)*8;
        var mg2=ctx.createLinearGradient(0,my-26,0,my+26);
        mg2.addColorStop(0,'rgba(200,220,240,0)');mg2.addColorStop(.5,'rgba(200,220,240,.16)');mg2.addColorStop(1,'rgba(200,220,240,0)');
        ctx.fillStyle=mg2;ctx.fillRect(0,my-26,w,52);
      }
      /* branched lightning with double-flash illumination */
      if(ts>nextFlash){flash=1;nextFlash=ts+3400+Math.random()*5200;}
      if(flash>.45){
        var lx=w*(.62+.24*Math.sin(Math.floor(ts/3400)*7.3));
        ctx.save();ctx.shadowColor='rgba(190,220,255,.95)';ctx.shadowBlur=22;
        ctx.strokeStyle='rgba(245,250,255,.98)';ctx.lineWidth=3.6;ctx.lineJoin='round';ctx.beginPath();
        ctx.moveTo(lx,-6);ctx.lineTo(lx-20,h*.09);ctx.lineTo(lx+6,h*.1);ctx.lineTo(lx-30,h*.23);ctx.lineTo(lx-8,h*.24);ctx.lineTo(lx-38,h*.38);
        ctx.stroke();
        ctx.lineWidth=1.8;ctx.beginPath();
        ctx.moveTo(lx-20,h*.09);ctx.lineTo(lx-58,h*.17);ctx.lineTo(lx-46,h*.18);ctx.lineTo(lx-82,h*.27);
        ctx.moveTo(lx-30,h*.23);ctx.lineTo(lx+16,h*.3);ctx.lineTo(lx+4,h*.31);ctx.lineTo(lx+34,h*.4);
        ctx.stroke();ctx.restore();
      }
      if(flash>0){
        var fl=flash>.8?flash*.5:(flash>.45?.16:flash*.3);
        ctx.fillStyle='rgba(215,235,255,'+fl+')';ctx.fillRect(0,0,w,h);flash*=.86;
      }
    }
    if(S&&S.weather==='heat'){ctx.fillStyle='rgba(255,190,110,.14)';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='rgba(255,245,220,.35)';ctx.lineWidth=2;
      for(var hs2=0;hs2<16;hs2++){var hy=h*.42+hs2*(h*.035);ctx.beginPath();
        for(var hx=0;hx<=w;hx+=26)ctx.lineTo(hx,hy+Math.sin(hx*.05+ts/160+hs2)*3);ctx.stroke();}}
    if(S&&S.weather==='cold'){var fg=ctx.createRadialGradient(w/2,h/2,h*.32,w/2,h/2,h*.78);
      fg.addColorStop(0,'rgba(220,240,255,0)');fg.addColorStop(1,'rgba(220,240,255,.34)');
      ctx.fillStyle=fg;ctx.fillRect(0,0,w,h);}
    if(night){ctx.fillStyle='rgba(8,12,35,.2)';ctx.fillRect(0,0,w,h);}
    if(sunset){ctx.fillStyle='rgba(255,130,60,.1)';ctx.fillRect(0,0,w,h);}
    if(S&&S.phase==='result'){
      confetti.forEach(function(c){c.y+=c.vy;c.x+=c.vx;c.r+=c.vr;if(c.y>1.05){c.y=-.05;c.x=Math.random();}
        ctx.save();ctx.translate(c.x*w,c.y*h);ctx.rotate(c.r);ctx.fillStyle=c.c;ctx.fillRect(-3.4,-2.2,6.8,4.4);ctx.restore();});
    }
    var vg=ctx.createRadialGradient(w/2,h/2,h*.38,w/2,h/2,h*.94);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(35,20,5,.36)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
  }

  var photoSmoke=[], backdropCache={key:'',canvas:null};
  function backdropFor(img,w,h,night){
    var key=Math.round(w)+'x'+Math.round(h)+'|'+(night?'n':'d')+'|'+(img===imgSunset?'s':'b');
    if(backdropCache.key===key&&backdropCache.canvas)return backdropCache.canvas;
    var c=document.createElement('canvas');c.width=Math.max(2,Math.round(w/2));c.height=Math.max(2,Math.round(h/2));
    var x=c.getContext('2d');var bs=Math.max(c.width/1280,c.height/794)*1.08;
    try{x.filter='blur(8px) brightness('+(night?.72:.9)+') saturate(1.08)';}catch(e){}
    x.drawImage(img,(c.width-1280*bs)/2,(c.height-794*bs)/2,1280*bs,794*bs);
    backdropCache={key:key,canvas:c};return c;
  }
  function drawSprite(ctx,key,x,y,width,alpha,flip){
    var im=spriteReady(key); if(!im)return false;
    var height=width*im.naturalHeight/im.naturalWidth;
    ctx.fillStyle='rgba(45,28,10,.28)';ctx.beginPath();ctx.ellipse(x,y+3,width*.42,width*.11,0,0,6.29);ctx.fill();
    ctx.save();ctx.globalAlpha=alpha==null?1:alpha;
    if(flip){ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(im,-width/2,-height,width,height);}
    else ctx.drawImage(im,x-width/2,y-height,width,height);
    ctx.restore();return true;
  }
  function flagScreen(ctx,x,y,s,ts){
    var wind=S&&S.weather==='wind'?2.2:S&&S.weather==='rain'?1.5:1;
    var wave=Math.sin(ts/240+x*.05)*4*s*wind, wave2=Math.sin(ts/240+x*.05+1.2)*5*s*wind;
    ctx.strokeStyle='#5e4212';ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-62*s);ctx.stroke();
    ctx.fillStyle='#e8b84b';ctx.beginPath();ctx.arc(x,y-65*s,3.4*s,0,6.29);ctx.fill();
    ctx.beginPath();ctx.moveTo(x,y-62*s);
    ctx.quadraticCurveTo(x+20*s,y-60*s+wave,x+42*s,y-55*s+wave2);
    ctx.lineTo(x+42*s,y-35*s+wave2);
    ctx.quadraticCurveTo(x+20*s,y-39*s+wave,x,y-41*s);
    ctx.closePath();ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle='#c9a24b';ctx.lineWidth=1.3;ctx.stroke();
    ctx.fillStyle=(S&&S.flagColor)||'#e8112d';ctx.fillRect(x+2*s,y-40*s+wave*.5,38*s,4*s);
    crescent(ctx,x+19*s,y-50*s+wave*.6,7.6*s,'#e8112d','#ffffff');
  }
  function personPhoto(ctx,x,y,s,color,ts,phase,prop,seated){
    var bob=seated?Math.sin(ts/420+phase)*1.2*s:Math.abs(Math.sin(ts/150+phase))*3*s;
    var swing=seated?0:Math.sin(ts/150+phase)*5*s;
    ctx.fillStyle='rgba(45,28,10,.34)';ctx.beginPath();ctx.ellipse(x,y+2,10*s,3.6*s,0,0,6.29);ctx.fill();
    ctx.strokeStyle='#343a45';ctx.lineWidth=4*s;ctx.lineCap='round';
    if(seated){
      ctx.beginPath();ctx.moveTo(x-3*s,y-9*s);ctx.lineTo(x-10*s,y-1*s);ctx.moveTo(x+3*s,y-9*s);ctx.lineTo(x+10*s,y-1*s);ctx.stroke();
    }else{
      ctx.beginPath();ctx.moveTo(x-2*s,y-11*s-bob);ctx.lineTo(x-2*s+swing,y);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x+2*s,y-11*s-bob);ctx.lineTo(x+2*s-swing,y);ctx.stroke();
    }
    ctx.fillStyle=color;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x-7*s,y-28*s-bob,14*s,19*s,6*s);else ctx.rect(x-7*s,y-28*s-bob,14*s,19*s);
    ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=3.6*s;
    ctx.beginPath();ctx.moveTo(x-6*s,y-24*s-bob);ctx.lineTo(x-10*s-swing*.6,y-13*s-bob);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+6*s,y-24*s-bob);ctx.lineTo(x+10*s+swing*.6,y-13*s-bob);ctx.stroke();
    ctx.fillStyle='#d9a878';ctx.beginPath();ctx.arc(x,y-34*s-bob,6.4*s,0,6.29);ctx.fill();
    ctx.fillStyle='#2e2118';ctx.beginPath();ctx.arc(x,y-36*s-bob,6.1*s,Math.PI,6.29);ctx.fill();
    if(color==='#d81b35')crescent(ctx,x,y-19*s-bob,4.3*s,'#ffffff','#d81b35');
    if(prop==='bucket'){
      ctx.fillStyle='#2f87b3';ctx.fillRect(x+9*s,y-15*s-bob,10*s,12*s);
      ctx.fillStyle='#9fd3e8';ctx.fillRect(x+9*s,y-15*s-bob,10*s,3*s);
    }
    if(prop==='ball'){
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+13*s,y-5*s-Math.abs(Math.sin(ts/220+phase))*13*s,6*s,0,6.29);ctx.fill();
      ctx.strokeStyle='#e8112d';ctx.lineWidth=1.6;ctx.stroke();
    }
  }
  function routePoint(points,t){
    var total=0,segs=[];
    for(var i=0;i<points.length-1;i++){var d=Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1]);segs.push(d);total+=d;}
    var dist=t*total;
    for(var j=0;j<segs.length;j++){
      if(dist<=segs[j]){var f=segs[j]?dist/segs[j]:0;return [points[j][0]+(points[j+1][0]-points[j][0])*f,points[j][1]+(points[j+1][1]-points[j][1])*f,points[j+1][0]<points[j][0]];}
      dist-=segs[j];
    }
    var last=points[points.length-1];return [last[0],last[1],false];
  }
  function drawPhotoWorld(ctx,cv,ts,w,h,night,sunset){
    ensureCampArt(night,sunset);
    var t=photoTransform(cv),scale=t.scale;
    var driftX=Math.sin(ts/9000)*3,driftY=Math.cos(ts/11000)*2;
    var ox=t.ox+driftX,oy=t.oy+driftY;
    function P(x,y){return [ox+x*scale,oy+y*scale];}
    var img=night&&imgNight.complete&&imgNight.naturalWidth?imgNight:(sunset&&imgSunset.complete&&imgSunset.naturalWidth?imgSunset:imgDay);
    /* blurred cover backdrop when zoomed out, then the painted plate */
    ctx.fillStyle=night?'#101a38':'#d9a960';ctx.fillRect(0,0,w,h);
    ctx.drawImage(backdropFor(img,w,h,night),0,0,w,h);
    ctx.save();
    if(S&&S.weather==='rain')ctx.filter='saturate(.66) brightness(.76) contrast(1.06)';
    else if(S&&S.weather==='cold')ctx.filter='saturate(.9) brightness(1.02) hue-rotate(8deg)';
    ctx.drawImage(img,ox,oy,1280*scale,794*scale);
    ctx.restore();
    /* dynamic sun/moon light + long shadows by visual hour */
    var hour=S?S.visualHour:8;
    var sunF=clamp((hour-6)/13,0,1),sunX=w*(.12+.76*sunF),sunY=h*(.34-.24*Math.sin(sunF*Math.PI));
    if(!night){
      var sg=ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,150);
      sg.addColorStop(0,sunset?'rgba(255,150,70,.5)':'rgba(255,242,168,.42)');sg.addColorStop(1,'rgba(255,220,130,0)');
      ctx.fillStyle=sg;ctx.fillRect(0,0,w,h);
    }
    var shadowDx=(sunF-.5)*54,shadowAlpha=night?.18:.24;
    BUILDINGS.forEach(function(b){
      var pos=IMG_POS[b.id],p=P(pos[0],pos[1]),bw=IMG_SIZE[b.id]*scale;
      ctx.fillStyle='rgba(50,30,8,'+shadowAlpha+')';
      ctx.beginPath();ctx.ellipse(p[0]+shadowDx*scale,p[1]+bw*.16,bw*.52,bw*.14,0,0,6.29);ctx.fill();
    });
    /* rain puddle reflections on roads/plaza */
    if(S&&S.weather==='rain'){
      [[640,560,82],[850,455,66],[430,610,72],[1010,520,58],[560,430,52]].forEach(function(q,i){
        var p=P(q[0],q[1]),rw=q[2]*scale;
        ctx.save();ctx.translate(p[0],p[1]);ctx.scale(1,.24);
        var rg=ctx.createRadialGradient(0,0,0,0,0,rw);
        rg.addColorStop(0,'rgba(180,218,244,.2)');rg.addColorStop(.65,'rgba(118,174,218,.1)');rg.addColorStop(1,'rgba(118,174,218,0)');
        ctx.fillStyle=rg;ctx.beginPath();ctx.arc(0,0,rw,0,6.29);ctx.fill();ctx.restore();
        ctx.strokeStyle='rgba(225,242,252,.3)';ctx.lineWidth=1;
        var rip=((ts/12+i*37)%Math.max(18,rw*.7));
        ctx.beginPath();ctx.ellipse(p[0],p[1],rip,rip*.25,0,0,6.29);ctx.stroke();
        var sheen2=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],rw*.4);
        sheen2.addColorStop(0,'rgba(255,215,140,.14)');sheen2.addColorStop(1,'rgba(255,215,140,0)');
        ctx.fillStyle=sheen2;ctx.beginPath();ctx.ellipse(p[0],p[1],rw*.4,rw*.12,0,0,6.29);ctx.fill();
      });
    }
    /* building state: unbuilt plots, construction, level glow/flags/bunting */
    BUILDINGS.forEach(function(b){
      var st=bState(b.id),pos=IMG_POS[b.id],p=P(pos[0],pos[1]),bw=IMG_SIZE[b.id]*scale;
      if(!st.level&&st.constructUntil<=nowMs()){
        ctx.fillStyle='rgba(35,23,10,.48)';
        ctx.beginPath();ctx.ellipse(p[0],p[1],bw*.55,bw*.3,0,0,6.29);ctx.fill();
        ctx.save();ctx.setLineDash([8,7]);ctx.strokeStyle='#ffd76a';ctx.lineWidth=2.4;
        ctx.beginPath();ctx.ellipse(p[0],p[1],bw*.55,bw*.3,0,0,6.29);ctx.stroke();ctx.restore();
        drawSprite(ctx,night?'crates-night':'crates-day',p[0]-bw*.22,p[1]+bw*.18,bw*.55,.92,false);
        
      }
      if(st.level>=2){
        var glow=ctx.createRadialGradient(p[0],p[1]-bw*.22,0,p[0],p[1]-bw*.22,bw*.72);
        glow.addColorStop(0,'rgba(255,215,106,'+(st.level>=3?.34:.22)+')');glow.addColorStop(1,'rgba(255,215,106,0)');
        ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p[0],p[1]-bw*.22,bw*.72,0,6.29);ctx.fill();
        flagScreen(ctx,p[0]-bw*.42,p[1]+bw*.12,Math.max(.55,scale),ts);
      }
      if(st.level>=3){
        var a=[p[0]-bw*.55,p[1]-bw*.42],bb=[p[0]+bw*.55,p[1]-bw*.42];
        ctx.strokeStyle='rgba(90,60,25,.75)';ctx.lineWidth=1.8;
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(p[0],p[1]-bw*.24,bb[0],bb[1]);ctx.stroke();
        ['#e8112d','#e8b84b','#4db3dd','#7fc94f','#ffffff'].forEach(function(c,j){
          var f=(j+1)/6,x=a[0]+(bb[0]-a[0])*f,y=a[1]+(bb[1]-a[1])*f+Math.sin(f*Math.PI)*bw*.16+Math.sin(ts/300+j)*2;
          ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.lineTo(x,y+13);ctx.closePath();ctx.fill();});
      }
      if(st.constructUntil>nowMs()){
        ctx.strokeStyle='rgba(122,82,37,.96)';ctx.lineWidth=3;
        [-.5,.5].forEach(function(off){
          ctx.beginPath();ctx.moveTo(p[0]+off*bw,p[1]+bw*.22);ctx.lineTo(p[0]+off*bw*.72,p[1]-bw*.62);ctx.stroke();
          ctx.beginPath();ctx.moveTo(p[0]+off*bw,p[1]+bw*.22);ctx.lineTo(p[0]-off*bw*.2,p[1]-bw*.2);ctx.stroke();});
        ctx.beginPath();ctx.moveTo(p[0]-bw*.42,p[1]-bw*.62);ctx.lineTo(p[0]+bw*.62,p[1]-bw*.7);ctx.stroke();
        var hookY=p[1]-bw*.38+Math.sin(ts/550)*6;
        ctx.beginPath();ctx.moveTo(p[0]+bw*.3,p[1]-bw*.67);ctx.lineTo(p[0]+bw*.3,hookY);ctx.stroke();
        drawSprite(ctx,night?'crates-night':'crates-day',p[0]+bw*.3,hookY+24,bw*.42,.96,false);
        personPhoto(ctx,p[0]-bw*.24,p[1]+bw*.28,.68,'#d81b35',ts,1,null,false);
        personPhoto(ctx,p[0]+bw*.18,p[1]+bw*.3,.68,'#e8a91c',ts,3,null,false);
      }
      if(selectedBuilding===b.id){
        ctx.strokeStyle='#ffd76a';ctx.lineWidth=3.4;
        ctx.beginPath();ctx.ellipse(p[0],p[1]+bw*.14,bw*.58,bw*.3,0,0,6.29);ctx.stroke();
        ctx.strokeStyle='rgba(255,215,106,.4)';ctx.lineWidth=8;
        ctx.beginPath();ctx.ellipse(p[0],p[1]+bw*.14,bw*.62,bw*.33,0,0,6.29);ctx.stroke();
      }
      if(night){
        var flick=.72+Math.sin(ts/180+pos[0])*.08+Math.sin(ts/47+pos[1])*.05;
        var lg=ctx.createRadialGradient(p[0],p[1]-bw*.18,0,p[0],p[1]-bw*.18,bw*.62);
        lg.addColorStop(0,'rgba(255,205,105,'+(.34*flick)+')');lg.addColorStop(1,'rgba(255,205,105,0)');
        ctx.fillStyle=lg;ctx.beginPath();ctx.arc(p[0],p[1]-bw*.18,bw*.62,0,6.29);ctx.fill();
      }
    });
    /* camp name sign at gate + HQ flag */
    var gate=P(IMG_POS.gate[0],IMG_POS.gate[1]);
    ctx.font='900 '+Math.max(12,17*scale)+'px Almarai,sans-serif';ctx.textAlign='center';
    var name=(S&&S.campName)||'مخيم الهلال الأحمر',tw=ctx.measureText(name).width+34;
    ctx.fillStyle='rgba(255,248,230,.94)';
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(gate[0]-tw/2,gate[1]-92*scale,tw,30,10);else ctx.rect(gate[0]-tw/2,gate[1]-92*scale,tw,30);ctx.fill();
    ctx.strokeStyle=(S&&S.flagColor)||'#e8112d';ctx.lineWidth=2.4;ctx.stroke();
    ctx.fillStyle='#7a0a1c';ctx.fillText(name,gate[0]+8,gate[1]-92*scale+21);
    crescent(ctx,gate[0]-tw/2+15,gate[1]-92*scale+15,8,'#e8112d','#fff8e6');
    var hq=P(IMG_POS.hq[0],IMG_POS.hq[1]);flagScreen(ctx,hq[0]-70*scale,hq[1]-58*scale,Math.max(.55,scale*.82),ts);
    /* kitchen smoke */
    if(Math.random()<.35)photoSmoke.push({x:812,y:282,r:7,a:.34,vx:.12+Math.random()*.2});
    photoSmoke=photoSmoke.filter(function(q){return q.a>.02;});
    photoSmoke.forEach(function(q){q.y-=.55;q.x+=q.vx+(S&&S.weather==='wind'?1.1:0);q.r+=.24;q.a*=.97;
      var p=P(q.x,q.y),rg=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],q.r*2.2*scale);
      rg.addColorStop(0,'rgba(250,250,250,'+q.a+')');rg.addColorStop(1,'rgba(250,250,250,0)');
      ctx.fillStyle=rg;ctx.beginPath();ctx.arc(p[0],p[1],q.r*2.2*scale,0,6.29);ctx.fill();});
    /* animated vehicles on the painted road */
    var tankerT=(Math.sin(ts/15000)*.5+.5),pickupT=(Math.sin(ts/12000+2.4)*.5+.5);
    var tp=routePoint([[350,712],[560,618],[705,548],[875,462],[1045,405]],tankerT);
    var pp=routePoint([[1045,405],[875,462],[705,548],[560,618],[350,712]],pickupT);
    var tScreen=P(tp[0],tp[1]),pScreen=P(pp[0],pp[1]);
    if(night){
      [[tScreen,tp[2]],[pScreen,pp[2]]].forEach(function(v){
        var dir=v[1]?-1:1,lg2=ctx.createLinearGradient(v[0][0],v[0][1]-18,v[0][0]+dir*150*scale,v[0][1]+18);
        lg2.addColorStop(0,'rgba(255,230,160,.55)');lg2.addColorStop(1,'rgba(255,230,160,0)');
        ctx.fillStyle=lg2;ctx.beginPath();ctx.moveTo(v[0][0]+dir*34*scale,v[0][1]-18);
        ctx.lineTo(v[0][0]+dir*170*scale,v[0][1]-2);ctx.lineTo(v[0][0]+dir*170*scale,v[0][1]+34);ctx.closePath();ctx.fill();});
    }
    drawSprite(ctx,night?'tanker-night':'tanker-day',tScreen[0],tScreen[1]+8,178*scale,.98,tp[2]);
    drawSprite(ctx,night?'pickup-night':'pickup-day',pScreen[0],pScreen[1]+6,128*scale,.98,pp[2]);
    /* living activities: queues, children, meeting, bucket carriers */
    var cols=['#f2ead8','#4f7fc9','#e8b84b','#7fc94f','#c96a9b','#d81b35'];
    for(var qi=0;qi<6;qi++){var qp=P(748+qi*17,430+qi*7);personPhoto(ctx,qp[0],qp[1],.52,cols[qi%6],ts,qi*1.3,null,false);}
    for(var wi=0;wi<5;wi++){var wp=P(612+wi*18,500+wi*6);personPhoto(ctx,wp[0],wp[1],.52,cols[(wi+2)%6],ts,wi*1.7,wi%2?'bucket':null,false);}
    for(var ki=0;ki<6;ki++){
      var ang=ts/2600+ki*Math.PI/3,kp=P(150+Math.cos(ang)*54,512+Math.sin(ang)*24);
      personPhoto(ctx,kp[0],kp[1],.42,cols[ki%6],ts,ki*2.1,ki===0?'ball':null,false);
    }
    for(var mi=0;mi<8;mi++){
      var ma=Math.PI*(.12+.76*mi/7),mp=P(505+Math.cos(ma)*72,402+Math.sin(ma)*30);
      personPhoto(ctx,mp[0],mp[1],.5,mi<2?'#d81b35':cols[mi%6],ts,mi*1.1,null,mi>=2);
    }
    var carrierT=(Math.sin(ts/9000)*.5+.5);
    var cp=routePoint([[650,505],[520,520],[360,500],[245,462]],carrierT),cs=P(cp[0],cp[1]);
    personPhoto(ctx,cs[0],cs[1],.62,'#d81b35',ts,2,'bucket',false);
    var cp2=routePoint([[245,462],[360,500],[520,520],[650,505]],carrierT),cs2=P(cp2[0],cp2[1]+18);
    personPhoto(ctx,cs2[0],cs2[1],.58,'#4f7fc9',ts,5,'bucket',false);
    /* foreground palm framing with wind sway */
    var sway=Math.sin(ts/850)*.025*(S&&S.weather==='wind'?2.4:1);
    [[-18,h+18,165],[w+22,h+20,150]].forEach(function(q,i){
      var im=spriteReady(night?'palm-night':'palm-day');if(!im)return;
      ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(sway*(i?-1:1));ctx.globalAlpha=.58;
      var pw=q[2],ph=pw*im.naturalHeight/im.naturalWidth;
      ctx.drawImage(im,-pw/2,-ph,pw,ph);ctx.restore();});
    /* birds + ambient dust */
    if(!night&&!(S&&S.weather==='rain')){
      ctx.strokeStyle='rgba(50,60,80,.72)';ctx.lineWidth=2;ctx.lineCap='round';
      birds.forEach(function(bd){bd.x+=bd.v;if(bd.x>1.1){bd.x=-.1;bd.y=.08+Math.random()*.14;}
        var bx=bd.x*w,by=bd.y*h+Math.sin(ts/500+bd.ph)*5,fl=Math.sin(ts/130+bd.ph)*5;
        ctx.beginPath();ctx.moveTo(bx-9,by+fl);ctx.quadraticCurveTo(bx-3,by-4,bx,by);ctx.quadraticCurveTo(bx+3,by-4,bx+9,by+fl);ctx.stroke();});
    }
    ctx.fillStyle=night?'rgba(255,230,170,.35)':'rgba(255,240,200,.42)';
    for(var di=0;di<34;di++){
      var dx=(di*173+ts*.012*(S&&S.weather==='wind'?5:1))%(w+40)-20;
      var dy=h*.28+((di*97+Math.sin(ts/900+di)*18)%(h*.62));
      ctx.beginPath();ctx.arc(dx,dy,1.4+(di%3),0,6.29);ctx.fill();
    }
    if(S&&S.weather==='wind'){
      ctx.strokeStyle='rgba(238,214,170,.5)';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();
      for(var d=0;d<26;d++){var wx=((d*173+ts*.18)%(w+140))-70,wy=80+(d*43)%(h-180);ctx.moveTo(wx,wy);ctx.lineTo(wx+64,wy-10);}
      ctx.stroke();
    }
  }
  function drawCity(cv,ts){
    var ctx=cv.getContext('2d');if(!ctx)return;
    var W=cv.width,H=cv.height,dpr=cv._dpr||1;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var w=W/dpr,h=H/dpr,night=S&&(S.phase==='night'||S.phase==='result');
    var sunset=S&&S.day>=5&&!night;
    GFX.night=!!night;GFX.sunset=!!sunset;GFX.weather=S?S.weather:'clear';GFX.hour=S?(S.visualHour||10):10;GFX.ts=ts;
    var sky=ctx.createLinearGradient(0,0,0,h);
    if(night){sky.addColorStop(0,'#0b1330');sky.addColorStop(.55,'#22305c');sky.addColorStop(1,'#4a3a2c');}
    else if(S&&S.weather==='rain'){sky.addColorStop(0,'#4d6a86');sky.addColorStop(.55,'#8fa8a4');sky.addColorStop(1,'#c2ab80');}
    else if(sunset){sky.addColorStop(0,'#7d6bb8');sky.addColorStop(.42,'#e88a5a');sky.addColorStop(.75,'#f7c873');sky.addColorStop(1,'#dfae62');}
    else{sky.addColorStop(0,'#5db9ec');sky.addColorStop(.45,'#a8dcf5');sky.addColorStop(.72,'#f7d99a');sky.addColorStop(1,'#dfae62');}
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    /* stars / sun / moon */
    if(night){ctx.fillStyle='rgba(255,255,255,.9)';
      for(var si=0;si<70;si++){var sx=(si*137.5)%w,sy=(si*71.3)%(h*.4);ctx.globalAlpha=.35+((si*37)%60)/100;ctx.fillRect(sx,sy,2,2);}
      ctx.globalAlpha=1;
      var mg=ctx.createRadialGradient(w*.85,h*.12,0,w*.85,h*.12,70);mg.addColorStop(0,'rgba(245,237,208,.8)');mg.addColorStop(1,'rgba(245,237,208,0)');
      ctx.fillStyle=mg;ctx.beginPath();ctx.arc(w*.85,h*.12,70,0,6.29);ctx.fill();
      ctx.fillStyle='#f5edd0';ctx.beginPath();ctx.arc(w*.85,h*.12,19,0,6.29);ctx.fill();
      ctx.fillStyle='#22305c';ctx.beginPath();ctx.arc(w*.85+9,h*.12-5,16,0,6.29);ctx.fill();
    }else{
      var sunY=sunset?h*.3:h*.13;
      var sg=ctx.createRadialGradient(w*.85,sunY,0,w*.85,sunY,120);sg.addColorStop(0,sunset?'rgba(255,160,80,.95)':'rgba(255,242,168,.95)');sg.addColorStop(1,'rgba(255,220,130,0)');
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(w*.85,sunY,120,0,6.29);ctx.fill();
      ctx.fillStyle=sunset?'#ff9a4d':'#fff2a8';ctx.beginPath();ctx.arc(w*.85,sunY,27,0,6.29);ctx.fill();
    }
    /* clouds */
    clouds.forEach(function(c){
      c.x+=c.v;if(c.x>1.25)c.x=-.25;
      var cx=c.x*w,cy=c.y*h,s=c.s*(night?.8:1);
      ctx.fillStyle=night?'rgba(40,52,92,.75)':(S&&S.weather==='rain'?'rgba(90,105,120,.8)':'rgba(255,255,255,.88)');
      [[0,0,44],[38,6,34],[-40,8,32],[14,-14,32]].forEach(function(o){
        ctx.beginPath();ctx.ellipse(cx+o[0]*s,cy+o[1]*s,o[2]*s,o[2]*.42*s,0,0,6.29);ctx.fill();});
    });
    /* birds */
    if(!night&&!(S&&S.weather==='rain')){ctx.strokeStyle='rgba(50,60,80,.75)';ctx.lineWidth=2;ctx.lineCap='round';
      birds.forEach(function(bd){bd.x+=bd.v;if(bd.x>1.1){bd.x=-.1;bd.y=.08+Math.random()*.14;}
        var bx=bd.x*w,by=bd.y*h+Math.sin(ts/500+bd.ph)*5,fl=Math.sin(ts/130+bd.ph)*5;
        ctx.beginPath();ctx.moveTo(bx-9,by+fl);ctx.quadraticCurveTo(bx-3,by-4,bx,by);ctx.quadraticCurveTo(bx+3,by-4,bx+9,by+fl);ctx.stroke();});}
    /* Sinai mountain ranges (layered ridges) */
    function ridge(baseY,amp,color,seed){
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-20,h*baseY);
      var pts=[.1,.22,.34,.47,.6,.73,.86,1.02];
      pts.forEach(function(x,i){ctx.lineTo(w*x,h*(baseY-amp*[.55,.95,.4,1,.5,.85,.45,.7][(i+seed)%8]));});
      ctx.lineTo(w+20,h*(baseY+.1));ctx.lineTo(-20,h*(baseY+.1));ctx.closePath();ctx.fill();
    }
    ridge(.36,.15,night?'rgba(28,36,66,.95)':'rgba(146,96,74,.55)',2);
    /* granite facets + scree on the ridges (code-drawn) */
    for(var mf=0;mf<90;mf++){var mx=hash2(mf,71)*w,my=h*(.3+hash2(mf,73)*.17);
      ctx.strokeStyle=night?'rgba(160,180,230,.16)':'rgba(255,225,190,'+(.14+hash2(mf,79)*.2)+')';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx+14+hash2(mf,83)*30,my+16+hash2(mf,89)*22);ctx.stroke();
      ctx.strokeStyle=night?'rgba(10,14,34,.35)':'rgba(90,50,30,.28)';
      ctx.beginPath();ctx.moveTo(mx+8,my+4);ctx.lineTo(mx-6-hash2(mf,97)*18,my+22);ctx.stroke();}
    ridge(.42,.13,night?'rgba(38,46,80,.97)':'rgba(172,112,76,.78)',5);
    ridge(.47,.1,night?'rgba(52,58,92,1)':'rgba(198,138,88,.92)',0);
    ctx.save();
    ctx.translate(w/2+camera.x,h*.47+camera.y);ctx.scale(camera.zoom,camera.zoom);ctx.translate(0,-230);
    /* ground: heavy pre-rendered code-drawn terrain (noise/contours/wadi/scrub) */
    ctx.drawImage(terrainFor(night,sunset,S&&S.weather==='rain'),-1200,-330);
    /* light survey grid only — no plots, no labels, no suggested places */
    ctx.strokeStyle=night?'rgba(255,240,200,.025)':'rgba(122,82,37,.045)';ctx.lineWidth=1;
    for(var ggx=0;ggx<=11;ggx++){var ga=iso(ggx,0),gb=iso(ggx,9);ctx.beginPath();ctx.moveTo(ga[0],ga[1]);ctx.lineTo(gb[0],gb[1]);ctx.stroke();}
    for(var ggy=0;ggy<=9;ggy++){var gc=iso(0,ggy),gd=iso(11,ggy);ctx.beginPath();ctx.moveTo(gc[0],gc[1]);ctx.lineTo(gd[0],gd[1]);ctx.stroke();}
    /* dirt paths only between buildings the player actually placed */
    if(placed('hq')){
      var hqSt=bState('hq');
      BUILDINGS.forEach(function(b){
        if(b.id==='hq'||!placed(b.id))return;
        var st=bState(b.id),a=iso(hqSt.gx,hqSt.gy),bb=iso(st.gx,st.gy);
        ctx.strokeStyle='rgba(150,110,60,.38)';ctx.lineWidth=17;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(bb[0],bb[1]);ctx.stroke();
        ctx.strokeStyle='rgba(201,160,94,.5)';ctx.lineWidth=11;
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(bb[0],bb[1]);ctx.stroke();
        var pdx=bb[0]-a[0],pdy=bb[1]-a[1],pl=Math.hypot(pdx,pdy)||1,pxn=-pdy/pl,pyn=pdx/pl;
        ctx.strokeStyle='rgba(120,85,45,.45)';ctx.lineWidth=2.4;ctx.setLineDash([7,6]);
        [-4.5,4.5].forEach(function(off){ctx.beginPath();
          ctx.moveTo(a[0]+pxn*off,a[1]+pyn*off);ctx.lineTo(bb[0]+pxn*off,bb[1]+pyn*off);ctx.stroke();});
        ctx.setLineDash([]);
        ctx.fillStyle='rgba(110,78,40,.5)';
        for(var fp2=1;fp2<9;fp2++){var ff=fp2/9;
          ctx.beginPath();ctx.ellipse(a[0]+pdx*ff+pxn*(fp2%2?2.4:-2.4),a[1]+pdy*ff+pyn*(fp2%2?2.4:-2.4),2.6,1.4,Math.atan2(pdy,pdx),0,6.29);ctx.fill();}
      });
      diamond(ctx,hqSt.gx,hqSt.gy,1.7,1.25,night?'rgba(150,125,85,.55)':'rgba(240,214,160,.62)','rgba(138,100,36,.45)');
      flag(ctx,hqSt.gx,hqSt.gy-.25,86,1);
    }
    drawFence(ctx,night);
    if(placed('hq')&&bState('hq').level>0){var hs=bState('hq');lamp(ctx,hs.gx,hs.gy-1,.9,night);lamp(ctx,hs.gx,hs.gy+1,.9,night);lamp(ctx,hs.gx-1.2,hs.gy,.85,night);lamp(ctx,hs.gx+1.2,hs.gy,.85,night);}
    /* unified depth sort: buildings + palms + rocks by gx+gy */
    var drawList=BUILDINGS.filter(function(b){return placed(b.id);}).map(function(b){
      return {d:bState(b.id).gx+bState(b.id).gy,fn:function(){drawBuilding(ctx,b,ts,night);}};});
    [[.1,3.4,.95],[10.4,3,1],[3.2,-.1,.85],[7.8,8.6,.9],[.1,8.7,.85],[-1.8,11,1],[11.8,10.5,.95],[8.8,13.2,.9],[1,13.6,.85],[12.6,6,.9],[-2.4,6.2,.9]].forEach(function(q){
      drawList.push({d:q[0]+q[1],fn:function(){palm(ctx,q[0],q[1],q[2],ts);}});});
    [[2.8,5.9,.9],[6.5,1.7,.8],[9.9,5.9,1],[4,8.6,.85],[-1.2,9.5,1.1],[11.6,8.2,1],[6.8,10.8,.9]].forEach(function(q){
      drawList.push({d:q[0]+q[1],fn:function(){rock(ctx,q[0],q[1],q[2]);}});});
    drawList.sort(function(a,b){return a.d-b.d;}).forEach(function(o){o.fn();});
    if(placed('gate')&&(placed('hq')||placed('store'))&&(bState('store').level>0||bState('gate').level>0)){
      truck.t+=.0016*truck.dir;if(truck.t>1){truck.t=1;truck.dir=-1;}if(truck.t<0){truck.t=0;truck.dir=1;}
      var from=bState('gate'),to=bState(placed('hq')?'hq':'store');
      pickup(ctx,from.gx+(to.gx-from.gx)*truck.t,from.gy+(to.gy-from.gy)*truck.t,.8,truck.dir<0);
    }
    /* smoke / dust */
    smoke=smoke.filter(function(p){return p.a>.015;});
    smoke.forEach(function(p){p.y+=.75;p.r+=.28;p.a*=.968;var q=iso(p.gx,p.gy);
      var baseY=p.dust?q[1]-8:q[1]-104-p.y;
      var rg=ctx.createRadialGradient(q[0],baseY,0,q[0],baseY,p.r*2);
      rg.addColorStop(0,p.dust?'rgba(216,190,150,'+p.a+')':'rgba(248,248,248,'+p.a+')');rg.addColorStop(1,'rgba(248,248,248,0)');
      ctx.fillStyle=rg;ctx.beginPath();ctx.arc(q[0],baseY,p.r*2,0,6.29);ctx.fill();});
    var walkerN=housingTotal()>0?Math.min(18,Math.round((4+housingTotal()*4)*clamp(.4+S.people/420,.4,1.1)*(night?.4:1)*(S.weather==='rain'?.5:1))):0;
    var homeIds=['housing','housing2'].filter(function(id){return placed(id)&&bState(id).level>0;});
    if(homeIds.length)walkers.slice(0,walkerN).forEach(function(p,i){
      var hs=bState(homeIds[i%homeIds.length]);
      p.t+=p.sp*p.dir/28;if(p.t>1){p.t=1;p.dir=-1;}if(p.t<0){p.t=0;p.dir=1;}
      var q={p:[hs.gx-1,hs.gy+.8,hs.gx+1,hs.gy+.8],t:p.t,c:p.c,ph:p.ph,kid:p.kid,woman:p.woman};
      person(ctx,q,ts);
    });
    campLife(ctx,ts,night);
    /* foreground depth: near palms/rocks at frame edges (code-drawn) */
    palm(ctx,-3.4,12.6,1.5,ts);palm(ctx,14.2,12.2,1.4,ts);rock(ctx,-2.6,13.6,1.3);rock(ctx,13.6,13.8,1.2);
    ctx.restore();
    /* dynamic light wash by time of day */
    if(night){var nw=ctx.createLinearGradient(0,0,0,h);
      nw.addColorStop(0,'rgba(16,24,64,.34)');nw.addColorStop(.6,'rgba(20,28,70,.16)');nw.addColorStop(1,'rgba(30,24,60,.26)');
      ctx.fillStyle=nw;ctx.fillRect(0,0,w,h);}
    else if(sunset){var sw2=ctx.createLinearGradient(0,0,w,h);
      sw2.addColorStop(0,'rgba(255,140,60,.20)');sw2.addColorStop(.55,'rgba(255,170,90,.06)');sw2.addColorStop(1,'rgba(120,60,120,.16)');
      ctx.fillStyle=sw2;ctx.fillRect(0,0,w,h);}
    else if(!(S&&S.weather==='rain')){var dw=ctx.createRadialGradient(w*.85,h*.1,0,w*.85,h*.1,h*.9);
      dw.addColorStop(0,'rgba(255,240,190,.20)');dw.addColorStop(1,'rgba(255,240,190,0)');
      ctx.fillStyle=dw;ctx.fillRect(0,0,w,h);}
    /* drifting dust motes in the light */
    ctx.fillStyle=night?'rgba(255,230,170,.4)':'rgba(255,242,205,.5)';
    for(var dm=0;dm<42;dm++){var dmx=(dm*173+ts*.014*(S&&S.weather==='wind'?5:1))%(w+40)-20;
      var dmy=h*.3+((dm*97+Math.sin(ts/900+dm)*16)%(h*.58));
      ctx.beginPath();ctx.arc(dmx,dmy,1.2+(dm%3)*.7,0,6.29);ctx.fill();}
    drawCityOverlays(ctx,cv,ts,w,h,night,sunset);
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
        else if(action==='book')openBook();
        else if(action==='book-prev')openBook(bookPage-1);
        else if(action==='book-next')openBook(bookPage+1);
        else if(action==='book-goto')openBook(+btn.dataset.i);
        else if(action==='reports')openReports();
        else if(action==='world')openWorld();
        else if(action==='camp-coop'){
          saveCampPublic();
          var openCoop=(typeof window!=='undefined'&&(window.openCampCoop||window.c7OpenCampCoop))||null;
          if(openCoop){ stopMap(); openCoop(); }
          else toast('خريطة المخيمات مش متاحة دلوقتي');
        }
        else if(action==='open-building'){demolishArm=null;openBuilding(id);}
        else if(action==='place-building')startPlacement(id,false);
        else if(action==='move-building')startPlacement(id,true);
        else if(action==='demolish-building')demolishBuilding(id);
        else if(action==='maintain-building')maintainBuilding(id);
        else if(action==='cancel-place')cancelPlacement();
        else if(action==='upgrade')startConstruction(id);
        else if(action==='collect')collectBuilding(id,btn);
        else if(action==='claim')claimQuest(id);
        else if(action==='committee-opt'){
          var ci=+btn.dataset.i;
          if(S.committeeSel!==ci){S.committeeSel=ci;openReports();}
          else applyCommittee(ci);
        }
        else if(action==='flag-color'){
          S.flagColor=btn.dataset.color;
          Array.prototype.forEach.call(document.querySelectorAll('.emp-swatch'),function(b){b.classList.toggle('sel',b.dataset.color===S.flagColor);});
        }
        else if(action==='start-camp'){
          var inp=elG('campNameInput');
          var nm=inp?inp.value.trim().slice(0,28):'';
          if(nm)S.campName=nm;
          try{localStorage.setItem('code7-camp-prefs-'+userId(),JSON.stringify({name:S.campName,flag:S.flagColor}));}catch(err){}
          closePanel(); if(currentEvent)S.eventDueAt=nowMs()+90000; saveCampPublic(); toast('أهلًا بيك في '+S.campName+' — القرار قرارك، والكتاب معاك');
        }
        else if(action==='endless'){
          S.endless=true; S.day=7; S.phase='city'; closePanel(); startDay();
          toast('الوضع المفتوح: أحداث جديدة كل يوم');
        }
        else if(action==='finish-endless'){closePanel();renderResult();}
        else if(action==='expedition')sendExpedition(id);
        else if(action==='main-action'){ if(S.phase==='result')return; if(S.nightReady)endDay(); else openEvent(); }
        else if(action==='zoom-in')camera.zoom=clamp(camera.zoom*1.18,.38,1.35);
        else if(action==='zoom-out')camera.zoom=clamp(camera.zoom/1.18,.38,1.35);
        else if(action==='center'){camera={x:-42,y:115,zoom:.5};}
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
          if(!S.endless&&S.day>=S.maxDay)renderResult();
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
        if(placingId||movingId){var gp=unproject(cv,x,y);click();placeAt(gp.gx,gp.gy);drag=null;return;}
        var hit=null,best=1e9;
        BUILDINGS.filter(function(b){return placed(b.id);}).forEach(function(b){
          if(b._bubble&&Math.hypot(x-b._bubble[0],y-b._bubble[1])<30){hit={collect:b.id};best=-1;return;}
          var p=projectBuilding(cv,b),d=Math.hypot(x-p[0],y-(p[1]-28*camera.zoom));
          if(d<best){best=d;hit={building:b.id};}
        });
        if(hit&&hit.collect){click();collectBuilding(hit.collect,{getBoundingClientRect:function(){return {left:e.clientX-15,top:e.clientY-15,width:30,height:30};}});}
        else if(hit&&best<72){click();openBuilding(hit.building);}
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
      events:EVENTS,extraEvents:EXTRA_EVENTS,buildings:BUILDINGS,photoReady:photoReady,
      buildTime:buildTime,constructingCount:constructingCount,bookPages:BOOK_PAGES,bookUnlocked:bookUnlocked,openBook:openBook,builtCount:builtCount,
      capacities:capacities,sphereCheck:sphereCheck,rankOf:rankOf,startConstruction:startConstruction,startPlacement:startPlacement,placeAt:placeAt,demolishBuilding:demolishBuilding,spatialLessons:spatialLessons,endDay:endDay,realismNight:realismNight,forecastText:forecastText,maintainBuilding:maintainBuilding,conditionOf:conditionOf,placed:placed,storageCaps:storageCaps,maxBuildTeams:maxBuildTeams,communities:communities,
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
