/* CODE 7 — لعب جماعي تعاوني (CO-OP): متطوعين في حادث واحد مشترك، أدوار متشابكة.
   Module: coop.js — self-contained. Screen: scr-coop, body: coopBody, button: btnCoop.
   Transport: Supabase Realtime BROADCAST + PRESENCE (sb.channel) — NO tables needed.
   If the channel cannot subscribe (~6s timeout / error) or `sb` is missing, the module
   falls back seamlessly to LOCAL SIMULATION with bot teammates, honestly labelled in the UI.
   Session-local only, except the player's share of the team score via window.c7Award (guarded). */
(function () {
  /* ================= bootstrap: screen + button (created if the page lacks them) ================= */
  try {
    if (!document.getElementById('scr-coop')) {
      var sec = document.createElement('section');
      sec.id = 'scr-coop'; sec.className = 'screen hidden';
      sec.innerHTML = '<div class="topbar"><div class="brand"><img src="assets/logo.png" alt=""> لعب جماعي تعاوني</div>' +
        '<button class="icon-btn" id="btnCoopExit">✕</button></div><div id="coopBody"></div>';
      var app = document.getElementById('app'); if (app) app.appendChild(sec);
    }
    if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-coop') === -1) SCREENS.push('scr-coop');
    if (!document.getElementById('btnCoop')) {
      var grid = document.querySelector('#scr-home .menu-grid');
      if (grid) {
        var bb = document.createElement('button');
        bb.id = 'btnCoop'; bb.style.gridColumn = '1 / -1';
        bb.innerHTML = '🤝 لعب جماعي تعاوني<small>حادث واحد مشترك · ٣ أدوار متشابكة · غرفة عمليات + فريقين</small>';
        grid.appendChild(bb);
      }
    }
  } catch (e) {}

  try {
    var st = document.createElement('style');
    st.textContent =
      '.coop-status{font-weight:800;font-size:13.5px;padding:9px 12px;border-radius:12px;border:1px solid var(--line);background:#121215;margin-top:12px;line-height:1.8}' +
      '.coop-roles{display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px}' +
      '.coop-role{text-align:right}.coop-role small{display:block;font-weight:400;color:var(--muted);margin-top:2px}' +
      '.coop-role.picked{border-color:var(--red);background:rgba(232,17,45,.13)}' +
      '.coop-role[disabled]{opacity:.45}' +
      '.coop-chip{display:inline-block;padding:7px 11px;border-radius:99px;border:1px solid var(--line);background:#121215;font-size:13.5px;font-weight:700;margin:0 0 7px 7px}' +
      '.coop-chip.me{border-color:var(--red);color:var(--red-hi)}' +
      '.coop-chip.bot{opacity:.75;border-style:dashed}' +
      '.coop-wait{padding:9px 0;border-top:1px solid var(--line);font-size:14.5px;line-height:1.8}' +
      '.coop-wait:first-of-type{border-top:none}' +
      '.coop-code{font-size:34px;font-weight:800;letter-spacing:6px;text-align:center;direction:ltr;color:var(--gold)}' +
      '.coop-barwrap{height:12px;background:#26262c;border-radius:99px;overflow:hidden;margin-top:6px}' +
      '.coop-bar{height:100%;border-radius:99px;transition:width .6s ease,background .3s}' +
      '@keyframes coopPulse{from{opacity:1}to{opacity:.45}}' +
      '.coop-live-dot{animation:coopPulse 1.1s ease-in-out infinite alternate}';
    document.head.appendChild(st);
  } catch (e) {}

  /* ================= helpers ================= */
  function $(id) { try { return (typeof el === 'function') ? el(id) : document.getElementById(id); } catch (e) { return document.getElementById(id); } }
  function ar(n) { try { return AR(n); } catch (e) { return String(n); } }
  function escHtml(x) {
    try { if (typeof esc === 'function') return esc(x); } catch (e) {}
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function myName() { try { if (typeof ME !== 'undefined' && ME && ME.name) return String(ME.name); } catch (e) {} return 'متطوع'; }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  function body() { return $('coopBody'); }
  async function awardShare(n) {
    try { if (typeof window !== 'undefined' && typeof window.c7Award === 'function') return await window.c7Award(n); } catch (e) {}
    return 0;
  }
  function noteTxt(n) { return n > 0 ? '+' + ar(n) + ' نقطة لحسابك (حصتك من نتيجة الفريق)' : 'وصلت سقف النقاط الحرة النهارده — حصتك اتحسبت في نتيجة الفريق بس'; }

  /* ================= data: roles + the shared incident ================= */
  var ROLES = {
    ops:    { icon: '🎧', label: 'غرفة العمليات', short: 'العمليات', desc: 'التنسيق والبلاغات والمستشفيات — عينك على الصورة كلها' },
    fieldA: { icon: '🚑', label: 'فريق ميداني',   short: 'الميداني', desc: 'التأمين والعلاج المباشر للمصاب الحرج في المكان' },
    fieldB: { icon: '🧰', label: 'فريق الدعم',    short: 'الدعم',    desc: 'نقطة الفرز والدعم النفسي ومرافقة الأهالي' }
  };
  var ROLE_ORDER = ['ops', 'fieldA', 'fieldB'];
  var BOT_NAMES = { ops: 'أحمد', fieldA: 'خالد', fieldB: 'سارة' };

  var PHASES = [
    {
      title: 'المرحلة ١ — البلاغ والتقييم',
      scene: 'الساعة ٩ بالليل. بلاغ عاجل: ميكروباص انقلب على طريق شرم–دهب. ٨ مصابين متناثرين حوالين العربية، واحد منهم بينزف نزيف شديد من فخده وده «المصاب الحرج» اللي حياته في إيدين الفريق. طفل صغير بيبكي وأمه في حالة ذعر. الطريق شغال في الاتجاهين والدنيا ضلمة. كل دور يقرر في نفس الوقت — وقراراتكم بتأثر في بعض.',
      roles: {
        ops: { prompt: 'أنت غرفة العمليات. أول قرار: تتحرك بإيه؟',
          options: [
            { t: 'إرسال فريقين (ميداني + دعم) وتجهيز المستشفى وتنبيه الإسعاف ١٢٣', pts: 10 },
            { t: 'إرسال فريق واحد بس دلوقتي ونشوف', pts: 3 },
            { t: 'انتظار تأكيد إضافي من مصدر تاني قبل ما نتحرك', pts: 0 }
          ] },
        fieldA: { prompt: 'أنت الفريق الميداني ووصلت أول واحد. أول خطوة؟',
          options: [
            { t: 'تأمين المكان أولاً: مثلثات تحذير، إبعاد الناس، والتأكد إن الطريق آمن قبل ما نقرب', pts: 10 },
            { t: 'الدخول المباشر للعلاج فورًا من غير تأمين — كل ثانية بتفرق', pts: 0 },
            { t: 'انتظار إغلاق الطريق بالكامل قبل أي اقتراب من المصابين', pts: 5 }
          ] },
        fieldB: { prompt: 'أنت فريق الدعم. أول ما توصل تعمل إيه؟',
          options: [
            { t: 'تجهيز نقطة فرز آمنة بعيد عن حركة الطريق واستقبال المصابين فيها', pts: 10 },
            { t: 'توزيع المياه على الركاب الواقفين حوالين الحادث', pts: 4 },
            { t: 'تصوير الحادث ونشره على صفحة الفرع عشان الناس تعرف', pts: 0 }
          ] }
      },
      fb: {
        good: 'برافو يا فريق. دي بداية شغل محترفين: تحرك كامل، مكان متأمّن، ونقطة فرز جاهزة. كده المصاب الحرج فرصته أحسن بكتير. كمّلوا بنفس التركيز.',
        mid: 'بداية مقبولة بس فيها ثغرات. في الميدان القرار الناقص بيتعوّض بصعوبة بعد كده — راجعوا مين عمل إيه واتعلموا منه قبل المرحلة الجاية.',
        bad: 'البداية دي كلفتنا غالي. التأخير أو الدخول من غير تأمين بيحوّل حادث لفوضى، وممكن يزود المصابين بدل ما يقللهم. ركّزوا: المرحلة الجاية فرصة تعويض حقيقية.'
      }
    },
    {
      title: 'المرحلة ٢ — الفرز والعلاج',
      scene: 'نقطة الفرز اشتغلت. المصاب الحرج لسه بينزف من فخده ونبضه بيضعف. أم الطفل منهارة وبتصرخ وعايزة توصل لابنها بأي طريقة. عربيات الإسعاف بدأت توصل وعددها محدود — التنظيم هنا هو الفرق.',
      roles: {
        fieldA: { prompt: 'أنت قدام المصاب الحرج والنزيف شغال. تعالجه إزاي؟',
          options: [
            { t: 'ضغط مباشر على النزيف بشاش نظيف، رباط ضاغط، ورفع الساق ومتابعة النبض', pts: 10 },
            { t: 'أديه مية يشرب عشان يعوّض الدم اللي فقده', pts: 0 },
            { t: 'أحرّكه فورًا للعربية زي ما هو من غير ما أوقف النزيف الأول', pts: 3 }
          ] },
        ops: { prompt: 'عربيات الإسعاف محدودة. تدير دورانها إزاي؟',
          options: [
            { t: 'تنسيق كامل: عربية جاهزة للنقل الحرج، وعربية تانية في الطريق، وبلاغ محدّث للمستشفى', pts: 10 },
            { t: 'نقل الإصابات الخفيفة الأول عشان نفضّي المكان بسرعة', pts: 0 },
            { t: 'عربية واحدة رايحة جاية من غير خطة ولا تنسيق', pts: 4 }
          ] },
        fieldB: { prompt: 'أم الطفل منهارة قدامك. تتعامل معاها إزاي؟',
          options: [
            { t: 'دعم نفسي أولي: انظر–استمع–اربط — أهدّيها، أسمعها، وأربطها بطفلها وبفريق العلاج بمعلومة صادقة', pts: 10 },
            { t: 'أبعدها بالقوة عن المكان عشان ما تعطّلش الشغل', pts: 0 },
            { t: 'أوعدها إن الطفل هيبقى كويس أكيد مهما حصل، عشان تهدى', pts: 3 }
          ] }
      },
      fb: {
        good: 'شغل عالي. النزيف تحت السيطرة، الإسعاف بيتحرك بخطة، والأم بقت سند لطفلها بدل ما تبقى عبء على الفريق. ده هو الشغل الجماعي الصح.',
        mid: 'النص بالنص. المصاب الحرج لسه في منطقة الخطر — العلاج الصح من غير تنسيق (أو العكس) بيضيّع مجهود الفريق. المرحلة الأخيرة هي الحاسمة.',
        bad: 'المرحلة دي وجعتنا. غلطة في علاج النزيف أو في التعامل مع الأهالي بتتضاعف نتيجتها. افتكروا: اضغط على النزيف، نسّق النقل، وادعم الأهل بصدق — من غير وعود كدابة.'
      }
    },
    {
      title: 'المرحلة ٣ — النقل والإخلاء',
      scene: 'الفرز خلص والنزيف اتسيطر عليه مؤقتًا. دلوقتي كل حاجة بتتلخص في النقل: مين يتحرك الأول، يروح فين، ومين يرافق الطفل وأمه. قرار غلط هنا ممكن يضيّع كل اللي اتعمل.',
      roles: {
        ops: { prompt: 'التنسيق مع المستشفيات: تعمل إيه؟',
          options: [
            { t: 'تنسيق مسبق مع مستشفى شرم الدولي وإبلاغها بعدد الحالات وخطورتها قبل الوصول', pts: 10 },
            { t: 'إرسال كل الحالات لأقرب نقطة من غير أي إبلاغ مسبق', pts: 2 },
            { t: 'تقسيم الحالات على مستشفيين حسب الخطورة مع إبلاغ الاتنين', pts: 7 }
          ] },
        fieldA: { prompt: 'ترتيب أولوية النقل؟',
          options: [
            { t: 'المصاب الحرج أولاً، مع مسعف مرافق ومتابعة النزيف طول الطريق', pts: 10 },
            { t: 'الإصابات البسيطة الأول عشان نوصل بسرعة ونرجع', pts: 0 },
            { t: 'نحمّل كل المصابين مرة واحدة في عربية واحدة', pts: 2 }
          ] },
        fieldB: { prompt: 'الطفل هيتنقل وأمه معاه. دورك إيه؟',
          options: [
            { t: 'مرافقة الأم، شرح اللي هيحصل، وربطها بنقطة الاستقبال في المستشفى ومعلومة واضحة عن حالة طفلها', pts: 10 },
            { t: 'ترك الأم لوحدها في مكان الحادث وحد يبقى يبلغها بعدين', pts: 0 },
            { t: 'أديها رقم تليفون المستشفى بس، من غير شرح ولا مرافقة', pts: 4 }
          ] }
      },
      fb: {
        good: 'إخلاء نموذجي. الحرج اتحرك الأول بتنسيق، والمستشفى مستنية، والأم وصلت مع طفلها وهي فاهمة ومطمنة. الفريق كله اشتغل كأنه شخص واحد.',
        mid: 'الإخلاء تم، بس مش بأنضف صورة. في الميدان «وصلنا» مش كفاية — إزاي وصلنا وبحالة إيه هو اللي بيفرق. بصّوا على ملخص المراحل واتعلموا.',
        bad: 'الإخلاء كان أضعف حلقة. نقل من غير تنسيق أو أولويات غلط بيهدّ شغل ساعتين في عشر دقايق. راجعوا القرارات دي كويس قبل ما تلعبوا تاني.'
      }
    }
  ];

  function bestIdx(opts) { var b = 0; for (var i = 1; i < opts.length; i++) if (opts[i].pts > opts[b].pts) b = i; return b; }
  function worstIdx(opts) { var w = 0; for (var i = 1; i < opts.length; i++) if (opts[i].pts < opts[w].pts) w = i; return w; }
  function botChoice(opts) {
    var b = bestIdx(opts);
    if (Math.random() < 0.8) return b;
    var others = []; for (var i = 0; i < opts.length; i++) if (i !== b) others.push(i);
    return others[Math.floor(Math.random() * others.length)];
  }

  /* ================= session state + timer registry ================= */
  var S = null; /* {mode:'live'|'local', code, myRole, isHost, net, roster:{role:{name,bot}}, phase, decisions, bar, teamScore, history, flags, started, phaseLocked, awarded} */
  var timers = [];
  function later(fn, ms) { var id = setTimeout(function () { fn(); }, ms); timers.push(id); return id; }
  function every(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); timers = []; }
  function freshSession() {
    return { mode: 'local', code: null, myRole: null, isHost: false, net: null,
      roster: {}, phase: 0, decisions: {}, bar: 65, teamScore: 0, history: [],
      flags: {}, started: false, phaseLocked: false, awarded: false, connNote: '',
      dropNote: '', droppedEver: {}, startConfirm: false, lastReveal: null };
  }
  function cleanupSession() {
    clearTimers();
    if (S && S.net) { try { S.net.destroy(); } catch (e) {} }
    S = null;
  }

  /* ================= transport: SupaNet (broadcast + presence, no tables) ================= */
  function makeSupaNet(code, name, role, isHost, cb) {
    var handlers = {};
    var channel = null, destroyed = false, settled = false;
    var curRole = role, curReady = false;
    var net = {
      mode: 'live',
      send: function (event, payload) {
        try { if (channel && !destroyed) channel.send({ type: 'broadcast', event: event, payload: payload || {} }); } catch (e) {}
      },
      on: function (event, fn) { handlers[event] = fn; },
      retrack: function (newRole) {
        curRole = newRole;
        try { if (channel) channel.track({ name: name, role: newRole, host: !!isHost, ready: curReady, joined: Date.now() }); } catch (e) {}
      },
      setReady: function (v) {
        curReady = !!v;
        try { if (channel) channel.track({ name: name, role: curRole, host: !!isHost, ready: curReady, joined: Date.now() }); } catch (e) {}
      },
      roster: function () {
        var out = {};
        try {
          var state = channel ? channel.presenceState() : {};
          Object.keys(state).forEach(function (k) {
            (state[k] || []).forEach(function (p) {
              if (p && p.role && ROLES[p.role] && !out[p.role]) out[p.role] = { name: p.name || 'متطوع', bot: false, host: !!p.host, ready: !!p.ready };
            });
          });
        } catch (e) {}
        return out;
      },
      destroy: function () {
        destroyed = true;
        try { if (channel && typeof sb !== 'undefined' && sb && sb.removeChannel) sb.removeChannel(channel); } catch (e) {}
        try { if (channel && channel.unsubscribe) channel.unsubscribe(); } catch (e) {}
        channel = null;
      }
    };
    function fail(reason) { if (!settled) { settled = true; cb.onFail && cb.onFail(reason); } }
    try {
      if (typeof sb === 'undefined' || !sb || typeof sb.channel !== 'function') { fail('no-sb'); return net; }
      channel = sb.channel('code7-coop-' + code, { config: { broadcast: { self: false }, presence: { key: name } } });
      ['phase-decision', 'phase-advance', 'game-start', 'game-end'].forEach(function (ev) {
        channel.on('broadcast', { event: ev }, function (msg) {
          try { if (handlers[ev]) handlers[ev]((msg && msg.payload) || {}); } catch (e) {}
        });
      });
      channel.on('presence', { event: 'sync' }, function () { try { cb.onRoster && cb.onRoster(net.roster()); } catch (e) {} });
      var to = setTimeout(function () { fail('timeout'); }, 6000);
      channel.subscribe(function (status) {
        if (destroyed) return;
        if (status === 'SUBSCRIBED' && !settled) {
          settled = true; clearTimeout(to);
          try { channel.track({ name: name, role: role, host: !!isHost, ready: false, joined: Date.now() }); } catch (e) {}
          cb.onReady && cb.onReady();
        } else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !settled) {
          clearTimeout(to); fail(status);
        }
      });
    } catch (e) { fail('exception'); }
    return net;
  }

  /* ================= transport: LocalNet (bots, same event interface) ================= */
  function makeLocalNet() {
    var handlers = {};
    return {
      mode: 'local',
      send: function (event, payload) { /* local decisions are applied directly by the state machine */ },
      on: function (event, fn) { handlers[event] = fn; },
      emitLocal: function (event, payload) { try { if (handlers[event]) handlers[event](payload || {}); } catch (e) {} },
      retrack: function () {},
      setReady: function () {},
      roster: function () { return {}; },
      destroy: function () {}
    };
  }

  /* ================= shared UI bits ================= */
  function statusLine() {
    if (!S) return '';
    if (S.mode === 'live') return '<div class="coop-status"><span class="coop-live-dot">🟢</span> متصل — غرفة ' + escHtml(S.code || '') + ' · لعب مباشر مع زمايلك</div>';
    var why = S.connNote ? 'الاتصال المباشر غير متاح — بتلعب مع زملاء محاكاة' : 'وضع محلي — بتلعب مع زملاء محاكاة';
    return '<div class="coop-status">🟡 ' + why + ' 🤖</div>';
  }
  function rosterChips() {
    if (!S) return '';
    return ROLE_ORDER.map(function (r) {
      var p = S.roster[r];
      if (!p) return '<span class="coop-chip">' + ROLES[r].icon + ' ' + ROLES[r].label + ': فاضي</span>';
      var cls = 'coop-chip' + (r === S.myRole ? ' me' : '') + (p.bot ? ' bot' : '');
      var readyMark = (p.ready || p.bot) ? ' ✅' : '';
      return '<span class="' + cls + '">' + ROLES[r].icon + ' ' + escHtml(p.name) + readyMark + (p.bot ? ' 🤖' : '') + (r === S.myRole ? ' (أنت)' : '') + '</span>';
    }).join('');
  }
  function barHTML() {
    var v = Math.max(0, Math.min(100, S.bar));
    var col = v >= 70 ? 'var(--ok)' : v >= 45 ? 'var(--gold)' : 'var(--bad)';
    return '<div class="vitals"><div class="v-head"><span>حالة المصاب الحرج</span><span class="v-bpm">' + ar(v) + '٪</span></div>' +
      '<div class="coop-barwrap"><div class="coop-bar" style="width:' + v + '%;background:' + col + '"></div></div></div>';
  }
  function iDriveBots() { return S && (S.mode === 'local' || S.isHost); }
  function botRoles() {
    if (!S) return [];
    return ROLE_ORDER.filter(function (r) { return !S.roster[r] || S.roster[r].bot; });
  }

  /* ================= lobby ================= */
  function lobby() {
    cleanupSession();
    var b = body(); if (!b) return;
    b.innerHTML =
      '<div class="card"><h3>🤝 لعب جماعي تعاوني</h3>' +
      '<p style="line-height:1.9;margin:0">حادث واحد، فريق واحد. أنت وزمايلك هتتقاسموا ٣ أدوار متشابكة: 🎧 غرفة العمليات، 🚑 فريق ميداني، 🧰 فريق دعم. قرار كل واحد فيكم بيأثر في شغل التانيين — وحالة المصاب الحرج هي الحكم.</p></div>' +
      '<button class="btn btn-red" id="cpCreate">🏠 إنشاء غرفة<small style="display:block;font-weight:400">هتاخد كود من ٤ أرقام تديه لزمايلك</small></button>' +
      '<button class="btn btn-dark" id="cpJoin">🔑 انضمام لغرفة<small style="display:block;font-weight:400">بالكود اللي وصلك من زميلك</small></button>' +
      '<button class="btn btn-dark" id="cpLocal">🤖 تدريب محلي<small style="display:block;font-weight:400">من غير غرفة — زمايلك التانيين محاكاة (بوتات)</small></button>' +
      '<p class="footer-note">الاتصال المباشر بيستخدم قنوات Supabase Realtime (بث + حضور) من غير أي جداول. لو الاتصال مش متاح، اللعبة بتكمل تلقائيًا في وضع المحاكاة المحلي وبتقولك كده صراحة.</p>';
    $('cpCreate').onclick = function () { click(); setupFlow('create', String(Math.floor(1000 + Math.random() * 9000))); };
    $('cpJoin').onclick = function () { click(); joinForm(); };
    $('cpLocal').onclick = function () { click(); setupFlow('local', null); };
  }

  function joinForm() {
    var b = body(); if (!b) return;
    b.innerHTML =
      '<div class="card"><h3>🔑 انضمام لغرفة</h3>' +
      '<div class="field"><label>كود الغرفة (٤ أرقام)</label><input id="cpCode" type="text" inputmode="numeric" dir="ltr" maxlength="4" placeholder="0000"></div>' +
      '<div class="msg" id="cpJoinMsg"></div>' +
      '<button class="btn btn-red" id="cpJoinGo">متابعة واختيار الدور</button>' +
      '<button class="btn btn-ghost" id="cpJoinBack">رجوع</button></div>';
    $('cpJoinBack').onclick = function () { click(); lobby(); };
    $('cpJoinGo').onclick = function () {
      var code = ($('cpCode').value || '').replace(/\D/g, '');
      if (code.length !== 4) { $('cpJoinMsg').textContent = 'الكود لازم يكون ٤ أرقام بالظبط.'; $('cpJoinMsg').className = 'msg err'; return; }
      click(); setupFlow('join', code);
    };
  }

  var pendingFlow = null; /* {kind:'create'|'join'|'local', code} */
  function setupFlow(kind, code) {
    pendingFlow = { kind: kind, code: code };
    var b = body(); if (!b) return;
    var head = kind === 'create' ? '🏠 غرفتك جاهزة — الكود: <span class="coop-code">' + escHtml(code) + '</span><span style="font-weight:400;font-size:14px">ادي الكود لزمايلك عشان ينضموا، واختار دورك:</span>'
      : kind === 'join' ? '🔑 انضمام لغرفة <b>' + escHtml(code) + '</b> — اختار دورك:'
      : '🤖 تدريب محلي — اختار دورك، وباقي الأدوار هيلعبها زملاء محاكاة:';
    b.innerHTML = '<div class="card"><h3 style="line-height:1.9">' + head + '</h3><div class="coop-roles">' +
      ROLE_ORDER.map(function (r) {
        return '<button class="btn btn-dark coop-role" data-role="' + r + '">' + ROLES[r].icon + ' ' + ROLES[r].label + '<small>' + ROLES[r].desc + '</small></button>';
      }).join('') + '</div>' +
      '<button class="btn btn-ghost" id="cpRoleBack">رجوع</button></div>';
    $('cpRoleBack').onclick = function () { click(); lobby(); };
    b.querySelectorAll('[data-role]').forEach(function (btn) {
      btn.onclick = function () { click(); enterRoom(pendingFlow.kind, pendingFlow.code, btn.getAttribute('data-role')); };
    });
  }

  function enterRoom(kind, code, role) {
    cleanupSession();
    S = freshSession();
    S.myRole = role;
    S.isHost = (kind === 'create');
    if (kind === 'local') {
      S.mode = 'local';
      S.net = makeLocalNet();
      fillBotRoster();
      wireNetEvents();
      roomScreen();
      return;
    }
    S.mode = 'live'; S.code = code;
    S.roster = {}; S.roster[role] = { name: myName(), bot: false, host: S.isHost, ready: false };
    connectingScreen();
    var netRef = makeSupaNet(code, myName(), role, S.isHost, {
      onReady: function () { if (S) { wireNetEvents(); roomScreen(); } },
      onFail: function () {
        if (!S) return;
        try { S.net.destroy(); } catch (e) {}
        S.mode = 'local'; S.connNote = 'fallback';
        S.net = makeLocalNet();
        fillBotRoster();
        wireNetEvents();
        roomScreen();
      },
      onRoster: function (r) {
        if (!S || S.mode !== 'live') return;
        if (S.started) { handleRosterDuringGame(r); return; }
        mergeLiveRoster(r);
        var rs = $('cpRoster'); if (rs) rs.innerHTML = rosterChips();
        var st = $('cpStart'); if (st) updateStartBtn(st);
      }
    });
    /* a synchronous failure (e.g. no `sb`) may already have installed the local fallback —
       only adopt the SupaNet if we are still in live mode */
    if (S && S.mode === 'live') S.net = netRef;
    else { try { netRef.destroy(); } catch (e) {} }
  }

  function connectingScreen() {
    var b = body(); if (!b) return;
    b.innerHTML = '<div class="card"><h3>📡 بنحاول نتصل بالغرفة ' + escHtml(S.code) + '…</h3>' +
      '<p style="line-height:1.9">لو الاتصال المباشر ما اشتغلش خلال ثواني، هنكمل تلقائيًا بوضع المحاكاة المحلي — من غير ما اللعبة تقف.</p></div>';
  }

  function fillBotRoster() {
    S.roster = {};
    ROLE_ORDER.forEach(function (r) {
      if (r === S.myRole) S.roster[r] = { name: myName(), bot: false, host: S.isHost, ready: false };
      else S.roster[r] = { name: BOT_NAMES[r], bot: true, host: false, ready: true };
    });
  }
  function mergeLiveRoster(live) {
    /* the local player's own ready flag must survive merges (own entry is rebuilt from myName()) */
    var myPrevReady = (S.roster[S.myRole] && !S.roster[S.myRole].bot) ? !!S.roster[S.myRole].ready : false;
    ROLE_ORDER.forEach(function (r) {
      if (live[r]) S.roster[r] = { name: live[r].name, bot: false, host: !!live[r].host, ready: !!live[r].ready };
    });
    /* roles with no human present become bot-filled (labelled) */
    ROLE_ORDER.forEach(function (r) { if (!S.roster[r]) S.roster[r] = { name: BOT_NAMES[r], bot: true, host: false, ready: true }; });
    if (!S.roster[S.myRole] || S.roster[S.myRole].bot) S.roster[S.myRole] = { name: myName(), bot: false, host: S.isHost, ready: myPrevReady };
    else if (myPrevReady) S.roster[S.myRole].ready = true;
  }
  function filledHumanRoles() {
    return ROLE_ORDER.filter(function (r) { return S.roster[r] && !S.roster[r].bot; }).length;
  }
  function readyHumans() {
    return ROLE_ORDER.filter(function (r) { return S.roster[r] && !S.roster[r].bot && S.roster[r].ready; }).length;
  }
  function updateStartBtn(btn) {
    if (!S) return;
    if (readyHumans() >= filledHumanRoles()) S.startConfirm = false;
    if (S.startConfirm) { btn.textContent = '⚠️ فيه لاعبين مش جاهزين — دوس تاني للبدء على أي حال'; return; }
    var n = filledHumanRoles();
    var rn = readyHumans();
    btn.textContent = n >= 2 ? '🚀 ابدأ الحادث (' + ar(rn) + '/' + ar(n) + ' جاهزين)' : '🚀 ابدأ الحادث على أي حال (الباقي 🤖 بوتات)';
  }

  /* ================= drop / resume during a live game ================= */
  function dropNoteInner() {
    if (!S || !S.dropNote) return '';
    return '<div class="card" style="border-color:var(--gold);margin-top:12px"><p style="line-height:1.9;margin:0;font-weight:800">' + escHtml(S.dropNote) + '</p></div>';
  }
  function scheduleBotDecision(r, idx, requireDropped) {
    later(function () {
      if (!S || S.phase !== idx || S.phaseLocked) return;
      if (requireDropped && (!S.roster[r] || !S.roster[r].dropped)) return; /* resumed meanwhile — the human plays their own role */
      var opts = phaseOptionsFor(r, idx);
      if (opts === null) return;
      submitDecision(r, botChoice(opts), { fromBot: true });
    }, 2000 + Math.floor(Math.random() * 3000));
  }
  function scheduleDroppedDecision(r) {
    if (!S || S.mode !== 'live' || !S.started || S.phaseLocked || S.ended) return;
    if (S.decisions[r] !== undefined) return;
    if (phaseOptionsFor(r, S.phase) === null) return;
    scheduleBotDecision(r, S.phase, true);
  }
  function refreshDropUI() {
    if (!S) return;
    /* on the reveal screen, a host drop/resume changes who may advance — re-render it whole */
    if (S.phaseLocked && S.lastReveal && !S.ended) {
      var lr = S.lastReveal;
      renderReveal(lr.ph, lr.phaseScore, lr.raw, lr.capped, lr.delta);
      return;
    }
    var dn = $('cpDropNote'); if (dn) dn.innerHTML = dropNoteInner();
    var w = $('cpWait'); if (w) w.innerHTML = waitHTML();
  }
  function handleRosterDuringGame(live) {
    if (!S || !S.started) return;
    var changed = false;
    ROLE_ORDER.forEach(function (r) {
      var cur = S.roster[r];
      var lv = live[r];
      if (cur && !cur.bot) {
        /* a human who was present is now absent from presence = dropped.
           (own role is never self-marked: a transient presence flicker must not bot-drive the local player) */
        if (!lv && r !== S.myRole) {
          S.roster[r] = { name: cur.name, bot: true, dropped: true, host: !!cur.host, ready: !!cur.ready };
          S.droppedEver[r] = true;
          S.dropNote = '⚠️ ' + cur.name + ' (' + ROLES[r].label + ') خرج من الغرفة — دوره هيتلعب تلقائيًا لحد ما يرجع';
          changed = true;
          scheduleDroppedDecision(r);
        }
      } else if (cur && cur.dropped) {
        if (lv) {
          S.roster[r] = { name: lv.name, bot: false, dropped: false, host: !!lv.host, ready: !!lv.ready };
          S.dropNote = '✅ ' + lv.name + ' رجع للغرفة وكمل دوره';
          changed = true;
        }
      }
    });
    if (changed) refreshDropUI();
  }

  function roomScreen() {
    var b = body(); if (!b) return;
    var isLive = S.mode === 'live';
    var codeLine = isLive ? '<p style="line-height:1.9">كود الغرفة: <b style="letter-spacing:3px" dir="ltr">' + escHtml(S.code) + '</b> — زمايلك يدخلوا بيه ويختاروا أدوارهم.</p>' : '';
    var startArea = '';
    if (isLive && !S.isHost) startArea = '<p style="line-height:1.9;font-weight:800">⏳ في انتظار المضيف يبدأ الحادث… شوف مين جاهز ✅ من الشارات فوق (الأدوار الناقصة هتتملي 🤖 بوتات)</p>';
    else startArea = '<button class="btn btn-red" id="cpStart"></button>' +
      '<p style="line-height:1.9;color:var(--muted);font-size:13.5px">تقدر تبدأ من دورين بشريين على الأقل، أو تبدأ على أي حال — أي دور فاضي هيلعبه بوت 🤖 وهيبان كده في النتائج.</p>';
    var myReady = !!(S.roster[S.myRole] && S.roster[S.myRole].ready);
    b.innerHTML = statusLine() +
      '<div class="card"><h3>🚪 غرفة الانتظار</h3>' + codeLine +
      '<div id="cpRoster">' + rosterChips() + '</div>' +
      '<button class="btn btn-dark" id="cpReady">' + (myReady ? '↩️ إلغاء الجاهزية' : '✅ أنا جاهز') + '</button>' +
      startArea +
      '<button class="btn btn-ghost" id="cpLeave">سيب الغرفة</button></div>';
    var rd = $('cpReady');
    if (rd) rd.onclick = function () {
      click();
      if (!S) return;
      if (!S.roster[S.myRole]) S.roster[S.myRole] = { name: myName(), bot: false, host: S.isHost };
      var v = !S.roster[S.myRole].ready;
      S.roster[S.myRole].ready = v;
      try { if (S.net && S.net.setReady) S.net.setReady(v); } catch (e) {}
      rd.textContent = v ? '↩️ إلغاء الجاهزية' : '✅ أنا جاهز';
      var rs = $('cpRoster'); if (rs) rs.innerHTML = rosterChips();
      var st2 = $('cpStart'); if (st2) updateStartBtn(st2);
    };
    var st = $('cpStart');
    if (st) {
      updateStartBtn(st);
      st.onclick = function () {
        click();
        if (!S) return;
        /* live room with humans not ready: first click arms a confirm, second click starts anyway */
        if (S.mode === 'live' && readyHumans() < filledHumanRoles() && !S.startConfirm) {
          S.startConfirm = true; updateStartBtn(st); return;
        }
        S.startConfirm = false;
        startGame(true);
      };
    }
    $('cpLeave').onclick = function () { click(); lobby(); };
  }

  function wireNetEvents() {
    if (!S || !S.net) return;
    S.net.on('phase-decision', function (p) {
      if (!S || !p || p.phaseIdx !== S.phase) return;
      receiveDecision(p.role, p.choiceIdx, { remote: true, auto: !!p.auto });
    });
    S.net.on('game-start', function () { if (S && !S.started) startGame(false); });
    S.net.on('phase-advance', function (p) {
      if (!S || !S.started || !p) return;
      if (typeof p.nextPhase === 'number' && p.nextPhase === S.phase + 1 && S.phaseLocked) startPhase(p.nextPhase);
    });
    S.net.on('game-end', function () { if (S && S.started && !S.ended) showEnd(); });
  }

  /* ================= game state machine (identical for live + local) ================= */
  function startGame(iAmInitiator) {
    if (!S) return;
    if (S.mode === 'live' && iAmInitiator && !S.isHost) return;
    S.phase = 0; S.decisions = {}; S.bar = 65; S.teamScore = 0; S.history = [];
    S.flags = {}; S.started = true; S.ended = false; S.phaseLocked = false; S.awarded = false;
    S.dropNote = ''; S.droppedEver = {}; S.startConfirm = false; S.lastReveal = null;
    if (S.mode === 'live' && iAmInitiator) { try { S.net.send('game-start', {}); } catch (e) {} }
    startPhase(0);
  }

  function phaseOptionsFor(role, phaseIdx) {
    var ph = PHASES[phaseIdx];
    if (phaseIdx === 1 && role === 'fieldB' && S.flags.singleTeam) return null; /* interlock: team never arrived */
    return ph.roles[role].options;
  }

  function startPhase(idx) {
    clearTimers();
    S.phase = idx; S.decisions = {}; S.phaseLocked = false;
    var ph = PHASES[idx];
    var banners = '';
    if (idx === 1 && S.flags.unsafeEntry) {
      S.bar = Math.max(0, S.bar - 10);
      banners += '<div class="card" style="border-color:var(--bad)"><p style="line-height:1.9;margin:0">⚠️ <b>أثر المرحلة اللي فاتت:</b> الفريق الميداني دخل من غير تأمين، فحصل ارتباك وتأخير حوالين المصاب الحرج وحالته اتدهورت (−' + ar(10) + ' من حالته). الدرس: التأمين أولاً مش رفاهية.</p></div>';
    }
    if (idx === 1 && S.flags.singleTeam) {
      banners += '<div class="card" style="border-color:var(--gold)"><p style="line-height:1.9;margin:0">⚠️ <b>أثر المرحلة اللي فاتت:</b> غرفة العمليات بعتت فريق واحد بس — فريق الدعم ما وصلش أصلًا، وقراره في المرحلة دي «مش متاح»، ونتيجة المرحلة سقفها أقل مهما عملتوا.</p></div>';
    }
    S.phaseBanners = banners;
    renderPhase();
    /* interlock: unavailable role auto-resolves */
    if (idx === 1 && S.flags.singleTeam) {
      later(function () { receiveDecision('fieldB', -1, { auto: true, unavailable: true }); }, 900);
    }
    /* bots decide for bot-filled roles (local mode, or live host drives the bots).
       In live mode EVERY client also drives dropped roles; receiveDecision dedupes by
       role and submitDecision's broadcast is ignored once a decision exists, so the
       first decision wins and multi-driving is safe. `scheduled` prevents the host
       (who already drives dropped roles via botRoles) from double-scheduling. */
    var scheduled = {};
    if (iDriveBots()) {
      botRoles().forEach(function (r) {
        if (phaseOptionsFor(r, idx) === null) return;
        scheduled[r] = true;
        /* dropped roles re-check their dropped flag at fire time, so a player who
           resumes inside the delay window still plays their own role */
        scheduleBotDecision(r, idx, !!(S.roster[r] && S.roster[r].dropped));
      });
    }
    if (S.mode === 'live') {
      ROLE_ORDER.forEach(function (r) {
        if (scheduled[r]) return;
        if (!S.roster[r] || !S.roster[r].dropped) return;
        if (phaseOptionsFor(r, idx) === null) return;
        scheduled[r] = true;
        scheduleBotDecision(r, idx, true);
      });
    }
    startPhaseCountdownWhenReady(idx);
  }

  /* co-op timer gate (2026-12-09): the 45s round timer must not start before
     the player can actually see the scene. On a weak connection the scene
     image can still be loading when the phase renders, and the old code
     started the countdown immediately — the timer could expire before any
     decision was possible. Hold the countdown until this round's scene
     image is ready (loaded, or already cached-complete), and never hold
     longer than a bounded wait: a broken/slow image starts the timer
     anyway after 8s so the round can never freeze. While held the timer
     number shows a loading mark and the fill stays full. Bots, sync and
     the two-tap path are untouched: this only delays the local countdown's
     start; once started it behaves exactly as before. */
  var COOP_TIMER_IMAGE_WAIT_MS = 8000;
  function startPhaseCountdownWhenReady(idx) {
    var n = $('cpTnum'), f = $('cpTfill');
    if (n) n.textContent = '…';
    if (f) f.style.width = '100%';
    var im = null;
    try { var b = body(); im = b ? b.querySelector('.scene-fig img') : null; } catch (e) { im = null; }
    if (!im) { startPhaseCountdown(idx); return; } /* no scene image for this role/phase: nothing to wait for */
    if (im.complete && im.naturalWidth > 0) { startPhaseCountdown(idx); return; } /* cached / already loaded */
    var started = false;
    function go(reason) {
      if (started) return; started = true;
      if (!S || S.phase !== idx || S.phaseLocked) return; /* phase moved on while we waited */
      if (reason === 'fallback') { try { console.warn('[coop] scene image not ready after ' + COOP_TIMER_IMAGE_WAIT_MS + 'ms — starting round timer anyway'); } catch (e) {} }
      startPhaseCountdown(idx);
    }
    im.addEventListener('load', function () { go('load'); });
    im.addEventListener('error', function () { go('error'); });
    later(function () { go('fallback'); }, COOP_TIMER_IMAGE_WAIT_MS);
  }

  function startPhaseCountdown(idx) {
    var left = 45, t0 = Date.now();
    every(function () {
      if (!S || S.phase !== idx || S.phaseLocked) return;
      var f = $('cpTfill'), n = $('cpTnum');
      left = 45 - (Date.now() - t0) / 1000;
      if (f) f.style.width = Math.max(0, left / 45 * 100) + '%';
      if (n) n.textContent = String(Math.max(0, Math.ceil(left)));
      if (left <= 0) {
        clearTimers();
        ROLE_ORDER.forEach(function (r) {
          if (S.decisions[r] === undefined) {
            var opts = phaseOptionsFor(r, idx);
            if (opts === null) receiveDecision(r, -1, { auto: true, unavailable: true });
            else submitDecision(r, worstIdx(opts), { auto: true });
          }
        });
      }
    }, 120);
  }

  function renderPhase() {
    var b = body(); if (!b || !S) return;
    if (window.C7Hotspots) C7Hotspots.clearAll(); // drop any previous phase's scene markers
    var ph = PHASES[S.phase];
    var mine = phaseOptionsFor(S.myRole, S.phase);
    var myBlock;
    if (mine === null) {
      myBlock = '<div class="card" style="border-color:var(--gold)"><h3>' + ROLES[S.myRole].icon + ' دورك: ' + ROLES[S.myRole].label + '</h3>' +
        '<p style="line-height:1.9;margin:0">🚫 <b>مش متاح — الفريق ما وصلش.</b> غرفة العمليات بعتت فريق واحد بس في المرحلة الأولى، فدورك المرحلة دي اتلغى تلقائيًا. تابع زمايلك واتعلم من الأثر ده.</p></div>';
    } else if (S.decisions[S.myRole] !== undefined) {
      myBlock = '<div class="card"><h3>' + ROLES[S.myRole].icon + ' قرارك اتسجل ✅</h3><p style="line-height:1.9;margin:0">مستنيين باقي الفريق…</p></div>';
    } else {
      myBlock = '<div class="card"><h3>' + ROLES[S.myRole].icon + ' دورك: ' + ROLES[S.myRole].label + '</h3>' +
        '<p class="dec-prompt" style="margin-top:4px">' + ph.roles[S.myRole].prompt + '</p>' +
        mine.map(function (o, i) { return '<button class="opt" data-cp="' + i + '">' + escHtml(o.t) + '</button>'; }).join('') + '</div>';
    }
    b.innerHTML = statusLine() +
      '<div id="cpDropNote">' + dropNoteInner() + '</div>' +
      '<div class="card"><h3>🚨 حادث ميكروباص على طريق شرم–دهب</h3><p style="font-weight:800;margin:0 0 6px">' + ph.title + '</p>' +
      '<p style="line-height:1.9;margin:0">' + ph.scene + '</p></div>' +
      (S.phaseBanners || '') + barHTML() +
      '<div class="timer-wrap"><div class="timer-fill" id="cpTfill"></div></div><div class="timer-num" id="cpTnum">45</div>' +
      myBlock +
      '<div class="card"><h3>حالة الفريق</h3><div id="cpWait">' + waitHTML() + '</div></div>';
    if (mine !== null && S.decisions[S.myRole] === undefined) {
      b.querySelectorAll('[data-cp]').forEach(function (btn) {
        btn.onclick = function () { click(); submitDecision(S.myRole, +btn.getAttribute('data-cp'), {}); };
        // two-tap (Mohamed 2026-12-09): a co-op phase decision is broadcast to
        // the whole team and cannot be undone — first tap previews the choice,
        // second tap submits it through the existing path. Only the local
        // player's own buttons are gated; bot/auto decisions are untouched.
        if (window.C7TT) {
          var ci = +btn.getAttribute('data-cp');
          C7TT.arm(btn, { key: 'coop:' + S.phase + ':' + S.myRole + ':' + ci, action: btn.textContent,
            valid: function () { return !!S && S.decisions[S.myRole] === undefined && !S.phaseLocked; } });
        }
      });
      // scenify (2026-12-09): the role's decision plays in-scene — a scene
      // image from this role's vantage in this phase + two-tap hotspots.
      // The broadcast path is untouched: a confirmed hotspot calls the same
      // submitDecision() the buttons call. Text stays behind the toggle.
      try {
        if (window.C7Hotspots && C7Hotspots.has('coop-p' + S.phase + '-' + S.myRole, 0)) {
          var card = null;
          b.querySelectorAll('[data-cp]').forEach(function (x) { if (!card) card = x.parentElement; });
          var imgSrc = (S.phase === 1 && S.myRole === 'fieldA')
            ? 'assets/scenes/bank-15.webp'
            : 'assets/scenes/coop-p' + S.phase + '-' + S.myRole + '.webp';
          var fig = document.createElement('div'); fig.className = 'scene-fig';
          var im = document.createElement('img'); im.alt = ''; im.src = imgSrc;
          fig.appendChild(im);
          if (card && card.parentElement) card.parentElement.insertBefore(fig, card);
          var phaseAtAttach = S.phase, roleAtAttach = S.myRole;
          C7Hotspots.attach({ container: fig, epId: 'coop-p' + S.phase + '-' + S.myRole, decIdx: 0,
            actions: mine.map(function (o) { return o.t; }),
            onPick: function (i) {
              if (!S || S.phase !== phaseAtAttach || S.myRole !== roleAtAttach) return;
              if (S.phaseLocked || S.decisions[S.myRole] !== undefined) return;
              click(); submitDecision(S.myRole, i, {});
            }});
          var cpBtns = b.querySelectorAll('[data-cp]');
          cpBtns.forEach(function (x) { x.style.display = 'none'; });
          var tog = document.createElement('button');
          tog.className = 'btn btn-ghost small';
          tog.textContent = '✋ الاختيارات نصيًا';
          tog.style.marginTop = '10px';
          tog.onclick = function () {
            click();
            var showOpts = cpBtns[0] && cpBtns[0].style.display === 'none';
            cpBtns.forEach(function (x) { x.style.display = showOpts ? '' : 'none'; });
            tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
          };
          fig.after(tog);
        }
      } catch (e) { /* text buttons remain the fallback */ }
    }
  }

  function waitHTML() {
    return ROLE_ORDER.map(function (r) {
      var p = S.roster[r] || { name: BOT_NAMES[r], bot: true };
      var d = S.decisions[r];
      var who = ROLES[r].icon + ' ' + ROLES[r].label + ' (' + escHtml(p.name) + (p.bot ? ' 🤖' : '') + ')';
      if (d === undefined) return '<div class="coop-wait">⏳ في انتظار قرار ' + ROLES[r].label + '…</div>';
      if (d.unavailable) return '<div class="coop-wait">🚫 ' + who + ': مش متاح — الفريق ما وصلش</div>';
      return '<div class="coop-wait">✅ ' + who + ': قرر' + (d.auto ? ' (تلقائي — الوقت خلص)' : '') + '</div>';
    }).join('');
  }

  function submitDecision(role, choiceIdx, opts) {
    if (!S || S.phaseLocked || S.decisions[role] !== undefined) return;
    receiveDecision(role, choiceIdx, opts || {});
    if (S.mode === 'live' && S.net) {
      try { S.net.send('phase-decision', { role: role, phaseIdx: S.phase, choiceIdx: choiceIdx, auto: !!(opts && opts.auto) }); } catch (e) {}
    }
  }

  function receiveDecision(role, choiceIdx, opts) {
    if (!S || !ROLES[role] || S.phaseLocked) return;
    if (S.decisions[role] !== undefined) return;
    opts = opts || {};
    S.decisions[role] = { choiceIdx: choiceIdx, auto: !!opts.auto, unavailable: !!opts.unavailable };
    var w = $('cpWait'); if (w) w.innerHTML = waitHTML();
    if (role === S.myRole && !opts.unavailable) renderPhase();
    if (ROLE_ORDER.every(function (r) { return S.decisions[r] !== undefined; })) resolvePhase();
  }

  function resolvePhase() {
    if (!S || S.phaseLocked) return;
    S.phaseLocked = true;
    clearTimers();
    var idx = S.phase, ph = PHASES[idx];
    var raw = 0, perRole = {};
    ROLE_ORDER.forEach(function (r) {
      var d = S.decisions[r];
      var opts = phaseOptionsFor(r, idx);
      var pts = (!d || d.unavailable || opts === null || d.choiceIdx < 0) ? 0 : (opts[d.choiceIdx] ? opts[d.choiceIdx].pts : 0);
      perRole[r] = pts; raw += pts;
    });
    var capped = false, phaseScore = raw;
    if (idx === 1 && S.flags.singleTeam && phaseScore > 18) { phaseScore = 18; capped = true; }
    var delta = Math.round(phaseScore / 30 * 24) - 12;
    if (idx === 0 && S.decisions.ops && S.decisions.ops.choiceIdx === 2) delta -= 3; /* waited for confirmation: extra delay cost */
    S.bar = Math.max(0, Math.min(100, S.bar + delta));
    S.teamScore += phaseScore;
    if (idx === 0) {
      if (S.decisions.ops && S.decisions.ops.choiceIdx === 1) S.flags.singleTeam = true;
      if (S.decisions.fieldA && S.decisions.fieldA.choiceIdx === 1) S.flags.unsafeEntry = true;
    }
    S.history.push({ phase: idx, perRole: perRole, phaseScore: phaseScore, raw: raw, capped: capped, delta: delta, barAfter: S.bar,
      picks: ROLE_ORDER.map(function (r) { return { role: r, choiceIdx: S.decisions[r] ? S.decisions[r].choiceIdx : -1, unavailable: !!(S.decisions[r] && S.decisions[r].unavailable), auto: !!(S.decisions[r] && S.decisions[r].auto) }; }) });
    renderReveal(ph, phaseScore, raw, capped, delta);
  }

  function renderReveal(ph, phaseScore, raw, capped, delta) {
    var b = body(); if (!b || !S) return;
    S.lastReveal = { ph: ph, phaseScore: phaseScore, raw: raw, capped: capped, delta: delta };
    var fb = phaseScore >= 24 ? ph.fb.good : phaseScore >= 13 ? ph.fb.mid : ph.fb.bad;
    var isLast = S.phase >= PHASES.length - 1;
    /* host-drop fallback: if no present human carries the host flag, anyone may advance —
       the phase-advance broadcast dedupes (receivers only advance when phaseLocked and
       nextPhase matches), so multiple clickers cannot double-advance. */
    var hostDropped = !ROLE_ORDER.some(function (r) { var p = S.roster[r]; return p && p.host && !p.bot && !p.dropped; });
    var canAdvance = (S.mode === 'local' || S.isHost || hostDropped);
    b.innerHTML = statusLine() +
      '<div id="cpDropNote">' + dropNoteInner() + '</div>' +
      '<div class="card"><h3>' + ph.title + ' — كشف القرارات</h3>' +
      ROLE_ORDER.map(function (r) {
        var d = S.decisions[r];
        var p = S.roster[r] || { name: BOT_NAMES[r], bot: true };
        var head = ROLES[r].icon + ' <b>' + ROLES[r].label + '</b> (' + escHtml(p.name) + (p.bot ? ' 🤖' : '') + ')';
        if (!d || d.unavailable) return '<div class="coop-wait">🚫 ' + head + ': مش متاح — الفريق ما وصلش (٠ نقطة)</div>';
        var opts = PHASES[S.phase].roles[r].options;
        var o = opts[d.choiceIdx];
        var pts = o ? o.pts : 0;
        var mark = pts >= 10 ? '✅' : pts >= 4 ? '🟡' : '❌';
        return '<div class="coop-wait">' + mark + ' ' + head + ': «' + escHtml(o ? o.t : '') + '» — ' + ar(pts) + ' نقطة' + (d.auto ? ' (تلقائي — الوقت خلص)' : '') + '</div>';
      }).join('') +
      '<p style="line-height:1.9;font-weight:800">نتيجة المرحلة: ' + ar(phaseScore) + ' / ' + ar(30) + (capped ? ' (كانت ' + ar(raw) + ' بس اتسقفت عشان فريق الدعم ما وصلش)' : '') +
      ' · حالة المصاب الحرج ' + (delta >= 0 ? 'اتحسنت +' : 'اتدهورت ') + ar(delta) + '</p></div>' +
      barHTML() +
      '<div class="bubble" style="margin-top:14px"><div class="who">القائدة حنين</div><div class="txt" style="line-height:1.9">' + fb + '</div></div>' +
      (canAdvance
        ? '<button class="btn btn-red" id="cpNext">' + (isLast ? '🏁 النتيجة النهائية' : '➡ المرحلة اللي بعدها') + '</button>'
        : '<p style="line-height:1.9;font-weight:800;margin-top:12px">⏳ في انتظار المضيف يكمل للمرحلة اللي بعدها…</p>');
    var nx = $('cpNext');
    if (nx) nx.onclick = function () {
      click();
      if (isLast) {
        if (S.mode === 'live') { try { S.net.send('game-end', {}); } catch (e) {} }
        showEnd();
      } else {
        if (S.mode === 'live') { try { S.net.send('phase-advance', { nextPhase: S.phase + 1 }); } catch (e) {} }
        startPhase(S.phase + 1);
      }
    };
  }

  /* ================= end screen ================= */
  async function showEnd() {
    if (!S || S.ended) return;
    S.ended = true;
    clearTimers();
    var b = body(); if (!b) return;
    var bar = S.bar;
    var outcome = bar >= 70 ? '🏥 المصاب الحرج وصل المستشفى وحالته مستقرة — نجاته مستقرة بفضل شغل الفريق المتناسق. الطفل والأم اتجمعوا في المستشفى، وكل الإصابات اتعامل معاها في وقتها. دي هي قوة الشغل الجماعي.'
      : bar >= 50 ? '🚑 المصاب الحرج نجا، بس حالته لسه حرجة ومحتاج متابعة دقيقة في الرعاية المركزة. الفريق أنقذ الموقف، لكن التنسيق كان ممكن يبقى أسرع وأنضف.'
      : bar >= 30 ? '⚠️ المصاب الحرج اتدهورت حالته أثناء النقل ودخل الرعاية المركزة في وضع صعب. قرارات مترددة أو منفصلة كلفتنا وقت غالي — راجعوا ملخص المراحل.'
      : '💔 نتيجة مؤلمة: المصاب الحرج فقدناه في الطريق للمستشفى. الدرس اللي لازم يفضل: التأمين والفرز والتنسيق من أول دقيقة هما الفرق بين الحياة والموت. راجعوا القرارات وجرّبوا تاني كفريق واحد.';
    var totals = { ops: 0, fieldA: 0, fieldB: 0 };
    S.history.forEach(function (h) { ROLE_ORDER.forEach(function (r) { totals[r] += (h.perRole[r] || 0); }); });
    function contribNote(r) {
      var t = totals[r];
      return t >= 25 ? 'مساهمة ممتازة — قرارات صائبة في أغلب المراحل' : t >= 15 ? 'مساهمة كويسة — مع هفوات تستاهل مراجعة' : 'مساهمة محتاجة تطوير — راجع قرارات الدور ده كويس';
    }
    var recap = S.history.map(function (h) {
      return '<div class="coop-wait"><b>' + PHASES[h.phase].title + '</b>: ' + ar(h.phaseScore) + ' / ' + ar(30) + ' نقطة' + (h.capped ? ' (متسقفة — فريق الدعم ما وصلش)' : '') +
        '<br>' + h.picks.map(function (pk) {
          if (pk.unavailable) return ROLES[pk.role].icon + ' مش متاح';
          var o = PHASES[h.phase].roles[pk.role].options[pk.choiceIdx];
          return ROLES[pk.role].icon + ' «' + escHtml(o ? o.t : '—') + '» (' + ar(o ? o.pts : 0) + ')';
        }).join('<br>') + '</div>';
    }).join('');
    var share = Math.round(S.teamScore / 3);
    b.innerHTML = statusLine() +
      '<div class="card"><h3>🏁 نهاية الحادث — النتيجة الجماعية</h3>' +
      '<p style="line-height:1.95">' + outcome + '</p>' + barHTML() +
      '<p style="font-size:19px;font-weight:800">نتيجة الفريق: ' + ar(S.teamScore) + ' / ' + ar(90) + ' نقطة</p>' +
      ROLE_ORDER.map(function (r) {
        var p = S.roster[r] || { name: BOT_NAMES[r], bot: true };
        var dropMark = (S.droppedEver && S.droppedEver[r]) ? ' (خرج أثناء اللعب — اتكمل تلقائيًا)' : '';
        return '<div class="coop-wait">' + ROLES[r].icon + ' <b>' + ROLES[r].label + '</b> (' + escHtml(p.name) + (p.bot ? ' 🤖 بوت' : '') + (r === S.myRole ? ' — أنت' : '') + '): ' + ar(totals[r]) + ' نقطة — ' + contribNote(r) + dropMark + '</div>';
      }).join('') +
      '<div id="cpAwardNote" style="line-height:1.9;font-weight:800;margin-top:8px">بنحسب حصتك من نتيجة الفريق…</div></div>' +
      '<div class="card"><h3>📋 ملخص المراحل</h3>' + recap + '</div>' +
      '<button class="btn btn-red" id="cpAgain">🔄 العب تاني</button>' +
      '<button class="btn btn-dark" id="cpBackLobby">رجوع</button>';
    if (!S.awarded) {
      S.awarded = true;
      var g = await awardShare(share);
      var an = $('cpAwardNote');
      if (an) an.textContent = 'حصتك من نتيجة الفريق: ' + ar(share) + ' نقطة — ' + noteTxt(g);
    } else {
      var an2 = $('cpAwardNote'); if (an2) an2.textContent = 'حصتك من نتيجة الفريق: ' + ar(share) + ' نقطة (اتحسبت مرة واحدة).';
    }
    var ag = $('cpAgain');
    if (ag) ag.onclick = function () {
      click();
      if (S.mode === 'live' && !S.isHost) { ag.disabled = true; ag.textContent = '⏳ في انتظار المضيف يبدأ جولة جديدة…'; return; }
      startGame(true);
    };
    var bk = $('cpBackLobby');
    if (bk) bk.onclick = function () { click(); lobby(); };
  }

  /* ================= wiring + exit cleanup ================= */
  try {
    var btn = $('btnCoop');
    if (btn) btn.onclick = function () {
      click();
      try { lobby(); } catch (e) {}
      try { if (typeof show === 'function') show('scr-coop'); } catch (e) {}
    };
    var exitBtn = $('btnCoopExit');
    if (exitBtn) exitBtn.onclick = function () {
      click(); cleanupSession();
      try { if (typeof show === 'function') show('scr-home'); } catch (e) {}
    };
  } catch (e) {}

  /* clean every timer + the realtime channel whenever the player leaves the co-op screen */
  try {
    if (typeof show === 'function' && !show.__coopWrapped) {
      var prevShow = show;
      var wrapped = function (id) {
        if (id !== 'scr-coop') cleanupSession();
        return prevShow(id);
      };
      wrapped.__coopWrapped = true;
      show = wrapped;
    }
  } catch (e) {}
})();
