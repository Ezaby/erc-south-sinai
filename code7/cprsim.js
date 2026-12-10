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
   The CPR press is exempt from two-tap by the owner's standing rule.

   VISUALS (rebuild 2026-12-10, Mohamed: «عايز حاجة واقعية»): the stage is a
   photorealistic generated scene (assets/cpr-scene.webp, same art family as
   the episode decision images) — casualty supine, ERC volunteer in the red
   vest kneeling beside him, chest large and unobstructed. State is shown by
   feathered face/head patches generated from the exact base frame
   (assets/fx/cpr-*.webp, established patch technique): pale blue-grey
   critical face ⇄ warm base ⇄ recovered eyes-open face; head-tilt airway
   frame crossfades in on the airway step. The chest is a feathered patch of
   the base frame that dips/squashes under the press and rises on breaths,
   anchored in % coordinates so it stays glued at any stage size. The old
   SVG figure is gone entirely; while the scene loads a clean loading state
   shows instead. */
(function () {
  'use strict';

  /* ---------------- CSS (scene-first; reuses .bpm-gauge from index.html) ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7cpr', '2');
    st.textContent = [
      '.cpr-wrap{padding:12px}',
      '.cpr-stage{position:relative;border-radius:16px;overflow:hidden;border:1.5px solid #2a2a33;background:#14161d;aspect-ratio:16/9;touch-action:none;user-select:none;-webkit-user-select:none}',
      '.cpr-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#c8cfda;font-weight:800;font-size:15px;background:linear-gradient(180deg,#1b1e26,#12131a)}',
      '.cpr-scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .45s ease}',
      '.cpr-scene.on{opacity:1}',
      '.cpr-patch{position:absolute;pointer-events:none;opacity:0}',
      '.cpr-patch.fade{transition:opacity .7s ease}',
      '#cprChestPatch{opacity:1;transform-origin:50% 55%;will-change:transform}',
      '.cpr-press-shadow{position:absolute;left:40.5%;top:53.5%;width:22%;height:22%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(10,8,6,.62) 0%,rgba(10,8,6,.28) 55%,rgba(10,8,6,0) 78%);opacity:0;pointer-events:none}',
      '.cpr-ring{position:absolute;border:3px solid var(--gold,#c9a44e);border-radius:50%;opacity:0;pointer-events:none;box-shadow:0 0 0 2px rgba(0,0,0,.35),inset 0 0 18px rgba(201,164,78,.35)}',
      '.cpr-ring.on{opacity:.95;animation:cprPulse 1.1s ease-in-out infinite}',
      '#cprShoulderRing{left:34%;top:56%;width:15%;height:27%}',
      '#cprChinRing{left:27.5%;top:51%;width:13%;height:24%}',
      '#cprChestRing{left:36.5%;top:43.5%;width:30%;height:42%}',
      '@keyframes cprPulse{0%,100%{border-color:rgba(201,164,78,.45)}50%{border-color:rgba(232,196,110,1)}}',
      '@keyframes cprShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}',
      '.cpr-shake{animation:cprShake .38s ease}',
      '.cpr-monbox{position:absolute;top:3%;right:2.5%;width:24%;background:rgba(8,11,15,.82);border:1.5px solid #3a3f4a;border-radius:8px;padding:3px 6px 4px;color:#9fb4c8;text-align:center;line-height:1.25;pointer-events:none}',
      '.cpr-monbox .r{font-size:11px;font-weight:800}',
      '.cpr-monbox canvas{display:block;width:100%;height:20px}',
      '.cpr-monbox .c{font-size:11px;font-weight:800;direction:ltr;unicode-bidi:isolate}',
      '.cpr-zone{position:absolute;background:transparent;border:0;padding:0;margin:0;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}',
      '#cprShoulderZ{left:32%;top:52%;width:19%;height:35%;z-index:6}',
      '#cprChinZ{left:25%;top:47%;width:18%;height:32%;z-index:7}',
      '#cprChestZ{left:34%;top:40%;width:35%;height:50%;z-index:8}',
      '.cpr-coach{margin-top:10px}',
      '.cpr-coach .bubble .txt{min-height:24px}',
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
      '@media (prefers-reduced-motion: reduce){.cpr-ring.on{animation:none}.cpr-shake{animation:none}.cpr-patch.fade{transition:none}}'
    ].join('\n');
    var old = document.querySelector('style[data-c7cpr]');
    if (old) old.remove();
    document.head.appendChild(st);
  } catch (e) {}

  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function AR(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD[+c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snd(name) { try { if (typeof window.snd === 'function') window.snd(name); } catch (e) {} }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  var cur = null; /* live sim controller */

  function stop() {
    if (!cur) return;
    var s = cur; cur = null;
    s.dead = true;
    if (s.tick) clearInterval(s.tick);
    if (s.guideIv) clearInterval(s.guideIv);
    if (s.breathAnim) clearInterval(s.breathAnim);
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
      ecgState: 'flat', finished: false, extensionUsed: false, outcome: null
    };
    cur = S;

    /* ---------------- DOM: realistic scene stage ---------------- */
    container.innerHTML =
      '<div class="card cpr-wrap"><h3 style="margin-top:0">🫀 إنعاش قلبي رئوي — محاكاة كاملة</h3>' +
      '<div class="cpr-stage" id="cprStage" aria-label="مشهد الإنعاش">' +
        '<div class="cpr-loading" id="cprLoading">⏳ بنجهّز المشهد…</div>' +
        '<img class="cpr-scene" id="cprScene" src="assets/cpr-scene.webp" alt="">' +
        '<img class="cpr-patch fade" id="cprHeadPatch" src="assets/fx/cpr-head-airway.webp" style="left:9.77%;top:46.3%;width:31.9%;height:41.67%" alt="">' +
        '<img class="cpr-patch fade" id="cprHeadCrit" src="assets/fx/cpr-head-airway-critical.webp" style="left:9.77%;top:46.3%;width:31.9%;height:41.67%" alt="">' +
        '<img class="cpr-patch fade" id="cprFaceCrit" src="assets/fx/cpr-face-critical.webp" style="left:13.02%;top:49.77%;width:24.74%;height:34.72%" alt="">' +
        '<img class="cpr-patch fade" id="cprFaceRec" src="assets/fx/cpr-face-recovered.webp" style="left:13.02%;top:49.77%;width:24.74%;height:34.72%" alt="">' +
        '<img class="cpr-patch" id="cprChestPatch" src="assets/fx/cpr-chest.webp" style="left:39.71%;top:56.13%;width:35.16%;height:31.25%" alt="">' +
        '<div class="cpr-press-shadow" id="cprPressShadow"></div>' +
        '<div class="cpr-ring" id="cprShoulderRing"></div>' +
        '<div class="cpr-ring" id="cprChinRing"></div>' +
        '<div class="cpr-ring" id="cprChestRing"></div>' +
        '<div class="cpr-monbox"><div class="r" id="cprMonRate">المعدل —</div>' +
        '<canvas id="cprEcg" width="180" height="40"></canvas>' +
        '<div class="c" id="cprMonCount">٠ / ٣٠</div></div>' +
        '<button class="cpr-zone" id="cprShoulderZ" aria-label="هز الكتف والمناداة"></button>' +
        '<button class="cpr-zone" id="cprChinZ" aria-label="فتح مجرى التنفس"></button>' +
        '<button class="cpr-zone" id="cprChestZ" aria-label="الضغط على الصدر"></button>' +
      '</div>' +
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
    var sceneImg = $('cprScene'), loadingEl = $('cprLoading');
    var headPatch = $('cprHeadPatch'), headCrit = $('cprHeadCrit');
    var faceCrit = $('cprFaceCrit'), faceRec = $('cprFaceRec');
    var chestPatch = $('cprChestPatch'), pressShadow = $('cprPressShadow');
    var ecgCv = $('cprEcg'), monRate = $('cprMonRate'), monCount = $('cprMonCount');
    var lifeFill = $('cprLifeFill'), lifeLbl = $('cprLifeLbl'), mark = $('cprMark');
    var btnBreath = $('cprBtnBreath'), stepsRow = $('cprSteps');

    /* scene loading: clean loading state until the photo is in — never a
       cartoon fallback */
    function sceneReady() { if (loadingEl) loadingEl.style.display = 'none'; sceneImg.classList.add('on'); }
    if (sceneImg.complete && sceneImg.naturalWidth) sceneReady();
    else {
      sceneImg.onload = sceneReady;
      sceneImg.onerror = function () { if (loadingEl) loadingEl.textContent = 'المشهد ما اتحمّلش — اتأكد من النت وجرّب تاني'; };
    }
    ['assets/fx/cpr-head-airway.webp', 'assets/fx/cpr-head-airway-critical.webp',
     'assets/fx/cpr-face-critical.webp', 'assets/fx/cpr-face-recovered.webp',
     'assets/fx/cpr-chest.webp'].forEach(function (u) { var i = new Image(); i.src = u; });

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

    /* ---------------- casualty rendering (photo + patches) ---------------- */
    function critOpacity() {
      /* pale blue-grey face in arrest, warming away as the body-state rises */
      if (S.outcome === 'revived') return 0;
      if (S.outcome === 'died') return 1;
      return clamp((70 - S.life) / 40, 0, 1);
    }
    function drawEcg(spike) {
      if (!ecgCv || !ecgCv.getContext) return;
      var ctx = ecgCv.getContext('2d'), W = ecgCv.width, H = ecgCv.height, mid = H / 2;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
      if (S.ecgState === 'revived') {
        ctx.strokeStyle = '#2ecc71';
        for (var x = 0; x <= W; x += 4) {
          var ph = (x % 45) / 45, y = mid;
          if (ph > 0.42 && ph <= 0.5) y = mid - (ph - 0.42) / 0.08 * (H * 0.38);
          else if (ph > 0.5 && ph <= 0.6) y = mid - H * 0.38 + (ph - 0.5) / 0.1 * (H * 0.55);
          else if (ph > 0.6 && ph <= 0.68) y = mid + H * 0.17 - (ph - 0.6) / 0.08 * (H * 0.17);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      } else if (S.ecgState === 'dead') {
        ctx.strokeStyle = '#e63946'; ctx.moveTo(0, mid); ctx.lineTo(W, mid);
      } else if (spike) {
        ctx.strokeStyle = '#f5a623';
        ctx.moveTo(0, mid); ctx.lineTo(W * 0.42, mid);
        ctx.lineTo(W * 0.5, mid - H * 0.4); ctx.lineTo(W * 0.58, mid + H * 0.22);
        ctx.lineTo(W * 0.64, mid); ctx.lineTo(W, mid);
      } else {
        ctx.strokeStyle = '#5b6470';
        ctx.moveTo(0, mid); ctx.lineTo(W * 0.3, mid);
        ctx.lineTo(W * 0.36, mid - H * 0.16); ctx.lineTo(W * 0.44, mid + H * 0.16);
        ctx.lineTo(W * 0.5, mid); ctx.lineTo(W, mid);
      }
      ctx.stroke();
    }
    function renderBody() {
      if (S.dead) return;
      var co = critOpacity();
      if (S.outcome === 'revived') {
        faceRec.style.opacity = '1';
        faceCrit.style.opacity = '0'; headCrit.style.opacity = '0'; headPatch.style.opacity = '0';
      } else if (S.airway) {
        headPatch.style.opacity = '1';
        headCrit.style.opacity = String(co);
        faceCrit.style.opacity = '0';
      } else {
        faceCrit.style.opacity = String(co);
      }
      lifeFill.style.width = clamp(S.life, 0, 100) + '%';
      lifeFill.style.background = S.life >= 55 ? 'var(--ok)' : S.life >= 30 ? '#f5a623' : 'var(--bad)';
      lifeLbl.textContent = S.phase === 'done'
        ? (S.outcome === 'revived' ? 'بيتنفس — الحالة مستقرة' : 'توقفت العلامات الحيوية')
        : S.life >= 55 ? 'الإنعاش شغّال — كمّل' : S.life >= 30 ? 'حرجة — محتاج إنعاش مظبوط' : 'حرجة جدًا — بتتدهور';
      var pct = S.rate ? clamp((S.rate - 60) / 100 * 100, 0, 100) : 0;
      mark.style.left = pct + '%';
      monRate.textContent = 'المعدل ' + (S.rate ? AR(S.rate) : '—');
      monCount.textContent = AR(S.count) + ' / ' + AR(30) + (S.phase === 'breath' ? ' · نفسين' : '');
      drawEcg(false);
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
      drawEcg(true);
      setTimeout(function () { if (!S.dead && S.ecgState === 'flat') drawEcg(false); }, 260);
    }
    function setChest(depth) { /* depth 0..1 -> the photo chest dips + squashes */
      var h = stage.clientHeight || 210;
      var dy = depth * h * 0.026, sy = 1 - depth * 0.075;
      chestPatch.style.transform = 'translateY(' + dy.toFixed(1) + 'px) scaleY(' + sy.toFixed(3) + ')';
      chestPatch.style.filter = 'brightness(' + (1 - depth * 0.13).toFixed(3) + ')';
      pressShadow.style.opacity = String(depth * 0.85);
      pressShadow.style.transform = 'scale(' + (0.82 + depth * 0.3).toFixed(3) + ')';
    }
    function chestRise(t01) { /* rescue breath / spontaneous breathing */
      var h = stage.clientHeight || 210;
      var dy = -t01 * h * 0.02, sy = 1 + 0.055 * t01;
      chestPatch.style.transform = 'translateY(' + dy.toFixed(1) + 'px) scaleY(' + sy.toFixed(3) + ')';
      chestPatch.style.filter = 'brightness(' + (1 + t01 * 0.05).toFixed(3) + ')';
      pressShadow.style.opacity = '0';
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
      coach('مجرى التنفس اتفتح. بفحص التنفس…', 'neutral');
      syncStepBtns(); renderBody();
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
      if (S.dead || !S.pressing || S.phase !== 'comp') { S.pressing = false; if (!S.dead && S.phase === 'comp') setChest(0); return; }
      S.pressing = false;
      var now = Date.now(), hold = now - S.pressStart;
      var depth = hold < 70 ? 0.45 : hold < 140 ? 0.75 : 1.0;
      if (S.lastRelease && S.pressStart - S.lastRelease < 110 && S.count > 0) S.leaning++;
      S.lastRelease = now;
      setChest(depth);
      setTimeout(function () { if (!S.dead && S.phase === 'comp') setChest(0); }, 110);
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
      setChest(0);
      if (revived) {
        S.ecgState = 'revived';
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
