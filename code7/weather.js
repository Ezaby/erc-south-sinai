/* CODE 7 — Live weather + Samia briefing (weather.js)
 * Self-contained IIFE. Exposes window.C7Weather.
 * Samia presents WEATHER ONLY. Haneen remains mission leader (untouched here).
 * No API key. Only network call is to api.open-meteo.com. Never throws:
 * the game must work fully offline.
 *
 * Locations (exact numbers confirmed from the ERC branch site WX_URL/WX arrays
 * in erc-site-deploy/index.html — WX_CITIES order:
 *   ["الطور","شرم الشيخ","دهب","نويبع","سانت كاترين","أبو رديس","رأس سدر","طابا"]
 *   WX_LAT = [28.2414,27.9158,28.5091,29.0468,28.5644,28.8994,29.5911,29.4925]
 *   WX_LON = [33.6228,34.3310,34.5136,34.6594,33.9514,33.1844,32.6494,34.8906]
 * So: El Tor = index 0 (28.2414, 33.6228),
 *     Sharm El Sheikh = index 1 (27.9158, 34.3310),
 *     Saint Catherine = index 4 (28.5644, 33.9514) — identified by lon 33.9514.)
 * This module fetches three of them in ONE multi-location call, in this order:
 *   [0] El Tor (28.2414, 33.6228)
 *   [1] Saint Catherine (28.5644, 33.9514)
 *   [2] Sharm El Sheikh (27.9158, 34.3310)
 *
 * FLOOD-RISK RULE:
 *   Use the MAX over the 3 locations of today's daily values
 *   (precipitation_sum in mm, precipitation_probability_max in %):
 *     high  — if max precipSum >= 5 mm OR max probMax >= 70
 *     watch — else if max precipSum >= 1 mm OR max probMax >= 40
 *     low   — otherwise
 *   Mountain locations (Saint Catherine) weigh most for wadi floods:
 *   if Saint Catherine ALONE meets the 'watch' thresholds, the overall
 *   risk is at least 'watch' (the MAX rule already guarantees this; it is
 *   also applied explicitly below so the intent survives future edits).
 *
 * SAMIA CLIP MAPPING (condition -> clip name, file audio/samia/samia-<clip>.mp3):
 *   floodRisk 'high'                                    -> 'flood'
 *   rain code (51-67, 80-82, 95-99) in any location,
 *     or floodRisk 'watch' with a rain signal           -> 'rain'
 *   wind >= 40 kph                                      -> 'wind'
 *   temp >= 38                                          -> 'veryhot'
 *   temp 33-37.9                                        -> 'hot'
 *   temp <= 15                                          -> 'cold'
 *   otherwise                                           -> 'mild'
 *   Briefing opened from the ops room (opts.intro / opts.from === 'ops')
 *                                                       -> 'intro'
 *   Temp/wind are read from El Tor (the main location); rain detection
 *   scans all three locations.
 */
