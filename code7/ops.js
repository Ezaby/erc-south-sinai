/* CODE 7 — غرفة العمليات (غرفة إرسال احترافية: بلاغات حية + فرق بطاقة وإرهاق + سجل أحداث + تقرير وردية) وشهادات إتمام المواسم */
(function () {
  SCREENS.push('scr-ops');
  const TM = [['med', '🚑', 'إسعاف', 'إصابات وحالات طبية'], ['sup', '📦', 'لوجستيات', 'مياه وأكل وبطاطين ونقص إمدادات'], ['psy', '💬', 'دعم نفسي', 'خايف أو مصدوم أو محتاج دعم نفسي'], ['fam', '👨‍👩‍👧', 'فريق الروابط الأسرية', 'طفل تايه أو مفقود أو لمّ شمل أسرة']];
  const INC = {med: ['مصاب بنزيف عند مدخل السوق', 'حالة إغماء في الطابور', 'طفل وقع من الدراجة', 'رجل اتخبط في راسه ودوّخ', 'سيدة كسر في دراعها بعد وقعة', 'شاب عنده ضيق نفس ومحتاج تقييم'], sup: ['مياه الشرب خلصت في مركز الإيواء', 'أسرة محتاجة بطاطين', 'نقص شاش ومطهرات', 'الأكل قرب يخلص في نقطة التوزيع', 'خيمة أسرة اتقطعت ومحتاجين بديلة', 'عربية الإمداد محتاجة تتحرك للمخزن'], psy: ['متطوع جديد متوتر', 'سيدة خايفة ومصدومة بعد الحادث', 'رجل منهار وحزين على قريبه', 'طفلة بتعيط من الخوف ومش قادرة تهدا', 'شاب قلقان ومش بينام من ساعة الحادث', 'أم مصدومة وساكتة من ساعة ما وصلت'], fam: ['أم بتدوّر على ابنها التايه', 'طفل تايه بيعيط', 'رجل مفقود وأسرته بتدوّر عليه', 'بنت صغيرة واقفة لوحدها ومش عارفة أهلها فين', 'مسنّ تاه عن أسرته وقت الإخلاء', 'أسرة وصلت وسألت عن قريبهم المفقود']};
  const LOC = {med: ['مدخل السوق', 'نقطة الإيواء', 'الطريق الرئيسي', 'ساحة الانتظار', 'جنب الخيام', 'بوابة المركز'], sup: ['مركز الإيواء', 'نقطة التوزيع', 'المخزن', 'ساحة الخيام', 'مطبخ المركز', 'نقطة الاستقبال'], psy: ['نقطة الإيواء', 'ساحة الانتظار', 'جنب الخيام', 'بوابة المركز', 'ركن الأسر', 'قاعة الاستقبال'], fam: ['بوابة المركز', 'مدخل السوق', 'ساحة الانتظار', 'نقطة الاستقبال', 'جنب الخيام', 'الطريق الرئيسي']};
  // ملاحظات ميدانية وصفية (حقائق بس — من غير ما تسمّي الفريق الصح)
  const NOTE = {med: ['فيه إصابة ظاهرة والحالة بتسوء مع الوقت', 'المصاب واعي بس محتاج تقييم فوري قبل أي نقل', 'الألم واضح وفيه علامات إصابة جسدية', 'الحالة حصلت من دقايق ومحتاجة تدخل سريع'], sup: ['مفيش أي إصابات.. المشكلة في نقص الإمدادات نفسها', 'الناس واقفة في الطابور مستنية والإمداد وقف', 'المخزون قلّ جدًا ومحتاج يتعوّض بسرعة', 'الطلب متكرر من كذا أسرة في نفس النقطة'], psy: ['مفيش أي إصابة جسدية.. الخوف والتوتر هما الصورة الظاهرة', 'الشخص بيبكي ومش قادر يتكلم من الصدمة', 'الحالة محتاجة حد يسمعها ويهدّيها', 'القلق باين جدًا ومأثر على تصرفاته'], fam: ['الشخص سليم جسديًا.. المشكلة إنه بعيد عن أهله ومحدش عارف مكانه', 'الأهل بيسألوا في كل حتة ومحتاجين يوصلوا لبعض', 'فيه بيانات عن الشخص المفقود عند نقطة الاستقبال', 'الحالة محتاجة بحث وتوصيل بالأسرة']};
  const SEV = [{k: 'urg', lbl: 'عاجل 🔴', ttl: 14000, pts: 15, col: '#e8112d'}, {k: 'mid', lbl: 'متوسط 🟡', ttl: 20000, pts: 10, col: '#d9a441'}, {k: 'low', lbl: 'بسيط 🟢', ttl: 26000, pts: 10, col: '#2e9e5b'}];
  const SEASONS = [['الشارة', 6], ['السيل', 6], ['ليلة على الدائري', 9], ['٣:٠٩', 8]];
  const body = () => el('opsBody');
  const bkey = () => 'code7-ops-' + (ME ? ME.userId : '');
  const best = () => +(localStorage.getItem(bkey()) || 0);
  const done = i => (typeof isOwner === 'function' && isOwner()) || Array.from({length: SEASONS[i][1]}, (_, k) => P.episodes['s' + (i + 1) + 'e' + (k + 1)]).every(e => e && e.stars > 0);
  let timer = null; const stop = () => { clearInterval(timer); timer = null; };
  const _show = show; show = function (id) { stop(); _show(id); };
  const play = n => { try { snd(n); } catch (e) {} };
  function menu() {
    stop();
    body().innerHTML = `<div class="card"><h3>🎖 شهاداتك</h3>${SEASONS.map((s, i) => `<button class="btn btn-dark" data-c="${i}" ${done(i) ? '' : 'disabled style="opacity:.4"'}>شهادة الموسم ${AR(i + 1)}: ${s[0]} ${done(i) ? '' : '🔒'}</button>`).join('')}</div>
      <div class="card"><h3>🚨 وردية غرفة العمليات — إزاي تلعب؟</h3>
      <p style="line-height:2">إنت مسؤول الإرسال في غرفة العمليات لمدة <b>٩٠ ثانية</b>. البلاغات هتوصل تباعًا في القايمة 📋 وكل بلاغ ليه مكان 📍 ودرجة خطورة ووقت بيعدّي ⏳</p>
      <p style="line-height:2">١- دوس على أي <b>بلاغ</b> عشان تفتح تفاصيله (المكان والملاحظات الميدانية والوقت اللي فاضل).<br>٢- فكّر: البلاغ ده شغلانة مين؟<br>٣- دوس على <b>الفريق الصح</b> من الأربعة اللي تحت.</p>
      <p style="line-height:2">${TM.map(t => `${t[1]} <b>${t[2]}</b>: ${t[3]}`).join('<br>')}</p>
      <p style="line-height:2">⚡ <b>الخطورة:</b> عاجل 🔴 معاك ١٤ ثانية وبيكسب ١٥ نقطة · متوسط 🟡 ٢٠ ثانية · بسيط 🟢 ٢٦ ثانية — والباقي ١٠ نقاط.<br>🔋 <b>طاقة الفرق:</b> كل مهمة بتاخد ٢٥٪ من طاقة الفريق وبتخليه أبطأ، ولو طاقته نزلت عن ٢٥٪ بيبقى مرهق 😮‍💨 ومش هيقدر يستلم شغل لحد ما ياخد <b>راحة ☕</b> (٦ ثواني وبيرجع ١٠٠٪).<br>❌ الغلط مش بيضيّع البلاغ (بيفضل موجود) بس بينقّص قلب ثقة ❤️.. والبلاغ اللي وقته يخلص بيضيع وبينقّص قلب برضه. لو القلوب خلصت الوردية بتخلص فورًا.<br>📜 سجل الأحداث تحت بيكتب كل حاجة بتحصل بتوقيت الوردية.</p>
      <p>مثال: «طفل تايه بيعيط» 👈 ده شغل 👨‍👩‍👧 <b>فريق الروابط الأسرية</b>.</p></div>
      <button class="btn btn-red" id="oGo">🚨 ابدأ الوردية<small style="display:block;font-weight:400">أعلى نتيجة ليك: ${AR(best())}</small></button>`;
    // Samia's live-conditions update for the ops room (weather only, guarded)
    if (window.C7Weather) { try { const wx = document.createElement('div'); wx.style.marginTop = '14px'; body().appendChild(wx); C7Weather.renderBriefing(wx, {from: 'ops'}); } catch (e) {} }
    el('oGo').onclick = shift; body().querySelectorAll('[data-c]').forEach(b => b.onclick = () => cert(+b.dataset.c));
  }
  function shift() {
    const S = {score: 0, trust: 3, energy: [100, 100, 100, 100], busy: [0, 0, 0, 0], rest: [0, 0, 0, 0], jobs: [0, 0, 0, 0], inc: [], sel: null, t0: Date.now(), next: Date.now() + 700, id: 0, sur: false, over: false, msg: 'دوس على أي بلاغ 📋 عشان تفتح تفاصيله وتبدأ', ok: 0, wrong: 0, lost: 0, streak: 0, bstreak: 0, logs: []};
    const clock = () => { const s = Math.floor((Date.now() - S.t0) / 1000); return AR(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')); };
    const log = m => { S.logs.unshift(clock() + ' · ' + m); if (S.logs.length > 30) S.logs.pop(); const lg = el('oLog'); if (lg) lg.innerHTML = S.logs.slice(0, 8).map(x => `<div style="padding:2px 0;border-bottom:1px dashed rgba(127,127,127,.25)">${x}</div>`).join(''); };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const spawn = () => { const ks = Object.keys(INC), k = pick(ks), r = Math.random(), sv = r < .3 ? SEV[0] : r < .7 ? SEV[1] : SEV[2]; const c = {id: ++S.id, k, txt: pick(INC[k]), loc: pick(LOC[k]), note: pick(NOTE[k]), sv, t0: Date.now(), ttl: sv.ttl}; S.inc.push(c); log(`📋 بلاغ جديد (${sv.lbl}): «${c.txt}» — 📍 ${c.loc}`); return c; };
    body().innerHTML = `<div class="card"><div id="oHud" style="font-weight:800;line-height:1.9"></div><div id="oMsg" style="margin:8px 0;min-height:24px;font-weight:700"></div><div id="oInc"></div><div id="oDetail" style="margin-top:10px"></div></div>
      <p style="text-align:center;margin:6px 0;font-weight:700">مين الفريق الصح للبلاغ اللي اخترته؟ 👇</p>
      <div id="oTeams" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px"></div>
      <div class="card" style="margin-top:10px"><h3 style="margin-top:0">📜 سجل أحداث الوردية</h3><div id="oLog" style="font-size:.85em;line-height:1.7;max-height:190px;overflow:hidden"></div></div>
      <p class="footer-note">${TM.map(t => `${t[1]} ${t[2]}: ${t[3]}`).join(' · ')}</p>`;
    const detail = () => {
      const d = el('oDetail'); if (!d) return;
      const c = S.inc.find(x => x.id === S.sel);
      if (!c) { d.innerHTML = '<p style="text-align:center;opacity:.7;margin:4px 0">اختار بلاغ من القايمة عشان تشوف تفاصيله هنا 🔎</p>'; return; }
      const left = Math.max(0, Math.ceil((c.ttl - (Date.now() - c.t0)) / 1000));
      d.innerHTML = `<div style="border:2px solid ${c.sv.col};border-radius:12px;padding:10px;line-height:2">
        <b>📋 تفاصيل البلاغ:</b> ${c.txt}<br>
        📍 <b>المكان:</b> ${c.loc}<br>
        ⚠️ <b>الخطورة:</b> ${c.sv.lbl}<br>
        📝 <b>ملاحظات ميدانية:</b> ${c.note}<br>
        ⏳ <b>الوقت اللي فاضل:</b> <span id="oDLeft">${AR(left)}</span> ثانية — اختار الفريق الصح من تحت 👇</div>`;
    };
    const draw = () => {
      el('oInc').innerHTML = S.inc.length ? S.inc.map(c => `<button class="btn ${S.sel === c.id ? 'btn-red' : 'btn-dark'}" data-i="${c.id}" style="text-align:right">📋 ${c.txt}<div style="font-weight:400;font-size:.85em;margin-top:2px">📍 ${c.loc} · <span style="color:${c.sv.col};font-weight:800">${c.sv.lbl}</span></div><div class="ib" style="height:5px;border-radius:3px;background:${c.sv.col};margin-top:8px;width:100%"></div></button>`).join('') : '<p style="text-align:center;opacity:.7">استنى.. بلاغ جديد جاي 📞</p>';
      el('oInc').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { play('click'); S.sel = +b.dataset.i; const c = S.inc.find(x => x.id === S.sel); if (c) S.msg = `اخترت: «${c.txt}» — شوف التفاصيل تحت ومين يتعامل معاه 👇`; draw(); });
      detail();
    };
    el('oTeams').innerHTML = TM.map((t, i) => `<div style="border:1px solid rgba(127,127,127,.35);border-radius:12px;padding:6px">
      <button class="btn btn-dark" data-t="${i}" style="margin:0">${t[1]}<small style="display:block">${t[2]}</small></button>
      <div data-st="${i}" style="font-weight:700;font-size:.85em;margin-top:6px;text-align:center">جاهز ✅</div>
      <div style="height:6px;border-radius:3px;background:rgba(127,127,127,.25);margin-top:4px"><div data-en="${i}" style="height:6px;border-radius:3px;background:#2e9e5b;width:100%"></div></div>
      <button class="btn" data-r="${i}" style="display:none;margin:6px 0 0;font-size:.85em;padding:6px">راحة ☕</button></div>`).join('');
    el('oTeams').querySelectorAll('[data-t]').forEach(b => {
      b.onclick = () => team(+b.dataset.t);
      // two-tap (Mohamed 2026-12-09): opening an incident stays single-tap;
      // the ASSIGNMENT is the decision — first tap on a team previews it,
      // second tap sends the team. The buttons live for the whole shift, so
      // the key follows the currently selected incident. Armed only while the
      // tap would really assign (incident selected, team free/fresh); other
      // taps pass through to team()'s guidance messages.
      if (window.C7TT) {
        const i = +b.dataset.t;
        const live = () => {
          if (S.sel == null) return null;
          const c = S.inc.find(x => x.id === S.sel); if (!c) return null;
          const now = Date.now();
          if (now < S.busy[i] || now < S.rest[i] || S.energy[i] < 25) return null;
          return c;
        };
        C7TT.arm(b, {
          key: () => 'ops:' + i + ':' + S.sel,
          action: () => { const c = live(); return TM[i][1] + ' ' + TM[i][2] + ' هيروح لبلاغ: ' + (c ? c.txt : ''); },
          when: () => !!live(),
          valid: () => !!live()
        });
      }
    });
    el('oTeams').querySelectorAll('[data-r]').forEach(b => b.onclick = () => rest(+b.dataset.r));
    function rest(i) {
      const now = Date.now();
      if (now < S.busy[i] || now < S.rest[i]) return;
      S.rest[i] = now + 6000; S.msg = `☕ فريق ${TM[i][2]} بياخد راحة ٦ ثواني.. هيرجع بطاقة كاملة`; log(`☕ فريق ${TM[i][1]} ${TM[i][2]} بدأ راحة`);
    }
    function team(i) {
      if (S.sel == null) { S.msg = 'اختار بلاغ الأول 📋 دوس على أي بلاغ فوق'; return; }
      const now = Date.now();
      if (now < S.rest[i]) { S.msg = `فريق ${TM[i][2]} في راحة ☕.. استنى يخلّص أو اختار فريق تاني`; return; }
      if (S.energy[i] < 25) { S.msg = `فريق ${TM[i][2]} مرهق 😮‍💨 ومش هيقدر يستلم شغل.. ادّيله راحة ☕ الأول`; return; }
      if (now < S.busy[i]) { S.msg = `فريق ${TM[i][2]} مشغول دلوقتي ⏳.. استنى ثواني أو اختار بلاغ تاني`; return; }
      const c = S.inc.find(x => x.id === S.sel); if (!c) { S.sel = null; draw(); return; }
      const right = TM.find(t => t[0] === c.k);
      if (TM[i][0] === c.k) {
        play('correct');
        const dur = 3000 + (100 - S.energy[i]) / 50 * 1000;
        S.busy[i] = now + dur; S.energy[i] = Math.max(0, S.energy[i] - 25); S.jobs[i]++;
        S.score += c.sv.pts; S.ok++; S.streak++; if (S.streak > S.bstreak) S.bstreak = S.streak;
        S.msg = `✅ صح! +${AR(c.sv.pts)} نقطة — «${c.txt}» دي شغلانة ${right[1]} ${right[2]}`;
        log(`✅ «${c.txt}» اتبعت لـ${TM[i][1]} ${TM[i][2]} (+${AR(c.sv.pts)})`);
        if (S.energy[i] < 25) log(`😮‍💨 فريق ${TM[i][1]} ${TM[i][2]} بقى مرهق ومحتاج راحة ☕`);
        S.inc = S.inc.filter(x => x.id !== c.id); S.sel = null;
      } else {
        play('wrong');
        S.trust--; S.wrong++; S.streak = 0;
        S.msg = `❌ غلط.. «${c.txt}» مش شغلانة ${TM[i][2]} — البلاغ لسه موجود، خسرت قلب ثقة ❤️ ركّز وحاول تاني (خسارة وقت!)`;
        log(`❌ محاولة غلط: «${c.txt}» اتبعت لـ${TM[i][1]} ${TM[i][2]} — البلاغ لسه مفتوح`);
      }
      draw();
    }
    log('🚨 الوردية بدأت — ٩٠ ثانية، بالتوفيق يا بطل');
    spawn(); spawn(); draw();
    timer = setInterval(() => {
      const now = Date.now(), el_ = now - S.t0;
      // انتهاء الراحة
      TM.forEach((t, i) => { if (S.rest[i] && now >= S.rest[i]) { S.rest[i] = 0; S.energy[i] = 100; S.msg = `✅ فريق ${t[2]} خلّص راحته ورجع بطاقة ١٠٠٪`; log(`✅ فريق ${t[1]} ${t[2]} خلّص راحته ورجع بكامل طاقته`); } });
      const before = S.inc.length;
      S.inc = S.inc.filter(c => { if (now - c.t0 > c.ttl) { S.trust--; S.lost++; S.streak = 0; if (S.sel === c.id) S.sel = null; S.msg = `⏰ البلاغ «${c.txt}» ضاع قبل ما حد يتعامل معاه`; log(`⏰ بلاغ ضاع: «${c.txt}» — 📍 ${c.loc}`); return false; } return true; });
      if (now >= S.next && S.inc.length < 5) { spawn(); S.next = now + Math.max(1800, 4500 - el_ * 35) + Math.random() * 500; draw(); } else if (before !== S.inc.length) draw();
      if (!S.sur && el_ > 30000) { S.sur = true; if (Math.random() < .5) { S.busy[0] = Math.max(S.busy[0], now + 6000); S.msg = '🌩 مفاجأة: عاصفة رملية! فريق الإسعاف واقف ٦ ثواني'; log('🌩 حدث مفاجئ: عاصفة رملية — فريق 🚑 الإسعاف واقف ٦ ثواني'); } else { spawn(); spawn(); draw(); S.msg = '🚨 مفاجأة: تدافع عند البوابة! بلاغات زيادة وصلت'; log('🚨 حدث مفاجئ: تدافع عند البوابة — بلاغات زيادة وصلت'); } }
      el('oHud').textContent = `⏱ الوقت المتبقي ${AR(Math.max(0, 90 - Math.floor(el_ / 1000)))} ثانية · ⭐ النقاط ${AR(S.score)} · الثقة ${'❤️'.repeat(Math.max(S.trust, 0))} · 📋 بلاغات مفتوحة ${AR(S.inc.length)}`;
      el('oMsg').textContent = S.msg;
      el('oInc').querySelectorAll('[data-i]').forEach(b => { const c = S.inc.find(x => x.id === +b.dataset.i); if (c) b.querySelector('.ib').style.width = Math.max(0, 100 - (now - c.t0) / c.ttl * 100) + '%'; });
      const dl = el('oDLeft'); if (dl) { const c = S.inc.find(x => x.id === S.sel); if (c) dl.textContent = AR(Math.max(0, Math.ceil((c.ttl - (now - c.t0)) / 1000))); }
      el('oTeams').querySelectorAll('[data-t]').forEach(b => { const i = +b.dataset.t, now2 = Date.now(), bz = now2 < S.busy[i], rs = now2 < S.rest[i], fx = S.energy[i] < 25; b.style.opacity = (bz || rs || fx) ? .45 : 1; });
      el('oTeams').querySelectorAll('[data-st]').forEach(d => { const i = +d.dataset.st, now2 = Date.now(); d.textContent = now2 < S.rest[i] ? `في راحة ☕ فاضل ${AR(Math.ceil((S.rest[i] - now2) / 1000))} ث` : now2 < S.busy[i] ? `مشغول ⏳ فاضل ${AR(Math.ceil((S.busy[i] - now2) / 1000))} ث` : S.energy[i] < 25 ? 'مرهق 😮‍💨 محتاج راحة' : 'جاهز ✅'; d.textContent += ` · طاقة ${AR(S.energy[i])}٪`; });
      el('oTeams').querySelectorAll('[data-en]').forEach(d => { const i = +d.dataset.en; d.style.width = S.energy[i] + '%'; d.style.background = S.energy[i] < 25 ? '#e8112d' : S.energy[i] < 60 ? '#d9a441' : '#2e9e5b'; });
      el('oTeams').querySelectorAll('[data-r]').forEach(b => { const i = +b.dataset.r, now2 = Date.now(); b.style.display = (S.energy[i] < 100 && now2 >= S.busy[i] && now2 >= S.rest[i]) ? '' : 'none'; });
      if ((el_ >= 90000 || S.trust <= 0) && !S.over) { S.over = true; end(S); }
    }, 250);
  }
  async function end(S) {
    stop(); const b = best(); if (S.score > b) try { localStorage.setItem(bkey(), S.score); } catch (e) {}
    const g = await window.c7Award(Math.min(20, Math.floor(S.score / 5)));
    const rk = S.score >= 140 ? 'قائد عمليات' : S.score >= 90 ? 'منسّق ميداني' : S.score >= 45 ? 'متطوع غرفة' : 'محتاج تدريب';
    const tot = S.ok + S.wrong, acc = tot ? Math.round(S.ok / tot * 100) : 0;
    body().innerHTML = `<div class="card"><h3>📊 تقرير نهاية الوردية</h3>
      <p style="line-height:2.1"><b>النقاط:</b> ${AR(S.score)} نقطة<br><b>الرتبة:</b> ${rk}${S.trust <= 0 ? ' — الوردية خلصت بدري عشان الثقة خلصت ❤️' : ''}<br>${g > 0 ? '+' + AR(g) + ' نقطة' : 'وصلت سقف النقاط الحرة النهارده'}<br><b>أعلى نتيجة ليك:</b> ${AR(Math.max(b, S.score))}</p>
      <p style="line-height:2.1">✅ بلاغات صحيحة: ${AR(S.ok)}<br>❌ أخطاء: ${AR(S.wrong)}<br>⏰ بلاغات ضاعت: ${AR(S.lost)}<br>🎯 الدقة: ${AR(acc)}٪<br>🔥 أطول سلسلة صح متتالية: ${AR(S.bstreak)}</p>
      <p style="line-height:2.1"><b>شغل كل فريق:</b><br>${TM.map((t, i) => `${t[1]} ${t[2]}: ${AR(S.jobs[i])} مهمة`).join('<br>')}</p>
      <button class="btn btn-red" id="oA">وردية تانية</button><button class="btn btn-dark" id="oB">رجوع</button></div>`;
    el('oA').onclick = shift; el('oB').onclick = menu;
  }
  async function cert(i) {
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1130; const x = cv.getContext('2d');
    try { await document.fonts.ready; } catch (e) {}
    const logo = await loadImg('assets/logo.png'), ff = getComputedStyle(document.body).fontFamily;
    x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, 1600, 1130); x.strokeStyle = '#e8112d'; x.lineWidth = 8; x.strokeRect(40, 40, 1520, 1050); x.lineWidth = 2; x.strokeRect(64, 64, 1472, 1002);
    if (logo) x.drawImage(logo, 700, 100, 200, 200);
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff';
    const T = (t, y, sz, c) => { x.font = `800 ${sz}px ${ff}`; x.fillStyle = c || '#fff'; x.fillText(t, 800, y); };
    T('شهادة إتمام تدريب', 400, 76, '#e8112d'); T('الهلال الأحمر المصري — فرع جنوب سيناء', 470, 36, '#bbb');
    T('تشهد لعبة CODE 7 بأن', 580, 40, '#bbb'); T(ME && ME.name ? ME.name : 'متطوع', 700, 96);
    T(`أتمّ بنجاح الموسم ${AR(i + 1)}: «${SEASONS[i][0]}»`, 810, 52, '#d9a441'); T('الرتبة: ' + rankFor(totalPoints()) + ' — ' + AR(totalPoints()) + ' نقطة', 890, 40);
    T(new Date().toLocaleDateString('ar-EG') + ' — تدريب تفاعلي ومش بديل عن الكورس', 1010, 28, '#888');
    body().innerHTML = '<div class="card" id="cWrap"></div><button class="btn btn-red" id="cDl">⬇️ حمّل الشهادة</button><button class="btn btn-dark" id="cBk">رجوع</button>';
    cv.style.cssText = 'width:100%;border-radius:12px'; el('cWrap').appendChild(cv);
    el('cDl').onclick = () => cv.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'code7-certificate.png'; a.click(); });
    el('cBk').onclick = menu;
  }
  el('btnOps').onclick = () => { snd('click'); menu(); show('scr-ops'); };
})();
