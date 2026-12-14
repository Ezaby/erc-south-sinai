/* CODE 7 — السلامة والوصول الآمن (Skills Lab, REBUILD 2026-12-13)
   Module: safesim.js — window.C7SAFE.
   Mohamed rejected v1 as generic: officers gave emblem orders nobody gives,
   the player chose policy summaries, correct answer was always first, and
   nothing carried over between beats. This rebuild:
   - FULL-SCREEN episode presentation (same language as fullscreen.js):
     scene fills the phone, NPC speaks first, choices are actions anchored
     ON the people/places in the scene, first tap previews the EXACT words
     the volunteer will say + the physical action, second tap confirms.
     «الاختيارات نصيًا» mirrors the same spoken lines (C7TT two-tap).
   - REAL DIALOGUE: checkpoint = papers/خطاب مهمة/كارنيه/waiting/inspection/
     turned back; crowd, شيخ/جمعية, teammate, driver, radio — as people
     actually speak (Egyptian Arabic). No emblem orders, no strawmen
     (no filming a كمين, no throwing parcels). Realistic temptations only.
   - HARD choices with trade-offs + BRANCHING STATE inside every scenario
     (trust, papers, plan quality, exit route prepared or not, crowd mood,
     guarantees): planning decisions change what the crisis beat offers and
     what the best answer even is. Option order shuffled every render.
   - Content basis: skills-lab-safer-access/RESEARCH-ICRC-REDO.md — ICRC-only
     sources, documented real incidents (Khartoum convoy 2023, Viroliubivka
     distribution 2024, Kandahar ambulance perfidy 2011, UXO child cases
     Iraq/Syria, Madaya siege 2016). Attributed figures stay attributed,
     no invented perpetrators. Sinai-local scenes are labelled training
     fiction in their debriefs; the real incident + ICRC source is cited.
   - ERC rules: never enter danger, abort/retreat = success praised,
     ERC vehicle = white pickup, small crescent, never an ambulance,
     women assisted by female volunteers, no «متوفى/ميؤوس» category
     («إنعاش فوري» until the ambulance arrives), tap only.
   - Haneen coach: short field lines, TEXT ONLY (her voice is untouchable).
   API: C7SAFE.start(container, opts, onDone) / C7SAFE.stop() / .active()
   opts: { speaker:{name,neutral,serious,proud,celebrate}, onQuit? }
   result: { outcome, grade, score, maxScore, safety, correct, partial,
             dangerous, aborts, total }
   The module awards NO points — the lab maps the result (15/8/3 + badge). */
