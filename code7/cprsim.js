/* CODE 7 — CPR FULL SIMULATION («محاكاة كاملة», Mohamed 2026-12-10)
   Module: cprsim.js — window.C7CPR. Replaces the old 15-tap rhythm tapper.
   The player's press lands DIRECTLY on the casualty's chest inside the scene:
   the press IS the volunteer's hand. Depth reads from the press itself
   (hold duration): a flick = shallow dip, a firm press-and-release = full
   5–6 cm dip, leaning (no recoil gap) is penalised. NO verdict sheets or
   panels during the sim — every feedback lives in the scene: chest motion,
   face/colour, the pulse monitor, breathing returning or failing, plus the
   coach's short cues in the normal speech bubble. The casualty's fate plays
   out on his body: he revives (chest rises on its own, eyes open, colour
   returns) or dies (motion stills, monitor flatlines) at the sim's end —
   never written off mid-scene («إنعاش فوري» doctrine).
   Enforced real order: responsiveness + call ١٢٣ → OPEN THE AIRWAY →
   breathing check → compressions 100–120/min → 2 breaths after every 30 →
   back to compressions, pauses timed. Adult 30:2.
   API: C7CPR.start(container, opts, onDone) / C7CPR.stop() / C7CPR.active()
   opts: { variant:'lab'|'episode', speaker:{name,neutral,serious,proud},
           syncVitals:bool (episode mode: drive EP.vitals + updateVitals()) }
   result: { outcome:'revived'|'died', grade:'great'|'mid'|'effort'|'poor',
             quality:0..100, avgRate, cycles, breathsOk, breathsNeeded,
             maxPause, taps, shallow }
   The module awards NO points itself — the caller maps the result onto its
   own existing scoring (lab: 15/8/3 + badge; episodes: the decision's own
   ok/bad outcome through applyOutcome). No double-counting.
   Voice: NO new audio is generated or played for coaching — text + the
   speaker's existing expression portraits only (Haneen's voice untouchable).
   The CPR press is exempt from two-tap by the owner's standing rule. */
