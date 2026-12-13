/* CODE 7 — السلامة والوصول الآمن أثناء الطوارئ (Skills Lab, 2026-12-13)
   Module: safesim.js — window.C7SAFE. Practical Safer Access simulation:
   6 field scenarios (checkpoint / hostile crowd at a distribution / armed
   presence nearby / flood road at night / convoy movement / approaching an
   incident scene), 2 decision beats each. Every scored tap is an in-scene
   zone on the person/place it acts on, gated by the two-tap rule
   (window.C7TT.arm — first tap previews the exact action, second confirms);
   the same options are mirrored behind «الاختيارات نصيًا». Consequences are
   visible in-scene (fx burst at the tapped zone, scene grade shift, caption
   strip) + Haneen coaching in the normal bubble (TEXT ONLY — her voice is
   untouchable, no audio is generated or played for her lines).
   Safety meter: starts at ١٠٠, dangerous choices cut it hard, a correct
   abort/withdraw is praised as SUCCESS («الرجوع قرار شجاع»), never failure.
   Content basis: skills-lab-safer-access/RESEARCH.md — ICRC Safer Access
   Framework principles (acceptance, identification, communication, risk
   assessment, operational security risk management) + IFRC field examples.
   Checkpoint/crowd/convoy mechanics are labelled game adaptations of those
   principles, not quoted ICRC tactical procedures. ERC rules honoured:
   never enter the danger zone, ERC vehicle = white pickup with a small
   crescent (never an ambulance — الإسعاف is a separate authority), women
   assisted by female volunteers with comfortable spacing, and NO
   «متوفى/ميؤوس» triage category («إنعاش فوري» until the ambulance arrives).
   API: C7SAFE.start(container, opts, onDone) / C7SAFE.stop() / C7SAFE.active()
   opts: { speaker:{name,neutral,serious,proud,celebrate} }
   result: { outcome:'safe'|'risky', grade:'great'|'mid'|'poor',
             score, maxScore, safety, correct, partial, dangerous, aborts }
   The module awards NO points itself — the lab maps the result onto its
   existing scoring (15/8/3 + «وصول آمن» badge), like C7CPR. */
