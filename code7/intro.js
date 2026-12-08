/* CODE 7 — cinematic season intro overlay (self-contained, no dependencies)
   Usage: C7Intro.play(season, onDone)
     season = { num: 1..4, title: '...', episodes: [{ id: 's1e1' }, ...] }
     onDone = function called exactly once when the intro finishes / is skipped.
   Never throws: any failure calls onDone immediately so the game proceeds. */
(function () {
  'use strict';

  var STYLE_ID = 'c7-intro-style';
  var OVERLAY_ID = 'c7-intro-overlay';
  var RED = '#e8112d';
  var SLOGAN = 'كل ثانية بتفرق… وكل قرار صح معناه نبضة بتكمل';
  var SEASON_WORDS = {
    1: 'الموسم الأول',
    2: 'الموسم الثاني',
    3: 'الموسم الثالث',
    4: 'الموسم الرابع'
  };
  var ECG_PATH = 'M0 16h28l4-10 6 20 4-10h36l4-10 6 20 4-10h36l4-10 6 20 4-10h36l4-10 6 20 4-10h36l4-10 6 20 4-10h28';

  var CSS = [
    '.c7i-overlay{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:520px;z-index:80;background:#000;color:#fff;direction:rtl;font-family:inherit;overflow:hidden;opacity:1;transition:opacity .3s ease;-webkit-tap-highlight-color:transparent}',
    '.c7i-overlay.c7i-out{opacity:0;pointer-events:none}',
    '.c7i-bg{position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#141416 0%,#050505 100%)}',
    '.c7i-bg-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background-size:cover;background-position:center;background-repeat:no-repeat;animation:c7iKen 7s ease-out forwards;will-change:transform}',
    'div.c7i-bg-media{background-color:#000}',
    '.c7i-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.18) 0%,rgba(0,0,0,.38) 42%,rgba(0,0,0,.78) 74%,rgba(0,0,0,.96) 100%);pointer-events:none}',
    '.c7i-accent{position:absolute;left:0;right:0;bottom:0;height:4px;background:' + RED + ';z-index:3}',
    '.c7i-content{position:relative;z-index:2;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 28px 40px;box-sizing:border-box}',
    '.c7i-line{width:72px;height:3px;border-radius:2px;background:' + RED + ';margin-bottom:22px;transform-origin:center;animation:c7iLine .7s ease-out .15s both}',
    '.c7i-season{font-size:15px;font-weight:700;color:#f3c2c7;margin:0 0 10px;animation:c7iFadeUp .7s ease-out .45s both}',
    '.c7i-title{font-size:64px;font-size:clamp(48px,13vw,80px);font-weight:800;line-height:1.2;color:#fff;margin:0;text-shadow:0 4px 28px rgba(0,0,0,.65);animation:c7iTitle .9s cubic-bezier(.2,.8,.25,1) .7s both}',
    '.c7i-ecgwrap{width:min(280px,76%);margin:20px auto 4px;animation:c7iFade .6s ease-out 1.2s both}',
    '.c7i-ecg{width:100%;height:34px;display:block;overflow:visible}',
    '.c7i-ecg path{fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.c7i-ecg-base{stroke:rgba(232,17,45,.22);stroke-width:2}',
    '.c7i-ecg-draw{stroke:' + RED + ';stroke-width:2.4;stroke-dasharray:100;stroke-dashoffset:100;animation:c7iDraw 1.4s ease-in-out 1.25s forwards}',
    '.c7i-ecg-pulse{stroke:#ff5b6e;stroke-width:2.4;stroke-dasharray:18 82;opacity:0;animation:c7iPulseMove 1.15s linear infinite,c7iFade .35s ease-out 2.55s forwards}',
    '.c7i-slogan{font-size:17px;line-height:1.9;font-weight:700;color:#ffd9dd;margin:16px 0 0;max-width:400px;animation:c7iFadeUp .8s ease-out 1.85s both}',
    '.c7i-actions{margin-top:34px;display:flex;flex-direction:column;align-items:center;gap:6px;animation:c7iFade .55s ease-out .35s both}',
    '.c7i-start{background:' + RED + ';color:#fff;border:none;border-radius:999px;padding:14px 38px;min-width:210px;font-family:inherit;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 10px 30px rgba(232,17,45,.35)}',
    '.c7i-start:active{transform:scale(.98)}',
    '.c7i-skip{background:transparent;color:rgba(255,255,255,.72);border:none;padding:10px 18px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;text-decoration:underline;text-underline-offset:4px}',
    '@keyframes c7iKen{from{transform:scale(1)}to{transform:scale(1.07)}}',
    '@keyframes c7iLine{from{transform:scaleX(0);opacity:0}to{transform:scaleX(1);opacity:1}}',
    '@keyframes c7iFadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}',
    '@keyframes c7iFade{from{opacity:0}to{opacity:1}}',
    '@keyframes c7iTitle{from{opacity:0;transform:scale(.92) translateY(10px)}to{opacity:1;transform:scale(1) translateY(0)}}',
    '@keyframes c7iDraw{to{stroke-dashoffset:0}}',
    '@keyframes c7iPulseMove{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}',
    '@media (prefers-reduced-motion: reduce){',
    '.c7i-overlay{transition:none}',
    '.c7i-bg-media,.c7i-line,.c7i-season,.c7i-title,.c7i-ecgwrap,.c7i-slogan,.c7i-actions{animation:none!important;opacity:1!important;transform:none!important}',
    '.c7i-ecg-draw{animation:none!important;stroke-dashoffset:0!important}',
    '.c7i-ecg-pulse{animation:none!important;opacity:0!important}',
    '.c7i-start:active{transform:none}',
    '}'
  ].join('\n');

  var active = null; // { overlay, onKey, finished, timer }

  function safeDone(cb) {
    try {
      if (typeof cb === 'function') cb();
    } catch (e) { /* never throw */ }
  }

  function playClick() {
    try {
      if (typeof snd === 'function') snd('click');
      else if (typeof window !== 'undefined' && typeof window.snd === 'function') window.snd('click');
    } catch (e) { /* sound is optional */ }
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.type = 'text/css';
    st.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(st);
  }

  function removeActiveSilently() {
    if (!active) return;
    var a = active;
    active = null;
    try {
      if (a.timer) clearTimeout(a.timer);
    } catch (e) {}
    try {
      document.removeEventListener('keydown', a.onKey, true);
    } catch (e) {}
    try {
      if (a.overlay && a.overlay.parentNode) a.overlay.parentNode.removeChild(a.overlay);
    } catch (e) {}
  }

  function removeStrayOverlay() {
    try {
      var old = document.getElementById(OVERLAY_ID);
      if (old && old.parentNode) old.parentNode.removeChild(old);
    } catch (e) {}
  }

  function play(season, onDone) {
    var doneCalled = false;
    function doneOnce() {
      if (doneCalled) return;
      doneCalled = true;
      safeDone(onDone);
    }

    try {
      // Remove any pre-existing overlay from a previous call.
      removeActiveSilently();
      removeStrayOverlay();

      if (!document || !document.body) { doneOnce(); return; }

      ensureStyle();

      var num = 0;
      var title = '';
      var firstEpId = '';
      try {
        if (season) {
          num = parseInt(season.num, 10) || 0;
          title = season.title != null ? String(season.title) : '';
          if (season.episodes && season.episodes.length && season.episodes[0] && season.episodes[0].id != null) {
            firstEpId = String(season.episodes[0].id);
          }
        }
      } catch (e) { /* fall back to black intro */ }

      var seasonLabel = SEASON_WORDS[num] || (num ? ('الموسم ' + num) : 'الموسم');

      var overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.className = 'c7i-overlay';
      overlay.setAttribute('dir', 'rtl');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      if (title) overlay.setAttribute('aria-label', seasonLabel + ' — ' + title);

      /* ---- backdrop ---- */
      var bg = document.createElement('div');
      bg.className = 'c7i-bg';

      if (num === 2) {
        var video = document.createElement('video');
        video.className = 'c7i-bg-media';
        video.src = 'assets/rain-bg-s2.mp4';
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.setAttribute('muted', '');
        video.setAttribute('loop', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('autoplay', '');
        video.setAttribute('aria-hidden', 'true');
        bg.appendChild(video);
        try {
          var pr = video.play();
          if (pr && typeof pr.catch === 'function') pr.catch(function () {});
        } catch (e) {}
      } else if (firstEpId) {
        var bgDiv = document.createElement('div');
        bgDiv.className = 'c7i-bg-media';
        bgDiv.setAttribute('aria-hidden', 'true');
        bg.appendChild(bgDiv);
        // Load first; on failure the black gradient background alone remains.
        try {
          var probe = new Image();
          probe.onload = function () {
            try { bgDiv.style.backgroundImage = 'url("assets/scenes/' + firstEpId + '.webp")'; } catch (e) {}
          };
          probe.onerror = function () {
            try { bgDiv.style.backgroundImage = 'none'; } catch (e) {}
          };
          probe.src = 'assets/scenes/' + firstEpId + '.webp';
        } catch (e) {}
      }

      var grad = document.createElement('div');
      grad.className = 'c7i-grad';
      bg.appendChild(grad);
      overlay.appendChild(bg);

      /* ---- content ---- */
      var content = document.createElement('div');
      content.className = 'c7i-content';

      var line = document.createElement('div');
      line.className = 'c7i-line';
      content.appendChild(line);

      var seasonEl = document.createElement('p');
      seasonEl.className = 'c7i-season';
      seasonEl.textContent = seasonLabel;
      content.appendChild(seasonEl);

      var titleEl = document.createElement('h1');
      titleEl.className = 'c7i-title';
      titleEl.textContent = title;
      content.appendChild(titleEl);

      var ecgWrap = document.createElement('div');
      ecgWrap.className = 'c7i-ecgwrap';
      ecgWrap.setAttribute('aria-hidden', 'true');
      ecgWrap.innerHTML =
        '<svg class="c7i-ecg" viewBox="0 0 300 32" preserveAspectRatio="none" focusable="false">' +
        '<path class="c7i-ecg-base" pathLength="100" d="' + ECG_PATH + '"></path>' +
        '<path class="c7i-ecg-draw" pathLength="100" d="' + ECG_PATH + '"></path>' +
        '<path class="c7i-ecg-pulse" pathLength="100" d="' + ECG_PATH + '"></path>' +
        '</svg>';
      content.appendChild(ecgWrap);

      var sloganEl = document.createElement('p');
      sloganEl.className = 'c7i-slogan';
      sloganEl.textContent = SLOGAN;
      content.appendChild(sloganEl);

      var actions = document.createElement('div');
      actions.className = 'c7i-actions';

      var state = { finished: false, timer: null, onKey: null };

      function finish() {
        if (state.finished) return;
        state.finished = true;
        playClick();
        try {
          document.removeEventListener('keydown', state.onKey, true);
        } catch (e) {}
        try {
          overlay.classList.add('c7i-out');
        } catch (e) {}
        state.timer = setTimeout(function () {
          try {
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
          } catch (e) {}
          if (active && active.overlay === overlay) active = null;
          doneOnce();
        }, 320);
      }
      state.finish = finish;

      var startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'c7i-start';
      startBtn.textContent = 'ابدأ الموسم';
      startBtn.disabled = false; // enabled from the beginning — no forced wait
      startBtn.addEventListener('click', finish);

      var skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'c7i-skip';
      skipBtn.textContent = 'تخطي';
      skipBtn.addEventListener('click', finish);

      actions.appendChild(startBtn);
      actions.appendChild(skipBtn);
      content.appendChild(actions);
      overlay.appendChild(content);

      var accent = document.createElement('div');
      accent.className = 'c7i-accent';
      overlay.appendChild(accent);

      state.onKey = function (ev) {
        try {
          if (ev && (ev.key === 'Escape' || ev.key === 'Esc' || ev.keyCode === 27)) {
            if (typeof ev.preventDefault === 'function') ev.preventDefault();
            finish();
          }
        } catch (e) {}
      };
      document.addEventListener('keydown', state.onKey, true);

      active = {
        overlay: overlay,
        onKey: state.onKey,
        finish: finish,
        get timer() { return state.timer; }
      };

      document.body.appendChild(overlay);

      try {
        startBtn.focus({ preventScroll: true });
      } catch (e) {
        try { startBtn.focus(); } catch (e2) {}
      }
    } catch (err) {
      // On any failure the game must proceed immediately.
      removeActiveSilently();
      removeStrayOverlay();
      doneOnce();
    }
  }

  try {
    window.C7Intro = { play: play };
  } catch (e) { /* nothing else to do */ }
})();
