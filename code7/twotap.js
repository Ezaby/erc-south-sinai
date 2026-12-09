/* CODE 7 — الدوسة المزدوجة العامة (two-tap confirm) لكل أسطح القرار غير المشهدية.
   Mohamed's rule (2026-12-09): «عايز الدوسة المزدوجة دي تكون على كله» — a DECISION
   never executes on the first tap, on ANY surface. Episode scene hotspots have
   their own implementation in hotspots.js; this module generalises the exact
   same pattern + visual language (steady gold glow + bottom preview bar) to
   text choices, minigames, dispatch and assignment buttons:

     first tap  → target gets .c7-tt-sel (steady gold glow) and a fixed preview
                  bar appears: «الإجراء: <the exact action>» + «دوس تاني على نفس
                  الاختيار للتأكيد». NOTHING executes.
     second tap → on the SAME target: state clears and the click is LET THROUGH
                  to the element's original handler, which executes through the
                  existing outcome path, untouched.
     other tap  → anywhere else cancels the pending selection (the other click
                  itself proceeds normally — navigation stays single-tap).

   How it works without rewiring any surface: a capture-phase click listener on
   `document` runs before every target handler. Only TRUSTED clicks are ever
   intercepted — synthetic .click() calls (e.g. the sim hotspot onPick syncing
   into the matching text button) have isTrusted === false and pass straight
   through, so programmatic flows can never be eaten by the gate.

   API:
     C7TT.arm(el, {key, action, label?, when?, valid?})
       key    — stable identity of this decision target (surface + question +
                option). A re-render that reuses the key keeps the pending state.
                May be a function returning the key, for persistent buttons
                whose target changes (ops-room teams follow the selected incident).
       action — string | () => string: the exact action text for the preview.
       label  — preview label, default 'الإجراء' (triage uses 'تصنيف المصاب',
                ordering uses 'الخطوة الجاية').
       when   — optional () => bool: while false, taps pass through untouched
                (e.g. shift team buttons before an incident is selected).
       valid  — optional () => bool: while false, a pending selection is
                dropped by the watchdog (e.g. the selected incident expired).
     C7TT.clear() — drop any pending selection + bar (safe anytime). */
