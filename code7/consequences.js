/* CODE 7 — visual-consequences engine (consequences.js)
 * «النتيجة المرئية» (Mohamed, 2026-12-10): the player must SEE what their
 * decision did — the scene itself plays the consequence instead of a voice
 * line merely announcing صح/غلط. Pilot: S1E4 «النار» (the burned child).
 *
 * How it works:
 *  - A data-driven spec per (episode, decision, chosen option) describes the
 *    consequence: an optional full-frame state variant (cross-faded in), a
 *    face-expression patch for the casualty (cross-faded with a feathered
 *    mask + breathing micro-motion), and named canvas overlay layers
 *    (water stream, steam, redness cooling/flare, cloth cover, swelling,
 *    dim, warm glow, cooling ring…). Later episodes adopt the engine by
 *    adding specs + assets only — no new code.
 *  - One canvas is laid over the decision figure. The base <img> runs the
 *    kbMove Ken Burns animation, so the canvas replays the SAME animation
 *    via the Web Animations API, phase-synced to the image's own animation
 *    (fallback: per-frame computed-transform copy) — overlays stay glued
 *    to the picture.
 *  - play() returns a controller; finish() (wired to the voice skip) jumps
 *    to the end-state and fires onDone. Reduced-motion users get the
 *    end-state immediately. Everything is try/catch wrapped: a failure
 *    here must never break a decision.
 */
