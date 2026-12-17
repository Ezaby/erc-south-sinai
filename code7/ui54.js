/* CODE 7 v54 — opening & home interface upgrade.
   Visual layer only: no game logic, auth, registration, or voice changes.
   Haneen's face/voice untouched; her full greeting stays inside her account. */
(function () {
  'use strict';
  var css = [
    /* ---------- opening (auth) : full-bleed painted South Sinai stage ---------- */
    '#scr-auth{position:relative;isolation:isolate;overflow:hidden}',
    '#scr-auth::before{content:"";position:absolute;inset:-6% -4%;z-index:-2;background:url("assets/hero-opening.webp") center 18%/cover no-repeat;animation:ui54Pan 26s ease-in-out infinite alternate}',
    '#scr-auth::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(7,5,10,.34) 0%,rgba(7,5,10,.08) 30%,rgba(9,5,9,.55) 62%,rgba(11,11,13,.97) 100%),radial-gradient(90% 46% at 50% 0%,rgba(232,17,45,.30),rgba(232,17,45,0) 62%)}',
    '@keyframes ui54Pan{from{transform:scale(1.02) translateY(0)}to{transform:scale(1.10) translateY(-1.6%)}}',
    '#scr-auth .hero{background:none;border-bottom:none;box-shadow:none;padding:26px 16px 6px}',
    '#scr-auth .hero img.logo{width:104px;height:104px;box-shadow:0 0 0 3px rgba(255,90,105,.9),0 0 0 7px rgba(217,164,65,.35),0 0 54px rgba(232,17,45,.65),0 18px 38px rgba(0,0,0,.65);animation:ui54Float 5s ease-in-out infinite}',
    '@keyframes ui54Float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}',
    '.ui54-title{font-size:44px;font-weight:800;letter-spacing:3px;line-height:1.15;margin:10px 0 0;background:linear-gradient(180deg,#fff 18%,#ffd9de 45%,#ff2b3f 78%,#a50d21);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 18px 34px rgba(0,0,0,.35);filter:drop-shadow(0 3px 10px rgba(0,0,0,.75))}',
    '.ui54-title .seven{background:linear-gradient(180deg,#fff3cf,#e8b84b 60%,#9a6b14);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '#scr-auth .hero .slogan{font-size:21px;color:#fff;text-shadow:0 2px 16px rgba(0,0,0,.95),0 0 26px rgba(232,17,45,.5)}',
    '#scr-auth .hero .sub{color:#ffe3c2;text-shadow:0 1px 10px #000}',
    '.ui54-chips{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-top:12px}',
    '.ui54-chips span{font-size:12px;font-weight:800;color:#fff;background:rgba(12,10,16,.55);border:1px solid rgba(255,205,120,.5);border-radius:99px;padding:5px 12px;backdrop-filter:blur(6px);box-shadow:0 6px 16px rgba(0,0,0,.4)}',
    /* Haneen stage */
    '#scr-auth .haneen-row{margin-top:16px;padding:16px;background:linear-gradient(165deg,rgba(43,16,24,.82),rgba(14,12,18,.88) 68%);border:1px solid rgba(255,120,135,.45);border-radius:26px;box-shadow:0 24px 50px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14);backdrop-filter:blur(10px) saturate(1.25)}',
    '#scr-auth .haneen-row .haneen-fig{width:158px;filter:drop-shadow(0 16px 26px rgba(0,0,0,.6))}',
    '#scr-auth .haneen-row .haneen-fig img,#scr-auth .haneen-row .haneen-fig video{width:158px;height:210px;border:2px solid rgba(255,150,160,.75);border-radius:20px 20px 0 0}',
    '#scr-auth .haneen-fig span{background:linear-gradient(180deg,#ff3548,#c40e26);font-size:13.5px;padding:7px 2px;border-radius:0 0 20px 20px;box-shadow:0 10px 22px rgba(232,17,45,.45)}',
    '#scr-auth .bubble{background:transparent;border:none;box-shadow:none}',
    '#scr-auth .bubble .txt{font-size:18px;line-height:2;text-shadow:0 1px 8px rgba(0,0,0,.6)}',
    '.ui54-live{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;color:#ffd9de;background:rgba(232,17,45,.25);border:1px solid rgba(255,120,135,.55);border-radius:99px;padding:3px 11px;margin-bottom:8px}',
    '.ui54-live i{width:8px;height:8px;border-radius:50%;background:#ff2b3f;box-shadow:0 0 0 0 rgba(255,43,63,.7);animation:ui54Pulse 1.8s ease-out infinite}',
    '@keyframes ui54Pulse{70%{box-shadow:0 0 0 9px rgba(255,43,63,0)}100%{box-shadow:0 0 0 0 rgba(255,43,63,0)}}',
    /* game-depth buttons */
    '#scr-auth .btn{border-radius:18px;box-shadow:0 7px 0 rgba(0,0,0,.45),0 18px 34px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .07s ease,box-shadow .07s ease}',
    '#scr-auth .btn:active{transform:translateY(5px);box-shadow:0 2px 0 rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.4)}',
    '#btnStartIntro{position:relative;overflow:hidden;background:linear-gradient(180deg,#ff4658,#e8112d 55%,#9d0b20)}',
    '#btnStartIntro::after{content:"";position:absolute;top:0;bottom:0;width:42%;inset-inline-start:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-18deg);animation:ctaShine 3.2s ease-in-out infinite}',
    '#scr-auth .card{background:linear-gradient(200deg,rgba(34,18,26,.94),rgba(16,15,20,.96) 70%);border:1px solid rgba(255,120,135,.35);backdrop-filter:blur(8px)}',
    '.ui54-sparks{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}',
    '.ui54-sparks i{position:absolute;bottom:-12px;border-radius:50%;background:radial-gradient(circle,#ffe9b0,rgba(255,180,80,0) 70%);animation:ui54Rise linear infinite;opacity:0}',
    '@keyframes ui54Rise{0%{transform:translateY(0) translateX(0);opacity:0}12%{opacity:.9}100%{transform:translateY(-92dvh) translateX(26px);opacity:0}}',
    /* ---------- home : same painted world, commercial tiles ---------- */
    '.hero8{border-bottom:2px solid rgba(255,90,105,.8);box-shadow:0 24px 48px rgba(0,0,0,.6)}',
    '.hero8-art{opacity:.92;animation:ui54Pan 30s ease-in-out infinite alternate}',
    '.hero8-shade{background:linear-gradient(180deg,rgba(7,7,10,.30) 0%,rgba(7,7,10,.05) 32%,rgba(9,5,8,.72) 72%,rgba(11,11,13,.97) 100%),radial-gradient(90% 60% at 85% 0%,rgba(232,17,45,.30),rgba(232,17,45,0) 60%)}',
    '.brand8{font-size:20px;letter-spacing:2px}',
    '.stat{background:rgba(12,11,17,.62);border:1px solid rgba(255,205,120,.35);backdrop-filter:blur(8px);box-shadow:0 10px 22px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.14)}',
    '#homeBubble .haneen-row{background:linear-gradient(165deg,rgba(46,17,26,.95),rgba(15,13,19,.97) 68%);border:1px solid rgba(255,120,135,.5);box-shadow:0 24px 48px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.12)}',
    '#homeBubble .haneen-row img{width:132px;height:176px;border:2px solid rgba(255,150,160,.7)}',
    '.sec-title{font-size:19px}',
    '.sec-title::before{width:5px;height:22px;background:linear-gradient(180deg,#ff4658,#a50d21);box-shadow:0 0 14px rgba(232,17,45,.7)}',
    '.feat{min-height:128px;border-radius:26px;border:1px solid rgba(255,205,120,.32);box-shadow:0 18px 36px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.16);transition:transform .08s ease,box-shadow .08s ease}',
    '.feat:active{transform:translateY(4px) scale(.995);box-shadow:0 6px 16px rgba(0,0,0,.5)}',
    '.feat-art{transition:transform .5s ease}',
    '.feat:active .feat-art{transform:scale(1.06)}',
    '.feat::after{content:"";position:absolute;top:0;bottom:0;width:38%;inset-inline-start:-55%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.16),transparent);transform:skewX(-18deg);animation:ctaShine 5.5s ease-in-out infinite;pointer-events:none}',
    '.feat-chip{background:rgba(12,10,16,.68);border:1px solid rgba(255,205,120,.55);backdrop-filter:blur(6px)}',
    '.season-banner{border-radius:26px;border:1px solid rgba(255,205,120,.32);box-shadow:0 18px 36px rgba(0,0,0,.5)}',
    '@media (prefers-reduced-motion: reduce){#scr-auth::before,.hero8-art,#scr-auth .hero img.logo,.ui54-sparks i{animation:none !important}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'ui54-style';
  style.textContent = css;
  document.head.appendChild(style);

  function enhance() {
    var auth = document.getElementById('scr-auth');
    if (auth && !auth.querySelector('.ui54-title')) {
      var hero = auth.querySelector('.hero');
      var logo = hero && hero.querySelector('img.logo');
      if (hero && logo) {
        var title = document.createElement('div');
        title.className = 'ui54-title';
        title.innerHTML = 'CODE <span class="seven">7</span>';
        logo.insertAdjacentElement('afterend', title);
        var chips = document.createElement('div');
        chips.className = 'ui54-chips';
        chips.innerHTML = '<span>⛺ قائد مخيم</span><span>🗺️ رحلة جنوب سيناء</span><span>🧪 مختبر مهارات</span><span>🎬 مواسم حقيقية</span>';
        hero.appendChild(chips);
      }
      var bubble = auth.querySelector('.haneen-row .bubble');
      if (bubble && !bubble.querySelector('.ui54-live')) {
        var live = document.createElement('span');
        live.className = 'ui54-live';
        live.innerHTML = '<i></i> قائدة المهمة تستقبلك';
        bubble.insertBefore(live, bubble.firstChild);
      }
      var sparks = document.createElement('div');
      sparks.className = 'ui54-sparks';
      for (var i = 0; i < 26; i++) {
        var s = document.createElement('i');
        var size = 4 + Math.random() * 9;
        s.style.width = size + 'px'; s.style.height = size + 'px';
        s.style.insetInlineStart = (Math.random() * 100) + '%';
        s.style.animationDuration = (7 + Math.random() * 9) + 's';
        s.style.animationDelay = (-Math.random() * 12) + 's';
        sparks.appendChild(s);
      }
      auth.appendChild(sparks);
    }
    var art = document.getElementById('heroArt');
    if (art && art.getAttribute('src') !== 'assets/hero-opening.webp') {
      art.src = 'assets/hero-opening.webp';
      art.style.objectPosition = 'center 22%';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance);
  else enhance();
})();