(function () {
  'use strict';

  /* ---------------- CSS (scene-first, same language as cprsim) ---------------- */
  try {
    var st = document.createElement('style');
    st.setAttribute('data-c7safe', '1');
    st.textContent = [
      '.safe-wrap{padding:12px;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}',
      '.safe-wrap img{-webkit-user-drag:none}',
      '.safe-stage{position:relative;border-radius:16px;overflow:hidden;border:1.5px solid #2a2a33;background:#14161d;aspect-ratio:16/9}',
      '.safe-scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:filter .6s ease,transform 1.2s ease}',
      '.safe-stage.fx-good .safe-scene{filter:saturate(1.15) brightness(1.06)}',
      '.safe-stage.fx-part .safe-scene{filter:saturate(.85) brightness(.94)}',
      '.safe-stage.fx-bad .safe-scene{filter:saturate(.55) brightness(.78) contrast(1.08)}',
      '.safe-stage.fx-bad{animation:safeShake .45s ease}',
      '@keyframes safeShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}',
      '.safe-vig{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s ease;background:radial-gradient(ellipse at center,transparent 52%,rgba(180,10,25,.55) 100%)}',
      '.safe-stage.fx-bad .safe-vig{opacity:1}',
      '.safe-zone{position:absolute;transform:translate(-50%,-50%);z-index:6;background:rgba(10,10,14,.78);color:#fff;border:1.5px solid rgba(255,210,90,.95);border-radius:99px;padding:7px 12px;font-size:13px;font-weight:800;line-height:1.5;max-width:46%;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.5);cursor:pointer}',
      '.safe-zone::before{content:"";position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);width:9px;height:9px;border-radius:50%;background:rgba(255,210,90,1);box-shadow:0 0 0 3px rgba(255,210,90,.35);animation:safePulse 1.4s ease-in-out infinite}',
      '@keyframes safePulse{0%,100%{box-shadow:0 0 0 2px rgba(255,210,90,.5)}50%{box-shadow:0 0 0 7px rgba(255,210,90,.12)}}',
      '.safe-zone.done-good{border-color:#2ecc71;background:rgba(10,60,35,.88)}',
      '.safe-zone.done-part{border-color:#f5a623;background:rgba(70,45,5,.88)}',
      '.safe-zone.done-bad{border-color:#ff5040;background:rgba(80,12,10,.9)}',
      '.safe-zone[disabled]{opacity:.92;pointer-events:none}',
      '.safe-burst{position:absolute;transform:translate(-50%,-50%);z-index:8;font-size:52px;pointer-events:none;animation:safeBurst 1.5s ease forwards;text-shadow:0 6px 22px rgba(0,0,0,.6)}',
      '@keyframes safeBurst{0%{opacity:0;scale:.4}22%{opacity:1;scale:1.25}45%{scale:1}100%{opacity:0;scale:1.05;translate:0 -26px}}',
      '.safe-cap{position:absolute;left:0;right:0;bottom:0;z-index:7;background:linear-gradient(180deg,transparent,rgba(5,5,8,.92) 38%);color:#fff;padding:26px 14px 11px;font-size:14.5px;font-weight:800;line-height:1.75;opacity:0;transform:translateY(8px);transition:opacity .4s ease,transform .4s ease;pointer-events:none}',
      '.safe-cap.on{opacity:1;transform:none}',
      '.safe-meter{margin-top:10px}',
      '.safe-meter .m-head{display:flex;justify-content:space-between;font-weight:800;font-size:13.5px;margin-bottom:4px}',
      '.safe-meter .m-bar{height:12px;border-radius:99px;background:#26262c;overflow:hidden}',
      '.safe-meter .m-fill{height:100%;border-radius:99px;transition:width .6s ease,background .6s ease}',
      '.safe-prog{display:flex;gap:5px;margin:2px 0 10px}',
      '.safe-prog i{flex:1;height:5px;border-radius:99px;background:#2c2c34}',
      '.safe-prog i.on{background:var(--red,#e8112d)}',
      '.safe-prog i.done{background:var(--gold,#d9a441)}',
      '.safe-coach{margin-top:10px}',
      '.safe-txtbtn{margin-top:8px}',
      '.safe-debrief{margin-top:10px;background:#101318;border:1px solid #2a2f3a;border-radius:14px;padding:12px 14px;line-height:1.85;font-size:14.5px}',
      '.safe-debrief b{color:rgba(255,210,90,1)}',
      '.safe-debrief .src{display:block;margin-top:6px;font-size:12px;color:#9aa3b2;font-weight:700;line-height:1.7}',
      '@media (prefers-reduced-motion: reduce){.safe-stage.fx-bad{animation:none}.safe-zone::before{animation:none}.safe-burst{animation-duration:.4s}}'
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
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* q: 2 = best, 1 = partial, 0 = dangerous. abort:true = withdraw/abort
     choice; when it is the best choice Haneen praises it as success. */
  var SCEN = [
    { id: 'checkpoint', img: 'assets/safe-scene-checkpoint.webp', title: '١ · نقطة تفتيش على الطريق',
      sit: 'القافلة وقفت قبل الحاجز. الظابط بيشاور لكم تقفوا. إنت قائد الفريق… هتعمل إيه؟',
      beats: [
        { ask: 'أول لحظة عند الحاجز — دوس على اللي هتتحرك ناحيته.',
          opts: [
            { x: 25, y: 38, chip: '🪪 قائد الفريق', q: 2,
              action: 'أقف في المكان اللي اتشاور عليه، إيدي باينة، وأنا بس اللي أتكلم: أعرّف بنفسي «الهلال الأحمر المصري» وأوري البطاقة وأقول رايحين فين وليه في جملة واحدة',
              cap: '✅ الحاجز هدّي… الظابط بيبص على البطاقة والصديري والعربية، وكلامك واضح ومختصر.',
              coach: 'كده بالظبط. متكلم واحد، تعريف واضح، وإيدين باينة. الهوية الواضحة بتقلل الخطر وبتفتح الطريق.' },
            { x: 68, y: 40, chip: '📱 الحاجز', q: 0,
              action: 'كلنا نتكلم في نفس الوقت نشرح، وواحد مننا يصوّر الحاجز بالموبايل عشان يوثق',
              cap: '❌ الأصوات علت، والظابط اتوتر من التصوير… الحاجز اتقفل أكتر والتأخير زاد.',
              coach: 'لأ. التصوير عند نقطة تفتيش بيستفز وبيعرضك للخطر، وكلام الكل في نفس الوقت بيعمل لخبطة. واحد بس يتكلم، والباقي هادي.' },
            { x: 20, y: 66, chip: '🚙 العربية', q: 1,
              action: 'نقف بعيد ونستنى في العربية من غير ما نعرّف بنفسنا ولا نكلم القاعدة',
              cap: '⚠️ مفيش خطر مباشر، بس الانتظار الصامت طوّل والشك زاد حوالين العربية.',
              coach: 'الهدوء كويس، بس الصمت بيولّد شك. عرّف بنفسك بوضوح وكلم القاعدة: إنت فين وبيحصل إيه.' }
          ] },
        { ask: 'الظابط طلب كشف أسماء المستفيدين، وقال: «شيلوا الشارة وعدّوا».',
          opts: [
            { x: 20, y: 72, chip: '↩️ طريق الرجوع', q: 2, abort: true,
              action: 'أرفض بأدب: لا الشارة تتشال ولا كشف المستفيدين يتسلم، وأنسحب بالفريق وأبلّغ القاعدة فورًا',
              cap: '🛡️ انسحبتوا بأمان. الشارة فضلت مكانها، وبيانات الناس فضلت محمية، والقاعدة عرفت.',
              coach: 'الرجوع هنا قرار شجاع ونجاح كامل، مش فشل. الشارة وبيانات المستفيدين مش ورقة مساومة أبدًا.' },
            { x: 68, y: 36, chip: '📋 تسليم الكشف', q: 0,
              action: 'أسلّم كشف الأسماء وأشيل الشارة «المرة دي بس» عشان نعدي ونوصل المساعدات',
              cap: '❌ عديتوا… بس بيانات الناس بقت في إيد غيركم، والفريق بقى من غير هوية تحميه.',
              coach: 'أخطر اختيار. من غير شارة إنت مجهول، وكشف الأسماء ممكن يعرّض المستفيدين نفسهم للخطر. الوصول اللي يكلفك هويتك مش وصول آمن.' },
            { x: 44, y: 54, chip: '⏳ الانتظار عند الحاجز', q: 1,
              action: 'أفضل واقف عند الحاجز أتفاوض وقت طويل وأحاول أقنعه يعدينا من غير ما أرجع للقاعدة',
              cap: '⚠️ التفاوض طوّل والتوتر بيزيد، والقاعدة لسه مش عارفة إنكم واقفين.',
              coach: 'متطوّلش في مكان متوتر. لو الشروط بتمس هويتك أو بيانات الناس: انسحب وبلّغ، والقاعدة تتواصل من فوق.' }
          ] }
      ],
      principle: 'الهوية الواضحة (صديري + بطاقة + عربية معلّمة) وحماية الشارة وبيانات المستفيدين — والانسحاب لما الشروط تمسهم.',
      source: 'المبدأ: إطار الوصول الآمن ICRC — عنصر «التعريف/الهوية» وعنصر «القبول». تفاصيل مشهد الحاجز تكييف تدريبي للمبدأ، مش إجراء رسمي منقول.' },

    { id: 'crowd', img: 'assets/safe-scene-crowd.webp', title: '٢ · زحمة عند التوزيع',
      sit: 'بدأ التوزيع في ساحة القرية، والناس اتدفعت لقدام والأصوات علت. الصناديق لسه ما خلصتش.',
      beats: [
        { ask: 'الناس بتزق ناحية نقطة التوزيع — هتتحرك إزاي؟',
          opts: [
            { x: 48, y: 40, chip: '✋ وقف ومساحة', q: 2,
              action: 'أوقف التوزيع فورًا، أعمل مساحة أمان، وأعلن بصوت واضح: المعايير والكمية والترتيب، بمساعدة كبير القرية',
              cap: '✅ التوزيع وقف لحظة… الناس سمعت المعايير، والزق قلّ، والطابور بدأ يتنظم.',
              coach: 'ممتاز. الوقفة القصيرة والإعلان الواضح بيهدّوا أكتر من السرعة. الناس بتخاف لما مش فاهمة النظام.' },
            { x: 76, y: 28, chip: '📦 الصناديق', q: 0,
              action: 'أرمي الطرود للناس بسرعة عشان أخلص قبل ما الزحمة تكبر',
              cap: '❌ الطرود اترمت، الناس اتدافعت عليها، وحد وقع في النص… الخطر كبر مش قلّ.',
              coach: 'أبدًا. رمي المساعدات في زحمة بيصنع تدافع وإصابات وبيهين الناس. وقّف، نظّم، وبعدين كمّل.' },
            { x: 20, y: 56, chip: '🗣️ الزحمة', q: 1,
              action: 'أكمّل التوزيع زي ما هو وأزعق للناس ترجع ورا',
              cap: '⚠️ الصوت العالي زوّد التوتر، والطابور فضل مختلط والزق مستمر.',
              coach: 'الزعيق مش نظام. وقفة قصيرة + إعلان معايير + مساعدة وجه معروف من القرية أهدى وأأمن.' }
          ] },
        { ask: 'انتشر كلام: «المساعدات رايحة لعيلة معينة بس». ستات وأطفال واقفين على جنب.',
          opts: [
            { x: 80, y: 56, chip: '🧕 طابور الستات', q: 2,
              action: 'أعلن المعايير قدام الكل من تاني، وأخلي متطوعة ست مسؤولة عن طابور الستات والأطفال بمساحة مريحة، ونفس القواعد على الكل',
              cap: '✅ الإشاعة وقفت عند الإعلان الواضح، وطابور الستات اتنظم مع المتطوعة بهدوء واحترام.',
              coach: 'كده. الشفافية بتقتل الإشاعة، والستات بتساعدهم متطوعة ست وبمساحة مريحة — ده أمان واحترام في نفس الوقت.' },
            { x: 26, y: 52, chip: '🙉 تجاهل الكلام', q: 0,
              action: 'أتجاهل الكلام وأخلّص التوزيع بسرعة قبل ما حد يعترض أكتر',
              cap: '❌ الإشاعة كبرت، ناس مشيت غضبانة، وثقة القرية في الفريق اتهزت لبعد كده.',
              coach: 'الإشاعة اللي ما تتردش عليها بالشفافية بتفضل عايشة وبتقفل عليك الباب المرة الجاية. القبول بيتبني كل مرة.' },
            { x: 50, y: 48, chip: '🎁 إرضاء الأعلى صوتًا', q: 1,
              action: 'أدي طرد زيادة للي صوته أعلى عشان يهدى ونكمّل',
              cap: '⚠️ هدّي لحظة… بس الكل شاف إن الصوت العالي بيكسب، والاعتراض زاد.',
              coach: 'الاستثناء قدام الناس بيأكد الإشاعة. نفس المعيار ونفس الطابور للكل — ده عدم التحيز على الأرض.' }
          ] }
      ],
      principle: 'القبول والشفافية: معايير معلنة، نفس القواعد للكل، إشراك وجه موثوق من المجتمع، ووقف التوزيع لما الزحمة تهدد السلامة.',
      source: 'المبدأ: إطار الوصول الآمن ICRC — «قبول المنظمة» و«إدراك الناس ليك بيأثر على أمانك». تفاصيل إدارة الطابور تكييف تدريبي للمبدأ.' },

    { id: 'armed', img: 'assets/safe-scene-armed.webp', title: '٣ · وجود مسلح قريب',
      sit: 'على منحنى الطريق، من بعيد، باين وجود مسلح وعربية واقفة. مفيش تأكيد مرور متفق عليه للمنطقة دي.',
      beats: [
        { ask: 'الفريق لسه بعيد وآمن — القرار دلوقتي بيفرق.',
          opts: [
            { x: 16, y: 70, chip: '↩️ وقوف ورجوع', q: 2, abort: true,
              action: 'أوقف الفريق في مكان آمن بعيد، ما نقربش، وأبلّغ القاعدة ونرجع لنقطة التجمع المتفق عليها',
              cap: '🛡️ وقفتوا بعيد ورجعتوا بأمان. محدش اتعرض لخطر، والقاعدة عندها الصورة كاملة.',
              coach: 'ده نجاح، مش تراجع. ما تدخلش منطقة خطر عشان تثبت شجاعة — سلامتك وسلامة فريقك الأول.' },
            { x: 78, y: 52, chip: '➡️ التكملة لقدام', q: 0,
              action: 'أكمّل بالعربية ببطء وأشاور بالصديري، أكيد هيعدّونا عشان إحنا هلال أحمر',
              cap: '❌ قربتوا من منطقة مش مؤمّنة… الشارة مش درع سحري، والفريق بقى مكشوف.',
              coach: 'الشارة بتحميك لما الناس عارفاك ومتفق على مرورك، مش لما تدخل على مجهول. القبول بيتبني قبل التحرك، مش عند المنحنى.' },
            { x: 52, y: 56, chip: '📱 الوقوف والتصوير', q: 1,
              action: 'أقف في مكاني على الطريق وأصوّر من بعيد عشان أبعت للقاعدة دليل',
              cap: '⚠️ الوقوف المكشوف على الطريق طوّل، والتصوير ممكن يتفهم غلط ويزود الخطر.',
              coach: 'بلّغ بالكلام والموقع من مكان آمن، من غير تصوير ومن غير وقوف مكشوف. المعلومة مهمة، بس مش على حسابك.' }
          ] },
        { ask: 'زميلك بيقول: «سمعت إن فيه مصاب بعد المنحنى، نروح نشوف بسرعة؟»',
          opts: [
            { x: 34, y: 56, chip: '📻 اللاسلكي والقاعدة', q: 2, abort: true,
              action: 'أبلّغ القاعدة بالموقع والمعلومة، ونفضل في نقطة آمنة لحد ما ييجي تأكيد مرور أو توجيه رسمي',
              cap: '🛡️ المعلومة وصلت، والفريق فضل آمن، والاستجابة هتتم بتنسيق وتأكيد — مش بمغامرة.',
              coach: 'صح. المساعدة اللي بتعرّض فريق كامل للخطر ممكن تصنع مصابين جداد. التنسيق الأول، وبعدين التحرك الآمن.' },
            { x: 78, y: 52, chip: '🏃 الذهاب لوحدي', q: 0,
              action: 'أروح لوحدي بسرعة أشوف المصاب وأرجع، من غير ما أستنى تأكيد',
              cap: '❌ انفصلت عن فريقك ودخلت منطقة خطر لوحدك… لو حصل لك حاجة محدش هيعرف مكانك.',
              coach: 'أبدًا لوحدك، وأبدًا من غير تأكيد. البطل المنفرد في الطوارئ بيتحول لعبء على فريقه.' },
            { x: 52, y: 56, chip: '👥 تقسيم الفريق', q: 1,
              action: 'أقسم الفريق: نص يفضل عند العربية ونص يقرب يشوف',
              cap: '⚠️ الفريق اتقسم، واللي قربوا لسه في خطر، والاتصال بين النصين بقى أصعب.',
              coach: 'تقسيم الفريق في منطقة غير مؤمّنة بيضعف الكل. الفريق يفضل مع بعضه في مكان آمن لحد التأكيد.' }
          ] }
      ],
      principle: 'تقييم الخطر قبل التحرك، تأكيد المرور والتنسيق مع القاعدة، والانسحاب الآمن لما التأكيد مش موجود.',
      source: 'المبدأ: إطار الوصول الآمن ICRC — «تقييم السياق والخطر» و«إدارة مخاطر الأمن التشغيلي» و«التواصل الداخلي». المشهد تكييف تدريبي.' },

    { id: 'flood', img: 'assets/safe-scene-flood.webp', title: '٤ · مية على الطريق بالليل',
      sit: 'الساعة عدت المغرب، ومية سيل جارية قاطعة الطريق قدامكم. العمق والتيار وحالة الأسفلت تحت المية مش باينين.',
      beats: [
        { ask: 'الكشافات منورة المية… والعربية واقفة على أرض ناشفة عالية.',
          opts: [
            { x: 24, y: 48, chip: '🛑 الوقوف على العالي', q: 2, abort: true,
              action: 'أقف على الأرض العالية الناشفة قبل المية، ما أعبرش، وأبلّغ القاعدة إن الطريق مقطوع عشان محدش تاني يحاول',
              cap: '🛡️ وقفتوا في الأمان، والبلاغ هيمنع غيركم من المحاولة. الرجوع هنا هو القرار الصح.',
              coach: 'برافو. المية على الطريق بالليل = وقوف. العمق والتيار والطريق اللي تحتها مجهولين، والعربية مش هتحميك من التيار.' },
            { x: 58, y: 40, chip: '🌊 العبور ببطء', q: 0,
              action: 'أعبر بالعربية ببطء شديد، المية شكلها مش عميقة قوي',
              cap: '❌ التيار شدّ العربية على جنب… لحظة واحدة كانت كفاية تقلب الموقف لكارثة.',
              coach: 'شكل المية بيخدع، خصوصًا بالليل. مية جارية قليلة العمق ممكن تزحلق عربية، والأسفلت ممكن يكون متآكل تحتها.' },
            { x: 80, y: 64, chip: '🚶 النزول للتجربة', q: 1,
              action: 'أنزل أمشي في المية على رجلي أجرب العمق قبل ما العربية تعدي',
              cap: '⚠️ رجلك زحلقت في التيار والضلمة… التجربة على جسمك أخطر من التجربة بالعربية.',
              coach: 'ما تجربش العمق بجسمك أبدًا. لو المية قاطعة الطريق، القرار اتاخد: وقوف وبلاغ وطريق بديل معروف أو انتظار.' }
          ] },
        { ask: 'المساعدات مطلوبة الناحية التانية، وواحد بيقترح طريق ترابي مختصر ما تعرفوش.',
          opts: [
            { x: 46, y: 44, chip: '🗺️ طريق معروف عالي', q: 2, abort: true,
              action: 'أرفض المختصر المجهول بالليل: يا طريق بديل معروف وعالي متفق عليه مع القاعدة، يا انتظار في مكان آمن لحد النور',
              cap: '🛡️ الفريق والمساعدات وصلوا متأخرين شوية… بس وصلوا. التأخير الآمن أحسن من مغامرة ليلية.',
              coach: 'المختصر المجهول بالليل في سيل مش اختصار، ده خطر جديد. الطريق المعروف أو الانتظار الآمن — وبلّغ القاعدة بالخطة.' },
            { x: 78, y: 40, chip: '🌑 المختصر المجهول', q: 0,
              action: 'آخد الطريق الترابي المختصر بالليل عشان نوصل بسرعة',
              cap: '❌ الطريق الترابي اتقطع بمجرى مية تاني، والعربية غرزت في الضلمة بعيد عن أي مساعدة.',
              coach: 'بالليل والمية حوالينك، المجهول بيضاعف الخطر. ما تتحركش في طريق ما تعرفوش في ظروف زي دي.' },
            { x: 66, y: 58, chip: '🚗 ورا عربية تانية', q: 1,
              action: 'أمشي ورا عربية تانية عدت قدامي، أكيد الطريق ينفع',
              cap: '⚠️ العربية اللي قدامك عدت بالعافية… وتيار المية بيزيد كل دقيقة، واللي نفع من دقيقة ممكن ما ينفعش دلوقتي.',
              coach: 'عبور غيرك مش ضمان ليك. المية بتتغير بسرعة، وقرارك لازم يتبني على الخطر اللي قدامك إنت.' }
          ] }
      ],
      principle: 'المية الجارية على الطريق = وقوف وبلاغ وطريق بديل معروف أو انتظار — خصوصًا بالليل. الرجوع قرار شجاع.',
      source: 'المبدأ: أمثلة ميدانية IFRC لعمليات السيول (تجنب المناطق المغمورة، عدم عبور المجاري سريعة التيار خصوصًا في الضلمة) ضمن إطار الوصول الآمن. المشهد تكييف تدريبي لجنوب سيناء.' },

    { id: 'convoy', img: 'assets/safe-scene-convoy.webp', title: '٥ · تحرك القافلة',
      sit: 'عربيتين هيتحركوا بمعدات ومساعدات لقرية بعيدة. الفريق بيجهز قبل الانطلاق.',
      beats: [
        { ask: 'قبل ما العجل يتحرك — إيه اللي يتعمل الأول؟',
          opts: [
            { x: 50, y: 46, chip: '✅ تجهيز واتفاق', q: 2,
              action: 'نتفق قبل التحرك: عربية قيادة وعربية أخيرة، مسافة أمان بين العربيات، فحص لاسلكي/اتصال، مواعيد بلاغ للقاعدة، وعدّ أفراد عند كل وقفة',
              cap: '✅ القافلة اتحركت بنظام: كل عربية عارفة مكانها، والاتصال شغال، والقاعدة عارفة الخطة.',
              coach: 'كده التحرك الآمن بيتبني قبل الانطلاق. اتفاق واضح واتصال شغال وبلاغات في مواعيدها — الصمت نفسه معلومة.' },
            { x: 18, y: 52, chip: '🏁 كل واحد لوحده', q: 0,
              action: 'كل عربية تتحرك بسرعتها ونتقابل هناك، عشان ما نضيعش وقت',
              cap: '❌ عربية اتأخرت ومحدش عرف هي فين… القافلة بقت عربيات منفصلة من غير حماية بعض.',
              coach: 'القافلة قوتها إنها مع بعض. الانفصال بيضيع الاتصال والمساندة وبيخلي أي عطل أو خطر لوحده.' },
            { x: 82, y: 52, chip: '🚙 لزق في اللي قدامك', q: 1,
              action: 'نمشي ورا بعض لزق من غير مسافة ومن غير فحص اتصال، المهم ما نتوهش',
              cap: '⚠️ فرملة مفاجئة كانت هتعمل حادث بينكم، ولو الاتصال وقع محدش هيعرف يبلّغ.',
              coach: 'المسافة والاتصال مش رفاهية. مسافة أمان وفحص لاسلكي قبل التحرك بيمنعوا مشاكل كتير.' }
          ] },
        { ask: 'في نص الطريق، العربية الأخيرة وقفت بعطل والاتصال بيها ضعف.',
          opts: [
            { x: 50, y: 46, chip: '🛑 وقوف الكل بأمان', q: 2,
              action: 'القافلة كلها تقف في مكان آمن على جنب، نعدّ الأفراد، ونبلّغ القاعدة بالمكان والحالة قبل أي تصرف',
              cap: '✅ الكل وقف بأمان، العدد كامل، والقاعدة بعتت مساندة. محدش اتساب ورا.',
              coach: 'واحدة وقفت، الكل يقف في أمان. عدّ الأفراد والبلاغ أول حاجة — كده الفريق بيحمي بعضه.' },
            { x: 82, y: 52, chip: '➡️ التكملة وتركها', q: 0,
              action: 'نكمل إحنا بالمساعدات ونسيب العربية العطلانة، هيلحقونا بعدين',
              cap: '❌ الفريق اللي ورا بقى لوحده على طريق بعيد من غير اتصال ولا مساندة.',
              coach: 'ما تسيبش فريقك وراك أبدًا. المساعدات توصل متأخرة أحسن ما فريق يضيع على الطريق.' },
            { x: 18, y: 52, chip: '↩️ الرجوع بضهر العربية', q: 1,
              action: 'أرجع بالعربية بضهرها على الطريق لحد ما أوصل لهم بسرعة',
              cap: '⚠️ الرجوع بضهر العربية على طريق سريع خطر على الكل، وكان ممكن يعمل حادث تاني.',
              coach: 'النية كويسة والطريقة خطر. اقف في مكان آمن الأول، بلّغ، وبعدين اتحرك بخطة آمنة.' }
          ] }
      ],
      principle: 'تخطيط التحرك: قيادة وأخيرة، مسافات، اتصال وبلاغات، عدّ أفراد — وواحدة تقف، الكل يقف بأمان.',
      source: 'المبدأ: أمثلة ميدانية IFRC (قافلة عربيتين على الأقل، متابعة التحرك وبلاغات منتظمة) ضمن إطار الوصول الآمن — أمثلة عمليات، مش قاعدة عالمية واحدة. المشهد تكييف تدريبي.' },

    { id: 'incident', img: 'assets/safe-scene-incident.webp', title: '٦ · الاقتراب من موقع حادث',
      sit: 'وصلتوا لموقع حادث عربية على الطريق. فيه حطام ومصابين وناس واقفة. الإسعاف لسه في الطريق.',
      beats: [
        { ask: 'أول دقيقة عند الموقع بتحدد سلامة الكل — هتبدأ منين؟',
          opts: [
            { x: 20, y: 56, chip: '🚙 ركن آمن وتقييم', q: 2,
              action: 'أركن العربية الدعم في مكان آمن قبل الموقع، أقيم الخطر (حطام، وقود، حركة مرور)، أأمّن المكان وأطلب الإسعاف ١٢٣ قبل ما أدخل',
              cap: '✅ الموقع اتأمّن، الإسعاف في الطريق، والفريق دخل بخطة ومن غير ما يعرّض نفسه لخطر جديد.',
              coach: 'سلامتك الأول عشان تقدر تساعد. تقييم الخطر وتأمين المكان وطلب الإسعاف قبل الدخول — دي أول خطوة صح.' },
            { x: 78, y: 48, chip: '🏃 الجري للمصاب', q: 0,
              action: 'أجري على طول ناحية المصاب وسط الحطام من غير ما أبص حواليا',
              cap: '❌ وقود مسرب وحطام حاد ومرور لسه شغال… كنت هتبقى مصاب تاني بدل ما تبقى مساعد.',
              coach: 'الاندفاع من غير تقييم بيصنع مصابين جداد. بص، قيّم، أمّن — وبعدين ادخل بسرعة وأمان.' },
            { x: 48, y: 74, chip: '🚧 الركن وسط الطريق', q: 1,
              action: 'أركن العربية في نص الطريق جنب الحادث على طول عشان نبقى قريبين',
              cap: '⚠️ العربية سدت الطريق على الإسعاف اللي جاي، وبقت هي نفسها في خطر المرور.',
              coach: 'القرب مش دايمًا أمان. اركن في مكان آمن يسيب طريق مفتوح للإسعاف وما يعرّضش فريقك لخطر.' }
          ] },
        { ask: 'مصاب مش بيرد ومش بيتنفس طبيعي، وست مصابة جنبه، وناس بتصور وبتزق.',
          opts: [
            { x: 62, y: 62, chip: '❤️ إنعاش فوري وأدوار', q: 2,
              action: 'أبدأ إنعاش فوري للمصاب اللي مش بيتنفس ونكمل لحد ما الإسعاف يوصل، متطوعة ست تساعد الست المصابة، وحد من الفريق يبعد الزحمة والتصوير',
              cap: '✅ الإنعاش شغال من أول لحظة، الست المصابة مع متطوعة، والمكان هدي لحد ما الإسعاف سلّم.',
              coach: 'كده بالظبط. إحنا ما بنكتبش حد «ميؤوس» أبدًا — إنعاش فوري ونفضل شغالين لحد الإسعاف. وتوزيع الأدوار بيحمي الكرامة والأمان.' },
            { x: 82, y: 52, chip: '⏸️ الانتظار من غير تدخل', q: 0,
              action: 'أعتبر المصاب اللي مش بيتنفس حالة منتهية وأركز على الباقيين بس',
              cap: '❌ كل دقيقة من غير إنعاش بتقلل فرصة النجاة… وإحنا ما بنسيبش حد من غير محاولة.',
              coach: 'لأ. عندنا مفيش تصنيف «متوفى/ميؤوس» في الميدان: اللي مش بيتنفس يتصنف «إنعاش فوري» ويتخصص له منقذ لحد الإسعاف.' },
            { x: 38, y: 60, chip: '🛏️ نقل الكل فورًا', q: 1,
              action: 'أنقل كل المصابين بسرعة لعربيتنا من غير تقييم ولا تثبيت',
              cap: '⚠️ النقل العشوائي ممكن يزود إصابات، وعربيتنا عربية دعم مش إسعاف — النقل الطبي شغل الإسعاف.',
              coach: 'عربيتنا دعم، والإسعاف جهة مستقلة للنقل الطبي. قيّم، اعمل الإسعافات الأولية، وسلّم للإسعاف بمعلومات واضحة.' }
          ] }
      ],
      principle: 'أمّن المكان قبل الدخول، اطلب الإسعاف ١٢٣، إنعاش فوري من غير تصنيف «ميؤوس»، ستات يساعدوا ستات، وعربية الهلال دعم مش إسعاف.',
      source: 'المبدأ: تقييم الخطر في إطار الوصول الآمن ICRC + قواعد عمل الهلال الأحمر المصري في اللعبة. المشهد تكييف تدريبي.' }
  ];

  var cur = null;

  function stop() {
    if (!cur) return;
    var s = cur; cur = null; s.dead = true;
    (s.timers || []).forEach(function (t) { clearTimeout(t); });
    try { if (window.C7TT) C7TT.clear(); } catch (e) {}
  }

  function start(container, opts, onDone) {
    stop();
    if (!container) { if (onDone) onDone({ outcome: 'risky', grade: 'poor', score: 0, maxScore: 24, safety: 0, correct: 0, partial: 0, dangerous: 0, aborts: 0 }); return; }
    opts = opts || {};
    var spk = opts.speaker || { name: 'القائدة حنين', neutral: 'haneen-focus.webp', serious: 'haneen-serious.webp', proud: 'haneen-proud.webp', celebrate: 'haneen-celebrate.webp' };
    var S = { dead: false, timers: [], scen: 0, beat: 0, score: 0, safety: 100,
              correct: 0, partial: 0, dangerous: 0, aborts: 0, locked: false, finished: false };
    cur = S;
    var maxScore = SCEN.length * 2 * 2;

    function later(fn, ms) { var t = setTimeout(function () { if (!S.dead) fn(); }, ms); S.timers.push(t); return t; }
    function q(id) { return container.querySelector('#' + id); }

    function coach(text, mood) {
      var img = q('safeCoachImg'), txt = q('safeCoachTxt');
      if (img) img.src = 'assets/' + (mood === 'proud' ? (spk.proud || spk.neutral) :
        mood === 'celebrate' ? (spk.celebrate || spk.proud || spk.neutral) :
        mood === 'serious' ? (spk.serious || spk.neutral) : spk.neutral);
      if (txt) txt.textContent = text;
    }
    function meter() {
      var f = q('safeMeterFill'), v = q('safeMeterVal');
      if (f) { f.style.width = S.safety + '%';
        f.style.background = S.safety >= 70 ? 'var(--ok,#2fbf71)' : S.safety >= 45 ? '#f5a623' : 'var(--bad,#ff5040)'; }
      if (v) v.textContent = AR(S.safety) + '٪';
    }
    function prog() {
      var p = q('safeProg'); if (!p) return;
      p.innerHTML = SCEN.map(function (_, i) {
        return '<i class="' + (i < S.scen ? 'done' : i === S.scen ? 'on' : '') + '"></i>';
      }).join('');
    }
    function shell(inner) {
      container.innerHTML =
        '<div class="card safe-wrap"><h3 style="margin-top:0">🛡️ السلامة والوصول الآمن أثناء الطوارئ</h3>' +
        '<div class="safe-prog" id="safeProg"></div>' + inner +
        '<div class="safe-meter"><div class="m-head"><span>🛡️ مؤشر السلامة</span><span id="safeMeterVal"></span></div>' +
        '<div class="m-bar"><div class="m-fill" id="safeMeterFill"></div></div></div>' +
        '<div class="haneen-row safe-coach"><img id="safeCoachImg" src="assets/' + spk.neutral + '" alt="">' +
        '<div class="bubble"><div class="who">' + esc(spk.name || 'القائدة حنين') + '</div>' +
        '<div class="txt" id="safeCoachTxt"></div></div></div></div>';
      prog(); meter();
    }

    function intro() {
      shell(
        '<div class="safe-stage"><img class="safe-scene" src="assets/safe-scene-checkpoint.webp" alt="">' +
        '<div class="safe-cap on">السلامة مش الصديري… السلامة إن الناس تعرفك وتثق فيك، وشكلك واضح، واتصالك شغال، وتعرف إمتى تقف وترجع.</div></div>' +
        '<div class="safe-debrief"><b>قبل أي تحرك اسأل ٤ أسئلة:</b><br>' +
        '١) إيه الخطر؟ &nbsp; ٢) مين ممكن يأثر على وصولنا؟<br>' +
        '٣) إيه اللي يقلل الخطر؟ &nbsp; ٤) إمتى نوقف ونرجع؟<br>' +
        '<span class="src">٦ مواقف ميدانية، قرارين في كل موقف. دوس على المكان أو الشخص اللي هتتحرك ناحيته — أول دوسة تعرض الإجراء بالظبط، والتانية تأكيد. الرجوع الصح نجاح، مش فشل.</span></div>' +
        '<button class="btn btn-red" id="safeStart">ابدأ المواقف 🛡️</button>');
      coach('أهلًا بيك في مهارة الوصول الآمن. هتمشي مع الفريق في ٦ مواقف، وكل قرار هيبان أثره في المشهد ومؤشر السلامة. جاهز؟', 'neutral');
      q('safeStart').onclick = function () { snd('click'); S.scen = 0; S.beat = 0; scene(); };
    }

    function scene() {
      var sc = SCEN[S.scen], bt = sc.beats[S.beat];
      S.locked = false;
      shell(
        '<p style="font-weight:800;margin:0 0 4px">' + esc(sc.title) + ' <span style="color:var(--muted);font-weight:700">· قرار ' + AR(S.beat + 1) + ' من ٢</span></p>' +
        '<p style="line-height:1.85;margin:0 0 10px">' + esc(S.beat === 0 ? sc.sit : bt.ask) + '</p>' +
        (S.beat === 0 ? '<p style="line-height:1.85;margin:0 0 10px;font-weight:700">' + esc(bt.ask) + '</p>' : '') +
        '<div class="safe-stage" id="safeStage"><img class="safe-scene" src="' + sc.img + '" alt="">' +
        '<div class="safe-vig"></div><div id="safeZones"></div>' +
        '<div class="safe-cap" id="safeCap"></div></div>' +
        '<div id="safeNext"></div>' +
        '<button class="btn btn-dark safe-txtbtn" id="safeTxtToggle">الاختيارات نصيًا</button>' +
        '<div id="safeTxtOpts" class="hidden"></div>');
      coach(S.beat === 0 ? 'بص على المشهد كويس قبل ما تدوس. إيه الخطر؟ وإيه اللي يقلله؟' :
        'الموقف اتطور… راجع الخطر من تاني قبل القرار الجاي.', 'neutral');

      var zones = q('safeZones'), txtBox = q('safeTxtOpts');
      bt.opts.forEach(function (o, i) {
        var b = document.createElement('button');
        b.className = 'safe-zone'; b.type = 'button';
        b.style.left = clamp(o.x, 19, 81) + '%'; b.style.top = o.y + '%';
        b.textContent = o.chip;
        b.setAttribute('aria-label', o.action);
        zones.appendChild(b);
        var tb = document.createElement('button');
        tb.className = 'btn btn-dark'; tb.type = 'button'; tb.textContent = o.action;
        txtBox.appendChild(tb);
        [b, tb].forEach(function (elBtn, k) {
          if (window.C7TT) C7TT.arm(elBtn, {
            key: 'safe:' + sc.id + ':' + S.beat + ':' + i + (k ? ':txt' : ''),
            action: o.action,
            valid: function () { return !S.dead && !S.locked && document.contains(elBtn); }
          });
          elBtn.onclick = function () { pick(o, b, tb); };
        });
      });
      q('safeTxtToggle').onclick = function () {
        snd('click'); txtBox.classList.toggle('hidden');
      };
    }

    function pick(o, zoneBtn, txtBtn) {
      if (S.locked || S.dead) return;
      S.locked = true;
      try { if (window.C7TT) C7TT.clear(); } catch (e) {}
      S.score += o.q;
      if (o.q === 2) { S.correct++; S.safety = clamp(S.safety + 4, 0, 100); if (o.abort) S.aborts++; }
      else if (o.q === 1) { S.partial++; S.safety = clamp(S.safety - 8, 0, 100); }
      else { S.dangerous++; S.safety = clamp(S.safety - 18, 0, 100); }
      snd(o.q === 2 ? 'correct' : o.q === 1 ? 'click' : 'wrong');
      buzz(o.q === 2 ? 30 : o.q === 0 ? 120 : 50);

      var stage = q('safeStage');
      if (stage) {
        stage.classList.add(o.q === 2 ? 'fx-good' : o.q === 1 ? 'fx-part' : 'fx-bad');
        var burst = document.createElement('div');
        burst.className = 'safe-burst';
        burst.style.left = o.x + '%'; burst.style.top = Math.max(12, o.y - 14) + '%';
        burst.textContent = o.q === 2 ? (o.abort ? '🛡️' : '✅') : o.q === 1 ? '⚠️' : '🚨';
        stage.appendChild(burst);
      }
      container.querySelectorAll('.safe-zone').forEach(function (z) { z.disabled = true; });
      if (zoneBtn) zoneBtn.classList.add(o.q === 2 ? 'done-good' : o.q === 1 ? 'done-part' : 'done-bad');
      if (txtBtn) txtBtn.disabled = true;
      var cap = q('safeCap');
      if (cap) { cap.textContent = o.cap; cap.classList.add('on'); }
      coach(o.coach, o.q === 2 ? (o.abort ? 'celebrate' : 'proud') : o.q === 1 ? 'neutral' : 'serious');
      meter();

      var lastBeat = S.beat >= SCEN[S.scen].beats.length - 1;
      var nx = q('safeNext');
      later(function () {
        if (!nx) return;
        nx.innerHTML = '<button class="btn btn-red" id="safeGo">' +
          (lastBeat ? 'خلاصة الموقف ←' : 'القرار اللي بعده ←') + '</button>';
        q('safeGo').onclick = function () {
          snd('click');
          if (!lastBeat) { S.beat++; scene(); } else debrief();
        };
      }, 900);
    }

    function debrief() {
      var sc = SCEN[S.scen];
      var last = S.scen >= SCEN.length - 1;
      shell(
        '<div class="safe-stage"><img class="safe-scene" src="' + sc.img + '" alt="">' +
        '<div class="safe-cap on">' + esc(sc.title) + ' — خلص</div></div>' +
        '<div class="safe-debrief"><b>المبدأ اللي اتدربت عليه:</b><br>' + esc(sc.principle) +
        '<span class="src">' + esc(sc.source) + '</span></div>' +
        '<button class="btn btn-red" id="safeGo">' + (last ? 'الخلاصة النهائية ←' : 'الموقف اللي بعده ←') + '</button>');
      coach(last ? 'خلصت المواقف الستة. تعالى نشوف الصورة الكاملة.' :
        'خد نفس، وراجع المبدأ… الموقف الجاي خطر مختلف، بس الأسئلة الأربعة هي هي.', 'proud');
      q('safeGo').onclick = function () {
        snd('click');
        if (last) finale(); else { S.scen++; S.beat = 0; scene(); }
      };
    }

    function result() {
      var grade = (S.score >= 20 && S.safety >= 70) ? 'great' :
                  (S.score >= 13 && S.safety >= 40) ? 'mid' : 'poor';
      return { outcome: grade === 'poor' ? 'risky' : 'safe', grade: grade,
               score: S.score, maxScore: maxScore, safety: S.safety,
               correct: S.correct, partial: S.partial, dangerous: S.dangerous, aborts: S.aborts };
    }

    function finale() {
      var r = result();
      shell(
        '<div class="safe-debrief" style="margin-top:0"><b>الخلاصة:</b><br>' +
        'قرارات صح: ' + AR(r.correct) + ' · قرارات ناقصة: ' + AR(r.partial) +
        ' · قرارات خطرة: ' + AR(r.dangerous) + '<br>' +
        'مرات اخترت الرجوع/الوقف الصح: ' + AR(r.aborts) + ' — وكل مرة فيهم كانت نجاح، مش انسحاب من المسؤولية.<br>' +
        'السلامة مش الصديري… السلامة قبول وهوية واضحة واتصال شغال وتقييم خطر، ومعرفة إمتى تقف وترجع.' +
        '<span class="src">دي بداية تدريبية مستوحاة من إطار الوصول الآمن للجنة الدولية للصليب الأحمر (ICRC Safer Access) وأمثلة ميدانية للاتحاد الدولي (IFRC)، ومش بديل عن تدريب Stay Safe ولا عن تعليمات فرعك. التدريب الحقيقي مع فرعك — اسأل قيادة الفرع عن Stay Safe.</span></div>' +
        '<button class="btn btn-red" id="safeDone">شوف نتيجتك 🛡️</button>');
      coach(r.grade === 'great' ? 'شغل قائد ميداني بجد. عرفت إمتى تتقدم وإمتى تقف — ودي أصعب مهارة.' :
            r.grade === 'mid' ? 'أساس كويس، ولسه فيه قرارات محتاجة تثبيت. راجع الخلاصات وجرّب تاني.' :
            'المهم إنك شفت أثر كل قرار في المشهد. راجع المبادئ وجرّب تاني بهدوء — السلامة بتتبني بالتكرار.',
            r.grade === 'great' ? 'celebrate' : r.grade === 'mid' ? 'proud' : 'serious');
      q('safeDone').onclick = function () {
        if (S.finished) return; S.finished = true; snd('click');
        var res = result(); stop();
        if (onDone) onDone(res);
      };
    }

    intro();
  }

  window.C7SAFE = { start: start, stop: stop, active: function () { return !!cur; } };
})();