(function () {
  'use strict';
  try {

    /* ---------------- spec data ----------------
     * Anchors are fractions of the figure (x, y, w, h).
     * face: {box:[x,y,w,h], relief|pain|distress: patch src}
     * per option index (or 'timeout'): {
     *   dur: ms, frame: full-frame variant src (optional),
     *   faceTo: 'relief'|'pain'|'distress' (optional),
     *   faceWin: [start,end] progress window for the face cross-fade,
     *   flinch: bool (quick figure shake at start),
     *   avatarTo: feedback-avatar end-state src (optional),
     *   layers: [ {kind, ...params} ] drawn in order
     * } */
    var SPECS = {
      s1e4: {
        /* ---------- Decision 1 — first aid for the burn ---------- */
        0: {
          face: {
            box: [0.3496, 0.2222, 0.1211, 0.2500],
            relief: 'assets/fx/s1e4-d1-face-relief.webp',
            pain: 'assets/fx/s1e4-d1-face-pain.webp'
          },
          options: {
            /* toothpaste / butter */
            0: {
              dur: 3400, frame: 'assets/fx/s1e4-d1-frame-paste.webp',
              faceTo: 'pain', faceWin: [0.18, 0.55], flinch: true,
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.575, y: 0.615, rx: 0.12, ry: 0.145 }
              ]
            },
            /* running cool water, 20 minutes — the protocol */
            1: {
              dur: 4600, faceTo: 'relief', faceWin: [0.45, 0.92],
              layers: [
                { kind: 'steam', x: 0.50, y: 0.40, w: 0.20, h: 0.24 },
                { kind: 'water', x: 0.680, yTop: 0.50, yBot: 0.86, splashX: 0.615, splashY: 0.80 },
                { kind: 'cool', x: 0.585, y: 0.705, rx: 0.085, ry: 0.105 },
                { kind: 'ring', label: 'التبريد بيكمل لحد ٢٠ دقيقة', minutes: 20 }
              ]
            },
            /* pop the blisters */
            2: {
              dur: 3400, frame: 'assets/fx/s1e4-d1-frame-pop.webp',
              faceTo: 'pain', faceWin: [0.15, 0.50], flinch: true,
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.585, y: 0.70, rx: 0.12, ry: 0.145 }
              ]
            },
            /* timeout = delay: the burn deepens on its own */
            timeout: {
              dur: 3800, frame: 'assets/fx/s1e4-d1-frame-pop.webp',
              faceTo: 'pain', faceWin: [0.35, 0.80],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.585, y: 0.70, rx: 0.12, ry: 0.145 }
              ]
            }
          }
        },
        /* ---------- Decision 2 — stuck clothing, watch & ring ---------- */
        1: {
          face: {
            box: [0.3477, 0.2604, 0.1094, 0.2049],
            relief: 'assets/fx/s1e4-d2-face-relief.webp',
            pain: 'assets/fx/s1e4-d2-face-pain.webp'
          },
          options: {
            /* pull the stuck clothing fast */
            0: {
              dur: 3200, faceTo: 'pain', faceWin: [0.08, 0.42], flinch: true,
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.415, y: 0.615, rx: 0.12, ry: 0.145 }
              ]
            },
            /* cut around it, remove jewelry early, cover clean */
            1: {
              dur: 4000, faceTo: 'relief', faceWin: [0.50, 0.95],
              layers: [
                { kind: 'sparkle', x: 0.45, y: 0.665 },
                { kind: 'cloth', x: 0.375, y: 0.555, w: 0.095, h: 0.135, win: [0.35, 0.75] },
                { kind: 'cool', x: 0.415, y: 0.615, rx: 0.06, ry: 0.085 }
              ]
            },
            /* leave the watch & ring on */
            2: {
              dur: 3600, faceTo: 'pain', faceWin: [0.40, 0.85],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'swell', x: 0.45, y: 0.665, rx: 0.055, ry: 0.085 },
                { kind: 'flare', x: 0.45, y: 0.665, rx: 0.12, ry: 0.145 }
              ]
            },
            timeout: {
              dur: 3600, faceTo: 'pain', faceWin: [0.40, 0.85],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'swell', x: 0.45, y: 0.665, rx: 0.055, ry: 0.085 },
                { kind: 'flare', x: 0.45, y: 0.665, rx: 0.12, ry: 0.145 }
              ]
            }
          }
        },
        /* ---------- Decision 3 — bigger than his palm: transfer ---------- */
        2: {
          face: {
            box: [0.1797, 0.3576, 0.1094, 0.1771],
            relief: 'assets/fx/s1e4-d3-face-relief.webp',
            distress: 'assets/fx/s1e4-d3-face-distress.webp'
          },
          options: {
            /* "enough cooling, home is better" */
            0: {
              dur: 3400, faceTo: 'distress', faceWin: [0.25, 0.70],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.20, y: 0.71, rx: 0.12, ry: 0.145 }
              ]
            },
            /* cool, then transfer to hospital */
            1: {
              dur: 4000, faceTo: 'relief', faceWin: [0.45, 0.92],
              layers: [
                { kind: 'glow', x: 0.30, y: 0.55, r: 0.42 },
                { kind: 'chip', text: 'نقل للمستشفى', win: [0.55, 1.0] }
              ]
            },
            /* ointment and leave */
            2: {
              dur: 3400, faceTo: 'distress', faceWin: [0.25, 0.70],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'smear', x: 0.20, y: 0.71, rx: 0.11, ry: 0.14 },
                { kind: 'flare', x: 0.20, y: 0.71, rx: 0.12, ry: 0.145 }
              ]
            },
            timeout: {
              dur: 3400, faceTo: 'distress', faceWin: [0.30, 0.75],
              avatarTo: 'assets/volunteer-concern.webp',
              layers: [
                { kind: 'dim', to: 0.24 },
                { kind: 'flare', x: 0.20, y: 0.71, rx: 0.12, ry: 0.145 }
              ]
            }
          }
        }
      }
    };

    /* rollout episodes (2026-12-10): the full-season specs live in
       consequences-specs.js (window.C7_SPECS_EXTRA, loaded before this
       file) and merge over the pilot block above. */
    try {
      if (window.C7_SPECS_EXTRA) {
        for (var kx in window.C7_SPECS_EXTRA) {
          if (Object.prototype.hasOwnProperty.call(window.C7_SPECS_EXTRA, kx)) SPECS[kx] = window.C7_SPECS_EXTRA[kx];
        }
      }
    } catch (e) { /* the pilot specs still work standalone */ }

    /* ---------------- CSS ---------------- */
    var CSS_TEXT = [
      '.cons-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:5}',
      '@keyframes consFlinch{0%{transform:translate(0,0)}20%{transform:translate(-7px,2px)}45%{transform:translate(5px,-2px)}70%{transform:translate(-4px,1px)}100%{transform:translate(0,0)}}',
      '.cons-flinch{animation:consFlinch .5s ease-in-out}',
      '@keyframes consBreathe{from{transform:scale(1)}to{transform:scale(1.022)}}',
      '.cons-breathe{animation:consBreathe 2.6s ease-in-out infinite alternate}',
      '.cons-avatar-top{position:absolute;object-fit:cover;object-position:top center;border-radius:14px;pointer-events:none}',
      '@media (prefers-reduced-motion: reduce){.cons-flinch,.cons-breathe{animation:none}}'
    ].join('\n');
    var cssDone = false;
    function injectCSS() {
      if (cssDone) return;
      if (document.querySelector('style[data-c7cons]')) { cssDone = true; return; }
      var st = document.createElement('style');
      st.setAttribute('data-c7cons', '1');
      st.textContent = CSS_TEXT;
      (document.head || document.documentElement).appendChild(st);
      cssDone = true;
    }

    function reducedMotion() {
      try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
    }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function win(p, w) { return clamp01((p - w[0]) / Math.max(0.0001, w[1] - w[0])); }
    function ease(t) { return t * t * (3 - 2 * t); }
    var ARD = '٠١٢٣٤٥٦٧٨٩';
    function toAr(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD[+c]; }); }

    var current = null; /* live controller, for skip */

    function specFor(epId, decIdx, chosen, timedOut) {
      try {
        var ep = SPECS[epId]; if (!ep) return null;
        var dec = ep[decIdx]; if (!dec) return null;
        var key = timedOut ? 'timeout' : String(chosen);
        var spec = dec.options[key]; if (!spec) return null;
        return { dec: dec, spec: spec };
      } catch (e) { return null; }
    }
    function has(epId, decIdx) { try { return !!(SPECS[epId] && SPECS[epId][decIdx]); } catch (e) { return false; } }

    function loadImg(src) {
      return new Promise(function (res) {
        try {
          var im = new Image();
          im.onload = function () { res(im); };
          im.onerror = function () { res(null); };
          im.src = src;
        } catch (e) { res(null); }
      });
    }

    /* Feathered copy of a face patch: alpha falls to 0 at the edges so the
       patch melts into the photograph instead of showing a rectangle. */
    function feathered(img, w, h) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d');
      x.drawImage(img, 0, 0, w, h);
      x.globalCompositeOperation = 'destination-in';
      var g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.18, w / 2, h / 2, Math.max(w, h) * 0.52);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.72, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      return c;
    }

    /* ------- feedback-avatar reaction: attentive → outcome expression,
       cross-faded, with a gentle breathing settle. Works for whichever
       speaker the bubble shows (Haneen's approved variants, or the
       volunteer's pair) — the end-state comes from the spec/bubble. */
    function reactAvatar(container, spec, progress01) {
      try {
        if (!container) return;
        var row = container.querySelector('.haneen-row');
        var img = row && row.querySelector('img');
        if (!row || !img) return;
        var to = spec.avatarTo;
        row.classList.add('cons-breathe');
        if (!to || (img.getAttribute('src') || '').indexOf(to) !== -1) return;
        if (row.querySelector('.cons-avatar-top')) return;
        var top = document.createElement('img');
        top.className = 'cons-avatar-top';
        top.alt = '';
        top.src = to;
        top.style.left = img.offsetLeft + 'px';
        top.style.top = img.offsetTop + 'px';
        top.style.width = img.offsetWidth + 'px';
        top.style.height = img.offsetHeight + 'px';
        top.style.opacity = '0';
        row.style.position = 'relative';
        row.appendChild(top);
        requestAnimationFrame(function () {
          top.style.transition = 'opacity .9s ease';
          top.style.opacity = '1';
        });
      } catch (e) { /* no-op */ }
    }

    /* ---------------- the player ---------------- */
    function play(fig, found, opts) {
      opts = opts || {};
      var spec = found.spec, dec = found.dec;
      var ctl = { done: false, finished: false };
      var canvas = null, ctx = null, raf = 0, startT = 0;
      var frameImg = null, faceCvs = null;
      var parts = []; /* water droplets */
      var wisps = []; /* steam */
      var sparks = []; /* jewelry sparkles */
      var imgEl = fig.querySelector('img');
      var syncAnim = null, waapiOk = false;

      function cleanup() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (current === ctl) current = null;
      }
      function complete() {
        if (ctl.finished) return;
        ctl.finished = true;
        draw(1); /* settle on the exact end-state, then FREEZE: the canvas
                    stays over the figure (still glued to its Ken Burns
                    drift) so the player keeps seeing the result until the
                    next decision re-renders the scene */
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        try { canvas.setAttribute('data-cons-done', '1'); } catch (e) {}
        if (current === ctl) current = null;
        try { if (opts.onDone) opts.onDone(); } catch (e) {}
      }
      ctl.finish = function () { complete(); };
      ctl.stop = function () { if (raf) cancelAnimationFrame(raf); cleanup(); };

        function draw(p) {
          if (!ctx) return;
          ctx.clearRect(0, 0, W, H);
          /* full-frame state variant */
          if (frameImg) {
            ctx.globalAlpha = win(p, [0.02, 0.30]);
            ctx.drawImage(frameImg, 0, 0, W, H);
            ctx.globalAlpha = 1;
          }
          var layers = spec.layers || [];
          for (var i = 0; i < layers.length; i++) drawLayer(layers[i], p);
          /* face expression patch, with breathing micro-motion */
          if (faceCvs && dec.face) {
            var fw = win(p, spec.faceWin || [0.3, 0.8]);
            if (fw > 0) {
              var bx = dec.face.box[0] * W, by = dec.face.box[1] * H;
              var bw2 = dec.face.box[2] * W, bh2 = dec.face.box[3] * H;
              var br = Math.sin(p * Math.PI * 3.2) * 0.7; /* breath drift, px */
              ctx.save();
              ctx.globalAlpha = ease(fw);
              ctx.drawImage(faceCvs, bx, by + br, bw2, bh2 * (1 + 0.004 * Math.sin(p * Math.PI * 3.2)));
              ctx.restore();
            }
          }
        }

        function ellipse(x, y, rx, ry, fill) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(x * W, y * H, rx * W, ry * H, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        function drawLayer(L, p) {
          var i, q;
          if (L.kind === 'water') {
            /* animated stream from the tap onto the arm + splash sparkles */
            var fadeIn = win(p, [0, 0.10]), fadeOut = 1 - win(p, [0.94, 1]);
            var al = Math.min(fadeIn, fadeOut);
            ctx.lineCap = 'round';
            for (i = 0; i < parts.length; i++) {
              var d = parts[i];
              d.y += d.sp * (spec.dur / 1000) * 0.016 * 3.2;
              if (d.y > 1) { d.y = 0; d.x = rand(-0.004, 0.004); }
              var sx = (L.x + d.x) * W, sy = (L.yTop + d.y * (L.yBot - L.yTop)) * H;
              ctx.strokeStyle = 'rgba(196,226,255,' + (d.a * al).toFixed(3) + ')';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 1, sy + d.len * H); ctx.stroke();
            }
            for (i = 0; i < 10; i++) {
              var ph = (p * 7 + i * 0.618) % 1;
              var px = (L.splashX + Math.sin(i * 39.7) * 0.05 * ph) * W;
              var py = (L.splashY - Math.sin(ph * Math.PI) * 0.03) * H;
              ctx.fillStyle = 'rgba(220,240,255,' + (0.5 * (1 - ph) * al).toFixed(3) + ')';
              ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
            }
          } else if (L.kind === 'steam') {
            /* wisps — heat by default; tone:'smoke' (dark) or 'dust'
               (brownish) reuse the same motion for fire/quake scenes.
               Strong at first, easing off across the animation. */
            var heat = 1 - ease(win(p, [0.05, 0.85]));
            var toneC = L.tone === 'dust' ? '198,166,120' : (L.tone === 'smoke' ? '52,50,48' : '235,235,238');
            for (i = 0; i < wisps.length; i++) {
              var w2 = wisps[i];
              w2.y -= w2.vy * 3.2; w2.x += w2.vx * 3.2;
              if (w2.y < -0.1) { w2.y = 1; w2.x = Math.random(); }
              var wx = (L.x + w2.x * L.w) * W, wy = (L.y + w2.y * L.h) * H, wr = w2.r * W * 1.35;
              var g = ctx.createRadialGradient(wx, wy, 0, wx, wy, wr);
              var a = w2.a * heat * (L.tone ? 2.6 : 1.7);
              if (a <= 0.004) continue;
              g.addColorStop(0, 'rgba(' + toneC + ',' + a.toFixed(3) + ')');
              g.addColorStop(1, 'rgba(' + toneC + ',0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill();
            }
          } else if (L.kind === 'cool') {
            /* the burn's angry red visibly calms down */
            var ca = 0.34 * (1 - ease(win(p, [0.05, 0.9]))) + 0.04;
            var cg = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.rx * W);
            cg.addColorStop(0, 'rgba(232,60,40,' + ca.toFixed(3) + ')');
            cg.addColorStop(1, 'rgba(232,60,40,0)');
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W, L.ry * H, 0, 0, Math.PI * 2); ctx.fill();
          } else if (L.kind === 'flare') {
            /* harm: redness flares and throbs, then stays angry. Visibility
               fix (2026-12-10): the old 0.38-alpha wash was invisible in a
               still phone screenshot, so the flare now carries a saturated
               core plus a pulsing danger ring (dark under-stroke for
               contrast on bright scenes) — unmistakable, still no gore. */
            q = win(p, [0.05, 0.5]);
            var pulse = 0.88 + 0.12 * Math.sin(p * 22);
            var fa = (0.30 + 0.34 * ease(q)) * pulse;
            var fg = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.rx * W);
            fg.addColorStop(0, 'rgba(226,43,30,' + fa.toFixed(3) + ')');
            fg.addColorStop(0.55, 'rgba(226,43,30,' + (fa * 0.62).toFixed(3) + ')');
            fg.addColorStop(1, 'rgba(226,43,30,0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W, L.ry * H, 0, 0, Math.PI * 2); ctx.fill();
            var ringR = 0.82 + 0.10 * Math.sin(p * 22);
            ctx.beginPath();
            ctx.ellipse(L.x * W, L.y * H, L.rx * W * ringR, L.ry * H * ringR, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(80,0,0,' + (0.55 * ease(q)).toFixed(3) + ')';
            ctx.lineWidth = 5; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,64,44,' + (0.92 * ease(q)).toFixed(3) + ')';
            ctx.lineWidth = 2.6; ctx.stroke();
          } else if (L.kind === 'cloth') {
            /* a clean cloth cover settles over the burn */
            q = ease(win(p, L.win || [0.3, 0.75]));
            if (q > 0) {
              ctx.save();
              ctx.globalAlpha = 0.92 * q;
              ctx.fillStyle = '#f4f1e8';
              var cx = L.x * W, cy = L.y * H, cw = L.w * W, ch = L.h * H, r = 10;
              ctx.beginPath();
              ctx.moveTo(cx + r, cy);
              ctx.arcTo(cx + cw, cy, cx + cw, cy + ch, r);
              ctx.arcTo(cx + cw, cy + ch, cx, cy + ch, r);
              ctx.arcTo(cx, cy + ch, cx, cy, r);
              ctx.arcTo(cx, cy, cx + cw, cy, r);
              ctx.closePath(); ctx.fill();
              ctx.globalAlpha = 0.35 * q;
              ctx.strokeStyle = '#c9c2b2'; ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.moveTo(cx + 6, cy + ch * 0.5); ctx.lineTo(cx + cw - 6, cy + ch * 0.5); ctx.stroke();
              ctx.restore();
            }
          } else if (L.kind === 'sparkle') {
            /* jewelry coming off early — small glints at the wrist */
            q = win(p, [0.08, 0.30]) * (1 - win(p, [0.45, 0.65]));
            if (q > 0) {
              ctx.fillStyle = 'rgba(255,236,170,' + (0.9 * q).toFixed(3) + ')';
              for (i = 0; i < sparks.length; i++) {
                var s = sparks[i];
                var sx2 = (L.x + s.dx * (0.6 + 0.4 * Math.sin(p * 9 + s.ph))) * W;
                var sy2 = (L.y + s.dy * (0.6 + 0.4 * Math.cos(p * 8 + s.ph))) * H;
                var sr = s.r * W * (0.7 + 0.3 * Math.sin(p * 14 + s.ph));
                ctx.beginPath();
                ctx.moveTo(sx2, sy2 - sr); ctx.lineTo(sx2 + sr * 0.28, sy2 - sr * 0.28); ctx.lineTo(sx2 + sr, sy2);
                ctx.lineTo(sx2 + sr * 0.28, sy2 + sr * 0.28); ctx.lineTo(sx2, sy2 + sr); ctx.lineTo(sx2 - sr * 0.28, sy2 + sr * 0.28);
                ctx.lineTo(sx2 - sr, sy2); ctx.lineTo(sx2 - sr * 0.28, sy2 - sr * 0.28);
                ctx.closePath(); ctx.fill();
              }
            }
          } else if (L.kind === 'swell') {
            /* left-on jewelry: the wrist swells around it, slowly and
               unmistakably — a soft skin-tone band that grows + reddens */
            q = ease(win(p, [0.10, 0.90]));
            if (q > 0) {
              var sg = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.rx * W * (0.5 + q));
              sg.addColorStop(0, 'rgba(233,150,120,' + (0.50 * q).toFixed(3) + ')');
              sg.addColorStop(0.75, 'rgba(226,90,60,' + (0.36 * q).toFixed(3) + ')');
              sg.addColorStop(1, 'rgba(226,90,60,0)');
              ctx.fillStyle = sg;
              ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W * (0.5 + q), L.ry * H * (0.5 + q), 0, 0, Math.PI * 2); ctx.fill();
            }
          } else if (L.kind === 'dim') {
            /* darkening + red edge vignette. Visibility fix (2026-12-10):
               a flat 0.1–0.2 dim read as "nothing happened" live; the
               vignette makes the harm state legible in a still frame while
               the scene centre stays readable. */
            var dq = ease(win(p, [0.1, 0.7]));
            ctx.fillStyle = 'rgba(8,8,20,' + (L.to * dq).toFixed(3) + ')';
            ctx.fillRect(0, 0, W, H);
            var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34,
                                              W / 2, H / 2, Math.max(W, H) * 0.74);
            var va = Math.min(0.58, L.to * 2.1) * dq;
            vg.addColorStop(0, 'rgba(150,8,8,0)');
            vg.addColorStop(0.72, 'rgba(150,8,8,' + (va * 0.45).toFixed(3) + ')');
            vg.addColorStop(1, 'rgba(150,8,8,' + va.toFixed(3) + ')');
            ctx.fillStyle = vg;
            ctx.fillRect(0, 0, W, H);
          } else if (L.kind === 'glow') {
            q = 0.10 + 0.05 * Math.sin(p * Math.PI * 3);
            var gc0 = L.color || '255,196,90';
            var gg = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.r * W);
            gg.addColorStop(0, 'rgba(' + gc0 + ',' + (q * win(p, [0, 0.3])).toFixed(3) + ')');
            gg.addColorStop(1, 'rgba(' + gc0 + ',0)');
            ctx.fillStyle = gg;
            ctx.fillRect(0, 0, W, H);
          } else if (L.kind === 'smear') {
            /* ointment smeared over the dressing — a glossy wrong layer */
            q = ease(win(p, [0.1, 0.5]));
            if (q > 0) {
              var mg = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.rx * W);
              mg.addColorStop(0, 'rgba(240,236,220,' + (0.58 * q).toFixed(3) + ')');
              mg.addColorStop(0.7, 'rgba(240,236,220,' + (0.34 * q).toFixed(3) + ')');
              mg.addColorStop(1, 'rgba(240,236,220,0)');
              ctx.fillStyle = mg;
              ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W, L.ry * H, -0.4, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(120,105,70,' + (0.55 * q).toFixed(3) + ')';
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W * 0.88, L.ry * H * 0.88, -0.4, 0, Math.PI * 2); ctx.stroke();
            }
          } else if (L.kind === 'ring') {
            /* the 20-minute cooling protocol, honestly compressed: a ring
               sweeps the full 20 minutes while the label says the cooling
               CONTINUES — no fake instant healing */
            var cx2 = W - 44, cy2 = 42, rr = 24;
            ctx.save();
            ctx.globalAlpha = 0.96;
            ctx.beginPath(); ctx.arc(cx2, cy2, rr, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(10,12,20,.62)'; ctx.fill();
            ctx.lineWidth = 4.5;
            ctx.strokeStyle = 'rgba(255,255,255,.22)';
            ctx.beginPath(); ctx.arc(cx2, cy2, rr - 3, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#57c8ff';
            ctx.beginPath(); ctx.arc(cx2, cy2, rr - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease(win(p, [0.04, 0.96]))); ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.font = '800 13px system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            var mins = Math.round((L.minutes || 20) * ease(win(p, [0.04, 0.96])));
            ctx.fillText(toAr(mins), cx2, cy2 - 4);
            ctx.font = '700 8.5px system-ui, sans-serif';
            ctx.fillText('دقيقة', cx2, cy2 + 9);
            ctx.font = '700 11.5px system-ui, sans-serif';
            var tw = ctx.measureText(L.label).width;
            var lx = Math.max(6, Math.min(cx2 - tw / 2 - 8, W - tw - 22)), ly = cy2 + rr + 8;
            ctx.fillStyle = 'rgba(10,12,20,.62)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(lx, ly, tw + 16, 21, 10); else ctx.rect(lx, ly, tw + 16, 21);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'left';
            ctx.fillText(L.label, lx + 8, ly + 11);
            ctx.restore();
          } else if (L.kind === 'chip') {
            q = win(p, L.win || [0.5, 1]);
            if (q > 0) {
              ctx.save();
              ctx.globalAlpha = 0.96 * q;
              ctx.font = '800 12.5px system-ui, sans-serif';
              var tw2 = ctx.measureText(L.text).width;
              var bx2 = 10, by2 = H - 34;
              ctx.fillStyle = 'rgba(10,14,12,.66)';
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(bx2, by2, tw2 + 34, 24, 12); else ctx.rect(bx2, by2, tw2 + 34, 24);
              ctx.fill();
              ctx.fillStyle = '#2ecc71';
              ctx.beginPath(); ctx.arc(bx2 + 14, by2 + 12, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#fff';
              ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
              ctx.fillText(L.text, bx2 + 25, by2 + 13);
              ctx.restore();
            }
          } else if (L.kind === 'ecg') {
            /* vitals trace on a small monitor card — stable / weak / flat.
               The trace is the consequence: compressions bring the rhythm
               back; neglect lets it die away to a flat line. */
            var ew = (L.w || 0.30) * W, eh = (L.h || 0.20) * H;
            var ex = (L.x != null ? L.x : 0.64) * W, ey = (L.y != null ? L.y : 0.05) * H;
            ctx.save();
            ctx.globalAlpha = 0.94 * win(p, [0, 0.12]);
            ctx.fillStyle = 'rgba(8,14,12,.80)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(ex, ey, ew, eh, 8); else ctx.rect(ex, ey, ew, eh);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1; ctx.stroke();
            var midY = ey + eh * 0.60;
            var mode = L.mode || 'stable';
            var col = mode === 'stable' ? '#3ce68c' : (mode === 'weak' ? '#ffb84d' : '#ff5a4d');
            ctx.strokeStyle = col; ctx.lineWidth = 1.8;
            ctx.beginPath();
            var NE = 46;
            for (i = 0; i <= NE; i++) {
              var fx2 = i / NE;
              var ph2 = (fx2 * 3 + p * 1.6) % 1;
              var amp = Math.exp(-Math.pow((ph2 - 0.5) * 9, 2)) * 0.95 - Math.exp(-Math.pow((ph2 - 0.63) * 15, 2)) * 0.30;
              if (mode === 'weak') amp *= 0.38 * (0.6 + 0.4 * Math.sin(fx2 * 21 + p * 9));
              if (mode === 'flat') amp *= (1 - win(p, [0.05, 0.5])) * (fx2 < 0.45 ? 1 : 0.25) + 0.012 * Math.sin(fx2 * 40);
              var px2 = ex + 6 + fx2 * (ew - 12), py2 = midY - amp * eh * 0.36;
              if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
            }
            ctx.stroke();
            ctx.restore();
          } else if (L.kind === 'cordon') {
            /* red/white barrier tape sliding in across the frame — an
               isolation perimeter being established (or, on harm paths,
               pointedly absent is shown by 'dim' instead) */
            q = win(p, L.win || [0.05, 0.45]);
            if (q > 0) {
              var bh = 0.05 * H, by3 = (L.y || 0.42) * H;
              ctx.save();
              ctx.globalAlpha = 0.95;
              ctx.beginPath(); ctx.rect(0, by3, Math.max(1, W * ease(q)), bh); ctx.clip();
              ctx.fillStyle = '#e8e4da'; ctx.fillRect(0, by3, W, bh);
              ctx.fillStyle = '#d43a2e';
              var swd = bh * 1.1;
              for (i = -1; i < W / swd + 1; i++) {
                ctx.beginPath();
                ctx.moveTo(i * swd, by3 + bh);
                ctx.lineTo(i * swd + swd * 0.5, by3);
                ctx.lineTo(i * swd + swd, by3);
                ctx.lineTo(i * swd + swd * 0.5, by3 + bh);
                ctx.closePath(); ctx.fill();
              }
              ctx.restore();
              ctx.fillStyle = 'rgba(0,0,0,.18)';
              ctx.fillRect(0, by3 + bh, W * ease(q), 2);
            }
          } else if (L.kind === 'signal') {
            /* radiating broadcast arcs — radio call / phone / megaphone */
            q = win(p, L.win || [0.05, 0.9]);
            if (q > 0) {
              var gx = L.x * W, gy = L.y * H, gr = (L.r || 0.10) * W;
              ctx.save();
              ctx.lineWidth = 2.4; ctx.lineCap = 'round';
              for (i = 0; i < 3; i++) {
                var rp = ((p * 1.4 + i / 3) % 1);
                ctx.strokeStyle = 'rgba(120,220,255,' + (0.75 * (1 - rp) * q).toFixed(3) + ')';
                ctx.beginPath(); ctx.arc(gx, gy, 4 + rp * gr, -0.9, 0.9); ctx.stroke();
                ctx.beginPath(); ctx.arc(gx, gy, 4 + rp * gr, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
              }
              ctx.restore();
            }
          } else if (L.kind === 'card') {
            /* a record / registration card drawing itself, optional ✓ —
               paperwork done properly, made visible */
            q = win(p, L.win || [0.08, 0.55]);
            if (q > 0) {
              var cw2 = (L.w || 0.30) * W, ch2 = (L.h || 0.34) * H;
              var cx3 = (L.x != null ? L.x : 0.05) * W, cy3 = (L.y != null ? L.y : 0.07) * H;
              ctx.save();
              ctx.globalAlpha = 0.96 * q;
              ctx.fillStyle = '#f6f2e7';
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(cx3, cy3, cw2, ch2, 7); else ctx.rect(cx3, cy3, cw2, ch2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(90,80,60,.35)'; ctx.lineWidth = 1; ctx.stroke();
              ctx.strokeStyle = 'rgba(70,70,80,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
              for (i = 0; i < 3; i++) {
                var lw = win(p, [0.25 + i * 0.14, 0.45 + i * 0.14]);
                if (lw <= 0) continue;
                var ly2 = cy3 + ch2 * (0.30 + i * 0.22);
                ctx.beginPath(); ctx.moveTo(cx3 + cw2 * 0.10, ly2);
                ctx.lineTo(cx3 + cw2 * (0.10 + 0.72 * lw), ly2); ctx.stroke();
              }
              if (L.check) {
                var kx = cx3 + cw2 * 0.82, ky = cy3 + ch2 * 0.17, kr = cw2 * 0.07;
                ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 3;
                var s1 = win(p, [0.62, 0.74]), s2 = win(p, [0.74, 0.88]);
                ctx.beginPath();
                if (s1 > 0) { ctx.moveTo(kx - kr, ky); ctx.lineTo(kx - kr + kr * s1, ky + kr * s1); }
                if (s2 > 0) { ctx.moveTo(kx, ky + kr); ctx.lineTo(kx + kr * s2, ky + kr - 2 * kr * s2); }
                ctx.stroke();
              }
              ctx.restore();
            }
          } else if (L.kind === 'calm') {
            /* a slow breathing circle — a calm, present human anchor
               (psychological first aid made visible) */
            q = win(p, [0.05, 0.3]);
            if (q > 0) {
              var br2 = (L.r || 0.16) * W * (1 + 0.10 * Math.sin(p * Math.PI * 4));
              var cg2 = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, br2);
              var cc0 = L.color || '140,225,205';
              cg2.addColorStop(0, 'rgba(' + cc0 + ',' + (0.20 * q).toFixed(3) + ')');
              cg2.addColorStop(1, 'rgba(' + cc0 + ',0)');
              ctx.fillStyle = cg2;
              ctx.beginPath(); ctx.arc(L.x * W, L.y * H, br2, 0, Math.PI * 2); ctx.fill();
            }
          } else if (L.kind === 'flood') {
            /* water rising from the bottom of the frame, wavy surface */
            q = win(p, L.win || [0.05, 0.9]);
            var fh = (L.from || 0) + ((L.to != null ? L.to : 0.3) - (L.from || 0)) * ease(q);
            if (fh > 0.005) {
              var wy = H * (1 - fh);
              ctx.save();
              var fg2 = ctx.createLinearGradient(0, wy, 0, H);
              fg2.addColorStop(0, 'rgba(122,94,58,.55)');
              fg2.addColorStop(1, 'rgba(84,62,38,.80)');
              ctx.fillStyle = fg2;
              ctx.beginPath();
              ctx.moveTo(0, H);
              for (i = 0; i <= 24; i++) ctx.lineTo((i / 24) * W, wy + Math.sin(i * 1.7 + p * 26) * 2.2);
              ctx.lineTo(W, H);
              ctx.closePath(); ctx.fill();
              ctx.strokeStyle = 'rgba(240,230,205,.5)'; ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (i = 0; i <= 24; i++) {
                var wy3 = wy + Math.sin(i * 1.7 + p * 26) * 2.2;
                if (i === 0) ctx.moveTo(0, wy3); else ctx.lineTo((i / 24) * W, wy3);
              }
              ctx.stroke();
              ctx.restore();
            }
          } else if (L.kind === 'path') {
            /* a dashed route line drawing itself along pts — a changed
               route, an evacuation path, a supply line */
            q = win(p, L.win || [0.1, 0.8]);
            if (q > 0 && L.pts && L.pts.length > 1) {
              ctx.save();
              ctx.strokeStyle = L.color || '#ffd75e';
              ctx.lineWidth = 3; ctx.lineCap = 'round';
              ctx.setLineDash([7, 6]);
              var total = L.pts.length - 1, ft = ease(q) * total;
              var full = Math.min(Math.floor(ft), total - 1), fr = ft - full;
              var hx = L.pts[full][0] + (L.pts[full + 1][0] - L.pts[full][0]) * fr;
              var hy = L.pts[full][1] + (L.pts[full + 1][1] - L.pts[full][1]) * fr;
              ctx.beginPath();
              ctx.moveTo(L.pts[0][0] * W, L.pts[0][1] * H);
              for (i = 1; i <= full; i++) ctx.lineTo(L.pts[i][0] * W, L.pts[i][1] * H);
              ctx.lineTo(hx * W, hy * H);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.fillStyle = L.color || '#ffd75e';
              ctx.beginPath(); ctx.arc(hx * W, hy * H, 4, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
          } else if (L.kind === 'shade') {
            /* a cool blue-grey pool of shade settling over a casualty */
            q = ease(win(p, [0.05, 0.5]));
            if (q > 0) {
              var sg2 = ctx.createRadialGradient(L.x * W, L.y * H, 0, L.x * W, L.y * H, L.rx * W);
              sg2.addColorStop(0, 'rgba(90,130,180,' + (0.30 * q).toFixed(3) + ')');
              sg2.addColorStop(1, 'rgba(90,130,180,0)');
              ctx.fillStyle = sg2;
              ctx.beginPath(); ctx.ellipse(L.x * W, L.y * H, L.rx * W, (L.ry || L.rx) * H, 0, 0, Math.PI * 2); ctx.fill();
            }
          } else if (L.kind === 'pulse') {
            /* rhythmic pressure rings — chest compressions, steady
               direct pressure on a wound */
            q = win(p, [0.03, 0.2]) * (1 - win(p, [0.93, 1]));
            if (q > 0) {
              var rate = L.rate || 5;
              for (i = 0; i < 2; i++) {
                var rp2 = ((p * rate + i * 0.5) % 1);
                ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - rp2) * q).toFixed(3) + ')';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(L.x * W, L.y * H, (0.02 + rp2 * (L.r || 0.07)) * W, (0.02 + rp2 * (L.r || 0.07)) * H * 0.8, 0, 0, Math.PI * 2);
                ctx.stroke();
              }
            }
          } else if (L.kind === 'rain') {
            /* diagonal rain streaks (storm episodes) */
            q = win(p, L.win || [0, 0.15]) * (1 - win(p, [0.95, 1]));
            if (q > 0) {
              ctx.save();
              ctx.strokeStyle = 'rgba(200,220,240,.55)';
              ctx.lineWidth = 1.2; ctx.lineCap = 'round';
              var n = L.n || 60;
              for (i = 0; i < n; i++) {
                var sd1 = Math.sin(i * 127.1) * 43758.5453; var rx = sd1 - Math.floor(sd1);
                var sd2 = Math.sin(i * 311.7) * 12543.21; var ry0 = sd2 - Math.floor(sd2);
                var fall = (ry0 + p * (1.6 + (i % 5) * 0.14)) % 1;
                var sx3 = rx * W + fall * 0.03 * W, sy4 = fall * H;
                ctx.globalAlpha = q * (0.35 + 0.3 * ((i % 7) / 7));
                ctx.beginPath(); ctx.moveTo(sx3, sy4); ctx.lineTo(sx3 - 2, sy4 + 9); ctx.stroke();
              }
              ctx.restore();
            }
          }
        }

      try {
        injectCSS();
        if (fig.style.position === '' || (window.getComputedStyle && getComputedStyle(fig).position === 'static')) fig.style.position = 'relative';
        canvas = document.createElement('canvas');
        canvas.className = 'cons-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        fig.appendChild(canvas);
        ctx = canvas.getContext('2d');
        if (!ctx) { complete(); return ctl; }

        var W = fig.clientWidth || 360, H = fig.clientHeight || 203;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctl._W = W; ctl._H = H;

        /* glue the canvas to the Ken Burns motion of the base image */
        try {
          if (imgEl && imgEl.getAnimations) {
            var anims = imgEl.getAnimations();
            for (var i = 0; i < anims.length; i++) {
              if (anims[i].animationName === 'kbMove') {
                syncAnim = canvas.animate(
                  [{ transform: 'scale(1)' }, { transform: 'scale(1.09) translateY(-5px)' }],
                  { duration: 16000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
                syncAnim.currentTime = anims[i].currentTime;
                waapiOk = true;
                break;
              }
            }
          }
        } catch (e) { waapiOk = false; }

        /* flinch: a quick physical reaction at the moment of harm */
        if (spec.flinch && !reducedMotion()) {
          fig.classList.remove('cons-flinch'); void fig.offsetWidth;
          fig.classList.add('cons-flinch');
          setTimeout(function () { try { fig.classList.remove('cons-flinch'); } catch (e) {} }, 450);
        }

        /* avatar reaction starts with the consequence */
        try { reactAvatar(opts.avatarEl, spec, 0); } catch (e) {}

        /* preload state images, then run */
        var jobs = [];
        if (spec.frame) jobs.push(loadImg(spec.frame).then(function (im) { frameImg = im; }));
        if (spec.faceTo && dec.face && dec.face[spec.faceTo]) {
          jobs.push(loadImg(dec.face[spec.faceTo]).then(function (im) {
            if (im && dec.face) {
              var bw = Math.round(dec.face.box[2] * W), bh = Math.round(dec.face.box[3] * H);
              faceCvs = feathered(im, Math.max(8, bw), Math.max(8, bh));
            }
          }));
        }
        Promise.all(jobs).then(function () {
          if (ctl.finished) return;
          if (reducedMotion()) { complete(); return; }
          startT = performance.now();
          var step = function (t) {
            try {
              if (ctl.finished) return;
              if (!document.contains(canvas) || !document.contains(fig)) { ctl.stop(); return; }
              raf = requestAnimationFrame(step);
              if (!waapiOk && imgEl) {
                try { canvas.style.transform = getComputedStyle(imgEl).transform; } catch (e) {}
              }
              var p = clamp01((t - startT) / spec.dur);
              draw(p);
              if (p >= 1) complete();
            } catch (e) { complete(); }
          };
          raf = requestAnimationFrame(step);
        });

        /* particle seeds */
        for (var a = 0; a < 46; a++) parts.push({ x: rand(-0.004, 0.004), y: Math.random(), len: rand(0.02, 0.05), sp: rand(0.010, 0.020), a: rand(0.25, 0.6) });
        for (var b = 0; b < 9; b++) wisps.push({ x: rand(0, 1), y: Math.random(), r: rand(0.03, 0.07), vy: rand(0.0016, 0.0032), vx: rand(-0.0006, 0.0006), a: rand(0.10, 0.2) });
        for (var c = 0; c < 7; c++) sparks.push({ ph: rand(0, Math.PI * 2), r: rand(0.004, 0.010), dx: rand(-0.02, 0.02), dy: rand(-0.02, 0.02) });

      } catch (e) {
        /* a consequence must never break a decision */
        try { complete(); } catch (e2) {}
        return ctl;
      }
      current = ctl;
      return ctl;
    }

    function finishCurrent() {
      try { if (current) current.finish(); } catch (e) {}
    }
    function clearAll() {
      try { if (current) { current.stop(); current = null; } } catch (e) {}
    }

    window.C7Consequences = {
      SPECS: SPECS,
      has: has,
      specFor: specFor,
      play: play,
      finishCurrent: finishCurrent,
      clearAll: clearAll
    };
  } catch (e) {
    try {
      window.C7Consequences = {
        SPECS: {}, has: function () { return false; },
        specFor: function () { return null; },
        play: function () { return { finish: function () {}, stop: function () {} }; },
        finishCurrent: function () {}, clearAll: function () {}
      };
    } catch (e2) { /* nothing more we can do */ }
  }
})();
