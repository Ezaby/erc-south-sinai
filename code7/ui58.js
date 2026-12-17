/* CODE 7 v58 — unified game design system.
   Mohamed: «عايزها كلها نفس النظام ده زي الألعاب العالمية» — every section
   wears the camp-leader interface system: gold resource cards on top, side
   indicators, circular bottom toolbar, full-screen painted scenes, event
   alerts, gold frames. Visual layer only: no logic, auth, registration,
   voice, or content changes. Haneen's face/voice untouched; her full
   greeting stays inside her account. Each volunteer's face/voice stays
   the face of their section. */
(function () {
  'use strict';
  var css = [
    /* ================= design tokens (camp-leader system) ================= */
    ':root{--gold:#d9a441;--gold-hi:#ffd76a;--gold-line:#d8ad55;--gold-deep:#6e4c12;--brown:#2e2108;--brown-2:#4a3012;--parch:#f7e7bd;--parch-2:#f3dfae;--ink-dark:#34220c;--cream:#ffe9b0}',
    /* painted world behind every screen */
    'body{background:#140d05}',
    'body::before{content:"";position:fixed;inset:0;z-index:-2;background:url("assets/hero-opening.webp") center 20%/cover no-repeat;opacity:.5}',
    'body::after{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(16,10,4,.72),rgba(11,8,5,.88) 45%,rgba(10,7,4,.97))}',
    '.screen{position:relative}',
    /* gold inset frame on ordinary screens (camp/coop keep their own stage) */
    '.screen:not(#scr-camp):not(#scr-campcoop):not(#scr-auth)::before{content:"";position:fixed;inset:7px;border:1.5px solid rgba(216,173,85,.38);border-radius:22px;pointer-events:none;z-index:60;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}',
    /* ================= top bar: camp header ================= */
    '.topbar{background:linear-gradient(180deg,rgba(26,17,7,.97),rgba(16,11,5,.97));border-bottom:2.5px solid var(--gold-line);box-shadow:0 10px 26px rgba(0,0,0,.55)}',
    '.topbar .brand{color:var(--cream);text-shadow:0 2px 8px rgba(0,0,0,.7)}',
    '.topbar .brand img{box-shadow:0 0 0 2px var(--gold-line),0 0 0 4px rgba(232,17,45,.55),0 6px 14px rgba(0,0,0,.55)}',
    '.icon-btn{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--gold-line);border-bottom:3.5px solid var(--gold-deep);background:linear-gradient(180deg,#5a3d16,#2e2108);color:var(--cream);box-shadow:0 5px 13px rgba(0,0,0,.45)}',
    '.icon-btn:active{transform:translateY(2px);border-bottom-width:1.5px}',
    '.icon-btn.glass8{background:linear-gradient(180deg,#5a3d16,#2e2108);border-color:var(--gold-line);color:var(--cream)}',
    /* ================= resource cards (stat pills) ================= */
    '.stat{background:linear-gradient(180deg,rgba(74,48,18,.96),rgba(43,28,10,.96));border:1.5px solid var(--gold-line);border-bottom:3px solid var(--gold-deep);border-radius:13px;color:var(--cream);box-shadow:0 4px 12px rgba(0,0,0,.4)}',
    '.stat .si{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff2bd,#c99635);border:1px solid var(--cream);font-size:12px}',
    '.stat{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px}.stat b{color:#fff;font-size:17px;line-height:1.2}.stat .lbl{color:#e8d9b0;font-size:11px}',
    '.rank-chip,.jr-chip,.cc-chip,.coop-chip,.av-chip,.feat-chip,.tr-chip,.commit-chip,.order-chip,.badge{background:linear-gradient(180deg,rgba(74,48,18,.95),rgba(43,28,10,.95))!important;border:1px solid var(--gold-line)!important;color:var(--cream)!important;box-shadow:0 4px 10px rgba(0,0,0,.4)}',
    /* ================= panels & cards: dark gold-framed ================= */
    '.card,.jr-card,.jr-prof,.cc-glass,.review-card,.know-card,.discuss-card,.diff-card{background:linear-gradient(180deg,rgba(43,29,12,.96),rgba(26,18,8,.97));border:1.5px solid var(--gold-line);border-bottom:4px solid var(--gold-deep);border-radius:20px;color:#f5ead2;box-shadow:0 18px 38px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,233,176,.14)}',
    '.card h3{color:var(--cream)}',
    '.card h3::before{background:linear-gradient(180deg,var(--gold-hi),#a87416);box-shadow:0 0 12px rgba(255,215,106,.55)}',
    '.panel-head,.sec-title{color:var(--cream);text-shadow:0 2px 10px rgba(0,0,0,.8)}',
    '.sec-title::before{background:linear-gradient(180deg,var(--gold-hi),#a87416)!important;box-shadow:0 0 14px rgba(255,215,106,.6)!important}',
    '.menu-grid>button{background:linear-gradient(180deg,rgba(74,48,18,.92),rgba(43,28,10,.95));border:1.5px solid var(--gold-line);border-bottom:4px solid var(--gold-deep);border-radius:18px;color:#f5ead2;box-shadow:0 12px 26px rgba(0,0,0,.5)}',
    '.menu-grid>button:active{transform:translateY(3px);border-bottom-width:1.5px}',
    '.menu-grid .mi{width:46px;height:46px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);border:2px solid #e7c36d;border-bottom:4px solid var(--gold-deep);font-size:21px;flex:none}',
    '.menu-grid small{color:#e8d9b0}',
    /* ================= buttons: game depth ================= */
    '.btn{border-radius:16px;border:1.5px solid var(--gold-hi);border-bottom:5px solid #650716;background:linear-gradient(180deg,#f21c35,#a50d21);color:#fff;font-weight:900;box-shadow:0 8px 18px rgba(165,13,33,.35),inset 0 1px 0 rgba(255,255,255,.3);transition:transform .07s ease,border-bottom-width .07s ease}',
    '.btn:active{transform:translateY(3px);border-bottom-width:2px}',
    '.btn-dark{background:linear-gradient(180deg,#5a3d16,#2e2108);border-color:var(--gold-line);border-bottom-color:#160e05;color:var(--cream)}',
    '.btn-ghost{background:linear-gradient(180deg,#fffaf0,#f0d9a2);border-color:#a8843a;border-bottom-color:#7a5a1e;color:var(--ink-dark)}',
    '.btn-gold{background:linear-gradient(180deg,#e8b84b,#a87416);border-color:var(--gold-hi);border-bottom-color:#5e4212;color:var(--ink-dark)}',
    /* ================= choices: parchment options, always separated ================= */
    '.opt,.duo-opt{display:block;width:100%;text-align:right;margin-top:10px;padding:14px;border-radius:15px;background:linear-gradient(180deg,#fffaf0,#f0d9a2)!important;border:1.5px solid #a8843a!important;border-bottom:5px solid #7a5a1e!important;color:var(--ink-dark)!important;font-weight:900;line-height:1.6;box-shadow:0 8px 18px rgba(0,0,0,.4)}',
    '.opt:active,.duo-opt:active{transform:translateY(3px);border-bottom-width:2px!important}',
    '.opt.sel,.opt.on,.duo-opt.sel{border-color:#e8112d!important;background:linear-gradient(180deg,#fff,#ffd9a8)!important;box-shadow:0 0 0 3px rgba(232,17,45,.22),0 8px 18px rgba(0,0,0,.4)}',
    '.diff-row button,.tabs button{background:linear-gradient(180deg,rgba(74,48,18,.92),rgba(43,28,10,.95));border:1.5px solid var(--gold-line);border-bottom:4px solid var(--gold-deep);border-radius:14px;color:var(--cream);font-weight:900}',
    '.diff-row button.on,.tabs button.on{background:linear-gradient(180deg,#f21c35,#a50d21);border-color:var(--gold-hi);border-bottom-color:#650716;color:#fff}',
    '.diff-row button small{color:#e8d9b0}.diff-row button.on small{color:#ffd9de}',
    /* ================= tiles: gold-framed painted cards ================= */
    '.feat,.tr-tile,.season-banner{border:1.5px solid var(--gold-line)!important;border-bottom:5px solid var(--gold-deep)!important;border-radius:24px;box-shadow:0 18px 38px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,233,176,.18)}',
    '.feat:active,.tr-tile:active{transform:translateY(4px);border-bottom-width:2px!important}',
    '.tr-play{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 25%,#ff6072,#b30d25 72%);border:2px solid var(--gold-hi);border-bottom:4px solid #650716;color:#fff;box-shadow:0 7px 16px rgba(0,0,0,.5)}',
    '.tr-hero{border:1.5px solid var(--gold-line);border-bottom:5px solid var(--gold-deep);border-radius:24px;box-shadow:0 18px 38px rgba(0,0,0,.55)}',
    /* ================= indicators & progress: side-meter system ================= */
    '.meters,.jr-bar,.rp-track,.cc-bar,.coop-barwrap,.v-bar,.timer-wrap,.sh-bar,.mg-timer{background:#160e05!important;border:1px solid var(--gold-deep);border-radius:99px;overflow:hidden}',
    '.rp-fill,.jr-bar i,.cc-bar i,.coop-bar,.timer-fill,#vitalsFill{background:repeating-linear-gradient(45deg,#e8b84b 0 12px,#c99635 12px 24px)!important}',
    '.meter .fill,.meter i{background:linear-gradient(90deg,#e8b84b,#ffd76a)}',
    '.vitals{background:rgba(35,23,10,.88);border:1.5px solid rgba(216,173,85,.85);border-radius:16px;color:var(--cream);backdrop-filter:blur(4px)}',
    /* ================= speech bubbles: volunteer stage ================= */
    '.bubble,.duo-bubble{background:linear-gradient(180deg,rgba(43,29,12,.95),rgba(26,18,8,.97));border:1.5px solid var(--gold-line);border-bottom:4px solid var(--gold-deep);color:#f5ead2;box-shadow:0 16px 34px rgba(0,0,0,.55)}',
    '.bubble .who{color:var(--gold-hi)}',
    '.haneen-fig span{background:linear-gradient(180deg,#ff3548,#c40e26);border:1px solid var(--gold-hi);border-top:none}',
    '.haneen-row img,.haneen-fig img,.haneen-fig video{border-color:var(--gold-line)!important;box-shadow:0 14px 30px rgba(0,0,0,.55)}',
    /* ================= inputs ================= */
    '.field label{color:#e8d9b0}',
    '.field input,.cc-searchrow input,.av-wrap input[type=text]{background:linear-gradient(180deg,#fffaf0,#f7e7bd);border:1.5px solid #a8843a;border-bottom:3.5px solid #7a5a1e;border-radius:13px;color:var(--ink-dark);font-weight:700}',
    '.field input:focus{border-color:#e8112d;box-shadow:0 0 0 3px rgba(232,17,45,.2)}',
    '.consent{background:rgba(35,23,10,.85);border:1.5px dashed var(--gold-line);color:#e8d9b0;border-radius:14px}',
    '.linkish{color:var(--gold-hi)}',
    /* ================= bottom toolbar: circular game tools ================= */
    '#tabbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));z-index:70;display:flex;align-items:flex-end;gap:8px;padding:7px 10px;background:rgba(35,23,10,.82);border:1.5px solid rgba(216,173,85,.8);border-radius:99px;backdrop-filter:blur(8px);box-shadow:0 14px 32px rgba(0,0,0,.6);width:auto;max-width:96vw}',
    '#tabbar button{width:56px;height:56px;border-radius:50%;border:2px solid #e7c36d;border-bottom:5px solid var(--gold-deep);background:radial-gradient(circle at 35% 25%,#8a6424,#3a2810 72%);color:#fff;font-weight:900;box-shadow:0 7px 16px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0}',
    '#tabbar button .ti{font-size:20px;line-height:1.05}#tabbar button .tl{font-size:9.5px;line-height:1.15;color:var(--cream)}',
    '#tabbar button.on{width:66px;height:66px;background:radial-gradient(circle at 35% 25%,#ff6072,#b30d25 72%);border-color:var(--gold-hi);border-bottom-color:#650716}',
    '#tabbar button:active{transform:translateY(3px);border-bottom-width:2px}',
    '#scr-home{padding-bottom:104px}',
    /* ================= event alerts & toasts ================= */
    '[class*=toast],.jr-toast,.pf-toast{background:rgba(35,23,10,.95)!important;border:1.5px solid var(--gold-hi)!important;color:var(--cream)!important;border-radius:99px!important;box-shadow:0 12px 28px rgba(0,0,0,.55)!important;font-weight:900}',
    '.feedback,.fs-feedback,.fail-box,.fs-fail-box{background:linear-gradient(180deg,#fff7df,#f3dfae);border:2px solid #8a6424;border-bottom:5px solid #5e4212;border-radius:20px;color:var(--ink-dark);box-shadow:0 20px 44px rgba(0,0,0,.55)}',
    /* ================= leaderboard / profile / journey ================= */
    '.lb-row{background:linear-gradient(180deg,rgba(74,48,18,.85),rgba(43,28,10,.92));border:1px solid var(--gold-line);border-bottom:3px solid var(--gold-deep);border-radius:14px;color:#f5ead2}',
    '.podium .pod{background:linear-gradient(180deg,rgba(74,48,18,.95),rgba(43,28,10,.97));border:1.5px solid var(--gold-line);border-bottom:5px solid var(--gold-deep);color:var(--cream)}',
    '.jr-map,.cc-map{border:2px solid #8a6424;border-radius:20px;box-shadow:0 18px 38px rgba(0,0,0,.55),inset 0 0 45px rgba(90,60,20,.3)}',
    '.jr-st,.jr-badge,.pf-badge{border:1.5px solid var(--gold-line);box-shadow:0 6px 14px rgba(0,0,0,.45)}',
    '.stars-big{color:#e8a91c;text-shadow:0 3px 0 #8a6424,0 0 24px rgba(232,184,75,.75)}',
    '.footer-note{color:#cbb27c}',
    '#voiceSkip{border:1.5px solid var(--gold-hi);border-bottom:4px solid #650716;background:linear-gradient(180deg,#f21c35,#a50d21);border-radius:99px;color:#fff;font-weight:900;box-shadow:0 10px 24px rgba(0,0,0,.5)}',
    '::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#c99635,#8a6424);border-radius:99px}::-webkit-scrollbar-track{background:rgba(22,14,5,.6)}',
    '@media (prefers-reduced-motion: reduce){.btn,.feat,.tr-tile,#tabbar button{transition:none}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'ui58-style';
  style.textContent = css;
  document.head.appendChild(style);
})();
