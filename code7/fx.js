/* CODE 7 — live scene-effects engine (fx.js)
 * Self-contained: injects its own CSS, exposes window.C7FX, no dependencies,
 * no network calls. Never throws: everything is wrapped in try/catch and the
 * module silently no-ops when canvas is unsupported.
 *
 * Usage:
 *   C7FX.attach(figEl, 'assets/scenes/s2e3.webp');   // after the figure is built
 *   C7FX.attach(figEl, 'assets/scenes/s2e3-d2.webp'); // decision images work too
 *   C7FX.clear(figEl);                                // stop + remove overlays
 */
(function () {
  'use strict';
  try {

    /* ---------------------------------------------------------------
     * Effect map: episode id -> array of effect kinds.
     * Kinds: 'rain' | 'smoke' | 'fire' | 'dust' | 'night'
     *  - Season 2 (flood): rain everywhere.
     *  - Season 3 (fuel-tanker incident at night): smoke, with the two
     *    active-fire scenes (s3e3a, s3e5a) as 'fire' (smoke + glow + embers).
     *  - Season 4 (1992 Cairo earthquake): drifting dust everywhere;
     *    s4e4 / s4e6 are also night scenes; s4e1 / s4e6 get a subtle shake.
     *  - s1e4 (kitchen-tent fire): smoke. s1e3: night.
     * --------------------------------------------------------------- */
    var EFFECT_MAP = {
      /* Season 1 */
      s1e3: ['night'],
      s1e4: ['smoke'],
      /* Season 2 — flood */
      s2e1: ['rain'],
      s2e2: ['rain'],
      s2e3: ['rain'],
      s2e4: ['rain'],
      s2e5: ['rain'],
      s2e6: ['rain'],
      /* Season 3 — fuel tanker at night */
      s3e1: ['smoke'],
      s3e2: ['smoke'],
      s3e3a: ['fire'],
      s3e3b: ['smoke'],
      s3e4a: ['smoke'],
      s3e4b: ['night'],
      s3e5a: ['fire'],
      s3e6: ['night'],
      /* Season 4 — earthquake */
      s4e1: ['dust'],
      s4e2: ['dust'],
      s4e3: ['dust'],
      s4e4: ['dust', 'night'],
      s4e5: ['dust'],
      s4e6: ['dust', 'night'],
      s4e7: ['dust'],
      s4e8: ['dust']
    };

    /* Episodes that get the brief subtle aftershock shake. */
    var SHAKE_EPISODES = { s4e1: true, s4e6: true };
    var SHAKE_EVERY_MS = 14000;
    var SHAKE_MS = 550;

    var LS_KEY = 'code7-fx-off'; /* '1' = effects off */

    /* Particle caps (low-end Android friendly). */
    var CAP_RAIN = 90;
    var CAP_SMOKE = 14;
    var CAP_EMBERS = 22;
    var CAP_DUST = 36;

    var DPR_CAP = 1.25;

    /* ---------------- CSS (injected once) ---------------- */
    var CSS_TEXT = [
      '.fx-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:3}',
      '.fx-night{position:absolute;inset:0;pointer-events:none;z-index:2;',
      'background:radial-gradient(ellipse at center,rgba(10,16,48,0) 52%,rgba(6,9,30,.38) 100%),rgba(10,16,48,.28)}',
      '.fx-chip{position:absolute;bottom:8px;inset-inline-start:8px;z-index:4;',
      'background:rgba(10,10,14,.72);border:1px solid #2b2b31;color:#fff;',
      'font-size:11.5px;line-height:1.5;font-family:inherit;padding:3px 10px;',
      'border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.fx-chip:hover,.fx-chip:focus-visible{border-color:#e8112d;outline:none}',
      '@keyframes fxShake{',
      '0%{transform:translate(0,0)}',
      '20%{transform:translate(3px,-2px)}',
      '40%{transform:translate(-3px,2px)}',
      '60%{transform:translate(2px,1px)}',
      '80%{transform:translate(-2px,-1px)}',
      '100%{transform:translate(0,0)}}',
      '.fx-shake{animation:fxShake .55s ease-in-out}',
      '@media (prefers-reduced-motion: reduce){.fx-shake{animation:none}}'
    ].join('\n');

    var cssInjected = false;
    function injectCSS() {
      try {
        if (cssInjected) return;
        if (document.querySelector('style[data-c7fx]')) { cssInjected = true; return; }
        var st = document.createElement('style');
        st.setAttribute('data-c7fx', '1');
        st.textContent = CSS_TEXT;
        (document.head || document.documentElement).appendChild(st);
        cssInjected = true;
      } catch (e) { /* no-op */ }
    }

    /* ---------------- helpers ---------------- */
    function isOff() {
      try { return window.localStorage.getItem(LS_KEY) === '1'; } catch (e) { return false; }
    }
    function setOff(off) {
      try {
        if (off) window.localStorage.setItem(LS_KEY, '1');
        else window.localStorage.removeItem(LS_KEY);
      } catch (e) { /* no-op */ }
    }
    function reducedMotion() {
      try {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch (e) { return false; }
    }
    function canvasSupported() {
      try {
        var c = document.createElement('canvas');
        return !!(c.getContext && c.getContext('2d'));
      } catch (e) { return false; }
    }
    function rand(min, max) { return min + Math.random() * (max - min); }

    /* 'assets/scenes/s2e3-d2.webp' -> 's2e3' ; 's3e1-live.webp' -> 's3e1' */
    function parseEpisodeId(src) {
      try {
        if (!src || typeof src !== 'string') return '';
        var base = src.split('/').pop().split('?')[0].split('#')[0];
        base = base.replace(/\.[a-z0-9]+$/i, '');
        base = base.replace(/-d\d+$/i, '');
        base = base.replace(/-live$/i, '');
        return base.toLowerCase();
      } catch (e) { return ''; }
    }

    /* Registry of live states so the toggle chip can update every figure. */
    var states = [];
    function register(st) { if (states.indexOf(st) === -1) states.push(st); }
    function unregister(st) {
      var i = states.indexOf(st);
      if (i !== -1) states.splice(i, 1);
    }

    /* ---------------- particle factories ---------------- */
    function makeRain(w, h) {
      var n = Math.min(CAP_RAIN, Math.max(28, Math.round(w / 10)));
      var arr = [];
      for (var i = 0; i < n; i++) {
        arr.push({
          x: rand(-20, w), y: rand(-h, h),
          len: rand(9, 20), speed: rand(9, 17),
          drift: rand(-1.6, -0.7), a: rand(0.14, 0.38)
        });
      }
      return arr;
    }
    function makeSmoke(w, h, count) {
      var arr = [];
      for (var i = 0; i < count; i++) {
        arr.push(newPuff(w, h, true));
      }
      return arr;
    }
    function newPuff(w, h, anywhere) {
      return {
        x: rand(w * 0.15, w * 0.85),
        y: anywhere ? rand(h * 0.25, h * 1.05) : rand(h * 0.9, h * 1.05),
        r: rand(14, 30),
        vy: rand(0.25, 0.6),
        vx: rand(-0.12, 0.12),
        grow: rand(0.10, 0.22),
        a: rand(0.05, 0.13)
      };
    }
    function makeEmbers(w, h) {
      var arr = [];
      for (var i = 0; i < CAP_EMBERS; i++) arr.push(newEmber(w, h, true));
      return arr;
    }
    function newEmber(w, h, anywhere) {
      return {
        x: rand(w * 0.2, w * 0.8),
        y: anywhere ? rand(0, h) : rand(h * 0.85, h),
        vy: rand(0.5, 1.4),
        vx: rand(-0.25, 0.25),
        r: rand(0.8, 2.0),
        life: rand(0.4, 1)
      };
    }
    function makeDust(w, h) {
      var n = Math.min(CAP_DUST, Math.max(14, Math.round(w / 22)));
      var arr = [];
      for (var i = 0; i < n; i++) {
        arr.push({
          x: rand(0, w), y: rand(0, h),
          r: rand(0.7, 2.1),
          vx: rand(-0.14, 0.14), vy: rand(-0.06, 0.10),
          ph: rand(0, Math.PI * 2),
          a: rand(0.10, 0.30)
        });
      }
      return arr;
    }

    /* ---------------- per-figure state ---------------- */
    function stopLoop(st) {
      try {
        st.running = false;
        if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
        if (st.observer) { st.observer.disconnect(); st.observer = null; }
        if (st.onVis) {
          document.removeEventListener('visibilitychange', st.onVis);
          st.onVis = null;
        }
        if (st.shakeTimer) { clearInterval(st.shakeTimer); st.shakeTimer = 0; }
        if (st.shakeTimeout) { clearTimeout(st.shakeTimeout); st.shakeTimeout = 0; }
      } catch (e) { /* no-op */ }
    }

    function removeOverlays(st, keepChip) {
      try {
        stopLoop(st);
        if (st.canvas && st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas);
        if (st.tint && st.tint.parentNode) st.tint.parentNode.removeChild(st.tint);
        if (!keepChip && st.chip && st.chip.parentNode) st.chip.parentNode.removeChild(st.chip);
        st.canvas = null; st.ctx = null; st.tint = null;
        if (st.fig) st.fig.classList.remove('fx-shake');
      } catch (e) { /* no-op */ }
    }

    function sizeCanvas(st) {
      try {
        var w = st.fig.clientWidth || 0;
        var h = st.fig.clientHeight || 0;
        if (!w || !h || !st.canvas) return;
        var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
        st.w = w; st.h = h;
        st.canvas.width = Math.round(w * dpr);
        st.canvas.height = Math.round(h * dpr);
        if (st.ctx) st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } catch (e) { /* no-op */ }
    }

    function buildParticles(st) {
      st.rain = null; st.smoke = null; st.embers = null; st.dust = null;
      var w = st.w || st.fig.clientWidth || 300;
      var h = st.h || st.fig.clientHeight || 170;
      for (var i = 0; i < st.kinds.length; i++) {
        var k = st.kinds[i];
        if (k === 'rain') st.rain = makeRain(w, h);
        else if (k === 'smoke') st.smoke = makeSmoke(w, h, CAP_SMOKE);
        else if (k === 'fire') {
          if (!st.smoke) st.smoke = makeSmoke(w, h, 10);
          st.embers = makeEmbers(w, h);
        } else if (k === 'dust') st.dust = makeDust(w, h);
      }
    }

    /* ---------------- drawing ---------------- */
    function drawRain(st, dt) {
      var ctx = st.ctx, w = st.w, h = st.h;
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      for (var i = 0; i < st.rain.length; i++) {
        var d = st.rain[i];
        ctx.strokeStyle = 'rgba(190,214,255,' + d.a.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.drift * d.len * 0.28, d.y + d.len);
        ctx.stroke();
        d.y += d.speed * dt;
        d.x += d.drift * dt;
        if (d.y > h + 24) { d.y = rand(-30, -6); d.x = rand(-20, w + 20); }
        if (d.x < -30) d.x = w + rand(0, 20);
      }
    }

    function drawSmoke(st, dt) {
      var ctx = st.ctx, w = st.w, h = st.h;
      for (var i = 0; i < st.smoke.length; i++) {
        var p = st.smoke[i];
        var fade = Math.min(1, Math.max(0, (h * 1.05 - p.y) / (h * 0.8)));
        var alpha = p.a * fade;
        if (alpha > 0.004) {
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, 'rgba(168,168,172,' + alpha.toFixed(3) + ')');
          g.addColorStop(1, 'rgba(168,168,172,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        p.y -= p.vy * dt;
        p.x += p.vx * dt;
        p.r += p.grow * dt;
        if (p.y + p.r < -10 || p.r > 95) {
          var np = newPuff(w, h, false);
          p.x = np.x; p.y = np.y; p.r = np.r; p.vy = np.vy; p.vx = np.vx; p.grow = np.grow; p.a = np.a;
        }
      }
    }

    function drawFireGlow(st, t) {
      var ctx = st.ctx, w = st.w, h = st.h;
      var flicker = 0.16 + 0.05 * Math.sin(t * 0.011) + 0.04 * Math.sin(t * 0.023 + 1.7) + rand(0, 0.03);
      var R = Math.max(w, h) * 0.75;
      var cx = w * 0.5, cy = h * 1.05;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, 'rgba(255,122,26,' + flicker.toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(232,17,45,' + (flicker * 0.35).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(232,17,45,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    function drawEmbers(st, dt) {
      var ctx = st.ctx, w = st.w, h = st.h;
      for (var i = 0; i < st.embers.length; i++) {
        var e = st.embers[i];
        ctx.fillStyle = 'rgba(255,' + (140 + Math.round(80 * e.life)) + ',40,' + (0.75 * e.life).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
        e.y -= e.vy * dt;
        e.x += (e.vx + Math.sin((e.y + i * 37) * 0.05) * 0.18) * dt;
        e.life -= 0.004 * dt;
        if (e.y < -6 || e.life <= 0) {
          var ne = newEmber(w, h, false);
          e.x = ne.x; e.y = ne.y; e.vy = ne.vy; e.vx = ne.vx; e.r = ne.r; e.life = ne.life;
        }
      }
    }

    function drawDust(st, dt, t) {
      var ctx = st.ctx, w = st.w, h = st.h;
      for (var i = 0; i < st.dust.length; i++) {
        var m = st.dust[i];
        var tw = 0.65 + 0.35 * Math.sin(t * 0.001 + m.ph);
        ctx.fillStyle = 'rgba(219,199,160,' + (m.a * tw).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        m.x += m.vx * dt;
        m.y += (m.vy + Math.sin(t * 0.0006 + m.ph) * 0.03) * dt;
        if (m.x < -4) m.x = w + 4; if (m.x > w + 4) m.x = -4;
        if (m.y < -4) m.y = h + 4; if (m.y > h + 4) m.y = -4;
      }
    }

    function startLoop(st) {
      try {
        if (!st.canvas || !st.ctx) return;
        st.running = true;
        st.visible = true;
        st.lastT = 0;
        st.frame = 0;

        st.onVis = function () { /* drawing is skipped while hidden */ };
        try { document.addEventListener('visibilitychange', st.onVis); } catch (e) {}

        if (typeof IntersectionObserver !== 'undefined') {
          try {
            st.observer = new IntersectionObserver(function (entries) {
              for (var i = 0; i < entries.length; i++) {
                if (entries[i].target === st.fig) st.visible = entries[i].isIntersecting;
              }
            }, { threshold: 0.02 });
            st.observer.observe(st.fig);
          } catch (e) { st.observer = null; }
        }

        var step = function (t) {
          try {
            if (!st.running) return;
            /* Figure/canvas removed from the DOM -> stop for good. */
            if (!document.contains(st.canvas) || !document.contains(st.fig)) {
              stopLoop(st);
              unregister(st);
              return;
            }
            st.raf = requestAnimationFrame(step);
            if (document.hidden || !st.visible) { st.lastT = t; return; }

            var dt = st.lastT ? (t - st.lastT) / 16.667 : 1;
            if (dt > 3) dt = 3; /* tab-switch / jank clamp */
            if (dt <= 0) dt = 1;
            st.lastT = t;
            st.frame++;

            /* Cheap resize tracking (orientation / layout changes). */
            if (st.frame % 60 === 1) {
              var cw = st.fig.clientWidth, ch = st.fig.clientHeight;
              if (cw && ch && (cw !== st.w || ch !== st.h)) { sizeCanvas(st); buildParticles(st); }
            }

            var ctx = st.ctx;
            ctx.clearRect(0, 0, st.w, st.h);
            if (st.hasFire) drawFireGlow(st, t);
            if (st.rain) drawRain(st, dt);
            if (st.smoke) drawSmoke(st, dt);
            if (st.embers) drawEmbers(st, dt);
            if (st.dust) drawDust(st, dt, t);
          } catch (e) {
            try { stopLoop(st); } catch (e2) {}
          }
        };
        st.raf = requestAnimationFrame(step);
      } catch (e) { /* no-op */ }
    }

    /* ---------------- shake (s4e1 / s4e6) ---------------- */
    function startShake(st) {
      try {
        if (!SHAKE_EPISODES[st.epId] || reducedMotion()) return;
        var pulse = function () {
          try {
            if (!document.contains(st.fig)) { stopLoop(st); return; }
            st.fig.classList.remove('fx-shake');
            /* restart the keyframe animation */
            void st.fig.offsetWidth;
            st.fig.classList.add('fx-shake');
            st.shakeTimeout = setTimeout(function () {
              try { st.fig.classList.remove('fx-shake'); } catch (e) {}
            }, SHAKE_MS + 60);
          } catch (e) { /* no-op */ }
        };
        pulse();
        st.shakeTimer = setInterval(pulse, SHAKE_EVERY_MS);
      } catch (e) { /* no-op */ }
    }

    /* ---------------- chip ---------------- */
    function chipLabel(off) { return off ? 'المؤثرات مقفولة' : '✨ المؤثرات'; }

    function buildChip(st) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fx-chip';
      btn.textContent = chipLabel(isOff());
      btn.setAttribute('aria-pressed', isOff() ? 'false' : 'true');
      btn.setAttribute('aria-label', 'تشغيل أو إيقاف المؤثرات البصرية');
      btn.addEventListener('click', function (ev) {
        try {
          if (ev) { ev.preventDefault(); ev.stopPropagation(); }
          var nowOff = !isOff();
          setOff(nowOff);
          /* Apply the new preference to every live figure. */
          var snapshot = states.slice();
          for (var i = 0; i < snapshot.length; i++) {
            var s = snapshot[i];
            if (s.chip) {
              s.chip.textContent = chipLabel(nowOff);
              s.chip.setAttribute('aria-pressed', nowOff ? 'false' : 'true');
            }
            applyEffects(s);
          }
        } catch (e) { /* no-op */ }
      });
      return btn;
    }

    /* (Re)build canvas/tint for a state according to the on/off preference. */
    function applyEffects(st) {
      try {
        removeOverlays(st, true); /* keep the chip */
        if (isOff()) return;

        var kinds = st.kinds;
        var hasNight = kinds.indexOf('night') !== -1;
        var hasParticles = false;
        st.hasFire = false;
        for (var i = 0; i < kinds.length; i++) {
          if (kinds[i] === 'fire') { st.hasFire = true; hasParticles = true; }
          else if (kinds[i] !== 'night') hasParticles = true;
        }

        /* Night tint: static div, always allowed (even reduced motion). */
        if (hasNight) {
          var tint = document.createElement('div');
          tint.className = 'fx-night';
          tint.setAttribute('aria-hidden', 'true');
          st.fig.appendChild(tint);
          st.tint = tint;
        }

        /* Reduced motion: tint only — no particles, no shake. */
        if (reducedMotion()) return;
        if (!hasParticles) { startShake(st); return; }
        if (!canvasSupported()) return;

        var canvas = document.createElement('canvas');
        canvas.className = 'fx-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        st.fig.appendChild(canvas);
        st.canvas = canvas;
        st.ctx = canvas.getContext('2d');
        if (!st.ctx) { removeOverlays(st, true); return; }
        sizeCanvas(st);
        buildParticles(st);
        startLoop(st);
        startShake(st);
      } catch (e) { /* no-op */ }
    }

    /* ---------------- public API ---------------- */
    function attach(figEl, src) {
      try {
        if (!figEl || !figEl.appendChild) return;
        var epId = parseEpisodeId(src);
        var kinds = EFFECT_MAP[epId];
        if (!kinds || !kinds.length) return; /* no effect for this episode */

        injectCSS();

        /* Idempotent: wipe any previous FX on this figure first. */
        clear(figEl);

        try {
          var pos = '';
          if (window.getComputedStyle) pos = window.getComputedStyle(figEl).position;
          if (!pos || pos === 'static') figEl.style.position = 'relative';
        } catch (e) {}

        var st = {
          fig: figEl, src: src, epId: epId, kinds: kinds.slice(),
          canvas: null, ctx: null, tint: null, chip: null,
          rain: null, smoke: null, embers: null, dust: null,
          hasFire: false, raf: 0, running: false, visible: true,
          observer: null, onVis: null,
          shakeTimer: 0, shakeTimeout: 0,
          w: 0, h: 0, lastT: 0, frame: 0
        };
        figEl.__c7fx = st;
        register(st);

        st.chip = buildChip(st);
        figEl.appendChild(st.chip);

        applyEffects(st);
      } catch (e) { /* never throw */ }
    }

    function clear(figEl) {
      try {
        if (!figEl) return;
        var st = figEl.__c7fx;
        if (st) {
          removeOverlays(st, false);
          unregister(st);
          try { delete figEl.__c7fx; } catch (e) { figEl.__c7fx = null; }
        } else {
          /* Defensive: remove stray FX nodes even without a state. */
          var nodes = figEl.querySelectorAll('.fx-canvas,.fx-night,.fx-chip');
          for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
          }
          figEl.classList.remove('fx-shake');
        }
      } catch (e) { /* never throw */ }
    }

    window.C7FX = { attach: attach, clear: clear };

  } catch (e) {
    /* Last-resort guard: expose harmless no-ops so callers never break. */
    try {
      window.C7FX = {
        attach: function () {},
        clear: function () {}
      };
    } catch (e2) { /* nothing more we can do */ }
  }
})();
