/* CODE 7 — نقاش صورة قصاد صورة (v59, Mohamed 2026-12-17)
   Module: avatar.js — self-contained IIFE, self-registering (weekly/campsim pattern).
   الصورة الشخصية نفسها هي أفاتار اللاعب: بتتعرض زي ما هي بإطار نظيف بس،
   من غير أي رسم فوقها. رفع/حذف الصورة من «حسابي» فقط
   (profile.js هو المسؤول الوحيد عنها، بموافقة صريحة، وتخزين محلي على
   الجهاز — الصورة ما بتطلعش بره الجهاز). مفيش بلاطة/خيار أفاتار في أي
   قائمة؛ النقاش متاح من كارت في «حسابي» ومن شريط الصورتين اللي بيظهر
   فوق فقاعات المتطوعين (دوس عليه يفتح النقاش مع نفس المتطوع).
   DUO SCENE: player photo vs volunteer photo facing each other, speech
   bubble over the speaker, talking bob + equaliser while the volunteer's
   REAL recorded line plays (existing audio/*.mp3, volunteers consented),
   player picks a reply (two taps: preview «ردك: …» then confirm), player
   bubble shows, volunteer reacts with their recorded explanation/golden
   line. Encounters: Hassan (free training, BANK), Reema (quick, SIM),
   Nour (season 3, H-31x), Haneen (seasons, H-001..). Haneen's face/voice
   untouched; her full greeting only inside her own account (isLeader()).
   The duo is a fixed overlay: the screen underneath (حسابي or a live
   episode bubble) is never hidden or torn down, so «رجوع» lands exactly
   where the player was. Registration frozen; no Ez/JARVIS branding. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var escA = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function myName() { try { return (typeof ME !== 'undefined' && ME && ME.name) ? ME.name : 'إنت'; } catch (e) { return 'إنت'; } }
  function myInitial() { var n = myName().trim(); return n ? n.charAt(0) : '؟'; }
  /* the player's own photo, clean and original — owned by profile.js.
     Never read the old composited key here: if profile.js is missing we
     show no photo rather than a drawn-over one. */
  function getPhoto() {
    try { if (window.C7Profile && typeof C7Profile.photo === 'function') return C7Profile.photo(); } catch (e) {}
    return null;
  }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  /* drawn line icons — no emoji in the duo surfaces */
  function ico(paths) {
    return '<svg class="duo-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var ICO_CHAT = ico('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>');
  var ICO_PIN = ico('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>');
  var ICO_AGAIN = ico('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>');
  var ICO_HOME = ico('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>');
  function stopAudio() { try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {} }

  /* ================= duo encounters (real recorded lines) ================= */
  var PEOPLE = {
    hassan: { name: 'حسن', role: 'متطوع التدريب الحر', img: 'assets/hassan-approve.webp', imgTalk: 'assets/hassan-explain.webp', scene: 'ساحة تدريب الفرع',
      open: { id: null, text: 'أنا حسن، معاك في التدريب الحر. قبل ما نبدأ: مصاب بصدمة واشتباه إصابة داخلية وحالته بتسوء — تعمل إيه؟' },
      replies: [
        { t: 'أدفّيه وأطمّنه وأتصل بـ١٢٣، من غير أكل أو شرب', ok: true },
        { t: 'أدّيه ماء وسكر عشان يفوق', ok: false },
        { t: 'أقعّده وأخليه يتحرك شوية', ok: false }],
      reactOk: { id: 'BANK-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      reactBad: { id: 'BANK-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      gold: { id: 'BANK-01-G', text: 'دفّي، طمّن، واتصل ١٢٣.' } },
    reema: { name: 'ريما', role: 'متطوعة المواقف السريعة', img: 'assets/reema-approve.webp', imgTalk: 'assets/reema-explain.webp', scene: 'موقف سريع — القرار قبل ما الوقت يخلص',
      open: { id: null, text: 'أنا ريما، معاك في المواقف السريعة. مصاب بصدمة واشتباه إصابة داخلية — أول تصرف؟' },
      replies: [
        { t: 'تدفئة وطمأنة واتصال بـ١٢٣ فورًا', ok: true },
        { t: 'ماء وسكر بسرعة', ok: false },
        { t: 'أسيبه لحد ما حالته تستقر', ok: false }],
      reactOk: { id: 'SIM-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      reactBad: { id: 'SIM-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      gold: { id: 'SIM-01-G', text: 'دفّي، طمّن، واتصل ١٢٣.' } },
    malak: { name: 'ملك', role: 'متطوعة الموسم الأول', img: 'assets/malak-approve.webp', imgTalk: 'assets/malak-explain.webp', scene: 'الشارة — الموسم الأول',
      open: { id: null, text: 'أنا ملك، معاك في الموسم الأول. واحد عرض عليك فلوس مقابل خدمة الهلال — تعمل إيه؟' },
      replies: [
        { t: 'أرفض بأدب، الخدمة بلا مقابل', ok: true },
        { t: 'آخدها لو النية كويسة', ok: false },
        { t: 'آخدها وأتصرف فيها بنفسي', ok: false }],
      reactOk: { id: 'H-114', text: 'أيوة كده، كلمة شكر منه تكفينا والخدمة بتفضل بلا مقابل على طول.' },
      reactBad: { id: 'H-115', text: 'خد بالك، مهما كانت النية كويسة المتطوع ما بياخدش أي مقابل ولا بيتصرف في فلوس من غير إجراء رسمي.' },
      gold: null },
    gharam: { name: 'غرام', role: 'متطوعة الموسم الثاني', img: 'assets/gharam-approve.webp', imgTalk: 'assets/gharam-explain.webp', scene: 'السيل — الموسم الثاني',
      open: { id: null, text: 'أنا غرام، معاك في الموسم الثاني. رسالة مجهولة على واتساب بتقول «السد انهار! اهربوا!» والناس بتبعتها لبعض — تعمل إيه؟' },
      replies: [
        { t: 'أتأكد من مصدر رسمي قبل ما أنشر أي حاجة', ok: true },
        { t: 'أعيد إرسالها بسرعة عشان أنقذ الناس', ok: false },
        { t: 'أتجاهلها خالص وما أعملش حاجة', ok: false }],
      reactOk: { id: 'H-210', text: 'عاش! الشائعة بتقتل زي السيل بالظبط — اتأكد، وبعدين انشر المعلومة الصحيحة بس!' },
      reactBad: { id: 'H-211', text: 'خد بالك! إعادة الإرسال من غير تأكد ممكن تعمل ذعر وزحمة تعطّل الإنقاذ!' },
      gold: null },
    nour: { name: 'نور', role: 'متطوعة الموسم الثالث', img: 'assets/nour-approve.webp', imgTalk: 'assets/nour-explain.webp', scene: 'ليلة على الدائري — الموسم الثالث',
      open: { id: null, text: 'أنا نور، معاك في الموسم الثالث. حادثة على الدائري وفيه ناقلة وقود — أول سؤال تسأله قبل ما تقرّب؟' },
      replies: [
        { t: 'الناقلة شايلة إيه؟ الحمولة الأول', ok: true },
        { t: 'عدد المصابين كام وندخل على طول', ok: false },
        { t: 'مين السواق وفين راح', ok: false }],
      reactOk: { id: 'H-310', text: 'أيوه كده! أول سؤال في أي ناقلة وقود: شايلة إيه؟ — الحمولة هي اللي بتحدد كل قرار بعد كده!' },
      reactBad: { id: 'H-311', text: 'خد بالك! عدد المصابين مهم، بس لو دخلت على مادة خطرة وانت مش عارفها — ممكن تبقى انت المصاب الجاي!' },
      gold: null },
    rahma: { name: 'رحمة', role: 'متطوعة الموسم الرابع', img: 'assets/rahma-approve.webp', imgTalk: 'assets/rahma-explain.webp', scene: '٣:٠٩ — الموسم الرابع',
      open: { id: null, text: 'أنا رحمة، معاك في الموسم الرابع. الأرض بتهتز دلوقتي وانت في مقر الفرع — تعمل إيه؟' },
      replies: [
        { t: 'انبطح، غطّي راسي، واتمسّك تحت مكتب ثابت لحد ما الاهتزاز يقف', ok: true },
        { t: 'أجري على السلم وأنزل بسرعة قبل هزة تانية', ok: false },
        { t: 'أقف تحت حلق الباب وأستنى', ok: false }],
      reactOk: { id: 'H-410', text: 'أيوه كده! الجرى وقت الاهتزاز هو اللي بيوقّع الناس على السلالم وتحت الزجاج — انبطح، غطّي، اتمسّك… وبعد ما يقف، اتحرك!' },
      reactBad: { id: 'H-411', text: 'وقّف! السلم وقت الهزة مصيدة، وحلق الباب مش حماية في المباني الحديثة — مكانك تحت غطا ثابت لحد ما الأرض تسكت!' },
      gold: null },
    hana: { name: 'هنا', role: 'متطوعة الإنعاش', img: 'assets/hana-approve.webp', imgTalk: 'assets/hana-explain.webp', scene: 'محاكاة الإنعاش القلبي الرئوي',
      open: { id: null, text: 'أنا هنا، معاك في محاكاة الإنعاش. مصاب واقع ومش بيستجيب ومش بيتنفس طبيعي — أول حاجة تعملها إيه؟' },
      replies: [
        { t: 'أطلب الإسعاف ١٢٣ وأبدأ ضغطات على نص الصدر ١٠٠–١٢٠ في الدقيقة', ok: true },
        { t: 'أستنى أشوف هيفوق لوحده ولا لأ', ok: false },
        { t: 'أدّيه مية وسكر عشان يفوق', ok: false }],
      reactOk: { id: 'CPR-R14', text: 'تمام، اثبت على كده — إيقاع وعمق مظبوطين.' },
      reactBad: { id: 'CPR-R11', text: 'اضغط لتحت بجد وافضل دايس لحد ما الصدر ينزل ٥–٦ سم — اللمسة السريعة مش بتوصل دم.' },
      gold: { id: 'CPR-R20', text: 'تمام، كده صح — كمّل بنفس الإيقاع.' } },
    haneen: { name: 'القائدة حنين', role: 'قائدة المهمة', img: 'assets/haneen-welcome.webp', imgTalk: 'assets/haneen-focus.webp', scene: 'غرفة عمليات الفرع',
      open: { id: 'H-001', text: 'أهلًا بيك في الميدان. أنا حنين، قائدة المهمة.' },
      replies: [
        { t: 'جاهز يا قائدة، معاكي في الفريق', ok: true },
        { t: 'لسه بتعلم، علّميني خطوة خطوة', ok: true },
        { t: 'هقرر لوحدي من غير ما أرجع لحد', ok: false }],
      reactOk: { id: 'H-002', text: 'ومن اللحظة دي، إنت واحد من فريقي.' },
      reactBad: { id: 'H-014', text: 'افتكر: سلامتك الأول، وبعدين سلامة غيرك.' },
      gold: { id: 'H-007', text: 'يلا. المهمة بدأت.' } }
  };
  function leaderFull() { try { return (typeof isLeader === 'function') && isLeader(); } catch (e) { return false; } }
  function personName(key) {
    var p = PEOPLE[key];
    return (key === 'haneen' && leaderFull()) ? 'ق. حنين المنجي — قائدة المهمة' : p.name + ' — ' + p.role;
  }

  /* ================= CSS (clean frame only — nothing drawn on the photo) ================= */
  var css = document.createElement('style');
  css.textContent =
    '#scr-duo{position:fixed;inset:0;z-index:90;overflow-y:auto;padding:0;background:radial-gradient(120% 90% at 50% 0%,#26262f 0%,#141419 55%,#0c0c10 100%)}' +
    '.av-wrap{max-width:520px;margin:0 auto;padding:10px 12px 22px}' +
    '#duoBody .topbar{margin:-10px -12px 12px}' +
    '.duo-ico{width:18px;height:18px;vertical-align:-3px;margin-inline-end:6px;color:#ffd97a;flex:none}' +
    '.duo-scene{position:relative;border-radius:18px;background:radial-gradient(120% 90% at 50% 18%,#33333f 0%,#1a1a21 55%,#0e0e12 100%);border:1px solid #33333d;padding:10px}' +
    '.duo-scene .duo-place{display:flex;align-items:center;justify-content:center;gap:2px;font-size:12px;color:#ffd97a;font-weight:800;margin-bottom:8px}' +
    '.duo-place .duo-ico{width:14px;height:14px;vertical-align:0}' +
    '.duo-actors{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin-top:12px;padding:0 2px}' +
    '.duo-actor{flex:1 1 0;min-width:0;text-align:center;transition:transform .35s,filter .35s;filter:saturate(.75) brightness(.82)}' +
    '.duo-actor img{width:100%;aspect-ratio:1/1.02;object-fit:cover;object-position:center 15%;border-radius:14px 14px 0 0;border:2px solid rgba(212,164,55,.55);border-bottom:0;display:block;background:#101013}' +
    '.duo-actor .duo-initial{width:100%;aspect-ratio:1/1.02;border-radius:14px 14px 0 0;border:2px solid rgba(212,164,55,.55);border-bottom:0;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:800;color:#ffd97a;background:linear-gradient(145deg,#3a3a44,#1d1d24)}' +
    '.duo-actor .duo-name{background:rgba(0,0,0,.65);color:#fff;font-weight:800;font-size:12.5px;padding:5px 4px;border-radius:0 0 12px 12px;line-height:1.35}' +
    '.duo-actor .duo-name small{display:block;color:#ffb3ba;font-size:11px;font-weight:700}' +
    '.duo-actor.talking{filter:none;transform:translateY(-3px) scale(1.02)}' +
    '.duo-actor.talking img,.duo-actor.talking .duo-initial{border-color:#d4a437;animation:duoBob .55s ease-in-out infinite alternate}' +
    '@keyframes duoBob{from{transform:translateY(0)}to{transform:translateY(-3px)}}' +
    '.duo-bubble{position:relative;margin:0 2px;min-height:64px;background:#fff;color:#16161c;border-radius:14px;padding:9px 13px;font-size:14.5px;line-height:1.55;font-weight:700;box-shadow:0 8px 22px rgba(0,0,0,.45)}' +
    '.duo-bubble:after{content:"";position:absolute;bottom:-8px;border:9px solid transparent;border-top-color:#fff;border-bottom:0}' +
    '.duo-bubble.from-vol:after{inset-inline-start:21%}' +
    '.duo-bubble.from-me{background:#ffe9ec}.duo-bubble.from-me:after{inset-inline-end:21%;border-top-color:#ffe9ec}' +
    '.duo-eq{display:inline-flex;gap:3px;vertical-align:middle;margin-inline-start:8px}' +
    '.duo-eq i{width:4px;height:12px;background:#e8112d;border-radius:2px;animation:duoEq .5s ease-in-out infinite alternate}' +
    '.duo-eq i:nth-child(2){animation-delay:.15s}.duo-eq i:nth-child(3){animation-delay:.3s}' +
    '@keyframes duoEq{from{transform:scaleY(.35)}to{transform:scaleY(1.15)}}' +
    '#duoBelow{margin-top:10px}' +
    '.duo-wait{color:#9a9aa8;font-weight:700;font-size:13px;text-align:center;margin:4px 0 0}' +
    '.duo-opts{display:grid;gap:8px;margin:8px 0 0}' +
    '.duo-opt{text-align:start;background:#1c1c24;border:1.5px solid #3a3a46;color:#f2f2f6;border-radius:14px;padding:11px 14px;font-size:14.5px;font-weight:700;line-height:1.5;cursor:pointer;width:100%}' +
    '.duo-opt.sel{border-color:#d4a437;background:rgba(212,164,55,.14);color:#ffe9b0}' +
    '.duo-pick{display:flex;align-items:center;gap:12px;text-align:start;background:#1c1c24;border:1.5px solid #3a3a46;color:#f2f2f6;border-radius:14px;padding:10px 12px;font-size:15px;font-weight:700;cursor:pointer;width:100%}' +
    '.duo-pick img{width:46px;height:56px;object-fit:cover;object-position:center 20%;border-radius:10px;border:1.5px solid rgba(212,164,55,.6);flex:none;background:#101013}' +
    '.duo-pick small{display:block;color:#c9c9d4;font-size:12px;font-weight:700;margin-top:2px}' +
    '.duo-strip{display:flex;align-items:center;gap:8px;margin:0 0 8px;background:rgba(255,255,255,.04);border:1px solid rgba(212,164,55,.35);border-radius:14px;padding:6px 10px;cursor:pointer;width:100%;text-align:start;font:inherit}' +
    '.duo-strip img{width:44px;height:55px;object-fit:cover;object-position:center 20%;border-radius:10px;border:1.5px solid rgba(212,164,55,.75);background:#101013}' +
    '.duo-strip .vs{display:inline-flex;color:#ffd97a}' +
    '.duo-strip .vs .duo-ico{width:20px;height:20px;margin:0}' +
    '.duo-strip .who2{font-size:12px;color:#c9c9d4;font-weight:700}' +
    '.duo-strip .who2 b{color:#ffe9b0}' +
    '@media (min-height:780px){.duo-actor img,.duo-actor .duo-initial{aspect-ratio:1/1.18}}';
  document.head.appendChild(css);

  /* ================= duo overlay screen ================= */
  function ensureDuo() {
    if (!$('scr-duo')) {
      var s = document.createElement('section');
      s.id = 'scr-duo'; s.className = 'screen hidden';
      s.innerHTML = '<div class="av-wrap" id="duoBody"></div>';
      document.body.appendChild(s);
    }
  }
  function openOverlay() { ensureDuo(); $('scr-duo').classList.remove('hidden'); $('scr-duo').scrollTop = 0; }
  function closeDuo() {
    stopAudio();
    var s = $('scr-duo'); if (s) s.classList.add('hidden');
    DUO = null;
  }

  /* ================= duo scene ================= */
  var DUO = null;
  function playLine(id) {
    try { if (id && typeof lineAudio === 'function') return lineAudio(id); } catch (e) {}
    return null;
  }
  function startDuo(key) {
    if (!PEOPLE[key]) return;
    stopAudio();               /* never talk over the bubble we came from */
    DUO = { key: key, p: PEOPLE[key], step: 0, sel: -1 };
    openOverlay(); renderDuo();
    speakVol(DUO.p.open, function () { showReplies(); });
  }
  function duoStageHTML() {
    var p = DUO.p, photo = getPhoto();
    var volName = (DUO.key === 'haneen' && leaderFull()) ? 'ق. حنين المنجي' : p.name;
    return '<div class="topbar"><button class="btn btn-dark small" id="duoBack">‹ رجوع</button><b>' + ICO_CHAT + 'نقاش مع ' + escA(volName) + '</b></div>' +
      '<div class="duo-scene"><div class="duo-place">' + ICO_PIN + escA(p.scene) + '</div>' +
      '<div class="duo-bubble from-vol" id="duoBubble"></div>' +
      '<div class="duo-actors">' +
      '<div class="duo-actor" id="duoVol"><img src="' + p.img + '" alt="' + escA(p.name) + '"><div class="duo-name">' + escA(volName) + '<small>' + escA(p.role) + '</small></div></div>' +
      '<div class="duo-actor" id="duoMe">' +
      (photo ? '<img src="' + photo + '" alt="صورتك الشخصية">'
             : '<div class="duo-initial">' + escA(myInitial()) + '</div>') +
      '<div class="duo-name">' + escA(myName()) + '<small>' + (photo ? 'صورتك الشخصية' : 'حط صورتك من «حسابي» عشان تبقى دي صورتك') + '</small></div></div>' +
      '</div></div><div id="duoBelow"><p class="duo-wait">اسمعه للآخر… وبعدين اختار ردك</p></div>';
  }
  function renderDuo() {
    $('duoBody').innerHTML = duoStageHTML();
    $('duoBack').onclick = function () { click(); closeDuo(); };
  }
  /* person picker — only inside the duo flow / from «حسابي», never a menu tile */
  function renderPicker() {
    ensureDuo();
    var photo = getPhoto();
    $('duoBody').innerHTML =
      '<div class="topbar"><button class="btn btn-dark small" id="duoBack">‹ رجوع</button><b>' + ICO_CHAT + 'نقاش صورة قصاد صورة</b></div>' +
      '<p style="color:#c9c9d4;line-height:1.8;font-size:14px">' +
      (photo ? 'صورتك الشخصية قصاد صورة المتطوع، بيكلمك بصوته الحقيقي وانت ترد عليه.'
             : 'بيكلمك المتطوع بصوته الحقيقي وانت ترد عليه. ولو حطيت صورتك الشخصية من «حسابي» هتظهر قصاده زي ما هي.') +
      '</p><div class="duo-opts" id="duoPeople">' +
      Object.keys(PEOPLE).map(function (k) {
        var p = PEOPLE[k];
        return '<button class="duo-pick" data-person="' + k + '"><img src="' + p.img + '" alt="' + escA(p.name) + '">' +
          '<span>نقاش مع ' + escA(personName(k)) + '<small>' + escA(p.scene) + '</small></span></button>';
      }).join('') + '</div>';
    $('duoBack').onclick = function () { click(); closeDuo(); };
    $('duoPeople').querySelectorAll('[data-person]').forEach(function (btn) {
      btn.onclick = function () { click(); startDuo(btn.dataset.person); };
    });
  }
  function setTalking(who) {
    var v = $('duoVol'), m = $('duoMe');
    if (v) v.classList.toggle('talking', who === 'vol');
    if (m) m.classList.toggle('talking', who === 'me');
    var img = v && v.querySelector('img');
    if (img && DUO) img.src = who === 'vol' ? DUO.p.imgTalk : DUO.p.img;
  }
  function bubble(who, text, eq) {
    var b = $('duoBubble'); if (!b) return;
    b.className = 'duo-bubble ' + (who === 'vol' ? 'from-vol' : 'from-me');
    b.innerHTML = escA(text) + (eq ? '<span class="duo-eq"><i></i><i></i><i></i></span>' : '');
    setTalking(who);
  }
  function speakVol(line, done) {
    bubble('vol', line.text, !!line.id);
    var aud = playLine(line.id);
    var finished = false;
    function fin() { if (finished) return; finished = true; setTalking(null); var b = $('duoBubble'); if (b) b.querySelectorAll('.duo-eq').forEach(function (e) { e.remove(); }); if (done) done(); }
    if (aud) {
      aud.addEventListener('ended', fin, { once: true });
      aud.addEventListener('playfailed', function () { setTimeout(fin, 1400); }, { once: true });
      setTimeout(fin, 16000);           // safety net only
      var bub = $('duoBubble');
      if (bub) bub.onclick = function () { try { if (typeof skipLine === 'function') skipLine(); } catch (e) {} fin(); };
    } else setTimeout(fin, Math.min(2200, Math.max(1200, line.text.length * 28)));   /* silent opener: readable pause, not a wait */
  }
  function showReplies() {
    var below = $('duoBelow'); if (!below || !DUO) return;
    DUO.sel = -1;
    below.innerHTML = '<p style="color:#c9c9d4;font-weight:700;font-size:13.5px;margin:0">ردك — دوس مرة للمعاينة ومرة للتأكيد:</p>' +
      '<div class="duo-opts">' + DUO.p.replies.map(function (r, i) {
        return '<button class="duo-opt" data-i="' + i + '">' + escA(r.t) + '</button>';
      }).join('') + '</div>';
    below.querySelectorAll('.duo-opt').forEach(function (btn) {
      btn.onclick = function () {
        var i = +btn.dataset.i; click();
        if (DUO.sel !== i) {                       // tap 1: preview in my bubble
          DUO.sel = i;
          below.querySelectorAll('.duo-opt').forEach(function (x) { x.classList.toggle('sel', x === btn); });
          bubble('me', 'ردك: ' + DUO.p.replies[i].t, false);
        } else {                                   // tap 2: confirm, volunteer reacts
          var r = DUO.p.replies[i];
          below.innerHTML = '<p class="duo-wait">بيرد عليك…</p>';
          bubble('me', r.t, false);
          setTimeout(function () {
            speakVol(r.ok ? DUO.p.reactOk : DUO.p.reactBad, function () {
              if (DUO.p.gold) speakVol(DUO.p.gold, duoEnd); else duoEnd();
            });
          }, 1100);
        }
      };
    });
  }
  function duoEnd() {
    var below = $('duoBelow'); if (!below) return;
    below.innerHTML = '<div class="duo-opts">' +
      '<button class="duo-opt" id="duoAgain">' + ICO_AGAIN + 'نقاش تاني</button>' +
      '<button class="duo-opt" id="duoHome">' + ICO_HOME + 'الرئيسية</button></div>';
    $('duoAgain').onclick = function () { click(); stopAudio(); DUO = null; renderPicker(); $('scr-duo').scrollTop = 0; };
    $('duoHome').onclick = function () {
      click(); closeDuo();
      try { if (typeof setTab === 'function') setTab('home'); else if (typeof show === 'function') show('scr-home'); } catch (e) {}
    };
  }

  /* ===== existing sections: tappable photo-vs-photo strip above bubbles ===== */
  function volFromImg(img) {
    if (!img) return null;
    if (/^hassan-/.test(img)) return 'hassan';
    if (/^reema-/.test(img)) return 'reema';
    if (/^nour-/.test(img)) return 'nour';
    if (/^malak-/.test(img)) return 'malak';
    if (/^gharam-/.test(img)) return 'gharam';
    if (/^rahma-/.test(img)) return 'rahma';
    if (/^hana-/.test(img)) return 'hana';
    if (/^haneen-/.test(img)) return 'haneen';
    return null;
  }
  try {
    if (typeof setBubble === 'function' && !setBubble.__duoWrapped) {
      var _sb = setBubble;
      var wrapped = function (container, line, img) {
        var r = _sb.apply(this, arguments);
        try {
          var photo = getPhoto(), key = volFromImg(img);
          if (container && container.parentNode) {
            var prev = container.previousElementSibling;
            if (prev && prev.classList && prev.classList.contains('duo-strip')) prev.remove();
            if (photo && key) {
              var p = PEOPLE[key];
              var strip = document.createElement('button');
              strip.type = 'button';
              strip.className = 'duo-strip';
              strip.setAttribute('aria-label', 'ابدأ نقاش صورة قصاد صورة مع ' + p.name);
              strip.innerHTML = '<img src="' + photo + '" alt="صورتك الشخصية"><span class="vs">' + ICO_CHAT + '</span>' +
                '<img src="' + p.img + '" alt="' + escA(p.name) + '">' +
                '<span class="who2">' + escA(myName()) + ' × ' + escA(p.name) + ' — ' + escA(p.role) + '<br><b>دوس وادخل نقاش معاه بصوته الحقيقي</b></span>';
              strip.onclick = function () { click(); startDuo(key); };
              container.parentNode.insertBefore(strip, container);
            }
          }
        } catch (e) {}
        return r;
      };
      wrapped.__duoWrapped = true;
      setBubble = wrapped;
    }
  } catch (e) {}

  /* ================= entry point: «حسابي» only — no menu tile anywhere ================= */
  function injectAccountCard() {
    var prof = $('panel-profile');
    if (!prof) return false;
    /* refresh in place when login/photo state changes (leader name is
       account-only, and the hint text depends on having a photo) */
    var sig = (getPhoto() ? 'photo' : 'nophoto') + '|' + (leaderFull() ? 'leader' : 'player');
    var existing = $('duoProfileCard');
    if (existing && existing.dataset.sig === sig) return true;
    var card = existing || document.createElement('div');
    card.className = 'card'; card.id = 'duoProfileCard'; card.dataset.sig = sig;
    var photo = getPhoto();
    card.innerHTML = '<h3>' + ICO_CHAT + 'نقاش صورة قصاد صورة</h3>' +
      '<p style="color:#c9c9d4;line-height:1.7">' +
      (photo ? 'صورتك الشخصية قصاد صورة المتطوع، بيكلمك بصوته الحقيقي وانت ترد عليه.'
             : 'قابل المتطوعين وقائدة المهمة وكلّمهم بصوتهم الحقيقي. حط صورتك الشخصية من فوق وهتظهر قصادهم زي ما هي.') +
      '</p><div class="duo-opts" style="margin:10px 0 2px">' +
      Object.keys(PEOPLE).map(function (k) {
        var p = PEOPLE[k];
        return '<button class="duo-pick" data-person="' + k + '"><img src="' + p.img + '" alt="' + escA(p.name) + '">' +
          '<span>نقاش مع ' + escA(personName(k)) + '<small>' + escA(p.scene) + '</small></span></button>';
      }).join('') + '</div>';
    if (!existing) {
      var slot = $('pfSlot');
      if (slot && slot.parentNode === prof) prof.insertBefore(card, slot.nextSibling);
      else prof.insertBefore(card, prof.children[1] || null);
    }
    card.querySelectorAll('[data-person]').forEach(function (btn) {
      btn.onclick = function () { click(); startDuo(btn.dataset.person); };
    });
    return true;
  }
  injectAccountCard();
  setInterval(injectAccountCard, 1500);   /* cheap: rebuilds only on state change */

  window.C7Avatar = {
    get: getPhoto,
    open: function () { stopAudio(); openOverlay(); renderPicker(); },
    duo: startDuo,
    close: closeDuo,
    people: PEOPLE
  };
})();
