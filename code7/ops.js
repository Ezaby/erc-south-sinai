/* CODE 7 — غرفة العمليات (نسخة مبسطة: بلاغ → اختار الفريق الصح) وشهادات إتمام المواسم */
(function () {
  SCREENS.push('scr-ops');
  const TM = [['med', '🚑', 'إسعاف', 'إصابات وحالات طبية'], ['sup', '📦', 'لوجستيات', 'مياه وأكل وبطاطين ونقص إمدادات'], ['psy', '💬', 'دعم نفسي', 'خايف أو مصدوم أو محتاج دعم نفسي'], ['fam', '👨‍👩‍👧', 'فريق الروابط الأسرية', 'طفل تايه أو مفقود أو لمّ شمل أسرة']];
  const INC = {med: ['مصاب بنزيف عند مدخل السوق', 'حالة إغماء في الطابور', 'طفل وقع من الدراجة'], sup: ['مياه الشرب خلصت في مركز الإيواء', 'أسرة محتاجة بطاطين', 'نقص شاش ومطهرات'], psy: ['متطوع جديد متوتر', 'سيدة خايفة ومصدومة بعد الحادث', 'رجل منهار وحزين على قريبه'], fam: ['أم بتدوّر على ابنها التايه', 'طفل تايه بيعيط', 'رجل مفقود وأسرته بتدوّر عليه']};
  const SEASONS = [['الشارة', 6], ['السيل', 6], ['ليلة على الدائري', 9], ['٣:٠٩', 8]];
  const body = () => el('opsBody');
  const bkey = () => 'code7-ops-' + (ME ? ME.userId : '');
  const best = () => +(localStorage.getItem(bkey()) || 0);
  const done = i => (typeof isOwner === 'function' && isOwner()) || Array.from({length: SEASONS[i][1]}, (_, k) => P.episodes['s' + (i + 1) + 'e' + (k + 1)]).every(e => e && e.stars > 0);
  let timer = null; const stop = () => { clearInterval(timer); timer = null; };
  const _show = show; show = function (id) { stop(); _show(id); };
  function menu() {
    stop();
    body().innerHTML = `<div class="card"><h3>🎖 شهاداتك</h3>${SEASONS.map((s, i) => `<button class="btn btn-dark" data-c="${i}" ${done(i) ? '' : 'disabled style="opacity:.4"'}>شهادة الموسم ${AR(i + 1)}: ${s[0]} ${done(i) ? '' : '🔒'}</button>`).join('')}</div>
      <div class="card"><h3>🚨 وردية غرفة العمليات — إزاي تلعب؟</h3>
      <p style="line-height:2">١- هيوصلك <b>بلاغ</b> 📋.. دوس عليه.<br>٢- فكّر: البلاغ ده شغلانة مين؟<br>٣- دوس على <b>الفريق الصح</b> من الأربعة اللي تحت.</p>
      <p style="line-height:2">${TM.map(t => `${t[1]} <b>${t[2]}</b>: ${t[3]}`).join('<br>')}</p>
      <p>مثال: «طفل تايه بيعيط» 👈 ده شغل 👨‍👩‍👧 <b>فريق الروابط الأسرية</b>.<br>عندك ٦٠ ثانية.. كل بلاغ صح بـ١٠ نقاط، والغلط أو البلاغ اللي يضيع بينقّص من قلوب الثقة ❤️</p></div>
      <button class="btn btn-red" id="oGo">🚨 ابدأ الوردية<small style="display:block;font-weight:400">أعلى نتيجة ليك: ${AR(best())}</small></button>`;
    // Samia's live-conditions update for the ops room (weather only, guarded)
    if (window.C7Weather) { try { const wx = document.createElement('div'); wx.style.marginTop = '14px'; body().appendChild(wx); C7Weather.renderBriefing(wx, {from: 'ops'}); } catch (e) {} }
    el('oGo').onclick = shift; body().querySelectorAll('[data-c]').forEach(b => b.onclick = () => cert(+b.dataset.c));
  }
  function shift() {
    const S = {score: 0, trust: 3, busy: [0, 0, 0, 0], inc: [], sel: null, t0: Date.now(), next: Date.now() + 900, id: 0, sur: false, msg: 'دوس على أي بلاغ 📋 عشان تبدأ'};
    const spawn = () => { const ks = Object.keys(INC), k = ks[Math.floor(Math.random() * ks.length)], a = INC[k]; S.inc.push({id: ++S.id, k, txt: a[Math.floor(Math.random() * a.length)], t0: Date.now(), ttl: 18000}); };
    body().innerHTML = `<div class="card"><div id="oHud" style="font-weight:800"></div><div id="oMsg" style="margin:8px 0;min-height:24px;font-weight:700"></div><div id="oInc"></div></div>
      <p style="text-align:center;margin:6px 0;font-weight:700">مين الفريق الصح للبلاغ اللي اخترته؟ 👇</p>
      <div id="oTeams" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px"></div>
      <p class="footer-note">${TM.map(t => `${t[1]} ${t[2]}: ${t[3]}`).join(' · ')}</p>`;
    const draw = () => {
      el('oInc').innerHTML = S.inc.length ? S.inc.map(c => `<button class="btn ${S.sel === c.id ? 'btn-red' : 'btn-dark'}" data-i="${c.id}" style="text-align:right">📋 ${c.txt}<div class="ib" style="height:5px;border-radius:3px;background:var(--red);margin-top:8px;width:100%"></div></button>`).join('') : '<p style="text-align:center;opacity:.7">استنى.. بلاغ جديد جاي 📞</p>';
      el('oInc').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { S.sel = +b.dataset.i; const c = S.inc.find(x => x.id === S.sel); S.msg = `اخترت: «${c.txt}».. مين يتعامل معاه؟ دوس على الفريق الصح 👇`; draw(); });
    };
    el('oTeams').innerHTML = TM.map((t, i) => `<button class="btn btn-dark" data-t="${i}">${t[1]}<small style="display:block">${t[2]}</small><small class="bz" style="display:block;font-weight:400"></small></button>`).join('');
    el('oTeams').querySelectorAll('[data-t]').forEach(b => b.onclick = () => team(+b.dataset.t));
    function team(i) {
      if (S.sel == null) { S.msg = 'اختار بلاغ الأول 📋 دوس على أي بلاغ فوق'; return; }
      const now = Date.now();
      if (now < S.busy[i]) { S.msg = `فريق ${TM[i][2]} مشغول دلوقتي.. استنى ثواني أو اختار بلاغ تاني`; return; }
      const c = S.inc.find(x => x.id === S.sel); if (!c) { S.sel = null; draw(); return; }
      const right = TM.find(t => t[0] === c.k);
      if (TM[i][0] === c.k) { S.score += 10; S.busy[i] = now + 2500; S.msg = `✅ صح! «${c.txt}» دي شغلانة ${right[1]} ${right[2]}`; }
      else { S.trust--; S.busy[i] = now + 2000; S.msg = `❌ غلط.. «${c.txt}» دي شغلانة ${right[1]} ${right[2]} مش ${TM[i][2]}`; }
      S.inc = S.inc.filter(x => x.id !== c.id); S.sel = null; draw();
    }
    timer = setInterval(() => {
      const now = Date.now(), el_ = now - S.t0;
      const before = S.inc.length; S.inc = S.inc.filter(c => { if (now - c.t0 > c.ttl) { S.trust--; if (S.sel === c.id) S.sel = null; S.msg = `⏰ البلاغ «${c.txt}» ضاع قبل ما حد يتعامل معاه`; return false; } return true; });
      if (now >= S.next && S.inc.length < 4) { spawn(); S.next = now + Math.max(2200, 4200 - el_ * 30); draw(); } else if (before !== S.inc.length) draw();
      if (!S.sur && el_ > 30000) { S.sur = true; if (Math.random() < .5) { S.busy[0] = now + 6000; S.msg = '🌩 مفاجأة: عاصفة رملية! فريق الإسعاف واقف ٦ ثواني'; } else { spawn(); spawn(); draw(); S.msg = '🚨 مفاجأة: تدافع عند البوابة! بلاغات زيادة وصلت'; } }
      el('oHud').textContent = `النتيجة ${AR(S.score)} · الثقة ${'❤️'.repeat(Math.max(S.trust, 0))} · فاضل ${AR(Math.max(0, 60 - Math.floor(el_ / 1000)))} ثانية`;
      el('oMsg').textContent = S.msg;
      el('oInc').querySelectorAll('[data-i]').forEach(b => { const c = S.inc.find(x => x.id === +b.dataset.i); if (c) b.querySelector('.ib').style.width = Math.max(0, 100 - (now - c.t0) / c.ttl * 100) + '%'; });
      el('oTeams').querySelectorAll('[data-t]').forEach(b => { const i = +b.dataset.t, bz = now < S.busy[i]; b.style.opacity = bz ? .45 : 1; b.querySelector('.bz').textContent = bz ? 'مشغول..' : ''; });
      if (el_ >= 60000 || S.trust <= 0) end(S);
    }, 250);
    draw();
  }
  async function end(S) {
    stop(); const b = best(); if (S.score > b) try { localStorage.setItem(bkey(), S.score); } catch (e) {}
    const g = await window.c7Award(Math.min(20, Math.floor(S.score / 5)));
    const rk = S.score >= 120 ? 'قائد عمليات' : S.score >= 70 ? 'منسّق ميداني' : S.score >= 30 ? 'متطوع في الغرفة' : 'محتاج تدريب';
    body().innerHTML = `<div class="card"><h3>انتهت الوردية: ${AR(S.score)} نقطة</h3><p>${rk}${S.trust <= 0 ? ' — الثقة خلصت' : ''}<br>${g > 0 ? '+' + AR(g) + ' نقطة' : 'وصلت سقف النقاط الحرة النهارده'}</p><button class="btn btn-red" id="oA">وردية تانية</button><button class="btn btn-dark" id="oB">رجوع</button></div>`;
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
