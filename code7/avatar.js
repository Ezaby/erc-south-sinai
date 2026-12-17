/* CODE 7 — أفاتار اللاعب الاحترافي + مشهد نقاش بين صورتين (Mohamed 2026-12-17)
   Module: avatar.js — self-contained IIFE, self-registering (weekly/campsim pattern).
   Screens: scr-avatar (رفع/توليد/حذف), scr-duo (نقاش). Tile injected in
   panel-home «أوضاع ميدانية» + card in panel-profile.
   GENERATION (free, automatic, in the player's own browser — no server, no
   paid service, no Mohamed/JARVIS in the loop): the uploaded photo is graded
   and composited on canvas into the game's avatar style — dark studio
   backdrop with spotlight (like hassan-/reema-/nour-*.webp), red ERC vest
   with reflective stripe + crescent patch drawn over the lower torso, gold
   frame. The real face is NEVER redrawn (pixel-untouched, only cropped/
   graded). FaceDetector API centres the crop when the browser offers it;
   zoom/X/Y/vest sliders always let the player fix the framing by hand.
   Explicit consent checkbox gates the file picker; delete removes avatar +
   profile photo. Storage: localStorage only, keyed by userId
   ('code7-avatar-<uid>'); also mirrored to profile.js's 'code7-photo-<uid>'
   so home/result/leaderboard show the avatar. Nothing is uploaded anywhere.
   DUO SCENE: player avatar vs volunteer avatar facing each other, speech
   bubble over the speaker, talking bob + equaliser while the volunteer's
   REAL recorded line plays (existing audio/*.mp3, volunteers consented),
   player picks a reply (two taps: preview «ردك: …» then confirm), player
   bubble shows, volunteer reacts with their recorded explanation/golden
   line. Encounters: Hassan (free training, BANK), Reema (quick, SIM),
   Nour (season 3, H-31x), Haneen (seasons, H-001..). Haneen's face/voice
   untouched; her full greeting only inside her own account (isLeader()).
   Existing sections: setBubble is wrapped (guarded) to prepend a mini duo
   strip (player vs section volunteer) above their bubbles when an avatar
   exists — no section logic touched. Registration frozen; no Ez/JARVIS. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var escA = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function uid() { try { return (typeof ME !== 'undefined' && ME && ME.userId) ? ME.userId : 'visitor'; } catch (e) { return 'visitor'; } }
  function myName() { try { return (typeof ME !== 'undefined' && ME && ME.name) ? ME.name : 'إنت'; } catch (e) { return 'إنت'; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function avatarKey() { return 'code7-avatar-' + uid(); }
  function getAvatar() { var v = lsGet(avatarKey()); return (v && v.indexOf('data:image/') === 0) ? v : null; }
  function click() { try { if (typeof snd === 'function') snd('click'); } catch (e) {} }

  /* ================= avatar generation (canvas, in-browser) ================= */
  var SRC = null;           // loaded HTMLImageElement of the upload
  var ADJ = { zoom: 1, x: 0, y: 0, vest: 0, style: 'vest', bg: 'studio' };
  var FACE = null;          // {cx, cy, w} fractions from FaceDetector, if any

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function drawBackdrop(c, W, H, bg) {
    var g;
    if (bg === 'sinai') {           // Sinai sunset
      g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2b1a3a'); g.addColorStop(.45, '#8a3b2e'); g.addColorStop(.72, '#e08a3c'); g.addColorStop(1, '#3a2418');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,214,150,.9)'; c.beginPath(); c.arc(W * .72, H * .34, 54, 0, 7); c.fill();
      c.fillStyle = 'rgba(43,26,40,.85)';
      c.beginPath(); c.moveTo(0, H * .78); c.lineTo(W * .28, H * .55); c.lineTo(W * .52, H * .78); c.lineTo(W * .78, H * .6); c.lineTo(W, H * .8); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    } else if (bg === 'branch') {   // branch HQ night
      g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#101623'); g.addColorStop(.6, '#1d2739'); g.addColorStop(1, '#0c0f16');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.06)';
      for (var i = 0; i < 5; i++) c.fillRect(W * (.08 + i * .19), H * .12, W * .11, H * .5);
      c.fillStyle = 'rgba(232,17,45,.16)'; c.fillRect(0, H * .62, W, 4);
    } else {                        // studio (matches volunteer avatars)
      g = c.createRadialGradient(W / 2, H * .34, 60, W / 2, H * .5, W * .95);
      g.addColorStop(0, '#3d3d47'); g.addColorStop(.55, '#23232b'); g.addColorStop(1, '#101014');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    /* spotlight cone + floor shadow */
    var s = c.createRadialGradient(W / 2, H * .3, 30, W / 2, H * .42, W * .62);
    s.addColorStop(0, 'rgba(255,240,214,.20)'); s.addColorStop(1, 'rgba(255,240,214,0)');
    c.fillStyle = s; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.45)';
    c.beginPath(); c.ellipse(W / 2, H * .965, W * .34, H * .028, 0, 0, 7); c.fill();
  }
  function drawVest(c, W, H, style, vestDy) {
    var top = H * .665 + vestDy, cx = W / 2;
    c.save();
    /* torso silhouette */
    var tg = c.createLinearGradient(0, top, 0, H);
    if (style === 'tee') { tg.addColorStop(0, '#d81f36'); tg.addColorStop(1, '#8f0f22'); }
    else { tg.addColorStop(0, '#e8263f'); tg.addColorStop(.6, '#c1112c'); tg.addColorStop(1, '#7d0c1f'); }
    /* dark shirt sleeves at the sides */
    c.fillStyle = '#232a38';
    [-1, 1].forEach(function (sd) {
      c.beginPath();
      c.moveTo(cx + sd * W * .47, H);
      c.quadraticCurveTo(cx + sd * W * .48, top + H * .08, cx + sd * W * .31, top + H * .01);
      c.quadraticCurveTo(cx + sd * W * .36, top + H * .16, cx + sd * W * .34, H);
      c.closePath(); c.fill();
    });
    /* neck shadow where head meets torso */
    c.fillStyle = 'rgba(0,0,0,.5)';
    c.beginPath(); c.ellipse(cx, top - H * .012, W * .11, H * .026, 0, 0, 7); c.fill();
    c.fillStyle = tg;
    c.beginPath();
    c.moveTo(cx - W * .37, H);
    c.quadraticCurveTo(cx - W * .385, top + H * .1, cx - W * .27, top + H * .015);
    c.quadraticCurveTo(cx - W * .12, top - H * .032, cx, top - H * .008);
    c.quadraticCurveTo(cx + W * .12, top - H * .032, cx + W * .27, top + H * .015);
    c.quadraticCurveTo(cx + W * .385, top + H * .1, cx + W * .37, H);
    c.closePath(); c.fill();
    c.save(); c.clip();
    /* shading folds */
    c.fillStyle = 'rgba(0,0,0,.16)';
    [-.3, -.14, .16, .32].forEach(function (f) {
      c.beginPath(); c.ellipse(cx + W * f, top + H * .2, W * .035, H * .17, f * .6, 0, 7); c.fill();
    });
    c.fillStyle = 'rgba(255,255,255,.10)';
    c.beginPath(); c.ellipse(cx - W * .2, top + H * .12, W * .09, H * .13, -.3, 0, 7); c.fill();
    if (style === 'vest') {
      /* shirt V + zipper */
      c.fillStyle = '#2c3444';
      c.beginPath(); c.moveTo(cx - W * .085, top - H * .012); c.lineTo(cx + W * .085, top - H * .012); c.lineTo(cx, top + H * .085); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(cx, top + H * .08); c.lineTo(cx, H); c.stroke();
      /* reflective stripe */
      var ry = top + H * .145;
      var rg = c.createLinearGradient(0, ry, 0, ry + H * .045);
      rg.addColorStop(0, '#e8edf2'); rg.addColorStop(.5, '#aeb9c4'); rg.addColorStop(1, '#d7dee6');
      c.fillStyle = rg; c.fillRect(cx - W * .4, ry, W * .8, H * .042);
      /* pockets */
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3;
      [-1, 1].forEach(function (sd) {
        roundRect(c, cx + sd * W * .13 - W * .1, top + H * .22, W * .2, H * .085, 10); c.stroke();
      });
    }
    /* crescent patch (opens right, on white) */
    var px = cx + W * .235, py = top + H * .062, pr = W * .062;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
    c.strokeStyle = '#c1112c'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#e8112d'; c.beginPath(); c.arc(px - pr * .08, py, pr * .62, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px + pr * .3, py, pr * .52, 0, 7); c.fill();
    c.restore(); /* unclip torso */
    c.restore();
  }
  function renderAvatar(cv) {
    var W = 720, H = 900; cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    drawBackdrop(c, W, H, ADJ.bg);
    if (SRC) {
      /* portrait arch clip, face untouched — crop + grade only */
      var ax = W * .09, ay = H * .045, aw = W * .82, ah = H * .92;
      c.save();
      c.beginPath();
      c.moveTo(ax, ay + ah); c.lineTo(ax, ay + aw / 2);
      c.arc(W / 2, ay + aw / 2, aw / 2, Math.PI, 0);
      c.lineTo(ax + aw, ay + ah); c.closePath(); c.clip();
      var iw = SRC.naturalWidth, ih = SRC.naturalHeight;
      var base = Math.max(aw / iw, ah / ih) * 1.55 * ADJ.zoom;
      var dw = iw * base, dh = ih * base;
      var fx = FACE ? FACE.cx : .5, fy = FACE ? FACE.cy : .3;
      var dx = W / 2 - fx * dw + ADJ.x * 3.2;
      var dy = H * .335 - fy * dh + ADJ.y * 3.2;
      try { c.filter = 'contrast(1.06) saturate(1.08) brightness(1.02)'; } catch (e) {}
      c.drawImage(SRC, dx, dy, dw, dh);
      try { c.filter = 'none'; } catch (e) {}
      /* blend photo edges into backdrop + bottom fade into vest */
      var vg = c.createRadialGradient(W / 2, H * .36, W * .2, W / 2, H * .45, W * .72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,10,14,.55)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
      var bg2 = c.createLinearGradient(0, H * .52, 0, H * .78);
      bg2.addColorStop(0, 'rgba(16,16,20,0)'); bg2.addColorStop(1, 'rgba(16,16,20,.92)');
      c.fillStyle = bg2; c.fillRect(0, H * .52, W, H * .48);
      c.restore();
    }
    drawVest(c, W, H, ADJ.style, ADJ.vest * 2.4);
    /* gold game frame */
    c.strokeStyle = 'rgba(212,164,55,.95)'; c.lineWidth = 10;
    roundRect(c, 8, 8, W - 16, H - 16, 36); c.stroke();
    c.strokeStyle = 'rgba(232,17,45,.85)'; c.lineWidth = 3;
    roundRect(c, 22, 22, W - 44, H - 44, 28); c.stroke();
    return cv;
  }
  function detectFace(img, done) {
    FACE = null;
    try {
      if ('FaceDetector' in window) {
        new window.FaceDetector({ maxDetectedFaces: 1 }).detect(img).then(function (faces) {
          if (faces && faces[0]) {
            var b = faces[0].boundingBox;
            FACE = { cx: (b.x + b.width / 2) / img.naturalWidth, cy: (b.y + b.height / 2) / img.naturalHeight, w: b.width / img.naturalWidth };
            if (FACE.w > 0) ADJ.zoom = Math.max(.6, Math.min(1.9, .34 / FACE.w));
          }
          done();
        }).catch(function () { done(); });
        return;
      }
    } catch (e) {}
    done();
  }

  /* ================= duo encounters (real recorded lines) ================= */
  var PEOPLE = {
    hassan: { name: 'حسن', role: 'متطوع التدريب الحر', img: 'assets/hassan-approve.webp', imgTalk: 'assets/hassan-explain.webp', scene: 'ساحة تدريب الفرع',
      open: { id: null, text: 'أنا حسن، معاك في التدريب الحر. قبل ما نبدأ: مصاب بصدمة واشتباه إصابة داخلية وحالته بتسوء — تعمل إيه؟' },
      replies: [
        { t: 'أدفّيه وأطمّنه وأتصل بـ١٢٣، من غير أكل أو شرب', ok: true },
        { t: 'أدّيه ماء وسكر عشان يفوق', ok: false },
        { t: 'أقعّده وأخليه يتحرك شوية', ok: false }],
      reactOk: { id: 'BANK-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      reactBad: { id: 'BANK-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      gold: { id: 'BANK-01-G', text: 'دفّي، طمّن، واتصل ١٢٣.' } },
    reema: { name: 'ريما', role: 'متطوعة المواقف السريعة', img: 'assets/reema-approve.webp', imgTalk: 'assets/reema-explain.webp', scene: 'موقف سريع — القرار قبل ما الوقت يخلص',
      open: { id: null, text: 'أنا ريما، معاك في المواقف السريعة. مصاب بصدمة واشتباه إصابة داخلية — أول تصرف؟' },
      replies: [
        { t: 'تدفئة وطمأنة واتصال بـ١٢٣ فورًا', ok: true },
        { t: 'ماء وسكر بسرعة', ok: false },
        { t: 'أسيبه لحد ما حالته تستقر', ok: false }],
      reactOk: { id: 'SIM-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      reactBad: { id: 'SIM-01-W', text: 'الصدمة: تغطية وطمأنة، منع أي أكل أو شرب، وطلب الإسعاف فورًا. الماء والسكر ممكن يضر لو في إصابة داخلية.' },
      gold: { id: 'SIM-01-G', text: 'دفّي، طمّن، واتصل ١٢٣.' } },
    nour: { name: 'نور', role: 'متطوعة الموسم الثالث', img: 'assets/nour-approve.webp', imgTalk: 'assets/nour-explain.webp', scene: 'ليلة على الدائري — الموسم الثالث',
      open: { id: null, text: 'أنا نور، معاك في الموسم الثالث. حادثة على الدائري وفيه ناقلة وقود — أول سؤال تسأله قبل ما تقرّب؟' },
      replies: [
        { t: 'الناقلة شايلة إيه؟ الحمولة الأول', ok: true },
        { t: 'عدد المصابين كام وندخل على طول', ok: false },
        { t: 'مين السواق وفين راح', ok: false }],
      reactOk: { id: 'H-310', text: 'أيوه كده! أول سؤال في أي ناقلة وقود: شايلة إيه؟ — الحمولة هي اللي بتحدد كل قرار بعد كده!' },
      reactBad: { id: 'H-311', text: 'خد بالك! عدد المصابين مهم، بس لو دخلت على مادة خطرة وانت مش عارفها — ممكن تبقى انت المصاب الجاي!' },
      gold: null },
    haneen: { name: 'القائدة حنين', role: 'قائدة المهمة', img: 'assets/haneen-welcome.webp', imgTalk: 'assets/haneen-focus.webp', scene: 'غرفة عمليات الفرع',
      open: { id: 'H-001', text: 'أهلًا بيك في الميدان. أنا حنين، قائدة المهمة.' },
      replies: [
        { t: 'جاهز يا قائدة، معاكي في الفريق', ok: true },
        { t: 'لسه بتعلم، علّميني خطوة خطوة', ok: true },
        { t: 'هقرر لوحدي من غير ما أرجع لحد', ok: false }],
      reactOk: { id: 'H-002', text: 'ومن اللحظة دي، إنت واحد من فريقي.' },
      reactBad: { id: 'H-014', text: 'افتكر: سلامتك الأول، وبعدين سلامة غيرك.' },
      gold: { id: 'H-007', text: 'يلا. المهمة بدأت.' } }
  };
  function leaderFull() { try { return (typeof isLeader === 'function') && isLeader(); } catch (e) { return false; } }

  /* ================= CSS ================= */
  var css = document.createElement('style');
  css.textContent =
    '.av-wrap{max-width:520px;margin:0 auto;padding:12px 14px 90px}' +
    '.av-consent{display:flex;gap:10px;align-items:flex-start;background:rgba(232,17,45,.08);border:1px solid rgba(232,17,45,.4);border-radius:14px;padding:12px;font-size:14px;line-height:1.7}' +
    '.av-consent input{width:22px;height:22px;margin-top:2px;accent-color:#e8112d;flex:none}' +
    '.av-stage{display:flex;gap:10px;align-items:flex-end;justify-content:center;margin:12px 0}' +
    '.av-stage figure{margin:0;text-align:center;width:46%}' +
    '.av-stage img{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:top center;border-radius:18px;border:2px solid rgba(212,164,55,.8);box-shadow:0 10px 28px rgba(0,0,0,.5)}' +
    '.av-stage figcaption{font-size:12.5px;color:#c9c9d4;margin-top:6px;font-weight:700}' +
    '.av-canvas{width:min(320px,84vw);aspect-ratio:4/5;border-radius:18px;display:block;margin:10px auto;box-shadow:0 14px 34px rgba(0,0,0,.55)}' +
    '.av-sliders label{display:block;font-size:13px;color:#c9c9d4;margin:8px 0 2px;font-weight:700}' +
    '.av-sliders input[type=range]{width:100%;accent-color:#e8112d}' +
    '.av-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}' +
    '.av-chip{border:1px solid #3a3a46;background:#1c1c24;color:#eee;border-radius:99px;padding:8px 14px;font-weight:800;font-size:13px;cursor:pointer}' +
    '.av-chip.on{border-color:#d4a437;color:#ffd97a;background:rgba(212,164,55,.12)}' +
    '.duo-scene{position:relative;border-radius:20px;overflow:hidden;background:radial-gradient(120% 90% at 50% 18%,#33333f 0%,#1a1a21 55%,#0e0e12 100%);border:1px solid #33333d;padding:14px 10px 0;min-height:0}' +
    '.duo-scene .duo-place{text-align:center;font-size:12.5px;color:#ffd97a;font-weight:800;letter-spacing:.02em}' +
    '.duo-actors{display:flex;justify-content:space-between;align-items:flex-end;margin-top:92px;padding:0 6px}' +
    '.duo-actor{width:44%;text-align:center;transition:transform .35s,filter .35s;filter:saturate(.75) brightness(.82)}' +
    '.duo-actor img{width:100%;aspect-ratio:1/1.08;object-fit:cover;object-position:top center;border-radius:16px 16px 0 0;border:2px solid rgba(255,255,255,.18);border-bottom:0;display:block}' +
    '.duo-actor .duo-name{background:rgba(0,0,0,.65);color:#fff;font-weight:800;font-size:13px;padding:6px 4px;border-radius:0 0 12px 12px}' +
    '.duo-actor .duo-name small{display:block;color:#ffb3ba;font-size:11px;font-weight:700}' +
    '.duo-actor.talking{filter:none;transform:translateY(-6px) scale(1.03)}' +
    '.duo-actor.talking img{border-color:#d4a437;animation:duoBob .55s ease-in-out infinite alternate}' +
    '@keyframes duoBob{from{transform:translateY(0)}to{transform:translateY(-5px)}}' +
    '.duo-bubble{position:absolute;top:44px;max-width:72%;background:#fff;color:#16161c;border-radius:16px;padding:10px 13px;font-size:15px;line-height:1.65;font-weight:700;box-shadow:0 8px 22px rgba(0,0,0,.45);z-index:3}' +
    '.duo-bubble:after{content:"";position:absolute;bottom:-9px;border:10px solid transparent;border-top-color:#fff;border-bottom:0}' +
    '.duo-bubble.from-vol{inset-inline-start:12px}.duo-bubble.from-vol:after{inset-inline-start:44px}' +
    '.duo-bubble.from-me{inset-inline-end:12px;background:#ffe9ec}.duo-bubble.from-me:after{inset-inline-end:44px;border-top-color:#ffe9ec}' +
    '.duo-eq{display:inline-flex;gap:3px;vertical-align:middle;margin-inline-start:8px}' +
    '.duo-eq i{width:4px;height:12px;background:#e8112d;border-radius:2px;animation:duoEq .5s ease-in-out infinite alternate}' +
    '.duo-eq i:nth-child(2){animation-delay:.15s}.duo-eq i:nth-child(3){animation-delay:.3s}' +
    '@keyframes duoEq{from{transform:scaleY(.35)}to{transform:scaleY(1.15)}}' +
    '.duo-opts{display:grid;gap:9px;margin:14px 0}' +
    '.duo-opt{text-align:start;background:#1c1c24;border:1.5px solid #3a3a46;color:#f2f2f6;border-radius:14px;padding:13px 15px;font-size:15px;font-weight:700;line-height:1.6;cursor:pointer;width:100%}' +
    '.duo-opt.sel{border-color:#d4a437;background:rgba(212,164,55,.14);color:#ffe9b0}' +
    '.duo-strip{display:flex;align-items:center;gap:8px;margin:0 0 8px}' +
    '.duo-strip img{width:44px;height:55px;object-fit:cover;object-position:top center;border-radius:10px;border:1.5px solid rgba(212,164,55,.75)}' +
    '.duo-strip .vs{font-weight:900;color:#ffd97a;font-size:12px}' +
    '.duo-strip .who2{font-size:12px;color:#c9c9d4;font-weight:700}';
  document.head.appendChild(css);

  /* ================= screens ================= */
  function ensureScreens() {
    try { if (typeof SCREENS !== 'undefined' && SCREENS.indexOf('scr-avatar') === -1) { SCREENS.push('scr-avatar'); SCREENS.push('scr-duo'); } } catch (e) {}
    var anchor = $('scr-weekly') || $('scr-sim') || $('scr-home');
    function place(sec) {
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec, anchor.nextSibling);
      else document.body.appendChild(sec);
    }
    if (!$('scr-avatar')) {
      var s1 = document.createElement('section'); s1.id = 'scr-avatar'; s1.className = 'screen hidden';
      s1.innerHTML = '<div class="av-wrap" id="avatarBody"></div>'; place(s1);
    }
    if (!$('scr-duo')) {
      var s2 = document.createElement('section'); s2.id = 'scr-duo'; s2.className = 'screen hidden';
      s2.innerHTML = '<div class="av-wrap" id="duoBody"></div>'; place(s2);
    }
  }
  function go(id) { ensureScreens(); try { show(id); } catch (e) {} var s = $(id); if (s) s.classList.remove('hidden'); window.scrollTo(0, 0); }
  function backHome() { try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {} try { show('scr-home'); } catch (e) {} }

  /* ================= avatar screen ================= */
  function renderAvatarScreen() {
    ensureScreens();
    var av = getAvatar();
    var b = $('avatarBody');
    b.innerHTML =
      '<div class="topbar"><button class="btn btn-dark small" id="avBack">‹ رجوع</button><b>🧑‍🚀 أفاتارك الاحترافي</b></div>' +
      '<p style="line-height:1.8;color:#d8d8e2">ارفع صورتك واللعبة تولّد لك أفاتار بنفس أسلوب أفاتارات المتطوعين: خلفية استوديو، صديري هلال أحمر، وإطار ذهبي. ' +
      'التوليد بيحصل <b>جوه موبايلك</b> في ثواني، صورتك ما بتطلعش بره جهازك، ووشك الحقيقي ما بيترسمش من جديد.</p>' +
      (av ? '<div class="av-stage"><figure><img src="' + av + '" alt="أفاتارك"><figcaption>أفاتارك الحالي — ' + escA(myName()) + '</figcaption></figure>' +
            '<figure><img src="assets/hassan-approve.webp" alt="حسن"><figcaption>حسن — متطوع التدريب الحر (للمقارنة)</figcaption></figure></div>' : '') +
      '<label class="av-consent"><input type="checkbox" id="avConsent"><span>موافق إن اللعبة تستخدم صورتي عشان تولّد أفاتاري وتظهره في حسابي ومشاهد النقاش. الصورة والأفاتار بيتخزنوا على جهازي بس، وأقدر أحذفهم في أي وقت.</span></label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">' +
      '<button class="btn btn-red" id="avPick" disabled>📷 ارفع صورتك وولّد الأفاتار</button>' +
      (av ? '<button class="btn btn-dark" id="avDelete">🗑 احذف الصورة والأفاتار</button>' : '') +
      '<input type="file" id="avFile" accept="image/*" class="hidden"></div>' +
      '<div class="msg" id="avMsg"></div>' +
      '<div id="avEditor" class="hidden">' +
      '<canvas class="av-canvas" id="avCanvas" width="720" height="900"></canvas>' +
      '<div class="av-chips" id="avStyleChips">' +
      '<button class="av-chip on" data-style="vest">صديري هلال</button><button class="av-chip" data-style="tee">تيشيرت أحمر</button></div>' +
      '<div class="av-chips" id="avBgChips">' +
      '<button class="av-chip on" data-bg="studio">استوديو</button><button class="av-chip" data-bg="sinai">غروب سينا</button><button class="av-chip" data-bg="branch">مقر الفرع</button></div>' +
      '<div class="av-sliders">' +
      '<label>قرّب / بعّد</label><input type="range" id="avZoom" min="55" max="210" value="100">' +
      '<label>يمين / شمال</label><input type="range" id="avX" min="-60" max="60" value="0">' +
      '<label>فوق / تحت</label><input type="range" id="avY" min="-60" max="60" value="0">' +
      '<label>مكان الصديري</label><input type="range" id="avVest" min="-40" max="40" value="0"></div>' +
      '<button class="btn btn-red" id="avSave" style="width:100%;margin-top:12px">✅ اعتمد الأفاتار</button></div>' +
      '<h3 style="margin:20px 0 4px">💬 نقاش بين صورتين</h3>' +
      '<p style="color:#c9c9d4;line-height:1.7;font-size:14px">قابل المتطوعين وقائدة المهمة: صورتك قصاد صورتهم، بيكلموك بصوتهم الحقيقي وانت ترد عليهم.</p>' +
      '<div class="duo-opts" id="avPeople">' +
      Object.keys(PEOPLE).map(function (k) {
        var p = PEOPLE[k];
        var nm = (k === 'haneen' && leaderFull()) ? 'ق. حنين المنجي — قائدة المهمة' : p.name + ' — ' + p.role;
        return '<button class="duo-opt" data-person="' + k + '">💬 نقاش مع ' + escA(nm) + '</button>';
      }).join('') + '</div>';
    $('avBack').onclick = function () { click(); backHome(); };
    var consent = $('avConsent'), pick = $('avPick'), file = $('avFile');
    consent.onchange = function () { pick.disabled = !consent.checked; };
    pick.onclick = function () { click(); file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        SRC = img; ADJ = { zoom: 1, x: 0, y: 0, vest: 0, style: 'vest', bg: 'studio' };
        detectFace(img, function () {
          $('avEditor').classList.remove('hidden');
          $('avZoom').value = Math.round(ADJ.zoom * 100);
          renderAvatar($('avCanvas'));
          var m = $('avMsg'); m.textContent = '✨ اتولّد أفاتارك. ظبّط الإطار بالمنزلقات وبعدين اعتمده.'; m.className = 'msg ok';
          $('avCanvas').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      };
      img.onerror = function () { var m = $('avMsg'); m.textContent = 'الصورة ما اتقرتش — جرّب صورة تانية.'; m.className = 'msg err'; };
      img.src = url;
    };
    function redraw() { if (SRC) renderAvatar($('avCanvas')); }
    $('avZoom').oninput = function () { ADJ.zoom = this.value / 100; redraw(); };
    $('avX').oninput = function () { ADJ.x = +this.value; redraw(); };
    $('avY').oninput = function () { ADJ.y = +this.value; redraw(); };
    $('avVest').oninput = function () { ADJ.vest = +this.value; redraw(); };
    $('avStyleChips').querySelectorAll('[data-style]').forEach(function (ch) {
      ch.onclick = function () { ADJ.style = ch.dataset.style; $('avStyleChips').querySelectorAll('.av-chip').forEach(function (x) { x.classList.toggle('on', x === ch); }); redraw(); };
    });
    $('avBgChips').querySelectorAll('[data-bg]').forEach(function (ch) {
      ch.onclick = function () { ADJ.bg = ch.dataset.bg; $('avBgChips').querySelectorAll('.av-chip').forEach(function (x) { x.classList.toggle('on', x === ch); }); redraw(); };
    });
    $('avSave').onclick = function () {
      if (!SRC) return;
      var cv = document.createElement('canvas'); renderAvatar(cv);
      var data = cv.toDataURL('image/jpeg', .88);
      if (lsSet(avatarKey(), data)) {
        lsSet('code7-photo-' + uid(), data);   // profile/result/leaderboard show it
        try { if (window.C7Profile) C7Profile.apply(); } catch (e) {}
        click(); renderAvatarScreen();
        var m = $('avMsg'); if (m) { m.textContent = '✅ بقى ده أفاتارك في اللعبة كلها.'; m.className = 'msg ok'; }
      }
    };
    var del = $('avDelete');
    if (del) del.onclick = function () {
      lsDel(avatarKey()); lsDel('code7-photo-' + uid()); SRC = null;
      try { if (window.C7Profile) C7Profile.apply(); } catch (e) {}
      click(); renderAvatarScreen();
      var m = $('avMsg'); if (m) { m.textContent = '🗑 اتحذفت صورتك وأفاتارك من الجهاز.'; m.className = 'msg ok'; }
    };
    $('avPeople').querySelectorAll('[data-person]').forEach(function (btn) {
      btn.onclick = function () { click(); startDuo(btn.dataset.person); };
    });
  }

  /* ================= duo scene ================= */
  var DUO = null;
  function playLine(id) {
    try { if (id && typeof lineAudio === 'function') return lineAudio(id); } catch (e) {}
    return null;
  }
  function startDuo(key) {
    ensureScreens();
    DUO = { key: key, p: PEOPLE[key], step: 0, sel: -1 };
    go('scr-duo'); renderDuo();
    speakVol(DUO.p.open, function () { showReplies(); });
  }
  function duoStageHTML() {
    var p = DUO.p, av = getAvatar();
    var volName = (DUO.key === 'haneen' && leaderFull()) ? 'ق. حنين المنجي' : p.name;
    return '<div class="topbar"><button class="btn btn-dark small" id="duoBack">‹ رجوع</button><b>💬 نقاش مع ' + escA(volName) + '</b></div>' +
      '<div class="duo-scene"><div class="duo-place">📍 ' + escA(p.scene) + '</div>' +
      '<div class="duo-bubble from-vol" id="duoBubble"></div>' +
      '<div class="duo-actors">' +
      '<div class="duo-actor" id="duoVol"><img src="' + p.img + '" alt="' + escA(p.name) + '"><div class="duo-name">' + escA(volName) + '<small>' + escA(p.role) + '</small></div></div>' +
      '<div class="duo-actor" id="duoMe">' +
      (av ? '<img src="' + av + '" alt="أفاتارك">' : '<img src="assets/volunteer.webp" alt="">') +
      '<div class="duo-name">' + escA(myName()) + '<small>' + (av ? 'أفاتارك' : 'اعمل أفاتارك عشان تبقى دي صورتك') + '</small></div></div>' +
      '</div></div><div id="duoBelow"></div>';
  }
  function renderDuo() {
    $('duoBody').innerHTML = duoStageHTML();
    $('duoBack').onclick = function () { click(); try { if (typeof stopLineAudio === 'function') stopLineAudio(); } catch (e) {} renderAvatarScreen(); go('scr-avatar'); };
  }
  function setTalking(who) {
    var v = $('duoVol'), m = $('duoMe');
    if (v) v.classList.toggle('talking', who === 'vol');
    if (m) m.classList.toggle('talking', who === 'me');
    var img = v && v.querySelector('img');
    if (img && DUO) img.src = who === 'vol' ? DUO.p.imgTalk : DUO.p.img;
  }
  function bubble(who, text, eq) {
    var b = $('duoBubble'); if (!b) return;
    b.className = 'duo-bubble ' + (who === 'vol' ? 'from-vol' : 'from-me');
    b.innerHTML = escA(text) + (eq ? '<span class="duo-eq"><i></i><i></i><i></i></span>' : '');
    setTalking(who);
  }
  function speakVol(line, done) {
    bubble('vol', line.text, !!line.id);
    var aud = playLine(line.id);
    var finished = false;
    function fin() { if (finished) return; finished = true; setTalking(null); var b = $('duoBubble'); if (b) b.querySelectorAll('.duo-eq').forEach(function (e) { e.remove(); }); if (done) done(); }
    if (aud) {
      aud.addEventListener('ended', fin, { once: true });
      aud.addEventListener('playfailed', function () { setTimeout(fin, 1400); }, { once: true });
      setTimeout(fin, 16000);           // safety net only
      var bub = $('duoBubble');
      if (bub) bub.onclick = function () { try { if (typeof skipLine === 'function') skipLine(); } catch (e) {} fin(); };
    } else setTimeout(fin, Math.max(1500, line.text.length * 45));
  }
  function showReplies() {
    var below = $('duoBelow'); if (!below || !DUO) return;
    DUO.sel = -1;
    below.innerHTML = '<p style="color:#c9c9d4;font-weight:700;margin:14px 0 0">ردك — دوس مرة للمعاينة ومرة للتأكيد:</p>' +
      '<div class="duo-opts">' + DUO.p.replies.map(function (r, i) {
        return '<button class="duo-opt" data-i="' + i + '">' + escA(r.t) + '</button>';
      }).join('') + '</div>';
    below.querySelectorAll('.duo-opt').forEach(function (btn) {
      btn.onclick = function () {
        var i = +btn.dataset.i; click();
        if (DUO.sel !== i) {                       // tap 1: preview in my bubble
          DUO.sel = i;
          below.querySelectorAll('.duo-opt').forEach(function (x) { x.classList.toggle('sel', x === btn); });
          bubble('me', 'ردك: ' + DUO.p.replies[i].t, false);
        } else {                                   // tap 2: confirm, volunteer reacts
          var r = DUO.p.replies[i];
          below.innerHTML = '';
          bubble('me', r.t, false);
          setTimeout(function () {
            speakVol(r.ok ? DUO.p.reactOk : DUO.p.reactBad, function () {
              if (DUO.p.gold) speakVol(DUO.p.gold, duoEnd); else duoEnd();
            });
          }, 1100);
        }
      };
    });
  }
  function duoEnd() {
    var below = $('duoBelow'); if (!below) return;
    below.innerHTML = '<div class="duo-opts">' +
      '<button class="duo-opt" id="duoAgain">🔁 نقاش تاني</button>' +
      '<button class="duo-opt" id="duoHome">🏠 الرئيسية</button></div>';
    $('duoAgain').onclick = function () { click(); renderAvatarScreen(); go('scr-avatar'); };
    $('duoHome').onclick = function () { click(); backHome(); };
  }

  /* ============ existing sections: mini duo strip above bubbles ============ */
  function volFromImg(img) {
    if (!img) return null;
    if (/^hassan-/.test(img)) return PEOPLE.hassan;
    if (/^reema-/.test(img)) return PEOPLE.reema;
    if (/^nour-/.test(img)) return PEOPLE.nour;
    if (/^haneen-/.test(img)) return PEOPLE.haneen;
    return null;
  }
  try {
    if (typeof setBubble === 'function' && !setBubble.__duoWrapped) {
      var _sb = setBubble;
      var wrapped = function (container, line, img) {
        var r = _sb.apply(this, arguments);
        try {
          var av = getAvatar(), p = volFromImg(img);
          if (av && p && container && container.parentNode && !container.previousElementSibling?.classList?.contains('duo-strip')) {
            var strip = document.createElement('div');
            strip.className = 'duo-strip';
            strip.innerHTML = '<img src="' + av + '" alt="أفاتارك"><span class="vs">💬</span>' +
              '<img src="' + p.img + '" alt="' + escA(p.name) + '">' +
              '<span class="who2">' + escA(myName()) + ' × ' + escA(p.name) + ' — ' + escA(p.role) + '</span>';
            container.parentNode.insertBefore(strip, container);
          }
        } catch (e) {}
        return r;
      };
      wrapped.__duoWrapped = true;
      setBubble = wrapped;
    }
  } catch (e) {}

  /* ================= entry points (tile + profile card) ================= */
  function injectEntries() {
    ensureScreens();
    var list = document.querySelector('#panel-home .feat-list');
    if (list && !$('btnAvatar')) {
      var btn = document.createElement('button');
      btn.className = 'feat'; btn.id = 'btnAvatar';
      btn.innerHTML = '<img class="feat-art" src="assets/haneen-welcome.webp" alt="" loading="lazy" style="object-position:center 18%;opacity:.85" onerror="this.remove()">' +
        '<span class="feat-shade"></span><span class="feat-chip">صورتك في اللعبة</span>' +
        '<span class="feat-body"><span class="feat-title">🧑‍🚀 أفاتارك ونقاشك</span>' +
        '<span class="feat-hook">ارفع صورتك تبقى أفاتار احترافي، وقابل المتطوعين وقائدة المهمة صورة قصاد صورة</span></span>';
      btn.onclick = function () { click(); renderAvatarScreen(); go('scr-avatar'); };
      list.appendChild(btn);
    }
    var prof = $('panel-profile');
    if (prof && !$('avProfileCard')) {
      var card = document.createElement('div');
      card.className = 'card'; card.id = 'avProfileCard';
      card.innerHTML = '<h3>🧑‍🚀 أفاتارك الاحترافي</h3><p style="color:#c9c9d4;line-height:1.7">صورتك تتحول لأفاتار بنفس أسلوب اللعبة، وتقابل بيه المتطوعين وقائدة المهمة في مشهد نقاش.</p>' +
        '<button class="btn btn-red small" id="avProfileBtn">اعمل أفاتارك / ادخل نقاش</button>';
      prof.insertBefore(card, prof.children[1] || null);
      $('avProfileBtn').onclick = function () { click(); renderAvatarScreen(); go('scr-avatar'); };
    }
  }
  injectEntries();
  var tries = 0;
  var iv = setInterval(function () { injectEntries(); if (++tries > 20 || $('btnAvatar')) clearInterval(iv); }, 600);

  window.C7Avatar = { get: getAvatar, open: function () { renderAvatarScreen(); go('scr-avatar'); }, duo: startDuo, people: PEOPLE };
})();
