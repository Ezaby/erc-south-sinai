/* CODE 7 — غرفة العمليات (إدارة موارد تحت ضغط + مفاجآت) وشهادات إتمام المواسم */
(function () {
  SCREENS.push('scr-ops');
  const TM = [['med', '🚑', 'إسعاف'], ['sup', '📦', 'لوجستيات'], ['psy', '💬', 'دعم نفسي']];
  const INC = {med: ['مصاب بنزيف عند مدخل السوق', 'حالة إغماء في الطابور', 'طفل وقع من الدراجة'], sup: ['مياه الشرب خلصت في مركز الإيواء', 'أسرة محتاجة بطاطين', 'نقص شاش ومطهرات'], psy: ['أم منهارة بتدوّر على ابنها', 'طفل تايه بيعيط', 'متطوع جديد متوتر']};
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
      <button class="btn btn-red" id="oGo">🚨 ابدأ وردية غرفة العمليات<small style="display:block;font-weight:400">أعلى نتيجة ليك: ${AR(best())}</small></button>
      <p class="footer-note">٦٠ ثانية: بلاغات بتوصل والوقت بيجري. وزّع الفرق صح، واحذر المفاجآت.</p>`;
    el('oGo').onclick = shift; body().querySelectorAll('[data-c]').forEach(b => b.onclick = () => cert(+b.dataset.c));
  }
  function shift() {
    const S = {score: 0, trust: 3, busy: [0, 0, 0], inc: [], sel: null, t0: Date.now(), next: Date.now() + 800, id: 0, sur: false, msg: 'اختار الفريق وبعدين البلاغ'};
    const spawn = () => { const k = Object.keys(INC)[Math.floor(Math.random() * 3)], a = INC[k]; S.inc.push({id: ++S.id, k, txt: a[Math.floor(Math.random() * a.length)], t0: Date.now(), ttl: 12000}); };
    body().innerHTML = '<div class="card"><div id="oHud" style="font-weight:800"></div><div id="oMsg" style="margin:8px 0;min-height:24px"></div><div id="oInc"></div></div><div id="oTeams" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div>';
    const draw = () => {
      el('oInc').innerHTML = S.inc.map(c => `<button class="btn btn-dark" data-i="${c.id}" style="text-align:right">${TM.find(t => t[0] === c.k)[1]} ${c.txt}<div class="ib" style="height:5px;border-radius:3px;background:var(--red);margin-top:8px;width:100%"></div></button>`).join('');
      el('oInc').querySelectorAll('[data-i]').forEach(b => b.onclick = () => hit(+b.dataset.i));
    };
    el('oTeams').innerHTML = TM.map((t, i) => `<button class="btn btn-dark" data-t="${i}">${t[1]}<small style="display:block">${t[2]}</small></button>`).join('');
    el('oTeams').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (Date.now() > S.busy[+b.dataset.t]) S.sel = +b.dataset.t; S.msg = S.sel == null ? 'الفريق مشغول' : 'اختار البلاغ'; });
    function hit(id) {
      if (S.sel == null) { S.msg = 'اختار فريق الأول'; return; }
      const c = S.inc.find(x => x.id === id); if (!c) return;
      if (TM[S.sel][0] === c.k) { S.score += 10; S.busy[S.sel] = Date.now() + 4000; S.msg = '✅ تم التعامل'; } else { S.trust--; S.busy[S.sel] = Date.now() + 3000; S.msg = '❌ فريق غلط — ضاعت دقايق'; }
      S.inc = S.inc.filter(x => x.id !== id); S.sel = null; draw();
    }
    timer = setInterval(() => {
      const now = Date.now(), el_ = now - S.t0;
      const before = S.inc.length; S.inc = S.inc.filter(c => { if (now - c.t0 > c.ttl) { S.trust--; S.msg = '⏰ بلاغ ضاع'; return false; } return true; });
      if (now >= S.next && S.inc.length < 5) { spawn(); S.next = now + Math.max(1700, 3600 - el_ * 30); draw(); } else if (before !== S.inc.length) draw();
      if (!S.sur && el_ > 28000) { S.sur = true; if (Math.random() < .5) { S.busy[0] = now + 8000; S.msg = '🌩 عاصفة رملية: فريق الإسعاف متوقف ٨ ثواني!'; } else { spawn(); spawn(); spawn(); draw(); S.msg = '🚨 تدافع! ٣ بلاغات مرة واحدة!'; } }
      el('oHud').textContent = `النتيجة ${AR(S.score)} · الثقة ${'❤️'.repeat(Math.max(S.trust, 0))} · ${AR(Math.max(0, 60 - Math.floor(el_ / 1000)))} ث`;
      el('oMsg').textContent = S.msg;
      el('oInc').querySelectorAll('[data-i]').forEach(b => { const c = S.inc.find(x => x.id === +b.dataset.i); if (c) b.querySelector('.ib').style.width = Math.max(0, 100 - (now - c.t0) / c.ttl * 100) + '%'; });
      el('oTeams').querySelectorAll('[data-t]').forEach(b => { const i = +b.dataset.t; b.style.opacity = now < S.busy[i] ? .35 : 1; b.style.borderColor = S.sel === i ? 'var(--red)' : ''; });
      if (el_ >= 60000 || S.trust <= 0) end(S);
    }, 250);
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
