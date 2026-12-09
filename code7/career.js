/* CODE 7 — طبقة «المسيرة» الكاملة: تقييم ٠–١٠ لكل حلقة، ٤ مهارات بتكبر، أحداث مسيرة بين الحلقات،
   ألقاب نهاية موسم، بطاقة مسيرة قابلة للمشاركة، ولوحة مسيرة. حفظ محلي + بيانات التقدم الموجودة — بدون تغيير في Supabase. */
(function () {
  SCREENS.push('scr-career');
  const SKILLS = [['aid', 'الإسعاف', 'cas'], ['comm', 'التواصل', 'trust'], ['team', 'العمل الجماعي', 'team'], ['prin', 'الالتزام', 'prin']];
  const STARMAP = {0: 2, 1: 4, 2: 7, 3: 9}; // تقييم مُستنتج من النجوم للحلقات اللي اتلعبت قبل طبقة المسيرة
  const EVENTS = [
    {t: 'دورة إنعاش متقدمة في الفرع', x: 'الفرع منظم دورة إنعاش متقدمة يوم كامل. تحضر وتستثمر في نفسك، ولا تكتفي بالأساسيات؟', c: [
      {l: 'أحضر الدورة كلها', fx: {aid: 8, comm: -2}, n: 'يوم كامل استثمار في إسعافك — وتواصلك قل شوية عشان غبت عن الفريق.'},
      {l: 'أكتفي بالأساسيات', fx: {aid: 2}, n: 'حافظت على مستواك الأساسي من غير ما تضغط نفسك.'}]},
    {t: 'إعارة لفرع تاني لمدة أسبوع', x: 'فرع تاني محتاج دعم وطلبك بالإعارة أسبوع. تجربة جديدة وشبكة علاقات أوسع — بس بعيد عن فرقتك.', c: [
      {l: 'أروح الإعارة', fx: {team: 8, aid: -2}, n: 'اشتغلت مع فرقة جديدة واتعلمت طرق شغل مختلفة.'},
      {l: 'أفضل مع فرعي', fx: {prin: 3}, n: 'ثباتك مع فرعك بيتبني عليه — التزام واضح.'}]},
    {t: 'ظهور إعلامي عن التدريب', x: 'صفحة الفرع عايزة حد يتكلم عن تجربته في التدريب قدام الكاميرا. صوتك يوصل لناس كتير.', c: [
      {l: 'أطلع وأتكلم', fx: {comm: 8, team: -2}, n: 'كلامك وصل لناس كتير وشجع متطوعين جداد.'},
      {l: 'أرشح زميل أجدر', fx: {team: 4}, n: 'رشحت اللي يستحق — روح فريق حقيقية.'}]},
    {t: 'راحة مستحقة', x: 'ورديات ورا بعض وتركيزك بدأ يقل. القائدة شايفة إنك محتاج ترتاح قبل ما تكمل.', c: [
      {l: 'آخد الراحة وأرجع أقوى', fx: {aid: 2, comm: 2, team: 2, prin: 2}, n: 'رجعت مركز ومتوازن في كل حاجة.'},
      {l: 'أتطوع في وردية إضافية', fx: {prin: 6, aid: -2}, n: 'التزام كبير — بس الإرهاق له تمن على تركيزك.'}]},
    {t: 'تدريب متطوعين جداد', x: 'دفعة متطوعين جداد دخلت الفرع ومحتاجين حد خبرة يمشي معاهم أول الطريق.', c: [
      {l: 'أدربهم بنفسي', fx: {comm: 6, team: 4}, n: 'بقيت مرجع للدفعة الجديدة — خبرتك بتتضاعف لما تتنقل.'},
      {l: 'أركز على مهامي', fx: {aid: 3}, n: 'ركزت في شغلك الميداني وطورت نفسك فيه.'}]},
    {t: 'مؤتمر الهلال السنوي', x: 'مقعد متاح لممثل من فرعك في المؤتمر السنوي — محاضرات وتبادل خبرات مع كل الفروع.', c: [
      {l: 'أحضر المؤتمر', fx: {prin: 6, comm: 3}, n: 'رجعت بفهم أعمق لمبادئ الحركة وشبكة معارف أوسع.'},
      {l: 'أغطي الوردية مكان الزملا', fx: {team: 6}, n: 'سندت فرقتك وهي بتمثل الفرع — شغل صامت بيتبني عليه.'}]},
    {t: 'كورس دعم نفسي أولي', x: 'كورس قصير في الدعم النفسي الأولي اتفتح باب التقديم له. مهارة بتفرق جدًا في الميدان.', c: [
      {l: 'أكمل الكورس', fx: {comm: 7, aid: 2}, n: 'بقيت تعرف تسمع وتحتوي قبل ما تسعف.'},
      {l: 'أأجله لوقت تاني', fx: {aid: 3}, n: 'أجلته وركزت طاقتك في الإسعاف العملي.'}]},
    {t: 'مهمة ليلية طارئة', x: 'بلاغ متأخر بالليل والفرقة محتاجة حد يستجيب بسرعة. الاستجابة الليلية أصعب بس أثرها أكبر.', c: [
      {l: 'أستجيب فورًا', fx: {prin: 7, aid: 3}, n: 'كنت هناك وقت ما الناس احتاجتك فعلًا.'},
      {l: 'أرشح بديل جاهز', fx: {team: 3}, n: 'وصلت البلاغ لحد جاهز من غير تأخير.'}]}
  ];
  const body = () => el('careerBody');
  const key = () => 'code7-career-' + (ME ? ME.userId : '');
  const blank = () => ({ratings: {}, xp: {aid: 0, comm: 0, team: 0, prin: 0}, pending: null, evDone: 0, seeded: false});
  function load() {
    let s = blank();
    try { const raw = localStorage.getItem(key()); if (raw) s = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
    if (!s.seeded) { // بذرة من التقدم الموجود: تقييم من النجوم (أو التقييم المحفوظ) + خبرة بداية
      Object.entries(P.episodes || {}).forEach(([id, e]) => {
        if (s.ratings[id] == null) s.ratings[id] = (e.rating != null ? e.rating : STARMAP[e.stars || 0]);
        const g = Math.round((e.stars || 0) / 3 * 6);
        SKILLS.forEach(([k]) => { s.xp[k] = (s.xp[k] || 0) + g; });
      });
      s.seeded = true; save(s);
    }
    return s;
  }
  function save(s) { try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) {} }
  const avgOf = vals => vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
  const myAvg = s => avgOf(Object.values(s.ratings));
  const seasonAvg = (s, si) => avgOf(DATA.seasons[si].episodes.map(e => s.ratings[e.id]).filter(v => v != null));
  const seasonTitle = a => a == null ? null : a >= 8.5 ? '🏆 قائد الموسم' : a >= 7 ? '⭐ نجم الموسم' : a >= 5 ? '🎖 مسعف الموسم' : '🌱 متطوع الموسم';
  const lvl = sc => sc >= 90 ? 'قائد' : sc >= 70 ? 'خبير' : sc >= 45 ? 'متمكن' : sc >= 20 ? 'واعد' : 'نامي';
  const score = xp => Math.min(100, Math.round(xp || 0));
  const fxText = fx => Object.entries(fx).map(([k, v]) => `${v > 0 ? '+' : ''}${AR(v)} ${SKILLS.find(s => s[0] === k)[1]}`).join(' · ');

  function eventCard(s, host) {
    if (s.pending == null) return;
    const ev = EVENTS[s.pending % EVENTS.length];
    const card = document.createElement('div'); card.className = 'card';
    card.style.borderColor = 'var(--gold,#c9a44e)';
    card.innerHTML = `<h3 style="margin-top:0">⚡ حدث مسيرة: ${esc(ev.t)}</h3><p style="line-height:2; margin:6px 0">${esc(ev.x)}</p>` +
      ev.c.map((c, i) => `<button class="btn ${i === 0 ? 'btn-red' : 'btn-dark'}" data-ev="${i}">${esc(c.l)}<small style="display:block;font-weight:400">${fxText(c.fx)}</small></button>`).join('');
    card.querySelectorAll('[data-ev]').forEach(b => {
      // two-tap: a career-event choice applies permanent skill effects —
      // first tap previews the choice and its effects, second confirms
      if (window.C7TT) { const c0 = ev.c[+b.dataset.ev]; C7TT.arm(b, {key: 'ev:' + s.pending + ':' + b.dataset.ev,
        action: c0.l + ' (' + fxText(c0.fx) + ')', valid: () => s.pending != null && document.contains(b)}); }
      b.onclick = () => {
      const c = ev.c[+b.dataset.ev];
      Object.entries(c.fx).forEach(([k, v]) => { s.xp[k] = Math.max(0, (s.xp[k] || 0) + v); });
      s.evDone++; s.pending = null; save(s);
      card.innerHTML = `<h3 style="margin-top:0">⚡ ${esc(ev.t)}</h3><p style="line-height:2; margin:6px 0">${esc(c.n)}</p><p style="font-weight:800">${fxText(c.fx)}</p>`;
      snd('success');
      };
    });
    host.appendChild(card);
  }

  function record(ep, rating, stars, meters, isNew) {
    const s = load();
    s.ratings[ep.id] = Math.max(s.ratings[ep.id] || 0, rating);
    SKILLS.forEach(([k, , mk]) => { s.xp[k] = (s.xp[k] || 0) + Math.round(Math.max(0, meters[mk] || 0) / 10); });
    if (isNew && s.pending == null) s.pending = (Object.keys(P.episodes).length + s.evDone) % EVENTS.length;
    save(s);
    const host = el('playBody');
    if (host && s.pending != null) eventCard(s, host);
  }

  async function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
  async function makeCard() {
    const s = load(); const avg = myAvg(s);
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const x = cv.getContext('2d');
    try { await document.fonts.ready; } catch (e) {}
    const logo = await loadImg('assets/logo.png'), ff = getComputedStyle(document.body).fontFamily;
    x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = '#e8112d'; x.lineWidth = 8; x.strokeRect(30, 30, 1020, 1290); x.lineWidth = 2; x.strokeRect(52, 52, 976, 1246);
    if (logo) x.drawImage(logo, 440, 70, 200, 200);
    x.direction = 'rtl'; x.textAlign = 'center';
    const T = (t, y, sz, c, w) => { x.font = `${w || 800} ${sz}px ${ff}`; x.fillStyle = c || '#fff'; x.fillText(t, 540, y); };
    T('بطاقة مسيرة — CODE 7', 350, 64, '#e8112d');
    T(ME && ME.name ? ME.name : 'متطوع', 450, 84);
    T('الرتبة: ' + rankFor(totalPoints()) + ' · ' + AR(totalPoints()) + ' نقطة', 520, 40, '#d9a441');
    T('متوسط تقييم المسيرة: ' + (avg == null ? '—' : AR(avg)) + ' / ١٠', 590, 44);
    T('مهمات منجزة: ' + AR(Object.keys(P.episodes || {}).length), 650, 38, '#bbb');
    let y = 760;
    SKILLS.forEach(([k, label]) => {
      const sc = score(s.xp[k]);
      x.textAlign = 'right'; x.font = `800 40px ${ff}`; x.fillStyle = '#fff';
      x.fillText(`${label} — ${lvl(sc)}`, 980, y);
      x.fillStyle = '#2a2a2e'; x.fillRect(100, y + 18, 880, 26);
      x.fillStyle = '#e8112d'; x.fillRect(100 + (880 * (100 - sc) / 100), y + 18, 880 * sc / 100, 26);
      x.textAlign = 'center'; y += 105;
    });
    const titles = DATA.seasons.map((ss, si) => seasonDone(si + 1) ? `الموسم ${AR(ss.num)} «${ss.title}»: ${seasonTitle(seasonAvg(s, si)) || ''}` : null).filter(Boolean);
    y += 10; titles.forEach(t => { T(t, y, 36, '#d9a441'); y += 58; });
    T(new Date().toLocaleDateString('ar-EG') + ' — الهلال الأحمر المصري، فرع جنوب سيناء', 1280, 28, '#888');
    const url = cv.toDataURL('image/png');
    const w = window.open('', '_blank');
    body().innerHTML = `<div class="card"><h3 style="margin-top:0">📸 بطاقة مسيرتك</h3><img src="${url}" style="width:100%;border-radius:12px" alt="بطاقة المسيرة"></div>
      <a class="btn btn-red" href="${url}" download="code7-career.png" style="text-align:center;text-decoration:none">⬇️ حمّل البطاقة</a>
      <button class="btn btn-dark" id="crBack">رجوع لمسيرتي</button>`;
    if (w) w.close();
    el('crBack').onclick = () => renderCareer();
  }

  async function careerBoard(box) {
    let rows = [];
    try { const r = await sb.from('game_leaderboard').select('*').order('total_points', {ascending: false}).limit(60); if (r.data) rows = r.data; } catch (e) {}
    const hasEp = rows.length && rows[0] && ('episodes' in rows[0]);
    if (!hasEp) { box.innerHTML = '<p style="line-height:1.9">لوحة المسيرة العامة بتتحسب من تقييمات الحلقات — هتظهر هنا أول ما بياناتها تتاح. مسيرتك الشخصية فوق كاملة ومحفوظة.</p>'; return; }
    const scored = rows.map(r => {
      const eps = Object.values(r.episodes || {});
      const vals = eps.map(e => (e.rating != null ? e.rating : STARMAP[e.stars || 0]));
      return {r, avg: avgOf(vals), n: eps.length};
    }).filter(o => o.avg != null).sort((a, b) => b.avg - a.avg || b.n - a.n).slice(0, 10);
    if (!scored.length) { box.innerHTML = '<p style="line-height:1.9">لسه مفيش تقييمات مسيرة على اللوحة.</p>'; return; }
    const medals = ['🥇', '🥈', '🥉'];
    box.innerHTML = `<table class="lb">${scored.map((o, i) => `<tr>
      <td style="width:38px">${medals[i] || AR(i + 1)}</td>
      <td>${esc(maskName(o.r))} <span class="badge ${o.r.player_type === 'volunteer' ? 'vol' : ''}">${o.r.player_type === 'volunteer' ? 'متطوع' : 'زائر'}</span></td>
      <td style="text-align:left; font-weight:800">${AR(o.avg)} / ١٠ · ${AR(o.n)} مهمة</td></tr>`).join('')}</table>`;
  }

  function renderCareer() {
    const s = load(); const avg = myAvg(s);
    const missions = Object.keys(P.episodes || {}).length;
    body().innerHTML = `
      <div class="card"><h3 style="margin-top:0">🎖 مسيرة ${esc(ME && ME.name ? ME.name : 'متطوع')}</h3>
        <div class="summary-nums">
          <div class="stat"><b>${avg == null ? '—' : AR(avg)}</b><span>متوسط التقييم / ١٠</span></div>
          <div class="stat"><b>${AR(missions)}</b><span>مهمة منجزة</span></div>
          <div class="stat"><b>${esc(rankFor(totalPoints()))}</b><span>رتبتك</span></div>
        </div>
      </div>
      <div class="card"><h3 style="margin-top:0">مهاراتك — بتكبر مع اللعب</h3>
        ${SKILLS.map(([k, label]) => { const sc = score(s.xp[k]); return `<div class="meter" style="margin:10px 0">${label} — ${lvl(sc)} (${AR(sc)}٪)<div class="bar"><div class="fill" style="width:${sc}%"></div></div></div>`; }).join('')}
      </div>
      <div id="careerEvent"></div>
      <div class="card"><h3 style="margin-top:0">ألقاب المواسم</h3>
        <div class="cr-steps">
        ${DATA.seasons.map((ss, si) => {
          const doneS = seasonDone(si + 1); const a = seasonAvg(s, si);
          const n = ss.episodes.filter(e => P.episodes[e.id]).length;
          const st = doneS ? 'done' : n > 0 ? 'prog' : 'todo';
          return `<div class="cr-node ${st}"><span class="cr-dot">${doneS ? '🏆' : AR(ss.num)}</span><div class="cr-body"><b>الموسم ${AR(ss.num)} «${esc(ss.title)}»</b><span>${doneS ? (a != null ? `متوسط ${AR(a)}` : '') : `لسه (${AR(n)} / ${AR(ss.episodes.length)} حلقات)`}</span>${doneS && seasonTitle(a) ? `<span class="cr-title-chip">${seasonTitle(a)}</span>` : ''}</div></div>`;
        }).join('')}
        </div>
      </div>
      <button class="btn btn-red" id="crCard">📸 اعمل بطاقة مسيرتي للمشاركة</button>
      <div class="card"><h3 style="margin-top:0">🏆 لوحة المسيرة</h3><div id="careerBoard">جارٍ التحميل…</div></div>`;
    if (s.pending != null) eventCard(s, el('careerEvent'));
    el('crCard').onclick = () => makeCard();
    careerBoard(el('careerBoard'));
  }

  window.C7Career = {record};
  el('btnCareer').onclick = () => { snd('click'); renderCareer(); show('scr-career'); };
})();
