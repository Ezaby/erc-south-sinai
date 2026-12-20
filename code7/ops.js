/* CODE 7 v70 — غرفة العمليات الموحدة (دمج غرفة العمليات + وضع المناوبة)
   لعبة مش كتاب: مشهد حي، بلاغات نابضة على خريطة عمليات، فرق تتحرك،
   التعليم داخل اللعب بجملة واحدة من القائدة حنين. الشهادات ركن بصري صغير. */
(function () {
  SCREENS.push('scr-ops');
  const TEAMS = [
    { k: 'med', name: 'إسعاف', col: '#e8112d', icon: '<path d="M12 3v18M3 12h18" stroke-width="5" stroke-linecap="round"/>' },
    { k: 'sup', name: 'لوجستيات', col: '#d9a441', icon: '<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8" fill="none" stroke-width="2"/>' },
    { k: 'psy', name: 'دعم نفسي', col: '#35c26e', icon: '<path d="M12 21s-7-4.6-9.5-9C.9 8.9 2.6 5 6.2 5c2.2 0 3.7 1.2 5.8 3.4C14.1 6.2 15.6 5 17.8 5c3.6 0 5.3 3.9 3.7 7C19 16.4 12 21 12 21z" fill="currentColor" stroke="none"/>' },
    { k: 'fam', name: 'روابط أسرية', col: '#4aa3e8', icon: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5" fill="none" stroke-width="2"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 15.2c2.6.2 4.6 1.7 5.3 4.8" fill="none" stroke-width="2"/>' }
  ];
  const CITIES = {
    rassudr: { name: 'رأس سدر', x: 78, y: 79, travel: 16 }, abuzenima: { name: 'أبو زنيمة', x: 125, y: 181, travel: 12 },
    aburudeis: { name: 'أبو رديس', x: 134, y: 208, travel: 9 }, eltor: { name: 'الطور', x: 186, y: 328, travel: 4 },
    catherine: { name: 'سانت كاترين', x: 228, y: 269, travel: 13 }, sharm: { name: 'شرم الشيخ', x: 269, y: 387, travel: 11 },
    dahab: { name: 'دهب', x: 292, y: 278, travel: 17 }, nuweiba: { name: 'نويبع', x: 308, y: 184, travel: 21 },
    taba: { name: 'طابا', x: 337, y: 98, travel: 24 }
  };
  const POOL = [
    ['sharm','med',2,0,'ضربة شمس عند الشاطئ'],['dahab','med',3,1,'حادث طريق: نزيف في الرجل'],
    ['eltor','med',1,0,'إغماء في طابور توزيع'],['catherine','med',2,0,'متسلق وقع: اشتباه كسر'],
    ['nuweiba','med',2,0,'جرح بينزف في مخيم شاطئ'],['taba','med',1,0,'إصابة رجل على الشاطئ'],
    ['rassudr','med',3,1,'حادث: فاقد وعي وتنفس ضعيف'],['sharm','med',3,1,'خرج من المية وتنفسه ضعيف'],
    ['eltor','sup',2,0,'أسر محتاجة بطاطين ومياه'],['catherine','sup',3,1,'سيل قطع الطريق عن قرية'],
    ['nuweiba','sup',2,0,'نقص خيام وبطاطين بعد السيل'],['abuzenima','sup',1,0,'نقطة توزيع محتاجة إمداد'],
    ['dahab','fam',2,0,'طفل تايه بيدوّر على أهله'],['sharm','fam',2,0,'أم بتدوّر على ابنها'],
    ['taba','fam',2,0,'طفلة تاهت عن أسرتها'],['nuweiba','fam',2,0,'طفل مفقود في مخيم'],
    ['nuweiba','psy',1,0,'أسرة مرعوبة بعد صوت السيل'],['eltor','psy',1,0,'متطوع جديد متوتر'],
    ['sharm','psy',2,0,'سيدة مصدومة بعد حادث'],['abuzenima','psy',1,0,'عامل منهار وحزين']
  ];
  const SEV = { 1: { col: '#35c26e', pts: 10, decay: 100 / 150 }, 2: { col: '#ffb020', pts: 15, decay: 100 / 110 }, 3: { col: '#ff5040', pts: 25, decay: 100 / 80 } };
  const SEASONS = [['الشارة', 6], ['السيل', 6], ['ليلة على الدائري', 9], ['٣:٠٩', 8]];
  const body = () => el('opsBody');
  const uid = () => (typeof ME !== 'undefined' && ME) ? ME.userId : '';
  const best = () => Math.max(+(localStorage.getItem('code7-ops-' + uid()) || 0), +(localStorage.getItem('code7-shift-' + uid()) || 0));
  const done = i => (typeof isOwner === 'function' && isOwner()) || Array.from({ length: SEASONS[i][1] }, (_, k) => P.episodes['s' + (i + 1) + 'e' + (k + 1)]).every(e => e && e.stars > 0);
  const play = n => { try { snd(n); } catch (e) {} };
  let timer = null; const stop = () => { clearInterval(timer); timer = null; };
  const _show = show; show = function (id) { if (id !== 'scr-ops') stop(); _show(id); };

  const css = document.createElement('style');
  css.textContent = `
  #scr-ops{padding:0!important}
  .ops-scene{position:relative;min-height:calc(100dvh - 64px);overflow:hidden;background:#0b1220;color:#fff;font-family:inherit}
  .ops-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.5;filter:saturate(.9)}
  .ops-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,8,16,.72),rgba(5,8,16,.25) 42%,rgba(5,8,16,.88))}
  .ops-in{position:relative;z-index:2;display:flex;flex-direction:column;min-height:calc(100dvh - 64px);padding:10px 12px 12px;box-sizing:border-box}
  .ops-hud{display:flex;gap:6px;align-items:center}
  .ops-chip{background:rgba(10,14,24,.82);border:1px solid rgba(243,212,137,.55);border-radius:99px;padding:5px 8px;font-weight:900;font-size:12px;white-space:nowrap;display:flex;gap:5px;align-items:center}
  .ops-chip svg{width:15px;height:15px}
  .ops-help{margin-inline-start:auto;width:34px;height:34px;border-radius:50%;border:1px solid rgba(243,212,137,.7);background:rgba(10,14,24,.85);color:#ffe9a8;font-weight:900;font-size:16px;cursor:pointer}
  .ops-tbar{height:5px;border-radius:3px;background:rgba(255,255,255,.18);margin:8px 2px 0;overflow:hidden}
  .ops-tbar i{display:block;height:100%;background:linear-gradient(90deg,#e8112d,#d9a441);border-radius:3px;transition:width .3s linear}
  .ops-map{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
  .ops-map svg{width:100%;max-height:52dvh}
  @keyframes opsPulse{0%{transform:scale(.5);opacity:.9}100%{transform:scale(2.6);opacity:0}}
  .ops-pulse{transform-box:fill-box;transform-origin:center;animation:opsPulse 1.15s ease-out infinite;pointer-events:none}
  @keyframes opsBlink{50%{opacity:.35}}
  .ops-guide{display:flex;gap:9px;align-items:flex-end;margin:2px 0 8px}
  .ops-guide img{mix-blend-mode:screen;width:84px;height:108px;object-fit:cover;object-position:top;border:none;background:transparent;animation:c7Breathe 3.6s ease-in-out infinite;-webkit-mask-image:radial-gradient(ellipse 54% 58% at 50% 42%,#000 62%,transparent 98%);mask-image:radial-gradient(ellipse 54% 58% at 50% 42%,#000 62%,transparent 98%)}
  .ops-bubble{background:rgba(16,12,6,.92);border:1.5px solid rgba(243,212,137,.75);border-radius:16px;padding:9px 13px;font-weight:800;font-size:15px;line-height:1.55;flex:1}
  .ops-bubble b{color:#ffe9a8}
  .ops-sel{background:rgba(10,14,24,.9);border:1.5px solid var(--c,#d9a441);border-radius:16px;padding:9px 13px;margin-bottom:8px}
  .ops-sel .t{font-weight:900;font-size:16px}
  .ops-sel .m{font-size:12.5px;opacity:.85;font-weight:700;margin-top:1px}
  .ops-hbar{height:7px;border-radius:4px;background:rgba(255,255,255,.16);margin-top:7px;overflow:hidden}
  .ops-hbar i{display:block;height:100%;border-radius:4px;transition:width .3s linear}
  .ops-teams{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
  .ops-team{border:1.5px solid rgba(243,212,137,.5);background:rgba(14,16,26,.92);color:#fff;border-radius:16px;padding:9px 2px 7px;cursor:pointer;font-family:inherit;position:relative;transition:transform .12s,border-color .12s}
  .ops-team svg{width:27px;height:27px}
  .ops-team .n{display:block;font-weight:900;font-size:12.5px;margin-top:2px}
  .ops-team .s{display:block;font-size:10.5px;font-weight:800;opacity:.8;margin-top:1px;min-height:13px}
  .ops-team .dot{position:absolute;top:7px;inset-inline-start:7px;width:9px;height:9px;border-radius:50%;background:#35c26e}
  .ops-team.busy{opacity:.55}.ops-team.busy .dot{background:#ffb020}
  .ops-team.glow{border-color:#ffe9a8;box-shadow:0 0 0 2px rgba(255,233,168,.55),0 0 18px rgba(217,164,65,.8);animation:opsBlink .8s infinite}
  .ops-team:active{transform:scale(.95)}
  .ops-menu{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding-bottom:8px}
  .ops-title{font-size:34px;font-weight:900;text-shadow:0 3px 14px rgba(0,0,0,.8);line-height:1.25}
  .ops-title small{display:block;font-size:15px;color:#ffe9a8;font-weight:800;margin-top:4px}
  .ops-play{background:linear-gradient(180deg,#ff2a44,#b30d24);border:2px solid #ffd9de;color:#fff;border-radius:18px;padding:17px;font-size:21px;font-weight:900;font-family:inherit;cursor:pointer;box-shadow:0 10px 28px rgba(232,17,45,.45)}
  .ops-play small{display:block;font-size:13px;font-weight:800;opacity:.9;margin-top:3px}
  .ops-certs{display:flex;gap:7px;align-items:center;background:rgba(10,14,24,.82);border:1px solid rgba(243,212,137,.45);border-radius:16px;padding:9px 11px}
  .ops-certs .lbl{font-weight:900;font-size:13px;color:#ffe9a8}
  .ops-medal{flex:1;border:1px solid rgba(243,212,137,.5);background:rgba(30,22,8,.85);color:#fff;border-radius:12px;padding:7px 2px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer}
  .ops-medal svg{width:19px;height:19px;display:block;margin:0 auto 2px}
  .ops-medal.lock{opacity:.38;cursor:default}
  .ops-end{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;text-align:center}
  .ops-score{font-size:56px;font-weight:900;color:#ffe9a8;line-height:1}
  .ops-stats{display:flex;gap:7px}
  .ops-stat{flex:1;background:rgba(10,14,24,.85);border:1px solid rgba(243,212,137,.45);border-radius:14px;padding:10px 2px;font-weight:900}
  .ops-stat b{display:block;font-size:21px}
  .ops-stat span{font-size:11.5px;opacity:.85}`;
  document.head.appendChild(css);

  const heart = f => `<svg viewBox="0 0 24 24" style="color:${f ? '#ff2a44' : 'rgba(255,255,255,.25)'}"><path d="M12 21s-7-4.6-9.5-9C.9 8.9 2.6 5 6.2 5c2.2 0 3.7 1.2 5.8 3.4C14.1 6.2 15.6 5 17.8 5c3.6 0 5.3 3.9 3.7 7C19 16.4 12 21 12 21z" fill="currentColor"/></svg>`;
  const medal = '<svg viewBox="0 0 24 24" fill="none" stroke="#d9a441" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M8.5 9L5 2h5l2 4 2-4h5l-3.5 7"/></svg>';

  function menu() {
    stop();
    body().innerHTML = `<div class="ops-scene"><img class="ops-bg" src="assets/base-world-v69.webp" alt=""><div class="ops-shade"></div>
      <div class="ops-in"><div class="ops-menu">
        <div class="ops-title">غرفة العمليات<small>بلاغات حية… وابعت الفريق الصح قبل ما الحالة تسوء</small></div>
        <button class="ops-play" id="oGo">ابدأ الوردية<small>٣ دقائق · أعلى نتيجة ${AR(best())}</small></button>
        <div class="ops-certs"><span class="lbl">شهاداتك</span>${SEASONS.map((s, i) =>
          `<button class="ops-medal ${done(i) ? '' : 'lock'}" data-c="${i}" ${done(i) ? '' : 'disabled'}>${medal}موسم ${AR(i + 1)}</button>`).join('')}</div>
      </div></div></div>`;
    el('oGo').onclick = () => { play('click'); start(); };
    body().querySelectorAll('[data-c]').forEach(b => b.onclick = () => cert(+b.dataset.c));
  }

  function mapSVG() {
    const cities = Object.entries(CITIES).map(([k, c]) =>
      `<g><circle cx="${c.x}" cy="${c.y}" r="${k === 'eltor' ? 5 : 3.4}" fill="${k === 'eltor' ? '#ffe9a8' : '#cfd8e6'}" stroke="#0b1220" stroke-width="1.4"/>
       <text x="${c.x}" y="${c.y - 9}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#eef3fb" stroke="rgba(5,8,16,.85)" stroke-width="3" paint-order="stroke">${k === 'eltor' ? 'المقر · الطور' : c.name}</text></g>`).join('');
    const roads = [['eltor','aburudeis'],['aburudeis','abuzenima'],['abuzenima','rassudr'],['eltor','catherine'],['catherine','dahab'],['dahab','nuweiba'],['nuweiba','taba'],['eltor','sharm'],['sharm','dahab']]
      .map(([a, b]) => `<line x1="${CITIES[a].x}" y1="${CITIES[a].y}" x2="${CITIES[b].x}" y2="${CITIES[b].y}" stroke="rgba(255,233,168,.4)" stroke-width="1.6" stroke-dasharray="4 4"/>`).join('');
    return `<svg viewBox="0 0 390 470" id="oMap" role="img" aria-label="خريطة العمليات">
      <defs><clipPath id="oClip"><rect width="390" height="470" rx="18"/></clipPath></defs>
      <image href="assets/ops-map.webp" width="390" height="470" preserveAspectRatio="none" clip-path="url(#oClip)"/>
      <rect width="390" height="470" rx="18" fill="none" stroke="rgba(243,212,137,.55)" stroke-width="2"/>
      ${roads}${cities}
      <g id="oRoutes"></g><g id="oMarks"></g><g id="oDots"></g></svg>`;
  }

  function start() {
    const LEN = 180;
    const S = { score: 0, trust: 3, ok: 0, wrong: 0, lost: 0, id: 0, sel: null, over: false,
      t0: Date.now(), next: Date.now() + 14000, stage: 0, guide: '', incs: [],
      teams: TEAMS.map(t => ({ k: t.k, state: 'idle', incId: null, from: null, to: null, t0: 0, dur: 0, role: '' })) };
    const hq = CITIES.eltor;
    body().innerHTML = `<div class="ops-scene"><img class="ops-bg" src="assets/base-world-v69.webp" alt=""><div class="ops-shade"></div>
      <div class="ops-in">
        <div class="ops-hud"><span class="ops-chip" id="oTime"></span><span class="ops-chip" id="oScore"></span>
          <span class="ops-chip" id="oTrust"></span><button class="ops-help" id="oHelp" aria-label="مساعدة">؟</button></div>
        <div class="ops-tbar"><i id="oTbar" style="width:100%"></i></div>
        <div class="ops-map">${mapSVG()}</div>
        <div id="oGuide"></div><div id="oSel"></div>
        <div class="ops-teams" id="oTeams">${TEAMS.map((t, i) =>
          `<button class="ops-team" data-t="${i}" style="color:${t.col}"><span class="dot"></span>
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">${t.icon}</svg>
           <span class="n" style="color:#fff">${t.name}</span><span class="s" data-s="${i}" style="color:#fff">جاهز</span></button>`).join('')}</div>
      </div></div>`;
    const guide = (txt, face) => {
      S.guide = txt;
      el('oGuide').innerHTML = txt ? `<div class="ops-guide"><img src="assets/haneen-${face === 'celebrate' ? 'celebrate' : face === 'warning' ? 'serious' : 'focus'}.webp" alt="القائدة حنين">
        <div class="ops-bubble"><b>القائدة حنين:</b> ${txt}</div></div>` : '';
    };
    el('oHelp').onclick = () => guide('دوس البلاغ النابض، وبعدين ابعت الفريق اللي شغلانته دي. البلاغ التقيل بيحتاج فريقين.', 'explain');
    const spawn = (spec) => {
      const p = spec || POOL[Math.floor(Math.random() * POOL.length)];
      const c = { id: ++S.id, city: p[0], type: p[1], sev: p[2], need2: !!p[3], title: p[4], health: 100, assigned: [], treating: false, treatT0: 0 };
      S.incs.push(c); return c;
    };
    const sel = () => S.incs.find(c => c.id === S.sel);
    function drawSel() {
      const c = sel(), box = el('oSel'); if (!box) return;
      if (!c) { box.innerHTML = ''; return; }
      const col = SEV[c.sev].col;
      box.innerHTML = `<div class="ops-sel" style="--c:${col}"><div class="t">${c.title}</div>
        <div class="m">${CITIES[c.city].name}${c.need2 ? ' · بيحتاج فريقين' : ''}${c.treating ? ' · العلاج شغال' : ''}</div>
        <div class="ops-hbar"><i id="oHealth" style="width:${c.health}%;background:${col}"></i></div></div>`;
    }
    function drawMarks() {
      const g = el('oMarks'); if (!g) return;
      g.innerHTML = S.incs.map(c => { const p = CITIES[c.city], col = SEV[c.sev].col, big = S.sel === c.id;
        return `<g data-inc="${c.id}" ${c.need2 ? 'data-need="1"' : ''} style="cursor:pointer">
          <circle class="ops-pulse" cx="${p.x}" cy="${p.y}" r="13" fill="none" stroke="${col}" stroke-width="2.4"/>
          <circle cx="${p.x}" cy="${p.y}" r="${big ? 13 : 11}" fill="${col}" stroke="#fff" stroke-width="${big ? 3 : 2}"/>
          <text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">!</text>
          ${c.need2 ? `<circle cx="${p.x + 12}" cy="${p.y - 11}" r="8" fill="#0b1220" stroke="#ffe9a8" stroke-width="1.6"/><text x="${p.x + 12}" y="${p.y - 7}" text-anchor="middle" font-size="10" font-weight="900" fill="#ffe9a8">٢</text>` : ''}
          <rect x="${p.x - 15}" y="${p.y + 15}" width="30" height="4.4" rx="2.2" fill="rgba(0,0,0,.55)"/>
          <rect data-hb="${c.id}" x="${p.x - 15}" y="${p.y + 15}" width="${30 * c.health / 100}" height="4.4" rx="2.2" fill="${col}"/></g>`; }).join('');
      g.querySelectorAll('[data-inc]').forEach(n => n.onclick = () => select(+n.dataset.inc));
      el('oRoutes').innerHTML = S.teams.filter(t => t.state !== 'idle' && t.to).map(t =>
        `<line x1="${t.from.x}" y1="${t.from.y}" x2="${t.to.x}" y2="${t.to.y}" stroke="${TEAMS.find(x => x.k === t.k).col}" stroke-width="2.4" stroke-dasharray="5 4" opacity=".85"/>`).join('');
    }
    function select(id) {
      play('click'); S.sel = id; drawSel(); drawMarks();
      if (S.stage === 0) { S.stage = 1; guide('دي شغلانة مين؟ دوس الفريق الصح تحت.', 'explain');
        el('oTeams').querySelector('[data-t="0"]').classList.add('glow'); }
      else if (S.stage === 2) guide('البلاغ التقيل بيحتاج فريقين: الأساسي الأول، وبعده أي فريق دعم.', 'warning');
    }
    function dispatch(i) {
      const c = sel(), tm = S.teams[i];
      if (!c) { guide('اختار بلاغ نابض الأول.', 'explain'); return; }
      if (tm.state !== 'idle') { guide('الفريق ده مشغول، اختار فريق جاهز.', 'warning'); return; }
      if (c.assigned.includes(i)) return;
      play('click');
      el('oTeams').querySelectorAll('.ops-team').forEach(b => b.classList.remove('glow'));
      const primary = !c.assigned.some(j => TEAMS[j].k === c.type);
      tm.role = (TEAMS[i].k === c.type && primary) ? 'primary' : (c.need2 && c.assigned.length >= 1) ? 'support' : 'wrong'; /* support may arrive before primary */
      tm.state = 'go'; tm.incId = c.id; tm.from = { x: hq.x, y: hq.y };
      tm.to = { x: CITIES[c.city].x, y: CITIES[c.city].y };
      tm.t0 = Date.now(); tm.dur = CITIES[c.city].travel * 1000;
      c.assigned.push(i);
      guide(tm.role === 'wrong' ? 'الفريق اتحرك… خليك متابع الحالة.' : 'تمام، الفريق في الطريق.', tm.role === 'wrong' ? 'warning' : 'approve');
      if (S.stage === 1 && tm.role === 'primary') S.stage = 2;
      drawMarks();
    }
    el('oTeams').querySelectorAll('[data-t]').forEach(b => b.onclick = () => dispatch(+b.dataset.t));

    const first = spawn(['eltor', 'med', 1, 0, 'إغماء في طابور توزيع']);
    guide('بلاغ وصل! دوس العلامة النابضة على الخريطة.', 'urgent');
    drawMarks();
    let last = Date.now();
    timer = setInterval(() => {
      const now = Date.now(), dt = (now - last) / 1000; last = now;
      const left = Math.max(0, LEN - (now - S.t0) / 1000);
      el('oTime').textContent = AR(Math.floor(left / 60)) + ':' + AR(String(Math.floor(left % 60)).padStart(2, '0'));
      el('oTbar').style.width = (left / LEN * 100) + '%';
      el('oScore').textContent = AR(S.score) + ' نقطة';
      el('oTrust').innerHTML = [0, 1, 2].map(i => heart(i < S.trust)).join('');

      if (now >= S.next && S.incs.length < 4 && left > 15) {
        if (S.stage === 2 && !S.spawned2) { S.spawned2 = true; spawn(['sharm', 'med', 3, 1, 'حادث: مصاب محتاج فريقين']); guide('بلاغ تقيل وصل شرم، علامته عليها ٢.', 'urgent'); }
        else spawn();
        S.next = now + 13000 + Math.random() * 5000; drawMarks();
      }
      // teams movement / arrival / return
      S.teams.forEach((tm, i) => {
        if (tm.state === 'go' && now - tm.t0 >= tm.dur) {
          const c = S.incs.find(x => x.id === tm.incId);
          if (!c) { tm.state = 'back'; tm.t0 = now; const f = tm.from; tm.from = tm.to; tm.to = f; }
          else if (tm.role === 'wrong') {
            play('wrong'); S.wrong++; S.trust--;
            guide('الفريق الغلط وصل وراجع على الفاضي، والوقت ضاع.', 'warning');
            c.assigned = c.assigned.filter(j => j !== i);
            tm.state = 'back'; tm.t0 = now; const f = tm.from; tm.from = tm.to; tm.to = f; drawMarks();
          } else {
            tm.state = 'scene';
            const hasPrimary = c.assigned.some(j => S.teams[j].state === 'scene' && S.teams[j].role === 'primary');
            const hasSupport = c.assigned.some(j => S.teams[j].state === 'scene' && S.teams[j].role === 'support');
            if (!c.need2 || (hasPrimary && hasSupport)) {
              if (!c.treating) { c.treating = true; c.treatT0 = now; guide('العلاج بدأ، الحالة وقفت عن التدهور.', 'approve'); drawSel(); }
            } else guide('الفريق الأساسي وصل ومستني فريق الدعم.', 'warning');
          }
        } else if (tm.state === 'back' && now - tm.t0 >= tm.dur) {
          tm.state = 'idle'; tm.incId = null; tm.to = null; drawMarks();
        }
        const btn = el('oTeams').querySelector(`[data-t="${i}"]`), st = el('oTeams').querySelector(`[data-s="${i}"]`);
        btn.classList.toggle('busy', tm.state !== 'idle');
        st.textContent = tm.state === 'idle' ? 'جاهز' : tm.state === 'go' ? 'في الطريق' : tm.state === 'scene' ? 'في الموقع' : 'راجع';
      });
      // moving dots
      el('oDots').innerHTML = S.teams.filter(t => (t.state === 'go' || t.state === 'back') && t.to).map(t => {
        const p = Math.min(1, (now - t.t0) / t.dur), x = t.from.x + (t.to.x - t.from.x) * p, y = t.from.y + (t.to.y - t.from.y) * p;
        return `<circle cx="${x}" cy="${y}" r="7" fill="${TEAMS.find(z => z.k === t.k).col}" stroke="#fff" stroke-width="2.2"/>`; }).join('');
      // incidents decay / treatment / loss
      [...S.incs].forEach(c => {
        if (c.treating && now - c.treatT0 >= 6000) {
          const bonus = Math.round(c.health / 5), pts = SEV[c.sev].pts + bonus;
          S.score += pts; S.ok++; play('correct');
          guide('اتحل البلاغ، +' + AR(pts) + ' نقطة وبونص سرعة ' + AR(bonus) + '.', 'celebrate');
          S.teams.forEach(tm => { if (tm.incId === c.id && tm.state === 'scene') {
            tm.state = 'back'; tm.t0 = now; tm.from = { x: CITIES[c.city].x, y: CITIES[c.city].y }; tm.to = { x: hq.x, y: hq.y }; tm.dur = CITIES[c.city].travel * 1000; } });
          S.incs = S.incs.filter(x => x.id !== c.id);
          if (S.sel === c.id) { S.sel = null; drawSel(); }
          if (S.stage === 2 && !S.spawned2) S.next = Math.min(S.next, now + 1500);
          drawMarks(); return;
        }
        if (!c.treating) c.health -= SEV[c.sev].decay * dt;
        const hb = document.querySelector(`[data-hb="${c.id}"]`);
        if (hb) hb.setAttribute('width', Math.max(0, 30 * c.health / 100));
        if (S.sel === c.id) { const h = el('oHealth'); if (h) h.style.width = Math.max(0, c.health) + '%'; }
        if (c.health <= 0) {
          S.lost++; S.trust--; play('wrong');
          guide('الحالة ساءت وضاع البلاغ، ركّز في اللي جاي.', 'warning');
          S.teams.forEach(tm => { if (tm.incId === c.id && tm.state !== 'idle') {
            const cur = tm.state === 'scene' ? { x: CITIES[c.city].x, y: CITIES[c.city].y } : tm.to;
            tm.state = 'back'; tm.t0 = now; tm.from = cur; tm.to = { x: hq.x, y: hq.y }; tm.dur = Math.max(2000, CITIES[c.city].travel * 1000); } });
          S.incs = S.incs.filter(x => x.id !== c.id);
          if (S.sel === c.id) { S.sel = null; drawSel(); }
          drawMarks();
        }
      });
      if ((left <= 0 || S.trust <= 0) && !S.over) { S.over = true; end(S); }
    }, 200);
  }

  async function end(S) {
    stop();
    const b = best();
    try { if (S.score > b) localStorage.setItem('code7-ops-' + uid(), S.score); } catch (e) {}
    let g = 0; try { g = await window.c7Award(Math.min(20, Math.floor(S.score / 5))); } catch (e) {}
    const rk = S.score >= 160 ? 'قائد عمليات' : S.score >= 100 ? 'منسّق ميداني' : S.score >= 50 ? 'متطوع غرفة' : 'محتاج تدريب';
    body().innerHTML = `<div class="ops-scene"><img class="ops-bg" src="assets/base-world-v69.webp" alt=""><div class="ops-shade"></div>
      <div class="ops-in"><div class="ops-end">
        <div class="ops-guide" style="justify-content:center"><img src="assets/haneen-${S.trust > 0 ? 'celebrate' : 'serious'}.webp" alt="القائدة حنين">
          <div class="ops-bubble" style="flex:none"><b>القائدة حنين:</b> ${S.trust > 0 ? 'خلصت الوردية يا بطل.' : 'الثقة خلصت، الوردية وقفت بدري.'}</div></div>
        <div class="ops-score">${AR(S.score)}</div><div style="font-weight:900;font-size:19px">${rk}${g > 0 ? ' · +' + AR(g) + ' نقطة' : ''}</div>
        <div class="ops-stats">
          <div class="ops-stat"><b>${AR(S.ok)}</b><span>اتحل</span></div>
          <div class="ops-stat"><b>${AR(S.wrong)}</b><span>فريق غلط</span></div>
          <div class="ops-stat"><b>${AR(S.lost)}</b><span>ضاع</span></div>
          <div class="ops-stat"><b>${AR(Math.max(b, S.score))}</b><span>الأعلى</span></div>
        </div>
        <button class="ops-play" id="oAgain">وردية تانية</button>
        <button class="ops-medal" id="oBack" style="padding:13px;font-size:15px">رجوع</button>
      </div></div></div>`;
    el('oAgain').onclick = start; el('oBack').onclick = menu;
  }

  async function cert(i) {
    const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1130; const x = cv.getContext('2d');
    try { await document.fonts.ready; } catch (e) {}
    const logo = await loadImg('assets/logo.png'), ff = getComputedStyle(document.body).fontFamily;
    x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, 1600, 1130); x.strokeStyle = '#e8112d'; x.lineWidth = 8; x.strokeRect(40, 40, 1520, 1050); x.lineWidth = 2; x.strokeRect(64, 64, 1472, 1002);
    if (logo) x.drawImage(logo, 700, 100, 200, 200);
    x.direction = 'rtl'; x.textAlign = 'center';
    const T = (t, y, sz, c) => { x.font = `800 ${sz}px ${ff}`; x.fillStyle = c || '#fff'; x.fillText(t, 800, y); };
    T('شهادة إتمام تدريب', 400, 76, '#e8112d'); T('الهلال الأحمر المصري — فرع جنوب سيناء', 470, 36, '#bbb');
    T('تشهد لعبة CODE 7 بأن', 580, 40, '#bbb'); T(ME && ME.name ? ME.name : 'متطوع', 700, 96);
    T(`أتمّ بنجاح الموسم ${AR(i + 1)}: «${SEASONS[i][0]}»`, 810, 52, '#d9a441');
    T('الرتبة: ' + rankFor(totalPoints()) + ' — ' + AR(totalPoints()) + ' نقطة', 890, 40);
    T(new Date().toLocaleDateString('ar-EG') + ' — تدريب تفاعلي ومش بديل عن الكورس', 1010, 28, '#888');
    body().innerHTML = `<div class="ops-scene"><div class="ops-in"><div id="cWrap" style="margin:auto 0"></div>
      <button class="ops-play" id="cDl">حمّل الشهادة</button>
      <button class="ops-medal" id="cBk" style="padding:13px;font-size:15px;margin-top:8px">رجوع</button></div></div>`;
    cv.style.cssText = 'width:100%;border-radius:12px'; el('cWrap').appendChild(cv);
    el('cDl').onclick = () => cv.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'code7-certificate.png'; a.click(); });
    el('cBk').onclick = menu;
  }
  el('btnOps').onclick = () => { play('click'); menu(); show('scr-ops'); };
  window.C7Ops = { menu, start };
})();
