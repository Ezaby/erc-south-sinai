/* CODE 7 — خريطة المخيمات والتعاون (Mohamed 2026-12-17)
   «اللي يعمل خيمة تظهر موقعها على الخريطة، وكل المستخدمين يشوفوا مخيمات
   بعض ويتعاونوا كمان.»
   Module: campcoop.js — self-contained IIFE, self-registering (campsim pattern).
   Screen: scr-campcoop, tile: btnCampCoop in «أوضاع ميدانية».
   WHAT SHOWS: display name + camp rank + camp name + indicators only.
   NO phone, NO membership number, NO real user location — the pin sits on the
   game's virtual South Sinai map at a zone the player picks.
   DATA: Supabase tables camp_public / camp_aid / camp_requests /
   camp_goal_contrib (see campcoop-supabase.sql — Mohamed runs it once).
   Until those tables exist the module runs in a clearly-labelled local demo
   mode (my camp + fictional neighbours) so the full UX works; nothing is
   faked as real users. Registration frozen; no points transfer; daily caps
   enforced client-side AND by SQL trigger/constraints. Two-tap confirm for
   sending aid / contributing. No Ez/JARVIS branding. */
(function () {
  'use strict';

  /* ---------- registration ---------- */
  try {
    if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-campcoop') === -1) SCREENS.push('scr-campcoop');
  } catch (e) {}
  try {
    if (!document.getElementById('scr-campcoop')) {
      var sec = document.createElement('section');
      sec.id = 'scr-campcoop'; sec.className = 'screen hidden';
      sec.innerHTML = '<div class="topbar"><div class="brand"><img src="assets/logo.png" alt=""> خريطة المخيمات</div>' +
        '<button class="icon-btn" id="btnQuitCoop" title="رجوع">✕</button></div><div id="coopBody"></div>';
      var anchor = document.getElementById('scr-camp') || document.getElementById('scr-weekly');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      else document.body.appendChild(sec);
      var qb = document.getElementById('btnQuitCoop');
      if (qb) qb.onclick = function () {
        click();
        try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
        try { show('scr-home'); } catch (e) {}
      };
    }
    if (!document.getElementById('btnCampCoop')) {
      var list = document.querySelector('#panel-home .feat-list');
      if (list) {
        var tile = document.createElement('button');
        tile.className = 'feat'; tile.id = 'btnCampCoop';
        tile.innerHTML = '<img class="feat-art" src="assets/camp-map-sunset.webp" alt="" loading="lazy" onerror="this.remove()">' +
          '<span class="feat-shade"></span><span class="feat-chip">تعاون</span>' +
          '<span class="feat-body"><span class="feat-title">🗺️ خريطة المخيمات والتعاون</span>' +
          '<span class="feat-hook">مخيمك يظهر على خريطة جنوب سيناء — زور مخيمات زمايلك وابعت واطلب مساعدة</span></span>';
        var campTile = document.getElementById('btnCamp');
        if (campTile && campTile.nextSibling) list.insertBefore(tile, campTile.nextSibling);
        else list.appendChild(tile);
      }
    }
  } catch (e) {}

  /* ---------- helpers ---------- */
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function ar(n) {
    try { if (typeof AR === 'function') return AR(n); } catch (e) {}
    return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  function good() { try { if (typeof snd === 'function') snd('good'); } catch (e) {} }
  function uid() { try { return (typeof ME !== 'undefined' && ME && ME.userId) ? ME.userId : 'guest'; } catch (e) { return 'guest'; } }
  function myName() { try { return (typeof ME !== 'undefined' && ME && ME.name) ? ME.name : 'متطوع'; } catch (e) { return 'متطوع'; } }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function today() { return new Date().toISOString().slice(0, 10); }
  function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ---------- zones on the virtual South Sinai map ---------- */
  var ZONES = [
    { id: 'ras-sudr', name: 'رأس سدر', x: 104, y: 96 },
    { id: 'abu-zenima', name: 'أبو زنيمة', x: 126, y: 158 },
    { id: 'abu-rudeis', name: 'أبو رديس', x: 140, y: 206 },
    { id: 'el-tor', name: 'الطور', x: 166, y: 288 },
    { id: 'st-catherine', name: 'سانت كاترين', x: 206, y: 214 },
    { id: 'dahab', name: 'دهب', x: 270, y: 264 },
    { id: 'nuweiba', name: 'نويبع', x: 290, y: 190 },
    { id: 'sharm', name: 'شرم الشيخ', x: 240, y: 366 }
  ];
  function zoneOf(id) { return ZONES.filter(function (z) { return z.id === id; })[0] || ZONES[3]; }
  function pinPos(camp, idxInZone, zoneCount) {
    var z = zoneOf(camp.zone), h = hash(camp.user_id);
    if (zoneCount > 1) {
      var ang = (idxInZone / zoneCount) * Math.PI * 2 + (h % 40) / 40;
      var rad = 26 + Math.floor(idxInZone / 6) * 16;
      return { x: z.x + Math.cos(ang) * rad, y: z.y + Math.sin(ang) * rad * 0.78 };
    }
    return { x: z.x + ((h % 17) - 8), y: z.y + (((h >> 5) % 13) - 6) };
  }

  var RES = {
    water:     { icon: '💧', name: 'مياه',    unit: 'لتر',  cap: 1000, steps: [200, 500, 1000] },
    food:      { icon: '🍞', name: 'أكل',     unit: 'حصة',  cap: 200,  steps: [50, 100, 200] },
    blankets:  { icon: '🧣', name: 'بطاطين',  unit: 'بطانية', cap: 40, steps: [10, 20, 40] },
    volunteers:{ icon: '🧑‍🤝‍🧑', name: 'متطوعين', unit: 'متطوع', cap: 4, steps: [1, 2, 4] }
  };
  var DAILY_SENDS = 3;
  var GOAL = { title: 'قافلة موسم السيول', text: 'هدف تعاوني: كل مخيمات جنوب سيناء تجهز قافلة إغاثة قبل موسم السيول.',
               target: { water: 50000, food: 10000, blankets: 2000 } };

  /* ---------- my camp snapshot (from campsim) ---------- */
  var RANK_NAMES = ['قائد خيمة', 'قائد وحدة', 'قائد بلوك', 'قائد قطاع', 'قائد مخيم'];
  function mySnapshot() {
    var snap = lsGet('code7-camp-public-' + uid(), null);
    try {
      var st = window.__campTest && window.__campTest.state && window.__campTest.state();
      if (st && st.buildings) {
        var housing = (st.buildings.housing.level || 0) + (st.buildings.housing2.level || 0);
        var ri = housing >= 6 ? 4 : housing >= 5 ? 3 : housing >= 3 ? 2 : housing >= 2 ? 1 : 0;
        snap = {
          camp_name: st.campName || 'مخيم الهلال الأحمر', rank_name: RANK_NAMES[ri],
          people: st.people || 0, housing: housing, flag_color: st.flagColor || '#e8112d',
          health: Math.round(st.ind.health), morale: Math.round(st.ind.morale),
          safety: Math.round(st.ind.safety), privacy: Math.round(st.ind.privacy)
        };
        snap.avg_ind = Math.round((snap.health + snap.morale + snap.safety + snap.privacy) / 4);
        lsSet('code7-camp-public-' + uid(), snap);
      }
    } catch (e) {}
    if (!snap) {
      var prefs = lsGet('code7-camp-prefs-' + uid(), {});
      var best = lsGet('code7-camp-' + uid(), {});
      snap = { camp_name: prefs.name || 'مخيم الهلال الأحمر', rank_name: 'قائد خيمة', people: 160,
               housing: 1, flag_color: prefs.flag || '#e8112d',
               health: best.best || 70, morale: best.best || 65, safety: best.best || 68, privacy: best.best || 60 };
      snap.avg_ind = Math.round((snap.health + snap.morale + snap.safety + snap.privacy) / 4);
    }
    return snap;
  }
  function myResources() {
    try {
      var st = window.__campTest && window.__campTest.state && window.__campTest.state();
      if (st && st.res) return { live: true, res: st.res };
    } catch (e) {}
    var w = lsGet('code7-coop-wallet-' + uid(), null);
    if (!w) { w = { water: 3000, food: 600, blankets: 120, volunteers: 10, day: today() }; lsSet('code7-coop-wallet-' + uid(), w); }
    if (w.day !== today()) { /* small daily resupply so cooperation never dead-ends */
      w.water += 800; w.food += 150; w.blankets += 20; w.day = today();
      lsSet('code7-coop-wallet-' + uid(), w);
    }
    return { live: false, res: w };
  }
  function spend(resKey, amount) {
    var mine = myResources();
    if ((mine.res[resKey] || 0) < amount) return false;
    mine.res[resKey] -= amount;
    if (!mine.live) lsSet('code7-coop-wallet-' + uid(), mine.res);
    return true;
  }
  function gain(resKey, amount) {
    var mine = myResources();
    mine.res[resKey] = (mine.res[resKey] || 0) + amount;
    if (!mine.live) lsSet('code7-coop-wallet-' + uid(), mine.res);
  }

  /* ---------- data layer: Supabase, with honest local demo fallback ---------- */
  var DEMO_NEIGHBOURS = [
    { user_id: 'demo-1', display_name: 'كريم (تجريبي)', camp_name: 'مخيم الوادي', rank_name: 'قائد وحدة', zone: 'st-catherine', people: 240, housing: 2, flag_color: '#2787b8', health: 78, morale: 74, safety: 80, privacy: 72, avg_ind: 76 },
    { user_id: 'demo-2', display_name: 'سارة (تجريبي)', camp_name: 'مخيم النخل', rank_name: 'قائد بلوك', zone: 'el-tor', people: 420, housing: 3, flag_color: '#2e8b57', health: 84, morale: 81, safety: 79, privacy: 77, avg_ind: 80 },
    { user_id: 'demo-3', display_name: 'عمر (تجريبي)', camp_name: 'مخيم الشاطئ', rank_name: 'قائد خيمة', zone: 'dahab', people: 160, housing: 1, flag_color: '#e8a91c', health: 63, morale: 58, safety: 66, privacy: 55, avg_ind: 61 },
    { user_id: 'demo-4', display_name: 'ليلى (تجريبي)', camp_name: 'مخيم الجبل', rank_name: 'قائد قطاع', zone: 'nuweiba', people: 640, housing: 5, flag_color: '#e8112d', health: 88, morale: 86, safety: 90, privacy: 84, avg_ind: 87 },
    { user_id: 'demo-5', display_name: 'يوسف (تجريبي)', camp_name: 'مخيم الساحل', rank_name: 'قائد وحدة', zone: 'ras-sudr', people: 220, housing: 2, flag_color: '#2787b8', health: 71, morale: 69, safety: 73, privacy: 64, avg_ind: 69 },
    { user_id: 'demo-6', display_name: 'مريم (تجريبي)', camp_name: 'مخيم الأمل', rank_name: 'قائد بلوك', zone: 'sharm', people: 380, housing: 3, flag_color: '#2e8b57', health: 80, morale: 83, safety: 78, privacy: 79, avg_ind: 80 }
  ];
  var DB = { live: null, camps: [], aid: [], requests: [], goal: { water: 0, food: 0, blankets: 0 }, myZone: 'el-tor', hidden: false };

  function demoStore() {
    var d = lsGet('code7-coop-demo-' + uid(), null);
    if (!d) {
      d = { aid: [], requests: [
              { id: 'demo-req-1', requester_id: 'demo-3', resource: 'blankets', amount: 20, note: 'موجة برد جاية ومحتاجين بطاطين للأطفال', fulfilled: false },
              { id: 'demo-req-2', requester_id: 'demo-5', resource: 'water', amount: 500, note: 'التانكر اتأخر يوم', fulfilled: false }
            ],
            goal: { water: 18400, food: 3650, blankets: 740 } };
      lsSet('code7-coop-demo-' + uid(), d);
    }
    return d;
  }
  function saveDemo(d) { lsSet('code7-coop-demo-' + uid(), d); }

  function sbOk() { try { return typeof sb !== 'undefined' && sb && uid() !== 'guest'; } catch (e) { return false; } }

  function loadAll(done) {
    DB.myZone = lsGet('code7-coop-zone-' + uid(), 'el-tor');
    DB.hidden = !!lsGet('code7-coop-hidden-' + uid(), false);
    if (!sbOk()) return loadDemo(done);
    sb.from('camp_public').select('*').limit(200).then(function (r) {
      if (r.error) return loadDemo(done);
      DB.live = true;
      DB.camps = r.data || [];
      var jobs = [
        sb.from('camp_aid').select('*').order('created_at', { ascending: false }).limit(60),
        sb.from('camp_requests').select('*').eq('fulfilled', false).order('created_at', { ascending: false }).limit(40),
        sb.from('camp_goal_contrib').select('resource,amount').limit(2000)
      ];
      Promise.all(jobs.map(function (p) { return Promise.resolve(p).catch(function () { return { data: [] }; }); }))
        .then(function (rs) {
          DB.aid = rs[0].data || []; DB.requests = rs[1].data || [];
          DB.goal = { water: 0, food: 0, blankets: 0 };
          (rs[2].data || []).forEach(function (c) { if (DB.goal[c.resource] != null) DB.goal[c.resource] += c.amount; });
          publishMine(function () { done(); });
        });
    }).catch(function () { loadDemo(done); });
  }
  function loadDemo(done) {
    DB.live = false;
    var d = demoStore();
    DB.camps = DEMO_NEIGHBOURS.slice();
    DB.aid = d.aid; DB.requests = d.requests.filter(function (r) { return !r.fulfilled; });
    DB.goal = d.goal;
    done();
  }
  function myCampRow() {
    var s = mySnapshot();
    return { user_id: uid(), display_name: myName(), camp_name: s.camp_name, rank_name: s.rank_name,
             zone: DB.myZone, people: s.people, housing: s.housing, flag_color: s.flag_color,
             health: s.health, morale: s.morale, safety: s.safety, privacy: s.privacy, avg_ind: s.avg_ind,
             updated_at: new Date().toISOString() };
  }
  function publishMine(done) {
    if (DB.hidden) { if (done) done(); return; }
    var row = myCampRow();
    var i = DB.camps.findIndex(function (c) { return c.user_id === uid(); });
    if (i >= 0) DB.camps[i] = row; else DB.camps.push(row);
    if (DB.live && sbOk()) {
      Promise.resolve(sb.from('camp_public').upsert(row)).catch(function () {}).then(function () { if (done) done(); });
    } else if (done) done();
  }
  function hideMine(done) {
    DB.hidden = true; lsSet('code7-coop-hidden-' + uid(), true);
    DB.camps = DB.camps.filter(function (c) { return c.user_id !== uid(); });
    if (DB.live && sbOk()) Promise.resolve(sb.from('camp_public').delete().eq('user_id', uid())).catch(function () {}).then(done);
    else done();
  }
  function sendsToday() {
    return DB.aid.filter(function (a) {
      return a.sender_id === uid() && String(a.created_at || '').slice(0, 10) === today();
    }).length;
  }

  /* ---------- styles ---------- */
  function injectStyle() {
    if ($('cc-style')) return;
    var st = document.createElement('style'); st.id = 'cc-style';
    st.textContent =
      '.cc-map{width:100%;height:auto;display:block;border-radius:16px;border:1px solid var(--line)}' +
      '.cc-pin{cursor:pointer}.cc-pin circle{stroke:#fff;stroke-width:2}' +
      '.cc-pin text{font-family:inherit;font-weight:800;paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:3px}' +
      '.cc-pulse{animation:ccPulse 1.6s ease-in-out infinite;transform-origin:center;transform-box:fill-box}' +
      '@keyframes ccPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}' +
      '.cc-bar{height:12px;border-radius:99px;background:#26262e;overflow:hidden;margin:6px 0 2px}' +
      '.cc-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#e8112d,#d9a441);transition:width .5s}' +
      '.cc-ind{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;margin-top:10px}' +
      '.cc-ind .lb{display:flex;justify-content:space-between;font-size:13px;color:var(--muted)}' +
      '.cc-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
      '.cc-chip{border:1px solid var(--line);background:#1d1d23;color:var(--ink);border-radius:99px;padding:8px 13px;font-weight:800;font-size:13.5px}' +
      '.cc-chip.sel{background:var(--red);border-color:var(--red);color:#fff}' +
      '.cc-chip:disabled{opacity:.4}' +
      '.cc-row{display:flex;gap:8px;margin-top:10px}.cc-row .btn{flex:1;margin-top:0}' +
      '.cc-note{color:var(--muted);font-size:12.5px;line-height:1.9;margin-top:8px}' +
      '.cc-log{list-style:none;margin:8px 0 0;padding:0;font-size:13.5px;line-height:2}' +
      '.cc-visit-img{width:100%;height:150px;object-fit:cover;border-radius:14px;border:1px solid var(--line)}' +
      '.cc-badge{display:inline-block;background:#26262e;border:1px solid var(--line);border-radius:99px;padding:2px 10px;font-size:12px;font-weight:800;margin-inline-start:6px}' +
      '.cc-toast{position:fixed;inset-inline:16px;bottom:96px;z-index:60;background:#1d1d23;border:1px solid var(--gold);color:var(--ink);' +
      'border-radius:14px;padding:13px 16px;font-weight:800;text-align:center;box-shadow:0 12px 32px rgba(0,0,0,.5)}' +
      '#scr-campcoop{padding:0}#scr-campcoop .topbar{display:none}' +
      '.cc-stage{position:relative;height:100dvh;min-height:560px;margin:0;overflow:hidden;background:linear-gradient(180deg,#11506e,#0a2438)}' +      '.cc-stage svg.cc-map{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0;touch-action:none;cursor:grab}' +      '.cc-stage svg.cc-map:active{cursor:grabbing}' +      '.cc-hud{position:absolute;z-index:5;inset-inline:10px;top:10px;display:flex;flex-direction:column;gap:8px;pointer-events:none}' +      '.cc-hud>*{pointer-events:auto}' +      '.cc-glass{background:rgba(13,16,22,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(217,164,65,.35);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.45);color:#fff}' +      '.cc-titlebar{display:flex;align-items:center;gap:8px;padding:9px 12px}' +      '.cc-titlebar b{font-size:16px;flex:1}' +      '.cc-searchrow{display:flex;gap:8px;padding:8px}' +      '.cc-searchrow input,.cc-searchrow select{flex:1;min-width:0;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:11px;padding:9px 11px;font-family:inherit;font-weight:700}' +      '.cc-searchrow select{flex:0 0 118px}.cc-searchrow option{color:#111}' +      '.cc-layers{display:flex;gap:6px;flex-wrap:wrap;padding:0 2px}' +      '.cc-layer{border:1px solid rgba(255,255,255,.3);background:rgba(13,16,22,.66);color:#fff;border-radius:99px;padding:6px 11px;font-weight:800;font-size:12.5px;backdrop-filter:blur(10px)}' +      '.cc-layer.off{opacity:.42;text-decoration:line-through}' +      '.cc-zoom{position:absolute;z-index:6;inset-inline-end:10px;top:196px;display:flex;flex-direction:column;gap:7px}' +      '.cc-zoom button{width:42px;height:42px;border-radius:13px;border:1px solid rgba(217,164,65,.4);background:rgba(13,16,22,.74);color:#fff;font-size:19px;font-weight:900;backdrop-filter:blur(10px)}' +      '.cc-sheet{position:absolute;z-index:7;inset-inline:8px;bottom:8px;max-height:52dvh;display:flex;flex-direction:column;overflow:hidden}' +      '.cc-sheet.closed{max-height:104px}' +      '.cc-handle{width:52px;height:5px;border-radius:99px;background:rgba(255,255,255,.45);margin:8px auto 2px;border:0;padding:0}' +      '.cc-tabs{display:flex;gap:5px;padding:7px 8px;overflow-x:auto;scrollbar-width:none}' +      '.cc-tab{flex:1 0 auto;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;border-radius:11px;padding:8px 9px;font-weight:800;font-size:12.5px;font-family:inherit}' +      '.cc-tab.sel{background:var(--red);border-color:var(--red)}' +      '.cc-sheetbody{overflow-y:auto;padding:2px 10px 14px;-webkit-overflow-scrolling:touch}' +      '.cc-sheetbody .card{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14);margin:8px 0;color:#fff}' +      '.cc-demo-pill{align-self:flex-start;background:rgba(217,164,65,.92);color:#231a05;border-radius:99px;padding:5px 12px;font-weight:900;font-size:12px}' +      '.cc-flag{animation:ccWave 1.1s ease-in-out infinite;transform-origin:left center;transform-box:fill-box}' +      '@keyframes ccWave{0%,100%{transform:skewY(0deg)}50%{transform:skewY(-7deg)}}' +      '.cc-cloud{animation:ccDrift 46s linear infinite}' +      '.cc-cloud2{animation:ccDrift 70s linear infinite reverse}' +      '@keyframes ccDrift{from{transform:translateX(-70px)}to{transform:translateX(70px)}}' +      '.cc-aidline{stroke-dasharray:5 6;animation:ccFlow 1.2s linear infinite}' +      '@keyframes ccFlow{to{stroke-dashoffset:-22}}' +      '.cc-reqpulse{animation:ccPulse 1.3s ease-in-out infinite;transform-origin:center;transform-box:fill-box}' +      '@media (prefers-reduced-motion:reduce){.cc-cloud,.cc-cloud2,.cc-flag,.cc-aidline{animation:none}}';
    document.head.appendChild(st);
  }
  function toast(t) {
    var old = $('ccToast'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'ccToast'; d.className = 'cc-toast'; d.textContent = t;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3600);
  }

  /* ---------- shared map ---------- */
  function mapSvg() {
    var night = isNight();
    var camps = visibleCamps();
    /* aid routes between real pins */
    var aidLines = '';
    if (LAYERS.aid) {
      aidLines = DB.aid.slice(0, 14).map(function (a) {
        var from = DB.camps.filter(function (c) { return c.user_id === a.sender_id; })[0];
        var to = DB.camps.filter(function (c) { return c.user_id === a.receiver_id; })[0];
        if (!from || !to || from === to) return '';
        var p1 = campPos(from), p2 = campPos(to);
        var mx = (p1.x + p2.x) / 2, my = Math.min(p1.y, p2.y) - 34;
        var d = 'M' + p1.x + ',' + p1.y + ' Q' + mx + ',' + my + ' ' + p2.x + ',' + p2.y;
        return '<path d="' + d + '" fill="none" stroke="#ffd166" stroke-width="2" opacity=".85" class="cc-aidline"/>' +
          '<circle r="3.2" fill="#fff3c4"><animateMotion dur="3.2s" repeatCount="indefinite" path="' + d + '"/></circle>';
      }).join('');
    }
    /* convoy route (cooperative goal) */
    var convoy = '';
    if (LAYERS.goal) {
      var route = 'M104,96 L126,158 L140,206 L166,288 L206,214 L270,264 L290,190';
      convoy = '<path d="' + route + '" fill="none" stroke="#d9a441" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"/>' +
        '<text font-size="15"><animateMotion dur="16s" repeatCount="indefinite" path="' + route + '"/>🚚</text>';
    }
    var reqBy = {};
    DB.requests.forEach(function (r) { reqBy[r.requester_id] = r; });
    var pins = '';
    if (LAYERS.camps) pins = camps.map(function (c) {
      var p = campPos(c), mine = c.user_id === uid();
      var col = mine ? '#d9a441' : (c.flag_color || '#e8112d');
      var req = LAYERS.req && reqBy[c.user_id];
      return '<g class="cc-pin" data-pin="' + esc(c.user_id) + '" transform="translate(' + p.x + ',' + p.y + ')">' +
        '<ellipse cx="0" cy="9" rx="15" ry="4.5" fill="rgba(0,0,0,.35)"/>' +
        (mine ? '<circle r="19" fill="none" stroke="#ffd166" stroke-width="2" class="cc-pulse"/>' : '') +
        '<circle r="' + (mine ? 16 : 13.5) + '" fill="rgba(10,14,20,.55)" stroke="' + col + '" stroke-width="2.4"/>' +
        '<path d="M-8,7 L0,-7 L8,7 Z" fill="#f4ead2" stroke="#8a6a35" stroke-width="1.2"/>' +
        '<path d="M-3.4,7 L0,0.5 L3.4,7 Z" fill="#5d421f"/>' +
        '<line x1="0" y1="-7" x2="0" y2="-15" stroke="#fff" stroke-width="1.6"/>' +
        '<path class="cc-flag" d="M0,-15 L10,-12.6 L0,-10 Z" fill="' + col + '"/>' +
        (req ? '<g class="cc-reqpulse" transform="translate(16,-17)"><circle r="6.5" fill="#e8112d" stroke="#fff" stroke-width="1.6"/>' +
               '<text y="4" text-anchor="middle" font-size="10" fill="#fff" font-weight="900">!</text></g>' : '') +
        '<text y="27" text-anchor="middle" font-size="10.5" fill="#fff">' + esc(String(c.camp_name || '').slice(0, 16)) + '</text>' +
        '<text y="38" text-anchor="middle" font-size="8.6" fill="#ffe1a1">' + esc(c.rank_name || '') + '</text></g>';
    }).join('');
    var cities = ZONES.map(function (z) {
      var east = z.x > 230;
      return (night ? '<circle cx="' + z.x + '" cy="' + z.y + '" r="9" fill="url(#ccGlow)"/>' : '') +
        '<circle cx="' + z.x + '" cy="' + z.y + '" r="2.8" fill="#fff" stroke="rgba(0,0,0,.4)"/>' +
        '<text x="' + (east ? z.x - 7 : z.x + 7) + '" y="' + (z.y - 6) + '" text-anchor="' + (east ? 'end' : 'start') +
        '" font-size="10.5" fill="#fff" font-weight="800" style="paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:3px">' + z.name + '</text>';
    }).join('');
    /* mountain ranges: shaded granite peaks */
    function peaks(list, base, hi) {
      return list.map(function (m) {
        var w = (m[2] || 15) * .72, h = (m[3] || 20) * .72;
        return '<path d="M' + (m[0] - w) + ',' + (m[1] + h * .55) + ' L' + m[0] + ',' + (m[1] - h) + ' L' + (m[0] + w) + ',' + (m[1] + h * .55) + ' Z" fill="' + base + '"/>' +
          '<path d="M' + m[0] + ',' + (m[1] - h) + ' L' + (m[0] + w) + ',' + (m[1] + h * .55) + ' L' + m[0] + ',' + (m[1] + h * .55) + ' Z" fill="' + hi + '" opacity=".55"/>';
      }).join('');
    }
    var mtns = peaks([[172,178,20,30],[196,196,24,38],[222,182,20,32],[186,226,22,34],[214,238,20,30],[238,222,16,26],
                      [158,150,16,24],[246,150,15,24],[256,196,14,22],[230,300,15,24],[206,322,14,22],[150,262,13,20]],
                     night ? '#3d2c33' : '#8a5a3b', night ? '#241a20' : '#5d3a24') +
               peaks([[120,120,12,16],[262,120,12,18],[276,240,11,16],[128,320,11,15]],
                     night ? '#33262c' : '#96684a', night ? '#1f161b' : '#6b452a');
    var roads = '<g fill="none" stroke="' + (night ? 'rgba(255,214,140,.5)' : 'rgba(255,248,230,.75)') + '" stroke-width="2.4" stroke-linecap="round">' +
      '<path d="M104,96 L126,158 L140,206 L166,288 L206,352 L240,366"/>' +
      '<path d="M166,288 L186,250 L206,214 L238,238 L270,264"/>' +
      '<path d="M270,264 L282,228 L290,190"/><path d="M206,214 L248,202 L290,190"/>' +
      '<path d="M240,366 L256,316 L270,264"/></g>' +
      '<g fill="none" stroke="rgba(70,45,20,.55)" stroke-width="1" stroke-dasharray="5 6">' +
      '<path d="M104,96 L126,158 L140,206 L166,288 L206,352 L240,366"/></g>';
    var wadis = '<g fill="none" stroke="' + (night ? 'rgba(120,90,60,.5)' : 'rgba(110,76,40,.5)') + '" stroke-width="3.4" stroke-linecap="round">' +
      '<path d="M206,214 C188,238 176,262 166,288"/><path d="M222,196 C244,214 258,238 270,264"/>' +
      '<path d="M196,196 C176,176 158,158 140,206"/><path d="M238,222 C258,210 276,200 290,190"/></g>';
    var reefs = '';
    [[70,150],[82,210],[98,272],[124,330],[168,392],[300,140],[296,210],[286,286],[258,352],[318,96]].map(function (r) {
      reefs += '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="13" ry="5" fill="rgba(64,224,208,.28)"/>' +
               '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="7" ry="2.6" fill="rgba(160,255,240,.35)"/>';
    });
    var stars = '';
    if (night) { for (var i = 0; i < 46; i++) { var sx = (i * 83) % 400, sy = (i * 47) % 300;
      stars += '<circle cx="' + sx + '" cy="' + sy + '" r="' + (i % 3 ? .9 : 1.5) + '" fill="#fff" opacity="' + (.35 + (i % 5) * .13) + '"/>'; } }
    var clouds = '<g fill="rgba(255,255,255,' + (night ? .07 : .20) + ')">' +
      '<g class="cc-cloud"><ellipse cx="110" cy="70" rx="52" ry="13"/><ellipse cx="142" cy="60" rx="34" ry="11"/></g>' +
      '<g class="cc-cloud2"><ellipse cx="300" cy="130" rx="58" ry="14"/><ellipse cx="268" cy="118" rx="32" ry="10"/></g>' +
      '<g class="cc-cloud"><ellipse cx="180" cy="392" rx="64" ry="14"/></g></g>';
    return '<svg class="cc-map" id="ccMapSvg" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" role="img" aria-label="خريطة مخيمات جنوب سيناء">' +
      '<defs>' +
      '<linearGradient id="ccSea" x1="0" y1="0" x2="1" y2="1">' +
      (night ? '<stop offset="0" stop-color="#0a1e33"/><stop offset=".6" stop-color="#071627"/><stop offset="1" stop-color="#04101e"/>'
             : '<stop offset="0" stop-color="#1b6f8e"/><stop offset=".55" stop-color="#11506e"/><stop offset="1" stop-color="#0a3550"/>') + '</linearGradient>' +
      '<linearGradient id="ccLand" x1="0" y1="0" x2="0" y2="1">' +
      (night ? '<stop offset="0" stop-color="#4a3826"/><stop offset=".55" stop-color="#3a2b1d"/><stop offset="1" stop-color="#2a1f15"/>'
             : '<stop offset="0" stop-color="#dcb877"/><stop offset=".5" stop-color="#c49a58"/><stop offset="1" stop-color="#9a743e"/>') + '</linearGradient>' +
      '<radialGradient id="ccGlow"><stop offset="0" stop-color="rgba(255,205,110,.85)"/><stop offset="1" stop-color="rgba(255,205,110,0)"/></radialGradient>' +
      '<filter id="ccTex"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" result="n"/>' +
      '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35 0 0 0 0 0.24 0 0 0 0 0.1 0 0 0 .16 0"/></filter>' +
      '<clipPath id="ccLandClip"><path d="M70,44 C130,36 250,36 330,46 C326,72 318,98 310,128 C302,160 296,196 290,228 C284,262 276,300 264,338 C254,368 238,404 219,433 C212,443 202,443 194,400 C182,356 164,316 150,288 C134,256 120,216 108,176 C96,136 84,92 70,44 Z"/></clipPath>' +
      '</defs>' +
      '<g id="ccWorld" transform="translate(' + VIEW.x + ',' + VIEW.y + ') scale(' + VIEW.k + ')"><g transform="translate(0,195)">' +
      '<rect x="-400" y="-500" width="1200" height="1500" fill="url(#ccSea)"/>' +
      '<g fill="none" stroke="rgba(140,220,235,.16)" stroke-width="7">' +
      '<path d="M60,60 C90,160 130,300 190,430"/><path d="M340,60 C320,180 290,320 235,430"/></g>' +
      reefs +
      '<path d="M70,44 C130,36 250,36 330,46 C326,72 318,98 310,128 C302,160 296,196 290,228 C284,262 276,300 264,338 C254,368 238,404 219,433 C212,443 202,443 194,400 C182,356 164,316 150,288 C134,256 120,216 108,176 C96,136 84,92 70,44 Z" fill="url(#ccLand)"/>' +
      '<g clip-path="url(#ccLandClip)"><rect x="40" y="30" width="320" height="430" filter="url(#ccTex)"/>' +
      '<ellipse cx="150" cy="130" rx="70" ry="46" fill="rgba(255,232,180,.20)"/>' +
      '<ellipse cx="240" cy="330" rx="66" ry="52" fill="rgba(120,74,34,.22)"/>' +
      wadis + mtns + roads + '</g>' +
      '<path d="M70,44 C130,36 250,36 330,46 C326,72 318,98 310,128 C302,160 296,196 290,228 C284,262 276,300 264,338 C254,368 238,404 219,433 C212,443 202,443 194,400 C182,356 164,316 150,288 C134,256 120,216 108,176 C96,136 84,92 70,44 Z" fill="none" stroke="' + (night ? 'rgba(255,220,160,.35)' : 'rgba(255,246,220,.8)') + '" stroke-width="2"/>' +
      stars + convoy + aidLines + cities + pins + clouds +
      '<text x="34" y="260" font-size="12.5" fill="rgba(255,255,255,.75)" font-weight="800" transform="rotate(-72 34 260)">خليج السويس</text>' +
      '<text x="370" y="240" font-size="12.5" fill="rgba(255,255,255,.75)" font-weight="800" transform="rotate(72 370 240)">خليج العقبة</text>' +
      '<text x="200" y="458" text-anchor="middle" font-size="11" fill="rgba(255,255,255,.7)" font-weight="800">البحر الأحمر · رأس محمد</text>' +
      '</g></g></svg>';
  }

  function indBars(c) {
    var rows = [['❤️ الصحة', c.health], ['😊 الرضا', c.morale], ['🛡️ الأمان', c.safety], ['🔒 الخصوصية', c.privacy]];
    return '<div class="cc-ind">' + rows.map(function (r) {
      return '<div><div class="lb"><span>' + r[0] + '</span><b>' + ar(r[1] || 0) + '%</b></div>' +
        '<div class="cc-bar"><i style="width:' + Math.max(0, Math.min(100, r[1] || 0)) + '%"></i></div></div>';
    }).join('') + '</div>';
  }
  function campCard(c, mine) {
    return '<div class="card" id="ccVisit">' +
      '<img class="cc-visit-img" src="assets/camp-map-day.webp" alt="" loading="lazy" onerror="this.remove()">' +
      '<h3 style="margin:12px 0 2px">⛺ ' + esc(c.camp_name) +
      '<span class="cc-badge">' + esc(c.rank_name) + '</span>' +
      (mine ? '<span class="cc-badge" style="border-color:var(--gold);color:var(--gold)">مخيمك</span>' : '') + '</h3>' +
      '<p class="cc-note" style="margin-top:2px">القائد: ' + esc(c.display_name) + ' · قرب ' + zoneOf(c.zone).name +
      ' · ' + ar(c.people || 0) + ' نازح · متوسط المؤشرات ' + ar(c.avg_ind || 0) + '%</p>' +
      indBars(c) +
      (mine ? '' :
        '<div class="cc-row"><button class="btn btn-red" data-cc="aid-open" data-to="' + esc(c.user_id) + '">🤝 ابعت مساعدة</button>' +
        '<button class="btn" data-cc="ask-neighbour" data-to="' + esc(c.user_id) + '">🙋 اطلب مساعدة</button></div>') +
      '</div>';
  }

  /* ---------- actions ---------- */
  var SEL = { aidTo: null, aidRes: 'water', aidAmt: 500, aidArmed: false,
              reqRes: 'blankets', reqAmt: 20, goalRes: 'water', goalAmt: 500, goalArmed: false };
  var visiting = null;
  /* v57 immersive fullscreen map state */
  var VIEW = { x: 0, y: 0, k: 1 };
  var LAYERS = { camps: true, aid: true, req: true, goal: true };
  var QUERY = '', RANKF = '', SHEET = 'list', SHEET_OPEN = false;
  var NIGHT = null; /* null = auto by player local time */
  function isNight() { if (NIGHT !== null) return NIGHT; var h = new Date().getHours(); return h < 6 || h >= 19; }
  function campPos(c) {
    var same = DB.camps.filter(function (x) { return x.zone === c.zone; });
    return pinPos(c, same.indexOf(c), same.length);
  }
  function visibleCamps() {
    return DB.camps.filter(function (c) {
      if (RANKF && c.rank_name !== RANKF) return false;
      if (QUERY && (String(c.camp_name)+' '+String(c.display_name)+' '+zoneOf(c.zone).name).indexOf(QUERY) === -1) return false;
      return true;
    });
  }

  function campNameOf(id) {
    var c = DB.camps.filter(function (x) { return x.user_id === id; })[0];
    return c ? c.camp_name : 'مخيم جار';
  }
  function recordAid(row, done) {
    DB.aid.unshift(row);
    if (DB.live && sbOk()) {
      var payload = { sender_id: row.sender_id, receiver_id: row.receiver_id, resource: row.resource,
                      amount: row.amount, kind: row.kind || 'gift' };
      Promise.resolve(sb.from('camp_aid').insert(payload)).then(function (r) {
        if (r && r.error) toast('المساعدة اتسجلت عندك، بس الخادم رفضها: ' + (r.error.message || ''));
        done();
      }).catch(function () { done(); });
    } else {
      var d = demoStore(); d.aid.unshift(row); saveDemo(d); done();
    }
  }
  function sendAid(toId, resKey, amount, kind, done) {
    if (sendsToday() >= DAILY_SENDS) { toast('وصلت لحد المساعدات اليومي (' + ar(DAILY_SENDS) + ') — بكرة تقدر تبعت تاني.'); return; }
    if (amount > RES[resKey].cap) { toast('الحد الأقصى للمرة الواحدة ' + ar(RES[resKey].cap) + ' ' + RES[resKey].unit + '.'); return; }
    if (!spend(resKey, amount)) { toast('مواردك ما تكفيش — العب قائد مخيم واجمع إنتاج الأول.'); return; }
    recordAid({ id: 'aid-' + Date.now(), sender_id: uid(), receiver_id: toId, resource: resKey,
                amount: amount, kind: kind || 'gift', claimed: false, created_at: new Date().toISOString() },
      function () { good(); toast('وصلت مساعدتك لـ«' + campNameOf(toId) + '»: ' + ar(amount) + ' ' + RES[resKey].unit + ' ' + RES[resKey].name + ' 🤝'); done(); });
  }
  function claimAid(aidId) {
    var a = DB.aid.filter(function (x) { return String(x.id) === String(aidId); })[0];
    if (!a || a.claimed || a.receiver_id !== uid()) return;
    a.claimed = true; gain(a.resource, a.amount); good();
    toast('استلمت ' + ar(a.amount) + ' ' + RES[a.resource].unit + ' ' + RES[a.resource].name + ' في مخيمك 🎁');
    if (DB.live && sbOk()) Promise.resolve(sb.from('camp_aid').update({ claimed: true }).eq('id', a.id)).catch(function () {});
    else { var d = demoStore(); d.aid.forEach(function (x) { if (String(x.id) === String(aidId)) x.claimed = true; }); saveDemo(d); }
    render();
  }
  function createRequest(resKey, amount) {
    var row = { id: 'req-' + Date.now(), requester_id: uid(), resource: resKey, amount: amount,
                note: '', fulfilled: false, created_at: new Date().toISOString() };
    DB.requests.unshift(row);
    if (DB.live && sbOk()) {
      Promise.resolve(sb.from('camp_requests').insert({ requester_id: uid(), resource: resKey, amount: amount }))
        .then(function (r) { if (r && r.error) toast('الطلب ظهر عندك، بس الخادم رفضه.'); render(); }).catch(function () { render(); });
    } else { var d = demoStore(); d.requests.unshift(row); saveDemo(d); render(); }
    toast('طلبك اتنشر على لوحة الطلبات 🙋');
  }
  function fulfilRequest(reqId) {
    var r = DB.requests.filter(function (x) { return String(x.id) === String(reqId); })[0];
    if (!r || r.requester_id === uid()) return;
    sendAid(r.requester_id, r.resource, Math.min(r.amount, RES[r.resource].cap), 'request_fulfill', function () {
      r.fulfilled = true;
      DB.requests = DB.requests.filter(function (x) { return String(x.id) !== String(reqId); });
      if (DB.live && sbOk()) Promise.resolve(sb.from('camp_requests').update({ fulfilled: true }).eq('id', r.id)).catch(function () {});
      else { var d = demoStore(); d.requests.forEach(function (x) { if (String(x.id) === String(reqId)) x.fulfilled = true; }); saveDemo(d); }
      render();
    });
  }
  function askNeighbour(toId) {
    /* ask a specific neighbour: publishes a request; in demo mode the
       fictional neighbour answers with aid so the loop is visible. */
    createRequest(SEL.reqRes, SEL.reqAmt);
    if (!DB.live) {
      setTimeout(function () {
        var row = { id: 'aid-' + Date.now(), sender_id: toId, receiver_id: uid(), resource: SEL.reqRes,
                    amount: SEL.reqAmt, kind: 'gift', claimed: false, created_at: new Date().toISOString() };
        DB.aid.unshift(row);
        var d = demoStore(); d.aid.unshift(row);
        d.requests.forEach(function (x) { if (x.requester_id === uid() && !x.fulfilled) x.fulfilled = true; });
        saveDemo(d);
        DB.requests = DB.requests.filter(function (x) { return x.requester_id !== uid(); });
        toast('«' + campNameOf(toId) + '» رد عليك بمساعدة — استلمها من صندوق الوارد 🎁');
        if ($('coopBody') && !$('scr-campcoop').classList.contains('hidden')) render();
      }, 2500);
    }
  }
  function contributeGoal(resKey, amount) {
    if (!spend(resKey, amount)) { toast('مواردك ما تكفيش للمساهمة دي.'); return; }
    DB.goal[resKey] += amount; good();
    toast('ساهمت في ' + GOAL.title + ' بـ' + ar(amount) + ' ' + RES[resKey].unit + ' ' + RES[resKey].name + ' 🚚');
    if (DB.live && sbOk()) {
      Promise.resolve(sb.from('camp_goal_contrib').insert({ user_id: uid(), resource: resKey, amount: amount }))
        .then(function (r) { if (r && r.error) toast('المساهمة اتسجلت عندك، بس الخادم رفضها.'); render(); }).catch(function () { render(); });
    } else { var d = demoStore(); d.goal = DB.goal; saveDemo(d); render(); }
  }

  /* ---------- render ---------- */
  function resChips(selKey, amtKey, keys) {
    return '<div class="cc-chips">' + keys.map(function (k) {
      return '<button class="cc-chip' + (SEL[selKey] === k ? ' sel' : '') + '" data-cc="res" data-sel="' + selKey +
        '" data-amt="' + amtKey + '" data-k="' + k + '">' + RES[k].icon + ' ' + RES[k].name + '</button>';
    }).join('') + '</div><div class="cc-chips">' + RES[SEL[selKey]].steps.map(function (n) {
      return '<button class="cc-chip' + (SEL[amtKey] === n ? ' sel' : '') + '" data-cc="amt" data-amt="' + amtKey +
        '" data-n="' + n + '">' + ar(n) + ' ' + RES[SEL[selKey]].unit + '</button>';
    }).join('') + '</div>';
  }
  function render() {
    var body = $('coopBody'); if (!body) return;
    injectStyle();
    var mine = myResources();
    var myCamp = DB.camps.filter(function (c) { return c.user_id === uid(); })[0];
    var inbox = DB.aid.filter(function (a) { return a.receiver_id === uid() && !a.claimed; });
    var goalPct = Math.round(100 * (DB.goal.water / GOAL.target.water + DB.goal.food / GOAL.target.food +
      DB.goal.blankets / GOAL.target.blankets) / 3);
    var panels = {};

    panels.goal = '<div class="card" id="ccGoal"><h3 style="margin:0">🚚 ' + GOAL.title + '</h3><p class="cc-note">' + GOAL.text + '</p>' +
      '<div class="cc-bar"><i style="width:' + Math.min(100, goalPct) + '%"></i></div>' +
      '<p class="cc-note">تقدم القافلة ' + ar(goalPct) + '% · 💧 <span dir="ltr">' + DB.goal.water + '/' + GOAL.target.water +
      '</span> · 🍞 <span dir="ltr">' + DB.goal.food + '/' + GOAL.target.food + '</span> · 🧣 <span dir="ltr">' +
      DB.goal.blankets + '/' + GOAL.target.blankets + '</span></p>' +
      resChips('goalRes', 'goalAmt', ['water', 'food', 'blankets']) +
      '<button class="btn btn-red" data-cc="goal">' + (SEL.goalArmed
        ? 'تأكيد المساهمة: ' + ar(SEL.goalAmt) + ' ' + RES[SEL.goalRes].unit + ' ' + RES[SEL.goalRes].name + '؟'
        : 'ساهم في القافلة من مواردك') + '</button></div>';

    var mineHtml = '<div class="card"><h3 style="margin:0">⛺ مخيمك على الخريطة</h3>';
    if (DB.hidden) {
      mineHtml += '<p class="cc-note">مخيمك مخفي دلوقتي ومحدش شايفه.</p>' +
        '<button class="btn btn-red" data-cc="show-mine">اظهر مخيمي على الخريطة</button>';
    } else {
      mineHtml += '<p class="cc-note">' + (myCamp ? '«' + esc(myCamp.camp_name) + '» ظاهر قرب ' + zoneOf(DB.myZone).name +
        ' برتبة ' + esc(myCamp.rank_name) + '.' : 'لسه ما ظهرش — اختار منطقته وهيظهر فورًا.') +
        ' اختار المنطقة الأقرب لمخيمك:</p><div class="cc-chips">' +
        ZONES.map(function (z) {
          return '<button class="cc-chip' + (DB.myZone === z.id ? ' sel' : '') + '" data-cc="zone" data-z="' + z.id + '">' + z.name + '</button>';
        }).join('') + '</div>' +
        '<div class="cc-row"><button class="btn btn-red" data-cc="publish">حدّث مخيمي على الخريطة</button>' +
        '<button class="btn" data-cc="hide-mine">اخفي مخيمي</button></div>';
    }
    mineHtml += '<p class="cc-note">مواردك المتاحة للمساعدة: 💧 ' + ar(mine.res.water || 0) + ' · 🍞 ' + ar(mine.res.food || 0) +
      ' · 🧣 ' + ar(mine.res.blankets || 0) + ' · 🧑‍🤝‍🧑 ' + ar(mine.res.volunteers || 0) +
      (mine.live ? ' (من مخيمك الشغال دلوقتي)' : '') +
      '<br>مساعدات بعتها النهاردة: ' + ar(sendsToday()) + ' من ' + ar(DAILY_SENDS) + ' — النقاط ما بتتحولش بين اللاعبين.</p></div>';
    panels.mine = mineHtml;

    var vc = visiting ? DB.camps.filter(function (c) { return c.user_id === visiting; })[0] : null;
    panels.visit = vc ? campCard(vc, vc.user_id === uid())
      : '<div class="card"><h3 style="margin:0">🏕️ زيارة مخيم</h3><p class="cc-note">دوس على أي خيمة على الخريطة عشان تزور مخيم صاحبها وتشوف رتبته ومؤشراته، من غير ما تسيب الخريطة.</p></div>';

    panels.aid = SEL.aidTo
      ? '<div class="card" id="ccAid"><h3 style="margin:0">🤝 مساعدة لـ«' + esc(campNameOf(SEL.aidTo)) + '»</h3>' +
        resChips('aidRes', 'aidAmt', ['water', 'food', 'blankets', 'volunteers']) +
        '<button class="btn btn-red" data-cc="aid-send">' + (SEL.aidArmed
          ? 'تأكيد الإرسال: ' + ar(SEL.aidAmt) + ' ' + RES[SEL.aidRes].unit + ' ' + RES[SEL.aidRes].name + '؟'
          : 'ابعت المساعدة') + '</button>' +
        '<button class="btn" data-cc="aid-cancel">إلغاء</button></div>'
      : '<div class="card"><h3 style="margin:0">🤝 إرسال مساعدة</h3><p class="cc-note">زور مخيم جار من الخريطة ودوس «ابعت مساعدة»، وهتظهر هنا بلمستين: معاينة ثم تأكيد.</p></div>';

    var reqHtml = '<div class="card"><h3 style="margin:0">🙋 لوحة طلبات المساعدة</h3>';
    if (!DB.requests.length) reqHtml += '<p class="cc-note">مفيش طلبات مفتوحة دلوقتي.</p>';
    else reqHtml += '<ul class="cc-log">' + DB.requests.map(function (r) {
      var mineReq = r.requester_id === uid();
      return '<li>' + RES[r.resource].icon + ' «' + esc(campNameOf(r.requester_id)) + '» محتاج ' + ar(r.amount) + ' ' +
        RES[r.resource].unit + ' ' + RES[r.resource].name + (r.note ? ' — ' + esc(r.note) : '') +
        (mineReq ? ' <span class="cc-badge">طلبك</span>'
                 : ' <button class="cc-chip" data-cc="fulfil" data-id="' + esc(r.id) + '">لبّي الطلب</button>') + '</li>';
    }).join('') + '</ul>';
    reqHtml += '<p class="cc-note">اطلب مساعدة لمخيمك:</p>' + resChips('reqRes', 'reqAmt', ['water', 'food', 'blankets', 'volunteers']) +
      '<button class="btn btn-red" data-cc="request">انشر طلب المساعدة</button></div>';
    panels.req = reqHtml;

    var inboxHtml = '<div class="card"><h3 style="margin:0">🎁 صندوق الوارد وسجل المساعدات</h3>';
    if (inbox.length) inboxHtml += '<ul class="cc-log">' + inbox.map(function (a) {
      return '<li>' + RES[a.resource].icon + ' من «' + esc(campNameOf(a.sender_id)) + '»: ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name +
        ' <button class="cc-chip" data-cc="claim" data-id="' + esc(a.id) + '">استلم</button></li>';
    }).join('') + '</ul>';
    else inboxHtml += '<p class="cc-note">مفيش مساعدات مستنية الاستلام.</p>';
    var log = DB.aid.slice(0, 8);
    if (log.length) inboxHtml += '<ul class="cc-log">' + log.map(function (a) {
      var out = a.sender_id === uid();
      return '<li>' + (out ? '↗️ بعت' : '↙️ جالك') + ' ' + RES[a.resource].icon + ' ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name + (out ? ' لـ«' + esc(campNameOf(a.receiver_id)) + '»'
        : ' من «' + esc(campNameOf(a.sender_id)) + '»') + (a.claimed ? ' · اتستلمت ✓' : '') + '</li>';
    }).join('') + '</ul>';
    panels.inbox = inboxHtml + '</div>';

    panels.list = '<div class="card"><h3 style="margin:0">🏕️ كل المخيمات (' + ar(visibleCamps().length) + ')</h3><div class="cc-chips">' +
      visibleCamps().map(function (c) {
        return '<button class="cc-chip' + (visiting === c.user_id ? ' sel' : '') + '" data-cc="visit" data-to="' + esc(c.user_id) + '">⛺ ' +
          esc(c.camp_name) + ' · ' + esc(c.rank_name) + '</button>';
      }).join('') + '</div>' +
      '<p class="cc-note">اسحب الخريطة وقرّب بإصبعين أو بأزرار الزوم. موقع الخيمة على خريطة اللعبة بس — لا موقع حقيقي ولا بيانات خاصة.</p></div>';

    var tabs = [['list', '🏕️ المخيمات'], ['visit', '👀 زيارة'], ['aid', '🤝 مساعدة'], ['req', '🙋 طلبات'],
                ['goal', '🚚 القافلة'], ['inbox', '🎁 الوارد' + (inbox.length ? ' (' + ar(inbox.length) + ')' : '')], ['mine', '⛺ مخيمي']];
    var layers = [['camps', '⛺ مخيمات'], ['aid', '🤝 خطوط مساعدات'], ['req', '❗ طلبات'], ['goal', '🚚 قافلة']];

    body.innerHTML =
      '<div class="cc-stage" id="ccStage">' + mapSvg() +
      '<div class="cc-hud">' +
        '<div class="cc-glass cc-titlebar"><button class="cc-layer" data-cc="quit" title="رجوع">✕</button><b>🗺️ خريطة مخيمات جنوب سيناء</b>' +
        '<button class="cc-layer" data-cc="night" title="ليل/نهار">' + (isNight() ? '☀️' : '🌙') + '</button>' +
        '<button class="cc-layer" data-cc="fs" title="شاشة كاملة">⛶</button></div>' +
        (!DB.live ? '<span class="cc-demo-pill">وضع تجريبي محلي — مخيمات تجريبية للعرض</span>' : '') +
        '<div class="cc-glass cc-searchrow"><input id="ccSearch" type="search" placeholder="🔍 دور على مخيم أو مدينة…" value="' + esc(QUERY) + '">' +
        '<select id="ccRank"><option value="">كل الرتب</option>' + RANK_NAMES.map(function (r) {
          return '<option' + (RANKF === r ? ' selected' : '') + '>' + r + '</option>';
        }).join('') + '</select></div>' +
        '<div class="cc-layers">' + layers.map(function (l) {
          return '<button class="cc-layer' + (LAYERS[l[0]] ? '' : ' off') + '" data-cc="layer" data-l="' + l[0] + '">' + l[1] + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="cc-zoom"><button data-cc="zin" title="تقريب">＋</button>' +
      '<button data-cc="zout" title="إبعاد">－</button>' +
      '<button data-cc="zreset" title="إعادة ضبط">⌂</button></div>' +
      '<div class="cc-glass cc-sheet' + (SHEET_OPEN ? '' : ' closed') + '">' +
        '<button class="cc-handle" data-cc="sheet" aria-label="فتح وقفل اللوحة"></button>' +
        '<div class="cc-tabs">' + tabs.map(function (t) {
          return '<button class="cc-tab' + (SHEET === t[0] ? ' sel' : '') + '" data-cc="tab" data-t="' + t[0] + '">' + t[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="cc-sheetbody">' + (panels[SHEET] || panels.list) + '</div>' +
      '</div></div>';
    wire(body);
    wireMap();
  }

  function applyView() {
    var g = $('ccWorld');
    if (g) g.setAttribute('transform', 'translate(' + VIEW.x + ',' + VIEW.y + ') scale(' + VIEW.k + ')');
  }
  function clampView() {
    VIEW.k = Math.max(0.85, Math.min(4.2, VIEW.k));
    VIEW.x = Math.max(-340 * VIEW.k, Math.min(180, VIEW.x));
    VIEW.y = Math.max(-420 * VIEW.k, Math.min(220, VIEW.y));
  }
  function wireMap() {
    var svg = $('ccMapSvg'); if (!svg) return;
    var pts = {}, moved = 0, lastDist = 0;
    function toMap(e) {
      var r = svg.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * 400, y: (e.clientY - r.top) / r.height * 860 };
    }
    svg.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = toMap(e); moved = 0;
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      var now = toMap(e), prev = pts[e.pointerId];
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        pts[e.pointerId] = now;
        var a = pts[ids[0]], b = pts[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastDist) { VIEW.k *= dist / lastDist; clampView(); applyView(); }
        lastDist = dist; moved += 4;
      } else {
        VIEW.x += now.x - prev.x; VIEW.y += now.y - prev.y;
        moved += Math.abs(now.x - prev.x) + Math.abs(now.y - prev.y);
        pts[e.pointerId] = now; clampView(); applyView();
      }
    });
    function end(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) lastDist = 0; }
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      VIEW.k *= e.deltaY < 0 ? 1.12 : 0.9; clampView(); applyView();
    }, { passive: false });
    /* suppress pin tap after a drag */
    svg.addEventListener('click', function (e) {
      if (moved > 7) { e.stopPropagation(); e.preventDefault(); moved = 0; }
    }, true);
    var search = $('ccSearch');
    if (search) search.addEventListener('input', function () {
      QUERY = search.value.trim();
      var pos = search.selectionStart;
      render();
      var s2 = $('ccSearch'); if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (err) {} }
    });
    var rank = $('ccRank');
    if (rank) rank.addEventListener('change', function () { RANKF = rank.value; render(); });
  }

  function wire(body) {
    body.querySelectorAll('[data-pin]').forEach(function (p) {
      p.addEventListener('click', function () { click(); visiting = p.getAttribute('data-pin'); SHEET = 'visit'; SHEET_OPEN = true; render(); });
    });
    body.querySelectorAll('[data-cc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-cc'); click();
        if (act === 'visit') { visiting = b.getAttribute('data-to'); SHEET = 'visit'; SHEET_OPEN = true; render(); }
        else if (act === 'quit') { try { renderHome(); } catch (e) {} try { show('scr-home'); } catch (e) {} }
        else if (act === 'tab') { SHEET = b.getAttribute('data-t'); SHEET_OPEN = true; render(); }
        else if (act === 'sheet') { SHEET_OPEN = !SHEET_OPEN; render(); }
        else if (act === 'layer') { var lk = b.getAttribute('data-l'); LAYERS[lk] = !LAYERS[lk]; render(); }
        else if (act === 'night') { NIGHT = !isNight(); render(); }
        else if (act === 'fs') { var stg = $('ccStage'); try { if (document.fullscreenElement) document.exitFullscreen(); else if (stg && stg.requestFullscreen) stg.requestFullscreen(); } catch (e) {} }
        else if (act === 'zin') { VIEW.k *= 1.3; clampView(); applyView(); }
        else if (act === 'zout') { VIEW.k /= 1.3; clampView(); applyView(); }
        else if (act === 'zreset') { VIEW = { x: 0, y: 0, k: 1 }; applyView(); }
        else if (act === 'zone') {
          DB.myZone = b.getAttribute('data-z'); lsSet('code7-coop-zone-' + uid(), DB.myZone);
          publishMine(render);
        }
        else if (act === 'publish') publishMine(function () { toast('مخيمك محدث على الخريطة ⛺'); render(); });
        else if (act === 'hide-mine') hideMine(render);
        else if (act === 'show-mine') {
          DB.hidden = false; lsSet('code7-coop-hidden-' + uid(), false); publishMine(render);
        }
        else if (act === 'res') {
          SEL[b.getAttribute('data-sel')] = b.getAttribute('data-k');
          SEL[b.getAttribute('data-amt')] = RES[b.getAttribute('data-k')].steps[1];
          SEL.aidArmed = SEL.goalArmed = false; render();
        }
        else if (act === 'amt') { SEL[b.getAttribute('data-amt')] = +b.getAttribute('data-n'); SEL.aidArmed = SEL.goalArmed = false; render(); }
        else if (act === 'aid-open') { SEL.aidTo = b.getAttribute('data-to'); SEL.aidArmed = false; SHEET = 'aid'; SHEET_OPEN = true; render(); }
        else if (act === 'aid-cancel') { SEL.aidTo = null; SEL.aidArmed = false; render(); }
        else if (act === 'aid-send') {
          if (!SEL.aidArmed) { SEL.aidArmed = true; render(); }
          else { var to = SEL.aidTo; SEL.aidTo = null; SEL.aidArmed = false; sendAid(to, SEL.aidRes, SEL.aidAmt, 'gift', render); }
        }
        else if (act === 'ask-neighbour') askNeighbour(b.getAttribute('data-to'));
        else if (act === 'request') createRequest(SEL.reqRes, SEL.reqAmt);
        else if (act === 'fulfil') fulfilRequest(b.getAttribute('data-id'));
        else if (act === 'claim') claimAid(b.getAttribute('data-id'));
        else if (act === 'goal') {
          if (!SEL.goalArmed) { SEL.goalArmed = true; render(); }
          else { SEL.goalArmed = false; contributeGoal(SEL.goalRes, SEL.goalAmt); }
        }
      });
    });
  }
  function scrollVisit() { SHEET = 'visit'; SHEET_OPEN = true; }
  function scrollAid() { SHEET = 'aid'; SHEET_OPEN = true; }

  function openCoop() {
    try { show('scr-campcoop'); } catch (e) {}
    var s = $('scr-campcoop'); if (s) s.classList.remove('hidden');
    var body = $('coopBody');
    if (body) body.innerHTML = '<div class="card"><p class="cc-note">جارٍ تحميل خريطة المخيمات…</p></div>';
    loadAll(function () {
      if (!DB.hidden) publishMine(render); else render();
    });
  }
  try {
    var bc = $('btnCampCoop');
    if (bc) bc.onclick = function () { click(); openCoop(); };
  } catch (e) {}
  try { window.c7OpenCampCoop = openCoop; } catch (e) {}
  try {
    window.__coopTest = { db: function () { return DB; }, open: openCoop, render: render, view: function () { return VIEW; }, setNight: function (v) { NIGHT = v; render(); }, setSheet: function (t) { SHEET = t; SHEET_OPEN = true; render(); },
                          sendAid: sendAid, contributeGoal: contributeGoal };
  } catch (e) {}
})();
