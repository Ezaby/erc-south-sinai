/* CODE 7 — مختبر المهارات: إنعاش قلبي، وقف النزيف، السلامة والوصول الآمن، ترتيب الخطوات، حقيقة ولا أسطورة، أوسمة */
(function () {
  SCREENS.push('scr-lab');
  const SEQ = [
    {t: 'شخص فاقد الوعي', s: ['أأمّن المكان', 'أنادي وأهزّ الكتف بلطف', 'أطلب الإسعاف ١٢٣', 'أفحص التنفس ١٠ ثواني', 'لو مفيش تنفس طبيعي: أبدأ ضغطات الصدر']},
    {t: 'نزيف خارجي', s: ['ألبس قفازات وأأمّن المكان', 'أطلب الإسعاف', 'أضغط مباشرة على الجرح بشاش نظيف', 'أربط رباط ضاغط فوق الشاش', 'أدفّي المصاب وأتابع حالته']},
    {t: 'حرق بسيط', s: ['أبعد المصاب عن مصدر الحرق', 'أبرّد الحرق بمية جارية باردة ٢٠ دقيقة', 'أشيل الخواتم والساعة قبل التورم', 'أغطّيه بشاش نظيف غير لاصق', 'أطلب مساعدة طبية لو الحرق كبير أو في الوجه']},
    {t: 'شخص بيختنق وهو واعي', s: ['أسأله: بتختنق؟', 'أشجّعه يكح', 'خمس ضربات بين الكتفين', 'خمس ضغطات على البطن', 'أكرر وأطلب الإسعاف لو ما اتفكّش']}
  ];
  const MYTH = [
    ['معجون الأسنان بيهدّي الحرق.', 0, 'لأ — بيزود العدوى. الصح: مية جارية باردة.'],
    ['نبرّد الحرق بمية جارية باردة.', 1, 'صح — عشرين دقيقة كاملة.'],
    ['نرفع راس المغمى عليه ونديه مية.', 0, 'خطر اختناق — ما بنديش حد فاقد الوعي أي حاجة بالبق.'],
    ['في نزيف الأنف، نميّل الراس لقدّام.', 1, 'صح — عشان الدم ما ينزلش في الحلق.'],
    ['نحط ملعقة في بق اللي بيتشنّج.', 0, 'أسطورة — ممكن تأذّيه. بنبعد الأشياء الخطرة عنه ونحمي راسه.'],
    ['ضغطات الصدر بمعدل ١٠٠–١٢٠ في الدقيقة.', 1, 'صح — ده الإيقاع الموصى به.'],
    ['نحط تلج مباشر على الحرق.', 0, 'بيأذّي الجلد — مية جارية باردة أحسن.'],
    ['نشيل جسم غريب عالق في جرح عميق.', 0, 'لأ — بنثبّته ونضغط حواليه.'],
    ['الشارة ممكن تتستخدم في الدعاية.', 0, 'الشارة حماية مش إعلان.'],
    ['الهلال بيساعد أي حد محتاج من غير تمييز.', 1, 'صح — ده مبدأ الإنسانية وعدم التحيز.'],
    ['المتطوع ياخد مقابل صغير على الخدمة.', 0, 'الخدمة التطوعية بلا مقابل.'],
    ['أول حاجة نأمّن المكان قبل ما نقرّب من المصاب.', 1, 'صح — سلامتك الأول.']
  ];
  const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const key = () => 'code7-lab-' + (ME ? ME.userId : '');
  const LS = () => { try { return Object.assign({cpr: 0, bleed: 0, safe: 0, myth: 0, seq: {}}, JSON.parse(localStorage.getItem(key()) || '{}')); } catch (e) { return {cpr: 0, bleed: 0, safe: 0, myth: 0, seq: {}}; } };
  const save = L => { try { localStorage.setItem(key(), JSON.stringify(L)); } catch (e) {} };
  async function award(n) {
    const td = todayStr(); if (!P.free_day || P.free_day.d !== td) P.free_day = {d: td, g: 0};
    n = (typeof isOwner === 'function' && isOwner()) ? n : Math.max(0, Math.min(n, FREE_DAILY_CAP - P.free_day.g)); P.free_day.g += n;
    P.free_points = (P.free_points || 0) + n; await syncUp(); return n;
  }
  const body = () => el('labBody');
  const note = n => n > 0 ? `+${AR(n)} نقطة` : 'وصلت سقف النقاط الحرة النهارده — بكرة تتجدد';
  function badges(L) {
    const st = totalStars(), b = [
      ['❤️', 'قلب منتظم', L.cpr >= 1], ['🩸', 'وقف النزيف', (L.bleed || 0) >= 1], ['🧠', 'عقل مرتب', Object.keys(L.seq).length >= SEQ.length],
      ['🛡️', 'وصول آمن', (L.safe || 0) >= 1], ['🔍', 'محقق أساطير', L.myth >= 9], ['🔥', 'ملتزم', (P.streak_count || 0) >= 3], ['🌟', 'نجم الميدان', st >= 20]];
    return `<div class="card"><h3>🏅 أوسمتك</h3><div style="display:flex;flex-wrap:wrap;gap:8px">${b.map(x => `<span style="padding:8px 10px;border-radius:12px;border:1px solid var(--line);opacity:${x[2] ? 1 : .35}">${x[0]} ${x[1]}</span>`).join('')}</div></div>`;
  }
  function menu() {
    const L = LS();
    body().innerHTML = badges(L) + `<button class="btn btn-red" id="lCpr">❤️ إنعاش قلبي رئوي — محاكاة كاملة<small style="display:block;font-weight:400">مجرى هوا الأول، ضغطات على صدر المصاب نفسه ١٠٠–١٢٠ في الدقيقة، ونفسين بعد كل ٣٠</small></button>
      <button class="btn btn-dark" id="lBleed">🩸 وقف النزيف — محاكاة عملية<small style="display:block;font-weight:400">شاشة كاملة في الشارع باللي معاك فعلًا: قفازات وشاشتين ورباط — اضغط وثبّت، اربط، ولو الدم فضل يندفع اتصرف بالمتاح</small></button>
      <button class="btn btn-dark" id="lSafe">🛡️ السلامة والوصول الآمن أثناء الطوارئ<small style="display:block;font-weight:400">٦ مواقف كاملة الشاشة مبنية على وقائع ICRC موثقة: كمين، توزيع وطريق خروج، قافلة وضمانات، شارة، جسم غريب، وقرية مقطوعة — قراراتك بتغير اللي بيحصل، والرجوع الصح نجاح</small></button>
      <button class="btn btn-dark" id="lSeq">🧩 رتّب الخطوات</button>
      <button class="btn btn-dark" id="lMyth">⚡ حقيقة ولا أسطورة</button>
      <p class="footer-note">تدريب مهارات مش بديل عن الكورس. العمق الصح للضغطات (٥–٦ سم) بيتدرّب عليه عملي مع المدرب.</p>`;
    el('lCpr').onclick = cpr; el('lBleed').onclick = bleed; el('lSafe').onclick = safe; el('lSeq').onclick = seq; el('lMyth').onclick = myth;
  }
  /* CPR full simulation (Mohamed 2026-12-10): the lab entry point now runs
     C7CPR (cprsim.js) — same scoring outputs as the old tapper: revived = 15
     points + the «قلب منتظم» badge counter, died after a full effort = 8,
     died poor = 3, all through the same award() path. The legacy 15-tap
     rhythm drill remains ONLY as a fallback if the sim module failed to load. */
  function cpr() {
    if (window.C7CPR) {
      C7CPR.start(body(), {variant: 'lab', speaker: {name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp'}}, cprResult);
    } else cprLegacy();
  }
  async function cprResult(res) {
    const pts = res.outcome === 'revived' ? 15 : res.grade === 'effort' ? 8 : 3;
    const L = LS(); if (res.outcome === 'revived') L.cpr = (L.cpr || 0) + 1; save(L);
    const g = await award(pts);
    const pct = Math.max(0, Math.min(100, ((res.avgRate || 0) - 60) / 100 * 100));
    const gauge = `<div class="bpm-gauge"><div class="bpm-zone"></div><div class="bpm-mark" style="left:${pct}%"></div></div><div class="bpm-lbls"><span>60</span><span>100</span><span>120</span><span>160</span></div>`;
    body().innerHTML = `<div class="card"><h3>${res.outcome === 'revived' ? '🫀 رجع بيتنفس!' : '🫀 المحاكاة خلصت'}</h3>
      <p style="line-height:1.9">${res.outcome === 'revived' ? 'المصاب رجع يتنفس قبل ما الإسعاف يسلّمه — شغل إيدك كان مظبوط.' : 'المصاب مرجعش المرة دي. راجع الأرقام اللي تحت وجرّب تاني — الإنعاش مهارة بتتبني بالتكرار.'}</p>
      <p style="font-weight:800;line-height:2">متوسط المعدل: ${AR(res.avgRate || 0)} ضغطة/دقيقة${gauge}
      جودة الإنعاش: ${AR(res.quality)}٪ · دورات كاملة: ${AR(res.cycles)} · أنفاس ناجحة: ${AR(res.breathsOk)} من ${AR(res.breathsNeeded)} · أطول توقف: ${AR(res.maxPause)} ثانية<br>${note(g)}</p>
      <button class="btn btn-red" id="cAgain">جرّب تاني</button><button class="btn btn-dark" id="cBack">رجوع</button></div>`;
    el('cAgain').onclick = cpr; el('cBack').onclick = menu;
  }
  /* Safer Access simulation (2026-12-13): C7SAFE (safesim.js) — 6 field
     scenarios, safety meter, correct abort praised as success. Same scoring
     outputs as CPR: great = 15 points + «وصول آمن» badge counter, mid = 8,
     poor = 3, all through the same award() path. */
  /* Bleeding-control simulation (REALISM REBUILD 2026-12-13): C7BLEED
     (bleedsim.js) — full-screen street scene, realistic kit only (gloves,
     2 pads, 1 bandage, phone; NO packing, NO commercial tourniquet):
     delegate 123, press-and-hold pressure, pad on top, pressure bandage,
     improvised wide-cloth + stick only if spurting persists, record time
     / never loosen / keep warm. Same scoring outputs as CPR:
     great = 15 points + «وقف النزيف» badge counter, mid = 8, poor = 3. */
  function bleed() {
    if (window.C7BLEED) {
      C7BLEED.start(body(), {onQuit: menu, speaker: {name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp'}}, bleedResult);
    } else {
      body().innerHTML = '<div class="card"><h3>🩸 وقف النزيف</h3><p style="line-height:1.9">وحدة المحاكاة ما اتحملتش. حدّث الصفحة وجرّب تاني.</p><button class="btn btn-dark" id="blBack">رجوع</button></div>';
      el('blBack').onclick = menu;
    }
  }
  async function bleedResult(res) {
    const pts = res.grade === 'great' ? 15 : res.grade === 'mid' ? 8 : 3;
    const L = LS(); if (res.grade !== 'poor') L.bleed = (L.bleed || 0) + 1; save(L);
    const g = await award(pts);
    body().innerHTML = `<div class="card"><h3>${res.grade === 'great' ? '🩸 النزيف وقف — شغل منقذ!' : res.grade === 'mid' ? '🩸 النزيف وقف… ولسه فيه تثبيت' : '🩸 المحاكاة خلصت — راجع وجرّب تاني'}</h3>
      <p style="line-height:1.9">${res.grade === 'great' ? 'ضغط ثابت ورباط محكم وتصعيد بالمتاح ووقت مكتوب. دي مهارة الشارع اللي بتفرق قبل الإسعاف ما يوصل.' : res.grade === 'mid' ? 'وصلت لوقف النزيف وتسليم مستقر، وبعض القرارات كانت ناقصة أو خطرة. راجع السلم وجرّب تاني.' : 'النزيف وقف في الآخر وفضلنا شغالين لحد الإسعاف، بس أخطاء كتير كلفت دم. راجع الخلاصة وجرّب تاني بهدوء.'}</p>
      <p style="font-weight:800;line-height:2">استقرار المصاب عند التسليم: ${AR(res.stability)}٪ · قرارات غلط: ${AR(res.errors)} · مرات رفعت إيدك: ${AR(res.peeks)}<br>${note(g)}${res.grade !== 'poor' ? '<br>🩸 وسام «وقف النزيف» بقى عندك' : ''}</p>
      <button class="btn btn-red" id="blAgain">جرّب تاني</button><button class="btn btn-dark" id="blBack">رجوع</button></div>`;
    el('blAgain').onclick = bleed; el('blBack').onclick = menu;
  }
  function safe() {
    if (window.C7SAFE) {
      C7SAFE.start(body(), {speaker: {name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp'}, onQuit: menu}, safeResult);
    } else {
      body().innerHTML = '<div class="card"><h3>🛡️ السلامة والوصول الآمن</h3><p style="line-height:1.9">وحدة المحاكاة ما اتحملتش. حدّث الصفحة وجرّب تاني.</p><button class="btn btn-dark" id="sfBack">رجوع</button></div>';
      el('sfBack').onclick = menu;
    }
  }
  async function safeResult(res) {
    const pts = res.grade === 'great' ? 15 : res.grade === 'mid' ? 8 : 3;
    const L = LS(); if (res.grade !== 'poor') L.safe = (L.safe || 0) + 1; save(L);
    const g = await award(pts);
    body().innerHTML = `<div class="card"><h3>${res.grade === 'great' ? '🛡️ وصول آمن — شغل قائد ميداني!' : res.grade === 'mid' ? '🛡️ وصلت بأمان… ولسه فيه تثبيت' : '🛡️ المحاكاة خلصت — راجع وجرّب تاني'}</h3>
      <p style="line-height:1.9">${res.grade === 'great' ? 'عرفت إمتى تتقدم وإمتى تقف وترجع. دي مهارة بتحمي فريقك والناس اللي رايح تساعدهم.' : res.grade === 'mid' ? 'قرارات كتير صح، وبعضها كان ناقص أو خطر. راجع مبادئ المواقف وجرّب تاني.' : 'قرارات خطرة كتير المرة دي. السلامة بتتبني بالتكرار — راجع الخلاصات وجرّب تاني بهدوء.'}</p>
      <p style="font-weight:800;line-height:2">مؤشر السلامة: ${AR(res.safety)}٪ · قرارات صح: ${AR(res.correct)} من ${AR(res.total || 18)} · رجوع/وقف صح: ${AR(res.aborts)}<br>${note(g)}${res.grade !== 'poor' ? '<br>🛡️ وسام «وصول آمن» بقى عندك' : ''}</p>
      <button class="btn btn-red" id="sfAgain">جرّب تاني</button><button class="btn btn-dark" id="sfBack">رجوع</button></div>`;
    el('sfAgain').onclick = safe; el('sfBack').onclick = menu;
  }
  function cprLegacy() {
    let t = [], guide = true, iv = null, done = false;
    body().innerHTML = `<div class="card"><h3>إيقاع الإنعاش</h3><p style="line-height:1.9">اضغط الزرار ١٥ مرة بنفس الإيقاع. الهدف ١٠٠–١٢٠ ضغطة في الدقيقة.</p>
      <div id="cPulse" style="height:14px;border-radius:7px;background:#26262c;margin:10px 0"></div>
      <button class="btn btn-dark" id="cG">الإيقاع الإرشادي: شغّال</button>
      <button class="btn btn-red" id="cTap" style="padding:46px 0;font-size:24px">اضغط ❤️</button><p id="cOut" style="font-weight:800"></p></div>`;
    const pulse = () => { const p = el('cPulse'); if (!p) return clearInterval(iv); p.style.background = 'var(--red)'; setTimeout(() => p.style.background = '#26262c', 120); };
    const run = () => { clearInterval(iv); if (guide) iv = setInterval(pulse, 545); };
    run();
    el('cG').onclick = () => { guide = !guide; el('cG').textContent = 'الإيقاع الإرشادي: ' + (guide ? 'شغّال' : 'مقفول'); run(); };
    el('cTap').onclick = async () => {
      if (done) return; t.push(Date.now()); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
      el('cOut').textContent = AR(t.length) + ' / ١٥';
      if (t.length < 15) return;
      done = true; clearInterval(iv);
      const bpm = Math.round(60000 / ((t[t.length - 1] - t[3]) / (t.length - 4)));
      const ok = bpm >= 100 && bpm <= 120, pts = ok ? 15 : (bpm >= 90 && bpm <= 130 ? 8 : 3);
      const L = LS(); if (ok) L.cpr = (L.cpr || 0) + 1; save(L);
      const g = await award(pts);
      const pct = Math.max(0, Math.min(100, (bpm - 60) / 100 * 100));
      const gauge = `<div class="bpm-gauge"><div class="bpm-zone"></div><div class="bpm-mark" style="left:${pct}%"></div></div><div class="bpm-lbls"><span>60</span><span>100</span><span>120</span><span>160</span></div>`;
      el('cOut').innerHTML = `${AR(bpm)} ضغطة/دقيقة — ${ok ? '✅ إيقاع ممتاز' : bpm < 100 ? '🐢 بطيء، زوّد شوية' : '🐇 سريع، هدّي'}${gauge}<br>${note(g)}<br><button class="btn btn-dark" id="cAgain">جرّب تاني</button><button class="btn btn-dark" id="cBack">رجوع</button>`;
      el('cAgain').onclick = cpr; el('cBack').onclick = menu;
    };
  }
  function seq() {
    body().innerHTML = '<div class="card"><h3>اختار الموقف</h3></div>' + SEQ.map((q, i) => `<button class="btn btn-dark" data-i="${i}">${q.t}${LS().seq[i] ? ' ✅' : ''}</button>`).join('') + '<button class="btn btn-dark" id="sBack">رجوع</button>';
    el('sBack').onclick = menu;
    body().querySelectorAll('[data-i]').forEach(b => b.onclick = () => seqPlay(+b.dataset.i));
  }
  function seqPlay(i) {
    const q = SEQ[i]; let next = 0, bad = 0;
    body().innerHTML = `<div class="card"><h3>${q.t}</h3><p>رتّب الخطوات بالترتيب الصح بالضغط عليها.</p><div id="sBox"></div><p id="sOut" style="font-weight:800"></p></div>`;
    sh(q.s.map((x, k) => ({x, k}))).forEach(o => {
      const b = document.createElement('button'); b.className = 'btn btn-dark'; b.textContent = o.x;
      // two-tap: every tap here commits (locks the step in or scores an error)
      if (window.C7TT) C7TT.arm(b, {key: 'labseq:' + i + ':' + o.k, label: 'الخطوة الجاية', action: o.x,
        valid: () => next < q.s.length && !b.disabled});
      b.onclick = async () => {
        if (o.k !== next) { bad++; b.style.borderColor = 'var(--bad)'; setTimeout(() => b.style.borderColor = '', 400); return; }
        b.disabled = true; b.style.borderColor = 'var(--ok)'; b.textContent = AR(++next) + '. ' + o.x;
        if (next < q.s.length) return;
        const L = LS(); L.seq[i] = 1; save(L); const g = await award(Math.max(3, 12 - bad * 3));
        el('sOut').innerHTML = `✅ كده الترتيب صح — غلطات: ${AR(bad)}<br>${note(g)}<br><button class="btn btn-dark" id="sBk">رجوع</button>`; el('sBk').onclick = seq;
      };
      el('sBox').appendChild(b);
    });
  }
  function myth() {
    const qs = sh(MYTH).slice(0, 10); let i = 0, ok = 0, t0 = Date.now();
    const draw = () => {
      if (i >= qs.length) return end();
      const q = qs[i];
      body().innerHTML = `<div class="card"><p>${AR(i + 1)} / ${AR(qs.length)}</p><h3 style="line-height:1.8">${q[0]}</h3>
        <button class="btn btn-red" id="mT">حقيقة ✅</button><button class="btn btn-dark" id="mF">أسطورة ❌</button><p id="mW" style="line-height:1.9"></p></div>`;
      const ans = v => { const right = v === q[1]; if (right) ok++; el('mT').disabled = el('mF').disabled = true;
        el('mW').innerHTML = (right ? '✅ ' : '❌ ') + q[2] + '<br><button class="btn btn-dark" id="mN">التالي</button>'; el('mN').onclick = () => { i++; draw(); }; };
      el('mT').onclick = () => ans(1); el('mF').onclick = () => ans(0);
      // two-tap: حقيقة/أسطورة is a scored answer — first tap previews it
      if (window.C7TT) {
        const qi = i;
        C7TT.arm(el('mT'), {key: 'myth:' + qi + ':1', action: 'الإجابة: حقيقة ✅', valid: () => { const t = el('mT'); return t && !t.disabled; }});
        C7TT.arm(el('mF'), {key: 'myth:' + qi + ':0', action: 'الإجابة: أسطورة ❌', valid: () => { const t = el('mT'); return t && !t.disabled; }});
      }
    };
    async function end() {
      const L = LS(); L.myth = Math.max(L.myth || 0, ok); save(L); const g = await award(ok);
      const mStars = ok / qs.length >= 0.8 ? 3 : ok / qs.length >= 0.5 ? 2 : ok > 0 ? 1 : 0;
      body().innerHTML = `<div class="card"><div style="text-align:center; font-size:54px; font-weight:800; color:var(--gold); line-height:1.15">${AR(ok)}<span style="font-size:24px; color:var(--muted)"> / ${AR(qs.length)}</span></div><div class="stars-big">${'★'.repeat(mStars)}${'☆'.repeat(3 - mStars)}</div><h3 style="text-align:center">نتيجتك: ${AR(ok)} / ${AR(qs.length)}</h3><p style="text-align:center">${note(g)}</p><button class="btn btn-red" id="mA">لعب تاني</button><button class="btn btn-dark" id="mB">رجوع</button></div>`;
      el('mA').onclick = myth; el('mB').onclick = menu;
    }
    draw();
  }
  window.c7Award = award;
  el('btnLab').onclick = () => { snd('click'); menu(); show('scr-lab'); };
})();