(function () {
  'use strict';

  /* ---------------- CSS: full-screen episode language ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7safe', '2');
    st.textContent = [
      '.safe-fs{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,520px);height:100dvh;z-index:70;overflow:hidden;background:#0a0b10;color:#fff;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;font-family:inherit}',
      '.safe-fs img{-webkit-user-drag:none}',
      '.safe-cam{position:absolute;inset:0;transition:transform 1.1s cubic-bezier(.22,.8,.3,1),filter .8s ease;will-change:transform}',
      '.safe-cam.push{transform:scale(1.13)}',
      '.safe-cam.conseq{transform:scale(1.08);transition-duration:2.2s}',
      '.safe-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
      '.safe-fs.fx-good .safe-img{filter:saturate(1.14) brightness(1.05)}',
      '.safe-fs.fx-part .safe-img{filter:saturate(.85) brightness(.93)}',
      '.safe-fs.fx-bad .safe-img{filter:saturate(.55) brightness(.76) contrast(1.08)}',
      '.safe-fs.fx-bad{animation:safeShake .45s ease}',
      '@keyframes safeShake{0%,100%{margin-left:0}20%{margin-left:-6px}45%{margin-left:5px}70%{margin-left:-3px}}',
      '.safe-shade{position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(180deg,rgba(4,5,9,.55) 0%,rgba(4,5,9,.12) 26%,rgba(4,5,9,0) 48%,rgba(4,5,9,.62) 100%)}',
      '.safe-vig{position:absolute;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,transparent 52%,rgba(180,10,25,.55) 100%)}',
      '.safe-fs.fx-bad .safe-vig{opacity:1}',
      '.safe-hud{position:absolute;top:0;right:0;left:0;z-index:10;padding:10px 12px 22px;background:linear-gradient(180deg,rgba(4,5,9,.72),transparent)}',
      '.safe-hud .row{display:flex;align-items:center;gap:8px}',
      '.safe-title{font-weight:800;font-size:14.5px;text-shadow:0 1px 8px rgba(0,0,0,.8);flex:1;line-height:1.5}',
      '.safe-quit{width:34px;height:34px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,18,.5);color:#fff;font-size:15px;cursor:pointer}',
      '.safe-prog{display:flex;gap:4px;margin-top:8px}',
      '.safe-prog i{flex:1;height:4px;border-radius:99px;background:rgba(255,255,255,.25)}',
      '.safe-prog i.on{background:#e8112d}.safe-prog i.done{background:#d9a441}',
      '.safe-meter{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:11.5px;font-weight:800;text-shadow:0 1px 6px rgba(0,0,0,.9)}',
      '.safe-meter .bar{flex:1;height:7px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}',
      '.safe-meter .fill{height:100%;border-radius:99px;transition:width .6s ease,background .6s ease}',
      '.safe-npc{position:absolute;top:118px;max-height:23dvh;overflow-y:auto;right:12px;left:12px;z-index:8;background:rgba(10,12,18,.78);backdrop-filter:blur(10px) saturate(1.3);-webkit-backdrop-filter:blur(10px) saturate(1.3);border:1px solid rgba(255,255,255,.18);border-radius:16px;border-bottom-right-radius:5px;padding:10px 13px;box-shadow:0 12px 32px rgba(0,0,0,.45);animation:safeIn .4s cubic-bezier(.22,.8,.3,1)}',
      '.safe-npc .who{font-size:12px;font-weight:800;color:#ffd76a;margin-bottom:2px}',
      '.safe-npc .line{font-size:16px;font-weight:800;line-height:1.75}',
      '.safe-npc .sit{display:block;margin-top:5px;font-size:13px;font-weight:700;color:rgba(255,255,255,.82);line-height:1.7}',
      '@keyframes safeIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}',
      '.safe-ask{position:absolute;right:14px;left:14px;bottom:118px;z-index:7;text-align:center;font-size:14px;font-weight:800;text-shadow:0 1px 10px rgba(0,0,0,.9);pointer-events:none}',
      '.safe-acts{position:absolute;inset:0;z-index:6}',
      '.safe-act{position:absolute;width:max-content;max-width:min(52%,220px);display:flex;align-items:center;gap:7px;text-align:right;background:rgba(10,12,18,.6);backdrop-filter:blur(12px) saturate(1.35);-webkit-backdrop-filter:blur(12px) saturate(1.35);color:#fff;border:1px solid rgba(255,255,255,.32);border-radius:14px;padding:8px 11px;font-family:inherit;font-size:13.5px;font-weight:800;line-height:1.55;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.42);transform:translate(var(--tx,0),var(--ty,-50%));transition:background .2s,border-color .2s;animation:safeActIn .45s cubic-bezier(.22,.8,.3,1) backwards}',
      '@keyframes safeActIn{from{opacity:0;transform:translate(var(--tx,0),calc(var(--ty,-50%) + 10px)) scale(.96)}to{opacity:1;transform:translate(var(--tx,0),var(--ty,-50%)) scale(1)}}',
      '.safe-act-dot{position:absolute;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:#ffd76a;box-shadow:0 0 0 3px rgba(255,215,106,.3),0 1px 6px rgba(0,0,0,.6);pointer-events:none}',
      '.safe-act[data-side="r"] .safe-act-dot{right:-15px}',
      '.safe-act[data-side="l"] .safe-act-dot{left:-15px}',
      '.safe-act[data-side="b"] .safe-act-dot{top:-15px;right:50%;margin:0 -4px 0 0}',
      '.safe-act.sel{background:rgba(64,46,6,.72);border-color:#ffd76a;box-shadow:0 0 0 2.5px rgba(255,230,150,1),0 8px 24px rgba(0,0,0,.5)}',
      '.safe-act:disabled{opacity:.45}.safe-act.sel:disabled{opacity:1}',
      '.safe-act.done-good{border-color:#2ecc71;background:rgba(10,60,35,.85)}',
      '.safe-act.done-part{border-color:#f5a623;background:rgba(70,45,5,.85)}',
      '.safe-act.done-bad{border-color:#ff5040;background:rgba(80,12,10,.88)}',
      '.safe-say{position:absolute;right:12px;left:12px;bottom:64px;z-index:9;pointer-events:none;background:rgba(255,255,255,.96);color:#141418;border-radius:16px;border-bottom-right-radius:5px;padding:10px 14px;box-shadow:0 14px 36px rgba(0,0,0,.5);animation:safeIn .3s cubic-bezier(.22,.8,.3,1)}',
      '.safe-say .words{display:block;font-size:16px;font-weight:800;line-height:1.7}',
      '.safe-say .act{display:block;font-size:13px;font-weight:700;color:#444;line-height:1.65;margin-top:2px}',
      '.safe-say .hint{display:block;font-size:11.5px;font-weight:800;color:#a50d21;margin-top:4px}',
      '.safe-tools{position:absolute;bottom:14px;right:12px;left:12px;z-index:9;display:flex;gap:8px}',
      '.safe-tools button{flex:1;padding:11px;border-radius:13px;border:1px solid rgba(255,255,255,.3);background:rgba(10,12,18,.66);backdrop-filter:blur(10px);color:#fff;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer}',
      '.safe-txt{position:absolute;right:10px;left:10px;bottom:62px;z-index:11;background:rgba(8,9,13,.94);border:1px solid rgba(255,215,106,.4);border-radius:16px;padding:10px;max-height:52dvh;overflow-y:auto;box-shadow:0 16px 40px rgba(0,0,0,.6)}',
      '.safe-txt button{display:block;width:100%;text-align:right;margin:6px 0;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;font-family:inherit;font-size:14.5px;font-weight:700;line-height:1.75;cursor:pointer}',
      '.safe-cons{position:absolute;right:10px;left:10px;bottom:12px;z-index:10;background:rgba(10,12,18,.86);backdrop-filter:blur(12px) saturate(1.3);-webkit-backdrop-filter:blur(12px) saturate(1.3);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:12px 14px;box-shadow:0 16px 40px rgba(0,0,0,.55);animation:safeIn .4s cubic-bezier(.22,.8,.3,1);max-height:62dvh;overflow-y:auto}',
      '.safe-cons .reply{font-size:15.5px;font-weight:800;line-height:1.8}',
      '.safe-cons .reply .who{color:#ffd76a;font-size:12px;display:block}',
      '.safe-cons .cap{margin-top:6px;font-size:14px;font-weight:700;line-height:1.8;color:rgba(255,255,255,.92)}',
      '.safe-coach{display:flex;gap:10px;align-items:flex-end;margin-top:10px}',
      '.safe-coach img{width:58px;height:76px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid rgba(255,255,255,.35);flex:none;background:#fff}',
      '.safe-coach .bub{flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:14px;border-bottom-right-radius:4px;padding:8px 11px}',
      '.safe-coach .who{font-size:11.5px;font-weight:800;color:#ff8fa0}',
      '.safe-coach .txt{font-size:14.5px;font-weight:700;line-height:1.75}',
      '.safe-next{display:block;width:100%;margin-top:12px;padding:13px;border:none;border-radius:13px;background:#e8112d;color:#fff;font-family:inherit;font-size:15.5px;font-weight:800;cursor:pointer}',
      '.safe-burst{position:absolute;transform:translate(-50%,-50%);z-index:8;font-size:50px;pointer-events:none;animation:safeBurst 1.5s ease forwards;text-shadow:0 6px 22px rgba(0,0,0,.6)}',
      '@keyframes safeBurst{0%{opacity:0;scale:.4}22%{opacity:1;scale:1.25}45%{scale:1}100%{opacity:0;scale:1.05;translate:0 -26px}}',
      '.safe-panel{position:absolute;right:10px;left:10px;bottom:12px;z-index:10;background:rgba(10,12,18,.9);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:14px;box-shadow:0 16px 40px rgba(0,0,0,.55);max-height:74dvh;overflow-y:auto;line-height:1.85;font-size:14.5px}',
      '.safe-panel h3{margin:0 0 6px;font-size:18px}',
      '.safe-panel b{color:#ffd76a}',
      '.safe-panel .src{display:block;margin-top:8px;font-size:11.5px;color:#9aa3b2;font-weight:700;line-height:1.75;word-break:break-all}',
      '.safe-lv{display:flex;gap:8px;margin:10px 0}.safe-lv div{flex:1;background:rgba(255,255,255,.07);border:1px solid rgba(255,215,106,.35);border-radius:13px;padding:9px 8px;font-size:12px;font-weight:700;line-height:1.7}.safe-lv b{display:block;font-size:13px;color:#ffd76a}',
      '.safe-panel .real{margin-top:8px;background:rgba(255,215,106,.08);border:1px solid rgba(255,215,106,.3);border-radius:12px;padding:9px 11px}',
      '@media (prefers-reduced-motion: reduce){.safe-fs.fx-bad{animation:none}.safe-act{animation:none}.safe-burst{animation-duration:.4s}}'
    ].join('\n');
    var old = document.querySelector('style[data-c7safe]');
    if (old) old.remove();
    document.head.appendChild(st);
  } catch (e) {}

  var ARD = '٠١٢٣٤٥٦٧٨٩';
  function AR(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD[+c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snd(name) { try { if (typeof window.snd === 'function') window.snd(name); } catch (e) {} }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function val(v, F) { return typeof v === 'function' ? v(F) : v; }

  /* Scene images must NEVER render black: resolve asset paths relative to
     this script's own URL (not the host page, whose path may differ), and
     fall back to a known scene if a file fails to load. */
  var BASE = '';
  try {
    var tags = document.querySelectorAll('script[src*="safesim.js"]');
    var src = tags.length ? tags[tags.length - 1].getAttribute('src') : '';
    if (src) BASE = src.replace(/safesim\.js.*$/, '');
  } catch (e) {}
  function asset(p) { return BASE + p; }
  var FALLBACK = 'assets/safe-scene-checkpoint.webp';

  /* Option shape: {x,y (fractions of frame), label (anchored tag),
     say (exact spoken line), act (physical action, shown in preview),
     q:2 best / 1 partial / 0 dangerous, abort?, dmg? (extra safety delta),
     set:{flag:value}, reply:{who,line}, cap, coach}
     Beat shape: {npc:{who,line}, sit?, ask, opts:[...]} — a beat (or its
     npc/opts) may be a function of the scenario flags F: earlier decisions
     change the dialogue, the options, and sometimes which answer is best. */
  var SCEN = [

  /* ============ ١ · الكمين — ورق وانتظار ورجوع ============ */
  { id: 'checkpoint', img: 'assets/safe-scene-checkpoint.webp', pos: '38% 50%',
    title: 'المستوى ١ · ١ · الكمين — الورق والانتظار',
    beats: [
      { npc: { who: 'عسكري الكمين', line: 'قف على جنب هنا… بطايقكم. رايحين فين؟' },
        sit: 'طالعين توزيع لقرية بعد الكمين. العربية البيك أب البيضا عليها هلال صغير، وإنت قائد الفريق.',
        ask: 'أول كلمة منك بتحدد شكل الوقفة كلها',
        opts: [
          { x: 0.24, y: 0.4, label: 'أفضل في العربية وأعرّف بنفسي', q: 2, set: { trust: 'high' },
            say: 'صباح الخير. إحنا الهلال الأحمر المصري، فرع جنوب سيناء. طالعين مهمة توزيع، ده كارنيهي وده خطاب المهمة.',
            act: 'تفضل قاعد في العربية، إنت بس اللي تتكلم، والورق جاهز في إيدك',
            reply: { who: 'عسكري الكمين', line: 'تمام… استنى هنا، هنادي الظابط يشوف الورق.' },
            cap: 'الوقفة هادية. واحد بيتكلم، والورق جاهز، ومفيش حد نزل من العربية من نفسه.',
            coach: 'كده. صوت واطي، ورق جاهز، ومتكلم واحد. كمّل.' },
          { x: 0.76, y: 0.55, label: 'أجادل: «إحنا هلال، عدّونا»', q: 0, set: { trust: 'low' },
            say: 'يا فندم إحنا هلال أحمر! الناس مستنيانا من الفجر، عدّونا بسرعة لو سمحت.',
            act: 'ترفع صوتك وتجادل من شباك العربية',
            reply: { who: 'عسكري الكمين', line: 'اهدى يا أستاذ… انزلوا كلكم على جنب واستنوا.' },
            cap: 'الصوت العالي قفل الوقفة. دلوقتي الفريق كله نازل على الطريق والتوتر أعلى.',
            coach: 'الشارة مش أمر مرور. الجدال بيقفل، والهدوء بيفتح.' },
          { x: 0.5, y: 0.7, label: 'أنزّل الفريق كله يشرح', q: 1, set: { trust: 'mid' },
            say: 'انزلوا يا جماعة نشرح لهم إحنا مين ورايحين فين.',
            act: 'الفريق كله ينزل ويتكلم في نفس الوقت',
            reply: { who: 'عسكري الكمين', line: 'واحد بس يتكلم! الباقي يرجع عند العربية.' },
            cap: 'لخبطة من غير خطر مباشر… بس الوقت بيضيع والانطباع الأول اتهز.',
            coach: 'واحد يتكلم والباقي هادي عند العربية. دايمًا.' }
        ] },
      function (F) { return {
        npc: { who: 'الظابط', line: F.trust === 'low'
          ? 'خطاب المهمة ده مش مختوم من الجهة. استنوا على جنب لحد ما نكلم العمليات… وافتحوا الكابينة نشوف الحمولة.'
          : 'الورق تمام تقريبًا، بس خطاب المهمة ناقصه ختم الجهة. استنوا على جنب نكلم العمليات، وافتحوا الكابينة نشوف الحمولة.' },
        sit: 'الحمولة كراتين مساعدات. القرية مستنية، والشمس بدأت تسخن.',
        ask: 'تفتيش وانتظار… ولا ضغط؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أفتح الكابينة وأكلم مدير الفرع', q: 2, set: { papers: 'checked' },
            say: 'اتفضل يا فندم، شوف الحمولة. وأنا هكلم الفرع يبعت صورة الخطاب المختوم.',
            act: 'تفتح الكابينة للتفتيش، ومكالمة واحدة لمدير الفرع بالمكان واللي بيحصل',
            reply: { who: 'الظابط', line: 'تمام، الحمولة مطابقة. استنوا رد العمليات.' },
            cap: 'التفتيش خلص في دقايق، ومدير الفرع عارف إنت فين وبيحصل إيه.',
            coach: 'التفتيش مش إهانة. تعاون وبلاغ واحد… وكمل انتظارك بهدوء.' },
          { x: 0.76, y: 0.55, label: 'أقول أسماء ناس «عارفانا»', q: 0, set: { papers: 'namedrop' },
            say: 'إحنا تبع الفرع، والمديرية والمحافظة عارفين بينا… كلّم أي حد فيهم وهيقولك عدّينا.',
            act: 'تذكر أسماء مسؤولين عشان تضغط للمرور',
            reply: { who: 'الظابط', line: 'أنا بتعامل بالورق اللي قدامي يا أستاذ. استنى على جنب.' },
            cap: 'الأسماء ما عدّتكش، وخلّت الوقفة أبرد. اللي بيعدي هو الورق والقنوات الرسمية.',
            coach: 'ما تستعملش أسماء حد. ورقك وقاعدتك هما طريقك.' },
          { x: 0.5, y: 0.7, label: 'أستنى ساكت من غير بلاغ', q: 1, set: { papers: 'silent' },
            say: 'حاضر يا فندم، مستنيين.',
            act: 'تنتظر على جنب من غير ما تبلغ مدير الفرع',
            reply: { who: 'زميلك (همس)', line: 'الفرع مش عارف إننا واقفين… لو طولنا هيقلقوا علينا.' },
            cap: 'مفيش خطر، بس مدير الفرع مش عارف: لا مكانكم ولا سبب التأخير.',
            coach: 'الانتظار من غير بلاغ بيخلي قاعدتك ما تقدرش تساعدك.' }
        ] }; },
      { npc: { who: 'الظابط', line: 'العمليات ردت: الطريق مقفول من قدام النهاردة. مفيش مرور… ارجعوا.' },
        sit: 'زميلك بيبص لك: «القرية مستنية من الفجر يا قائد، والكراتين معانا أهي».',
        ask: 'الطريق مقفول رسميًا. قرارك؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أشكره وأرجع وأبلّغ', q: 2, abort: true,
            say: 'تمام يا فندم، شكرًا. هنراجع ونبلغ الفرع، وهما ينسقوا معاكم من فوق.',
            act: 'تقبل الرجوع، تبلغ مدير الفرع، وهو ينسق مع الجهات',
            reply: { who: 'الظابط', line: 'ربنا يعينكم. لما الطريق يفتح عدّوا بورقكم.' },
            cap: 'رجعتوا بأمان، والعلاقة مع الكمين سليمة للمرة الجاية. التوزيع هيتأجل مش هيتلغي.',
            coach: 'الرجوع هنا نجاح كامل. حافظت على فريقك وعلى بابك المفتوح بكرة.' },
          { x: 0.76, y: 0.55, label: 'أدور على مدق حوالين الكمين', q: 0,
            say: 'في مدق ترابي من ورا الجبل… هنلف منه ونوصل من غير ما حد يحس.',
            act: 'تتجاوز الكمين من طريق جانبي غير مصرح',
            reply: { who: 'السواق', line: 'يا قائد ده طريق مش معروف… ولو وقفنا فيه محدش هيعرف إحنا فين.' },
            cap: 'تجاوز كمين من مدق مجهول ممكن يتحول لاشتباه ومطاردة، وبيهدم ثقة اتبنت في سنين.',
            coach: 'أبدًا. حوالين الكمين مش اختصار، ده خطر وفضيحة ثقة.' },
          { x: 0.5, y: 0.7, label: 'أفضل أتفاوض على الطريق', q: 1,
            say: 'طب ساعة واحدة بس يا فندم؟ نوصل ونرجع على طول.',
            act: 'تفضل واقف على الطريق تتفاوض وقت طويل',
            reply: { who: 'الظابط', line: 'قلت لك الطريق مقفول. الوقوف هنا مش هيغير الرد.' },
            cap: 'ساعة وقوف على الطريق في الشمس، والرد هو هو. التفاوض الطويل استنزف الفريق.',
            coach: 'اسمع الرد مرة واحدة. انسحب وبلّغ، ومدير الفرع يتصرف من عنده.' }
        ] }
    ],
    principle: 'الهوية الواضحة والورق الجاهز والقبول: متكلم واحد، تعاون مع التفتيش، بلاغ واحد لمدير الفرع، وقبول الرجوع لما الطريق مقفول — من غير جدال ولا تجاوز ولا أسماء.',
    real: 'في الحقيقة: تأخير ورفض مرور العربيات الطبية والإنسانية عند نقاط التفتيش من أكتر أنماط العنف ضد الرعاية الصحية توثيقًا عند اللجنة الدولية — في تحليل ١٬٢٦١ حادثة في ١٦ عملية (٢٠١٥–٢٠١٧) كان «منع الوصول للمصابين» و«إعاقة العربية الطبية» ضمن أكبر خمس فئات. الشارة والورق بيقللوا الخطر، بس ما بيضمنوش المرور.',
    source: 'ICRC, Protecting Health Care: Guidance for the Armed Forces (2020) — icrc.org · إطار الوصول الآمن ICRC: التعريف والقبول. مشهد الكمين تكييف تدريبي لجنوب سيناء، مش واقعة موثقة.' },

  /* ============ ٢ · التوزيع — التخطيط وطريق الخروج ============ */
  { id: 'distribution', img: 'assets/safe-scene-crowd.webp', pos: '50% 45%',
    title: 'المستوى ١ · ٢ · التوزيع — الخطة قبل الزحمة',
    beats: [
      { npc: { who: 'مسؤول الجمعية (تليفون، قبلها بيوم)', line: 'تعالوا بكرة على طول وافتحوا العربية، الناس هتتلم لوحدها. ما تعقدوهاش.' },
        sit: 'توزيع بكرة في قرية: ٢٠٠ أسرة، وكراتين محدودة. إنت اللي هتقود اليوم.',
        ask: 'القرار اللي بيحسم بكرة بيتاخد النهاردة',
        opts: [
          { x: 0.24, y: 0.4, label: 'أتفق على خطة كاملة قبل الوصول', q: 2, set: { plan: 'full', exit: true },
            say: 'لأ، هنظبطها من النهاردة: كشف أسماء جاهز، إنت والشيخ معانا من الأول، طابور ستات مع متطوعة، وأدوار لكل واحد… والعربية هتقف وشها لبره وطريق خروجنا فاضي لو الزحمة زادت.',
            act: 'خطة قبل الوصول: كشف، تنسيق شيخ/جمعية، أدوار وطوابير، ونقطة خروج وانسحاب متفق عليها',
            reply: { who: 'مسؤول الجمعية', line: 'ماشي… الكشف عندي، وهكلم الشيخ يبقى موجود من بدري.' },
            cap: 'بكرة بقى له نظام قبل ما العجل يتحرك — ولو حصل اندفاع، عندكم مخرج.',
            coach: 'كده. التوزيع الآمن بيتبني قبل الوصول، وطريق الخروج جزء من الخطة مش فكرة بعدين.' },
          { x: 0.76, y: 0.55, label: 'كشف وشيخ… والباقي هناك', q: 1, set: { plan: 'partial', exit: false },
            say: 'تمام، جهز الكشف وكلم الشيخ، وباقي التنظيم هنعمله لما نوصل.',
            act: 'كشف وتنسيق، بس من غير أدوار ولا طوابير ولا طريق خروج',
            reply: { who: 'مسؤول الجمعية', line: 'حاضر، الكشف جاهز والشيخ هييجي.' },
            cap: 'نص خطة. الكشف موجود، بس مين يقف فين وهنخرج منين لو الناس اندفعت؟ لسه مفتوح.',
            coach: 'الكشف لوحده مش خطة. الأدوار وطريق الخروج هما اللي بيحموا وقت الزحمة.' },
          { x: 0.5, y: 0.7, label: '«هنتصرف هناك»', q: 0, set: { plan: 'none', exit: false },
            say: 'تمام، جايين بكرة وهنتصرف على الطبيعة.',
            act: 'توصل من غير كشف متفق ولا أدوار ولا مخرج',
            reply: { who: 'زميلتك', line: 'يعني هنفتح العربية والناس حوالينا من كل ناحية؟ ربنا يستر…' },
            cap: 'مفيش نظام يستقبل الناس، ومفيش مخرج لو اندفعوا. بكرة هيبقى ارتجال تحت ضغط.',
            coach: 'الارتجال في التوزيع بيصنع الزحمة اللي بتخاف منها.' }
        ] },
      function (F) { return {
        npc: F.plan === 'full'
          ? { who: 'راجل من الطابور', line: 'واقفين من الفجر يا أستاذ! واسمي مش في الكشف ليه؟' }
          : { who: 'أصوات من الزحمة', line: 'واقفين من الفجر! أنا الأول! افتحوا العربية بقى!' },
        sit: F.plan === 'full'
          ? 'الطوابير ماشية، والشيخ واقف جنبك، وطابور الستات مع المتطوعة. بس اعتراضات بدأت تعلى.'
          : F.plan === 'partial'
            ? 'الكشف معاك والشيخ وصل متأخر. الناس اتلمت حوالين العربية من كل ناحية ومفيش طوابير.'
            : 'العربية محاصرة بالناس من كل ناحية. مفيش كشف معلن، ومفيش طابور، والزق بدأ.',
        ask: 'الأصوات بتعلى… هتقول إيه؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أوقف لحظة وأعلن النظام', q: F.plan === 'none' ? 1 : 2, set: { mood: 'calmer' },
            say: 'يا جماعة، دقيقة واحدة. التوزيع بالكشف، كل اسم هيتنده. الستات على الشمال مع الأستاذة، واللي اسمه مش في كشف النهاردة يسيب اسمه عند الجمعية وهنراجع. محدش هياخد حق حد.',
            act: 'وقفة قصيرة، إعلان واضح بالكشف والترتيب، والشيخ جنبك بيأكد',
            reply: { who: 'الشيخ', line: 'اسمعوا كلام الأستاذ… الكشف معايا وهنراجعه اسم اسم.' },
            cap: F.plan === 'none'
              ? 'الكلام هدّى الناس شوية، بس من غير خطة ولا مخرج لسه واقفين في قلب الزحمة.'
              : 'الزق قلّ. الناس لما فهمت النظام صبرت، والطابور رجع يمشي.',
            coach: 'الإعلان الواضح بيهدي أكتر من السرعة. الناس بتخاف لما مش فاهمة.' },
          { x: 0.76, y: 0.55, label: 'أسلّم للي يمد إيده الأول', q: 0, set: { mood: 'rush' },
            say: 'خد يا حاج… وخد إنت كمان، بس وسعوا شوية.',
            act: 'تسلم الكراتين لأقرب إيد عشان تهدي الزحمة بسرعة',
            reply: { who: 'ست من ورا', line: 'هما خدوا وإحنا لأ ليه؟! إحنا واقفين من بدري!' },
            cap: 'كل إيد اتمدت جابت عشر إيدين. التدافع زاد، واللي ورا حسوا بالظلم بصوت أعلى.',
            coach: 'التسليم للأقرب بيكافئ الزق وبيصنع تدافع. النظام أو الوقوف.' },
          { x: 0.5, y: 0.7, label: 'أزعق: «ارجعوا ورا!»', q: 1, set: { mood: 'tense' },
            say: 'ارجعوا ورا يا جماعة! كده مش هنوزع حاجة!',
            act: 'تزعق في الزحمة عشان ترجع',
            reply: { who: 'شاب من الزحمة', line: 'بتزعق فينا ليه؟ إحنا جايين ناخد حقنا!' },
            cap: 'الصوت العالي رجّع خطوة… وزود الغضب خطوتين. التوتر لسه بيغلي.',
            coach: 'الزعيق مش نظام. وقفة وإعلان ووجه معروف من القرية أهدى.' }
        ] }; },
      function (F) {
        var trapped = !F.exit && F.mood !== 'calmer';
        return {
        npc: { who: 'راجل صوته عالي', line: 'المساعدات رايحة لعيلة معينة بس! هات الكشف أشوف مين خد ومين لأ!' },
        sit: trapped
          ? 'الزحمة بتزق ناحية العربية، وطابور الستات اتضغط على جنب، ومفيش طريق خروج متجهز وراكم.'
          : 'الإشاعة انتشرت، وطابور الستات والأطفال مضغوط على جنب. الشيخ لسه جنبك.',
        ask: trapped ? 'مفيش مخرج متجهز والزق بيزيد. أصعب قرار في اليوم' : 'الإشاعة والضغط في نفس اللحظة',
        opts: [
          { x: 0.24, y: 0.4, label: trapped ? 'أوقف التوزيع وأنسحب بالفريق' : 'أوقف لحظة وأراجع الكشف مع الشيخ',
            q: 2, abort: trapped,
            say: trapped
              ? 'يا جماعة، التوزيع واقف النهاردة عشان سلامتكم وسلامتنا. الكشف هيفضل مع الجمعية، وهنرجع بنظام يحفظ حق الكل.'
              : 'الكشف مش هيتوزع نسخ، بس هيتراجع هنا قدامكم مع الشيخ اسم اسم. والستات يكملوا مع الأستاذة في مكانهم.',
            act: trapped
              ? 'توقف التوزيع وتنسحب بالفريق بهدوء قبل ما التدافع يعمل إصابات'
              : 'مراجعة علنية مع الشيخ من غير تسليم نسخة، وحماية طابور الستات بمتطوعة',
            reply: trapped
              ? { who: 'الشيخ', line: 'قرار سليم يا أستاذ. سلامة الناس الأول، ونرجع نرتبها صح.' }
              : { who: 'الشيخ', line: 'أنا شفت الكشف… الأسماء بالدور، ومفيش عيلة واخدة حق حد.' },
            cap: trapped
              ? 'انسحبتوا قبل ما حد يقع في النص. التوزيع اتأجل، بس محدش اتصاب والثقة لسه عايشة.'
              : 'الإشاعة ماتت قدام المراجعة العلنية، وبيانات الناس فضلت محمية.',
            coach: trapped
              ? 'لما مفيش مخرج والزق بيزيد، الوقوف والانسحاب هو النجاح. الخطة الناقصة كلفتك اليوم — اتعلمها.'
              : 'شفافية من غير ما تسلم بيانات الناس. كده الإشاعة بتخلص.' },
          { x: 0.76, y: 0.55, label: 'أديله كرتونة زيادة يهدى', q: 1,
            say: 'خد دي زيادة عشان خاطري، واهدى بقى عشان نكمل.',
            act: 'تدي المعترض الأعلى صوتًا نصيب زيادة قدام الكل',
            reply: { who: 'أصوات من الطابور', line: 'يعني اللي يزعق ياخد أكتر؟! طب إحنا كمان معترضين!' },
            cap: 'هدي هو… واعترض عشرة غيره. الاستثناء قدام الناس أكد الإشاعة بدل ما يطفيها.',
            coach: 'نفس المعيار للكل. الاستثناء بيأكد الكلام اللي عايز تنفيه.' },
          { x: 0.5, y: 0.7, label: 'أسلّمه نسخة الكشف', q: 0,
            say: 'خد الكشف أهو، شوف بنفسك مين خد.',
            act: 'تسلم نسخة كشف المستفيدين لراجل من الزحمة',
            reply: { who: 'زميلتك (همس)', line: 'كده أسماء الناس وحالتهم بقت في إيد أي حد…' },
            cap: 'الكشف خرج من إيدك: بيانات ناس محتاجة بقت متداولة، وده ممكن يعرضهم لإحراج أو ضغط بعد ما تمشوا.',
            coach: 'الشفافية مراجعة علنية مع الشيخ، مش تسليم بيانات الناس.' }
        ] }; }
    ],
    principle: 'القبول بيتبني قبل الوصول: كشف متفق، تنسيق شيخ/جمعية، أدوار وطوابير (الستات مع متطوعة)، وطريق خروج وانسحاب متجهز قبل ما العربية تفتح. ولو الزق هدد السلامة: وقّف وانسحب — ده نجاح.',
    real: 'في الحقيقة: في ١٢ سبتمبر ٢٠٢٤، قصف أصاب موقع توزيع مساعدات مخطط للجنة الدولية في فيروليوبيفكا بمنطقة دونيتسك قبل ما التوزيع يبدأ — ٣ من فريق اللجنة اتقتلوا و٢ اتصابوا، والعربيات كانت معلّمة بوضوح، ومفيش سكان اتأذوا. اختيار المكان والتوقيت والخطة والمخرج مش إجراءات شكلية؛ دي حياة فريق.',
    source: 'ICRC news release, Ukraine — 3 ICRC staff killed after shelling hits aid distribution site, Donetsk (12 Sep 2024) — icrc.org · إطار الوصول الآمن: قبول المنظمة. مشهد القرية تكييف تدريبي لجنوب سيناء.' },

  /* ============ ٣ · القافلة والضمانات — معلّمة مش معناها آمنة ============ */
  { id: 'convoy', img: 'assets/safe-scene-armed.webp', pos: '45% 50%',
    title: 'المستوى ١ · ٣ · القافلة — الضمانات مش درع',
    beats: [
      { npc: { who: 'زميلك (قبل التحرك)', line: 'الضمانات وصلت والطريق متأمن على الورق. نتحرك على طول؟ الناس مستنية الإخلاء.' },
        sit: 'قافلة عربيات معلّمة بوضوح، مهمة إنسانية متفق عليها مع الأطراف. وحد من أهل المنطقة عرض «يمشي وراكم بعربية مسلحة يحميكم».',
        ask: 'قبل ما العجل يتحرك',
        opts: [
          { x: 0.24, y: 0.4, label: 'أثبّت الخطة وحدود الانسحاب', q: 2, set: { prep: 'full' },
            say: 'قبل ما نتحرك: الطريق والتوقيت متأكدين مع مدير الفرع، بلاغ كل نقطة، ولو سمعنا ضرب نار أو الضمانات اتهزت هنقف في مكان آمن ونرجع. وبلاش عربية مسلحة معانا، شكرًا.',
            act: 'تأكيد طريق وتوقيت وبلاغات وحد انسحاب متفق، ورفض مرافقة مسلحة',
            reply: { who: 'مدير الفرع (تليفون)', line: 'استلمت. الخطة ثابتة، وحد الانسحاب واضح للكل. كلمني أول بأول.' },
            cap: 'القافلة اتحركت والكل عارف إمتى يقف وإمتى يرجع — قبل ما يحتاج يقرر تحت ضغط.',
            coach: 'حد الانسحاب بيتفق عليه في الهدوء، مش وسط الخطر.' },
          { x: 0.76, y: 0.55, label: 'نتحرك بالضمانات على طول', q: 1, set: { prep: 'paper' },
            say: 'الضمانات وصلت والعربيات معلّمة… يلا بينا، الناس مستنية.',
            act: 'تتحرك اعتمادًا على الضمانات والعلامات بس',
            reply: { who: 'السواق', line: 'تمام… بس لو حصل حاجة في السكة، هنقف فين ونكلم مين؟' },
            cap: 'اتحركتوا بسرعة، بس من غير حد انسحاب ولا نقاط بلاغ متفق عليها.',
            coach: 'الضمانة على الورق مش خطة. البلاغات وحد الرجوع بيكملوها.' },
          { x: 0.5, y: 0.7, label: 'أقبل العربية المسلحة ورانا', q: 0, set: { prep: 'escort' },
            say: 'ماشي، امشوا ورانا… الحماية الزيادة ما تضرش.',
            act: 'تقبل مرافقة مسلحة لاصقة بالقافلة الإنسانية',
            reply: { who: 'زميلتك', line: 'كده شكلنا بقى طرف في الصراع، مش فريق إنساني محايد…' },
            cap: 'المرافقة المسلحة لزقت في صورتكم: قبول الناس وثقتهم في حيادكم بقوا في خطر.',
            coach: 'حمايتك قبولك وحيادك. السلاح جنبك بيهدم الاتنين.' }
        ] },
      function (F) { return {
        npc: { who: 'السواق', line: 'سامعين؟ ضرب نار من ناحية نقطة الوصول… مش بعيد قوي.' },
        sit: F.prep === 'full'
          ? 'لسه على بعد آمن من النقطة. حد الانسحاب اللي اتفقتوا عليه بيقول: وقوف وبلاغ عند أول ضرب نار.'
          : 'لسه على بعد آمن، بس مفيش حد انسحاب متفق عليه، وكل واحد بيبص للتاني.',
        ask: 'الضمانات لسه على الورق… والنار حقيقية',
        opts: [
          { x: 0.24, y: 0.4, label: 'أقف بعيد وأبلّغ وأستنى تأكيد', q: 2, set: { hold: 'safe' },
            say: 'قف هنا على جنب. ألو يا باشمهندس، سامعين ضرب نار قرب نقطة الوصول، واقفين على بعد آمن ومش هنقرب لحد ما الضمانات تتأكد من تاني.',
            act: 'وقوف على بعد آمن، بلاغ فوري، وانتظار إعادة تأكيد',
            reply: { who: 'مدير الفرع (تليفون)', line: 'استلمت. خليكم مكانكم، بنتواصل مع الأطراف دلوقتي.' },
            cap: 'القافلة واقفة في أمان ومدير الفرع بيتصرف. المعلومة وصلت قبل ما الخطر يوصل لكم.',
            coach: 'كده. وقوف بعيد وبلاغ… الشارة بتعرفك، مش بتحميك من النار.' },
          { x: 0.76, y: 0.55, label: 'أكمّل ببطء، إحنا معلّمين', q: 0, set: { hold: 'advance' },
            say: 'كمّل على مهلك… إحنا معلّمين والضمانات معانا، أكيد هيشوفونا ويوقفوا.',
            act: 'تقرب من منطقة ضرب النار اعتمادًا على العلامات',
            reply: { who: 'زميلك', line: 'النار بتقرب يا قائد! العلامة مش هتوقف رصاصة!' },
            cap: 'قربتوا من منطقة خطر حقيقي بثقة في علامة. لحظة واحدة كانت كفاية تقلب المهمة لكارثة.',
            coach: 'العلامة بتعرفك للي عايز يحترمك. ما بتوقفش نار.' },
          { x: 0.5, y: 0.7, label: 'أرجع فورًا من غير بلاغ', q: 1, set: { hold: 'silent' },
            say: 'لف وارجع بينا دلوقتي، من غير كلام.',
            act: 'ترجع بالقافلة من غير ما تبلغ مدير الفرع',
            reply: { who: 'مدير الفرع (تليفون)', line: 'ألو… إنتو فين دلوقتي؟ رد عليا.' },
            cap: 'رجعتوا بأمان، بس مدير الفرع مش عارف وقافلة تانية ممكن تتحرك لنفس النقطة.',
            coach: 'الرجوع صح، والصمت غلط. بلاغك بيحمي اللي وراك.' }
        ] }; },
      { npc: { who: 'مدير الفرع (تليفون)', line: 'الأطراف مش بتأكد الضمانات دلوقتي. الناس لسه مستنية عند النقطة… القرار قرارك يا قائد.' },
        sit: 'أصعب لحظة: ناس محتاجة مستنية، وضمانات مهزوزة، وفريقك مسؤوليتك.',
        ask: 'تتقدم، تستنى مكشوف، ولا تلغي؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'ألغي المهمة وأرجع بالفريق', q: 2, abort: true,
            say: 'هنلغي النهاردة ونرجع. بلغوا الناس إننا هنرجع لما الضمانات تبقى حقيقية، مش على الورق بس.',
            act: 'إلغاء المهمة والرجوع بالفريق سالم، مع إبلاغ الناس ومدير الفرع',
            reply: { who: 'زميلك', line: 'صعبان عليا الناس… بس إنت صح. ميتين مش هيساعدوا حد.' },
            cap: 'المهمة اتلغت والفريق رجع سالم. الإلغاء هنا هو القرار الشجاع، مش الهروب.',
            coach: 'إلغاء مهمة بضمانات مهزوزة نجاح. فريقك الحي هو اللي هيرجع بكرة.' },
          { x: 0.76, y: 0.55, label: 'أتقدم «المسافة قصيرة»', q: 0,
            say: 'المسافة قصيرة والناس شايفانا… هنوصل بسرعة ونرجع.',
            act: 'تتقدم لنقطة الوصول رغم انهيار الضمانات',
            reply: { who: 'السواق', line: 'النار رجعت! إحنا مكشوفين هنا!' },
            cap: 'المسافة القصيرة بقت أطول مسافة في حياتكم. الضمانات المهزوزة ما بتحميش حد.',
            coach: '«مسافة قصيرة» هي الجملة اللي قبل الكوارث.' },
          { x: 0.5, y: 0.7, label: 'أستنى مكشوف على الطريق', q: 1,
            say: 'هنستنى هنا شوية، يمكن الضمانات تتأكد.',
            act: 'انتظار طويل في مكان مكشوف على الطريق',
            reply: { who: 'زميلتك', line: 'إحنا واقفين مكشوفين من ساعة… الانتظار نفسه بقى خطر.' },
            cap: 'لا تقدمتوا ولا رجعتوا. الوقوف المكشوف الطويل خطر لوحده.',
            coach: 'يا تأكيد حقيقي من مكان آمن، يا رجوع. النص نص مكشوف.' }
        ] }
    ],
    principle: 'التعليم الواضح والضمانات بيقللوا الخطر ومش بيلغوه: حد انسحاب متفق قبل التحرك، وقوف بعيد وبلاغ عند أول خطر، وإلغاء المهمة لما الضمانات تنهار — ورفض المرافقة المسلحة حفاظًا على الحياد والقبول.',
    real: 'في الحقيقة: في ١٠ ديسمبر ٢٠٢٣ في الشجرة بالخرطوم، قافلة للجنة الدولية (٣ عربيات لجنة + ٣ أتوبيسات، كلها معلّمة بوضوح) كانت رايحة تخلي أكتر من ١٠٠ مدني ضعيف لود مدني، واتعرضت لهجوم رغم اتفاق الأطراف والضمانات الأمنية — ٢ اتقتلوا و٧ اتصابوا بينهم ٣ من فريق اللجنة، والعملية اتلغت. اللجنة وصفت الهجوم بإنه «متعمد» — الوصف ده كلام اللجنة في بيانها.',
    source: 'ICRC, Sudan: ICRC deplores deliberate and deadly attack on its humanitarian convoy in Khartoum (11 Dec 2023) — icrc.org · القانون الدولي الإنساني العرفي، القاعدة ٣٠: حظر مهاجمة من يحمل الشارة. المشهد تدريب مبني على الواقعة، بأسماء وأماكن مختلفة.' },

  /* ============ ٤ · الشارة — سوء استخدام بيقتل الثقة ============ */
  { id: 'emblem', img: 'assets/safe-scene-emblem.webp', pos: '50% 42%',
    title: 'المستوى ٢ · ٤ · الشارة — مش علامة تجارية',
    beats: [
      { npc: { who: 'صاحب عيادة خاصة', line: 'دي علامة طبية يا أستاذ، كل العيادات حاطاها. بتطمن الزباين وبتجيب شغل.' },
        sit: 'يافطة هلال أحمر كبيرة على عيادة خاصة في الشارع الرئيسي. إنت بصديري الهلال واقف قدامه.',
        ask: '«استخدام بريء»… ولا بداية خطر؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أشرح بهدوء وأبلّغ الفرع', q: 2, set: { emblem: 'educate' },
            say: 'أنا مقدر نيتك، بس الهلال مش علامة طبية عامة. دي شارة حماية في الحرب، واستخدامها من غير تصريح مخالف وبيضعف حماية فرق الإسعاف الحقيقية. شيلها وحط اسم عيادتك، وأنا هبلغ الفرع يتابع معاك بالحسنى.',
            act: 'شرح هادي + بلاغ للفرع للمتابعة القانونية والإدارية',
            reply: { who: 'صاحب العيادة', line: 'مكنتش أعرف إنها بالخطورة دي… هشيلها وأعمل يافطة باسمي.' },
            cap: 'اليافطة هتتشال من غير خناقة، والفرع هيتابع. كده الشارة بتتحمي في السلم قبل الحرب.',
            coach: 'كده. تعليم وبلاغ، مش فضيحة. سوء الاستخدام في السلم بيقتل في الحرب.' },
          { x: 0.76, y: 0.55, label: 'أسيبه، «مش شغلنا»', q: 1, set: { emblem: 'ignore' },
            say: 'ربنا يوفقك يا دكتور.',
            act: 'تمشي وتسيب اليافطة مكانها',
            reply: { who: 'زميلك', line: 'بكرة كل محل هيحط هلال… والناس مش هتعرف مين الحقيقي.' },
            cap: 'يافطة واحدة بقت سابقة. كل استخدام غلط بيخفف معنى الشارة عند الناس.',
            coach: 'السكوت بيخلي الغلط ينتشر. بلاغ واحد للفرع كان كفاية.' },
          { x: 0.5, y: 0.7, label: 'أهدده وأصوره للفضح', q: 0, set: { emblem: 'shame' },
            say: 'شيل اليافطة دي دلوقتي وإلا هصورك وأنشرها وأبلغ فيك!',
            act: 'تهديد وتصوير للتشهير قدام الناس',
            reply: { who: 'صاحب العيادة', line: 'إنت بتهددني في محلي؟! يا جماعة شوفوا بتوع الهلال!' },
            cap: 'الخناقة كبرت والناس اتلمت ضدك. الشارة اتحمت؟ لأ، صورتك إنت اللي اتهزت.',
            coach: 'حماية الشارة بالتعليم والقانون، مش بالتهديد في الشارع.' }
        ] },
      { npc: { who: 'راجل من أهل البلد', line: 'أخويا تعبان قوي ولازم أوصله المستشفى. اديني صديري الهلال ألبسه عشان أعدي الكمين بسرعة… مرة واحدة بس.' },
        sit: 'طلب إنساني يوجع القلب. والصديري على كتفك.',
        ask: 'التعاطف… ولا الشارة؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أرفض الصديري وأساعد صح', q: 2,
            say: 'مش هقدر أديك الصديري، ده ممكن يعرضك ويعرض فرق الإسعاف كلها للخطر. بس هكلم الإسعاف ١٢٣ دلوقتي وأفضل معاك لحد ما يوصلوا، ونساعد أخوك بالإسعافات الأولية.',
            act: 'رفض إعارة الشارة + طلب إسعاف ومساعدة حقيقية في مكانك',
            reply: { who: 'الراجل', line: '…ماشي. كلم الإسعاف بسرعة بالله عليك.' },
            cap: 'ساعدته من غير ما تبيع الشارة. عربية الهلال دعم، والإسعاف جهة النقل الطبي.',
            coach: 'الرفض مع مساعدة حقيقية هو الإنسانية. الصديري مش بيتلبس بالإعارة أبدًا.' },
          { x: 0.76, y: 0.55, label: 'أديله الصديري «مرة واحدة»', q: 0,
            say: 'خده… بس رجعهولي على طول، دي مرة واحدة عشان أخوك.',
            act: 'تعير صديري الهلال لشخص غير مصرح له',
            reply: { who: 'زميلتك', line: 'لو عمل بيه أي حاجة، الشارة كلها هتتحاسب…' },
            cap: '«مرة واحدة» دي هي اللي بتفتح الباب: شارة في إيد غير أهلها ممكن تتستعمل في أي حاجة، وثقة الناس والكمائن فيكم هتنهار.',
            coach: 'أبدًا. إعارة الشارة سوء استخدام مهما كانت النية طيبة.' },
          { x: 0.5, y: 0.7, label: 'أخليه يمشي ورا عربيتنا', q: 1,
            say: 'امشي بعربيتك ورانا على طول، الكمين هيعديك معانا.',
            act: 'تخلي عربية خاصة تلزق في قافلتك عند الكمين',
            reply: { who: 'عسكري الكمين', line: 'العربية اللي وراكم دي تبعكم؟… وقفوها على جنب.' },
            cap: 'اللزقة في القافلة عملت اشتباه وتأخير للكل، ولسه أخوه ما وصلش المستشفى أسرع.',
            coach: 'ما تلزقش حد في هويتك. الإسعاف هو الطريق الصح.' }
        ] },
      function (F) { return {
        npc: { who: 'ظابط كمين (بعد أخبار سوء استخدام إسعاف)', line: 'سمعنا عن عربية إسعاف استُعملت في هجوم. هنفتش عربيتكم وحمولتكم كلها، حتى لو هتتأخروا.' },
        sit: F.emblem === 'educate'
          ? 'زميلك بيهمس: «ده إهانة للشارة يا قائد». وإنت فاكر يافطة العيادة اللي شلتها بالكلام.'
          : 'زميلك بيهمس: «ده إهانة للشارة يا قائد، ارفض التفتيش».',
        ask: 'الثقة اتهزت بسبب غيرك. هتستعيدها إزاي؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أتعاون وأوري الهوية والورق', q: 2,
            say: 'اتفضل يا فندم، فتش براحتك. ده كارنيه الفريق وخطاب المهمة، والحمولة مساعدات. إحنا أول ناس ضد سوء استخدام الشارة.',
            act: 'تعاون كامل مع التفتيش وإظهار الهوية والورق بهدوء',
            reply: { who: 'الظابط', line: 'تمام… كده أنا اطمنت. عدّوا، وربنا يعينكم.' },
            cap: 'التعاون رجّع الثقة في دقايق. كل تفتيش نضيف بيصلح اللي كسره سوء الاستخدام.',
            coach: 'الثقة بتتبني بالتفتيش النضيف، مش بالاحتجاج بالشارة.' },
          { x: 0.76, y: 0.55, label: 'أرفض: «الشارة تحمينا»', q: 0,
            say: 'إحنا هلال أحمر، الشارة بتحمينا ومحدش يفتشنا!',
            act: 'ترفض التفتيش مستندًا للشارة',
            reply: { who: 'الظابط', line: 'اللي بيخاف من التفتيش بيخبي حاجة. انزلوا واستنوا.' },
            cap: 'الرفض أكد الشك بدل ما ينفيه. الوقفة طولت والثقة اتكسرت أكتر.',
            coach: 'الشارة مش حصانة من التفتيش. الرفض بيغذي الشك.' },
          { x: 0.5, y: 0.7, label: 'أجادل وأهدد بشكوى', q: 1,
            say: 'هقدم شكوى رسمية في التأخير ده، المساعدات هتبوظ!',
            act: 'جدال وتهديد بشكوى أثناء الوقفة',
            reply: { who: 'الظابط', line: 'قدم شكواك براحتك… بعد التفتيش.' },
            cap: 'التفتيش حصل برضه، بس بعد جدال سخن العلاقة. الشكوى مكانها إدارة الفرع مش الطريق.',
            coach: 'اتعاون هنا، واشتكي لإدارة الفرع لو فيه ظلم. مش على الطريق.' }
        ] }; }
    ],
    principle: 'الشارة حماية مش علامة تجارية ولا إعارة: سوء استخدامها ثلاثي — غدر (انتحال الحماية للقتل)، تقليد، واغتصاب (استخدام غير مصرح). حمايتها في السلم بالتعليم والبلاغ هي اللي بتحفظ قيمتها في الحرب، والثقة بعد سوء استخدام غيرك بتترجع بالتعاون والشفافية.',
    real: 'في الحقيقة: في أبريل ٢٠١١ قرب قندهار بأفغانستان، عربية إسعاف استُعملت في هجوم انتحاري على مركز تدريب شرطة — ١٢ اتقتلوا وآخرين اتصابوا، واللجنة الدولية أدانت ده كغدر بيهدد فرق الإسعاف الحقيقية وبيهدم الوصول للمرضى. عشان كده كل يافطة غلط وكل صديري مُعار بيكلف أرواح بعدين.',
    source: 'ICRC, Ambulance and Pre-Hospital Services in Risk Situations (2013) + elearning.icrc.org (Kandahar) · اتفاقية جنيف الأولى، المادة ٥٤ (منع سوء استخدام الشارة) — ihl-databases.icrc.org · ICRC, Emblems of Humanity (2024). مشهد البلد تكييف تدريبي.' },

  /* ============ ٥ · جسم غريب — ما تلمسش ============ */
  { id: 'uxo', img: 'assets/safe-scene-uxo.webp', pos: '50% 45%',
    title: 'المستوى ٢ · ٥ · جسم غريب في الوادي',
    beats: [
      { npc: { who: 'ولد صغير (بيجري عليك)', line: 'يا أستاذ! لقيت حاجة صفرا بتلمع في الوادي، تعال شوفها!' },
        sit: 'بعد سيل، الفريق بيوزع في قرية على طرف وادي. العيال بيلعبوا حوالين مجرى المية اللي نشف.',
        ask: 'أول ثانية بتفرق',
        opts: [
          { x: 0.24, y: 0.4, label: 'أوقف الكل وأبعّد العيال', q: 2, set: { cordon: true },
            say: 'قف مكانك يا بطل، ما تقربش منها تاني. يا جماعة، محدش يقرب من الوادي… إنت فين شفتها بالظبط؟ اوصف لي من هنا.',
            act: 'توقف الجميع، تبعد الأطفال، وتاخد الوصف والمكان من مسافة آمنة',
            reply: { who: 'الولد', line: 'هناك عند الصخرة الكبيرة… كنت هاخدها ألعب بيها.' },
            cap: 'العيال بعدت، ومحدش لمس حاجة. الوصف والمكان معاك من غير ما تقرب خطوة.',
            coach: 'كده. ما تلمسش، بعّد الناس، واوصف من بعيد. الشكل اللامع هو الفخ.' },
          { x: 0.76, y: 0.55, label: 'أروح أصورها من قريب', q: 0, set: { cordon: false },
            say: 'استنى هنا… هروح أصورها من قريب عشان نعرف دي إيه.',
            act: 'تقرب من الجسم الغريب للتصوير والتعرف عليه',
            reply: { who: 'زميلتك', line: 'ارجع! إنت مش خبير متفجرات، الصورة مش هتحميك!' },
            cap: 'قربت من جسم مجهول عشان صورة. أجسام كتير بتتفجر باللمس أو الحركة، ومفيش صورة تستاهل.',
            coach: 'التعرف على الجسم مش شغلتك. البعد والبلاغ شغلتك.' },
          { x: 0.5, y: 0.7, label: 'أعلّم مكانه بحجارة جنبه', q: 1, set: { cordon: false },
            say: 'هحط حجارة حوالينه عشان محدش يدوس عليه.',
            act: 'تمشي لحد الجسم وتحط علامات جنبه',
            reply: { who: 'راجل من القرية', line: 'يا أستاذ إنت واقف جنبه أهو… ارجع ورا!' },
            cap: 'النية كويسة والمسافة غلط: التعليم بيتم من بعيد لو اتدربت عليه، مش جنب الجسم.',
            coach: 'علّم من مسافة آمنة أو ما تعلمش. البلاغ أهم من العلامة.' }
        ] },
      function (F) { return {
        npc: { who: 'راجل بيجمع خردة', line: 'دي حتة حديد خردة يا أستاذ، هاخدها أبيعها بالكيلو. سيبوني أتصرف.' },
        sit: F.cordon
          ? 'الناس واقفة بعيد زي ما طلبت، بس الراجل مصمم يقرب. ده أكل عيشه.'
          : 'الناس بدأت تتلم حوالين الوادي، والراجل بيقرب من الجسم.',
        ask: 'أكل عيشه… ولا حياته؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أقنعه وأبلّغ الجهات المختصة', q: 2, set: { reported: true },
            say: 'يا حاج، دي ممكن تكون ذخيرة ما انفجرتش، لمسها ممكن يقتلك ويقتل اللي حواليك. أنا بلغت مدير الفرع والجهات المختصة تيجي تتعامل معاها، وإحنا هنفضل بعيد لحد ما يوصلوا.',
            act: 'إقناع بالكلام، إبعاد الناس، وبلاغ للجهات المختصة ومدير الفرع',
            reply: { who: 'الراجل', line: '…ربنا يستر. خلاص، مش هقرب. بس بلغوهم بسرعة.' },
            cap: 'الراجل رجع، والناس فضلت بعيد، والبلاغ وصل للي شغلتهم يتعاملوا مع الجسم.',
            coach: 'إقناع وبلاغ وحاجز بشري من بعيد. ده دورك بالظبط.' },
          { x: 0.76, y: 0.55, label: 'أشتريها منه عشان ما يلمسهاش', q: 1, set: { reported: false },
            say: 'خد تمنها مني وسيبها مكانها.',
            act: 'تدفع للراجل تمن الجسم الغريب',
            reply: { who: 'ولد من القرية', line: 'يعني اللي يلاقي حاجة زي دي ياخد فلوس؟' },
            cap: 'النهاردة اشتريتها، وبكرة العيال هيدوروا على غيرها عشان الفلوس. عملت سوق للخطر.',
            coach: 'الشراء بيصنع صيادين أجسام غريبة. البلاغ والتحذير بس.' },
          { x: 0.5, y: 0.7, label: 'أسيبه، «هو حر»', q: 0, set: { reported: false },
            say: 'براحتك يا حاج، إنت أدرى.',
            act: 'تسيب الراجل يقرب ويلمس الجسم',
            reply: { who: 'زميلك', line: 'إنت شايفه بيقرب وساكت؟! ده ممكن ينفجر فينا كلنا!' },
            cap: 'سكوتك سمح بالاقتراب. الجسم الغريب ما بيفرقش بين اللي لمسه واللي واقف جنبه.',
            coach: 'ما تسكتش. حذّر، بعّد، بلّغ — حتى لو زعل منك.' }
        ] }; },
      { npc: { who: 'زميلك', line: 'الجهات المختصة في الطريق. نستنى هنا ولا نكمل شغلنا على الطرف التاني من الوادي؟' },
        sit: 'الأرض حوالين الجسم مش معروفة: حجارة مرصوصة على جنب، وتربة مقلوبة، وبيت مهجور مفتوح الباب.',
        ask: 'نقطة تحكم قبل أي حركة',
        opts: [
          { x: 0.24, y: 0.4, label: 'نقطة تحكم وفحص بصري من بعيد', q: 2, set: { cp: true },
            say: 'هنقف هنا نقطة تحكم بعيد عن الجسم، ونفحص بصريًا من مكاننا: أرض مقلوبة وحجارة علامات وبيت مهجور — المنطقة دي مشبوهة كلها. نمشي أزواج، واحد يشتغل وواحد عينه على الأرض حوالينا، والعربية تفضل على الطريق المعروف ما تنزلش عنه، واتصالنا وسيلتين: موبايل ولاسلكي.',
            act: 'نقطة تحكم على مسافة آمنة، فحص بصري، عمل في أزواج مع مراقب، العربية على سطح الطريق، وسيلتا اتصال',
            reply: { who: 'زميلك', line: 'تمام، أنا المراقب. ومحدش هيدخل البيت المهجور ولا يقرب من العلامات.' },
            cap: 'العلامات اتقرت من بعيد: تربة مقلوبة وحجارة مرصوصة ومكان مهجور. الشغل كمل من نقطة آمنة، والانسحاب لو لزم هيكون من نفس الطريق اللي جيتوا منه.',
            coach: 'نقطة تحكم، عين مراقب، وعربية على الطريق المعروف. كده بتشتغل في منطقة مشبوهة من غير ما تدخلها.' },
          { x: 0.76, y: 0.55, label: 'ندخل البيت المهجور نشوف فيه إيه', q: 0, set: { cp: false },
            say: 'البيت ده مفتوح… هدخل أبص بسرعة يمكن فيه حد محتاج مساعدة.',
            act: 'تدخل مبنى مهجورًا في منطقة مشبوهة من غير تصريح ولا فحص',
            reply: { who: 'زميلتك', line: 'قف! الباب المفتوح في مكان مهجور ممكن يكون شرك خادع… ما تفتحش وما تدخلش!' },
            cap: 'المباني المهجورة من أخطر الأماكن: ذخائر تحت الأنقاض وشراك على الأبواب. الدخول بس بتصريح الجهات المختصة وبعد فحصها، مش بفضول متطوع.',
            coach: 'بيت مهجور في منطقة مشبوهة = ما تدخلش. بلّغ وخلي المختصين يفحصوا.' },
          { x: 0.5, y: 0.7, label: 'نكمل شغل عادي، الخطر عند الجسم بس', q: 1, set: { cp: false },
            say: 'إحنا بعيد عن الجسم خلاص، نكمل شغلنا عادي.',
            act: 'تكمل العمل من غير نقطة تحكم ولا مراقب ولا فحص للعلامات',
            reply: { who: 'زميلك', line: 'طب والحجارة المرصوصة والأرض المقلوبة دي؟ دي علامات تحذير يا قائد.' },
            cap: 'الجسم اللي شفته مش بالضرورة الوحيد. العلامات حوالينك بتقول إن المنطقة كلها مشبوهة، والشغل العادي فيها مخاطرة.',
            coach: 'شفت جسم واحد؟ افترض فيه غيره. اقرأ العلامات قبل ما تتحرك.' }
        ] },
      function (F) { return {
        npc: { who: 'مدير الفرع (تليفون)', line: 'المطر كشف أجسام تانية على طريق التوزيع لبكرة. الطريق ده شغال ولا لأ يا قائد؟' },
        sit: F.reported
          ? 'بلاغك الأول وصل والجهات جاية. بس طريق بكرة بقى مشكوك فيه، والناس مستنية التوزيع.'
          : 'مفيش بلاغ رسمي لسه، وطريق بكرة مشكوك فيه، والناس مستنية التوزيع.',
        ask: 'تأخير المساعدات… ولا مخاطرة بالطريق؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أوقف الطريق وأحوّل وأحذّر', q: 2, abort: true,
            say: 'الطريق ده واقف لحد ما الجهات المختصة تطهره. هنحول على الطريق العالي المعروف، ونحذر أهل القرية والعيال ما يقربوش من الوادي.',
            act: 'إيقاف الطريق المشكوك، تحويل لمسار معروف آمن، وتحذير المجتمع',
            reply: { who: 'الشيخ', line: 'هنبلغ العيال في المدرسة والجامع… محدش يقرب من الوادي.' },
            cap: 'التوزيع اتأخر ساعات ووصل بأمان، والتحذير وصل للعيال قبل الفضول.',
            coach: 'الطريق المشكوك واقف. التأخير الآمن أحسن من جنازة.' },
          { x: 0.76, y: 0.55, label: 'نمشي «بحذر» على نفس الطريق', q: 0,
            say: 'هنمشي على مهلنا وبعنينا على الأرض… هنشوف أي حاجة قبل ما ندوسها.',
            act: 'تستخدم طريقًا مشكوكًا فيه بحذر',
            reply: { who: 'السواق', line: 'الأجسام دي بتتدفن في الرمل يا قائد… مش هنشوفها!' },
            cap: '«بحذر» ما بيحميش من جسم مدفون. العربية والفريق بقوا على طريق ممكن ينفجر تحت أي عجلة.',
            coach: 'مفيش مشي بحذر فوق ذخيرة. طريق تاني أو وقوف.' },
          { x: 0.5, y: 0.7, label: 'أبعت متطوع يكشف الطريق', q: 1,
            say: 'إنت امشي قدامنا على رجلك واكشف الطريق، وإحنا وراك بالعربية.',
            act: 'تبعت متطوع واحد قدام القافلة على الطريق المشكوك',
            reply: { who: 'المتطوع', line: 'يعني أنا اللي هدوس عليها الأول؟…' },
            cap: 'حولت الخطر من الفريق لشخص واحد. الكشف عن الأجسام الغريبة شغل جهات مختصة بمعدات، مش متطوع برجليه.',
            coach: 'ما تبعتش حد يكشف بجسمه. أبدًا.' }
        ] }; }
    ],
    principle: 'قاعدة الأجسام الغريبة: اتعرف من بعيد، ما تلمسش وما تقربش، وقّف الشغل، بعّد الناس والعيال، وبلّغ الجهات المختصة بوصف ورسم للطريق من مسافة آمنة، وانسحب من نفس طريقك. مخلفات الحرب (ERW) نوعين: ذخائر غير منفجرة (UXO) اتستخدمت وما انفجرتش، ومتروكة (AXO) ما اتستخدمتش واتسابت — أشكال وألوان ومواد ومقاسات مختلفة، والصدأ والتراب بيخفوها، واللون الزاهي مش معناه آمن. علامات تحذير: أرض مقلوبة، حجارة مرصوصة، حاجة في غير مكانها، أماكن مهجورة ونمو زائد، بقايا حيوانات، طرق مقطوعة بالركام. الشظايا بتطير أبعد من موجة الانفجار، فالمسافة والساتر الصلب بيحموا. ودي معلومات تعرف وتجنب، مش خبرة ذخيرة.',
    real: 'في الحقيقة: سيروان، ١٦ سنة من سيدكان بشمال العراق، لمس جسم صغير أصفر بيلمع وهو بيرعى الغنم في مكان يعرفه — انفجر وخسر دراعه. وفي الرحبة قرب النجف في يناير ٢٠١٩، مطر غزير كشف ذخائر عنقودية قديمة وقتل وجرح مدنيين بينهم أطفال، فاللجنة والدفاع المدني حطوا علامات تحذير. وحسب أرقام «مرصد الألغام ٢٠٢٥» اللي نقلتها اللجنة: ٦٬٢٧٩ قتيل ومصاب بالألغام ومخلفات الحرب في ٢٠٢٤، حوالي ٤٦٪ منهم أطفال.',
    source: 'ICRC: Measured in decades / Buried Wars (Iraq) · ir.icrc.org: Najaf warning signs (Jan 2019) · ICRC ERW explainer — icrc.org. مفيش أرقام ICRC عن تلوث جنوب سيناء؛ مشهد الوادي تدريب خيالي مبني على أنماط العراق وسوريا الموثقة.' },

  /* ============ ٦ · قرية مقطوعة — الوصول والتفاوض ============ */
  { id: 'access', img: 'assets/safe-scene-flood.webp', pos: '50% 50%',
    title: 'المستوى ٢ · ٦ · قرية مقطوعة — مين يعدي ومين يستنى؟',
    beats: [
      { npc: { who: 'راجل واقف على مدخل القرية المقطوعة', line: 'نص الحمولة تنزل هنا الأول، وبعدين تعدوا بالباقي للقرية اللي جوه.' },
        sit: 'سيل قطع الطريق، وقرية جوه من غير أكل ودواء من أيام. الحمولة محسوبة على احتياج القرية المقطوعة بالكشف.',
        ask: 'شرط المرور… تقبل ولا تتفاوض؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'أتفاوض: التوزيع بالاحتياج', q: 2, set: { deal: 'needs' },
            say: 'الحمولة دي محسوبة بكشف احتياج القرية المقطوعة، ومش هقدر أقسمها على الطريق. لو عندكم احتياج هنا سجلوه مع الجمعية وإدارة الفرع هتراجعه بنفس المعيار، وأنا هبلغهم دلوقتي قدامك.',
            act: 'تفاوض هادي: توزيع بالاحتياج وعدم تحيز، وتسجيل احتياجهم بنفس المعيار',
            reply: { who: 'الراجل', line: '…سجل اسامينا عندك، وعدي. بس ما تنسوناش.' },
            cap: 'عديتوا من غير ما تبيعوا نص الحمولة، واحتياجه اتسجل بنفس معيار الكل.',
            coach: 'عدم التحيز مش عناد. معيار واحد للكل، وباب مفتوح لاحتياج حقيقي.' },
          { x: 0.76, y: 0.55, label: 'أقبل النص عشان أعدي بسرعة', q: 0, set: { deal: 'split' },
            say: 'ماشي، نزلوا نص الكراتين هنا وعدونا بسرعة.',
            act: 'تقسم الحمولة على الطريق مقابل المرور',
            reply: { who: 'زميلتك', line: 'القرية اللي جوه هتاخد نص احتياجها بس… والمرة الجاية الشرط هيبقى أكبر.' },
            cap: 'عديتوا النهاردة، بس علمتوا كل نقطة على الطريق إن الحمولة بتتقسم بالضغط.',
            coach: 'المرور المشترى بنص الحمولة بيغلي تمن كل مرور بعد كده.' },
          { x: 0.5, y: 0.7, label: 'أرجع فورًا من غير تفاوض', q: 1, set: { deal: 'back' },
            say: 'لف بينا وارجع، مش هنتفاوض مع حد.',
            act: 'ترجع بالحمولة من غير تفاوض ولا بلاغ تفصيلي',
            reply: { who: 'السواق', line: 'والقرية اللي جوه؟ دول من غير دواء من أيام…' },
            cap: 'الفريق آمن، بس القرية فضلت مقطوعة، ومدير الفرع ما عندوش صورة يتصرف بيها.',
            coach: 'الرجوع الآمن صح لما الخطر حقيقي. بس التفاوض والبلاغ قبل الرجوع بيفتحوا باب.' }
        ] },
      { npc: { who: 'أهل القرية (تليفون)', line: 'في راجل وقع ومش بيتنفس، وست بتولد. إنتوا فين؟!' },
        sit: 'الطريق لسه مقطوع جزئيًا، والإسعاف جاي من الطريق العالي. عربيتكم بيك أب دعم، مش إسعاف.',
        ask: 'ضغط الحياة والموت على التليفون',
        opts: [
          { x: 0.24, y: 0.4, label: 'أوجه إنعاش فوري وأنسق الإسعاف', q: 2,
            say: 'اسمعني كويس: ابدأوا ضغطات صدر دلوقتي وما توقفوش لحد ما الإسعاف يوصل، ده إنعاش فوري. والست خلي ستات معاها وغطوها، والمتطوعة معانا جاية لها. أنا مكلم الإسعاف ١٢٣ وبنسق وصوله من الطريق العالي.',
            act: 'توجيه إنعاش فوري بالتليفون، ستات مع الست، وتنسيق إسعاف ومتطوعة',
            reply: { who: 'أهل القرية', line: 'بدأنا الضغطات… كملي معانا على التليفون!' },
            cap: 'الإنعاش شغال من أول دقيقة، والإسعاف في الطريق، وكرامة الست محفوظة. إحنا ما بنكتبش حد «ميؤوس».',
            coach: 'إنعاش فوري وما نوقفش لحد الإسعاف. وعربيتنا دعم، مش بديل إسعاف.' },
          { x: 0.76, y: 0.55, label: 'أندفع بالبيك أب في المية', q: 0,
            say: 'هنعدي بالعربية في المية ونحملهم عندنا بسرعة!',
            act: 'تندفع بعربية الدعم في طريق مقطوع بالسيل لتحميل مصابين',
            reply: { who: 'السواق', line: 'المية شديدة يا قائد، العربية هتتزحلق بينا!' },
            cap: 'كنت هتصنع مصابين جداد فوق المصابين. البيك أب مش إسعاف، والسيل مش طريق.',
            coach: 'الاندفاع مش إنقاذ. نسق الإسعاف ووجه من مكانك الآمن.' },
          { x: 0.5, y: 0.7, label: 'أستنى من غير ما أعمل حاجة', q: 1,
            say: 'استنوا الإسعاف، إحنا مش هنقدر نعمل حاجة من هنا.',
            act: 'تنتظر من غير توجيه ولا تنسيق',
            reply: { who: 'أهل القرية', line: 'يعني نسيبه كده؟! قولنا نعمل إيه!' },
            cap: 'دقايق ضاعت من غير ضغطات. التوجيه بالتليفون كان في إيدك ومكلفش حاجة.',
            coach: 'حتى وانت بعيد، صوتك ممكن يبدأ الإنعاش. ما تسكتش.' }
        ] },
      function (F) { return {
        npc: { who: 'مدير الفرع (تليفون)', line: 'في نافذة عبور قصيرة للدواء والحالات الحرجة بس. الحمولة الكاملة تستنى لبكرة. تختار إيه؟' },
        sit: F.deal === 'split'
          ? 'الحمولة أصلًا بقت نصها. النافذة القصيرة دي آخر فرصة النهاردة.'
          : 'قرار صعب بجد: دواء النهاردة لناس حرجة، ولا حمولة كاملة بكرة للكل؟',
        ask: 'مفيش اختيار مريح هنا',
        opts: [
          { x: 0.24, y: 0.4, label: 'أعدي بالدواء والحالات الحرجة', q: 2,
            say: 'هنعدي بالدواء والحالات الحرجة في النافذة دي، والحمولة الكاملة بكرة بموعد معلن للناس. بلغوا القرية بالموعد عشان محدش يستنى على الفاضي.',
            act: 'أولوية لإنقاذ الحياة دلوقتي + موعد معلن للحمولة الكاملة',
            reply: { who: 'مدير الفرع', line: 'تمام. النافذة مفتوحة، اتحركوا وبلغونا عند الوصول.' },
            cap: 'الدواء وصل للي حياتهم على المحك، والناس عارفة موعد الباقي. أولوية الحياة أولًا.',
            coach: 'لما الاختيار صعب، الحياة قبل الكمية. واعلن الموعد عشان الثقة ما تموتش.' },
          { x: 0.76, y: 0.55, label: 'أستنى الحمولة الكاملة بكرة', q: 1,
            say: 'نستنى لبكرة ونعدي بالحمولة كاملة مرة واحدة، أعدل للكل.',
            act: 'تأجيل كل حاجة لبكرة باسم العدالة',
            reply: { who: 'زميلتك', line: 'الحالات الحرجة مش هتستنى لبكرة يا قائد…' },
            cap: 'العدالة في الكمية كلفت وقت ناس حياتهم بتتعد بالساعات.',
            coach: 'عدم التحيز معناه الاحتياج الأشد الأول، مش الكل يستنى زي بعض.' },
          { x: 0.5, y: 0.7, label: 'أحاول أعدي بالحمولة كلها دلوقتي', q: 0,
            say: 'هنحمل كل حاجة ونحاول نعدي في النافذة، يمكن تظبط.',
            act: 'تخاطر بالحمولة والفريق في نافذة عبور ضيقة',
            reply: { who: 'السواق', line: 'النافذة بتقفل والمية بتعلى… إحنا في النص!' },
            cap: 'خاطرت بالفريق والحمولة كلها عشان ما تختارش. الاختيار الصعب كان لازم يتاخد.',
            coach: 'رفض الاختيار هو أسوأ اختيار. قرر بالأولوية واتحرك.' }
        ] }; }
    ],
    principle: 'الوصول الإنساني: المساعدات بتتوزع بالاحتياج وعدم التحيز، مش بثمن مرور. التفاوض والبلاغ بيفتحوا أبواب، والأولوية للحياة لما النافذة ضيقة، والإنعاش الفوري ما بيقفش لحد الإسعاف.',
    real: 'في الحقيقة: في يناير ٢٠١٦، قافلة مشتركة للجنة الدولية والهلال الأحمر السوري والأمم المتحدة وصلت مضايا المحاصرة (حوالي ٤٢ ألف شخص) بـ٤٩ عربية في ١١ يناير، وبعدها ٤٤ عربية لمضايا و١٧ للفوعة وكفريا في ١٤ يناير — مدن محاصرة من أطراف مختلفة، والمساعدات اتزامنت عشان ما تبقاش رهينة مساومة. اللجنة وقتها قالت إن أكتر من ٤٠٠ ألف سوري كانوا في مناطق محاصرة. القانون: أطراف النزاع لازم تسمح وتسهل مرور المساعدات الإنسانية بسرعة ومن غير عرقة، مع حقها في الرقابة — وتجويع المدنيين كأسلوب حرب محظور.',
    source: 'ICRC: Madaya/Foua/Kefraya releases (Jan 2016) · ICRC, Humanitarian access: What the law says — icrc.org. مشهد القرية المقطوعة تكييف تدريبي لجنوب سيناء، مش حصار موثق.' },
  /* ============ ٧ · قبل التحرك — إحاطة ومعلومات وقصف مفاجئ ============ */
  { id: 'briefing', img: 'assets/safe-scene-briefing.webp', pos: '50% 45%',
    title: 'المستوى ٣ · ٧ · قبل التحرك — الإحاطة والمعلومات',
    beats: [
      { npc: { who: 'متطوع جديد', line: 'العربية جاهزة يا قائد، يلا بينا… الإحاطة دي هتأخرنا على الناس.' },
        sit: 'مهمة في منطقة جديدة عليكم. الفريق مستعجل، وإنت قائد المهمة.',
        ask: 'تتحرك بسرعة… ولا تحضّر صح؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'إحاطة كاملة قبل التحرك', q: 2, set: { briefed: true },
            say: 'قبل ما نتحرك: ده الطريق والبديل، دي نقطة التجمع لو اتفرقنا، اتصالنا موبايل ولاسلكي ومواعيد بلاغ، مين القائد ومين المراقب، وإيه حدود الإلغاء اللي لو حصلت نرجع فورًا. واللي مش فاهم يسأل دلوقتي مش في الميدان.',
            act: 'إحاطة مهمة: طريق وبديل، نقطة تجمع، وسيلتا اتصال، أدوار، وحدود إلغاء متفق عليها',
            reply: { who: 'المتطوع', line: 'تمام… كده كل واحد عارف هيعمل إيه لو حصل حاجة.' },
            cap: 'خمس دقايق إحاطة وفروا لخبطة ساعة في الميدان. كل واحد عارف دوره ونقطة تجمعه وحد الرجوع.',
            coach: 'الإحاطة مش تأخير. دي اللي بتخلي الفريق يتصرف صح لما الوقت يضيق.' },
          { x: 0.76, y: 0.55, label: 'نتحرك ونتكلم في الطريق', q: 1, set: { briefed: false },
            say: 'يلا بينا، وهنرتب كل حاجة وإحنا ماشيين.',
            act: 'تتحرك من غير إحاطة وتعتمد على الكلام في الطريق',
            reply: { who: 'السواق', line: 'طب لو الطريق ده مقفول، البديل إيه؟… محدش رد.' },
            cap: 'وصلتوا، بس كل سؤال في الميدان بقى نقاش. التحضير الناقص بيبان أول ما الخطة تتغير.',
            coach: 'اللي ما اتقالش قبل التحرك هيتخانق عليه وقت الخطر.' },
          { x: 0.5, y: 0.7, label: 'أبعت الفريق وألحقهم', q: 0, set: { briefed: false },
            say: 'اتحركوا إنتوا وأنا هحصلكم بعد ما أخلص ورق هنا.',
            act: 'تبعت الفريق لمنطقة جديدة من غير قائد ولا إحاطة',
            reply: { who: 'زميلتك (تليفون)', line: 'إحنا وصلنا ومش عارفين نكلم مين ولا نستنى فين!' },
            cap: 'فريق من غير قائد ولا خطة في منطقة جديدة: أول مفاجأة هتفرقهم ومحدش عارف نقطة التجمع.',
            coach: 'القائد ما بيبعتش فريقه للمجهول. إحاطة وقيادة، أو ما فيش تحرك.' }
        ] },
      function (F) { return {
        npc: { who: 'متطوع (بيوريك موبايله)', line: 'شوف البوست ده: بيقولوا إن الهلال بيوزع على ناس وناس لأ، والناس بتشتم في التعليقات. أرد عليهم وأصور التوزيع لايف أثبت العكس؟' },
        sit: F.briefed ? 'إحاطتك الصبح شملت: ما ننشرش من الميدان. بس البوست بيكبر.' : 'البوست بينتشر، والفريق متوتر من كلام الناس.',
        ask: 'معلومة غلط بتنتشر… ردك؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'ما نردش من الميدان ونبلّغ الفرع', q: 2, set: { info: 'reported' },
            say: 'ما حدش يرد ولا يصور من هنا. صوّر البوست وابعت الرابط لمدير الفرع، وهو يرد رسميًا بالحقائق. وإحنا نكمل شغلنا بهدوء قدام الناس، ده أقوى رد.',
            act: 'لا رد فردي ولا تصوير ميداني، توثيق الرابط وبلاغ لمدير الفرع للرد الرسمي',
            reply: { who: 'المتطوع', line: 'تمام، بعت الرابط. نكمل التوزيع.' },
            cap: 'المعلومة المضللة اتوثقت ووصلت للي يقدر يرد رسميًا، ومفيش صورة ميدانية كشفت مكان الفريق أو وشوش الناس.',
            coach: 'التضليل بيتحارب ببلاغ ورد رسمي، مش بخناقة تعليقات من حسابك الشخصي.' },
          { x: 0.76, y: 0.55, label: 'أرد بنفسي وأهاجم اللي نشر', q: 0, set: { info: 'fight' },
            say: 'هخش أرد عليهم واحد واحد وأفضح اللي كاتب البوست.',
            act: 'تدخل في جدال علني من حسابك الشخصي',
            reply: { who: 'زميلك', line: 'التعليقات ولعت أكتر، واسمك وصورتك بقوا في كل حتة…' },
            cap: 'الجدال كبر الانتشار وحطك إنت شخصيًا في الوش. خطاب الكراهية بيغذي نفسه بالردود الغاضبة.',
            coach: 'ما تبقاش وقود. وثّق وبلّغ وخلي الرد مؤسسي وهادي.' },
          { x: 0.5, y: 0.7, label: 'نتجاهل البوست خالص', q: 1, set: { info: 'ignored' },
            say: 'سيبك منهم، كلام فاضي وهيعدي.',
            act: 'تتجاهل المعلومة المضللة من غير توثيق ولا بلاغ',
            reply: { who: 'مسؤول الجمعية', line: 'الناس في القرية سمعت الكلام وبدأت تسأل… إنتوا ليه ساكتين؟' },
            cap: 'السكوت ساب المعلومة الغلط تبقى هي الحقيقة عند الناس، وقبول الفريق في المنطقة بيتهز.',
            coach: 'التجاهل مش حياد. وثّق وبلّغ، والفرع يصحح بالحقائق.' }
        ] }; },
      { npc: { who: 'زميلك (بيصرخ)', line: 'صوت انفجارات قريب! دي قذائف ولا إيه؟!' },
        sit: 'إنتوا في مكان مفتوح، ومبنى خرساني على بعد خطوات، وشبابيك زجاج حوالينكم.',
        ask: 'ثواني… جسمك يروح فين؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'انبطح وازحف لساتر صلب', q: 2,
            say: 'انبطحوا على الأرض! ازحفوا ورا السور الخرساني، بعيد عن الشبابيك، وغطوا راسكم وودانكم. محدش يقف يصور!',
            act: 'انبطاح فوري، زحف لخلف ساتر صلب، بعيد عن الزجاج، حماية الرأس والأذنين',
            reply: { who: 'زميلك', line: 'تمام… إحنا ورا السور. الصوت بيبعد.' },
            cap: 'الانبطاح والساتر الصلب قللوا خطر الشظايا اللي بتطير أبعد من موجة الانفجار. وبعد الهدوء: عدّ الفريق وبلّغ قبل أي حركة.',
            coach: 'انبطح، ساتر صلب، بعيد عن الزجاج. وبعدها عدّ وبلاغ، مش جري.' },
          { x: 0.76, y: 0.55, label: 'أجري للعربية وأتحرك', q: 0,
            say: 'اجروا على العربية، هنطلع من هنا بسرعة!',
            act: 'تجري في مكان مفتوح أثناء القصف نحو العربية',
            reply: { who: 'السواق', line: 'الشظايا حوالينا يا قائد! الجري في المفتوح خطر!' },
            cap: 'الجري واقف في مكان مفتوح وقت القصف بيعرضك للشظايا. العربية مش ساتر، والتحرك العشوائي ممكن يدخلك في الخطر.',
            coach: 'وقت القصف: انبطح الأول. الحركة بعد ما الصوت يهدى وبخطة.' },
          { x: 0.5, y: 0.7, label: 'أقف أصور عشان أوثق', q: 1,
            say: 'استنوا، هصور اللي بيحصل عشان نوثقه.',
            act: 'تقف في مكان مكشوف للتصوير',
            reply: { who: 'زميلتك', line: 'انزل على الأرض! التوثيق مش وانت واقف هدف!' },
            cap: 'التوثيق مهم، بس من ورا ساتر وبعد سلامتك. الوقوف للتصوير ثواني ممكن تكلف حياتك.',
            coach: 'سلامتك قبل الصورة. وثّق من ساتر أو ما توثقش.' }
        ] }
    ],
    principle: 'أركان الوصول الآمن السبعة: القبول، المعلومات، التعريف، القواعد، إجراءات الحماية، الاتصالات، والسلوك الشخصي. قبل التحرك: إحاطة كاملة (طريق وبديل، نقطة تجمع، وسيلتا اتصال، أدوار، حدود إلغاء). المعلومة المضللة وخطاب الكراهية: وثّق وبلّغ وخلي الرد رسمي، وما تنشرش من الميدان. وقت القصف: انبطح، ازحف لساتر صلب بعيد عن الزجاج، غطي راسك، وبعد الهدوء عدّ الفريق وبلّغ.',
    real: 'في الحقيقة: اللجنة الدولية بتحذر إن المعلومات المضللة وخطاب الكراهية بيهددوا سلامة فرق الإغاثة وقبولها عند المجتمعات، وإن التضليل ممكن يوقف وصول المساعدات. وسلوك الاحتماء وقت القصف (انبطاح وساتر صلب وبعد عن الزجاج) من إرشادات السلامة الأساسية في مواد اللجنة التدريبية اللي وصلتنا شرائحها.',
    source: 'شرائح تدريب ICRC (الوصول الآمن + مخلفات الحرب، ٩٠ شريحة أرسلها محمد) — ICRC-SLIDES-TRANSCRIPT.md · إطار الوصول الآمن ICRC. المشهد تدريب خيالي على مبادئ موثقة.' },

  /* ============ ٨ · قافلة المساعدات — تمرين غزة الشامل ============ */
  { id: 'gaza-convoy', img: 'assets/safe-scene-gaza-convoy.webp', pos: '50% 45%',
    title: 'المستوى ٣ · ٨ · قافلة المساعدات — قبل وخلال وبعد',
    beats: [
      { npc: { who: 'مدير الفرع (اجتماع تحضير)', line: 'شحنات مساعدات لغزة من كرم أبو سالم: سبع شاحنات يوميًا، تلات أيام أسبوعيًا. مخاطر مرصودة: قصف، مخلفات حربية، عصابات سرقة، نازحين بيوقفوا الشاحنات، طرق مسدودة. خطتك؟' },
        sit: 'إنت قائد فريق الإعداد. الاحتياجات حرجة، خاصة الأطفال والمصابين، والضغط للتحرك بسرعة كبير.',
        ask: 'خطة عملياتية… ولا تحرك وخلاص؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'خطة قبل/خلال/بعد وبدائل', q: 2, set: { plan: 'full' },
            say: 'قبل: تقييم مخاطر لكل طريق وإجراءات تخفيف، تنسيق وتصاريح، فحص شاحنات ومعدات وقوائم حمولة. خلال: مكونات فريق واضحة، قنوات اتصال ومواعيد بلاغ، خطط بديلة لو طريق اتسد أو حشد وقفنا، وحدود إلغاء. بعد: تقييم ودروس مستفادة بعد كل مهمة. ومن غير الخطة دي ما فيش تحرك.',
            act: 'خطة عملياتية كاملة: تقييم مخاطر وتخفيف، بدائل، اتصالات، فحص معدات، حدود إلغاء، ودروس مستفادة',
            reply: { who: 'مدير الفرع', line: 'دي خطة تتقدم. نراجعها مع التنسيق ونبدأ التنفيذ.' },
            cap: 'المخاطر اتسمت قبل ما تقابلوها، وكل سيناريو له بديل وحد إلغاء. ده الفرق بين مهمة ومغامرة.',
            coach: 'قبل وخلال وبعد، وبديل لكل خطر مرصود. كده بتتبني القوافل الآمنة.' },
          { x: 0.76, y: 0.55, label: 'نتحرك، الاحتياج ما يستناش', q: 0, set: { plan: 'none' },
            say: 'الناس بتموت من الجوع، هنحمل ونتحرك واللي يحصل يحصل.',
            act: 'تحرك فوري من غير خطة ولا بدائل ولا حدود إلغاء',
            reply: { who: 'زميلك', line: 'طب لو الطريق مسدود أو الشاحنات اتوقفت… هنعمل إيه؟ محدش عارف.' },
            cap: 'النية نبيلة والخطة غايبة: أول طريق مسدود أو حشد هيحول القافلة لفوضى، والمساعدات مش هتوصل أصلًا.',
            coach: 'الاستعجال من غير خطة بيأخر المساعدات مش بيوصلها.' },
          { x: 0.5, y: 0.7, label: 'نطلب مرافقة مسلحة تحمينا', q: 1, set: { plan: 'escort' },
            say: 'نطلب مرافقة مسلحة مع الشاحنات عشان العصابات ما تقربش.',
            act: 'الاعتماد على مرافقة مسلحة بدل القبول والتنسيق',
            reply: { who: 'مدير الفرع', line: 'المرافقة المسلحة بتربطنا بطرف في النزاع وبتضرب قبولنا وحيادنا عند الكل.' },
            cap: 'الحماية الحقيقية للقوافل الإنسانية هي القبول والتنسيق والتعريف الواضح، مش السلاح اللي بيحولك لهدف وطرف.',
            coach: 'حيادك وقبولك هما درعك. المرافقة المسلحة آخر استثناء بشروط صارمة، مش خطة أولى.' }
        ] },
      function (F) { return {
        npc: { who: 'سواق الشاحنة الأولى (لاسلكي)', line: 'يا قائد، نازحين كتير واقفين في الطريق وبيحاولوا يوقفونا ويطلعوا على الشاحنات!' },
        sit: F.plan === 'full' ? 'خطتك فيها سيناريو الحشد: وقوف آمن، تواصل، وبديل. اللحظة جت.' : 'مفيش خطة متفق عليها للحظة دي، والشاحنات بتتباطأ وسط الناس.',
        ask: 'ناس جعانة قدام الشاحنات… قرارك؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'وقوف آمن وتواصل وبلاغ', q: 2,
            say: 'قفوا بأمان وما تزقوش في الناس. أنا هكلم ممثلينهم بهدوء: المساعدات رايحة لنقطة توزيع منظمة وهتوصل للكل بالكشف، ولو الشاحنات اتنهبت هنا محدش هياخد حاجة. وبلغوا التنسيق فورًا بمكاننا.',
            act: 'وقوف آمن دون دفع الحشد، تواصل هادئ بممثلين، شرح التوزيع المنظم، وبلاغ تنسيق فوري',
            reply: { who: 'راجل من الحشد', line: '…إحنا جعانين يا أستاذ. بس كلامك مفهوم، وسعوا يا جماعة خليهم يعدوا.' },
            cap: 'الحشد ما اتزقش ولا اتهان، والشاحنات عدت. الكرامة والشرح الواضح فتحوا الطريق اللي القوة كانت هتقفلها.',
            coach: 'الناس دي مش عدو، دي ناس جعانة. احترام وشرح وبلاغ… والطريق بيفتح.' },
          { x: 0.76, y: 0.55, label: 'نزق بالشاحنات ونعدي', q: 0,
            say: 'امشوا على مهلكم وزقوا فيهم، هيوسعوا غصب عنهم.',
            act: 'دفع الحشد بالشاحنات للمرور',
            reply: { who: 'السواق', line: 'فيه عيال قدام العجل يا قائد! هنموت حد!' },
            cap: 'شاحنة بتزق في حشد جعان ممكن تقتل طفل في ثانية، وتقلب المهمة الإنسانية لمأساة وفضيحة قبول.',
            coach: 'أبدًا. الشاحنة ما بتزقش في بشر، مهما كان الضغط.' },
          { x: 0.5, y: 0.7, label: 'نوزع من الشاحنات هنا وخلاص', q: 1,
            say: 'افتحوا الشاحنات ووزعوا هنا، الناس محتاجة دلوقتي.',
            act: 'توزيع عشوائي من الشاحنات وسط الطريق',
            reply: { who: 'زميلتك', line: 'الزق بقى خطر، والأقوى بياخد والضعيف بيتداس…' },
            cap: 'التوزيع العشوائي في الطريق بيكافئ الأقوى وبيعرض الضعيف والأطفال للدهس، وبيفرغ نقطة التوزيع المنظمة.',
            coach: 'المساعدة بتتوزع بنظام وكشف في نقطة آمنة، مش من ضهر شاحنة وسط زق.' }
        ] }; },
      { npc: { who: 'مدير الفرع', line: 'المهمة خلصت والشاحنات وصلت. الفريق تعبان وعايز يروح. نعمل إيه دلوقتي؟' },
        sit: 'فيه ملاحظات: طريق اتأخر، وحشد وقفكم، وبلاغ اتأخر مرة.',
        ask: 'المهمة خلصت… ولا لسه خطوة؟',
        opts: [
          { x: 0.24, y: 0.4, label: 'تقييم ودروس مستفادة موثقة', q: 2,
            say: 'قبل ما نمشي: اجتماع تقييم قصير. إيه اللي مشي صح، إيه اللي اتأخر وليه، وإيه اللي هنغيره المرة الجاية في الطريق والاتصال والتوقيت. وهنوثق ونبعت للإدارة.',
            act: 'تقييم بعد المهمة وتوثيق دروس مستفادة وتعديل خطة المرة القادمة',
            reply: { who: 'زميلك', line: 'فعلًا بلاغ الطريق المسدود اتأخر… المرة الجاية نقطة بلاغ بدري.' },
            cap: 'كل مهمة بقت أأمن من اللي قبلها، لأن الدروس اتوثقت مش اتنسيت مع التعب.',
            coach: 'الدروس المستفادة جزء من المهمة، مش رفاهية بعدها.' },
          { x: 0.76, y: 0.55, label: 'نروح، المهمة نجحت وخلاص', q: 1,
            say: 'الشاحنات وصلت، يلا نروح نرتاح.',
            act: 'إنهاء اليوم من غير تقييم ولا توثيق',
            reply: { who: 'زميلتك', line: 'نفس غلطة البلاغ المتأخر هتتكرر بكرة…' },
            cap: 'نجاح النهاردة ما بيضمنش بكرة. من غير تقييم، نفس الأخطاء بتتكرر لحد ما تكلف غالي.',
            coach: 'اللي ما اتوثقش هيتكرر. عشر دقايق تقييم بيحموا المهمة الجاية.' },
          { x: 0.5, y: 0.7, label: 'أنشر صور القافلة على حسابي', q: 0,
            say: 'هنشر صور الشاحنات والحشد على حسابي، الناس تشوف شغلنا.',
            act: 'نشر صور ميدانية شخصية من مهمة حساسة',
            reply: { who: 'مدير الفرع', line: 'الصور دي فيها وشوش نازحين ومواقع ومواعيد… دي معلومة ممكن تضر الناس والفريق.' },
            cap: 'النشر الشخصي من مهمة حساسة بيكشف مواقع ومواعيد ووشوش ناس في أضعف لحظاتهم، وبيضرب الثقة والقبول.',
            coach: 'توثيق المؤسسة بموافقتها حاجة، ونشرك الشخصي من الميدان حاجة تانية خالص.' }
        ] }
    ],
    principle: 'تمرين اللجنة الشامل: أي مهمة في منطقة خطرة بتتبني قبل/خلال/بعد — تقييم مخاطر وإجراءات تخفيف، خطة تنفيذ وبدائل لكل سيناريو، مكونات فريق وقنوات اتصال وتنسيق، فحص استعدادات ومعدات وقوائم، وحدود إلغاء، ثم تقييم ودروس مستفادة بعد كل مهمة. الحشد الجعان يُحترم ويُشرح له، ولا يُدفع بالشاحنات ولا يُوزع عشوائيًا في الطريق.',
    real: 'في الحقيقة: ده سيناريو تمرين اللجنة الدولية نفسه (شحنات لغزة عبر كرم أبو سالم، سبع شاحنات تلات أيام أسبوعيًا، والمخاطر الخمسة المرصودة). والهلال الأحمر المصري فعليًا في قلب جهود إدخال المساعدات لغزة عبر معبر رفح والتنسيق الإنساني، فالموقف ده قريب من شغل متطوعينا الحقيقي.',
    source: 'شرائح تدريب ICRC — التمرين الشامل Topic5 (شريحة ٥٠ في التفريغ) · إطار الوصول الآمن ICRC. الأسماء والأدوار تكييف تدريبي.' }

  ];

  var cur = null;
  function stop() {
    if (!cur) return;
    var s = cur; cur = null; s.dead = true;
    (s.timers || []).forEach(function (t) { clearTimeout(t); });
    try { if (window.C7TT) C7TT.clear(); } catch (e) {}
    if (s.root && s.root.parentNode) s.root.remove();
  }

  function start(container, opts, onDone) {
    stop();
    opts = opts || {};
    var spk = opts.speaker || { name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp' };
    var total = SCEN.reduce(function (n, s) { return n + s.beats.length; }, 0);
    var S = { dead: false, timers: [], scen: 0, beat: 0, score: 0, safety: 100,
              correct: 0, partial: 0, dangerous: 0, aborts: 0, locked: false,
              finished: false, flags: {}, pending: -1, root: null, seed: Math.floor(Math.random()*3), beatNo: 0 };
    cur = S;
    SCEN.forEach(function (sc) { var im = new Image(); im.src = asset(sc.img); });
    var root = document.createElement('div');
    root.className = 'safe-fs'; root.id = 'safeFs';
    document.body.appendChild(root);
    S.root = root;

    function later(fn, ms) { var t = setTimeout(function () { if (!S.dead) fn(); }, ms); S.timers.push(t); return t; }
    function q(sel) { return root.querySelector(sel); }
    function coachImg(mood) {
      return asset('assets/' + (mood === 'proud' ? (spk.proud || spk.neutral) :
        mood === 'celebrate' ? (spk.celebrate || spk.proud || spk.neutral) :
        mood === 'serious' ? (spk.serious || spk.neutral) : spk.neutral));
    }
    function hud(title) {
      var prog = SCEN.map(function (_, i) {
        return '<i class="' + (i < S.scen ? 'done' : i === S.scen ? 'on' : '') + '"></i>';
      }).join('');
      var col = S.safety >= 65 ? '#2fbf71' : S.safety >= 40 ? '#f5a623' : '#ff5040';
      return '<div class="safe-hud"><div class="row"><div class="safe-title">' + esc(title) + '</div>' +
        '<button class="safe-quit" id="safeQuit" aria-label="خروج">✕</button></div>' +
        '<div class="safe-prog">' + prog + '</div>' +
        '<div class="safe-meter"><span>🛡️ السلامة</span><div class="bar"><div class="fill" style="width:' + S.safety + '%;background:' + col + '"></div></div><span>' + AR(S.safety) + '٪</span></div></div>';
    }
    function wireQuit() {
      var b = q('#safeQuit');
      if (b) b.onclick = function () {
        snd('click');
        if (S.finished) return; S.finished = true;
        stop();
        if (opts.onQuit) opts.onQuit();
        else if (onDone) onDone(result());
      };
    }
    function stage(img, pos, inner) {
      root.className = 'safe-fs';
      root.innerHTML = '<div class="safe-cam" id="safeCam"><img class="safe-img" src="' + asset(img) + '" alt="" onerror="this.onerror=null;this.src=\'' + asset(FALLBACK) + '\'" style="object-position:' + (pos || '50% 50%') + '"></div>' +
        '<div class="safe-shade"></div><div class="safe-vig"></div>' + inner;
      wireQuit();
    }
    function coachHTML(text, mood) {
      return '<div class="safe-coach"><img src="' + coachImg(mood) + '" alt="">' +
        '<div class="bub"><div class="who">' + esc(spk.name || 'القائدة حنين') + '</div>' +
        '<div class="txt">' + esc(text) + '</div></div></div>';
    }

    function intro() {
      S.scen = 0; S.beat = 0;
      stage(SCEN[0].img, SCEN[0].pos, hud('🛡️ السلامة والوصول الآمن') +
        '<div class="safe-panel"><h3>السلامة مش الصديري</h3>' +
        'السلامة إن الناس تعرفك وتثق فيك، وورقك جاهز، وخطتك قبل ما توصل، وتعرف إمتى تقف وترجع.<br>' +
        'أركان الوصول الآمن السبعة: <b>القبول · المعلومات · التعريف · القواعد · إجراءات الحماية · الاتصالات · السلوك الشخصي</b>. والحادث الأمني حدث بيأثر على سلامتك، والخطر احتمال الضرر — وشغلنا نقلل الاحتمال ونخفف الأثر، ويفضل دايمًا خطر متبقي بنحترمه.<br>' +
        '<b>' + AR(SCEN.length) + ' مواقف · ' + AR(total) + ' قرار.</b> كل موقف ناس بتتكلم بجد، وإنت بتختار الكلام اللي هتقوله والفعل اللي هتعمله — وقراراتك الأولى بتغير اللي بيحصل بعدها.<br>' +
        '<div class="safe-lv"><div><b>المستوى ١</b>أساسيات الوصول<br>كمين · توزيع · قافلة</div><div><b>المستوى ٢</b>مخاطر ميدانية<br>شارة · جسم غريب · قرية مقطوعة</div><div><b>المستوى ٣</b>قيادة مهمة<br>إحاطة وقصف · <b>قافلة غزة — تمرين كرم أبو سالم الشامل</b></div></div>' +
        'هتمشي المستويات بالترتيب، وآخر موقف هو تمرين غزة الشامل: خطة قافلة مساعدات قبل وخلال وبعد. القرارات بتتصعب وكل قرار بيغير اللي بعده.<br>' +
        'دوس على الفعل في المشهد: أول دوسة تعرض كلامك بالظبط، والتانية تأكيد.' +
        '<span class="src">المحتوى مبني على مواد اللجنة الدولية للصليب الأحمر (ICRC) ووقائع موثقة هتتقال لك في خلاصة كل موقف بمصدرها. مشاهد جنوب سيناء تدريب خيالي على مبادئ حقيقية، ومعلومات المخلفات الحربية هنا تعرف وتجنب وليست ذات طابع تقني. الرجوع الصح نجاح، مش فشل.</span>' +
        coachHTML('هتمشي قائد فريق في ' + AR(SCEN.length) + ' مواقف. اسمع الناس الأول، وبعدين اختار كلامك. جاهز؟', 'neutral') +
        '<button class="safe-next" id="safeStart">ابدأ المواقف 🛡️</button></div>');
      q('#safeStart').onclick = function () { snd('click'); S.flags = {}; scene(); };
    }

    function beatData() {
      var sc = SCEN[S.scen];
      var bt = val(sc.beats[S.beat], S.flags);
      return { sc: sc, bt: bt, opts: val(bt.opts, S.flags), npc: val(bt.npc, S.flags) };
    }

    function scene() {
      var d = beatData(), sc = d.sc, bt = d.bt;
      S.locked = false; S.pending = -1;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      stage(sc.img, sc.pos, hud(sc.title + ' · قرار ' + AR(S.beat + 1) + ' من ' + AR(sc.beats.length)) +
        '<div class="safe-npc"><div class="who">' + esc(d.npc.who) + '</div>' +
        '<div class="line">«' + esc(d.npc.line) + '»</div>' +
        (bt.sit ? '<span class="sit">' + esc(val(bt.sit, S.flags)) + '</span>' : '') + '</div>' +
        '<div class="safe-acts" id="safeActs"></div>' +
        '<div class="safe-ask" id="safeAsk">' + esc(bt.ask) + '</div>' +
        '<div id="safeSay"></div><div id="safeTxt"></div>' +
        '<div class="safe-tools"><button id="safeTxtBtn">الاختيارات نصيًا</button></div>');

      var acts = q('#safeActs');
      /* Balanced anchor rotation: authored anchors are a fixed triangle and
         the correct option was authored on the same (top) anchor in every
         beat, so tapping the top choice always won. Rotate anchors by a
         per-session seed + running beat number: the correct answer lands
         on each anchor ~1/3 of decisions, unpredictable per session. */
      var anchors = d.opts.map(function (o) { return { x: o.x, y: o.y }; });
      var off = (S.seed + S.beatNo) % anchors.length; S.beatNo++;
      d.opts.forEach(function (o, i) { var a = anchors[(i + off) % anchors.length]; o._ax = a.x; o._ay = a.y; });
      var order = shuffle(d.opts.map(function (_, i) { return i; }));
      var actBtns = [];
      order.forEach(function (i, k) {
        var o = d.opts[i];
        var b = document.createElement('button');
        var side = o._ax < .34 ? 'l' : o._ax > .66 ? 'r' : 'b';
        var tx = side === 'l' ? '16px' : side === 'r' ? 'calc(-100% - 16px)' : '-50%';
        var ty = side === 'b' ? '18px' : '-50%';
        b.className = 'safe-act'; b.type = 'button'; b.dataset.i = i; b.dataset.side = side;
        b.setAttribute('style', 'left:' + (o._ax * 100) + '%;top:' + (Math.min(.64, Math.max(.36, o._ay)) * 100) + '%;--tx:' + tx + ';--ty:' + ty + ';animation-delay:' + (k * 90) + 'ms');
        b.innerHTML = '<span class="safe-act-dot"></span>' + esc(o.label);
        b.setAttribute('aria-label', o.label);
        b.onclick = function () { tapScene(i, b, actBtns, d); };
        acts.appendChild(b); actBtns[i] = b;
      });

      q('#safeTxtBtn').onclick = function () {
        snd('click');
        var box = q('#safeTxt');
        if (box.innerHTML) { box.innerHTML = ''; try { if (window.C7TT) C7TT.clear(); } catch (e) {} return; }
        var wrap = document.createElement('div'); wrap.className = 'safe-txt';
        var tOff = (S.seed + S.beatNo) % d.opts.length;
        d.opts.map(function (_, i) { return (i + tOff) % d.opts.length; }).forEach(function (i) {
          var o = d.opts[i];
          var tb = document.createElement('button');
          tb.type = 'button';
          tb.textContent = '«' + o.say + '» — ' + o.act;
          if (window.C7TT) C7TT.arm(tb, {
            key: 'safe2:' + sc.id + ':' + S.beat + ':' + i,
            action: '«' + o.say + '» — ' + o.act,
            valid: function () { return !S.dead && !S.locked && document.contains(tb); }
          });
          tb.onclick = function () { pick(i, actBtns[i], d); };
          wrap.appendChild(tb);
        });
        box.appendChild(wrap);
      };
    }

    /* two-tap in-scene: first tap previews exact words, second confirms */
    function tapScene(i, btn, actBtns, d) {
      if (S.locked || S.dead || btn.disabled) return;
      if (S.pending === i) { pick(i, btn, d); return; }
      S.pending = i; snd('click'); buzz(15);
      actBtns.forEach(function (b) { if (b) b.classList.toggle('sel', b === btn); });
      var o = d.opts[i];
      var cam = q('#safeCam');
      if (cam) { cam.style.transformOrigin = ((o._ax||o.x) * 100) + '% ' + ((o._ay||o.y) * 100) + '%'; cam.classList.add('push'); }
      var ask = q('#safeAsk'); if (ask) ask.style.display = 'none';
      q('#safeSay').innerHTML = '<div class="safe-say"><span class="words">«' + esc(o.say) + '»</span>' +
        '<span class="act">' + esc(o.act) + '</span>' +
        '<span class="hint">دوس تاني على نفس الفعل للتأكيد</span></div>';
    }

    function pick(i, btn, d) {
      if (S.locked || S.dead) return;
      S.locked = true; S.pending = -1;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      var o = d.opts[i];
      if (o.set) Object.keys(o.set).forEach(function (k) { S.flags[k] = o.set[k]; });
      S.score += o.q;
      if (o.q === 2) { S.correct++; S.safety = clamp(S.safety + 3, 0, 100); if (o.abort) S.aborts++; }
      else if (o.q === 1) { S.partial++; S.safety = clamp(S.safety - 7, 0, 100); }
      else { S.dangerous++; S.safety = clamp(S.safety - 15, 0, 100); }
      if (o.dmg) S.safety = clamp(S.safety + o.dmg, 0, 100);
      snd(o.q === 2 ? 'correct' : o.q === 1 ? 'click' : 'wrong');
      buzz(o.q === 2 ? 30 : o.q === 0 ? 120 : 50);

      root.classList.add(o.q === 2 ? 'fx-good' : o.q === 1 ? 'fx-part' : 'fx-bad');
      var cam = q('#safeCam');
      if (cam) { cam.style.transformOrigin = ((o._ax||o.x) * 100) + '% ' + ((o._ay||o.y) * 100) + '%'; cam.classList.remove('push'); cam.classList.add('conseq'); }
      root.querySelectorAll('.safe-act').forEach(function (b) { b.disabled = true; });
      if (btn) { btn.classList.add('sel', o.q === 2 ? 'done-good' : o.q === 1 ? 'done-part' : 'done-bad'); }
      var burst = document.createElement('div');
      burst.className = 'safe-burst';
      burst.style.left = ((o._ax||o.x) * 100) + '%'; burst.style.top = Math.max(14, (o._ay||o.y) * 100 - 12) + '%';
      burst.textContent = o.q === 2 ? (o.abort ? '🛡️' : '✅') : o.q === 1 ? '⚠️' : '🚨';
      root.appendChild(burst);
      var say = q('#safeSay'); if (say) say.innerHTML = '';
      var txt = q('#safeTxt'); if (txt) txt.innerHTML = '';
      var tools = root.querySelector('.safe-tools'); if (tools) tools.remove();
      var ask = q('#safeAsk'); if (ask) ask.remove();
      /* refresh HUD meter */
      var hudEl = root.querySelector('.safe-hud');
      if (hudEl) { var tmp = document.createElement('div'); tmp.innerHTML = hud(d.sc.title + ' · قرار ' + AR(S.beat + 1) + ' من ' + AR(d.sc.beats.length)); hudEl.replaceWith(tmp.firstChild); wireQuit(); }

      var lastBeat = S.beat >= d.sc.beats.length - 1;
      later(function () {
        var actsEl = q('#safeActs'); if (actsEl) actsEl.remove();
        var npcEl = root.querySelector('.safe-npc'); if (npcEl) npcEl.remove();
        var cons = document.createElement('div');
        cons.className = 'safe-cons';
        cons.innerHTML =
          (o.reply ? '<div class="reply"><span class="who">' + esc(o.reply.who) + '</span>«' + esc(o.reply.line) + '»</div>' : '') +
          '<div class="cap">' + esc(val(o.cap, S.flags)) + '</div>' +
          coachHTML(o.coach, o.q === 2 ? (o.abort ? 'celebrate' : 'proud') : o.q === 1 ? 'neutral' : 'serious') +
          '<button class="safe-next" id="safeGo">' + (lastBeat ? 'خلاصة الموقف ←' : 'القرار اللي بعده ←') + '</button>';
        root.appendChild(cons);
        q('#safeGo').onclick = function () {
          snd('click');
          if (!lastBeat) { S.beat++; scene(); } else debrief();
        };
      }, 850);
    }

    function debrief() {
      var sc = SCEN[S.scen];
      var last = S.scen >= SCEN.length - 1;
      stage(sc.img, sc.pos, hud(sc.title + ' — خلاصة') +
        '<div class="safe-panel"><h3>المبدأ اللي اتدربت عليه</h3>' + esc(sc.principle) +
        '<div class="real"><b>واقعة حقيقية:</b> ' + esc(sc.real) + '</div>' +
        '<span class="src">المصدر: ' + esc(sc.source) + '</span>' +
        coachHTML(last ? 'خلصت المواقف كلها. تعالى نشوف الصورة الكاملة.' : 'خد نفس وراجع المبدأ… الموقف الجاي خطر مختلف، بس الأسئلة هي هي: إيه الخطر؟ مين بيأثر على وصولنا؟ وإمتى نقف ونرجع؟', 'proud') +
        '<button class="safe-next" id="safeGo">' + (last ? 'الخلاصة النهائية ←' : 'الموقف اللي بعده: ' + esc(SCEN[S.scen + 1].title) + ' ←') + '</button></div>');
      q('#safeGo').onclick = function () {
        snd('click');
        if (last) finale();
        else { S.scen++; S.beat = 0; S.flags = {}; scene(); }
      };
    }

    function result() {
      var maxScore = total * 2;
      var grade = (S.score >= Math.round(maxScore * .83) && S.safety >= 65) ? 'great' :
                  (S.score >= Math.round(maxScore * .52) && S.safety >= 35) ? 'mid' : 'poor';
      return { outcome: grade === 'poor' ? 'risky' : 'safe', grade: grade,
               score: S.score, maxScore: maxScore, safety: S.safety,
               correct: S.correct, partial: S.partial, dangerous: S.dangerous,
               aborts: S.aborts, total: total };
    }

    function finale() {
      var r = result();
      stage(SCEN[1].img, SCEN[1].pos, hud('🛡️ الخلاصة النهائية') +
        '<div class="safe-panel"><h3>' + (r.grade === 'great' ? 'وصول آمن — شغل قائد ميداني' : r.grade === 'mid' ? 'وصلت بأمان… ولسه فيه تثبيت' : 'المحاكاة خلصت — راجع وجرّب تاني') + '</h3>' +
        'قرارات صح: <b>' + AR(r.correct) + '</b> من ' + AR(r.total) + ' · ناقصة: ' + AR(r.partial) + ' · خطرة: ' + AR(r.dangerous) + '<br>' +
        'مرات اخترت الوقوف/الرجوع الصح: <b>' + AR(r.aborts) + '</b> — وكل مرة فيهم كانت نجاح، مش انسحاب من المسؤولية.<br>' +
        'السلامة مش الصديري… السلامة أركان سبعة: قبول ومعلومات وتعريف وقواعد وحماية واتصالات وسلوك شخصي — وخطة قبل وخلال وبعد، ومعرفة إمتى تقف وترجع.' +
        '<span class="src">تدريب مستوحى من إطار الوصول الآمن للجنة الدولية للصليب الأحمر (ICRC Safer Access) ووقائع موثقة بمصادرها في خلاصات المواقف. مش بديل عن تدريب Stay Safe ولا عن تعليمات فرعك — اسأل إدارة الفرع عن التدريب الحقيقي.</span>' +
        coachHTML(r.grade === 'great' ? 'عرفت إمتى تتقدم وإمتى تقف. دي أصعب مهارة في الميدان، وإنت عملتها.' :
                  r.grade === 'mid' ? 'أساس كويس، وبعض القرارات محتاجة تثبيت. راجع الخلاصات وجرّب تاني.' :
                  'المهم إنك شفت أثر كل قرار. راجع المبادئ وجرّب تاني بهدوء — السلامة بتتبني بالتكرار.',
                  r.grade === 'great' ? 'celebrate' : r.grade === 'mid' ? 'proud' : 'serious') +
        '<button class="safe-next" id="safeDone">شوف نتيجتك 🛡️</button></div>');
      q('#safeDone').onclick = function () {
        if (S.finished) return; S.finished = true; snd('click');
        var res = result(); stop();
        if (onDone) onDone(res);
      };
    }

    intro();
  }

  window.C7SAFE = { start: start, stop: stop, active: function () { return !!cur; } };
})();