(function () {
  'use strict';

  var STYLE_ID = 'c7-twotap-style';
  var CSS = [
    /* pending target: steady gold glow (same language as .c7-hot.sel) */
    '.c7-tt-sel{box-shadow:0 0 0 2.5px rgba(255,230,150,1),0 0 20px rgba(255,190,60,.75) !important;',
    'border-color:rgba(255,230,150,1) !important;}',
    '.opt.c7-tt-sel{background:rgba(255,210,90,.16) !important;}',
    /* the preview bar: fixed at the screen bottom (above the tab bar on shell
       screens), same gold-framed dark card as the scene .c7-prev */
    '.c7-tt-bar{position:fixed;left:50%;transform:translateX(-50%);',
    'width:min(94vw,500px);bottom:12px;z-index:75;',
    'background:rgba(10,10,12,.92);border:1.5px solid rgba(255,210,90,.95);',
    'color:#fff;padding:9px 13px;border-radius:12px;text-align:right;',
    'pointer-events:none;font-family:inherit;',
    'box-shadow:0 12px 30px rgba(0,0,0,.55);}',
    'body.has-tabbar .c7-tt-bar{bottom:118px;}',
    '.c7-tt-bar .c7-tt-act{display:block;font-size:14.5px;line-height:1.7;font-weight:800;}',
    '.c7-tt-bar .c7-tt-act b{color:rgba(255,210,90,1);}',
    '.c7-tt-bar .c7-tt-hint{display:block;font-size:11.5px;line-height:1.6;',
    'color:rgba(255,230,170,.92);font-weight:700;margin-top:2px;}'
  ].join('');

  function injectStyle() {
    try {
      if (document.getElementById(STYLE_ID)) return;
      var st = document.createElement('style');
      st.id = STYLE_ID; st.type = 'text/css';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* styling is best-effort */ }
  }

  var registry = (typeof WeakMap === 'function') ? new WeakMap() : null;
  var fallbackReg = []; /* only used if WeakMap is unavailable (never on target devices) */
  function regSet(el, cfg) {
    if (registry) { registry.set(el, cfg); return; }
    for (var i = 0; i < fallbackReg.length; i++) if (fallbackReg[i].el === el) { fallbackReg[i].cfg = cfg; return; }
    fallbackReg.push({ el: el, cfg: cfg });
  }
  function regGet(el) {
    if (registry) return registry.get(el) || null;
    for (var i = 0; i < fallbackReg.length; i++) if (fallbackReg[i].el === el) return fallbackReg[i].cfg;
    return null;
  }

  var pending = null; /* {key, el, cfg} */
  var bar = null;

  function clearPending() {
    try {
      if (pending && pending.el) pending.el.classList.remove('c7-tt-sel');
    } catch (e) { /* ignore */ }
    pending = null;
    try {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    } catch (e) { /* ignore */ }
    bar = null;
  }

  function showBar(cfg) {
    try {
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      var actionText = (typeof cfg.action === 'function') ? cfg.action() : cfg.action;
      var d = document.createElement('div');
      d.className = 'c7-tt-bar';
      var act = document.createElement('span');
      act.className = 'c7-tt-act';
      var b = document.createElement('b');
      b.textContent = (cfg.label || 'الإجراء') + ': ';
      act.appendChild(b);
      act.appendChild(document.createTextNode(String(actionText == null ? '' : actionText)));
      var hint = document.createElement('span');
      hint.className = 'c7-tt-hint';
      hint.textContent = 'دوس تاني على نفس الاختيار للتأكيد';
      d.appendChild(act); d.appendChild(hint);
      document.body.appendChild(d);
      bar = d;
    } catch (e) { /* preview is best-effort; selection state still set */ }
  }

  function setPending(cfg, el, key) {
    clearPending();
    pending = { key: key, el: el, cfg: cfg };
    try { el.classList.add('c7-tt-sel'); } catch (e) { /* ignore */ }
    showBar(cfg);
  }

  /* The gate: capture phase on document — runs before ANY target handler. */
  document.addEventListener('click', function (ev) {
    try {
      if (!ev.isTrusted) return; /* synthetic .click(): never gated */
      var t = (ev.target && ev.target.closest) ? ev.target.closest('[data-c7tt]') : null;
      if (!t) { clearPending(); return; } /* tap elsewhere: cancel, click proceeds */
      var cfg = regGet(t);
      if (!cfg) { clearPending(); return; }
      if (cfg.when && !cfg.when()) { clearPending(); return; } /* not a live decision now */
      /* the key may be a function (persistent buttons whose target changes,
         e.g. ops-room teams following the selected incident) — resolve it now */
      var key = (typeof cfg.key === 'function') ? String(cfg.key()) : cfg.key;
      if (pending && pending.key === key) {
        /* SECOND tap on the same target: confirm. Clear state and let the
           event continue to the element's original handler untouched. */
        clearPending();
        return;
      }
      /* FIRST tap (or a switch): swallow the click, arm the preview. */
      ev.preventDefault();
      ev.stopPropagation();
      setPending(cfg, t, key);
    } catch (e) { /* the gate must never break a click */ }
  }, true);

  /* Watchdog: a pending selection dies with its element (re-render), with its
     screen (hidden screens have no layout boxes), or when the surface says the
     decision is no longer live (cfg.valid). */
  setInterval(function () {
    try {
      if (!pending) return;
      var el = pending.el;
      if (!el || !document.contains(el)) { clearPending(); return; }
      if (el.getClientRects && el.getClientRects().length === 0) { clearPending(); return; }
      if (pending.cfg.valid && !pending.cfg.valid()) { clearPending(); return; }
    } catch (e) { /* ignore */ }
  }, 600);

  function arm(el, opts) {
    try {
      if (!el || !opts || opts.key == null) return;
      injectStyle();
      var cfg = {
        key: (typeof opts.key === 'function') ? opts.key : String(opts.key),
        action: opts.action,
        label: opts.label || null,
        when: (typeof opts.when === 'function') ? opts.when : null,
        valid: (typeof opts.valid === 'function') ? opts.valid : null
      };
      regSet(el, cfg);
      el.setAttribute('data-c7tt', (typeof cfg.key === 'function') ? 'dyn' : cfg.key);
    } catch (e) { /* arming is best-effort; the original handler still works */ }
  }

  try {
    window.C7TT = { arm: arm, clear: clearPending };
  } catch (e) { /* stay silent */ }
})();