(function () {
  'use strict';

  var CACHE_KEY = 'code7-wx';
  var CACHE_TTL_MS = 30 * 60 * 1000; /* 30 minutes */

  var WX_URL = 'https://api.open-meteo.com/v1/forecast'
    + '?latitude=28.2414,28.5644,27.9158'
    + '&longitude=33.6228,33.9514,34.3310'
    + '&current=temperature_2m,weather_code,wind_speed_10m,precipitation'
    + '&daily=precipitation_sum,precipitation_probability_max'
    + '&timezone=Africa%2FCairo&forecast_days=2';

  var FLOOD_SENTENCE = {
    low: 'مفيش مؤشرات سيول النهاردة',
    watch: 'في احتمال أمطار — خليك جاهز لاحتمال سيول في الأودية',
    high: '⚠ مؤشرات سيول قوية النهاردة — الأمطار الحقيقية على جنوب سينا رافعة خطر السيول'
  };

  var _raw = null;          /* last raw Open-Meteo array (3 locations) */
  var _source = 'none';     /* 'live' | 'cache' | 'none' */
  var _updatedAt = null;    /* ms epoch of the data we hold */
  var _fetchPromise = null; /* in-flight / settled background fetch */
  var _currentAudio = null; /* Samia clip currently playing (one at a time) */

  /* ---------- helpers ---------- */

  function num(v, fallback) {
    var n = (v === null || v === undefined) ? NaN : Number(v);
    return isFinite(n) ? n : (fallback || 0);
  }

  function isMuted() {
    try {
      if (typeof window !== 'undefined' && window.SETTINGS && window.SETTINGS.muted) return true;
    } catch (e) {}
    try {
      if (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.muted) return true;
    } catch (e) {}
    return false;
  }

  function isRainCode(code) {
    code = num(code, -1);
    return (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99);
  }

  function readCache() {
    try {
      var txt = window.localStorage.getItem(CACHE_KEY);
      if (!txt) return null;
      var parsed = JSON.parse(txt);
      if (!parsed || !parsed.data || !parsed.ts) return null;
      return parsed;
    } catch (e) { return null; }
  }

  function writeCache(data) {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: data }));
    } catch (e) {}
  }

  function locFromRaw(raw, idx) {
    var item = Array.isArray(raw) ? raw[idx] : (idx === 0 ? raw : null);
    if (!item) return null;
    var cur = item.current || {};
    var daily = item.daily || {};
    return {
      temp: num(cur.temperature_2m, 0),
      code: num(cur.weather_code, 0),
      windKph: num(cur.wind_speed_10m, 0),
      precipNow: num(cur.precipitation, 0),
      precipSumToday: num((daily.precipitation_sum || [])[0], 0),
      probMaxToday: num((daily.precipitation_probability_max || [])[0], 0)
    };
  }

  function riskForValues(precipSum, probMax) {
    if (precipSum >= 5 || probMax >= 70) return 'high';
    if (precipSum >= 1 || probMax >= 40) return 'watch';
    return 'low';
  }

  function riskRank(r) { return r === 'high' ? 2 : (r === 'watch' ? 1 : 0); }

  /* ---------- derived state ---------- */

  function buildState() {
    if (!_raw) {
      return {
        available: false, source: 'none',
        elTor: null, catherine: null, sharm: null,
        floodRisk: 'low',
        riskReason: 'الظروف الحية غير متاحة دلوقتي',
        clip: 'mild', updatedAt: null
      };
    }
    var elTor = locFromRaw(_raw, 0);
    var catherine = locFromRaw(_raw, 1);
    var sharm = locFromRaw(_raw, 2);
    var locs = [elTor, catherine, sharm].filter(function (x) { return !!x; });
    if (!elTor || !locs.length) {
      return {
        available: false, source: _source,
        elTor: null, catherine: null, sharm: null,
        floodRisk: 'low',
        riskReason: 'الظروف الحية غير متاحة دلوقتي',
        clip: 'mild', updatedAt: _updatedAt
      };
    }

    var maxSum = 0, maxProb = 0, i, loc;
    for (i = 0; i < locs.length; i++) {
      loc = locs[i];
      if (loc.precipSumToday > maxSum) maxSum = loc.precipSumToday;
      if (loc.probMaxToday > maxProb) maxProb = loc.probMaxToday;
    }
    var risk = riskForValues(maxSum, maxProb);
    /* Saint Catherine (mountains / wadi heads) weighs most: its own
       'watch' thresholds floor the overall risk at 'watch'. */
    if (catherine) {
      var cathRisk = riskForValues(catherine.precipSumToday, catherine.probMaxToday);
      if (riskRank(cathRisk) > riskRank(risk)) risk = cathRisk;
      if (cathRisk === 'watch' && risk === 'low') risk = 'watch';
    }

    var riskReason;
    if (risk === 'high') {
      riskReason = 'خطر سيول عالي: مجموع أمطار النهاردة وصل ' + maxSum.toFixed(1)
        + ' مم واحتمال المطر وصل ' + Math.round(maxProb) + '٪ في جنوب سينا';
    } else if (risk === 'watch') {
      riskReason = 'مراقبة سيول: مجموع أمطار النهاردة ' + maxSum.toFixed(1)
        + ' مم واحتمال المطر ' + Math.round(maxProb) + '٪ — الأودية محتاجة متابعة';
    } else {
      riskReason = 'خطر السيول قليل النهاردة: مجموع الأمطار ' + maxSum.toFixed(1)
        + ' مم واحتمال المطر ' + Math.round(maxProb) + '٪';
    }

    var state = {
      available: true, source: _source,
      elTor: elTor, catherine: catherine, sharm: sharm,
      floodRisk: risk, riskReason: riskReason,
      maxPrecipSum: maxSum, maxProbMax: maxProb,
      updatedAt: _updatedAt
    };
    state.clip = clipForState(state, null);
    return state;
  }

  function clipForState(state, opts) {
    if (opts && (opts.intro || opts.from === 'ops' || opts.from === 'opsroom')) return 'intro';
    if (!state || !state.available || !state.elTor) return 'mild';
    if (state.floodRisk === 'high') return 'flood';

    var locs = [state.elTor, state.catherine, state.sharm];
    var anyRainCode = false, anyPrecip = false, i, loc;
    for (i = 0; i < locs.length; i++) {
      loc = locs[i];
      if (!loc) continue;
      if (isRainCode(loc.code)) anyRainCode = true;
      if (loc.precipNow > 0 || loc.precipSumToday >= 1) anyPrecip = true;
    }
    var watchWithRain = state.floodRisk === 'watch' && (anyRainCode || anyPrecip || state.maxProbMax >= 40);
    if (anyRainCode || watchWithRain) return 'rain';
    if (state.elTor.windKph >= 40) return 'wind';
    if (state.elTor.temp >= 38) return 'veryhot';
    if (state.elTor.temp >= 33) return 'hot';
    if (state.elTor.temp <= 15) return 'cold';
    return 'mild';
  }

  function getState() {
    try { return buildState(); } catch (e) {
      return {
        available: false, source: 'none', elTor: null, catherine: null, sharm: null,
        floodRisk: 'low', riskReason: 'الظروف الحية غير متاحة دلوقتي', clip: 'mild', updatedAt: null
      };
    }
  }

  /* ---------- fetching + cache ---------- */

  function fetchState(force) {
    /* Fresh cache (<= 30 min) and data already in memory: no network. */
    if (!force && _raw && _updatedAt && (Date.now() - _updatedAt) <= CACHE_TTL_MS) {
      return Promise.resolve(getState());
    }
    if (_fetchPromise && !force) return _fetchPromise;

    var cached = readCache();
    if (!force && cached && (Date.now() - cached.ts) <= CACHE_TTL_MS) {
      _raw = cached.data; _source = 'cache'; _updatedAt = cached.ts;
      return Promise.resolve(getState());
    }

    var p;
    if (typeof fetch !== 'function') {
      p = Promise.resolve(null);
    } else {
      try {
        p = fetch(WX_URL).then(function (res) {
          if (!res || !res.ok) throw new Error('wx http');
          return res.json();
        }).catch(function () { return null; });
      } catch (e) { p = Promise.resolve(null); }
    }

    _fetchPromise = p.then(function (json) {
      try {
        if (json && (Array.isArray(json) ? json.length : json.current)) {
          _raw = json; _source = 'live'; _updatedAt = Date.now();
          writeCache(json);
        } else if (cached && cached.data) {
          /* Fetch failed: fall back to cache (any age). */
          _raw = cached.data; _source = 'cache'; _updatedAt = cached.ts;
        } else if (!_raw) {
          _source = 'none'; _updatedAt = null;
        }
      } catch (e) {
        if (cached && cached.data && !_raw) {
          _raw = cached.data; _source = 'cache'; _updatedAt = cached.ts;
        }
      }
      return getState();
    }).catch(function () {
      /* NEVER throw — offline must leave the game fully working. */
      try {
        var c2 = readCache();
        if (c2 && c2.data && !_raw) { _raw = c2.data; _source = 'cache'; _updatedAt = c2.ts; }
      } catch (e) {}
      return getState();
    });
    return _fetchPromise;
  }

  function ready() {
    if (_fetchPromise) return _fetchPromise.then(function () { return getState(); });
    return fetchState(false);
  }

  /* ---------- audio (one clip at a time) ---------- */

  function stopSamia() {
    if (_currentAudio) {
      try { _currentAudio.pause(); _currentAudio.currentTime = 0; } catch (e) {}
      _currentAudio = null;
    }
  }

  function playSamia(clip) {
    if (isMuted()) return null;
    stopSamia(); try { if (window.C7Voice) C7Voice.stop(); } catch (e) {}
    try {
      var a = new Audio('audio/samia/samia-' + clip + '.mp3'); if (window.C7Voice) C7Voice.register(a);
      _currentAudio = a;
      a.addEventListener('ended', function () { if (_currentAudio === a) _currentAudio = null; });
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
      return a;
    } catch (e) { return null; }
  }

  /* ---------- rendering ---------- */

  function injectCSS() {
    if (document.getElementById('c7wx-style')) return;
    var css = ''
      + '.c7wx-row{display:flex;gap:12px;align-items:flex-end;margin:18px 0 6px}'
      + '.c7wx-row img.c7wx-avatar{width:84px;height:84px;object-fit:cover;object-position:top center;'
      + 'border-radius:50%;border:2px solid var(--line,#3a3a42);box-shadow:0 4px 14px rgba(0,0,0,.35);background:#fff;flex:none}'
      + '.c7wx-bubble{background:var(--card,#17171c);border:1px solid var(--line,#3a3a42);border-radius:18px;'
      + 'border-bottom-right-radius:4px;padding:12px 14px;font-size:15px;line-height:1.9;flex:1;min-height:84px;'
      + 'box-shadow:0 2px 10px rgba(0,0,0,.35);color:var(--ink,#f2f2f2)}'
      + '.c7wx-bubble .c7wx-who{font-weight:800;color:var(--red-hi,#ff4d4d);font-size:13px;margin-bottom:2px}'
      + '.c7wx-bubble .c7wx-src{color:var(--muted,#9a9aa3);font-size:12px;margin-top:6px}'
      + '.c7wx-bubble .c7wx-risk-high{font-weight:800}'
      + '.c7wx-btn{display:inline-block;border:none;border-radius:12px;padding:10px 14px;font-size:15px;'
      + 'font-weight:800;margin-top:8px;background:var(--red,#c8102e);color:#fff;cursor:pointer}'
      + '.c7wx-btn[disabled]{opacity:.45;pointer-events:none}'
      + '.c7wx-muted{opacity:.75}';
    var st = document.createElement('style');
    st.id = 'c7wx-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function renderBriefing(container, opts) {
    if (!container) return;
    opts = opts || {};
    try { injectCSS(); } catch (e) {}

    var state = getState();
    /* State not warm yet: kick the fetch off and re-render when it lands. */
    if (!state.available && _source === 'none' && !_fetchPromise) {
      fetchState(false).then(function () {
        if (container.isConnected !== false) renderBriefing(container, opts);
      });
    }

    var muted = isMuted();
    var clip = clipForState(state, opts);

    if (!state.available) {
      container.innerHTML = ''
        + '<div class="c7wx-row c7wx-muted">'
        + '<img class="c7wx-avatar" src="assets/samia.webp" alt="سامية">'
        + '<div class="c7wx-bubble">'
        + '<div class="c7wx-who">سامية — نشرة الظروف الحية</div>'
        + '<div>الظروف الحية غير متاحة دلوقتي — اللعبة شغالة عادي</div>'
        + '<div class="c7wx-src">بيانات محفوظة — مفيش اتصال دلوقتي</div>'
        + '</div></div>';
      return;
    }

    var t = state.elTor;
    var tempTxt = String(Math.round(t.temp));
    var windTxt = String(Math.round(t.windKph));
    var probTxt = String(Math.round(t.probMaxToday));
    var floodSentence = FLOOD_SENTENCE[state.floodRisk] || FLOOD_SENTENCE.low;
    var summary = 'الطقس دلوقتي في الطور: الحرارة ' + tempTxt + ' درجة، والرياح '
      + windTxt + ' كم/ساعة، واحتمال المطر النهاردة ' + probTxt + '٪. ' + floodSentence;
    var sourceNote = state.source === 'live'
      ? 'بيانات حية من Open-Meteo'
      : 'بيانات محفوظة — مفيش اتصال دلوقتي';

    container.innerHTML = ''
      + '<div class="c7wx-row">'
      + '<img class="c7wx-avatar" src="assets/samia.webp" alt="سامية">'
      + '<div class="c7wx-bubble">'
      + '<div class="c7wx-who">سامية — نشرة الظروف الحية</div>'
      + '<div class="' + (state.floodRisk === 'high' ? 'c7wx-risk-high' : '') + '">' + summary + '</div>'
      + '<button type="button" class="c7wx-btn" data-c7wx-play="1"'
      + (muted ? ' disabled' : '') + '>🔊 اسمع نصيحة سامية</button>'
      + '<div class="c7wx-src">' + sourceNote + '</div>'
      + '</div></div>';

    var btn = container.querySelector('[data-c7wx-play]');
    if (btn && !muted) {
      btn.addEventListener('click', function () { playSamia(clip); });
    }
  }

  /* ---------- episode hook ---------- */

  function riskForEpisode(epId) {
    try {
      var id = String(epId || '').toLowerCase().trim();
      if (!/^s2e[1-6]$/.test(id)) return 'low';
      var s = getState();
      return s.available ? s.floodRisk : 'low';
    } catch (e) { return 'low'; }
  }

  /* ---------- public API ---------- */

  window.C7Weather = {
    fetchState: fetchState,
    getState: getState,
    ready: ready,
    renderBriefing: renderBriefing,
    riskForEpisode: riskForEpisode,
    clipForState: clipForState,
    playSamia: playSamia,
    stopSamia: stopSamia
  };

  /* Warm the state in the background once the DOM is ready. */
  function kickoff() { fetchState(false); }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', kickoff);
    } else {
      kickoff();
    }
  }
})();
