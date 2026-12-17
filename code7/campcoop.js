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
      var rad = 17 + Math.floor(idxInZone / 6) * 15;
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
      'border-radius:14px;padding:13px 16px;font-weight:800;text-align:center;box-shadow:0 12px 32px rgba(0,0,0,.5)}';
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
    var zoneSeen = {}, zoneTotals = {};
    DB.camps.forEach(function (c) { zoneTotals[c.zone] = (zoneTotals[c.zone] || 0) + 1; });
    var pins = DB.camps.map(function (c) {
      var idx = zoneSeen[c.zone] || 0; zoneSeen[c.zone] = idx + 1;
      var p = pinPos(c, idx, zoneTotals[c.zone]), mine = c.user_id === uid();
      return '<g class="cc-pin" data-pin="' + esc(c.user_id) + '">' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (mine ? 17 : 14) + '" fill="' + (mine ? '#d9a441' : (c.flag_color || '#e8112d')) + '"' + (mine ? ' class="cc-pulse"' : '') + '/>' +
        '<text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" font-size="14">⛺</text>' +
        '<text x="' + p.x + '" y="' + (p.y + (mine ? 32 : 28)) + '" text-anchor="middle" font-size="10.5" fill="#fff">' +
        esc(String(c.camp_name || '').slice(0, 16)) + '</text></g>';
    }).join('');
    var cities = ZONES.map(function (z) {
      var east = z.x > 230;
      return '<circle cx="' + z.x + '" cy="' + z.y + '" r="3" fill="#fff" opacity=".85"/>' +
        '<text x="' + (east ? z.x - 7 : z.x + 7) + '" y="' + (z.y - 6) + '" text-anchor="' + (east ? 'end' : 'start') +
        '" font-size="10.5" fill="#fff" font-weight="800" style="paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:3px">' + z.name + '</text>';
    }).join('');
    return '<svg class="cc-map" viewBox="0 0 400 470" role="img" aria-label="خريطة مخيمات جنوب سيناء">' +
      '<defs><linearGradient id="ccSea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#123a52"/><stop offset="1" stop-color="#0a2438"/></linearGradient>' +
      '<linearGradient id="ccLand" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#c9a15f"/><stop offset=".55" stop-color="#a97e42"/><stop offset="1" stop-color="#7d5a2e"/></linearGradient></defs>' +
      '<rect width="400" height="470" fill="url(#ccSea)"/>' +
      '<path d="M66,48 L334,48 L326,86 L312,128 L300,176 L290,228 L280,282 L264,338 L242,392 L219,433 L206,440 L192,398 L172,344 L150,288 L128,232 L108,176 L90,122 L76,84 Z" fill="url(#ccLand)" stroke="#5d421f" stroke-width="2"/>' +
      '<path d="M120,90 L170,150 L205,215 L190,290 L205,360" fill="none" stroke="rgba(93,66,31,.5)" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M252,96 L272,180 L258,280 L240,360" fill="none" stroke="rgba(93,66,31,.38)" stroke-width="5" stroke-linecap="round"/>' +
      '<g fill="rgba(93,66,31,.5)">' +
      [[186,196],[206,214],[226,196],[196,238],[218,252],[160,150],[248,150],[238,318]].map(function(m){
        return '<path d="M'+(m[0]-13)+','+(m[1]+10)+' L'+m[0]+','+(m[1]-14)+' L'+(m[0]+13)+','+(m[1]+10)+' Z"/>';
      }).join('') + '</g>' +
      '<g fill="rgba(255,235,190,.35)">' +
      [[110,120],[150,260],[230,140],[180,330],[260,320],[130,330],[215,90]].map(function(m){
        return '<circle cx="'+m[0]+'" cy="'+m[1]+'" r="3"/>';
      }).join('') + '</g>' +
      '<text x="42" y="250" font-size="12" fill="rgba(255,255,255,.65)" font-weight="800" transform="rotate(-72 42 250)">خليج السويس</text>' +
      '<text x="362" y="230" font-size="12" fill="rgba(255,255,255,.65)" font-weight="800" transform="rotate(72 362 230)">خليج العقبة</text>' +
      '<text x="200" y="30" text-anchor="middle" font-size="13" fill="#fff" font-weight="900">جنوب سيناء — مخيمات المتطوعين</text>' +
      cities + pins + '</svg>';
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

    var html = '';
    if (!DB.live) html += '<div class="card" style="border-color:var(--gold)"><b>وضع تجريبي محلي</b>' +
      '<p class="cc-note">المخيمات اللي شايفها تجريبية للعرض على جهازك بس. التعاون الحقيقي بين المستخدمين يشتغل أول ما جداول قاعدة البيانات تتفعل مرة واحدة.</p></div>';

    /* cooperative goal */
    var goalHtml = '<div class="card" id="ccGoal"><h3 style="margin:0">🚚 ' + GOAL.title + '</h3><p class="cc-note">' + GOAL.text + '</p>' +
      '<div class="cc-bar"><i style="width:' + Math.min(100, goalPct) + '%"></i></div>' +
      '<p class="cc-note">تقدم القافلة ' + ar(goalPct) + '% · 💧 <span dir="ltr">' + DB.goal.water + '/' + GOAL.target.water +
      '</span> · 🍞 <span dir="ltr">' + DB.goal.food + '/' + GOAL.target.food + '</span> · 🧣 <span dir="ltr">' +
      DB.goal.blankets + '/' + GOAL.target.blankets + '</span></p>' +
      resChips('goalRes', 'goalAmt', ['water', 'food', 'blankets']) +
      '<button class="btn btn-red" data-cc="goal">' + (SEL.goalArmed
        ? 'تأكيد المساهمة: ' + ar(SEL.goalAmt) + ' ' + RES[SEL.goalRes].unit + ' ' + RES[SEL.goalRes].name + '؟'
        : 'ساهم في القافلة من مواردك') + '</button></div>';

    /* shared map */
    html += '<div class="card"><h3 style="margin:0 0 10px">🗺️ مخيمات المتطوعين على الخريطة</h3>' + mapSvg() +
      '<p class="cc-note">دوس على أي خيمة عشان تزور مخيم صاحبها. موقع الخيمة على خريطة اللعبة بس — لا موقع حقيقي ولا بيانات خاصة.</p></div>';

    /* my camp / publish */
    html += '<div class="card"><h3 style="margin:0">⛺ مخيمك على الخريطة</h3>';
    if (DB.hidden) {
      html += '<p class="cc-note">مخيمك مخفي دلوقتي ومحدش شايفه.</p>' +
        '<button class="btn btn-red" data-cc="show-mine">اظهر مخيمي على الخريطة</button>';
    } else {
      html += '<p class="cc-note">' + (myCamp ? '«' + esc(myCamp.camp_name) + '» ظاهر قرب ' + zoneOf(DB.myZone).name +
        ' برتبة ' + esc(myCamp.rank_name) + '.' : 'لسه ما ظهرش — اختار منطقته وهيظهر فورًا.') +
        ' اختار المنطقة الأقرب لمخيمك:</p><div class="cc-chips">' +
        ZONES.map(function (z) {
          return '<button class="cc-chip' + (DB.myZone === z.id ? ' sel' : '') + '" data-cc="zone" data-z="' + z.id + '">' + z.name + '</button>';
        }).join('') + '</div>' +
        '<div class="cc-row"><button class="btn btn-red" data-cc="publish">حدّث مخيمي على الخريطة</button>' +
        '<button class="btn" data-cc="hide-mine">اخفي مخيمي</button></div>';
    }
    html += '<p class="cc-note">مواردك المتاحة للمساعدة: 💧 ' + ar(mine.res.water || 0) + ' · 🍞 ' + ar(mine.res.food || 0) +
      ' · 🧣 ' + ar(mine.res.blankets || 0) + ' · 🧑‍🤝‍🧑 ' + ar(mine.res.volunteers || 0) +
      (mine.live ? ' (من مخيمك الشغال دلوقتي)' : '') +
      '<br>مساعدات بعتها النهاردة: ' + ar(sendsToday()) + ' من ' + ar(DAILY_SENDS) + ' — النقاط ما بتتحولش بين اللاعبين.</p></div>';

    /* visit panel */
    if (visiting) {
      var vc = DB.camps.filter(function (c) { return c.user_id === visiting; })[0];
      if (vc) html += campCard(vc, vc.user_id === uid());
    }

    /* aid composer */
    if (SEL.aidTo) {
      html += '<div class="card" id="ccAid"><h3 style="margin:0">🤝 مساعدة لـ«' + esc(campNameOf(SEL.aidTo)) + '»</h3>' +
        resChips('aidRes', 'aidAmt', ['water', 'food', 'blankets', 'volunteers']) +
        '<button class="btn btn-red" data-cc="aid-send">' + (SEL.aidArmed
          ? 'تأكيد الإرسال: ' + ar(SEL.aidAmt) + ' ' + RES[SEL.aidRes].unit + ' ' + RES[SEL.aidRes].name + '؟'
          : 'ابعت المساعدة') + '</button>' +
        '<button class="btn" data-cc="aid-cancel">إلغاء</button></div>';
    }

    html += goalHtml;

    /* requests board */
    html += '<div class="card"><h3 style="margin:0">🙋 لوحة طلبات المساعدة</h3>';
    if (!DB.requests.length) html += '<p class="cc-note">مفيش طلبات مفتوحة دلوقتي.</p>';
    else html += '<ul class="cc-log">' + DB.requests.map(function (r) {
      var mineReq = r.requester_id === uid();
      return '<li>' + RES[r.resource].icon + ' «' + esc(campNameOf(r.requester_id)) + '» محتاج ' + ar(r.amount) + ' ' +
        RES[r.resource].unit + ' ' + RES[r.resource].name + (r.note ? ' — ' + esc(r.note) : '') +
        (mineReq ? ' <span class="cc-badge">طلبك</span>'
                 : ' <button class="cc-chip" data-cc="fulfil" data-id="' + esc(r.id) + '">لبّي الطلب</button>') + '</li>';
    }).join('') + '</ul>';
    html += '<p class="cc-note">اطلب مساعدة لمخيمك:</p>' + resChips('reqRes', 'reqAmt', ['water', 'food', 'blankets', 'volunteers']) +
      '<button class="btn btn-red" data-cc="request">انشر طلب المساعدة</button></div>';

    /* inbox + aid log */
    html += '<div class="card"><h3 style="margin:0">🎁 صندوق الوارد وسجل المساعدات</h3>';
    if (inbox.length) html += '<ul class="cc-log">' + inbox.map(function (a) {
      return '<li>' + RES[a.resource].icon + ' من «' + esc(campNameOf(a.sender_id)) + '»: ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name +
        ' <button class="cc-chip" data-cc="claim" data-id="' + esc(a.id) + '">استلم</button></li>';
    }).join('') + '</ul>';
    else html += '<p class="cc-note">مفيش مساعدات مستنية الاستلام.</p>';
    var log = DB.aid.slice(0, 8);
    if (log.length) html += '<ul class="cc-log">' + log.map(function (a) {
      var out = a.sender_id === uid();
      return '<li>' + (out ? '↗️ بعت' : '↙️ جالك') + ' ' + RES[a.resource].icon + ' ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name + (out ? ' لـ«' + esc(campNameOf(a.receiver_id)) + '»'
        : ' من «' + esc(campNameOf(a.sender_id)) + '»') + (a.claimed ? ' · اتستلمت ✓' : '') + '</li>';
    }).join('') + '</ul>';
    html += '</div>';

    /* neighbours list (tap-friendly alternative to pins) */
    html += '<div class="card"><h3 style="margin:0">🏕️ كل المخيمات (' + ar(DB.camps.length) + ')</h3><div class="cc-chips">' +
      DB.camps.map(function (c) {
        return '<button class="cc-chip' + (visiting === c.user_id ? ' sel' : '') + '" data-cc="visit" data-to="' + esc(c.user_id) + '">⛺ ' +
          esc(c.camp_name) + ' · ' + esc(c.rank_name) + '</button>';
      }).join('') + '</div></div>';

    body.innerHTML = html;
    wire(body);
  }

  function wire(body) {
    body.querySelectorAll('[data-pin]').forEach(function (p) {
      p.addEventListener('click', function () { click(); visiting = p.getAttribute('data-pin'); render(); scrollVisit(); });
    });
    body.querySelectorAll('[data-cc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-cc'); click();
        if (act === 'visit') { visiting = b.getAttribute('data-to'); render(); scrollVisit(); }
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
        else if (act === 'aid-open') { SEL.aidTo = b.getAttribute('data-to'); SEL.aidArmed = false; render(); scrollAid(); }
        else if (act === 'aid-cancel') { SEL.aidTo = null; SEL.aidArmed = false; render(); }
        else if (act === 'aid-send') {
          if (!SEL.aidArmed) { SEL.aidArmed = true; render(); scrollAid(); }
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
  function scrollVisit() { var v = $('ccVisit'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function scrollAid() { var v = $('ccAid'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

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
    window.__coopTest = { db: function () { return DB; }, open: openCoop, render: render,
                          sendAid: sendAid, contributeGoal: contributeGoal };
  } catch (e) {}
})();
