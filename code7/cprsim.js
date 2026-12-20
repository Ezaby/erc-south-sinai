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
   Voice: هنا (Hana), the CPR volunteer (Mohamed 2026-12-20), recorded the
   reaction lines CPR-R01..R47 (pack 07); coach() plays her real recorded
   line for each reaction, one at a time, tap the bubble to skip. Lines
   R24/R25/R28 were not in the received set — those stay text-only until
   they arrive. Haneen's voice is untouched and not used here.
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
   shows instead.
   RESEARCH UPGRADE 2026-12-10 (cpr-research-20261210/RESEARCH.md, AHA/ERC
   2025 + QCPR/ZOLL/Philips coaching grammar + sim-design evidence):
   hand-position placement scoring with debounced directional coaching,
   AED beat (delegation -> pads -> clear-check -> shock -> instant resume,
   peri-shock pause scored), compression fraction, recoil/leaning coaching,
   fatigue + compressor switch, post-ROSC recovery position + monitoring,
   visual debrief (component cards + 2 tips, depth/recoil labelled
   simulated), adaptive metronome, agonal-breathing recognition.
   PRESS REBUILD 2026-12-10 (Mohamed: «عايزه يضغط يضغط بجد» + long-press
   «تنزيل الصورة» menu stall): a compression is now a real press-and-
   release cycle — the chest TRAVELS down progressively while held
   (full 5–6 cm only after ~300 ms of sustained press, early release =
   shallow), must recoil fully before the next press counts clean
   (pressing into a still-down chest = leaning, coached + scored),
   rate measured press-to-press, haptic pulse at full depth and on
   recoil-complete, depth gauge integrated into the monitor. Long-press
   callout/context menu suppressed across the whole stage. */
