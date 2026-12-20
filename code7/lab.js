/* CODE 7 — مختبر المهارات: إنعاش قلبي، وقف النزيف، السلامة والوصول الآمن، ترتيب الخطوات، حقيقة ولا أسطورة، أوسمة */
(function () {
  SCREENS.push('scr-lab');
  const SEQ = [
    {t: 'شخص فاقد الوعي', s: ['أأمّن المكان', 'أنادي وأهزّ الكتف بلطف', 'أطلب الإسعاف ١٢٣', 'أفحص التنفس ١٠ ثواني', 'لو مفيش تنفس طبيعي: أبدأ ضغطات الصدر']},
    {t: 'نزيف خارجي', s: ['ألبس قفازات وأأمّن المكان', 'أطلب الإسعاف', 'أضغط مباشرة على الجرح بشاش نظيف', 'أربط رباط ضاغط فوق الشاش', 'أدفّي المصاب وأتابع حالته']},
    {t: 'حرق بسيط', s: ['أبعد المصاب عن مصدر الحرق', 'أبرّد الحرق بمية جارية باردة ٢٠ دقيقة', 'أشيل الخواتم والساعة قبل التورم', 'أغطّيه بشاش نظيف غير لاصق', 'أطلب مساعدة طبية لو الحرق كبير أو في الوجه']},
    {t: 'شخص بيختنق وهو واعي', s: ['أسأله: بتختنق؟', 'أشجّعه يكح', 'خمس ضربات بين الكتفين', 'خمس ضغطات على البطن', 'أكرر وأطلب الإسعاف لو ما اتفكّش']},
    {t: 'جسم غريب مشبوه (مستوى متقدم)', s: ['أوقف الكل وأبعّد الناس والعيال', 'ما ألمسش وما أقربش من الجسم', 'آخد الوصف والمكان من مسافة آمنة', 'أبلّغ مدير الفرع والجهات المختصة', 'أحذّر المجتمع وأنسحب من نفس طريقي']},
    {t: 'قصف مفاجئ وانت في مكان مفتوح (متقدم)', s: ['أنبطح على الأرض فورًا', 'أزحف لخلف ساتر صلب بعيد عن الشبابيك', 'أغطي راسي ووداني', 'أستنى الهدوء وما أجريش في المفتوح', 'أعدّ الفريق وأبلّغ قبل أي حركة']},
    {t: 'معلومة مضللة عن الفرع بتنتشر (متقدم)', s: ['ما أردش من حسابي الشخصي', 'أوثّق الرابط والمنشور', 'أبلّغ مدير الفرع فورًا', 'الرد الرسمي بالحقائق من الفرع', 'أكمل شغلي بهدوء قدام الناس']},
    {t: 'حشد بيوقف شاحنات المساعدات (متقدم)', s: ['أوقف بأمان وما أزقش في الناس', 'أتواصل بهدوء مع ممثلين عن الحشد', 'أشرح التوزيع المنظم بالكشف', 'أبلّغ التنسيق بالمكان فورًا', 'أعدي باحترام أو أنسحب بخطة بديلة']}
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
    ['أول حاجة نأمّن المكان قبل ما نقرّب من المصاب.', 1, 'صح — سلامتك الأول.'],
    ['الجسم الغريب الملون بألوان زاهية آمن نلمسه.', 0, 'لأ — الألوان الزاهية مش أمان. ما تلمسش وما تقربش وبلّغ.'],
    ['الصدأ على الذخيرة القديمة معناه بطلت تنفجر.', 0, 'لأ — الصدأ بيخفيها وبيخليها أخطر، مش آمنة.'],
    ['نقطة التحكم والفحص البصري قبل دخول منطقة مشبوهة.', 1, 'صح — واعمل في أزواج مع مراقب والعربية على الطريق المعروف.'],
    ['ندخل بيت مهجور في منطقة مشبوهة نشوف فيه إيه.', 0, 'خطر شراك خادعة وذخائر تحت الأنقاض — الدخول بتصريح وفحص مختصين بس.'],
    ['الشظايا بتطير أبعد من موجة الانفجار.', 1, 'صح — عشان كده المسافة والساتر الصلب بيحموا.'],
    ['وقت القصف نجري للعربية بسرعة.', 0, 'لأ — انبطح وازحف لساتر صلب بعيد عن الزجاج الأول.'],
    ['نرد على المعلومة المضللة من حسابنا الشخصي.', 0, 'لأ — وثّق وبلّغ، والرد رسمي من الفرع بالحقائق.'],
    ['أركان الوصول الآمن: قبول ومعلومات وتعريف وقواعد وحماية واتصالات وسلوك شخصي.', 1, 'صح — السبعة بيشتغلوا مع بعض.'],
    ['نوزع المساعدات من ضهر الشاحنة وسط الزق أسرع.', 0, 'لأ — الأقوى بياخد والضعيف بيتداس. التوزيع بنظام وكشف في نقطة آمنة.'],
    ['بعد كل مهمة نعمل تقييم ودروس مستفادة.', 1, 'صح — اللي ما اتوثقش هيتكرر.'],
    ['نرفع رجل المصاب بالنزيف فوق قلبه يوقف الدم.', 0, 'مش بديل عن الضغط المباشر القوي والمستمر — الضغط هو الأساس.'],
    ['نشيل الشاشة اللي اتشربت دم ونحط نضيفة.', 0, 'لأ — زوّد شاش فوق شاش، الشيل بيفك الجلطة.']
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
  /* lab challenges volunteer (pack 14, 2026-12-14): same volunteer as the
     weekly mission — her avatar + recorded voice carry myth/seq feedback.
     Name pending: role label until Mohamed gives it. */
  const VOL_LABEL = 'متطوعة المهمة الأسبوعية';
  function volBubble(parent, text, code, pose) {
    const wrap = document.createElement('div');
    if (typeof setBubble === 'function') setBubble(wrap, {id: code || null, text}, pose || 'weekly-approve.webp');
    else wrap.innerHTML = `<div class="haneen-row"><img src="assets/${pose || 'weekly-approve.webp'}" alt="${VOL_LABEL}"><div class="bubble"><div class="who">${VOL_LABEL}</div><div class="txt">${text}</div></div></div>`;
    parent.appendChild(wrap);
    return wrap;
  }
  function volStrip(parent, sub) {
    const strip = document.createElement('div');
    strip.innerHTML = `<div style="display:flex;align-items:center;gap:10px;margin:2px 0 8px"><img src="assets/weekly-approve.webp" alt="${VOL_LABEL}" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">${VOL_LABEL} معاك</b><div style="font-size:13px;color:var(--muted)">${sub}</div></div></div>`;
    parent.appendChild(strip);
    return strip;
  }
  function stopVol() { try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {} }
  /* ===== LAB HOME (redesign 2026-12-13): visual training stations, not
     text cards — Mohamed: «احنا مش امتحان MCQ دي لعبة». Haneen hero,
     badge medallions, big scene-image tiles. Same entry ids/functions. */
  function labCss() {
    if (el('labHomeCss')) return;
    const st = document.createElement('style'); st.id = 'labHomeCss';
    st.textContent = `
    .lab-hero{position:relative;margin:-18px -16px 0;min-height:218px;overflow:hidden;border-bottom:3px solid var(--red);background:#16030a}
    .lab-hero img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 22%;opacity:.92}
    .lab-hero .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,5,8,.18) 0%,rgba(5,5,8,.05) 38%,rgba(5,5,8,.88) 82%,#0b0b0d 100%),linear-gradient(90deg,rgba(165,13,33,.35),transparent 55%)}
    .lab-hero .in{position:relative;padding:20px 18px 14px;display:flex;flex-direction:column;justify-content:flex-end;min-height:218px}
    .lab-hero .who{color:#ffb3bc;font-weight:800;font-size:13px;text-shadow:0 2px 10px #000}
    .lab-hero .say{font-size:23px;font-weight:900;line-height:1.55;color:#fff;text-shadow:0 3px 16px #000;max-width:88%}
    .lab-medals{display:flex;align-items:center;gap:7px;margin-top:12px}
    .lab-medal{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;background:radial-gradient(circle at 35% 30%,#3a3a42,#17171b 70%);border:2px solid #45454f;filter:grayscale(1);opacity:.45;flex:none}
    .lab-medal.on{border-color:var(--gold);filter:none;opacity:1;background:radial-gradient(circle at 35% 30%,#6b4d12,#241a04 75%);box-shadow:0 0 14px rgba(217,164,65,.45)}
    .lab-medals .cnt{margin-inline-start:auto;font-weight:900;color:var(--gold);font-size:15px;text-shadow:0 2px 8px #000}
    .lab-prog{height:8px;border-radius:99px;background:rgba(255,255,255,.14);margin-top:9px;overflow:hidden}
    .lab-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--red-dark),var(--red-hi),var(--gold));transition:width .6s ease}
    .lab-zone{font-weight:900;font-size:15px;color:var(--muted);margin:20px 2px 10px;display:flex;align-items:center;gap:8px}
    .lab-zone::after{content:"";flex:1;height:1px;background:var(--line)}
    .lab-st{position:relative;display:block;width:100%;text-align:right;border:2px solid #33333b;border-radius:22px;overflow:hidden;padding:0;margin:0 0 14px;background:#111;cursor:pointer;color:#fff;font-family:inherit;box-shadow:0 10px 26px rgba(0,0,0,.45);transition:transform .12s ease,border-color .12s ease}
    .lab-st:active{transform:scale(.975);border-color:var(--red)}
    .lab-st img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .lab-st .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,5,8,.05) 30%,rgba(5,5,8,.62) 68%,rgba(5,5,8,.94) 100%)}
    .lab-st .in{position:relative;display:flex;flex-direction:column;justify-content:flex-end;padding:14px 16px;min-height:158px}
    .lab-st .ttl{font-size:25px;font-weight:900;line-height:1.35;text-shadow:0 3px 14px #000}
    .lab-st .sub{font-size:13.5px;font-weight:700;color:#e8e8ee;text-shadow:0 2px 10px #000;margin-top:2px}
    .lab-st .row{display:flex;align-items:center;gap:8px;margin-top:10px}
    .lab-chip{background:rgba(10,10,14,.72);border:1.5px solid rgba(255,255,255,.35);border-radius:99px;padding:4px 12px;font-size:12.5px;font-weight:800;backdrop-filter:blur(3px)}
    .lab-chip.done{border-color:var(--gold);color:var(--gold)}
    .lab-play{margin-inline-start:auto;width:46px;height:46px;border-radius:50%;background:linear-gradient(180deg,#f21c35,var(--red-dark));display:flex;align-items:center;justify-content:center;font-size:19px;box-shadow:0 6px 18px rgba(232,17,45,.55);flex:none}
    .lab-duo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .lab-duo .lab-st{margin:0}
    .lab-duo .in{min-height:196px;padding:12px 13px}
    .lab-duo .ttl{font-size:20px}
    .lab-duo .sub{font-size:12px}
    .lab-note{text-align:center;color:var(--muted);font-size:12px;line-height:1.9;margin:16px 8px 0}`;
    document.head.appendChild(st);
  }
  function badgeList(L) {
    const st = totalStars();
    return [
      ['❤️', 'قلب منتظم', L.cpr >= 1], ['🩸', 'وقف النزيف', (L.bleed || 0) >= 1], ['🧠', 'عقل مرتب', Object.keys(L.seq).length >= SEQ.length],
      ['🛡️', 'وصول آمن', (L.safe || 0) >= 1], ['🔍', 'محقق أساطير', L.myth >= 9], ['🔥', 'ملتزم', (P.streak_count || 0) >= 3], ['🌟', 'نجم الميدان', st >= 20]];
  }
  function menu() {
    labCss();
    const L = LS(), b = badgeList(L), got = b.filter(x => x[2]).length;
    const seqDone = Object.keys(L.seq).length;
    const chip = (done, txt) => `<span class="lab-chip${done ? ' done' : ''}">${done ? '🏅 ' : ''}${txt}</span>`;
    const station = (id, img, pos, ttl, sub, chipHtml) => `
      <button class="lab-st" id="${id}"><img src="assets/${img}" alt="" style="object-position:${pos}"><span class="shade"></span>
      <span class="in"><span class="ttl">${ttl}</span><span class="sub">${sub}</span>
      <span class="row">${chipHtml}<span class="lab-play">▶</span></span></span></button>`;
    body().innerHTML = `
    <div class="lab-hero"><img class="bg" src="assets/haneen-welcome.webp" alt=""><div class="shade"></div>
      <div class="in"><div class="who">القائدة حنين</div>
      <div class="say">دي ساحة تدريبك يا بطل… اختار محطتك وورّيني إيدك هتعمل إيه.</div>
      <div class="lab-medals">${b.map(x => `<span class="lab-medal${x[2] ? ' on' : ''}" title="${x[1]}">${x[0]}</span>`).join('')}<span class="cnt">${AR(got)}/${AR(b.length)} أوسمة</span></div>
      <div class="lab-prog"><i style="width:${Math.round(got / b.length * 100)}%"></i></div></div></div>
    <div class="lab-zone">🚑 محطات المحاكاة</div>
    ${station('lCpr', 'hana-approve.webp', 'center 12%', '❤️ إنعاش قلبي رئوي', 'مع هنا — متطوعة الإنعاش · إيدك على صدر المصاب نفسه… الإيقاع بيفرق بين نبضة ونبضة', chip(L.cpr >= 1, L.cpr >= 1 ? 'وسام قلب منتظم' : 'لسه ما خدتش الوسام'))}
    ${station('lBleed', 'bleed-fs-pressure.webp', 'center 30%', '🩸 وقف النزيف', 'في الشارع وباللي معاك فعلًا… اضغط ومتسيبش', chip((L.bleed || 0) >= 1, (L.bleed || 0) >= 1 ? 'وسام وقف النزيف' : 'لسه ما خدتش الوسام'))}
    ${station('lSafe', 'safe-scene-checkpoint.webp', 'center 45%', '🛡️ السلامة والوصول الآمن', 'كمين وتوزيع وقافلة… والرجوع الصح نجاح', chip((L.safe || 0) >= 1, (L.safe || 0) >= 1 ? 'وسام وصول آمن' : 'لسه ما خدتش الوسام'))}
    <div class="lab-zone">🎯 تحديات سريعة</div>
    <div class="lab-duo">
    ${station('lSeq', 'weekly-explain.webp', 'center 12%', '🧩 رتّب الخطوات', 'مع متطوعة المهمة الأسبوعية — ثمانية مواقف بمستويات… الترتيب الصح بينقذ', chip(seqDone >= SEQ.length, seqDone >= SEQ.length ? 'وسام عقل مرتب' : AR(seqDone) + '/' + AR(SEQ.length) + ' مواقف'))}
    ${station('lMyth', 'weekly-approve.webp', 'center 12%', '⚡ حقيقة ولا أسطورة', 'مع متطوعة المهمة الأسبوعية — عشر جمل بصوتها… صيّد الخرافة قبل ما تأذي', chip(L.myth >= 9, L.myth >= 9 ? 'وسام محقق أساطير' : 'أحسن نتيجة ' + AR(L.myth || 0) + '/' + AR(10)))}
    </div>
    <p class="lab-note">تدريب مهارات مش بديل عن الكورس. العمق الصح للضغطات (٥–٦ سم) بيتدرّب عليه عملي مع المدرب.</p>`;
    el('lCpr').onclick = cpr; el('lBleed').onclick = bleed; el('lSafe').onclick = safe; el('lSeq').onclick = seq; el('lMyth').onclick = myth;
  }
  /* CPR full simulation (Mohamed 2026-12-10): the lab entry point now runs
     C7CPR (cprsim.js) — same scoring outputs as the old tapper: revived = 15
     points + the «قلب منتظم» badge counter, died after a full effort = 8,
     died poor = 3, all through the same award() path. The legacy 15-tap
     rhythm drill remains ONLY as a fallback if the sim module failed to load. */
  function cpr() {
    if (window.C7CPR) {
      C7CPR.start(body(), {variant: 'lab', speaker: {name: 'هنا — متطوعة الإنعاش', neutral: 'hana-calm.webp', serious: 'hana-warning.webp', proud: 'hana-approve.webp', celebrate: 'hana-celebrate.webp'}}, cprResult);
    } else cprLegacy();
  }
  async function cprResult(res) {
    const pts = res.outcome === 'revived' ? 15 : res.grade === 'effort' ? 8 : 3;
    const L = LS(); if (res.outcome === 'revived') L.cpr = (L.cpr || 0) + 1; save(L);
    const g = await award(pts);
    const pct = Math.max(0, Math.min(100, ((res.avgRate || 0) - 60) / 100 * 100));
    const gauge = `<div class="bpm-gauge"><div class="bpm-zone"></div><div class="bpm-mark" style="left:${pct}%"></div></div><div class="bpm-lbls"><span>60</span><span>100</span><span>120</span><span>160</span></div>`;
    body().innerHTML = `<div class="card"><div class="haneen-row" style="margin-bottom:10px"><img draggable="false" src="assets/${res.outcome === 'revived' ? 'hana-celebrate' : 'hana-warning'}.webp" alt=""><div class="bubble"><div class="who">هنا — متطوعة الإنعاش</div><div class="txt">${res.outcome === 'revived' ? 'رجع بيتنفس… إيدك هي اللي عملت الفرق.' : 'عملنا كل اللي نقدر عليه لحد آخر لحظة… وهنفضل نشتغل لحد الإسعاف.'}</div></div></div><h3>${res.outcome === 'revived' ? '🫀 رجع بيتنفس!' : '🫀 المحاكاة خلصت'}</h3>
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
    stopVol();
    body().innerHTML = '<div id="seqIntro"></div><div class="tr-zone">🧩 اختار موقفك</div>' + SEQ.map((q, i) => `<button class="tr-tile" data-i="${i}"><img class="art" src="assets/sim/sim-${String(i+1).padStart(2,'0')}.webp" alt=""><span class="shade"></span><span class="in" style="min-height:104px"><span class="ttl" style="font-size:20px">${q.t}</span><span class="row"><span class="tr-chip">${LS().seq[i] ? '✅ خلصته' : AR(q.s.length) + ' خطوات'}</span><span class="tr-play">▶</span></span></span></button>`).join('') + '<button class="btn btn-dark" id="sBack">رجوع</button>';
    const intro = volBubble(el('seqIntro'), 'أنا معاك في رتّب الخطوات — رتّب كل موقف بالترتيب الصح، وأنا هأكد لك النتيجة.', null, 'weekly-explain.webp');
    const ii = intro.querySelector('.haneen-row img'); if (ii) { ii.style.width = '118px'; ii.style.height = '158px'; }
    el('sBack').onclick = menu;
    body().querySelectorAll('[data-i]').forEach(b => b.onclick = () => seqPlay(+b.dataset.i));
  }
  function seqPlay(i) {
    const q = SEQ[i]; let next = 0, bad = 0;
    body().innerHTML = `<div id="seqStrip"></div><div class="card"><h3>${q.t}</h3><p>رتّب الخطوات بالترتيب الصح بالضغط عليها.</p><div id="sBox"></div><div id="sOut"></div></div>`;
    volStrip(el('seqStrip'), 'رتّب الخطوات — هأكد لك النتيجة بعد ما تخلص');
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
        const out = el('sOut'); out.innerHTML = '';
        /* LAB-SEQ-R01 not recorded yet: bubble is text-only until the id is
           added to RECORDED in app.js, then her voice plays automatically */
        volBubble(out, `✅ كده الترتيب صح — غلطات: ${AR(bad)}`, 'LAB-SEQ-R01', bad === 0 ? 'weekly-celebrate.webp' : 'weekly-approve.webp');
        const tail = document.createElement('p'); tail.style.fontWeight = '800';
        tail.innerHTML = `${note(g)}<br><button class="btn btn-dark" id="sBk">رجوع</button>`;
        out.appendChild(tail);
        el('sBk').onclick = () => { stopVol(); seq(); };
      };
      el('sBox').appendChild(b);
    });
  }
  function myth() {
    stopVol();
    const qs = sh(MYTH).slice(0, 10); let i = 0, ok = 0, t0 = Date.now();
    const draw = () => {
      if (i >= qs.length) return end();
      const q = qs[i];
      body().innerHTML = `<div class="tr-hero" style="min-height:196px"><img class="bg" src="assets/weekly-listen.webp" alt="${VOL_LABEL}" style="object-position:center 26%"><div class="shade"></div><div class="in" style="min-height:196px"><div class="who">⚡ حقيقة ولا أسطورة · مع ${VOL_LABEL} · ${AR(i + 1)} / ${AR(qs.length)}</div><div class="say" style="font-size:21px">${q[0]}</div></div></div><div class="card">
        <button class="btn btn-red" id="mT">حقيقة ✅</button><button class="btn btn-dark" id="mF">أسطورة ❌</button><div id="mW"></div></div>`;
      const ans = v => { const right = v === q[1]; if (right) ok++; el('mT').disabled = el('mF').disabled = true;
        /* pack 14: first 12 MYTH entries = LAB-MYTH-R01..R12 in her voice;
           the 12 newer entries stay text-only in her bubble until recorded */
        const mi = MYTH.indexOf(q);
        const code = mi >= 0 && mi < 12 ? 'LAB-MYTH-R' + String(mi + 1).padStart(2, '0') : null;
        const fb = el('mW'); fb.innerHTML = '';
        volBubble(fb, (right ? '✅ ' : '❌ ') + q[2], code, right ? 'weekly-approve.webp' : 'weekly-warning.webp');
        const nx = document.createElement('button'); nx.className = 'btn btn-dark'; nx.id = 'mN'; nx.textContent = 'التالي';
        nx.onclick = () => { stopVol(); i++; draw(); };
        fb.appendChild(nx); };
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
      body().innerHTML = `<div class="card"><div style="text-align:center; font-size:54px; font-weight:800; color:var(--gold); line-height:1.15">${AR(ok)}<span style="font-size:24px; color:var(--muted)"> / ${AR(qs.length)}</span></div><div class="stars-big">${'★'.repeat(mStars)}${'☆'.repeat(3 - mStars)}</div><h3 style="text-align:center">نتيجتك: ${AR(ok)} / ${AR(qs.length)}</h3><p style="text-align:center">${note(g)}</p><div id="mVol"></div><button class="btn btn-red" id="mA">لعب تاني</button><button class="btn btn-dark" id="mB">رجوع</button></div>`;
      volBubble(el('mVol'), ok >= 7 ? 'برافو يا بطل، صيّدت الخرافات قبل ما تأذي حد.' : 'جولة للتعلم، والخرافة اللي عرفتها هنا مش هتأذي حد في الميدان. العب تاني.',
        null, ok >= 7 ? 'weekly-celebrate.webp' : 'weekly-calm.webp');
      el('mA').onclick = myth; el('mB').onclick = () => { stopVol(); menu(); };
    }
    draw();
  }
  window.c7Award = award;
  el('btnLab').onclick = () => { snd('click'); menu(); show('scr-lab'); };
})();