(function () {
  'use strict';

  /* ---------------- CSS (scene-first; reuses .bpm-gauge from index.html) ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7cpr', '1');
    st.textContent = [
      '.cpr-wrap{padding:12px}',
      '.cpr-stage{position:relative;border-radius:16px;overflow:hidden;border:1.5px solid #2a2a33;background:linear-gradient(180deg,#1b1e26,#12131a);line-height:0}',
      '.cpr-stage svg{width:100%;display:block;touch-action:none}',
      '.cpr-zone{cursor:pointer}',
      '.cpr-zone-ring{fill:none;stroke:var(--gold,#c9a44e);stroke-width:2.5;opacity:0;pointer-events:none}',
      '.cpr-zone-ring.on{opacity:.95;animation:cprPulse 1.1s ease-in-out infinite}',
      '@keyframes cprPulse{0%,100%{stroke-opacity:.45}50%{stroke-opacity:1}}',
      '@keyframes cprShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}',
      '.cpr-shake{animation:cprShake .38s ease}',
      '.cpr-coach{margin-top:10px}',
      '.cpr-coach .bubble .txt{min-height:24px}',
      '.cpr-mon{font-family:inherit}',
      '.cpr-breathbtn{margin-top:10px;padding:20px 0;font-size:19px;user-select:none;-webkit-user-select:none;touch-action:none}',
      '.cpr-breathbtn.holding{background:var(--ok) !important;color:#fff}',
      '.cpr-stepbtns{display:flex;gap:8px;margin-top:10px}',
      '.cpr-stepbtns .btn{flex:1;margin-top:0;padding:12px 4px;font-size:14.5px}',
      '.cpr-stepbtns .btn.done{opacity:.45;pointer-events:none}',
      '.cpr-stepbtns .btn.armed{outline:3px solid var(--gold,#c9a44e)}',
      '.cpr-guide{display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:700;font-size:13.5px;color:var(--muted)}',
      '.cpr-guide .dot{width:14px;height:14px;border-radius:50%;background:#3a3a44;transition:background .08s}',
      '.cpr-guide .dot.on{background:var(--red)}',
      '.cpr-life{margin-top:10px}',
      '.cpr-life .v-head{display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-bottom:4px}',
      '.cpr-life .v-bar{height:10px;border-radius:99px;background:#26262c;overflow:hidden}',
      '.cpr-life .v-fill{height:100%;border-radius:99px;transition:width .25s ease,background .25s ease}',
      '@media (prefers-reduced-motion: reduce){.cpr-zone-ring.on{animation:none}.cpr-shake{animation:none}}'
    ].join('\n');
    if (!document.querySelector('style[data-c7cpr]')) document.head.appendChild(st);
  } catch (e) {}

  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function AR(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD[+c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
  function skinColor(life) {
    /* pale blue-grey (arrest) -> warm healthy (revived) */
    var t = clamp(life, 0, 100) / 100;
    return 'rgb(' + lerp(158, 236, t) + ',' + lerp(170, 183, t) + ',' + lerp(188, 143, t) + ')';
  }
  function snd(name) { try { if (typeof window.snd === 'function') window.snd(name); } catch (e) {} }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  var cur = null; /* live sim controller */

  function stop() {
    if (!cur) return;
    var s = cur; cur = null;
    s.dead = true;
    if (s.tick) clearInterval(s.tick);
    if (s.guideIv) clearInterval(s.guideIv);
    if (s.checkTimer) clearTimeout(s.checkTimer);
    if (s.doneTimer) clearTimeout(s.doneTimer);
    try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
  }

  function start(container, opts, onDone) {
    stop();
    if (!container) { if (onDone) onDone({ outcome: 'died', grade: 'poor', quality: 0 }); return; }
    opts = opts || {};
    var spk = opts.speaker || { name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp' };

    var S = {
      dead: false, phase: 'setup', /* setup|check|comp|breath|done */
      responded: false, called: false, airway: false, violations: 0,
      cycle: 1, count: 0, taps: [], /* press-start timestamps (comp phase) */
      intervals: [], inBand: 0, scored: 0, shallow: 0, leaning: 0,
      pressStart: 0, pressing: false, lastRelease: 0, depthSum: 0,
      breathsOk: 0, breathsTried: 0, breathHoldStart: 0, breathHolding: false,
      breathPhaseT0: 0, lastCompT: 0, maxPause: 0, gapMax: 0,
      life: 52, rate: 0, band: 'none', coachKey: '', tick: null,
      guide: true, guideIv: null, checkTimer: null, doneTimer: null,
      ecgState: 'flat', finished: false, extensionUsed: false
    };
    cur = S;

    /* ---------------- DOM ---------------- */
    container.innerHTML =
      '<div class="card cpr-wrap"><h3 style="margin-top:0">🫀 إنعاش قلبي رئوي — محاكاة كاملة</h3>' +
      '<div class="cpr-stage" id="cprStage">' +
      '<svg viewBox="0 0 360 210" id="cprSvg" aria-label="مشهد الإنعاش">' +
        '<rect x="0" y="0" width="360" height="210" fill="#191c24"/>' +
        '<rect x="0" y="150" width="360" height="60" fill="#23242c"/>' +
        '<ellipse cx="185" cy="152" rx="150" ry="16" fill="#101116" opacity=".55"/>' +
        /* pulse monitor, in-scene (top-right) */
        '<g id="cprMon">' +
          '<rect x="272" y="10" width="80" height="46" rx="6" fill="#0b0e12" stroke="#3a3f4a" stroke-width="1.5"/>' +
          '<path id="cprEcg" d="M276 33 h10 l3-7 4 14 3-7 h52" fill="none" stroke="#5b6470" stroke-width="1.8"/>' +
          '<text id="cprMonRate" x="312" y="24" text-anchor="middle" font-size="9.5" fill="#9fb4c8" class="cpr-mon">المعدل —</text>' +
          '<text id="cprMonCount" x="312" y="51" text-anchor="middle" font-size="9.5" fill="#9fb4c8" class="cpr-mon">٠ / ٣٠</text>' +
        '</g>' +
        /* casualty */
        '<g id="cprBody">' +
          '<rect x="196" y="112" width="118" height="17" rx="8" fill="#4a4f57"/>' + /* legs */
          '<rect x="196" y="131" width="112" height="15" rx="7" fill="#42464e"/>' +
          '<g id="cprTorso">' +
            '<path d="M104 96 q-4 28 2 44 l96 0 q6-22 0-44 z" fill="#5b7a99"/>' + /* torso/shirt */
            '<rect x="100" y="128" width="86" height="13" rx="6" fill="#54687e"/>' + /* far arm */
          '</g>' +
          '<g id="cprChestG">' +
            '<ellipse id="cprChest" cx="152" cy="112" rx="40" ry="24" fill="#6788a8"/>' +
            '<ellipse id="cprChestRing" class="cpr-zone-ring" cx="152" cy="112" rx="46" ry="29"/>' +
          '</g>' +
          '<rect x="98" y="86" width="60" height="12" rx="6" fill="#54687e" transform="rotate(24 128 92)"/>' + /* near arm */
          /* head group: rotates for head-tilt chin-lift around the neck pivot */
          '<g id="cprHeadG">' +
            '<circle id="cprFace" cx="66" cy="102" r="25" fill="' + skinColor(S.life) + '"/>' +
            '<path d="M44 92 q4-14 22-15 q16 1 21 13 q-10-6-21-6 q-13 0-22 8z" fill="#3a3230"/>' + /* hair */
            '<g id="cprEyesClosed"><path d="M52 102 h9 M74 102 h9" stroke="#2c2c30" stroke-width="2" stroke-linecap="round"/></g>' +
            '<g id="cprEyesOpen" opacity="0"><circle cx="56" cy="102" r="2.4" fill="#22242a"/><circle cx="78" cy="102" r="2.4" fill="#22242a"/></g>' +
            '<path id="cprMouth" d="M60 116 h13" stroke="#7a4a3a" stroke-width="2" stroke-linecap="round"/>' +
            '<path id="cprAirway" d="M84 112 q14 2 20-4" fill="none" stroke="#5b6470" stroke-width="2.5" stroke-dasharray="4 3"/>' +
            '<circle id="cprChinRing" class="cpr-zone-ring" cx="52" cy="120" rx="15" ry="12"/>' +
          '</g>' +
          '<circle id="cprShoulderRing" class="cpr-zone-ring" cx="112" cy="86" r="16"/>' +
          /* tap zones (transparent, on top) */
          '<circle id="cprShoulderZ" class="cpr-zone" cx="112" cy="86" r="20" fill="rgba(0,0,0,0)"/>' +
          '<circle id="cprChinZ" class="cpr-zone" cx="54" cy="118" r="19" fill="rgba(0,0,0,0)"/>' +
          '<ellipse id="cprChestZ" class="cpr-zone" cx="152" cy="112" rx="52" ry="34" fill="rgba(0,0,0,0)"/>' +
        '</g>' +
      '</svg></div>' +
      '<div class="cpr-coach"><div class="haneen-row"><img id="cprCoachImg" src="assets/' + spk.neutral + '" alt="">' +
      '<div class="bubble"><div class="who">' + spk.name + '</div><div class="txt" id="cprCoachTxt"></div></div></div></div>' +
      '<div class="cpr-life"><div class="v-head"><span>حالة المصاب</span><span id="cprLifeLbl">حرجة — القلب واقف</span></div>' +
      '<div class="v-bar"><div class="v-fill" id="cprLifeFill" style="width:52%;background:var(--bad)"></div></div></div>' +
      '<div class="bpm-gauge"><div class="bpm-zone"></div><div class="bpm-mark" id="cprMark" style="left:0%"></div></div>' +
      '<div class="bpm-lbls"><span>60</span><span>100</span><span>120</span><span>160</span></div>' +
      '<div class="cpr-stepbtns" id="cprSteps">' +
        '<button class="btn btn-dark" id="cprBtnRespond">✋ أنادي وأهزّ الكتف</button>' +
        '<button class="btn btn-dark" id="cprBtnCall">📞 أطلب الإسعاف ١٢٣</button>' +
        '<button class="btn btn-dark" id="cprBtnAirway">🌬️ أفتح مجرى التنفس</button>' +
      '</div>' +
      '<button class="btn btn-red cpr-breathbtn hidden" id="cprBtnBreath">🌬️ انفخ — دوس وافضل دايس حوالي ثانية</button>' +
      '<div class="cpr-guide"><span class="dot" id="cprGuideDot"></span><span>الإيقاع الإرشادي (١١٠ في الدقيقة)</span>' +
      '<button class="btn btn-ghost small" id="cprGuideBtn" style="margin:0 0 0 auto">إيقاف الإرشاد</button></div>' +
      '</div>';

    var $ = function (id) { return container.querySelector('#' + id); };
    var stage = $('cprStage'), coachTxt = $('cprCoachTxt'), coachImg = $('cprCoachImg');
    var chestG = $('cprChestG'), chestEl = $('cprChest'), headG = $('cprHeadG'), faceEl = $('cprFace');
    var torsoG = $('cprTorso'), ecgEl = $('cprEcg'), monRate = $('cprMonRate'), monCount = $('cprMonCount');
    var lifeFill = $('cprLifeFill'), lifeLbl = $('cprLifeLbl'), mark = $('cprMark');
    var btnBreath = $('cprBtnBreath'), stepsRow = $('cprSteps');

    function coach(text, mood) {
      if (S.dead) return;
      coachTxt.textContent = text;
      var img = mood === 'serious' ? spk.serious : mood === 'proud' ? spk.proud : spk.neutral;
      if (coachImg.getAttribute('src') !== 'assets/' + img) coachImg.setAttribute('src', 'assets/' + img);
    }
    function shake() { stage.classList.remove('cpr-shake'); void stage.offsetWidth; stage.classList.add('cpr-shake'); buzz(40); }
    function ring(id, on) { var r = $(id); if (r) r.classList.toggle('on', !!on); }
    function syncStepBtns() {
      var b1 = $('cprBtnRespond'), b2 = $('cprBtnCall'), b3 = $('cprBtnAirway');
      if (b1) b1.classList.toggle('done', S.responded);
      if (b2) b2.classList.toggle('done', S.called);
      if (b3) b3.classList.toggle('done', S.airway);
      if (b1) b1.classList.toggle('armed', !S.responded);
      if (b2) b2.classList.toggle('armed', S.responded && !S.called);
      if (b3) b3.classList.toggle('armed', S.responded && S.called && !S.airway);
      ring('cprShoulderRing', !S.responded);
      ring('cprChinRing', S.responded && S.called && !S.airway);
      ring('cprChestRing', S.phase === 'comp');
    }

    /* ---------------- casualty rendering ---------------- */
    function renderBody() {
      if (S.dead) return;
      faceEl.setAttribute('fill', skinColor(S.life));
      lifeFill.style.width = clamp(S.life, 0, 100) + '%';
      lifeFill.style.background = S.life >= 55 ? 'var(--ok)' : S.life >= 30 ? '#f5a623' : 'var(--bad)';
      lifeLbl.textContent = S.phase === 'done'
        ? (S.outcome === 'revived' ? 'بيتنفس — الحالة مستقرة' : 'توقفت العلامات الحيوية')
        : S.life >= 55 ? 'الإنعاش شغّال — كمّل' : S.life >= 30 ? 'حرجة — محتاج إنعاش مظبوط' : 'حرجة جدًا — بتتدهور';
      var pct = S.rate ? clamp((S.rate - 60) / 100 * 100, 0, 100) : 0;
      mark.style.left = pct + '%';
      monRate.textContent = 'المعدل ' + (S.rate ? AR(S.rate) : '—');
      monCount.textContent = AR(S.count) + ' / ' + AR(30) + (S.phase === 'breath' ? ' · نفسين' : '');
      /* ECG: flat in arrest, a spike per effective press, rhythm when revived */
      if (S.ecgState === 'revived') { ecgEl.setAttribute('stroke', '#2ecc71'); ecgEl.setAttribute('d', 'M276 33 h6 l3-7 4 14 3-7 h10 l3-7 4 14 3-7 h10 l3-7 4 14 3-7 h6'); }
      else if (S.ecgState === 'dead') { ecgEl.setAttribute('stroke', '#e63946'); ecgEl.setAttribute('d', 'M276 33 h72'); }
      else { ecgEl.setAttribute('stroke', '#5b6470'); }
      /* episode mode: the game's own vitals panel mirrors the sim body-state */
      if (opts.syncVitals) {
        try {
          if (typeof EP !== 'undefined' && EP && EP.vitals != null && S.phase !== 'done') {
            EP.vitals = clamp(Math.round(34 + S.life * 0.66), 1, 100);
            if (typeof updateVitals === 'function') updateVitals();
          }
        } catch (e) {}
      }
    }
    function ecgBlip() {
      if (S.ecgState !== 'flat') return;
      ecgEl.setAttribute('stroke', '#f5a623');
      ecgEl.setAttribute('d', 'M276 33 h22 l3-8 4 16 3-8 h40');
      setTimeout(function () { if (!S.dead && S.ecgState === 'flat') { ecgEl.setAttribute('stroke', '#5b6470'); ecgEl.setAttribute('d', 'M276 33 h10 l3-7 4 14 3-7 h52'); } }, 260);
    }
    function setChest(depth) { /* depth 0..1 -> visual dip */
      var dy = depth * 5.5, sc = 1 - depth * 0.16;
      chestG.setAttribute('transform', 'translate(0 ' + dy.toFixed(1) + ')');
      chestEl.setAttribute('transform', 'translate(152 112) scale(1 ' + sc.toFixed(3) + ') translate(-152 -112)');
    }
    function chestRise(t01) { /* rescue breath / spontaneous breathing */
      var sc = 1 + 0.10 * t01;
      torsoG.setAttribute('transform', 'translate(152 118) scale(1 ' + sc.toFixed(3) + ') translate(-152 -118)');
    }

    /* ---------------- setup steps ---------------- */
    function doRespond() {
      if (S.dead || S.phase !== 'setup' || S.responded) return;
      S.responded = true; buzz(15);
      coach('ناديت وهزيت كتفه بلطف… مفيش أي استجابة. اطلب النجدة فورًا.', 'serious');
      syncStepBtns();
    }
    function doCall() {
      if (S.dead || S.phase !== 'setup' || S.called) return;
      if (!S.responded) { coach('الأول نادِ عليه وهزّ كتفه — اتأكد إنه فعلًا مش بيستجيب.', 'serious'); shake(); return; }
      S.called = true; buzz(15);
      coach('الإسعاف اتطلبت (١٢٣) وجهاز الصدمات في الطريق. دلوقتي افتح مجرى التنفس: ارفع الدقن وميّل الراس لورا.', 'serious');
      syncStepBtns();
    }
    function doAirway() {
      if (S.dead || S.phase !== 'setup' || S.airway) return;
      if (!S.responded) { coach('الأول نادِ عليه وهزّ كتفه — اتأكد إنه مش بيستجيب.', 'serious'); shake(); return; }
      if (!S.called) { coach('اطلب الإسعاف ١٢٣ الأول — كل دقيقة من غير إسعاف في الطريق بتفرق.', 'serious'); shake(); return; }
      S.airway = true; buzz(20);
      headG.setAttribute('transform', 'rotate(-15 100 104)');
      var aw = $('cprAirway'); if (aw) { aw.setAttribute('stroke', '#2ecc71'); aw.setAttribute('stroke-dasharray', 'none'); }
      coach('مجرى التنفس اتفتح. بفحص التنفس…', 'neutral');
      syncStepBtns();
      S.phase = 'check';
      S.checkTimer = setTimeout(function () {
        if (S.dead) return;
        coach('مفيش تنفس طبيعي. ابدأ الضغطات على نص الصدر — دوس وسيب بإيقاع ١٠٠–١٢٠ في الدقيقة، والعمق ٥–٦ سم.', 'serious');
        S.phase = 'comp'; S.cycle = 1; S.count = 0; S.taps = []; S.lastCompT = 0;
        stepsRow.style.display = 'none';
        syncStepBtns(); renderBody();
        try { if (typeof window.heartbeat === 'function') window.heartbeat('slow'); } catch (e) {}
      }, 2400);
    }
    function refuseChest() {
      S.violations++;
      if (!S.responded) coach('استنى — نادِ عليه وهزّ كتفه الأول، اتأكد إنه مش بيستجيب.', 'serious');
      else if (!S.called) coach('استنى — اطلب الإسعاف ١٢٣ الأول قبل ما تبدأ.', 'serious');
      else coach('افتح مجرى التنفس الأول — ارفع الدقن وميّل الراس لورا، وبعدين اضغط.', 'serious');
      shake();
    }

    /* ---------------- compressions ---------------- */
    function bandOf(rate) {
      if (!rate) return 'none';
      if (rate < 95) return 'slow';
      if (rate < 100) return 'near';
      if (rate <= 120) return 'ok';
      if (rate <= 135) return 'fast';
      return 'frantic';
    }
    function coachForBand(band, depth) {
      var key = band + (depth < 0.6 ? '-shallow' : '');
      if (key === S.coachKey || S.phase !== 'comp') return;
      S.coachKey = key;
      if (depth < 0.6) { coach('اضغط أقوى — دوسة ثابتة لعمق ٥–٦ سم، الدوسة الخفيفة مش بتوصل دم.', 'serious'); return; }
      if (band === 'slow') coach('بطيء — زوّد السرعة شوية. الهدف ١٠٠–١٢٠ في الدقيقة.', 'serious');
      else if (band === 'near') coach('قرّبت — زوّد سنة كمان وادخل في المعدل.', 'neutral');
      else if (band === 'ok') coach('تمام، اثبت على كده ✅ إيقاع وعمق مظبوطين.', 'proud');
      else if (band === 'fast') coach('سريع شوية — هدّي سنة وخليك في المعدل.', 'neutral');
      else if (band === 'frantic') coach('سريع أوي — كده الدوسات بتبقى ضحلة. هدّي واضغط أقوى.', 'serious');
    }
    function chestDown(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (S.dead || S.pressing) return;
      if (S.phase === 'setup' || S.phase === 'check') { refuseChest(); return; }
      if (S.phase === 'breath') { coach('دلوقتي وقت النفسين — انفخ نفسين وبعدين ارجع للضغطات على طول.', 'serious'); shake(); return; }
      if (S.phase !== 'comp') return;
      S.pressing = true; S.pressStart = Date.now();
      setChest(0.55); /* travelling down; final depth settles on release */
      buzz(8);
    }
    function chestUp() {
      if (S.dead || !S.pressing || S.phase !== 'comp') { S.pressing = false; setChest(0); return; }
      S.pressing = false;
      var now = Date.now(), hold = now - S.pressStart;
      var depth = hold < 70 ? 0.45 : hold < 140 ? 0.75 : 1.0;
      if (S.lastRelease && S.pressStart - S.lastRelease < 110 && S.count > 0) S.leaning++;
      S.lastRelease = now;
      setChest(depth);
      setTimeout(function () { if (!S.dead) setChest(0); }, 110);
      /* register the compression */
      if (S.lastCompT) {
        var pause = (now - S.lastCompT) / 1000;
        if (S.count === 0) S.maxPause = Math.max(S.maxPause, pause); /* inter-cycle pause */
        else S.gapMax = Math.max(S.gapMax, pause);
        S.intervals.push(now - S.lastCompT);
        if (S.intervals.length > 40) S.intervals.shift();
      }
      S.lastCompT = now;
      S.count++; S.depthSum += depth;
      if (depth < 0.6) S.shallow++;
      var recent = S.intervals.slice(-5);
      if (recent.length >= 2) {
        var avg = recent.reduce(function (a, b) { return a + b; }, 0) / recent.length;
        S.rate = Math.round(60000 / avg);
        S.scored++;
        if (S.rate >= 100 && S.rate <= 120 && depth >= 0.6) S.inBand++;
      }
      if (depth >= 0.6 && S.rate >= 90 && S.rate <= 130) ecgBlip();
      coachForBand(bandOf(S.rate), depth);
      renderBody();
      if (S.count >= 30) startBreaths();
    }

    /* ---------------- breaths ---------------- */
    function startBreaths() {
      S.phase = 'breath'; S.breathPhaseT0 = Date.now(); S.breathsTried = 0;
      btnBreath.classList.remove('hidden');
      ring('cprChestRing', false);
      coach('٣٠ ضغطة ✅ — نفسين إنقاذ: انفخ حوالي ثانية لكل نفس لحد ما الصدر يرتفع، وارجع للضغطات بسرعة.', 'neutral');
      renderBody();
    }
    function breathDown(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (S.dead || S.phase !== 'breath' || S.breathHolding) return;
      S.breathHolding = true; S.breathHoldStart = Date.now();
      btnBreath.classList.add('holding');
    }
    function breathUp() {
      if (S.dead || !S.breathHolding || S.phase !== 'breath') return;
      S.breathHolding = false; btnBreath.classList.remove('holding');
      var dur = (Date.now() - S.breathHoldStart) / 1000;
      S.breathsTried++;
      if (dur >= 0.65 && dur <= 1.7) { S.breathsOk++; S.life = clamp(S.life + 3.2, 0, 92); coach(S.breathsTried >= 2 ? 'نفسين تمام ✅ — ارجع للضغطات فورًا.' : 'نفس كويس — الصدر ارتفع. النفس التاني.', 'proud'); }
      else if (dur < 0.65) coach('النفس قصير أوي — انفخ حوالي ثانية كاملة لحد ما تشوف الصدر بيترفع.', 'serious');
      else coach('النفس طويل — ثانية واحدة كفاية، النفس الطويل بيأخّر الضغطات.', 'serious');
      chestRise(0);
      renderBody();
      if (S.breathsTried >= 2) endBreathPhase(false);
    }
    function endBreathPhase(missed) {
      btnBreath.classList.add('hidden');
      if (missed) coach('عدّى وقت طويل في النفسين — التوقف الطويل بيضر المصاب. ارجع للضغطات وكمل.', 'serious');
      /* another cycle, an extension cycle, or the outcome? */
      var q = quality();
      if (S.cycle >= 2) {
        var projected = q >= 55 && S.life >= 35;
        if (!projected && !S.extensionUsed && S.cycle < 3 && q >= 40 && S.life >= 26) {
          S.extensionUsed = true; S.cycle++;
          S.phase = 'comp'; S.count = 0; S.taps = [];
          coach('الإسعاف لسه في الطريق — كمّل دورة كمان، لسه فيه فرصة. ارجع للضغطات.', 'serious');
          syncStepBtns(); renderBody();
          return;
        }
        finish(); return;
      }
      S.cycle++; S.phase = 'comp'; S.count = 0; S.taps = [];
      coach('الدورة ' + AR(S.cycle) + ' — كمّل الضغطات بنفس الإيقاع والعمق.', 'neutral');
      syncStepBtns(); renderBody();
    }

    /* ---------------- scoring ---------------- */
    function quality() {
      var rateFrac = S.scored ? S.inBand / S.scored : 0;
      var cons = 0;
      if (S.intervals.length >= 4) {
        var m = S.intervals.reduce(function (a, b) { return a + b; }, 0) / S.intervals.length;
        var sd = Math.sqrt(S.intervals.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / S.intervals.length);
        cons = clamp(1 - (sd / m) * 1.6, 0, 1);
      }
      var totalComp = S.intervals.length + 1;
      var avgDepth = totalComp > 0 ? S.depthSum / Math.max(1, totalComp) : 0;
      var breathFrac = clamp(S.breathsOk / (2 * Math.max(1, S.cycle)), 0, 1);
      var p = Math.max(S.maxPause, S.gapMax * 0.8);
      var pauseScore = p <= 6 ? 1 : p <= 10 ? 0.6 : p <= 15 ? 0.3 : 0.1;
      var setupScore = clamp(1 - 0.25 * S.violations, 0, 1);
      var q = rateFrac * 38 + cons * 14 + avgDepth * 14 + breathFrac * 20 + pauseScore * 8 + setupScore * 6;
      return Math.round(clamp(q, 0, 100));
    }

    /* ---------------- outcome: fate plays out on the body ---------------- */
    function finish() {
      if (S.finished) return;
      S.finished = true; S.phase = 'done';
      var q = quality();
      var revived = q >= 55 && S.life >= 35;
      S.outcome = revived ? 'revived' : 'died';
      var grade = revived ? (q >= 75 ? 'great' : 'mid') : (q >= 35 ? 'effort' : 'poor');
      var avgRate = S.intervals.length ? Math.round(60000 / (S.intervals.reduce(function (a, b) { return a + b; }, 0) / S.intervals.length)) : 0;
      btnBreath.classList.add('hidden');
      ring('cprChestRing', false);
      if (S.tick) { clearInterval(S.tick); S.tick = null; }
      if (revived) {
        S.ecgState = 'revived';
        var eo = $('cprEyesOpen'), ec = $('cprEyesClosed');
        if (eo) eo.setAttribute('opacity', '1'); if (ec) ec.setAttribute('opacity', '0');
        var mo = $('cprMouth'); if (mo) mo.setAttribute('d', 'M60 115 q7 5 13 0');
        S.life = Math.max(S.life, 68);
        coach('رجع بيتنفس! 🎉 صدره بيتحرك لوحده والإسعاف وصل — بنسلّم الحالة وهو بيتنفس. إيدك هي اللي عملت الفرق.', 'proud');
        if (opts.variant === 'lab') snd('correct');
        /* spontaneous breathing: the chest rises on its own */
        var t0 = Date.now();
        S.breathAnim = setInterval(function () {
          if (S.dead) { clearInterval(S.breathAnim); return; }
          var ph = (Math.sin((Date.now() - t0) / 620) + 1) / 2;
          chestRise(ph * 0.8);
        }, 60);
        try { if (typeof window.heartbeat === 'function') window.heartbeat('normal'); } catch (e) {}
      } else {
        S.ecgState = 'dead';
        S.life = Math.min(S.life, 8);
        coach('عملنا كل اللي نقدر عليه لحد آخر لحظة… الإسعاف وصل وأكّد إن القلب مرجعش. الإنعاش البدري — مجرى هوا مفتوح وضغطات في المعدل وبالعمق الصح — هو اللي بيفرق بين النتيجتين.', 'serious');
        if (opts.variant === 'lab') snd('flatline');
        try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
      }
      renderBody();
      var res = { outcome: S.outcome, grade: grade, quality: q, avgRate: avgRate,
        cycles: S.cycle, breathsOk: S.breathsOk, breathsNeeded: 2 * S.cycle,
        maxPause: Math.round(Math.max(S.maxPause, S.gapMax) * 10) / 10,
        taps: S.intervals.length + 1, shallow: S.shallow };
      S.doneTimer = setTimeout(function () {
        if (S.breathAnim) { clearInterval(S.breathAnim); S.breathAnim = null; }
        try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
        if (cur === S) cur = null;
        if (onDone) onDone(res);
      }, 2600);
    }

    /* ---------------- main tick: the body lives/deteriorates in real time ---------------- */
    S.tick = setInterval(function () {
      if (S.dead || S.phase === 'done') return;
      var gain = 0;
      if (S.phase === 'setup') gain = -0.35;
      else if (S.phase === 'check') gain = -0.8;
      else if (S.phase === 'breath') {
        gain = -0.9;
        var el2 = (Date.now() - S.breathPhaseT0) / 1000;
        if (el2 > 10 && el2 <= 10.2) coach('بسرعة — النفسين وارجع للضغطات، كل ثانية توقف بتفرق.', 'serious');
        if (el2 > 22) { endBreathPhase(true); return; }
        if (S.breathHolding) chestRise(clamp((Date.now() - S.breathHoldStart) / 1000, 0, 1));
      } else if (S.phase === 'comp') {
        var since = S.lastCompT ? (Date.now() - S.lastCompT) / 1000 : 99;
        if (since > 2.2 || !S.lastCompT) gain = -2.0;
        else {
          var band = bandOf(S.rate);
          var base = band === 'ok' ? 1.0 : (band === 'near' || band === 'fast') ? 0.55 : band === 'none' ? 0.5 : 0.15;
          gain = base;
          if (since > 3.2 && S.count > 0 && S.count < 30) coach('كمّل الضغطات — التوقف بيضيّع اللي بنيته!', 'serious');
        }
      }
      S.life = clamp(S.life + gain * 0.1, 4, 92);
      /* rate display decays when the presses stop */
      if (S.phase === 'comp' && S.lastCompT && Date.now() - S.lastCompT > 2600) { S.rate = 0; }
      renderBody();
    }, 100);

    /* guide metronome (visual, 110/min) */
    var guideDot = $('cprGuideDot');
    function runGuide() {
      if (S.guideIv) clearInterval(S.guideIv);
      if (!S.guide) return;
      S.guideIv = setInterval(function () {
        if (S.dead || !guideDot) return;
        guideDot.classList.add('on');
        setTimeout(function () { if (guideDot) guideDot.classList.remove('on'); }, 130);
      }, 545);
    }
    runGuide();
    var gb = $('cprGuideBtn');
    if (gb) gb.onclick = function () { S.guide = !S.guide; gb.textContent = S.guide ? 'إيقاف الإرشاد' : 'تشغيل الإرشاد'; runGuide(); };

    /* ---------------- wiring ---------------- */
    var cz = $('cprChestZ');
    cz.addEventListener('pointerdown', chestDown);
    window.addEventListener('pointerup', chestUp);
    S._upHandler = chestUp;
    $('cprShoulderZ').addEventListener('click', doRespond);
    $('cprChinZ').addEventListener('click', doAirway);
    $('cprBtnRespond').onclick = doRespond;
    $('cprBtnCall').onclick = doCall;
    $('cprBtnAirway').onclick = doAirway;
    btnBreath.addEventListener('pointerdown', breathDown);
    btnBreath.addEventListener('pointerup', breathUp);
    btnBreath.addEventListener('pointerleave', breathUp);
    btnBreath.addEventListener('pointercancel', breathUp);

    coach('مصاب واقع قدامك ومش بيتحرك. إيدك هي الفرق — ابدأ: نادِ عليه وهزّ كتفه بلطف.', 'serious');
    syncStepBtns();
    renderBody();
  }

  window.C7CPR = {
    start: start,
    stop: stop,
    active: function () { return !!cur; }
  };
})();
