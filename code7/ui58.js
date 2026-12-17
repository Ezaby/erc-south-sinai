/* CODE 7 v58/v59 — unified game design system + v59 surface fixes
   (home stats/avatar, seasons/journey emptiness, drawn SVG icons,
   camp-map tile removal).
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
    /* ================= v59 surface fixes ================= */
    /* home: avatar must not eat the screen; name/rank never clipped */
    '.medallion-wrap,.ring8{width:72px!important;height:72px!important;flex:none}',
    '.medallion{font-size:26px!important;overflow:hidden}',
    '.medallion img{width:100%;height:100%;object-fit:cover;display:block}',
    '.hero8-player{gap:12px;align-items:center}',
    '.pc-id{min-width:0;flex:1}.pc-id .nm{font-size:20px;line-height:1.35;overflow-wrap:anywhere;white-space:normal}',
    '.pc-id .meta{white-space:normal;line-height:1.6}.rank-chip{white-space:normal;line-height:1.6;display:inline-block}',
    /* home stats: real, readable numbers (app.js renders western digits
       here so 0 is 0, not an Arabic-Indic dot) */
    '.stat{min-width:0}.stat b{font-size:20px;min-height:24px;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}',
    '.stat .lbl{white-space:nowrap}',
    /* nothing clipped under the floating bottom bar */
    '#scr-home,.screen{padding-bottom:calc(122px + env(safe-area-inset-bottom))}',
    '#scr-camp,#scr-campcoop{padding-bottom:0}',
    '.footer-note{margin-bottom:8px;line-height:1.9}',
    '#tabbar{max-width:calc(100vw - 14px)}',
    '#tabbar button{width:min(56px,15.5vw);height:min(56px,15.5vw);flex:none}',
    '#tabbar button.on{width:min(66px,17.5vw);height:min(66px,17.5vw)}',
    /* seasons: content from first glance, no dark void */
    '#panel-seasons .diff-card{padding:12px 14px;margin-top:10px}',
    '#panel-seasons .season-banner{margin-top:14px;min-height:104px}',
    '#panel-seasons #journey:empty::after{content:"المواسم بتتجهز… لو فضلت فاضية ارجع للرئيسية وادخل تاني";display:block;margin-top:14px;padding:20px 16px;text-align:center;font-weight:800;line-height:1.9;color:#f5ead2;background:linear-gradient(180deg,rgba(43,29,12,.96),rgba(26,18,8,.97));border:1.5px solid var(--gold-line);border-radius:20px}',
    '.jcard{min-width:0}.jcard .t{min-width:0}.jcard .t b{overflow-wrap:anywhere}',
    '.sb-title{overflow-wrap:anywhere}.sb-meta{line-height:1.7}',
    /* journey screen content always visible */
    '#scr-journey #journeyBody{width:100%}',
    /* drawn icons everywhere on main surfaces */
    '.v59-ic{display:inline-flex;vertical-align:-3px;line-height:0;color:var(--gold-hi)}',
    '.v59-ic svg{width:19px;height:19px}',
    '#tabbar .ti .v59-ic svg{width:23px;height:23px}#tabbar button.on .v59-ic{color:#fff}',
    '.stat .si .v59-ic svg{width:16px;height:16px}.stat .si{color:#7a5a1e}',
    '.feat-title .v59-ic svg,.tr-tile .ttl .v59-ic svg{width:20px;height:20px}',
    '.menu-grid .mi .v59-ic svg{width:23px;height:23px}',
    '#btnMute .v59-ic svg{width:21px;height:21px}.diff-row .v59-ic svg{width:17px;height:17px}',
    '.feat-title,.feat-hook{overflow-wrap:anywhere}',
    '.diff-row button::before{content:none!important}',
    '@media (prefers-reduced-motion: reduce){.btn,.feat,.tr-tile,#tabbar button{transition:none}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'ui58-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ================= v59 drawn icons (no emoji on main surfaces) =================
     Replaces emoji glyphs in the bottom bar, home stats, feature/training
     tiles, profile menu and mute/difficulty buttons with inline SVG.
     Idempotent + re-run on an interval for tiles other modules inject.
     Text and click handlers are untouched. */
  var P59 = {
    home: 'M4 11 L12 4 l8 7 M6.5 9.5 V20 h11 V9.5 M10 20 v-5 h4 v5',
    clapper: 'M3.5 9.5 h17 V20 h-17 Z M3.5 9.5 L5 4 h15.5 L19 9.5 M8 4.2 L10 9.5 M13 4.2 L15 9.5',
    target: 'M12 21 a9 9 0 1 0 0-18 9 9 0 0 0 0 18 Z M12 16.5 a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9 Z M12 12.8 a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6 Z',
    trophy: 'M7 4 h10 v5 a5 5 0 0 1-10 0 Z M7 5.5 H4 a3.5 3.5 0 0 0 3.6 5 M17 5.5 h3 a3.5 3.5 0 0 1-3.6 5 M12 14 v3.5 M8.5 20.5 h7 M10 17.5 h4 l.6 3 H9.4 Z',
    user: 'M12 11.5 a4 4 0 1 0 0-8 4 4 0 0 0 0 8 Z M4.5 20.5 c1-3.8 3.9-5.7 7.5-5.7 s6.5 1.9 7.5 5.7',
    star: 'M12 3.5 l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8 Z',
    flame: 'M12 3 c1 3.2 5.5 5.6 5.5 10 a5.5 5.5 0 0 1-11 0 c0-2 1-3.6 2.2-5 .3 1.2 1 2 2 2.4 C10.4 8 10.8 5.4 12 3 Z',
    map: 'M9 4 L3 6 v14 l6-2 6 2 6-2 V4 l-6 2 Z M9 4 v14 M15 6 v14',
    calendar: 'M4 6 h16 v14 H4 Z M4 10.5 h16 M8 3.5 V7 M16 3.5 V7',
    satellite: 'M13 7 a6.5 6.5 0 0 1 6 6.5 M13.5 3.5 a10 10 0 0 1 7 7 M5 19 L15.5 8.5 M9.5 5.5 l4 4-2.5 2.5-4-4 Z M14.5 10.5 l4 4-2.5 2.5-4-4 Z',
    hand: 'M7 11.5 V6 a1.6 1.6 0 0 1 3.2 0 V5 a1.6 1.6 0 0 1 3.2 0 v1 a1.6 1.6 0 0 1 3.2 0 v6.5 c0 4.5-2.6 8-6.6 8 S4 17.8 3.2 14 L2 9.6 C1.8 8.4 3.4 7.8 4.2 8.8 L7 12',
    tent: 'M12 4 L22 20 H2 Z M12 12 L16.5 20 H7.5 Z',
    flask: 'M10 3 h4 M10.8 3 v5.2 L5.6 18 a2.2 2.2 0 0 0 2 3.2 h8.8 a2.2 2.2 0 0 0 2-3.2 L13.2 8.2 V3 M7.8 14.5 h8.4',
    bolt: 'M13 2.5 L5 13.5 h5 L9.5 21.5 L19 10 h-5.5 Z',
    gamepad: 'M7 8 h10 a5 5 0 0 1 5 5 c0 2.4-1.7 4-3.6 4-1.3 0-2.2-.7-3-1.6 H8.6 C7.8 16.3 6.9 17 5.6 17 3.7 17 2 15.4 2 13 a5 5 0 0 1 5-5 Z M7.5 11 v4 M5.5 13 h4 M16 11.2 v.4 M18.2 13.4 v.4',
    book: 'M5 4 h13 a1.5 1.5 0 0 1 1.5 1.5 V20 H6.5 A1.5 1.5 0 0 1 5 18.5 Z M5 16.5 A1.5 1.5 0 0 1 6.5 15 H19.5',
    compass: 'M12 21 a9 9 0 1 0 0-18 9 9 0 0 0 0 18 Z M15.5 8.5 L13.4 13.4 8.5 15.5 l2.1-4.9 Z',
    card: 'M4 5.5 h16 V19 H4 Z M4 10 h16 M7 15.5 h4',
    door: 'M6 21 V4 a1.5 1.5 0 0 1 1.5-1.5 h8 A1.5 1.5 0 0 1 17 4 v17 M3.5 21 h17 M14 12.5 v.4',
    speaker: 'M4 10 v4 h3.5 L12 18.5 v-13 L7.5 10 Z M15.5 9.5 a4 4 0 0 1 0 5 M18 7 a7.5 7.5 0 0 1 0 10',
    mute: 'M4 10 v4 h3.5 L12 18.5 v-13 L7.5 10 Z M16 10 l5 5 M21 10 l-5 5',
    moon: 'M20 14.5 A8.5 8.5 0 1 1 9.5 4 a7 7 0 0 0 10.5 10.5 Z',
    gauge: 'M4.5 19 a9 9 0 1 1 15 0 M12 15 L15.5 9.5 M12 15.8 a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8 Z',
    clock: 'M12 21 a9 9 0 1 0 0-18 9 9 0 0 0 0 18 Z M12 7 v5 l3.5 2',
    refresh: 'M20 12 a8 8 0 1 1-2.3-5.6 M20 3.5 V8 h-4.5'
  };
  function ic59(name) {
    return '<span class="v59-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + (P59[name] || P59.map) + '"/></svg></span>';
  }
  var EMOJI_LEAD = /^[\s\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]+/u;
  function stripLead(el, iconName) {
    if (!el || el.dataset.v59ic) return;
    var first = el.firstChild;
    if (first && first.nodeType === 3) {
      var t = first.textContent.replace(EMOJI_LEAD, '');
      if (t !== first.textContent || iconName) {
        first.textContent = t;
        if (iconName) el.insertAdjacentHTML('afterbegin', ic59(iconName) + ' ');
        el.dataset.v59ic = '1';
      }
    } else if (iconName && !el.querySelector('.v59-ic')) {
      el.insertAdjacentHTML('afterbegin', ic59(iconName) + ' ');
      el.dataset.v59ic = '1';
    }
  }
  function iconify() {
    try {
      /* camp-map menu tile is gone for good (opened from camp leader) */
      var stale = document.getElementById('btnCampCoop');
      if (stale) stale.remove();
      var tabIcons = { home: 'home', seasons: 'clapper', training: 'target', board: 'trophy', profile: 'user' };
      document.querySelectorAll('#tabbar [data-tab]').forEach(function (b) {
        var ti = b.querySelector('.ti');
        if (ti && !ti.dataset.v59ic) { ti.innerHTML = ic59(tabIcons[b.dataset.tab] || 'map'); ti.dataset.v59ic = '1'; }
      });
      var statIcons = { pcPoints: 'target', pcStars: 'star', pcStreak: 'flame' };
      Object.keys(statIcons).forEach(function (id) {
        var v = document.getElementById(id);
        var si = v && v.parentNode && v.parentNode.querySelector('.si');
        if (si && !si.dataset.v59ic) { si.innerHTML = ic59(statIcons[id]); si.dataset.v59ic = '1'; }
      });
      var tileIcons = { btnShift: 'map', btnWeekly: 'calendar', btnOps: 'satellite', btnCoop: 'hand',
                        btnCamp: 'tent', btnAvatar: 'user', btnSim: 'bolt', btnLab: 'flask',
                        btnGames: 'gamepad', btnFree: 'target', btnLibrary: 'book' };
      document.querySelectorAll('.feat, .tr-tile').forEach(function (tile) {
        var name = tileIcons[tile.id];
        stripLead(tile.querySelector('.feat-title'), name);
        stripLead(tile.querySelector('.ttl'), name);
        stripLead(tile.querySelector('.feat-chip'), null);
      });
      var menuIcons = { btnCareer: 'compass', btnCard: 'card', btnLogout: 'door' };
      document.querySelectorAll('.menu-grid > button').forEach(function (b) {
        var mi = b.querySelector('.mi');
        if (mi && !mi.dataset.v59ic && !mi.querySelector('svg')) {
          mi.innerHTML = ic59(menuIcons[b.id] || 'map'); mi.dataset.v59ic = '1';
        }
      });
      var diffIcons = { calm: 'moon', pressure: 'clock', nightmare: 'flame' };
      document.querySelectorAll('#diffRow button').forEach(function (b) {
        stripLead(b, diffIcons[b.dataset.diff] || 'gauge');
      });
      var mute = document.getElementById('btnMute');
      if (mute && /🔇|🔊/.test(mute.textContent)) {
        /* app.js writes the emoji on toggle; swap it for a drawn icon.
           Once swapped, textContent is empty and we leave it alone. */
        var want = /🔇/.test(mute.textContent) ? 'mute' : 'speaker';
        mute.innerHTML = ic59(want); mute.dataset.v59ic = want;
      }
      stripLead(document.querySelector('#reviewSlot .card h3'), 'refresh');
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iconify);
  else iconify();
  setInterval(iconify, 1500);
})();
