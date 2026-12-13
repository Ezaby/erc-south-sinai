/* CODE 7 — ألعاب تدريبية سريعة: فرز المصابين (START) + رتّب تحت الضغط (ترتيب خطوات بمؤقّت)
   Module: minigames.js — self-contained. Screen: scr-games, body: gamesBody, button: btnGames.
   Session-local + localStorage bests only. Points go through window.c7Award (defined by lab.js) when available. */
(function () {
  'use strict';
  try { if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-games') === -1) SCREENS.push('scr-games'); } catch (e) {}

  /* ---------- minimal extra CSS (everything else reuses index.html classes) ---------- */
  try {
    var st = document.createElement('style');
    st.textContent =
      '@keyframes mgShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-4px)}}' +
      '.mg-shake{animation:mgShake .4s ease}' +
      '.mg-cats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}' +
      '.mg-cats .btn{margin-top:0}' +
      '.mg-timer-low{background:var(--bad) !important}';
    document.head.appendChild(st);
  } catch (e) {}

  /* ---------- helpers ---------- */
  var sh = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var body = function () { try { return el('gamesBody'); } catch (e) { return null; } };
  var key = function () { var uid = ''; try { uid = (typeof ME !== 'undefined' && ME) ? ME.userId : ''; } catch (e) {} return 'code7-games-' + uid; };
  var LS = function () {
    try { return Object.assign({ triage: 0, seq: {}, seqBest: {} }, JSON.parse(localStorage.getItem(key()) || '{}')); }
    catch (e) { return { triage: 0, seq: {}, seqBest: {} }; }
  };
  var save = function (L) { try { localStorage.setItem(key(), JSON.stringify(L)); } catch (e) {} };
  var note = function (n) { return n > 0 ? '+' + AR(n) + ' نقطة' : 'وصلت سقف النقاط الحرة النهارده — بكرة تتجدد'; };
  async function awardPts(n) {
    try {
      if (typeof window !== 'undefined' && typeof window.c7Award === 'function') return await window.c7Award(n);
    } catch (e) {}
    return 0;
  }
  var timer = null;
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  /* =====================================================================
     GAME A — TRIAGE (فرز المصابين) — START
     red 🔴 فوري / yellow 🟡 مؤجل / green 🟢 بسيط / resus 🟣 إنعاش فوري
     START: walking → green · not breathing: open airway → still none = resus
     (a dedicated rescuer starts CPR at once and does not stop until the
     ambulance arrives — nobody is ever written off),
     breathing after airway = red · RR > 30 = red · bad perfusion / uncontrolled
     bleeding = red · follows commands + normal vitals = yellow.
     sev = width % of the casualty state bar (lower = more critical).
     ===================================================================== */
  var CATS = {
    red:    { label: '🔴 فوري',        color: '#e8112d', sev: 22 },
    yellow: { label: '🟡 مؤجل',        color: '#d9a441', sev: 55 },
    green:  { label: '🟢 بسيط',        color: '#2fbf71', sev: 88 },
    resus:  { label: '🟣 إنعاش فوري',   color: '#6d28d9', sev: 4 }
  };
  var CASES = [
    { who: 'رجل، ٣٥ سنة', cat: 'green',
      obs: ['المشي: بيمشي لوحده وبيتكلم عادي', 'التنفس: ١٦ في الدقيقة، منتظم', 'النبض: كويس وامتلاء الشعيرات أقل من ثانيتين', 'النزيف: جرح سطحي في دراعه، واقف تقريبًا'],
      why: 'بيمشي وإصابته سطحية وكل علاماته طبيعية — في فرز START اللي بيمشي بيتصنّف بسيط 🟢.' },
    { who: 'ست، ٤٠ سنة', cat: 'red',
      obs: ['المشي: مش قادرة تمشي', 'التنفس: ٣٤ في الدقيقة، سريع وواضح عليه التعب', 'النبض: موجود', 'النزيف: جرح في رجلها مربوط ومسيطر عليه'],
      why: 'التنفس أكتر من ٣٠ في الدقيقة = فوري 🔴 حسب START، حتى لو النزيف مسيطر عليه.' },
    { who: 'رجل، ٥٠ سنة', cat: 'resus',
      obs: ['المشي: لا يمشي', 'التنفس: مفيش تنفس خالص', 'بعد فتح مجرى الهوا: لسه مفيش تنفس', 'الوعي: لا يستجيب لأي حاجة'],
      why: 'فاقد الوعي ولا يتنفس بعد فتح مجرى الهوا — ابدأ الإنعاش فورًا ومتوقّفش، وخصّص له مسعف، لحد ما الإسعاف يوصل. وباقي الفريق يكمّل فرز باقي المصابين — محدش بيتصنّف ميت ولا بنسيب حد.' },
    { who: 'طفل، ٦ سنين', cat: 'green',
      obs: ['المشي: بيمشي ورايح ناحية أمه', 'التنفس: بيبكي بصوت عالي وقوي', 'النبض: طبيعي', 'النزيف: خدوش بسيطة في إيده'],
      why: 'بيمشي والبكا العالي معناه مجرى هوا وتنفس كويسين — بسيط 🟢 (مع متابعة وتهدئة).' },
    { who: 'رجل، ٢٨ سنة', cat: 'red',
      obs: ['المشي: مش قادر يقف', 'التنفس: ٢٢ في الدقيقة', 'النبض: ضعيف وسريع، امتلاء الشعيرات أكتر من ثانيتين', 'النزيف: نزيف شديد من جرح غميق في الفخذ، مش واقف'],
      why: 'نزيف شديد مش مسيطر عليه ودورة دموية ضعيفة = فوري 🔴 — اضغط على النزيف وبلّغ واطلب نقل فوري.' },
    { who: 'ست مسنّة، ٧٠ سنة', cat: 'yellow',
      obs: ['المشي: مش قادرة تمشي', 'التنفس: ١٨ في الدقيقة، منتظم', 'النبض: كويس وامتلاء الشعيرات أقل من ثانيتين', 'الإصابة: كسر مقفول في الساق، واعية وبتتكلم وبتسمع الكلام'],
      why: 'تنفسها ودورتها الدموية كويسين وبتتبع الكلام، بس الكسر محتاج نقل وتثبيت — مؤجل 🟡.' },
    { who: 'رجل، ٣٣ سنة', cat: 'red',
      obs: ['المشي: مش قادر يمشي', 'التنفس: ٢٦ في الدقيقة، صوته مبحوح', 'النبض: موجود', 'الإصابة: حروق حوالي ٤٠٪ من جسمه، وسخام حوالين بقه ومناخيره'],
      why: 'حرق كبير مع علامات إصابة مجرى هوا (صوت مبحوح وسخام) = فوري 🔴 — خطر على التنفس ومحتاج نقل عاجل.' },
    { who: 'رجل، ٤٥ سنة', cat: 'red',
      obs: ['المشي: لا يمشي', 'التنفس: ١٠ في الدقيقة، بطيء وضعيف', 'النبض: موجود بس ضعيف', 'الوعي: فاقد الوعي تمامًا'],
      why: 'فاقد الوعي وتنفسه بطيء جدًا (١٠ في الدقيقة) = فوري 🔴 — افتح مجرى الهوا وتابع التنفس لحظة بلحظة.' },
    { who: 'بنت، ١٢ سنة', cat: 'yellow',
      obs: ['المشي: مش قادرة تمشي من الوجع', 'التنفس: ١٦ في الدقيقة، طبيعي', 'النبض: طبيعي وامتلاء الشعيرات أقل من ثانيتين', 'الإصابة: التواء في الكاحل متورّم، واعية وهادية'],
      why: 'علاماتها كلها طبيعية وواعية، بس مش قادرة تمشي — التواء محتاج تقييم ونقل هادي: مؤجل 🟡.' },
    { who: 'رجل، ٣٨ سنة', cat: 'yellow',
      obs: ['المشي: مش قادر يمشي', 'التنفس: ٢٤ في الدقيقة، منتظم', 'النبض: موجود وامتلاء الشعيرات أقل من ثانيتين', 'الإصابة: جرح غميق في البطن، واعي وبيتبع الكلام وبيرد عليك'],
      why: 'تنفسه ودورته الدموية ثابتين وبيتبع الكلام رغم خطورة الجرح — مؤجل 🟡 مع متابعة قريبة وبلاغ فوري لفريق النقل.' },
    { who: 'رضيع، ٨ شهور', cat: 'red',
      obs: ['المشي: رضيع — لا ينطبق', 'التنفس: مكانش بيتنفس خالص', 'بعد تعديل وضع الراس وفتح مجرى الهوا: بدأ يتنفس لوحده', 'النبض: موجود'],
      why: 'رجع يتنفس بعد فتح مجرى الهوا = فوري 🔴 حسب START — محتاج متابعة مستمرة ونقل فوري.' },
    { who: 'رجل، ٢٥ سنة', cat: 'green',
      obs: ['المشي: بيمشي لوحده حوالين المكان', 'التنفس: ١٦ في الدقيقة، طبيعي', 'النبض: طبيعي', 'الوعي: تايه ومش مركّز بعد خبطة في راسه'],
      why: 'حسب قاعدة START في الإصابات الجماعية: اللي بيمشي بيتصنّف بسيط 🟢 مهما كانت إصابته — بس ده محتاج ملاحظة مستمرة عشان خبطة الراس، وأي تدهور يعيد تصنيفه فورًا.' }
  ];

  function triage() {
    stopTimer();
    var run = sh(CASES).slice(0, 8);
    var i = 0, correct = 0, score = 0, locked = false;

    function draw() {
      locked = false;
      var b = body(); if (!b) return;
      if (i >= run.length) return end();
      var c = run[i];
      var sev = CATS[c.cat].sev;
      b.innerHTML =
        '<div class="card"><h3>🚑 فرز المصابين — مصاب ' + AR(i + 1) + ' من ' + AR(run.length) + '</h3>' +
        '<p style="line-height:1.9;margin:0">أنت في نقطة فرز آمنة. دورك: قيّم، صنّف، بلّغ — من غير ما تدخل أي منطقة خطر. قدامك ٢٠ ثانية لكل مصاب.</p>' +
        '<div class="timer-wrap"><div class="timer-fill" id="gTfill"></div></div><div class="timer-num" id="gTnum">20</div>' +
        '<div class="vitals"><div class="v-head"><span>' + c.who + '</span><span class="v-bpm">حالة المصاب</span></div>' +
        '<div class="v-bar"><div style="height:100%;border-radius:99px;width:' + sev + '%;background:' + CATS[c.cat].color + '"></div></div></div>' +
        '<div style="line-height:2;font-size:15.5px">' + c.obs.map(function (o) { return '<div>• ' + o + '</div>'; }).join('') + '</div>' +
        '<div class="mg-cats">' +
        ['red', 'resus', 'yellow', 'green'].map(function (k) {
          return '<button class="btn" data-cat="' + k + '" style="background:' + CATS[k].color + ';color:#fff">' + CATS[k].label + '</button>';
        }).join('') +
        '</div><div id="gFb"></div></div>';
      var caseIdx = i;
      b.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.onclick = function () { answer(btn.getAttribute('data-cat')); };
        // two-tap (Mohamed 2026-12-09): the casualty on screen is the selected
        // one — first tap on a category previews the classification, second commits
        if (window.C7TT) C7TT.arm(btn, { key: 'tri:' + caseIdx + ':' + btn.getAttribute('data-cat'),
          label: 'تصنيف المصاب', action: CATS[btn.getAttribute('data-cat')].label,
          valid: function () { return !locked; } });
      });
      startCaseTimer();
    }

    function startCaseTimer() {
      stopTimer();
      var left = 20, t0 = Date.now();
      timer = setInterval(function () {
        var f = document.getElementById('gTfill'), n = document.getElementById('gTnum');
        if (!f || !n) { stopTimer(); return; }
        left = 20 - (Date.now() - t0) / 1000;
        if (left <= 0) { f.style.width = '0%'; n.textContent = '0'; stopTimer(); answer(null); return; }
        f.style.width = (left / 20 * 100) + '%';
        if (left < 6) f.classList.add('mg-timer-low');
        n.textContent = String(Math.ceil(left));
      }, 100);
      triage.left = function () { return Math.max(0, Math.ceil(left)); };
    }

    function answer(picked) {
      if (locked) return; locked = true; stopTimer();
      if (window.C7TT) C7TT.clear(); // timeout path: drop any two-tap preview
      var c = run[i];
      var right = picked === c.cat;
      var bonus = 0;
      if (right) { correct++; bonus = (typeof triage.left === 'function') ? triage.left() : 0; score += 10 + bonus; }
      var b = body(); if (!b) return;
      b.querySelectorAll('[data-cat]').forEach(function (btn) {
        btn.disabled = true;
        var k = btn.getAttribute('data-cat');
        if (k === c.cat) { btn.style.outline = '3px solid var(--ok)'; btn.style.opacity = '1'; }
        else if (k === picked) { btn.style.outline = '3px solid var(--bad)'; btn.style.opacity = '.75'; }
        else btn.style.opacity = '.45';
      });
      var fb = document.getElementById('gFb'); if (!fb) return;
      fb.innerHTML =
        '<div class="feedback"><p style="font-weight:800;line-height:1.9">' +
        (picked === null ? '⏱ خلص الوقت! ' : right ? '✅ صح! ' : '❌ غلط. ') +
        'التصنيف الصح: ' + CATS[c.cat].label +
        (right ? ' — +' + AR(10) + ' نقطة و' + AR(bonus) + ' نقطة سرعة' : '') +
        '</p><p style="line-height:1.9;color:var(--muted)">ليه؟ ' + c.why + '</p>' +
        '<p style="font-weight:800">نتيجتك لحد دلوقتي: ' + AR(score) + ' نقطة</p>' +
        '<button class="btn btn-red" id="gNext">' + (i + 1 >= run.length ? 'النتيجة' : 'التالي') + '</button></div>';
      var nx = document.getElementById('gNext');
      if (nx) nx.onclick = function () { i++; draw(); };
    }

    async function end() {
      stopTimer();
      var L = LS(); if (score > (L.triage || 0)) L.triage = score; save(L);
      var g = await awardPts(score);
      var b = body(); if (!b) return;
      b.innerHTML =
        '<div class="card"><h3>🏁 خلص الفرز</h3>' +
        '<p style="font-size:19px;font-weight:800">النتيجة: ' + AR(score) + ' نقطة</p>' +
        '<p style="line-height:1.9">صح: ' + AR(correct) + ' من ' + AR(run.length) + ' مصابين<br>' +
        'أحسن نتيجة فرز عندك: ' + AR(L.triage) + ' نقطة<br>' + note(g) + '</p>' +
        '<p style="line-height:1.9;color:var(--muted)">افتكر: قيّم بسرعة، صنّف، حط الشارة، وبلّغ — والنقل والإسعاف على ١٢٣.</p>' +
        '<button class="btn btn-red" id="gAgain">لعب تاني</button>' +
        '<button class="btn btn-dark" id="gBack">رجوع</button></div>';
      var ag = document.getElementById('gAgain'); if (ag) ag.onclick = triage;
      var bk = document.getElementById('gBack'); if (bk) bk.onclick = menu;
    }

    draw();
  }

  /* =====================================================================
     GAME B — TIMED STEP ORDERING (رتّب تحت الضغط)
     Tap-to-place only (no drag). 60s per scenario, wrong tap = −5s + error.
     Score = max(5, 50 − errors×8 − elapsed seconds).
     ===================================================================== */
  var SEQS = [
    { t: 'إغماء — وضع الإفاقة', s: ['أأمّن المكان وأتأكد إنه بيتنفس', 'أناديه وأهز كتفه بلطف', 'أطلب الإسعاف ١٢٣', 'أحطه في وضع الإفاقة على جنبه', 'أتابع التنفس لحد ما الإسعاف يوصل'] },
    { t: 'نوبة تشنج (صرع)', s: ['أبعد الحاجات الخطرة من حواليه', 'أحمي راسه بحاجة طرية', 'ما أحطش أي حاجة في بقه', 'أبص على الساعة وأحسب مدة النوبة', 'بعد ما تخلص أحطه في وضع الإفاقة وأطمنه'] },
    { t: 'حرق كبير', s: ['أبعد المصاب عن مصدر الحرق', 'أبرّد الحرق بمية جارية عادية ٢٠ دقيقة', 'أشيل الساعة والخواتم قبل التورم', 'أغطي الحرق بقماش نظيف من غير ما أشد الملتصق', 'أطلب نقل عاجل لوحدة حروق'] },
    { t: 'كسر في الساق', s: ['أثبّت الساق على وضعها من غير ما أعدّلها', 'أطلب الإسعاف', 'أتأكد من النبض والإحساس تحت الكسر', 'أثبّت بجبيرة أو بديل ثابت يعدي المفصلين', 'أتابع لون ودفا القدم'] }
  ];

  function seqPicker() {
    stopTimer();
    var b = body(); if (!b) return;
    var L = LS();
    b.innerHTML = '<div class="card"><h3>⏱ رتّب تحت الضغط — اختار الموقف</h3><p style="line-height:1.9;margin:0">٦٠ ثانية بس. دوس على الخطوات بالترتيب الصح — الغلطة بتنقّص ٥ ثواني.</p></div>' +
      SEQS.map(function (q, idx) {
        var done = L.seq && L.seq[idx];
        var best = L.seqBest && L.seqBest[idx];
        return '<button class="btn btn-dark" data-seq="' + idx + '">' + q.t + (done ? ' ✅' : '') +
          (best ? '<small style="display:block;font-weight:400">أحسن نتيجة: ' + AR(best) + ' نقطة</small>' : '') + '</button>';
      }).join('') +
      '<button class="btn btn-dark" id="gSeqBack">رجوع</button>';
    b.querySelectorAll('[data-seq]').forEach(function (btn) { btn.onclick = function () { seqPlay(+btn.getAttribute('data-seq')); }; });
    var bk = document.getElementById('gSeqBack'); if (bk) bk.onclick = menu;
  }

  function seqPlay(idx) {
    stopTimer();
    var q = SEQS[idx];
    var next = 0, errors = 0, left = 60, t0 = Date.now(), finished = false;
    var b = body(); if (!b) return;
    b.innerHTML =
      '<div class="card"><h3>' + q.t + '</h3>' +
      '<p style="line-height:1.9;margin:0">دوس على الخطوات بالترتيب الصح قبل ما الوقت يخلص.</p>' +
      '<div class="timer-wrap"><div class="timer-fill" id="gSfill"></div></div><div class="timer-num" id="gSnum">60</div>' +
      '<p id="gSErr" style="font-weight:800;margin:6px 0 0">غلطات: ٠</p>' +
      '<div class="sim-slots" id="gSlots"></div>' +
      '<div class="sim-pool" id="gPool"></div>' +
      '<div id="gSOut"></div></div>';

    var slots = document.getElementById('gSlots');
    var pool = document.getElementById('gPool');
    sh(q.s.map(function (x, k) { return { x: x, k: k }; })).forEach(function (o) {
      var btn = document.createElement('button');
      btn.className = 'btn btn-dark'; btn.textContent = o.x;
      // two-tap: every tap here commits (places the step or scores an error
      // + −5s), so the chip tap itself is gated — first tap previews the step
      if (window.C7TT) C7TT.arm(btn, { key: 'seq:' + idx + ':' + o.k, label: 'الخطوة الجاية', action: o.x,
        valid: function () { return !finished; } });
      btn.onclick = function () {
        if (finished) return;
        if (o.k !== next) {
          errors++;
          left = Math.max(0, left - 5);
          btn.classList.remove('mg-shake'); void btn.offsetWidth; btn.classList.add('mg-shake');
          btn.style.borderColor = 'var(--bad)';
          setTimeout(function () { btn.style.borderColor = ''; }, 450);
          var e = document.getElementById('gSErr'); if (e) e.textContent = 'غلطات: ' + AR(errors) + ' — اتخصم ٥ ثواني ⏱';
          try { if (navigator.vibrate) navigator.vibrate(30); } catch (err) {}
          if (left <= 0) timeUp();
          return;
        }
        next++;
        btn.disabled = true; btn.style.display = 'none';
        var chip = document.createElement('span');
        chip.className = 'order-chip done';
        chip.innerHTML = '<span class="chip-num">' + AR(next) + '</span>' + o.x;
        if (slots) slots.appendChild(chip);
        if (next >= q.s.length) finish();
      };
      if (pool) pool.appendChild(btn);
    });

    timer = setInterval(function () {
      var f = document.getElementById('gSfill'), n = document.getElementById('gSnum');
      if (!f || !n) { stopTimer(); return; }
      var remain = left - (Date.now() - t0) / 1000;
      if (remain <= 0) { f.style.width = '0%'; n.textContent = '0'; stopTimer(); timeUp(); return; }
      f.style.width = (remain / 60 * 100) + '%';
      if (remain < 11) f.classList.add('mg-timer-low');
      n.textContent = String(Math.ceil(remain));
    }, 100);

    function elapsed() { return Math.min(60, Math.floor((60 - Math.max(0, left - (Date.now() - t0) / 1000)))); }

    function timeUp() {
      if (finished) return; finished = true; stopTimer();
      if (window.C7TT) C7TT.clear();
      var out = document.getElementById('gSOut'); if (!out) return;
      out.innerHTML = '<p style="font-weight:800;line-height:1.9;margin-top:12px">⏱ خلص الوقت! كمّلت ' + AR(next) + ' من ' + AR(q.s.length) + ' خطوات — غلطات: ' + AR(errors) + '. جرّب تاني وخلّيك أسرع.</p>' +
        '<button class="btn btn-red" id="gSRetry">جرّب تاني</button><button class="btn btn-dark" id="gSBack2">رجوع للمواقف</button>';
      var r = document.getElementById('gSRetry'); if (r) r.onclick = function () { seqPlay(idx); };
      var bk = document.getElementById('gSBack2'); if (bk) bk.onclick = seqPicker;
    }

    async function finish() {
      if (finished) return; finished = true; stopTimer();
      var elap = elapsed();
      var pts = Math.max(5, 50 - errors * 8 - elap);
      var L = LS();
      if (!L.seq) L.seq = {}; if (!L.seqBest) L.seqBest = {};
      L.seq[idx] = 1;
      if (pts > (L.seqBest[idx] || 0)) L.seqBest[idx] = pts;
      save(L);
      var g = await awardPts(pts);
      var out = document.getElementById('gSOut'); if (!out) return;
      out.innerHTML = '<p style="font-weight:800;line-height:1.9;margin-top:12px">✅ الترتيب صح بالكامل!<br>' +
        'النتيجة: ' + AR(pts) + ' نقطة<br>' +
        '<span style="font-weight:400">الحساب: أساسي ' + AR(50) + ' − غلطات ' + AR(errors) + ' × ' + AR(8) + ' − وقت ' + AR(elap) + ' ثانية (الحد الأدنى ' + AR(5) + ' نقاط)</span><br>' + note(g) + '</p>' +
        '<button class="btn btn-red" id="gSAgain">العب الموقف تاني</button><button class="btn btn-dark" id="gSBack">رجوع للمواقف</button>';
      var ag = document.getElementById('gSAgain'); if (ag) ag.onclick = function () { seqPlay(idx); };
      var bk = document.getElementById('gSBack'); if (bk) bk.onclick = seqPicker;
    }
  }

  /* ---------- menu ---------- */
  function menu() {
    stopTimer();
    var b = body(); if (!b) return;
    var L = LS();
    var doneCount = L.seq ? Object.keys(L.seq).length : 0;
    b.innerHTML =
      '<div class="tr-hero"><img class="bg" src="assets/sim/sim-05.webp" alt=""><div class="shade"></div><div class="in"><div class="who">ألعاب تدريب سريعة</div><div class="say">سرعة ودقة… ورّيني قرارك تحت الضغط.</div></div></div>' +
      '<button class="tr-tile" id="gTriage"><img class="art" src="assets/sim/sim-03.webp" alt=""><span class="shade"></span><span class="in"><span class="ttl">🚑 فرز المصابين</span><span class="sub">٨ مصابين · ٢٠ ثانية لكل مصاب · صنّف حسب START</span><span class="row"><span class="tr-chip">أحسن نتيجة ' + AR(L.triage || 0) + ' نقطة</span><span class="tr-play">▶</span></span></span></button>' +
      '<button class="tr-tile" id="gOrder"><img class="art" src="assets/sim/cover.webp" alt=""><span class="shade"></span><span class="in"><span class="ttl">⏱ رتّب تحت الضغط</span><span class="sub">رتّب الخطوات صح في ٦٠ ثانية · الغلطة بـ٥ ثواني</span><span class="row"><span class="tr-chip">كمّلت ' + AR(doneCount) + ' من ' + AR(SEQS.length) + ' مواقف</span><span class="tr-play">▶</span></span></span></button>' +
      '<p class="footer-note">تدريب سريع مش بديل عن الكورس. الفرز والترتيب هنا للتدريب — في الميدان: قيّم، صنّف، بلّغ، وادعم من نقطة آمنة.</p>';
    var t = document.getElementById('gTriage'); if (t) t.onclick = triage;
    var o = document.getElementById('gOrder'); if (o) o.onclick = seqPicker;
  }

  /* ---------- wiring ---------- */
  try {
    var btn = (typeof el === 'function') ? el('btnGames') : null;
    if (btn) btn.onclick = function () {
      try { if (typeof snd === 'function') snd('click'); } catch (e) {}
      try { menu(); } catch (e) {}
      try { if (typeof show === 'function') show('scr-games'); } catch (e) {}
    };
  } catch (e) {}
})();
