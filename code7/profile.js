/* CODE 7 — حسابي: الصورة الشخصية + الألقاب + الأوسمة (v59).
   Module: profile.js — self-contained IIFE, loads AFTER app.js.
   الصورة الشخصية نفسها هي أفاتار اللاعب في حسابه والرئيسية والنقاش:
   بتتعرض زي ما هي بإطار نظيف بس، من غير أي رسم فوقها. الرفع والحذف
   من «حسابي» فقط، وبموافقة صريحة قبل اختيار الصورة.
   STORAGE: localStorage only, keyed by userId ('code7-photo-<userId>',
   a ≤640px JPEG data URL, aspect preserved). The photo NEVER leaves the
   device — no upload, no cloud mirror. The pre-v59 composited image
   (720×900, drawn-over) may still sit in 'code7-avatar-<userId>' and/or
   mirrored into the photo key: that data is PRESERVED untouched until the
   player replaces or deletes it, but it is never displayed — only a clean
   original photo is. Titles + the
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

  /* ---------- photo (حسابي only; local only; clean original only) ---------- */
  var photoKey = function () { return 'code7-photo-' + uid(); };
  var legacyKey = function () { return 'code7-avatar-' + uid(); };
  function rawPhoto() { var u = uid(); if (!u) return null; var v = lsGet(photoKey()); return (v && v.indexOf('data:image/') === 0) ? v : null; }
  /* Synchronous JPEG size from the data URL header (SOF marker). The old
     drawn-over composite was always exactly 720×900; a clean photo stored
     here is ≤640px on its long side, so the size tells them apart. */
  function jpegSize(dataUrl) {
    try {
      var b64 = String(dataUrl).split(',')[1] || '';
      var bin = atob(b64.slice(0, 65536));
      if (bin.length < 4 || bin.charCodeAt(0) !== 0xFF || bin.charCodeAt(1) !== 0xD8) return null;
      var i = 2;
      while (i + 9 < bin.length) {
        if (bin.charCodeAt(i) !== 0xFF) return null;
        var marker = bin.charCodeAt(i + 1);
        if (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
          return { h: (bin.charCodeAt(i + 5) << 8) + bin.charCodeAt(i + 6),
                   w: (bin.charCodeAt(i + 7) << 8) + bin.charCodeAt(i + 8) };
        }
        var len = (bin.charCodeAt(i + 2) << 8) + bin.charCodeAt(i + 3);
        if (len < 2) return null;
        i += 2 + len;
      }
    } catch (e) {}
    return null;
  }
  function isLegacyComposite(dataUrl) {
    var sz = dataUrl ? jpegSize(dataUrl) : null;
    return !!(sz && sz.w === 720 && sz.h === 900);
  }
  /* a preserved pre-v59 composite exists (in either key) but is never shown */
  function hasLegacyPhoto() {
    if (!uid()) return false;
    if (isLegacyComposite(rawPhoto())) return true;
    var v = lsGet(legacyKey());
    return !!(v && v.indexOf('data:image/') === 0);
  }
  /* the clean original photo — the only thing ever displayed anywhere */
  function getPhoto() {
    var v = rawPhoto();
    return (v && !isLegacyComposite(v)) ? v : null;
  }
  function setPhoto(dataUrl) {
    if (!uid()) return false;
    if (!dataUrl) { lsDel(photoKey()); lsDel(legacyKey()); return true; }
    var ok = lsSet(photoKey(), dataUrl);
    if (ok) lsDel(legacyKey());   /* replaced by the clean original the player just chose */
    return ok;
  }
  function fileToPhoto(file, done) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var S = 640, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        var sc = Math.min(1, S / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        done(cv.toDataURL('image/jpeg', 0.88));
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
      av.innerHTML = '<img src="' + photo + '" alt="صورتك الشخصية" style="object-position:center 20%">';
      av.classList.add('has-photo');
    } else if (av && av.classList.contains('has-photo')) {
      av.classList.remove('has-photo');
      av.textContent = ((typeof ME !== 'undefined' && ME && ME.name) || '؟').trim().charAt(0) || '؟';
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
    if (photo) return '<div class="pf-avatar" style="width:' + size + 'px;height:' + Math.round(size * 1.18) + 'px;border-radius:18px"><img src="' + photo + '" alt="صورتك الشخصية" style="object-position:center 20%"></div>';
    var lvl = 0; try { lvl = rankInfo(points()).level; } catch (e) {}
    return '<div class="pf-avatar medallion r' + lvl + '" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.38) + 'px">' + escH(initial) + '</div>';
  }
  function renderPanel() {
    var slot = $('pfSlot');
    if (!slot || !uid()) return;
    var photo = getPhoto();
    var legacy = hasLegacyPhoto();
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
        '<label style="display:flex;gap:10px;align-items:flex-start;margin-top:13px;background:rgba(232,17,45,.08);border:1px solid rgba(232,17,45,.4);border-radius:14px;padding:12px;font-size:13.5px;line-height:1.7;cursor:pointer">' +
          '<input type="checkbox" id="pfPhotoConsent" style="width:22px;height:22px;margin-top:2px;accent-color:#e8112d;flex:none">' +
          '<span>موافق إن صورتي الشخصية تظهر زي ما هي — بإطار نظيف بس ومن غير أي رسم فوقها — في حسابي والرئيسية ونقاشي مع المتطوعين. الصورة بتتخزن على جهازي بس ومش بتطلع بره، وأقدر أحذفها في أي وقت من هنا.</span></label>' +
        '<div class="pf-photo-btns">' +
          '<button class="btn btn-red small" id="pfPhotoBtn" disabled>📷 ' + (photo ? 'غيّر صورتك' : 'حط صورتك') + '</button>' +
          ((photo || legacy) ? '<button class="btn btn-dark small" id="pfPhotoDel">🗑 ' + (photo ? 'شيل الصورة' : 'احذف الصورة القديمة') + '</button>' : '') +
          '<input type="file" id="pfPhotoFile" accept="image/*" class="hidden">' +
        '</div>' +
        (legacy && !photo ? '<p class="pf-note">عندك صورة قديمة محفوظة على الجهاز من نسخة سابقة، وهي مش بتتعرض. ارفع صورتك الأصلية هنا عشان تظهر زي ما هي، أو احذف القديمة.</p>' : '') +
        '<p class="pf-note">صورتك الشخصية هي أفاتارك: بتظهر في حسابك والرئيسية وكارت النتيجة ولوحة الأوائل ونقاشك مع المتطوعين. بتتخزن على جهازك ده بس.</p>' +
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
    var fb = $('pfPhotoBtn'), fi = $('pfPhotoFile'), consent = $('pfPhotoConsent');
    if (consent && fb) consent.onchange = function () { fb.disabled = !consent.checked; };
    if (fb && fi) fb.onclick = function () { if (consent && !consent.checked) return; click(); fi.click(); };
    if (fi) fi.onchange = function () {
      var f = fi.files && fi.files[0];
      if (!f) return;
      fileToPhoto(f, function (dataUrl) {
        if (dataUrl && setPhoto(dataUrl)) {
          applyProfileUI();   /* re-renders the panel — set the message after */
          var m = $('pfPhotoMsg');
          if (m) { m.textContent = '✅ اتحفظت صورتك الشخصية على جهازك، وهتظهر زي ما هي.'; m.className = 'msg ok'; }
        } else {
          var m2 = $('pfPhotoMsg');
          if (m2) { m2.textContent = 'الصورة ما اتحفظتش — جرّب صورة تانية أصغر.'; m2.className = 'msg err'; }
        }
      });
    };
    var del = $('pfPhotoDel');
    if (del) del.onclick = function () {
      click(); setPhoto(null); applyProfileUI();
      var m = $('pfPhotoMsg');
      if (m) { m.textContent = '🗑 اتحذفت صورتك من الجهاز.'; m.className = 'msg ok'; }
    };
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
    hasLegacyPhoto: hasLegacyPhoto,
    deletePhoto: function () { var ok = setPhoto(null); applyProfileUI(); return ok; },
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