(function () {
  'use strict';

  /* ---------------- CSS (scene-first; reuses .bpm-gauge from index.html) ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7cpr', '2');
    st.textContent = [
      '.cpr-wrap{padding:12px;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}',
      '.cpr-wrap *{-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}',
      '.cpr-wrap img{-webkit-user-drag:none;pointer-events:none}',
      '.cpr-stage{position:relative;border-radius:16px;overflow:hidden;border:1.5px solid #2a2a33;background:#14161d;aspect-ratio:16/9;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}',
      '.cpr-stage *{touch-action:none;-webkit-touch-callout:none}',
      '.cpr-debrief,.cpr-debrief *{touch-action:pan-y !important}',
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
      '.cpr-depth{margin-top:3px;text-align:right}',
      '.cpr-depth .dl{font-size:10.5px;font-weight:800;color:#c8cfda;display:flex;justify-content:space-between}',
      '.cpr-depth .dbar{position:relative;height:8px;border-radius:99px;background:#232a35;overflow:hidden;margin-top:2px}',
      '.cpr-depth .dzone{position:absolute;top:0;bottom:0;right:83.3%;left:0;background:rgba(46,204,113,.4)}',
      '.cpr-depth .dfill{position:absolute;top:0;bottom:0;right:0;width:0%;border-radius:99px;background:#f5a623}',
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
      '.cpr-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .6s ease;pointer-events:none}',
      '.cpr-handmark{position:absolute;width:9%;aspect-ratio:1;border-radius:50%;border:3px solid #2ecc71;background:rgba(46,204,113,.25);transform:translate(-50%,-50%);opacity:0;pointer-events:none;z-index:9}',
      '.cpr-handmark.off{border-color:#e63946;background:rgba(230,57,70,.25)}',
      '#cprPadRing1{left:38.5%;top:52%;width:11%;height:19%}',
      '#cprPadRing2{left:52.5%;top:67%;width:11%;height:19%}',
      '#cprPadZ1{left:36%;top:48%;width:16%;height:27%;z-index:10}',
      '#cprPadZ2{left:50%;top:63%;width:16%;height:27%;z-index:10}',
      '.cpr-clear{position:absolute;top:3%;left:2.5%;background:rgba(160,20,30,.92);color:#fff;font-weight:900;font-size:15px;border-radius:8px;padding:5px 12px;opacity:0;pointer-events:none;z-index:11}',
      '.cpr-clear.on{opacity:1;animation:cprPulse 0.8s ease-in-out infinite}',
      '.cpr-debrief{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,rgba(10,12,16,0),rgba(10,12,16,.94) 22%);padding:18px 8px 8px;z-index:12;max-height:100%;overflow-y:auto;color:#eef2f7}',
      '.cpr-debrief .cards{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;padding-bottom:2px}',
      '.cpr-debrief .dc{background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.22);border-radius:10px;padding:3px 6px;text-align:center;min-width:54px;flex:0 0 auto}',
      '.cpr-debrief .dc b{display:block;font-size:14px}',
      '.cpr-debrief .dc span{font-size:11px;color:#c8cfda;font-weight:700}',
      '.cpr-debrief .dc.good{border-color:#2ecc71}.cpr-debrief .dc.bad{border-color:#e63946}',
      '.cpr-debrief .tips{margin-top:5px;font-weight:800;font-size:12.5px;line-height:1.55;text-align:center}',
      '.cpr-debrief .honest{margin-top:3px;font-size:11.5px;color:#aeb8c6;text-align:center;font-weight:700}',
      '.cpr-debrief .btn{margin-top:6px;width:100%;padding:10px 0}',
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
    if (s.stopCoachAudio) s.stopCoachAudio();
    if (s.tick) clearInterval(s.tick);
    if (s.guideIv) { clearInterval(s.guideIv); clearTimeout(s.guideIv); }
    if (s.breathAnim) clearInterval(s.breathAnim);
    if (s.checkTimer) clearTimeout(s.checkTimer);
    if (s.doneTimer) clearTimeout(s.doneTimer);
    if (s.aedTimer) clearTimeout(s.aedTimer);
    if (s.recTimer) clearTimeout(s.recTimer);
    if (s.animRaf) cancelAnimationFrame(s.animRaf);
    try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
  }

  function start(container, opts, onDone) {
    stop();
    if (!container) { if (onDone) onDone({ outcome: 'died', grade: 'poor', quality: 0 }); return; }
    opts = opts || {};
    var spk = opts.speaker || { name: 'هنا — متطوعة الإنعاش', neutral: 'hana-calm.webp', serious: 'hana-warning.webp', proud: 'hana-approve.webp', celebrate: 'hana-celebrate.webp' };

    var S = {
      dead: false, phase: 'setup', /* setup|check|comp|breath|done */
      responded: false, called: false, airway: false, violations: 0,
      cycle: 1, count: 0, taps: [], /* press-start timestamps (comp phase) */
      intervals: [], inBand: 0, scored: 0, shallow: 0, leaning: 0,
      pressStart: 0, pressing: false, lastRelease: 0, depthSum: 0,
      /* real-press state: chest travel while held, recoil on release */
      chestDepth: 0, pressId: null, depthStart: 0, depthPeak: 0,
      pressLeaning: false, pressInterval: null, totalPresses: 0,
      fullBuzzed: false, animRaf: 0, recoilFrom: 0, recoilT0: 0, recoiling: false,
      breathsOk: 0, breathsTried: 0, breathHoldStart: 0, breathHolding: false,
      breathPhaseT0: 0, lastCompT: 0, maxPause: 0, gapMax: 0,
      life: 52, rate: 0, band: 'none', coachKey: '', tick: null,
      guide: true, guideIv: null, checkTimer: null, doneTimer: null,
      ecgState: 'flat', finished: false, extensionUsed: false, outcome: null,
      /* research upgrade state */
      handOk: 0, handTotal: 0, consecOff: 0, consecLean: 0, consecShallow: 0,
      pressXY: null, firstCompT: 0, handsOnMs: 0, prevCompT: 0,
      aedStage: 'none', /* none|pads|analysis|shock|done|missed */
      padsPlaced: 0, aedStartT: 0, periPause: 0, aedViolations: 0, shocked: false,
      switched: false, fatigueWarned: false, recoveryDone: false,
      aedTimer: null, recTimer: null, resCache: null
    };
    cur = S;

    /* ---------------- DOM: realistic scene stage ---------------- */
    container.innerHTML =
      '<div class="card cpr-wrap"><h3 style="margin-top:0">🫀 إنعاش قلبي رئوي — محاكاة كاملة</h3>' +
      '<div class="cpr-strip" style="display:flex;align-items:center;gap:10px;margin:0 0 10px"><img draggable="false" src="assets/' + spk.neutral + '" alt="" style="width:52px;height:65px;object-fit:cover;object-position:center 15%;border-radius:12px;border:2px solid rgba(212,164,55,.75)"><div><b>' + spk.name + '</b><div style="font-size:12.5px;opacity:.85">معاك بصوتها الحقيقي في كل خطوة — إيدك هي الفرق</div></div></div>' +
      '<div class="cpr-stage" id="cprStage" aria-label="مشهد الإنعاش">' +
        '<div class="cpr-loading" id="cprLoading">⏳ بنجهّز المشهد…</div>' +
        '<img draggable="false" class="cpr-scene" id="cprScene" src="assets/cpr-scene.webp" alt="">' +
        '<img draggable="false" class="cpr-patch fade" id="cprHeadPatch" src="assets/fx/cpr-head-airway.webp" style="left:9.77%;top:46.3%;width:31.9%;height:41.67%" alt="">' +
        '<img draggable="false" class="cpr-patch fade" id="cprHeadCrit" src="assets/fx/cpr-head-airway-critical.webp" style="left:9.77%;top:46.3%;width:31.9%;height:41.67%" alt="">' +
        '<img draggable="false" class="cpr-patch fade" id="cprFaceCrit" src="assets/fx/cpr-face-critical.webp" style="left:13.02%;top:49.77%;width:24.74%;height:34.72%" alt="">' +
        '<img draggable="false" class="cpr-patch fade" id="cprFaceRec" src="assets/fx/cpr-face-recovered.webp" style="left:13.02%;top:49.77%;width:24.74%;height:34.72%" alt="">' +
        '<img draggable="false" class="cpr-patch" id="cprChestPatch" src="assets/fx/cpr-chest.webp" style="left:39.71%;top:56.13%;width:35.16%;height:31.25%" alt="">' +
        '<div class="cpr-press-shadow" id="cprPressShadow"></div>' +
        '<div class="cpr-ring" id="cprShoulderRing"></div>' +
        '<div class="cpr-ring" id="cprChinRing"></div>' +
        '<div class="cpr-ring" id="cprChestRing"></div>' +
        '<img draggable="false" class="cpr-frame" id="cprAedFrame" src="assets/fx/cpr-aed.webp" alt="">' +
        '<img draggable="false" class="cpr-frame" id="cprRecFrame" src="assets/fx/cpr-recovery.webp" alt="">' +
        '<div class="cpr-handmark" id="cprHandMark"></div>' +
        '<div class="cpr-ring" id="cprPadRing1"></div>' +
        '<div class="cpr-ring" id="cprPadRing2"></div>' +
        '<div class="cpr-clear" id="cprClear">⚠️ ابعدوا — محدش يلمسه</div>' +
        '<button class="cpr-zone hidden" id="cprPadZ1" aria-label="اللاصقة الأولى"></button>' +
        '<button class="cpr-zone hidden" id="cprPadZ2" aria-label="اللاصقة التانية"></button>' +
        '<div class="cpr-debrief hidden" id="cprDebrief"></div>' +
        '<div class="cpr-monbox"><div class="r" id="cprMonRate">المعدل —</div>' +
        '<canvas id="cprEcg" width="180" height="40"></canvas>' +
        '<div class="c" id="cprMonCount">٠ / ٣٠</div>' +
        '<div class="cpr-depth"><div class="dl"><span>العمق</span><span id="cprDepthCm">٠٫٠ سم</span></div>' +
        '<div class="dbar"><div class="dzone"></div><div class="dfill" id="cprDepthFill"></div></div></div></div>' +
        '<button class="cpr-zone" id="cprShoulderZ" aria-label="هز الكتف والمناداة"></button>' +
        '<button class="cpr-zone" id="cprChinZ" aria-label="فتح مجرى التنفس"></button>' +
        '<button class="cpr-zone" id="cprChestZ" aria-label="الضغط على الصدر"></button>' +
      '</div>' +
      '<div class="cpr-coach"><div class="haneen-row"><img draggable="false" id="cprCoachImg" src="assets/' + spk.neutral + '" alt="">' +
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
      '<div class="cpr-stepbtns hidden" id="cprActionRow">' +
        '<button class="btn btn-dark hidden" id="cprBtnSwitch">🔄 بدّل مع زميلك</button>' +
        '<button class="btn btn-red hidden" id="cprBtnShock">⚡ ادّي الصدمة</button>' +
        '<button class="btn btn-dark hidden" id="cprBtnRecovery">🛌 حطّه في وضع الإفاقة</button>' +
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
    var aedFrame = $('cprAedFrame'), recFrame = $('cprRecFrame'), handMark = $('cprHandMark');
    var clearBanner = $('cprClear'), debriefEl = $('cprDebrief'), actionRow = $('cprActionRow');
    var btnSwitch = $('cprBtnSwitch'), btnShock = $('cprBtnShock'), btnRecovery = $('cprBtnRecovery');
    var depthFill = $('cprDepthFill'), depthCm = $('cprDepthCm');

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
     'assets/fx/cpr-chest.webp', 'assets/fx/cpr-aed.webp',
     'assets/fx/cpr-recovery.webp'].forEach(function (u) { var i = new Image(); i.src = u; });

    var coachAudio = null, coachCode = '';
    function stopCoachAudio() { if (coachAudio) { try { coachAudio.pause(); } catch (e) {} coachAudio = null; } coachCode = ''; }
    S.stopCoachAudio = stopCoachAudio;
    function coach(text, mood, code) {
      if (S.dead) return;
      coachTxt.textContent = text;
      var img = mood === 'serious' ? spk.serious : mood === 'proud' ? (spk.celebrate || spk.proud) : mood === 'approve' ? spk.proud : spk.neutral;
      if (coachImg.getAttribute('src') !== 'assets/' + img) coachImg.setAttribute('src', 'assets/' + img);
      /* هنا's real recorded reaction, one voice at a time; same line already
         playing is not restarted (repeated press warnings). Tap bubble = skip. */
      var muted = false; try { muted = (typeof SETTINGS !== 'undefined' && SETTINGS.muted); } catch (e) {}
      if (!code || muted) { if (!code) stopCoachAudio(); return; }
      if (coachAudio && coachCode === code && !coachAudio.paused && !coachAudio.ended) return;
      stopCoachAudio();
      try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {}
      coachCode = code;
      coachAudio = new Audio('audio/' + code + '.mp3'); if (window.C7Voice) C7Voice.register(coachAudio);
      var pr = coachAudio.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    coachImg.parentNode.addEventListener('click', function () { stopCoachAudio(); });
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
    function setChest(depth) { /* depth 0..1 -> the photo chest TRAVELS down */
      S.chestDepth = depth;
      var h = stage.clientHeight || 210;
      var dy = depth * h * 0.045, sy = 1 - depth * 0.11;
      chestPatch.style.transform = 'translateY(' + dy.toFixed(1) + 'px) scaleY(' + sy.toFixed(3) + ')';
      chestPatch.style.filter = 'brightness(' + (1 - depth * 0.16).toFixed(3) + ')';
      pressShadow.style.opacity = String(depth * 0.9);
      pressShadow.style.transform = 'scale(' + (0.8 + depth * 0.35).toFixed(3) + ')';
      renderDepth(depth);
    }
    function cmText(d) { return AR((d * 6).toFixed(1)).replace('.', '٫') + ' سم'; }
    function renderDepth(depth) { /* monitor depth gauge; label holds the peak */
      if (depthFill) {
        depthFill.style.width = (depth * 100).toFixed(1) + '%';
        depthFill.style.background = depth >= 0.83 ? '#2ecc71' : depth >= 0.6 ? '#f5a623' : '#e63946';
      }
      if (depthCm && (S.pressing || depth > 0)) depthCm.textContent = cmText(Math.max(depth, S.pressing ? 0 : S.depthPeak));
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
      coach('ناديت وهزيت كتفه بلطف… مفيش أي استجابة. اطلب النجدة فورًا.', 'serious', 'CPR-R01');
      syncStepBtns();
    }
    function doCall() {
      if (S.dead || S.phase !== 'setup' || S.called) return;
      if (!S.responded) { coach('الأول نادِ عليه وهزّ كتفه — اتأكد إنه فعلًا مش بيستجيب.', 'serious', 'CPR-R02'); shake(); return; }
      S.called = true; buzz(15);
      coach('وزّع المهام على ناس بعينهم: «إنت اطلب الإسعاف ١٢٣» و«إنت هات جهاز الصدمات». دلوقتي افتح مجرى التنفس: ارفع الدقن وميّل الراس لورا.', 'serious', 'CPR-R03');
      syncStepBtns();
    }
    function doAirway() {
      if (S.dead || S.phase !== 'setup' || S.airway) return;
      if (!S.responded) { coach('الأول نادِ عليه وهزّ كتفه — اتأكد إنه مش بيستجيب.', 'serious', 'CPR-R04'); shake(); return; }
      if (!S.called) { coach('اطلب الإسعاف ١٢٣ الأول — كل دقيقة من غير إسعاف في الطريق بتفرق.', 'serious', 'CPR-R05'); shake(); return; }
      S.airway = true; buzz(20);
      coach('مجرى التنفس اتفتح. بفحص التنفس…', 'neutral', 'CPR-R06');
      syncStepBtns(); renderBody();
      S.phase = 'check';
      S.checkTimer = setTimeout(function () {
        if (S.dead) return;
        coach('فيه شهقات متقطعة بس — ده مش تنفس طبيعي، دي علامة توقف قلب. ابدأ الضغطات على نص الصدر — اضغط لتحت بجد لعمق ٥–٦ سم، وسيب الصدر يرجع كامل، بإيقاع ١٠٠–١٢٠ في الدقيقة.', 'serious', 'CPR-R07');
        S.phase = 'comp'; S.cycle = 1; S.count = 0; S.taps = []; S.lastCompT = 0;
        stepsRow.style.display = 'none';
        syncStepBtns(); renderBody();
        try { if (typeof window.heartbeat === 'function') window.heartbeat('slow'); } catch (e) {}
      }, 2400);
    }
    function refuseChest() {
      S.violations++;
      if (!S.responded) coach('استنى — نادِ عليه وهزّ كتفه الأول، اتأكد إنه مش بيستجيب.', 'serious', 'CPR-R08');
      else if (!S.called) coach('استنى — اطلب الإسعاف ١٢٣ الأول قبل ما تبدأ.', 'serious', 'CPR-R09');
      else coach('افتح مجرى التنفس الأول — ارفع الدقن وميّل الراس لورا، وبعدين اضغط.', 'serious', 'CPR-R10');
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
      if (depth < 0.6) { coach('اضغط لتحت بجد وافضل دايس لحد ما الصدر ينزل ٥–٦ سم — اللمسة السريعة مش بتوصل دم.', 'serious', 'CPR-R11'); return; }
      if (band === 'slow') coach('بطيء — زوّد السرعة شوية. الهدف ١٠٠–١٢٠ في الدقيقة.', 'serious', 'CPR-R12');
      else if (band === 'near') coach('قرّبت — زوّد سنة كمان وادخل في المعدل.', 'neutral', 'CPR-R13');
      else if (band === 'ok') coach('تمام، اثبت على كده ✅ إيقاع وعمق مظبوطين.', 'approve', 'CPR-R14');
      else if (band === 'fast') coach('سريع شوية — هدّي سنة وخليك في المعدل.', 'neutral', 'CPR-R15');
      else if (band === 'frantic') coach('سريع أوي — كده الدوسات بتبقى ضحلة. هدّي واضغط أقوى.', 'serious', 'CPR-R16');
    }
    /* ---- real press: chest travels down while held, recoils on release.
       Full 5–6 cm needs ~300 ms of sustained press; a flick barely dents
       it. Full cycle at 100–120/min = 500–600 ms: push ~300, release and
       let it come fully back ~220, push again — like real CPR. ---- */
    var PRESS_FULL_MS = 300, RECOIL_MS = 220;
    function depthCap() { return (S.cycle >= 2 && !S.switched) ? 0.72 : 1.0; }
    function pressDepthAt(now) {
      var p = clamp((now - S.pressStart) / PRESS_FULL_MS, 0, 1);
      var cap = depthCap();
      return cap - (cap - S.depthStart) * Math.pow(1 - p, 1.6);
    }
    function startAnim() {
      if (S.animRaf) return;
      var step = function () {
        S.animRaf = 0;
        if (S.dead) return;
        if (S.pressing) {
          var d = pressDepthAt(Date.now());
          S.depthPeak = Math.max(S.depthPeak, d);
          setChest(d);
          if (!S.fullBuzzed && d >= depthCap() - 0.03) { S.fullBuzzed = true; buzz(18); }
          S.animRaf = requestAnimationFrame(step);
        } else if (S.recoiling) {
          var p = clamp((Date.now() - S.recoilT0) / RECOIL_MS, 0, 1);
          var rd = S.recoilFrom * Math.pow(1 - p, 1.25);
          if (p >= 1 || rd <= 0.004) {
            S.recoiling = false; setChest(0);
            if (S.depthPeak >= 0.5) buzz(8); /* recoil-complete pulse */
          } else {
            setChest(rd);
            S.animRaf = requestAnimationFrame(step);
          }
        }
      };
      S.animRaf = requestAnimationFrame(step);
    }
    function chestDown(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (S.dead || S.pressing) return;
      if (ev && ev.clientX != null) {
        var r = stage.getBoundingClientRect();
        S.pressXY = { x: (ev.clientX - r.left) / r.width * 100, y: (ev.clientY - r.top) / r.height * 100 };
      }
      if (S.phase === 'aed' && (S.aedStage === 'analysis' || S.aedStage === 'shock')) {
        S.aedViolations++;
        coach('ابعد إيدك! محدش يلمس المصاب وقت التحليل والصدمة.', 'serious', 'CPR-R17'); shake(); return;
      }
      if (S.phase === 'setup' || S.phase === 'check') { refuseChest(); return; }
      if (S.phase === 'breath') { coach('دلوقتي وقت النفسين — انفخ نفسين وبعدين ارجع للضغطات على طول.', 'serious', 'CPR-R18'); shake(); return; }
      if (S.phase !== 'comp') return;
      var now = Date.now();
      S.pressing = true; S.recoiling = false;
      S.pressId = (ev && ev.pointerId != null) ? ev.pointerId : null;
      S.pressStart = now;
      S.depthStart = S.chestDepth; /* residual if he presses into a down chest */
      S.depthPeak = S.depthStart;
      S.fullBuzzed = false;
      S.pressLeaning = S.totalPresses > 0 && S.depthStart > 0.25;
      /* rate is press-to-press; the first press of a cycle carries the
         inter-cycle pause (scored via maxPause/CCF, not the rate) */
      S.pressInterval = (S.count > 0 && S.lastCompT) ? now - S.lastCompT : null;
      if (S.lastCompT) {
        var gap = (now - S.lastCompT) / 1000;
        if (S.count === 0) S.maxPause = Math.max(S.maxPause, gap);
        else S.gapMax = Math.max(S.gapMax, gap);
        S.handsOnMs += Math.min(now - S.lastCompT, 2000);
      }
      if (!S.firstCompT) S.firstCompT = now;
      if (S.shocked && !S.periPause && S.aedStartT) S.periPause = Math.round((now - S.aedStartT) / 100) / 10;
      S.lastCompT = now;
      try { if (ev && ev.target && ev.target.setPointerCapture && S.pressId != null) ev.target.setPointerCapture(S.pressId); } catch (e) {}
      /* hand marker shows where the hand landed, while it pushes */
      if (S.pressXY && handMark) {
        var hdx = S.pressXY.x - 51.5, hdy = S.pressXY.y - 64.5;
        handMark.style.left = S.pressXY.x + '%'; handMark.style.top = S.pressXY.y + '%';
        handMark.classList.toggle('off', Math.sqrt(hdx * hdx + hdy * hdy * 2.2) > 9);
        handMark.style.opacity = '1';
      }
      startAnim();
    }
    function chestUp(ev) {
      if (S.dead || !S.pressing) return;
      if (ev && ev.pointerId != null && S.pressId != null && ev.pointerId !== S.pressId) return;
      S.pressing = false; S.pressId = null;
      var now = Date.now();
      var depth = Math.max(S.depthPeak, pressDepthAt(now));
      S.depthPeak = depth;
      S.lastRelease = now;
      /* recoil: the chest travels back up; next press must wait for it */
      S.recoiling = true; S.recoilFrom = depth; S.recoilT0 = now;
      startAnim();
      if (handMark) { clearTimeout(S._hmT); S._hmT = setTimeout(function () { if (handMark) handMark.style.opacity = '0'; }, 420); }
      if (S.phase !== 'comp') return;
      var leaningNow = S.pressLeaning;
      if (leaningNow) { S.leaning++; S.consecLean++; } else S.consecLean = 0;
      if (depth < 0.6) S.consecShallow++; else S.consecShallow = 0;
      /* hand position vs sternum anchor (51.5%, 64.5%) — QCPR-style */
      if (S.pressXY) {
        var dx = S.pressXY.x - 51.5, dy = S.pressXY.y - 64.5;
        var handOff = Math.sqrt(dx * dx + dy * dy * 2.2);
        S.handTotal++;
        if (handOff <= 9) { S.handOk++; S.consecOff = 0; } else S.consecOff++;
        S._lastDX = dx; S._lastDY = dy;
      }
      /* register the compression */
      if (S.pressInterval != null) {
        S.intervals.push(S.pressInterval);
        if (S.intervals.length > 40) S.intervals.shift();
      }
      S.totalPresses++;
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
      /* debounced priority coaching (QCPR/Philips grammar): one correction
         at a time, after 4 consecutive faults, praise on correction */
      if (S.consecOff >= 4) {
        var dir = Math.abs(S._lastDY || 0) > Math.abs(S._lastDX || 0)
          ? ((S._lastDY || 0) < 0 ? 'إيدك عالية — نزّلها لنص الصدر، على عظمة القص من تحت.' : 'إيدك نازلة على البطن — طلّعها لنص الصدر.')
          : ((S._lastDX || 0) < 0 ? 'إيدك مايلة — حطّها في نص الصدر بالظبط.' : 'إيدك مايلة على الضلوع — رجّعها لنص الصدر.');
        if (S.coachKey !== 'handpos') { S.coachKey = 'handpos'; coach(dir, 'serious', dir.indexOf('عالية') > -1 ? 'CPR-R44' : dir.indexOf('البطن') > -1 ? 'CPR-R45' : dir.indexOf('الضلوع') > -1 ? 'CPR-R47' : 'CPR-R46'); }
      } else if (S.consecLean >= 4) {
        if (S.coachKey !== 'leaning') { S.coachKey = 'leaning'; coach('سيب الصدر يرجع كامل بين كل ضغطة والتانية — ما تتّكيش عليه.', 'serious', 'CPR-R19'); }
      } else if (S.consecShallow >= 4) {
        if (S.coachKey !== 'shallow') { S.coachKey = 'shallow'; coach('اضغط لتحت بجد وافضل دايس لحد ما الصدر ينزل ٥–٦ سم — اللمسة السريعة مش بتوصل دم.', 'serious', 'CPR-R11'); }
      } else if (S.coachKey === 'handpos' || S.coachKey === 'leaning' || S.coachKey === 'shallow') {
        S.coachKey = ''; coach('تمام، كده صح ✅ كمّل بنفس الإيقاع.', 'approve', 'CPR-R20');
      } else coachForBand(bandOf(S.rate), depth);
      if (S.cycle >= 2 && !S.switched && !S.fatigueWarned && S.count >= 6) {
        S.fatigueWarned = true;
        coach('إيدك تعبت والعمق بيقل من غير ما تحس — عشان كده بنبدّل الضاغط كل دقيقتين. كمّل لحد التبديلة الجاية.', 'serious', 'CPR-R21');
      }
      renderBody();
      if (S.count >= 30) startBreaths();
    }

    /* ---------------- breaths ---------------- */
    function startBreaths() {
      S.phase = 'breath'; S.breathPhaseT0 = Date.now(); S.breathsTried = 0;
      btnBreath.classList.remove('hidden');
      if (!S.switched) { actionRow.classList.remove('hidden'); btnSwitch.classList.remove('hidden'); }
      ring('cprChestRing', false);
      coach('٣٠ ضغطة ✅ — نفسين إنقاذ: انفخ حوالي ثانية لكل نفس لحد ما الصدر يرتفع، وارجع للضغطات بسرعة.', 'neutral', 'CPR-R22');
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
      if (dur >= 0.65 && dur <= 1.7) { S.breathsOk++; S.life = clamp(S.life + 3.2, 0, 92); coach(S.breathsTried >= 2 ? 'نفسين تمام ✅ — ارجع للضغطات فورًا.' : 'نفس كويس — الصدر ارتفع. النفس التاني.', 'approve', S.breathsTried >= 2 ? 'CPR-R42' : 'CPR-R43'); }
      else if (dur < 0.65) coach('النفس قصير أوي — انفخ حوالي ثانية كاملة لحد ما تشوف الصدر بيترفع.', 'serious', 'CPR-R23');
      else coach('النفس طويل — ثانية واحدة كفاية، النفس الطويل بيأخّر الضغطات.', 'serious', null) /* CPR-R24 not received yet */;
      chestRise(0);
      renderBody();
      if (S.breathsTried >= 2) endBreathPhase(false);
    }
    function endBreathPhase(missed) {
      btnBreath.classList.add('hidden');
      btnSwitch.classList.add('hidden'); actionRow.classList.add('hidden');
      /* AED beat: device delegated at the call step arrives after cycle 1 */
      if (S.cycle === 1 && S.aedStage === 'none') { startAED(); return; }
      if (missed) coach('عدّى وقت طويل في النفسين — التوقف الطويل بيضر المصاب. ارجع للضغطات وكمل.', 'serious', null); /* CPR-R25 not received yet */
      /* another cycle, an extension cycle, or the outcome? */
      var q = quality();
      if (S.cycle >= 2) {
        var projected = q >= 55 && S.life >= 35;
        if (!projected && !S.extensionUsed && S.cycle < 3 && q >= 40 && S.life >= 26) {
          S.extensionUsed = true; S.cycle++;
          S.phase = 'comp'; S.count = 0; S.taps = [];
          coach('الإسعاف لسه في الطريق — كمّل دورة كمان، لسه فيه فرصة. ارجع للضغطات.', 'serious', 'CPR-R26');
          syncStepBtns(); renderBody();
          return;
        }
        finish(); return;
      }
      S.cycle++; S.phase = 'comp'; S.count = 0; S.taps = [];
      coach('الدورة ' + AR(S.cycle) + ' — كمّل الضغطات بنفس الإيقاع والعمق.', 'neutral', S.cycle === 2 ? 'CPR-R33' : null);
      syncStepBtns(); renderBody();
    }

    /* ---------------- AED beat + compressor switch ----------------
       Delegated at the call step, the device arrives after cycle 1.
       Pads -> clear-check (analysis) -> shock -> instant resume; the
       hands-off peri-shock pause is timed and scored (every +5 s of
       pre-shock pause costs survival — see RESEARCH.md). */
    function startAED() {
      S.phase = 'aed'; S.aedStage = 'pads'; S.padsPlaced = 0; S.aedStartT = Date.now();
      coach('جهاز الصدمات وصل! ركّب اللاصقتين على صدره العريان: واحدة فوق يمين تحت الترقوة، والتانية على جنبه الشمال تحت الإبط.', 'serious', 'CPR-R27');
      ring('cprPadRing1', true); ring('cprPadRing2', true);
      $('cprPadZ1').classList.remove('hidden'); $('cprPadZ2').classList.remove('hidden');
      if (!S.switched) { actionRow.classList.remove('hidden'); btnSwitch.classList.remove('hidden'); }
      renderBody();
      S.aedTimer = setTimeout(function () {
        if (S.dead || S.phase !== 'aed' || S.aedStage !== 'pads') return;
        S.aedStage = 'missed';
        coach('الجهاز اتأخر في التركيب — ما نوقفش الإنعاش عشانه. ارجع للضغطات وكمل.', 'serious', null); /* CPR-R28 not received yet */
        endAED(false);
      }, 20000);
    }
    function placePad(which) {
      if (S.dead || S.phase !== 'aed' || S.aedStage !== 'pads') return;
      var z = $(which === 1 ? 'cprPadZ1' : 'cprPadZ2');
      if (z.classList.contains('hidden')) return;
      z.classList.add('hidden'); ring(which === 1 ? 'cprPadRing1' : 'cprPadRing2', false);
      S.padsPlaced++; buzz(15);
      if (S.padsPlaced === 1) { coach('لاصقة ركبت ✅ — التانية على جنبه الشمال تحت الإبط.', 'neutral', 'CPR-R29'); return; }
      /* both pads on: device frame crossfades in, analysis starts */
      if (aedFrame) aedFrame.style.opacity = '1';
      S.aedStage = 'analysis';
      clearBanner.classList.add('on');
      coach('الجهاز بيحلّل النبض… ابعدوا، محدش يلمسه!', 'serious', 'CPR-R30');
      buzz(30);
      S.aedTimer = setTimeout(function () {
        if (S.dead || S.phase !== 'aed') return;
        S.aedStage = 'shock';
        actionRow.classList.remove('hidden'); btnShock.classList.remove('hidden');
        coach('صدمة مطلوبة ⚡ — اتأكد إن محدش لامسه وادّي الصدمة!', 'serious', 'CPR-R31');
        buzz(60);
      }, 2800);
    }
    function doShock() {
      if (S.dead || S.phase !== 'aed' || S.aedStage !== 'shock') return;
      S.shocked = true; S.aedStage = 'done';
      btnShock.classList.add('hidden');
      clearBanner.classList.remove('on');
      shake(); buzz(120);
      ecgBlip();
      var pauseSoFar = (Date.now() - S.aedStartT) / 1000;
      S.life = clamp(S.life + (pauseSoFar <= 12 ? 9 : 4), 0, 92);
      coach('الصدمة اتاخدت ⚡ — ارجع للضغطات فورًا، ما تستناش تشوف النبض!', 'serious', 'CPR-R32');
      endAED(true);
    }
    function endAED(shocked) {
      if (S.aedTimer) { clearTimeout(S.aedTimer); S.aedTimer = null; }
      ring('cprPadRing1', false); ring('cprPadRing2', false);
      $('cprPadZ1').classList.add('hidden'); $('cprPadZ2').classList.add('hidden');
      clearBanner.classList.remove('on');
      btnSwitch.classList.add('hidden'); btnShock.classList.add('hidden');
      actionRow.classList.add('hidden');
      S.cycle = 2; S.phase = 'comp'; S.count = 0; S.taps = [];
      if (!shocked) coach('الدورة التانية — كمّل الضغطات بنفس الإيقاع والعمق.', 'neutral', 'CPR-R33');
      syncStepBtns(); renderBody();
    }
    function doSwitch() {
      if (S.dead || S.switched) return;
      if (S.phase !== 'breath' && S.phase !== 'aed') return;
      S.switched = true; buzz(20);
      btnSwitch.classList.add('hidden');
      coach('بدّلتوا من غير ما الإنعاش يقف ✅ — إيد جديدة بعمق كامل. ده بيحصل كل دقيقتين.', 'approve', 'CPR-R34');
    }

    /* ---------------- scoring ---------------- */
    function components() {
      var rateFrac = S.scored ? S.inBand / S.scored : 0;
      var cons = 0;
      if (S.intervals.length >= 4) {
        var m = S.intervals.reduce(function (a, b) { return a + b; }, 0) / S.intervals.length;
        var sd = Math.sqrt(S.intervals.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / S.intervals.length);
        cons = clamp(1 - (sd / m) * 1.6, 0, 1);
      }
      var totalComp = Math.max(S.totalPresses, 1);
      var avgDepth = totalComp > 0 ? S.depthSum / Math.max(1, totalComp) : 0;
      var breathFrac = clamp(S.breathsOk / (2 * Math.max(1, S.cycle)), 0, 1);
      var handFrac = S.handTotal ? S.handOk / S.handTotal : 1;
      var recoilFrac = totalComp > 1 ? clamp(1 - S.leaning / totalComp, 0, 1) : 1;
      /* compression fraction: hands-on time over total compression time */
      var span = (S.lastCompT && S.firstCompT) ? (S.lastCompT - S.firstCompT) : 0;
      var ccf = span > 0 ? clamp(S.handsOnMs / span, 0, 1) : 0;
      var p = Math.max(S.maxPause, S.gapMax * 0.8);
      var pauseScore = p <= 6 ? 1 : p <= 10 ? 0.6 : p <= 15 ? 0.3 : 0.1;
      var ccfScore = clamp((ccf - 0.45) / 0.4, 0, 1) * 0.7 + pauseScore * 0.3;
      var aedScore = S.shocked
        ? clamp(1 - Math.max(0, (S.periPause || 14) - 8) / 14 - S.aedViolations * 0.25, 0, 1)
        : (S.aedStage === 'missed' ? 0.15 : 0.4);
      var setupScore = clamp(1 - 0.25 * S.violations, 0, 1);
      return { rate: rateFrac, cons: cons, depth: avgDepth, hand: handFrac,
        recoil: recoilFrac, breaths: breathFrac, ccf: ccf, ccfScore: ccfScore,
        aed: aedScore, setup: setupScore, maxPause: p };
    }
    function quality() {
      var c = components();
      var q = c.rate * 30 + c.cons * 8 + c.depth * 12 + c.hand * 10 +
        c.recoil * 6 + c.breaths * 14 + c.ccfScore * 10 + c.aed * 6 + c.setup * 4;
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
      S.pressing = false; S.recoiling = false;
      if (S.animRaf) { cancelAnimationFrame(S.animRaf); S.animRaf = 0; }
      setChest(0);
      if (revived) {
        S.ecgState = 'revived';
        S.life = Math.max(S.life, 68);
        coach('رجع بيتنفس! 🎉 صدره بيتحرك لوحده والإسعاف وصل — بنسلّم الحالة وهو بيتنفس. إيدك هي اللي عملت الفرق.', 'proud', 'CPR-R35');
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
        coach('عملنا كل اللي نقدر عليه لحد آخر لحظة… الإسعاف وصل وأكّد إن القلب مرجعش. الإنعاش البدري — مجرى هوا مفتوح وضغطات في المعدل وبالعمق الصح — هو اللي بيفرق بين النتيجتين.', 'serious', 'CPR-R36');
        if (opts.variant === 'lab') snd('flatline');
        try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
      }
      renderBody();
      var comp = components();
      var res = { outcome: S.outcome, grade: grade, quality: q, avgRate: avgRate,
        cycles: S.cycle, breathsOk: S.breathsOk, breathsNeeded: 2 * S.cycle,
        maxPause: Math.round(Math.max(S.maxPause, S.gapMax) * 10) / 10,
        taps: S.totalPresses, shallow: S.shallow,
        ccf: Math.round(comp.ccf * 100), handPct: Math.round(comp.hand * 100),
        periPause: S.periPause || 0, aedShocked: S.shocked,
        switched: S.switched, recovery: false };
      S.resCache = res;
      if (revived) {
        /* post-ROSC: recovery position + monitoring, pads stay on */
        S.doneTimer = setTimeout(function () {
          if (S.dead) return;
          coach('بيتنفس طبيعي وبدأ يفوق — حطّه في وضع الإفاقة على جنبه، وسيب لاصقات الجهاز عليه، وراقب تنفسه لحد ما الإسعاف يسلّم.', 'neutral', 'CPR-R37');
          actionRow.classList.remove('hidden'); btnRecovery.classList.remove('hidden');
          S.recTimer = setTimeout(function () { showDebrief(); }, 9000);
        }, 2400);
      } else {
        S.doneTimer = setTimeout(function () { showDebrief(); }, 2600);
      }
    }
    function doRecovery() {
      if (S.dead || S.phase !== 'done' || S.outcome !== 'revived' || S.recoveryDone) return;
      S.recoveryDone = true;
      if (S.resCache) S.resCache.recovery = true;
      btnRecovery.classList.add('hidden'); actionRow.classList.add('hidden');
      if (S.recTimer) clearTimeout(S.recTimer);
      if (recFrame) recFrame.style.opacity = '1';
      if (aedFrame) aedFrame.style.opacity = '0';
      coach('في وضع الإفاقة ✅ — مجرى الهوا مفتوح والتنفس باين. عينك عليه: لو التنفس وقف، رجّعه على ضهره وارجع للضغطات فورًا.', 'approve', 'CPR-R38');
      buzz(20);
      S.recTimer = setTimeout(function () { showDebrief(); }, 3400);
    }
    /* visual debrief: component cards + exactly 2 tips (Laerdal pattern;
       a single % hides which parameter failed — QCPR caution) */
    function showDebrief() {
      if (S.dead || !S.resCache || S._debriefShown) return;
      S._debriefShown = true;
      btnRecovery.classList.add('hidden'); actionRow.classList.add('hidden');
      if (S.breathAnim) { clearInterval(S.breathAnim); S.breathAnim = null; }
      var res = S.resCache, c = components();
      function card(icon, val, label, frac) {
        return '<div class="dc ' + (frac >= 0.75 ? 'good' : frac < 0.45 ? 'bad' : '') + '"><b>' + icon + ' ' + val + '</b><span>' + label + '</span></div>';
      }
      var tips = [];
      var pool = [
        [c.rate, 'ثبّت الإيقاع بين ١٠٠ و١٢٠ — امشِ مع النقطة الإرشادية.'],
        [c.hand, 'إيدك في نص الصدر على عظمة القص — المكان الغلط بيضيّع قوة الضغطة.'],
        [c.depth, 'اضغط لتحت وافضل دايس لحد ٥–٦ سم — اللمسة السريعة مش بتوصل دم للمخ.'],
        [c.recoil, 'سيب الصدر يرجع كامل بين الضغطات — الاتّكاء بيمنع القلب يتملى.'],
        [c.breaths, 'نفسين بس، كل نفس ثانية لحد ما الصدر يرتفع، وارجع للضغطات بسرعة.'],
        [c.ccfScore, 'قلّل التوقفات — كل ثانية إيدك واقفة فيها الدم مش واصل.'],
        [c.aed, 'جهاز الصدمات بدري وارجع للضغطات فورًا بعد الصدمة — الثواني حوالين الصدمة بتفرق في النجاة.'],
        [S.switched ? 1 : 0.3, 'بدّل الضاغط كل دقيقتين — العمق بيقل مع التعب من غير ما تحس.']
      ];
      pool.sort(function (a, b) { return a[0] - b[0]; });
      tips = [pool[0][1], pool[1][1]];
      debriefEl.innerHTML =
        '<div class="cards">' +
        card('🎵', AR(res.avgRate), 'ضغطة/دقيقة', c.rate) +
        card('✋', AR(res.handPct) + '٪', 'مكان الإيد', c.hand) +
        card('🫀', AR(res.ccf) + '٪', 'وقت الضغط', c.ccfScore) +
        card('🌬️', AR(res.breathsOk) + '/' + AR(res.breathsNeeded), 'أنفاس', c.breaths) +
        card('⚡', res.aedShocked ? AR(res.periPause) + 'ث' : '—', 'حول الصدمة', c.aed) +
        card('⭐', AR(res.quality) + '٪', 'الجودة', res.quality / 100) +
        '</div><div class="tips">💡 ' + tips[0] + '<br>💡 ' + tips[1] + '</div>' +
        '<div class="honest">العمق والارتداد هنا محاكاة — المهارة الحقيقية بتتبني على مانيكان مع مدرب.</div>' +
        '<button class="btn btn-red" id="cprDebriefOk">تمام</button>';
      debriefEl.classList.remove('hidden');
      var ok = $('cprDebriefOk');
      if (ok) ok.onclick = function () {
        debriefEl.classList.add('hidden');
        try { if (typeof window.stopHeartbeat === 'function') window.stopHeartbeat(); } catch (e) {}
        if (cur === S) cur = null;
        if (onDone) onDone(res);
      };
    }

    /* ---------------- main tick: the body lives/deteriorates in real time ---------------- */
    S.tick = setInterval(function () {
      if (S.dead || S.phase === 'done') return;
      var gain = 0;
      if (S.phase === 'setup') gain = -0.35;
      else if (S.phase === 'check') gain = -0.8;
      else if (S.phase === 'aed') gain = -1.1;
      else if (S.phase === 'breath') {
        gain = -0.9;
        var el2 = (Date.now() - S.breathPhaseT0) / 1000;
        if (el2 > 10 && el2 <= 10.2) coach('بسرعة — النفسين وارجع للضغطات، كل ثانية توقف بتفرق.', 'serious', 'CPR-R39');
        if (el2 > 22) { endBreathPhase(true); return; }
        if (S.breathHolding) chestRise(clamp((Date.now() - S.breathHoldStart) / 1000, 0, 1));
      } else if (S.phase === 'comp') {
        if (S.pressing && Date.now() - S.pressStart > 800 && S.coachKey !== 'holdlong') {
          S.coachKey = 'holdlong';
          coach('سيب الصدر يرجع كامل واضغط تاني — ضغطة واحدة طويلة مش إنعاش.', 'serious', 'CPR-R40');
        }
        var since = S.lastCompT ? (Date.now() - S.lastCompT) / 1000 : 99;
        if (since > 2.2 || !S.lastCompT) gain = -2.0;
        else {
          var band = bandOf(S.rate);
          var base = band === 'ok' ? 1.0 : (band === 'near' || band === 'fast') ? 0.55 : band === 'none' ? 0.5 : 0.15;
          gain = base;
          if (since > 3.2 && S.count > 0 && S.count < 30) coach('كمّل الضغطات — التوقف بيضيّع اللي بنيته!', 'serious', 'CPR-R41');
        }
      }
      S.life = clamp(S.life + gain * 0.1, 4, 92);
      /* rate display decays when the presses stop */
      if (S.phase === 'comp' && S.lastCompT && Date.now() - S.lastCompT > 2600) { S.rate = 0; }
      renderBody();
    }, 100);

    /* adaptive guide metronome (ZOLL Real CPR Help pattern): if the player
       is slow, beat ~15/min faster than them to pull them up to 100-120;
       in-band it settles at 110 */
    var guideDot = $('cprGuideDot');
    function guideBeat() {
      if (S.dead || !S.guide) return;
      if (guideDot) {
        guideDot.classList.add('on');
        setTimeout(function () { if (guideDot) guideDot.classList.remove('on'); }, 130);
      }
      var bpm = 110;
      if (S.phase === 'comp' && S.rate && S.rate < 100) bpm = Math.min(110, S.rate + 15);
      S.guideIv = setTimeout(guideBeat, Math.round(60000 / bpm));
    }
    function runGuide() {
      if (S.guideIv) clearTimeout(S.guideIv);
      if (S.guide) guideBeat();
    }
    runGuide();
    var gb = $('cprGuideBtn');
    if (gb) gb.onclick = function () { S.guide = !S.guide; gb.textContent = S.guide ? 'إيقاف الإرشاد' : 'تشغيل الإرشاد'; runGuide(); };

    /* ---------------- wiring ---------------- */
    /* long-press must never summon the browser image menu («تنزيل الصورة»)
       or stall the sim: kill context menu / drag / selection callouts on
       the whole sim surface (CSS handles -webkit-touch-callout) */
    ['contextmenu', 'dragstart', 'selectstart'].forEach(function (t) {
      container.addEventListener(t, function (ev) { if (cur === S) ev.preventDefault(); }, true);
    });
    var cz = $('cprChestZ');
    cz.addEventListener('pointerdown', chestDown);
    window.addEventListener('pointerup', chestUp);
    window.addEventListener('pointercancel', chestUp);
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
    $('cprPadZ1').addEventListener('click', function () { placePad(1); });
    $('cprPadZ2').addEventListener('click', function () { placePad(2); });
    btnSwitch.onclick = doSwitch;
    btnShock.onclick = doShock;
    btnRecovery.onclick = doRecovery;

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
