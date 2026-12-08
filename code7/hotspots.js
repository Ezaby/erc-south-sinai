/* CODE 7 — in-scene TAP hotspots for decisions.
 *
 * Self-contained module (no dependencies). It renders pulsing gold markers
 * ON a decision's scene image; tapping a marker picks the option that marker
 * refers to, via the coordinator-supplied onPick(originalOptionIndex).
 * The regular text option buttons always remain as the fallback — this
 * module only ADDS tap targets, it never replaces or hides anything.
 *
 * TAP ONLY: there is deliberately no drag / swipe behaviour in this file.
 *
 * Usage:
 *   C7Hotspots.attach({ container: el, epId: 's1e3', decIdx: 0,
 *                       onPick: function (i) { ... } });
 *   C7Hotspots.clearAll();
 *
 * Coordinates are percentages (0-100) of the container / image area:
 * x, y = top-left corner of the region, w, h = its size. `i` is the
 * option's ORIGINAL index in the decision's options array. Markers look
 * identical for every option — correctness is never encoded visually.
 * Options with no genuine visual referent in their image are omitted on
 * purpose; their text button still works.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Hotspot data — placed by viewing each decision image.               */
  /* ------------------------------------------------------------------ */
  var HOTSPOTS = {
    /* Scene mode: live stage image assets/scenes/s3e1-live.webp —
       overturned fuel tanker on a bridge at sunset, leaking onto the road,
       ERC responders on the left, queued traffic behind them. */
    s3e1: {
      /* d1: first question to ask before moving */
      0: [
        { i: 0, x: 20.5, y: 33, w: 14, h: 33 },   /* the responder team standing mid-road (casualty count / readiness) */
        { i: 1, x: 1, y: 33, w: 22, h: 66 },      /* foreground responder on the radio to the operations room */
        { i: 2, x: 41, y: 26, w: 36, h: 26 }      /* the overturned tanker body — cargo / hazard-plate check */
      ],
      /* d2: where the team vehicle stops — far / mid / near spots along the same road */
      1: [
        { i: 0, x: 0, y: 26, w: 17, h: 13 },      /* far end of the road, by the distant queued traffic */
        { i: 1, x: 29, y: 42, w: 14, h: 18 },     /* mid-distance stretch of empty road before the tanker */
        { i: 2, x: 30, y: 78, w: 22, h: 18 }      /* near foreground road, closest to the scene entrance */
      ],
      /* d3: first report from the scene to the operations room */
      2: [
        { i: 0, x: 41, y: 26, w: 36, h: 26 },     /* the overturned, leaking tanker itself */
        { i: 1, x: 69, y: 26, w: 20, h: 26 },     /* the tanker cab — shipping documents / driver side */
        { i: 2, x: 0, y: 26, w: 17, h: 13 }       /* the queued traffic — the road-closure request */
      ]
    },

    /* s1e3 — road accident: wrecked car right, ambulance left, casualties
       treated on the roadside. */
    s1e3: {
      /* d1: first thing to do (option 2, "let the locals act", has no
         bystanders in the image — omitted) */
      0: [
        { i: 0, x: 49, y: 52, w: 15, h: 25 },     /* the seated injured man by the wreck */
        { i: 1, x: 0, y: 26, w: 12, h: 34 }       /* the ambulance / vehicle stopped away from the wreck */
      ],
      /* d2: conscious casualty, heavy bleeding from the thigh */
      1: [
        { i: 0, x: 29, y: 60, w: 13, h: 18 },     /* the bloodied wound below the gauze — checking the bleeding */
        { i: 1, x: 22, y: 47, w: 16, h: 20 },     /* the responder's hands pressing the cloth on the thigh */
        { i: 2, x: 62, y: 37, w: 24, h: 24 }      /* the casualty's head / mouth — giving him water */
      ],
      /* d3: unconscious casualty, not breathing normally */
      2: [
        { i: 0, x: 55, y: 64, w: 32, h: 22 },     /* the casualty's body — moving him elsewhere */
        { i: 1, x: 36, y: 57, w: 15, h: 22 },     /* his chest, under the responder's compression hands */
        { i: 2, x: 0, y: 11, w: 17, h: 45 }       /* the ambulance on the left — waiting for it */
      ]
    },

    /* s1e4 — burned child: burned forearm cooled under a tap, then a
       bandaged child with the ambulance waiting. */
    s1e4: {
      /* d1: first aid for the burn (option 0, toothpaste / butter, has no
         referent in the image — omitted) */
      0: [
        { i: 1, x: 56, y: 44, w: 20, h: 32 },     /* the tap, running water and hand under it at the sink */
        { i: 2, x: 41, y: 54, w: 18, h: 19 }      /* the burned forearm skin — the blisters */
      ],
      /* d2: clothes stuck to the burn, watch and ring on the child's hand
         (option 2, leaving the watch / ring, has no watch or ring visible
         in the image — omitted) */
      1: [
        { i: 0, x: 61, y: 51, w: 16, h: 22 },     /* the child's clothing / arm held by his mother — pulling clothes off */
        { i: 1, x: 29, y: 54, w: 10, h: 19 }      /* the clean cloth held by the male responder */
      ],
      /* d3: burn larger than the child's palm, child crying hard */
      2: [
        { i: 0, x: 7, y: 17, w: 20, h: 50 },      /* the crying, bandaged child seated at home */
        { i: 1, x: 74, y: 41, w: 26, h: 50 },     /* the ambulance waiting on the right — transfer to hospital */
        { i: 2, x: 38, y: 81, w: 20, h: 19 }      /* the first-aid bag — ointment / kit */
      ]
    },

    /* s1e5 — marathon heat: distressed runners at a coastal aid station. */
    s1e5: {
      /* d1: confused runner, hot dry skin (option 2, leaving him to rest,
         is an absence of action with no referent — omitted) */
      0: [
        { i: 0, x: 21, y: 32, w: 7, h: 17 },      /* the water bottle in the responder's hand — forcing water */
        { i: 1, x: 31, y: 29, w: 19, h: 44 }      /* the distressed runner's body — shade, wetting and cooling */
      ],
      /* d2: second runner, very sweaty, dizzy but conscious
         (option 2, coffee, has no referent in the image — omitted) */
      1: [
        { i: 0, x: 31, y: 25, w: 27, h: 57 },     /* the seated runner drinking in the shade of the tent */
        { i: 1, x: 64, y: 37, w: 12, h: 26 }      /* the runner still running on the course in the background */
      ],
      /* d3: conscious tourist refusing help over payment
         (option 2, walking away silently, has no referent — omitted) */
      2: [
        { i: 0, x: 13, y: 24, w: 19, h: 48 },     /* the refusing tourist himself, hand raised — helping by force */
        { i: 1, x: 57, y: 19, w: 29, h: 48 }      /* the responder speaking with him — introduce yourself, explain it is free, ask consent */
      ]
    },

    /* s2e3 — triage: casualties on stretchers at a field point. */
    s2e3: {
      /* d1: first step of triage (option 2, starting with the loudest
         screamer, has no screaming casualty in the image — omitted) */
      0: [
        { i: 0, x: 0, y: 41, w: 33, h: 36 },      /* the nearest casualty, in the foreground */
        { i: 1, x: 28, y: 4, w: 19, h: 58 }       /* the triage responder herself — calling out to those who can walk */
      ],
      /* d2: one casualty, breathing ~36/min and conscious — all three
         options classify THIS casualty, so the markers sit on three zones
         of the same man on his stretcher: neck/chest, blanket torso,
         stretcher end. */
      1: [
        { i: 0, x: 44, y: 57, w: 24, h: 22 },     /* his torso under the blanket */
        { i: 1, x: 27, y: 49, w: 17, h: 20 },     /* his neck / chest, where the responder checks breathing and pulse */
        { i: 2, x: 72, y: 62, w: 24, h: 30 }      /* the far end of his stretcher, legs under the blanket */
      ],
      /* d3: casualty not breathing even after opening the airway */
      2: [
        { i: 0, x: 50, y: 24, w: 15, h: 42 },     /* the responder with the resuscitation bag — keep resuscitating */
        { i: 1, x: 19, y: 59, w: 42, h: 27 },     /* the non-breathing casualty lying on the mat */
        { i: 2, x: 77, y: 4, w: 23, h: 62 }       /* the ambulance and its crew on the right — waiting for a doctor */
      ]
    },

    /* s4e4 — under the rubble: search pair listening / tapping, a man
       trapped under a slab, then a tagged collection point. */
    s4e4: {
      /* d1: organising the light search in the rubble */
      0: [
        { i: 0, x: 4, y: 0, w: 32, h: 46 },       /* the listening rescuer, hand to her ear — call, silence, listen */
        { i: 1, x: 54, y: 44, w: 36, h: 42 },     /* her partner working his sector at the cavity, tool in hand */
        { i: 2, x: 64, y: 0, w: 36, h: 36 }       /* the heavy concrete blocks above the cavity — mass manual lifting */
      ],
      /* d2: man trapped by the leg under a beam for over an hour, locals pulling */
      1: [
        { i: 0, x: 37, y: 39, w: 39, h: 27 },     /* the concrete slab over the trapped man — lifting it gradually */
        { i: 1, x: 51, y: 59, w: 18, h: 27 },     /* the trapped man's head in the cavity — stay with him, reassure him */
        { i: 2, x: 1, y: 4, w: 31, h: 58 }        /* the ERC responder stopping the locals, notebook in hand — record, call, medical-led release */
      ],
      /* d3: how triage runs at the collection point (option 2, priority
         for children / elderly, has no child or elderly casualty visible
         in the image — omitted) */
      2: [
        { i: 0, x: 57, y: 41, w: 24, h: 22 },     /* the stretcher casualty being checked in the middle — the visually severe case */
        { i: 1, x: 37, y: 69, w: 17, h: 26 }      /* the yellow triage tag in the foreground responder's hand — START tagging */
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  /* Renderer                                                            */
  /* ------------------------------------------------------------------ */
  var STYLE_ID = 'c7-hotspots-style';
  var attached = [];   /* every marker element this module has rendered */
  var hitTimers = [];  /* pending .hit flash timers, cleared on clearAll */

  var CSS = [
    '.c7-hot{position:absolute;background:transparent;border:0;padding:0;margin:0;',
    'cursor:pointer;z-index:20;-webkit-tap-highlight-color:transparent;}',
    '.c7-hot:focus{outline:none;}',
    '.c7-hot:focus-visible{outline:2px solid rgba(255,90,80,.9);outline-offset:2px;}',
    '.c7-hot .c7-ring{position:absolute;left:50%;top:50%;width:30px;height:30px;',
    'transform:translate(-50%,-50%);border:2.5px dashed rgba(255,210,90,.95);',
    'border-radius:50%;box-shadow:0 0 10px rgba(255,190,60,.45),',
    'inset 0 0 8px rgba(255,190,60,.3);pointer-events:none;',
    'animation:c7HotPulse 1.5s ease-in-out infinite;}',
    '.c7-hot .c7-ring::after{content:"";position:absolute;left:50%;top:50%;',
    'width:6px;height:6px;border-radius:50%;background:rgba(255,210,90,.95);',
    'transform:translate(-50%,-50%);}',
    '@keyframes c7HotPulse{0%,100%{opacity:.85;transform:translate(-50%,-50%) scale(1);}',
    '50%{opacity:1;transform:translate(-50%,-50%) scale(1.14);}}',
    '.c7-hot.hit{background:rgba(255,210,90,.22);border-radius:12px;}',
    '.c7-hot.hit .c7-ring{border-style:solid;border-color:rgba(255,230,150,1);',
    'animation:none;transform:translate(-50%,-50%) scale(1.18);}',
    '@media (prefers-reduced-motion: reduce){.c7-hot .c7-ring{animation:none;}}'
  ].join('');

  function injectStyle() {
    try {
      if (document.getElementById(STYLE_ID)) { return; }
      var st = document.createElement('style');
      st.id = STYLE_ID;
      st.type = 'text/css';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* styling is best-effort; markers still work unstyled */ }
  }

  function clearAll() {
    try {
      var i;
      for (i = 0; i < hitTimers.length; i++) {
        try { clearTimeout(hitTimers[i]); } catch (e) { /* ignore */ }
      }
      hitTimers = [];
      for (i = 0; i < attached.length; i++) {
        try {
          if (attached[i] && attached[i].parentNode) {
            attached[i].parentNode.removeChild(attached[i]);
          }
        } catch (e) { /* ignore */ }
      }
      attached = [];
    } catch (e) { /* never throw */ }
  }

  function attach(opts) {
    try {
      if (!opts || !opts.container) { return; }
      var container = opts.container;
      var onPick = (typeof opts.onPick === 'function') ? opts.onPick : null;

      /* One decision on screen at a time: drop any markers from before. */
      clearAll();

      var byEp = HOTSPOTS[opts.epId];
      if (!byEp) { return; }
      var list = byEp[opts.decIdx];
      if (!list || !list.length) { return; }

      injectStyle();

      list.forEach(function (h) {
        try {
          if (!h || typeof h.i !== 'number') { return; }
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'c7-hot';
          btn.setAttribute('aria-label', 'اختيار من المشهد');
          btn.style.left = h.x + '%';
          btn.style.top = h.y + '%';
          btn.style.width = h.w + '%';
          btn.style.height = h.h + '%';

          var ring = document.createElement('span');
          ring.className = 'c7-ring';
          ring.setAttribute('aria-hidden', 'true');
          btn.appendChild(ring);

          btn.addEventListener('click', function () {
            try {
              if (btn.getAttribute('data-hit') === '1') { return; }
              btn.setAttribute('data-hit', '1');
              btn.classList.add('hit');
              hitTimers.push(setTimeout(function () {
                try { btn.classList.remove('hit'); } catch (e) { /* ignore */ }
              }, 450));
              if (onPick) { onPick(h.i); }
            } catch (e) { /* never throw */ }
          });

          container.appendChild(btn);
          attached.push(btn);
        } catch (e) { /* skip a bad entry, keep the rest */ }
      });
    } catch (e) { /* never throw */ }
  }

  try {
    window.C7Hotspots = {
      attach: attach,
      clearAll: clearAll,
      data: HOTSPOTS
    };
  } catch (e) { /* nothing sensible to do; stay silent */ }
})();
