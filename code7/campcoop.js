/* CODE 7 — خريطة المخيمات والتعاون (Mohamed 2026-12-17)
   «اللي يعمل خيمة تظهر موقعها على الخريطة، وكل المستخدمين يشوفوا مخيمات
   بعض ويتعاونوا كمان.»
   Module: campcoop.js — self-contained IIFE, self-registering (campsim pattern).
   Screen: scr-campcoop. v59: NO menu tile — opened from inside camp
   leader via window.openCampCoop('camp'); back returns to camp leader.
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
      if (qb) qb.onclick = function () { click(); quitCoop(); };
    }
    /* v59: the camp-map tile is gone from the menu (Mohamed) — the map is
       reached from inside camp leader. Remove any stale tile from an
       older cached DOM so it never reappears. */
    var staleTile = document.getElementById('btnCampCoop');
    if (staleTile) staleTile.remove();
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
  /* v59 drawn icons (SVG paths, currentColor) — no emoji on main surfaces */
  var ICON_PATHS = {
    tent: 'M12 4 L22 20 H2 Z M12 12 L16.5 20 H7.5 Z',
    drop: 'M12 3 C12 3 5.5 11 5.5 15.5 a6.5 6.5 0 0 0 13 0 C18.5 11 12 3 12 3 Z',
    bread: 'M4 10 a8 5.5 0 0 1 16 0 c0 2-1.2 3-2.5 3.4 V19 H6.5 v-5.6 C5.2 13 4 12 4 10 Z',
    blanket: 'M4 7 h13 a3 3 0 0 1 0 6 H7 a3 3 0 0 0 0 6 h13 M4 7 v12',
    people: 'M8.5 11 a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 Z M2.5 20 c.6-3.4 3-5 6-5 s5.4 1.6 6 5 M16 4.6 a3.5 3.5 0 0 1 0 6.8 M17.8 15.3 c2 .7 3.3 2.2 3.7 4.7',
    hand: 'M7 11.5 V6 a1.6 1.6 0 0 1 3.2 0 V5 a1.6 1.6 0 0 1 3.2 0 v1 a1.6 1.6 0 0 1 3.2 0 v6.5 c0 4.5-2.6 8-6.6 8 S4 17.8 3.2 14 L2 9.6 C1.8 8.4 3.4 7.8 4.2 8.8 L7 12',
    truck: 'M2.5 6 h12 v10 h-12 Z M14.5 10 h4 l3 3.5 V16 h-7 M6 19 a2 2 0 1 0 0-4 2 2 0 0 0 0 4 Z M17.5 19 a2 2 0 1 0 0-4 2 2 0 0 0 0 4 Z',
    alert: 'M12 4 L22 20 H2 Z M12 10 v5 M12 17.6 v.4',
    eye: 'M2.5 12 C5 6.5 8.5 4 12 4 s7 2.5 9.5 8 c-2.5 5.5-6 8-9.5 8 s-7-2.5-9.5-8 Z M12 15 a3 3 0 1 0 0-6 3 3 0 0 0 0 6 Z',
    gift: 'M4 11 h16 v9 H4 Z M3 7.5 h18 V11 H3 Z M12 7.5 V20 M12 7.5 C9 7.5 7 6 7.6 4.2 C8.2 2.6 11 3 12 7.5 C13 3 15.8 2.6 16.4 4.2 C17 6 15 7.5 12 7.5',
    map: 'M9 4 L3 6 v14 l6-2 6 2 6-2 V4 l-6 2 Z M9 4 v14 M15 6 v14',
    sun: 'M12 16 a4 4 0 1 0 0-8 4 4 0 0 0 0 8 Z M12 2.5 v2.5 M12 19 v2.5 M2.5 12 H5 M19 12 h2.5 M5 5 l1.8 1.8 M17.2 17.2 L19 19 M19 5 l-1.8 1.8 M6.8 17.2 L5 19',
    moon: 'M20 14.5 A8.5 8.5 0 1 1 9.5 4 a7 7 0 0 0 10.5 10.5 Z',
    expand: 'M4 9 V4 h5 M20 9 V4 h-5 M4 15 v5 h5 M20 15 v5 h-5',
    back: 'M14.5 5 L8 12 l6.5 7 M8 12 h11',
    heart: 'M12 20 C6 16 3 12.6 3 9.2 A4.6 4.6 0 0 1 12 6.4 a4.6 4.6 0 0 1 9 2.8 C21 12.6 18 16 12 20 Z',
    smile: 'M12 21 a9 9 0 1 0 0-18 9 9 0 0 0 0 18 Z M8.5 14.5 c1 1.4 2.2 2 3.5 2 s2.5-.6 3.5-2 M8.8 9.6 v.4 M15.2 9.6 v.4',
    shield: 'M12 3 L20 6 v6 c0 4.8-3.4 7.8-8 9 c-4.6-1.2-8-4.2-8-9 V6 Z M8.8 12 l2.2 2.2 4.2-4.4',
    lock: 'M6 11 h12 v9 H6 Z M9 11 V8 a3 3 0 0 1 6 0 v3 M12 14.5 v2',
    search: 'M11 18 a7 7 0 1 0 0-14 7 7 0 0 0 0 14 Z M16.5 16.5 L21 21',
    check: 'M4.5 12.5 L9.5 17.5 L19.5 6.5'
  };
  function ic(name, cls) {
    return '<span class="cc-ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICON_PATHS[name] || ICON_PATHS.tent) + '"/></svg></span>';
  }

  /* ---------- zones on the virtual South Sinai map ---------- */
  /* v59: city labels sit on the sea/outside side of each zone (lx/ly/la)
     so they never collide with camp pins or camp names. pox/poy is the
     single-camp pin offset from the city dot: the pin (and its name label
     under it) always lands clear of the city name — El Tor's name sits
     beside its dot, so its pin goes inland/down; everywhere else the
     name is above the dot, so the pin sits just below it. */
  var ZONES = [
    { id: 'ras-sudr', name: 'رأس سدر', x: 112, y: 158, lx: 92, ly: 136, la: 'end', pox: 6, poy: 8, slots: [[6,8],[92,44],[92,-32],[150,90]] },
    { id: 'abu-zenima', name: 'أبو زنيمة', x: 78, y: 252, lx: 62, ly: 234, la: 'end', pox: 6, poy: 10, slots: [[6,10],[96,30],[120,-30],[150,86]] },
    { id: 'abu-rudeis', name: 'أبو رديس', x: 62, y: 342, lx: 48, ly: 324, la: 'end', pox: 6, poy: 12, slots: [[6,12],[90,56],[90,-36],[170,40]] },
    { id: 'el-tor', name: 'الطور', x: 68, y: 486, lx: 90, ly: 490, la: 'start', pox: 56, poy: 32, slots: [[56,32],[56,102],[120,102],[64,-64]] },
    { id: 'st-catherine', name: 'سانت كاترين', x: 196, y: 512, lx: 196, ly: 478, la: 'middle', pox: 0, poy: 10, slots: [[0,10],[0,86],[-96,86],[96,-44]] },
    { id: 'dahab', name: 'دهب', x: 328, y: 438, lx: 350, ly: 414, la: 'start', pox: -6, poy: 10, slots: [[-6,10],[-76,-36],[-140,-70],[-82,64]] },
    { id: 'nuweiba', name: 'نويبع', x: 318, y: 318, lx: 340, ly: 294, la: 'start', pox: -6, poy: 10, slots: [[-6,10],[-76,86],[-130,-10],[-70,-86]] },
    { id: 'sharm', name: 'شرم الشيخ', x: 290, y: 596, lx: 312, ly: 574, la: 'start', pox: 0, poy: 10, slots: [[0,10],[0,86],[-96,86],[-84,10]] }
  ];
  function zoneOf(id) { return ZONES.filter(function (z) { return z.id === id; })[0] || ZONES[3]; }
  function pinPos(camp, idxInZone, zoneCount) {
    var z = zoneOf(camp.zone), h = hash(camp.user_id);
    var px, py;
    if (z.slots && idxInZone < z.slots.length) {
      /* hand-placed slots (no hash jitter — jitter is what put my pin on
         «الطور»): slot 0 is the single-camp spot, later slots fan inland
         so same-zone pins and their labels clear every city name. */
      px = z.x + z.slots[idxInZone][0]; py = z.y + z.slots[idxInZone][1];
    } else {
      /* crowded beyond the slots: deterministic wide fan fallback */
      var ang = -Math.PI / 2 + (idxInZone / Math.max(zoneCount, 1)) * Math.PI * 2 + (h % 20) / 90;
      var rad = 52 + Math.floor(idxInZone / 6) * 22;
      px = z.x + Math.cos(ang) * rad; py = z.y + Math.sin(ang) * rad * 0.82;
    }
    return { x: Math.max(48, Math.min(356, px)), y: Math.max(84, Math.min(796, py)) };
  }

  var RES = {
    water:     { icon: 'drop',    name: 'مياه',    unit: 'لتر',  cap: 1000, steps: [200, 500, 1000] },
    food:      { icon: 'bread',   name: 'أكل',     unit: 'حصة',  cap: 200,  steps: [50, 100, 200] },
    blankets:  { icon: 'blanket', name: 'بطاطين',  unit: 'بطانية', cap: 40, steps: [10, 20, 40] },
    volunteers:{ icon: 'people',  name: 'متطوعين', unit: 'متطوع', cap: 4, steps: [1, 2, 4] }
  };
  function resIc(k) { return ic(RES[k] ? RES[k].icon : 'tent'); }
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
  /* live = Supabase tables reachable. demo = the fictional neighbours are
     on the map (tables missing, OR tables live but no other real camp has
     published yet — an empty world with only my pin is not cooperation).
     Demo neighbours are always labelled (تجريبي) + the small badge, and
     aid/request/goal interactions stay local while demo is on; my own
     camp still publishes live so real neighbours replace the demo ones
     as soon as any of them appears. */
  var DB = { live: null, demo: false, camps: [], aid: [], requests: [], goal: { water: 0, food: 0, blankets: 0 }, myZone: 'el-tor', hidden: false };
  function localDemo() { return !DB.live || DB.demo; }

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
          /* tables live but nobody else has published a camp yet: keep the
             labelled demo neighbours on the map next to my camp instead
             of showing a count of ١ and an empty world. The moment one
             real neighbour exists, demo neighbours disappear. */
          var others = DB.camps.filter(function (c) {
            return c.user_id !== uid() && String(c.user_id).indexOf('demo-') !== 0;
          });
          DB.demo = others.length === 0;
          if (DB.demo) {
            var d = demoStore();
            DEMO_NEIGHBOURS.forEach(function (n) {
              if (!DB.camps.some(function (c) { return c.user_id === n.user_id; })) DB.camps.push(n);
            });
            DB.aid = DB.aid.concat(d.aid.filter(function (a) {
              return !DB.aid.some(function (x) { return String(x.id) === String(a.id); });
            }));
            DB.requests = DB.requests.concat(d.requests.filter(function (r) { return !r.fulfilled; }));
            if (!DB.goal.water && !DB.goal.food && !DB.goal.blankets) DB.goal = d.goal;
          }
          publishMine(function () { done(); });
        });
    }).catch(function () { loadDemo(done); });
  }
  function loadDemo(done) {
    DB.live = false; DB.demo = true;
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
      '.cc-stage{position:relative;height:100dvh;min-height:560px;margin:0;overflow:hidden;background:#0a2e44}' +
      '.cc-stage svg.cc-map{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0;touch-action:none;cursor:grab}' +
      '.cc-stage svg.cc-map:active{cursor:grabbing}' +
      '.cc-hud{position:absolute;z-index:5;inset-inline:8px;top:calc(8px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:5px;pointer-events:none}' +
      '.cc-hud>*{pointer-events:auto}' +
      '.cc-glass{background:rgba(35,23,10,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(216,173,85,.8);border-bottom:3.5px solid #6e4c12;border-radius:18px;box-shadow:0 12px 30px rgba(0,0,0,.5);color:#ffe9b0}' +
      '.cc-titlebar{display:flex;align-items:center;gap:7px;padding:4px 8px}' +
      '.cc-titlebar b{font-size:14.5px;flex:1;white-space:nowrap;overflow:hidden;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7)}' +
      '.cc-round{width:38px;height:38px;flex:none;border-radius:50%;border:1.5px solid #d8ad55;border-bottom:3.5px solid #6e4c12;background:linear-gradient(180deg,#5a3d16,#2e2108);color:#ffe9b0;font-size:17px;font-weight:900;box-shadow:0 5px 13px rgba(0,0,0,.45)}' +
      '.cc-round:active{transform:translateY(2px);border-bottom-width:1.5px}' +
      '.cc-resbar{display:flex;gap:6px}' +
      '.cc-res{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:4px;background:linear-gradient(180deg,rgba(74,48,18,.96),rgba(43,28,10,.96));border:1.5px solid #d8ad55;border-bottom:3px solid #6e4c12;border-radius:13px;padding:3px 5px;color:#ffe9b0;box-shadow:0 4px 12px rgba(0,0,0,.4)}' +
      '.cc-res .ic{width:20px;height:20px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff2bd,#c99635);font-size:11px;border:1px solid #ffe9b0}' +
      '.cc-res small{display:block;font-size:7.5px;line-height:1.2;color:#e8d9b0;white-space:nowrap}.cc-res b{font-size:12.5px;color:#fff;white-space:nowrap;line-height:1.2}' +
      '.cc-layers{position:absolute;z-index:6;right:8px;top:calc(136px + env(safe-area-inset-top));display:flex;flex-direction:column;gap:6px}' +
      '.cc-layer{width:34px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid #e7c36d;border-bottom:4px solid #6e4c12;background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);color:#fff;font-size:18px;box-shadow:0 7px 16px rgba(0,0,0,.5)}' +
      '.cc-layer.off{opacity:.38;filter:grayscale(.8)}' +
      '.cc-zoom{position:absolute;z-index:6;right:9px;bottom:112px;display:flex;flex-direction:column;gap:7px}' +
      '.cc-zoom button{width:42px;height:42px;border-radius:50%;border:1.5px solid #d8ad55;border-bottom:3.5px solid #6e4c12;background:linear-gradient(180deg,#5a3d16,#2e2108);color:#ffe9b0;font-size:18px;font-weight:900;box-shadow:0 5px 13px rgba(0,0,0,.45)}' +
      '.cc-toolbar{position:absolute;z-index:8;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));display:flex;align-items:flex-end;gap:5px;padding:6px 7px;background:rgba(35,23,10,.78);border:1.5px solid rgba(216,173,85,.8);border-radius:99px;backdrop-filter:blur(8px);box-shadow:0 14px 32px rgba(0,0,0,.6);max-width:98vw;overflow-x:auto;scrollbar-width:none}' +
      '.cc-toolbar::-webkit-scrollbar{display:none}' +
      '.cc-tool{position:relative;width:47px;height:47px;flex:none;border-radius:50%;border:2px solid #e7c36d;border-bottom:5px solid #6e4c12;background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);color:#fff;font-size:9.5px;font-weight:900;line-height:1.1;box-shadow:0 7px 16px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}' +
      '.cc-tool span{font-size:19px;line-height:1.05}.cc-tool:active{transform:translateY(3px);border-bottom-width:2px}' +
      '.cc-tool.sel{width:56px;height:56px;background:radial-gradient(circle at 35% 25%,#ff6072,#b30d25 72%);border-color:#ffd76a;border-bottom-color:#650716}' +
      '.cc-sheet{position:absolute;z-index:7;inset-inline:8px;bottom:calc(88px + env(safe-area-inset-bottom));max-height:46dvh;display:flex;flex-direction:column;overflow:hidden}' +
      '.cc-sheet.closed{display:none}' +
      '.cc-handle{width:52px;height:5px;border-radius:99px;background:rgba(255,233,176,.6);margin:8px auto 2px;border:0;padding:0}' +
      '.cc-sheetbody{overflow-y:auto;padding:2px 10px 12px;-webkit-overflow-scrolling:touch}' +
      '.cc-sheetbody .card{background:rgba(255,248,230,.07);border:1px solid rgba(216,173,85,.4);margin:8px 0;color:#fff}' +
      '.cc-searchrow{display:flex;gap:8px;padding:4px 0 10px}' +
      '.cc-searchrow input,.cc-searchrow select{flex:1;min-width:0;background:linear-gradient(180deg,#fffaf0,#f7e7bd);border:1.5px solid #a8843a;border-bottom:3.5px solid #7a5a1e;color:#34220c;border-radius:13px;padding:10px 11px;font-family:inherit;font-weight:800}' +
      '.cc-searchrow select{flex:0 0 118px}' +
      '.cc-demo-pill{position:absolute;z-index:6;right:8px;top:calc(104px + env(safe-area-inset-top));background:linear-gradient(180deg,#e8b84b,#a87416);border:1px solid #ffd76a;border-bottom:3px solid #5e4212;color:#34220c;border-radius:99px;padding:2px 9px;font-weight:900;font-size:10.5px;line-height:1.5;box-shadow:0 6px 14px rgba(0,0,0,.4);white-space:nowrap}' +
      '.cc-ic{display:inline-flex;vertical-align:-3px;line-height:0}.cc-ic svg{width:17px;height:17px}.cc-res .ic .cc-ic svg{width:14px;height:14px}.cc-layer .cc-ic svg,.cc-round .cc-ic svg{width:19px;height:19px}.cc-tool .cc-ic svg{width:20px;height:20px}.cc-titlebar .cc-ic svg{width:18px;height:18px}h3 .cc-ic svg{width:19px;height:19px}' +
      '.cc-visit-img{height:82px}' +
      '.cc-flag{animation:ccWave 1.1s ease-in-out infinite;transform-origin:left center;transform-box:fill-box}' +
      '@keyframes ccWave{0%,100%{transform:skewY(0deg)}50%{transform:skewY(-7deg)}}' +
      '.cc-cloud{animation:ccDrift 46s linear infinite}' +
      '.cc-cloud2{animation:ccDrift 70s linear infinite reverse}' +
      '@keyframes ccDrift{from{transform:translateX(-40px)}to{transform:translateX(40px)}}' +
      '.cc-aidline{stroke-dasharray:5 6;animation:ccFlow 1.2s linear infinite}' +
      '@keyframes ccFlow{to{stroke-dashoffset:-22}}' +
      '.cc-reqpulse{animation:ccPulse 1.3s ease-in-out infinite;transform-origin:center;transform-box:fill-box}' +
      '@media (prefers-reduced-motion:reduce){.cc-cloud,.cc-cloud2,.cc-flag,.cc-aidline{animation:none}}';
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
      var route = 'M112,158 L78,252 L62,342 L68,486 L196,512 L328,438 L318,318';
      convoy = '<path d="' + route + '" fill="none" stroke="#d9a441" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"/>' +
        '<g><animateMotion dur="16s" repeatCount="indefinite" path="' + route + '"/>' +
        '<rect x="-9" y="-6" width="11" height="9" rx="1.5" fill="#f4ead2" stroke="#8a6a35"/>' +
        '<path d="M2,-3 h4.5 l3,3.5 V3 H2 Z" fill="#e8112d" stroke="#8a6a35"/>' +
        '<circle cx="-5" cy="4.5" r="2.4" fill="#2e2108"/><circle cx="5" cy="4.5" r="2.4" fill="#2e2108"/></g>';
    }
    var reqBy = {};
    DB.requests.forEach(function (r) { reqBy[r.requester_id] = r; });
    var pins = '';
    if (LAYERS.camps) {
      var zoneIdx = {};
      pins = camps.map(function (c) {
        var p = campPos(c), mine = c.user_id === uid();
        var col = mine ? '#d9a441' : (c.flag_color || '#e8112d');
        var req = LAYERS.req && reqBy[c.user_id];
        var sameN = camps.filter(function (x) { return x.zone === c.zone; }).length;
        /* v59 label placement: single camp -> below pin; crowded zone ->
           label on the outward side of the pin (away from zone centre)
           so neighbouring names separate, clamped inside the map. */
        var zc = zoneOf(c.zone), ddx = p.x - zc.x, ddy = p.y - zc.y;
        var sameList = camps.filter(function (x) { return x.zone === c.zone; });
        var side = 0;
        if (sameList.indexOf(c) >= (zc.slots ? zc.slots.length : 0))
          side = Math.abs(ddy) >= Math.abs(ddx) ? (ddy < 0 ? 1 : 0) : (ddx < 0 ? 3 : 2);
        /* pin label capped so a long camp name can never reach a city name */
        var name = String(c.camp_name || '');
        if (name.length > 18) name = name.slice(0, 17) + '…';
        var halfW = Math.min(74, 10 + name.length * 4.4);
        var lx = 0, ly = 30, anch = 'middle';
        /* Arabic SVG text: anchor 'start' extends LEFT, 'end' extends RIGHT */
        if (side === 1) { ly = -24; }
        else if (side === 2) { lx = 20; ly = 2; anch = 'end'; }
        else if (side === 3) { lx = -20; ly = 2; anch = 'start'; }
        if (anch === 'middle' && p.x - halfW < 6) { anch = 'end'; lx = -14; }
        if (anch === 'middle' && p.x + halfW > 394) { anch = 'start'; lx = 14; }
        if (anch === 'end' && p.x + lx + halfW * 2 > 396) { anch = 'start'; lx = -20; }
        if (anch === 'start' && p.x + lx - halfW * 2 < 4) { anch = 'end'; lx = 20; }
        var rankDy = side === 1 ? -12 : 12;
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
          '<text x="' + lx + '" y="' + ly + '" text-anchor="' + anch + '" font-size="10.5" fill="#fff" style="paint-order:stroke;stroke:rgba(20,12,4,.85);stroke-width:3.5px">' + esc(name) + '</text>' +
          '<text x="' + lx + '" y="' + (ly + rankDy) + '" text-anchor="' + anch + '" font-size="8.5" fill="#ffe1a1" style="paint-order:stroke;stroke:rgba(20,12,4,.85);stroke-width:3px">' + esc(c.rank_name || '') + '</text></g>';
      }).join('');
    }
    var cities = ZONES.map(function (z) {
      return (night ? '<circle cx="' + z.x + '" cy="' + z.y + '" r="10" fill="url(#ccGlow)"/>' : '') +
        '<circle cx="' + z.x + '" cy="' + z.y + '" r="3" fill="#fff" stroke="rgba(0,0,0,.45)" stroke-width="1.2"/>' +
        '<text x="' + z.lx + '" y="' + z.ly + '" text-anchor="' + z.la +
        '" font-size="11.5" fill="#fff" font-weight="800" style="paint-order:stroke;stroke:rgba(20,12,4,.8);stroke-width:3.5px">' + z.name + '</text>';
    }).join('');
    var stars = '';
    if (night) { for (var i = 0; i < 60; i++) { var sx = (i * 83) % 400, sy = (i * 47) % 420;
      stars += '<circle cx="' + sx + '" cy="' + sy + '" r="' + (i % 3 ? .9 : 1.5) + '" fill="#fff" opacity="' + (.35 + (i % 5) * .13) + '"/>'; } }
    var clouds = '<g fill="rgba(255,255,255,' + (night ? .05 : .13) + ')">' +
      '<g class="cc-cloud"><ellipse cx="110" cy="90" rx="62" ry="14"/><ellipse cx="146" cy="78" rx="38" ry="11"/></g>' +
      '<g class="cc-cloud2"><ellipse cx="300" cy="170" rx="66" ry="15"/><ellipse cx="264" cy="156" rx="36" ry="11"/></g></g>';
    return '<svg class="cc-map" id="ccMapSvg" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" role="img" aria-label="خريطة مخيمات جنوب سيناء">' +
      '<defs><radialGradient id="ccGlow"><stop offset="0" stop-color="rgba(255,205,110,.9)"/><stop offset="1" stop-color="rgba(255,205,110,0)"/></radialGradient>' +
      '<linearGradient id="ccNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(6,12,38,.62)"/><stop offset="1" stop-color="rgba(4,8,28,.78)"/></linearGradient></defs>' +
      '<g id="ccWorld" transform="translate(' + VIEW.x + ',' + VIEW.y + ') scale(' + VIEW.k + ')">' +
      '<image href="assets/sinai-map-painted.webp" x="-60" y="-40" width="520" height="940" preserveAspectRatio="xMidYMid slice"/>' +
      (night ? '<rect x="-60" y="-40" width="520" height="940" fill="url(#ccNight)"/>' : '') +
      stars + convoy + aidLines + cities + pins + clouds +
      '<text x="30" y="420" font-size="13" fill="rgba(255,255,255,.85)" font-weight="800" transform="rotate(-74 30 420)" style="paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:3px">خليج السويس</text>' +
      '<text x="376" y="400" font-size="13" fill="rgba(255,255,255,.85)" font-weight="800" transform="rotate(74 376 400)" style="paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:3px">خليج العقبة</text>' +
      '</g></svg>';
  }

  function indBars(c) {
    var rows = [[ic('heart') + ' الصحة', c.health], [ic('smile') + ' الرضا', c.morale], [ic('shield') + ' الأمان', c.safety], [ic('lock') + ' الخصوصية', c.privacy]];
    return '<div class="cc-ind">' + rows.map(function (r) {
      return '<div><div class="lb"><span>' + r[0] + '</span><b>' + ar(r[1] || 0) + '%</b></div>' +
        '<div class="cc-bar"><i style="width:' + Math.max(0, Math.min(100, r[1] || 0)) + '%"></i></div></div>';
    }).join('') + '</div>';
  }
  function campCard(c, mine) {
    return '<div class="card" id="ccVisit">' +
      '<img class="cc-visit-img" src="assets/camp-map-day.webp" alt="" loading="lazy" onerror="this.remove()">' +
      '<h3 style="margin:12px 0 2px">' + ic('tent') + ' ' + esc(c.camp_name) +
      '<span class="cc-badge">' + esc(c.rank_name) + '</span>' +
      (mine ? '<span class="cc-badge" style="border-color:var(--gold);color:var(--gold)">مخيمك</span>' : '') + '</h3>' +
      '<p class="cc-note" style="margin-top:2px">القائد: ' + esc(c.display_name) + ' · قرب ' + zoneOf(c.zone).name +
      ' · ' + ar(c.people || 0) + ' نازح · متوسط المؤشرات ' + ar(c.avg_ind || 0) + '%</p>' +
      indBars(c) +
      (mine ? '' :
        '<div class="cc-row"><button class="btn btn-red" data-cc="aid-open" data-to="' + esc(c.user_id) + '">' + ic('hand') + ' ابعت مساعدة</button>' +
        '<button class="btn" data-cc="ask-neighbour" data-to="' + esc(c.user_id) + '">' + ic('people') + ' اطلب مساعدة</button></div>') +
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
    if (!localDemo() && sbOk()) {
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
      function () { good(); toast('وصلت مساعدتك لـ«' + campNameOf(toId) + '»: ' + ar(amount) + ' ' + RES[resKey].unit + ' ' + RES[resKey].name + ''); done(); });
  }
  function claimAid(aidId) {
    var a = DB.aid.filter(function (x) { return String(x.id) === String(aidId); })[0];
    if (!a || a.claimed || a.receiver_id !== uid()) return;
    a.claimed = true; gain(a.resource, a.amount); good();
    toast('استلمت ' + ar(a.amount) + ' ' + RES[a.resource].unit + ' ' + RES[a.resource].name + ' في مخيمك');
    if (!localDemo() && sbOk()) Promise.resolve(sb.from('camp_aid').update({ claimed: true }).eq('id', a.id)).catch(function () {});
    else { var d = demoStore(); d.aid.forEach(function (x) { if (String(x.id) === String(aidId)) x.claimed = true; }); saveDemo(d); }
    render();
  }
  function createRequest(resKey, amount) {
    var row = { id: 'req-' + Date.now(), requester_id: uid(), resource: resKey, amount: amount,
                note: '', fulfilled: false, created_at: new Date().toISOString() };
    DB.requests.unshift(row);
    if (!localDemo() && sbOk()) {
      Promise.resolve(sb.from('camp_requests').insert({ requester_id: uid(), resource: resKey, amount: amount }))
        .then(function (r) { if (r && r.error) toast('الطلب ظهر عندك، بس الخادم رفضه.'); render(); }).catch(function () { render(); });
    } else { var d = demoStore(); d.requests.unshift(row); saveDemo(d); render(); }
    toast('طلبك اتنشر على لوحة الطلبات');
  }
  function fulfilRequest(reqId) {
    var r = DB.requests.filter(function (x) { return String(x.id) === String(reqId); })[0];
    if (!r || r.requester_id === uid()) return;
    sendAid(r.requester_id, r.resource, Math.min(r.amount, RES[r.resource].cap), 'request_fulfill', function () {
      r.fulfilled = true;
      DB.requests = DB.requests.filter(function (x) { return String(x.id) !== String(reqId); });
      if (!localDemo() && sbOk()) Promise.resolve(sb.from('camp_requests').update({ fulfilled: true }).eq('id', r.id)).catch(function () {});
      else { var d = demoStore(); d.requests.forEach(function (x) { if (String(x.id) === String(reqId)) x.fulfilled = true; }); saveDemo(d); }
      render();
    });
  }
  function askNeighbour(toId) {
    /* ask a specific neighbour: publishes a request; in demo mode the
       fictional neighbour answers with aid so the loop is visible. */
    createRequest(SEL.reqRes, SEL.reqAmt);
    if (localDemo()) {
      setTimeout(function () {
        var row = { id: 'aid-' + Date.now(), sender_id: toId, receiver_id: uid(), resource: SEL.reqRes,
                    amount: SEL.reqAmt, kind: 'gift', claimed: false, created_at: new Date().toISOString() };
        DB.aid.unshift(row);
        var d = demoStore(); d.aid.unshift(row);
        d.requests.forEach(function (x) { if (x.requester_id === uid() && !x.fulfilled) x.fulfilled = true; });
        saveDemo(d);
        DB.requests = DB.requests.filter(function (x) { return x.requester_id !== uid(); });
        toast('«' + campNameOf(toId) + '» رد عليك بمساعدة — استلمها من صندوق الوارد');
        if ($('coopBody') && !$('scr-campcoop').classList.contains('hidden')) render();
      }, 2500);
    }
  }
  function contributeGoal(resKey, amount) {
    if (!spend(resKey, amount)) { toast('مواردك ما تكفيش للمساهمة دي.'); return; }
    DB.goal[resKey] += amount; good();
    toast('ساهمت في ' + GOAL.title + ' بـ' + ar(amount) + ' ' + RES[resKey].unit + ' ' + RES[resKey].name + '');
    if (!localDemo() && sbOk()) {
      Promise.resolve(sb.from('camp_goal_contrib').insert({ user_id: uid(), resource: resKey, amount: amount }))
        .then(function (r) { if (r && r.error) toast('المساهمة اتسجلت عندك، بس الخادم رفضها.'); render(); }).catch(function () { render(); });
    } else { var d = demoStore(); d.goal = DB.goal; saveDemo(d); render(); }
  }

  /* ---------- render ---------- */
  function resChips(selKey, amtKey, keys) {
    return '<div class="cc-chips">' + keys.map(function (k) {
      return '<button class="cc-chip' + (SEL[selKey] === k ? ' sel' : '') + '" data-cc="res" data-sel="' + selKey +
        '" data-amt="' + amtKey + '" data-k="' + k + '">' + resIc(k) + ' ' + RES[k].name + '</button>';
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

    panels.goal = '<div class="card" id="ccGoal"><h3 style="margin:0">' + ic('truck') + ' ' + GOAL.title + '</h3><p class="cc-note">' + GOAL.text + '</p>' +
      '<div class="cc-bar"><i style="width:' + Math.min(100, goalPct) + '%"></i></div>' +
      '<p class="cc-note">تقدم القافلة ' + ar(goalPct) + '% · ' + resIc('water') + ' <span dir="ltr">' + DB.goal.water + '/' + GOAL.target.water +
      '</span> · ' + resIc('food') + ' <span dir="ltr">' + DB.goal.food + '/' + GOAL.target.food + '</span> · ' + resIc('blankets') + ' <span dir="ltr">' +
      DB.goal.blankets + '/' + GOAL.target.blankets + '</span></p>' +
      resChips('goalRes', 'goalAmt', ['water', 'food', 'blankets']) +
      '<button class="btn btn-red" data-cc="goal">' + (SEL.goalArmed
        ? 'تأكيد المساهمة: ' + ar(SEL.goalAmt) + ' ' + RES[SEL.goalRes].unit + ' ' + RES[SEL.goalRes].name + '؟'
        : 'ساهم في القافلة من مواردك') + '</button></div>';

    var mineHtml = '<div class="card"><h3 style="margin:0">' + ic('tent') + ' مخيمك على الخريطة</h3>';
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
    mineHtml += '<p class="cc-note">مواردك المتاحة للمساعدة: ' + resIc('water') + ' ' + ar(mine.res.water || 0) + ' · ' + resIc('food') + ' ' + ar(mine.res.food || 0) +
      ' · ' + resIc('blankets') + ' ' + ar(mine.res.blankets || 0) + ' · ' + resIc('volunteers') + ' ' + ar(mine.res.volunteers || 0) +
      (mine.live ? ' (من مخيمك الشغال دلوقتي)' : '') +
      '<br>مساعدات بعتها النهاردة: ' + ar(sendsToday()) + ' من ' + ar(DAILY_SENDS) + ' — النقاط ما بتتحولش بين اللاعبين.</p></div>';
    panels.mine = mineHtml;

    var vc = visiting ? DB.camps.filter(function (c) { return c.user_id === visiting; })[0] : null;
    panels.visit = vc ? campCard(vc, vc.user_id === uid())
      : '<div class="card"><h3 style="margin:0">' + ic('eye') + ' زيارة مخيم</h3><p class="cc-note">دوس على أي خيمة على الخريطة عشان تزور مخيم صاحبها وتشوف رتبته ومؤشراته، من غير ما تسيب الخريطة.</p></div>';

    panels.aid = SEL.aidTo
      ? '<div class="card" id="ccAid"><h3 style="margin:0">' + ic('hand') + ' مساعدة لـ«' + esc(campNameOf(SEL.aidTo)) + '»</h3>' +
        resChips('aidRes', 'aidAmt', ['water', 'food', 'blankets', 'volunteers']) +
        '<button class="btn btn-red" data-cc="aid-send">' + (SEL.aidArmed
          ? 'تأكيد الإرسال: ' + ar(SEL.aidAmt) + ' ' + RES[SEL.aidRes].unit + ' ' + RES[SEL.aidRes].name + '؟'
          : 'ابعت المساعدة') + '</button>' +
        '<button class="btn" data-cc="aid-cancel">إلغاء</button></div>'
      : '<div class="card"><h3 style="margin:0">' + ic('hand') + ' إرسال مساعدة</h3><p class="cc-note">زور مخيم جار من الخريطة ودوس «ابعت مساعدة»، وهتظهر هنا بلمستين: معاينة ثم تأكيد.</p></div>';

    var reqHtml = '<div class="card"><h3 style="margin:0">' + ic('people') + ' لوحة طلبات المساعدة</h3>';
    if (!DB.requests.length) reqHtml += '<p class="cc-note">مفيش طلبات مفتوحة دلوقتي.</p>';
    else reqHtml += '<ul class="cc-log">' + DB.requests.map(function (r) {
      var mineReq = r.requester_id === uid();
      return '<li>' + resIc(r.resource) + ' «' + esc(campNameOf(r.requester_id)) + '» محتاج ' + ar(r.amount) + ' ' +
        RES[r.resource].unit + ' ' + RES[r.resource].name + (r.note ? ' — ' + esc(r.note) : '') +
        (mineReq ? ' <span class="cc-badge">طلبك</span>'
                 : ' <button class="cc-chip" data-cc="fulfil" data-id="' + esc(r.id) + '">لبّي الطلب</button>') + '</li>';
    }).join('') + '</ul>';
    reqHtml += '<p class="cc-note">اطلب مساعدة لمخيمك:</p>' + resChips('reqRes', 'reqAmt', ['water', 'food', 'blankets', 'volunteers']) +
      '<button class="btn btn-red" data-cc="request">انشر طلب المساعدة</button></div>';
    panels.req = reqHtml;

    var inboxHtml = '<div class="card"><h3 style="margin:0">' + ic('gift') + ' صندوق الوارد وسجل المساعدات</h3>';
    if (inbox.length) inboxHtml += '<ul class="cc-log">' + inbox.map(function (a) {
      return '<li>' + resIc(a.resource) + ' من «' + esc(campNameOf(a.sender_id)) + '»: ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name +
        ' <button class="cc-chip" data-cc="claim" data-id="' + esc(a.id) + '">استلم</button></li>';
    }).join('') + '</ul>';
    else inboxHtml += '<p class="cc-note">مفيش مساعدات مستنية الاستلام.</p>';
    var log = DB.aid.slice(0, 8);
    if (log.length) inboxHtml += '<ul class="cc-log">' + log.map(function (a) {
      var out = a.sender_id === uid();
      return '<li>' + (out ? 'بعت' : 'جالك') + ' ' + resIc(a.resource) + ' ' + ar(a.amount) + ' ' +
        RES[a.resource].unit + ' ' + RES[a.resource].name + (out ? ' لـ«' + esc(campNameOf(a.receiver_id)) + '»'
        : ' من «' + esc(campNameOf(a.sender_id)) + '»') + (a.claimed ? ' · اتستلمت' : '') + '</li>';
    }).join('') + '</ul>';
    panels.inbox = inboxHtml + '</div>';

    panels.list = '<div class="card"><h3 style="margin:0">' + ic('tent') + ' كل المخيمات (' + ar(visibleCamps().length) + ')</h3>' +
      '<div class="cc-searchrow"><input id="ccSearch" type="search" placeholder="دور على مخيم أو مدينة…" value="' + esc(QUERY) + '">' +
      '<select id="ccRank"><option value="">كل الرتب</option>' + RANK_NAMES.map(function (r) {
        return '<option' + (RANKF === r ? ' selected' : '') + '>' + r + '</option>';
      }).join('') + '</select></div><div class="cc-chips">' +
      visibleCamps().map(function (c) {
        return '<button class="cc-chip' + (visiting === c.user_id ? ' sel' : '') + '" data-cc="visit" data-to="' + esc(c.user_id) + '">' + ic('tent') + ' ' +
          esc(c.camp_name) + ' · ' + esc(c.rank_name) + '</button>';
      }).join('') + '</div>' +
      '<p class="cc-note">اسحب الخريطة وقرّب بإصبعين أو بأزرار الزوم. موقع الخيمة على خريطة اللعبة بس — لا موقع حقيقي ولا بيانات خاصة.</p></div>';

    var tabs = [['list', 'tent', 'المخيمات'], ['visit', 'eye', 'زيارة'], ['aid', 'hand', 'مساعدة'], ['req', 'people', 'طلبات'],
                ['goal', 'truck', 'القافلة'], ['inbox', 'gift', 'الوارد' + (inbox.length ? ' ' + ar(inbox.length) : '')], ['mine', 'map', 'مخيمي']];
    var layers = [['camps', 'tent', 'مخيمات'], ['aid', 'hand', 'خطوط مساعدات'], ['req', 'alert', 'طلبات'], ['goal', 'truck', 'قافلة']];

    body.innerHTML =
      '<div class="cc-stage" id="ccStage">' + mapSvg() +
      '<div class="cc-hud">' +
        '<div class="cc-glass cc-titlebar"><button class="cc-round" data-cc="quit" title="' + (RETURN_TO === 'camp' ? 'رجوع لقائد مخيم' : 'رجوع') + '" aria-label="' + (RETURN_TO === 'camp' ? 'رجوع لقائد مخيم' : 'رجوع') + '">' + ic('back') + '</button><b>' + ic('map') + ' خريطة مخيمات جنوب سيناء</b>' +
        '<button class="cc-round" data-cc="night" title="ليل/نهار">' + ic(isNight() ? 'sun' : 'moon') + '</button>' +
        '<button class="cc-round" data-cc="fs" title="شاشة كاملة">' + ic('expand') + '</button></div>' +
        '<div class="cc-resbar">' +
          '<div class="cc-res"><span class="ic">' + ic('tent') + '</span><span><small>مخيمات</small><b>' + ar(DB.camps.length) + '</b></span></div>' +
          '<div class="cc-res"><span class="ic">' + resIc('water') + '</span><span><small>مياهك</small><b>' + ar(mine.res.water || 0) + '</b></span></div>' +
          '<div class="cc-res"><span class="ic">' + resIc('food') + '</span><span><small>أكلك</small><b>' + ar(mine.res.food || 0) + '</b></span></div>' +
          '<div class="cc-res"><span class="ic">' + resIc('blankets') + '</span><span><small>بطاطين</small><b>' + ar(mine.res.blankets || 0) + '</b></span></div>' +
          '<div class="cc-res"><span class="ic">' + ic('truck') + '</span><span><small>القافلة</small><b>' + ar(goalPct) + '%</b></span></div>' +
        '</div>' +
      '</div>' +
      /* Layer toggles: vertical rail on the empty east edge below the badge
         (the old horizontal HUD row sat on the Ras Sudr name at 390px).
         Demo mode: one small badge on the empty north-east sea — declared,
         never a banner over the map. */
      '<div class="cc-layers">' + layers.map(function (l) {
          return '<button class="cc-layer' + (LAYERS[l[0]] ? '' : ' off') + '" data-cc="layer" data-l="' + l[0] + '" title="' + l[2] + '" aria-label="طبقة ' + l[2] + '">' + ic(l[1]) + '</button>';
        }).join('') + '</div>' +
      (DB.demo ? '<span class="cc-demo-pill" title="وضع تجريبي — المخيمات اللي حواليك تجريبية للعرض لحد ما مخيمات حقيقية تظهر على الخريطة">تجريبي</span>' : '') +
      '<div class="cc-zoom"><button data-cc="zin" title="تقريب">＋</button>' +
      '<button data-cc="zout" title="إبعاد">－</button>' +
      '<button data-cc="zreset" title="إعادة ضبط">⌖</button></div>' +
      '<div class="cc-glass cc-sheet' + (SHEET_OPEN ? '' : ' closed') + '">' +
        '<button class="cc-handle" data-cc="sheet" aria-label="قفل اللوحة"></button>' +
        '<div class="cc-sheetbody">' + (panels[SHEET] || panels.list) + '</div>' +
      '</div>' +
      '<div class="cc-toolbar">' + tabs.map(function (t) {
          return '<button class="cc-tool' + (SHEET === t[0] && SHEET_OPEN ? ' sel' : '') + '" data-cc="tab" data-t="' + t[0] + '">' + ic(t[1]) + t[2] + '</button>';
        }).join('') + '</div>' +
      '</div>';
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
        else if (act === 'quit') { quitCoop(); }
        else if (act === 'tab') { var tt = b.getAttribute('data-t'); if (SHEET === tt && SHEET_OPEN) SHEET_OPEN = false; else { SHEET = tt; SHEET_OPEN = true; } render(); }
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
        else if (act === 'publish') publishMine(function () { toast('مخيمك محدث على الخريطة'); render(); });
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

  /* v59: the map is only opened from inside camp leader (no menu tile),
     and campsim calls openCampCoop() with no argument — so back returns
     to camp leader by default. Only an explicit 'home'/false opts out. */
  var RETURN_TO = 'camp';
  function quitCoop() {
    if (RETURN_TO === 'camp' && $('scr-camp')) {
      RETURN_TO = null;
      try { show('scr-camp'); } catch (e) {}
      var camp = $('scr-camp'); if (camp) camp.classList.remove('hidden');
      var coop = $('scr-campcoop'); if (coop) coop.classList.add('hidden');
      return;
    }
    RETURN_TO = null;
    try { if (typeof renderHome === 'function') renderHome(); } catch (e) {}
    try { show('scr-home'); } catch (e) {}
  }
  function openCoop(from) {
    var f = (from && typeof from === 'object') ? (from.from || from.returnTo) : from;
    RETURN_TO = (f === 'home' || f === 'scr-home' || f === false) ? null : 'camp';
    try { show('scr-campcoop'); } catch (e) {}
    var s = $('scr-campcoop'); if (s) s.classList.remove('hidden');
    var body = $('coopBody');
    if (body) body.innerHTML = '<div class="card"><p class="cc-note">جارٍ تحميل خريطة المخيمات…</p></div>';
    loadAll(function () {
      if (!DB.hidden) publishMine(render); else render();
    });
  }
  try { window.openCampCoop = openCoop; } catch (e) {}
  try { window.c7OpenCampCoop = openCoop; } catch (e) {}
  try {
    window.__coopTest = { db: function () { return DB; }, open: openCoop, render: render, view: function () { return VIEW; }, setNight: function (v) { NIGHT = v; render(); }, setSheet: function (t) { SHEET = t; SHEET_OPEN = true; render(); },
                          sendAid: sendAid, contributeGoal: contributeGoal };
  } catch (e) {}
})();
