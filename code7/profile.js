/* CODE 7 — الملف الشخصي الاحترافي (v10): صورة اللاعب + الألقاب + الأوسمة.
   Module: profile.js — self-contained IIFE, loads AFTER app.js.
   STORAGE VERDICT (same as the WS4 learning store): game_progress has a FIXED
   column set and profiles' known columns are identity-only (full_name /
   membership_no / phone) — there is no verified avatar column, so the photo
   lives in a dedicated localStorage store keyed by userId
   ('code7-photo-<userId>', a ≤256px JPEG data URL, ~15–30 KB). A best-effort
   Supabase profiles.avatar_url update is attempted for volunteers inside
   try/catch — if the column does not exist it fails silently and the local
   copy stands; login can NEVER break because of the photo. Titles + the
   badge-seen set are localStorage too ('code7-title-<userId>',
   'code7-badges-seen-<userId>'). Badges themselves are COMPUTED from existing
   progress data on every read — nothing extra is persisted for them. */
(function () {
  'use strict';

  /* ---------- tiny guarded helpers (mirror the other modules' style) ---------- */
  function $(id) { try { return (typeof el === 'function') ? el(id) : document.getElementById(id); } catch (e) { return document.getElementById(id); } }
  function ar(n) { try { return AR(n); } catch (e) { return String(n); } }
  function escH(x) { try { if (typeof esc === 'function') return esc(x); } catch (e) {} return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }
  function uid() { try { return (typeof ME !== 'undefined' && ME && ME.userId) ? ME.userId : ''; } catch (e) { return ''; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function lsJSON(k, dflt) { try { var v = JSON.parse(lsGet(k) || 'null'); return (v && typeof v === 'object') ? v : dflt; } catch (e) { return dflt; } }

  /* ---------- mission leader recognition (membership 573 — mirrors app.js isOwner precedent) ---------- */
  var LEADER_NO = 573, LEADER_NAME = 'ق. حنين المنجي', LEADER_TITLE = 'قائدة المهمة';
  function isLeaderUser() { try { return (typeof ME !== 'undefined' && ME && ME.type === 'volunteer' && +ME.membership === LEADER_NO); } catch (e) { return false; } }

  /* ---------- photo ---------- */
  var photoKey = function () { return 'code7-photo-' + uid(); };
  function getPhoto() { var u = uid(); if (!u) return null; var v = lsGet(photoKey()); return (v && v.indexOf('data:image/') === 0) ? v : null; }
  function setPhoto(dataUrl) {
    if (!uid()) return false;
    if (!dataUrl) { lsDel(photoKey()); return true; }
    var ok = lsSet(photoKey(), dataUrl);
    /* best-effort cloud mirror for volunteers — NEVER blocks or breaks anything */
    try {
      if (typeof ME !== 'undefined' && ME && ME.type === 'volunteer' && typeof sb !== 'undefined' && sb) {
        Promise.resolve(sb.from('profiles').update({ avatar_url: dataUrl }).eq('id', ME.userId)).catch(function () {});
      }
    } catch (e) {}
    return ok;
  }
  function fileToPhoto(file, done) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var S = 256, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        var sc = Math.min(1, S / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        done(cv.toDataURL('image/jpeg', 0.85));
      } catch (e) { URL.revokeObjectURL(url); done(null); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); done(null); };
    img.src = url;
  }

  /* ---------- progress readers (existing data only, all guarded) ---------- */
  function seasonDoneSafe(n) { try { return (typeof seasonDone === 'function') && seasonDone(n); } catch (e) { return false; } }
  function stars() { try { return totalStars(); } catch (e) { return 0; } }
  function points() { try { return totalPoints(); } catch (e) { return 0; } }
  function rankLvl() { try { return rankInfo(points()).level; } catch (e) { return 0; } }
  function streak() { try { return (typeof P !== 'undefined' && P && P.streak_count) || 0; } catch (e) { return 0; } }
  function epsDone() { try { return Object.keys(P.episodes || {}).length; } catch (e) { return 0; } }
  function shiftBest() { return +(lsGet('code7-shift-' + uid()) || 0) || 0; }
  function opsBest() { return +(lsGet('code7-ops-' + uid()) || 0) || 0; }
  function weeklyDone() { var r = lsJSON('code7-weekly-' + uid(), null); return !!(r && r.missionId); }
  function simBestMax() { var b = lsJSON('code7-sim-best', {}); var m = 0; Object.keys(b).forEach(function (k) { m = Math.max(m, +(b[k] || 0)); }); return m; }
  function labState() { return lsJSON('code7-lab-' + uid(), { cpr: 0, myth: 0, seq: {} }); }
  function careerAvg() {
    var s = lsJSON('code7-career-' + uid(), null);
    if (!s || !s.ratings) return null;
    var v = Object.values(s.ratings).filter(function (x) { return x != null; });
    if (!v.length) return null;
    return Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10;
  }

  /* ---------- titles («اللقب»): rank ladder + achievement titles, player picks among unlocked ---------- */
  var TITLES = [
    { id: 'r0', name: 'متطوع جديد',   cond: 'بداية المشوار',                 test: function () { return true; } },
    { id: 'r1', name: 'متطوع نشط',    cond: '١٠٠ نقطة (رتبة متطوع نشط)',     test: function () { return rankLvl() >= 1; } },
    { id: 'r2', name: 'مسعف ميداني',  cond: '٢٤٠ نقطة (رتبة مسعف ميداني)',   test: function () { return rankLvl() >= 2; } },
    { id: 'r3', name: 'قائد فريق',    cond: '٤٠٠ نقطة (رتبة قائد فريق)',     test: function () { return rankLvl() >= 3; } },
    { id: 's2', name: 'راكب السيل',   cond: 'خلّص الموسم ٢ «السيل»',         test: function () { return seasonDoneSafe(2); } },
    { id: 's3', name: 'ساهر الدائري', cond: 'خلّص الموسم ٣ «ليلة على الدائري»', test: function () { return seasonDoneSafe(3); } },
    { id: 's4', name: 'شاهد الزلزال', cond: 'خلّص الموسم ٤ «٣:٠٩»',          test: function () { return seasonDoneSafe(4); } },
    { id: 'sh', name: 'مناوب الفرع',  cond: '١٨٠ نقطة في مناوبة واحدة',      test: function () { return shiftBest() >= 180; } },
    { id: 'wk', name: 'بطل الأسبوع',  cond: 'خلّص مهمة أسبوع',               test: function () { return weeklyDone(); } },
    { id: 'cr', name: 'قائد المسيرة', cond: 'متوسط تقييم مسيرة ٨.٥+',        test: function () { var a = careerAvg(); return a != null && a >= 8.5; } }
  ];
  function titleUnlocked(t) { try { return !!t.test(); } catch (e) { return false; } }
  function chosenTitleId() { return lsGet('code7-title-' + uid()) || ''; }
  function currentTitle() {
    var cid = chosenTitleId();
    for (var i = 0; i < TITLES.length; i++) if (TITLES[i].id === cid && titleUnlocked(TITLES[i])) return TITLES[i];
    /* default: the highest unlocked rank-ladder title */
    var best = TITLES[0];
    TITLES.forEach(function (t) { if (t.id.charAt(0) === 'r' && titleUnlocked(t)) best = t; });
    return best;
  }

  /* ---------- badges («الأوسمة»): computed from existing progress ---------- */
  var BADGES = [
    { id: 'first',  icon: '🌟', name: 'أول نجمة',      desc: 'أول نجمة من أول حلقة',            test: function () { return stars() >= 1; } },
    { id: 's1',     icon: '🎬', name: 'بطل الشارة',    desc: 'خلّص الموسم ١ «الشارة»',          test: function () { return seasonDoneSafe(1); } },
    { id: 's2',     icon: '🌊', name: 'راكب السيل',    desc: 'خلّص الموسم ٢ «السيل»',           test: function () { return seasonDoneSafe(2); } },
    { id: 's3',     icon: '🌙', name: 'ساهر الدائري',  desc: 'خلّص الموسم ٣ «ليلة على الدائري»', test: function () { return seasonDoneSafe(3); } },
    { id: 's4',     icon: '🏛️', name: 'شاهد الزلزال', desc: 'خلّص الموسم ٤ «٣:٠٩»',             test: function () { return seasonDoneSafe(4); } },
    { id: 'stars',  icon: '⭐', name: 'جامع النجوم',   desc: '٦٠ نجمة من ٨٧',                   test: function () { return stars() >= 60; } },
    { id: 'pts',    icon: '🎯', name: 'قنّاص النقاط',  desc: '٤٠٠ نقطة — رتبة قائد فريق',       test: function () { return points() >= 400; } },
    { id: 'streak', icon: '🔥', name: 'ملتزم',         desc: '٧ أيام لعب متتالية',               test: function () { return streak() >= 7; } },
    { id: 'shift',  icon: '🗺️', name: 'مناوب متمكن',  desc: '١٨٠ نقطة في مناوبة واحدة',        test: function () { return shiftBest() >= 180; } },
    { id: 'weekly', icon: '📅', name: 'بطل الأسبوع',   desc: 'خلّص مهمة أسبوع كاملة',            test: function () { return weeklyDone(); } },
    { id: 'sim',    icon: '⚡', name: 'سريع البديهة',  desc: '٢٥٠ نقطة في موقف سريع واحد',       test: function () { return simBestMax() >= 250; } },
    { id: 'lab',    icon: '🧪', name: 'خبير الإسعافات', desc: 'المختبر كله: إنعاش + ٤ سيناريوهات ترتيب + ٩ أساطير', test: function () { var L = labState(); return (L.cpr || 0) >= 1 && Object.keys(L.seq || {}).length >= 4 && (L.myth || 0) >= 9; } },
    { id: 'career', icon: '🧭', name: 'مسيرة ذهبية',   desc: 'متوسط تقييم مسيرة ٨.٥ من ١٠',      test: function () { var a = careerAvg(); return a != null && a >= 8.5; } }
  ];
  function badgeUnlocked(b) { try { return !!b.test(); } catch (e) { return false; } }
  function badgeStates() { return BADGES.map(function (b) { return { id: b.id, icon: b.icon, name: b.name, desc: b.desc, unlocked: badgeUnlocked(b) }; }); }
  function topBadges(n) { return badgeStates().filter(function (b) { return b.unlocked; }).slice(0, n); }

  /* ---------- new-badge celebration (once per badge, persisted seen-set) ---------- */
  var seenKey = function () { return 'code7-badges-seen-' + uid(); };
  function toast(html) {
    var t = $('pfToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'pfToast'; t.className = 'pf-toast hidden';
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.classList.remove('hidden');
    try { if (typeof snd === 'function') snd('success'); } catch (e) {}
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.add('hidden'); }, 4200);
  }
  function checkBadges() {
    if (!uid()) return;
    var unlocked = badgeStates().filter(function (b) { return b.unlocked; }).map(function (b) { return b.id; });
    var raw = lsGet(seenKey());
    if (raw === null) { lsSet(seenKey(), JSON.stringify(unlocked)); return; } /* first run: adopt silently */
    var seen = []; try { seen = JSON.parse(raw) || []; } catch (e) {}
    var fresh = badgeStates().filter(function (b) { return b.unlocked && seen.indexOf(b.id) === -1; });
    if (fresh.length) {
      lsSet(seenKey(), JSON.stringify(unlocked));
      var b0 = fresh[0];
      toast('🏅 <b>وسام جديد!</b> ' + b0.icon + ' «' + escH(b0.name) + '»' + (fresh.length > 1 ? ' — و' + ar(fresh.length - 1) + ' كمان في رف أوسمتك' : ''));
    }
  }

  /* ---------- apply photo + title wherever the player appears ---------- */
  function applyProfileUI() {
    if (!uid()) return;
    var photo = getPhoto();
    /* hero medallion (renderHome has just reset it to the initial letter) */
    var av = $('pcAvatar');
    if (av && photo) {
      av.innerHTML = '<img src="' + photo + '" alt="">';
      av.classList.add('has-photo');
    }
    /* hero meta line gains the chosen title — the leader's meta carries her mission title */
    var meta = $('pcMeta');
    if (meta && typeof ME !== 'undefined' && ME) {
      var base = (ME.type === 'volunteer' ? 'متطوع — الهلال الأحمر' : 'زائر');
      meta.textContent = isLeaderUser() ? base + ' · 🎖 ' + LEADER_TITLE : base + ' · اللقب: «' + currentTitle().name + '»';
    }
    renderPanel();
    checkBadges();
  }

  /* ---------- profile panel (injected into #panel-profile) ---------- */
  function avatarHTML(size) {
    var photo = getPhoto();
    var initial = '?';
    try { if (typeof ME !== 'undefined' && ME && ME.name) initial = ME.name.trim().charAt(0) || '?'; } catch (e) {}
    if (photo) return '<div class="pf-avatar" style="width:' + size + 'px;height:' + size + 'px"><img src="' + photo + '" alt=""></div>';
    var lvl = 0; try { lvl = rankInfo(points()).level; } catch (e) {}
    return '<div class="pf-avatar medallion r' + lvl + '" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.38) + 'px">' + escH(initial) + '</div>';
  }
  function renderPanel() {
    var slot = $('pfSlot');
    if (!slot || !uid()) return;
    var photo = getPhoto();
    var title = currentTitle();
    var leader = isLeaderUser();
    var states = badgeStates();
    var unCount = states.filter(function (b) { return b.unlocked; }).length;
    slot.innerHTML =
      '<div class="card pf-head">' +
        '<div class="pf-head-row">' + avatarHTML(84) +
          '<div class="pf-id"><div class="pf-name">' + escH((typeof ME !== 'undefined' && ME && ME.name) || 'لاعب') + '</div>' +
          (leader ? '<div class="pf-leader-badge">🎖 ' + LEADER_NAME + ' — ' + LEADER_TITLE + '</div>' : '') +
          '<div class="pf-title-line">اللقب: «' + escH(leader ? LEADER_TITLE : title.name) + '»</div>' +
          '<div class="pf-sub">' + escH((typeof rankFor === 'function') ? rankFor(points()) : '') + ' · ' + ar(points()) + ' نقطة · ⭐ ' + ar(stars()) + '</div></div>' +
        '</div>' +
        '<div class="pf-photo-btns">' +
          '<button class="btn btn-red small" id="pfPhotoBtn">📷 ' + (photo ? 'غيّر صورتك' : 'حط صورتك') + '</button>' +
          (photo ? '<button class="btn btn-dark small" id="pfPhotoDel">🗑 شيل الصورة</button>' : '') +
          '<input type="file" id="pfPhotoFile" accept="image/*" class="hidden">' +
        '</div>' +
        '<p class="pf-note">صورتك بتظهر في الواجهة وكارت النتيجة ولوحة الأوائل. بتتخزن على جهازك ده (وبنحاول نرفعها لحسابك لو أنت متطوع).</p>' +
        '<div class="msg" id="pfPhotoMsg"></div>' +
      '</div>' +
      '<div class="card"><h3>🎖 اختار لقبك</h3><div class="pf-titles">' +
        TITLES.map(function (t) {
          var un = titleUnlocked(t);
          var on = currentTitle().id === t.id;
          return '<button class="pf-title-chip' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-title="' + t.id + '" ' + (un ? '' : 'disabled') + '>' +
            (on ? '✓ ' : '') + escH(t.name) + '<small>' + (un ? (on ? 'لقبك الحالي' : 'دوس عشان يبقى لقبك') : '🔒 ' + escH(t.cond)) + '</small></button>';
        }).join('') +
      '</div></div>' +
      '<div class="card"><h3>🏅 رف الأوسمة — ' + ar(unCount) + ' من ' + ar(states.length) + '</h3><div class="pf-badges">' +
        states.map(function (b) {
          return '<div class="pf-badge' + (b.unlocked ? '' : ' locked') + '"><span class="pf-bi">' + b.icon + '</span><b>' + escH(b.name) + '</b><small>' + (b.unlocked ? '✅ معاك' : '🔒 ' + escH(b.desc)) + '</small></div>';
        }).join('') +
      '</div></div>';
    var fb = $('pfPhotoBtn'), fi = $('pfPhotoFile');
    if (fb && fi) fb.onclick = function () { click(); fi.click(); };
    if (fi) fi.onchange = function () {
      var f = fi.files && fi.files[0];
      if (!f) return;
      fileToPhoto(f, function (dataUrl) {
        var m = $('pfPhotoMsg');
        if (dataUrl && setPhoto(dataUrl)) {
          if (m) { m.textContent = '✅ اتحفظت صورتك.'; m.className = 'msg ok'; }
          applyProfileUI();
        } else if (m) { m.textContent = 'الصورة ما اتحفظتش — جرّب صورة تانية أصغر.'; m.className = 'msg err'; }
      });
    };
    var del = $('pfPhotoDel');
    if (del) del.onclick = function () { click(); setPhoto(null); applyProfileUI(); };
    slot.querySelectorAll('[data-title]').forEach(function (btn) {
      btn.onclick = function () {
        click();
        lsSet('code7-title-' + uid(), btn.getAttribute('data-title'));
        applyProfileUI();
      };
    });
  }

  /* ---------- public API (used by the result card + leaderboard) ---------- */
  window.C7Profile = {
    photo: getPhoto,
    title: function () { return isLeaderUser() ? LEADER_TITLE : currentTitle().name; },
    leader: isLeaderUser,
    badges: badgeStates,
    topBadges: topBadges,
    apply: applyProfileUI
  };

  /* ---------- wiring: inject the panel slot + wrap renderHome ---------- */
  try {
    var panel = document.getElementById('panel-profile');
    if (panel && !document.getElementById('pfSlot')) {
      var slot = document.createElement('div');
      slot.id = 'pfSlot';
      panel.insertBefore(slot, panel.firstChild);
    }
  } catch (e) {}
  try {
    if (typeof renderHome === 'function' && !renderHome.__pfWrapped) {
      var _rh = renderHome;
      var wrapped = function () { var r = _rh.apply(this, arguments); try { applyProfileUI(); } catch (e) {} return r; };
      wrapped.__pfWrapped = true;
      renderHome = wrapped;
    }
  } catch (e) {}
})();
