/* CODE 7 — story game engine (web) */
'use strict';

/* =============== setup =============== */
const SUPABASE_URL = 'https://cbzpfwivbkjhxuzxnhqc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNienBmd2l2YmtqaHh1enhuaHFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUxNzczNDQsImV4cCI6MjExMDc1MzM0NH0.-3PD1kPWcBB_qrW31NrVb_on1llii8AWhyV8GWSWi-4';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let RECOVERY_MODE = /type=recovery/.test(location.hash || '');
try { sb.auth.onAuthStateChange((evName) => { if (evName === 'PASSWORD_RECOVERY') { RECOVERY_MODE = true; if (document.readyState !== 'loading' && typeof showRecovery === 'function') showRecovery(); } }); } catch (e) {}

/* lines that will have recorded voice files (audio/H-xxx.mp3) — all other lines are text-only */
const RECORDED = new Set(['H-001','H-002','H-003','H-004','H-005','H-006','H-007','H-010','H-011','H-012','H-013','H-014','H-015','H-020','H-021','H-022','H-023','H-024','H-030','H-031','H-032','H-033','H-034','H-040','H-041','H-045','H-046','H-047','H-050','H-051','H-055','H-056','H-057','H-058','H-059','H-060','H-061','H-062','H-063','H-064','H-070','H-071','H-072','H-075','H-080','H-090','H-100','H-101','H-102','H-110','H-111','H-112','H-113','H-114','H-115','H-116','H-120','H-121','H-122','H-123','H-124','H-125','H-130','H-131','H-132','H-133','H-134','H-135','H-140','H-141','H-142','H-143','H-144','H-145','H-150','H-151','H-152','H-153','H-154','H-155','H-160','H-161','H-162','H-163','H-164','H-165','H-170','H-171','H-172','H-173','H-174','H-180','H-181','H-200','H-201','H-210','H-211','H-212','H-213','H-214','H-215','H-220','H-221','H-222','H-223','H-224','H-225','H-230','H-231','H-232','H-233','H-234','H-235','H-236','H-240','H-241','H-242','H-243','H-244','H-245','H-260','H-261','H-262','H-263','H-264','H-265','H-270','H-271','H-290','H-291','H-292','H-293','H-294','H-295','H-296','H-297',
/* season 3 — decision replies recorded for real by volunteer Nour (2026-12-13, pack 04), replacing the generated voice. The 17 Haneen core lines (H-300..304, H-316, H-326, H-327, H-336, H-346, H-352, H-353, H-356, H-366, H-376, H-386, H-396) are intentionally NOT here: they stay silent/text-only until Haneen records them, then add the id + drop the mp3 in audio/. */
'H-310','H-311','H-312','H-313','H-314','H-315','H-320','H-321','H-322','H-323','H-324','H-325','H-330','H-331','H-332','H-333','H-334','H-335','H-340','H-341','H-342','H-343','H-344','H-345','H-350','H-351','H-354','H-355','H-360','H-361','H-362','H-363','H-364','H-365','H-370','H-371','H-372','H-373','H-374','H-375','H-380','H-381','H-382','H-383','H-384','H-385','H-390','H-391','H-392','H-393','H-394','H-395',
/* season 4 — real volunteer Rahma decision replies (2026-12-20, 46/46 recordings), replacing the generated voice. The 15 Haneen core lines (H-400..404, H-416, H-426, H-436, H-442, H-443, H-446, H-456, H-466, H-476, H-486) are intentionally NOT here: they stay silent/text-only until Haneen records them, then add the id + drop the mp3 in audio/. */
'H-410','H-411','H-412','H-413','H-414','H-415','H-420','H-421','H-422','H-423','H-424','H-425','H-430','H-431','H-432','H-433','H-434','H-435','H-440','H-441','H-444','H-445','H-450','H-451','H-452','H-453','H-454','H-455','H-460','H-461','H-462','H-463','H-464','H-465','H-470','H-471','H-472','H-473','H-474','H-475','H-480','H-481','H-482','H-483','H-484','H-485',
/* free-training volunteer recordings (pack 12, received 2026-12-13) */
'BANK-01-W','BANK-01-G','BANK-02-W','BANK-02-G','BANK-03-W','BANK-03-G','BANK-04-W','BANK-04-G','BANK-05-W','BANK-05-G','BANK-06-W','BANK-06-G','BANK-07-W','BANK-07-G','BANK-08-W','BANK-08-G','BANK-09-W','BANK-09-G','BANK-10-W','BANK-10-G','BANK-11-W','BANK-11-G','BANK-12-W','BANK-12-G','BANK-13-W','BANK-13-G','BANK-14-W','BANK-14-G','BANK-15-W','BANK-15-G','BANK-16-W','BANK-16-G','BANK-17-W','BANK-17-G','BANK-18-W','BANK-18-G','BANK-19-W','BANK-19-G','BANK-20-W','BANK-20-G','SIM-01-W','SIM-01-G','SIM-02-W','SIM-02-G','SIM-03-W','SIM-03-G','SIM-04-W','SIM-04-G','SIM-05-W','SIM-05-G','SIM-06-W','SIM-06-G','SIM-07-W','SIM-07-G','SIM-08-W','SIM-08-G','SIM-09-W','SIM-09-G','SIM-10-W','SIM-10-G','SIM-11-W','SIM-11-G','SIM-12-W','SIM-12-G','SIM-13-W','SIM-13-G','SIM-14-W','SIM-14-G',
/* weekly mission + lab challenges volunteer recordings (pack 14, received
   2026-12-14, photo received, name pending): 23/24 — card 1-5, all decision
   replies, LAB-MYTH-R01..R12; only LAB-SEQ-R01 still missing (seq completion
   stays text-only until it arrives, then add the id here + drop the mp3) */
'WEEKLY-CARD-1','WEEKLY-CARD-2','WEEKLY-CARD-3','WEEKLY-CARD-4','WEEKLY-CARD-5','WEEKLY-1-OK','WEEKLY-1-BAD','WEEKLY-2-OK','WEEKLY-2-BAD','WEEKLY-3-OK','WEEKLY-3-BAD',
'LAB-MYTH-R01','LAB-MYTH-R02','LAB-MYTH-R03','LAB-MYTH-R04','LAB-MYTH-R05','LAB-MYTH-R06','LAB-MYTH-R07','LAB-MYTH-R08','LAB-MYTH-R09','LAB-MYTH-R10','LAB-MYTH-R11','LAB-MYTH-R12',
/* CPR volunteer هنا recordings (pack 07, received 2026-12-20): 44/47 — R24/R25/R28 not received yet, text-only until they arrive */
'CPR-R01','CPR-R02','CPR-R03','CPR-R04','CPR-R05','CPR-R06','CPR-R07','CPR-R08','CPR-R09','CPR-R10','CPR-R11','CPR-R12','CPR-R13','CPR-R14','CPR-R15','CPR-R16','CPR-R17','CPR-R18','CPR-R19','CPR-R20','CPR-R21','CPR-R22','CPR-R23','CPR-R26','CPR-R27','CPR-R29','CPR-R30','CPR-R31','CPR-R32','CPR-R33','CPR-R34','CPR-R35','CPR-R36','CPR-R37','CPR-R38','CPR-R39','CPR-R40','CPR-R41','CPR-R42','CPR-R43','CPR-R44','CPR-R45','CPR-R46','CPR-R47']);
const METERS = {cas:'سلامة المصابين', trust:'ثقة المجتمع', team:'سلامة الفريق', prin:'الالتزام بالمبادئ'};
const DIFFS = {calm:{label:'هادئ', secs:0}, pressure:{label:'ضغط', secs:15}, nightmare:{label:'كابوس', secs:8}};
const VISITOR_DOMAIN = 'code7.ercsinai.app';

const el = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function maskName(r) { return String(r.masked_name || r.display_name || 'لاعب').trim(); }
const FREE_DAILY_CAP = 40;
const OWNER_NO = 426; // Mohamed (site owner): full test access — no season locks, no daily caps
function isOwner() { return !!(ME && ME.type === 'volunteer' && +ME.membership === OWNER_NO); }
const LEADER_NO = 573; // ق. حنين المنجي — قائدة المهمة: the game's mission leader (Mohamed, 2026-12-09)
const LEADER_NAME = 'ق. حنين المنجي';
const LEADER_TITLE = 'قائدة المهمة';
function isLeader() { return !!(ME && ME.type === 'volunteer' && +ME.membership === LEADER_NO); }
function careerRating(correct, total, minMeter, hint) { return Math.max(0, Math.min(10, Math.round(correct / total * 6 + minMeter / 100 * 3 + (hint ? 0 : 1)))); }
function careerTitle(r) { return r >= 9 ? 'قائد ميداني' : r >= 7 ? 'مسعف واعد' : r >= 5 ? 'متطوع ملتزم' : 'محتاج تدريب تاني'; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const todayStr = () => new Date().toISOString().slice(0, 10);

let DATA = {seasons: [], lines: {}, bank: null, sim: null};
let ME = null;            // {userId, type, name, phone}
let P = null;             // progress object (see defaultProgress)
let SETTINGS = JSON.parse(localStorage.getItem('code7-settings') || '{}');
if (!SETTINGS.difficulty) SETTINGS.difficulty = 'pressure';
if (SETTINGS.muted === undefined) SETTINGS.muted = false;
function saveSettings() { localStorage.setItem('code7-settings', JSON.stringify(SETTINGS)); }

function defaultProgress() {
  return {episodes: {}, current_ep: 's1e1', free_points: 0, streak_count: 0, streak_last: null, daily_last: null, seen_seasons: []};
}
function storyPoints() { return Object.values(P.episodes).reduce((s, e) => s + (e.points || 0), 0); }
function totalPoints() { return storyPoints() + (P.free_points || 0); }
function totalStars() { return Object.values(P.episodes).reduce((s, e) => s + (e.stars || 0), 0); }
function rankFor(pts) { return pts >= 400 ? 'قائد فريق' : pts >= 240 ? 'مسعف ميداني' : pts >= 100 ? 'متطوع نشط' : 'متطوع جديد'; }
const RANK_STEPS = [{at: 0, name: 'متطوع جديد'}, {at: 100, name: 'متطوع نشط'}, {at: 240, name: 'مسعف ميداني'}, {at: 400, name: 'قائد فريق'}];
function rankInfo(pts) {
  let level = 0;
  RANK_STEPS.forEach((s, i) => { if (pts >= s.at) level = i; });
  const cur = RANK_STEPS[level], next = RANK_STEPS[level + 1] || null;
  return {level, cur, next, pct: next ? Math.min(100, Math.round((pts - cur.at) / (next.at - cur.at) * 100)) : 100};
}
function epDone(id) { return !!P.episodes[id]; }
function seasonDone(snum) { const s = DATA.seasons[snum - 1]; return !!s && s.episodes.every(e => epDone(e.id)); }
function allEpisodes() { return DATA.seasons.flatMap(s => s.episodes.map(e => ({...e, season: s}))); }
/* ---- season 3 branching: one incident, two paths (fire / leak-only) ----
   After s3e2, a first path is drawn at random and stored per user; the other
   path unlocks once the first path is finished. s3e6 (finale) needs either
   path's last episode. Everything else keeps the linear rule. */
const S3_CHAIN = {s3e3a:'s3e4a', s3e4a:'s3e5a', s3e5a:'s3e6', s3e3b:'s3e4b', s3e4b:'s3e5b', s3e5b:'s3e6'};
function s3FirstPath() {
  if (epDone('s3e3a') || epDone('s3e4a') || epDone('s3e5a')) return 'a';
  if (epDone('s3e3b') || epDone('s3e4b') || epDone('s3e5b')) return 'b';
  try { return localStorage.getItem('code7-s3path-' + (ME ? ME.userId : '')) || null; } catch (e) { return null; }
}
function s3AssignPath() {
  let p = s3FirstPath();
  if (!p) { p = Math.random() < 0.5 ? 'a' : 'b'; try { localStorage.setItem('code7-s3path-' + (ME ? ME.userId : ''), p); } catch (e) {} }
  return p;
}
function s3Unlocked(id) { // returns true/false, or null = fall back to the linear rule
  switch (id) {
    case 's3e2': return epDone('s3e1');
    case 's3e3a': { const fp = s3FirstPath() || (epDone('s3e2') ? s3AssignPath() : null); return epDone('s3e2') && (fp === 'a' || epDone('s3e5b')); }
    case 's3e3b': { const fp = s3FirstPath() || (epDone('s3e2') ? s3AssignPath() : null); return epDone('s3e2') && (fp === 'b' || epDone('s3e5a')); }
    case 's3e4a': return epDone('s3e3a');
    case 's3e5a': return epDone('s3e4a');
    case 's3e4b': return epDone('s3e3b');
    case 's3e5b': return epDone('s3e4b');
    case 's3e6': return epDone('s3e5a') || epDone('s3e5b');
  }
  return null;
}
function nextEpisodeId(id) {
  if (id === 's3e2') return s3AssignPath() === 'b' ? 's3e3b' : 's3e3a';
  if (id in S3_CHAIN) return S3_CHAIN[id];
  if (id === 's3e6') return null;
  const all = allEpisodes(); const i = all.findIndex(e => e.id === id); return i >= 0 && i < all.length - 1 ? all[i + 1].id : null;
}
function epUnlocked(ep) {
  if (isOwner()) return true;
  if (ep.id.startsWith('s3')) { const u = s3Unlocked(ep.id); if (u !== null) return u; }
  if (ep.id === 's4e1') return seasonDone(3); // season 4 opens only when season 3 is FULLY done (both paths + finale), not on s3e6 alone
  const all = allEpisodes(); const i = all.findIndex(e => e.id === ep.id);
  if (i === 0) return true;
  return epDone(all[i - 1].id);
}

/* =============== audio =============== */
const _audio = {};
function snd(name) {
  if (SETTINGS.muted) return null;
  if (!_audio[name]) { const a = new Audio('assets/snd-' + name + '.wav'); a.preload = 'auto'; _audio[name] = a; }
  const a = _audio[name];
  try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {}
  return a;
}
let hb = {cur: null, name: null};
function heartbeat(mode) { // 'normal' | 'slow' | 'dying' | null
  if (hb.name === mode) return;
  if (hb.cur) { try { hb.cur.pause(); } catch (e) {} hb.cur = null; }
  hb.name = mode;
  if (!mode || SETTINGS.muted) return;
  const name = mode === 'normal' ? 'heartbeat' : mode === 'slow' ? 'heartbeat-slow' : 'heartbeat-dying';
  if (!_audio[name]) { const a = new Audio('assets/snd-' + name + '.wav'); a.loop = true; _audio[name] = a; }
  hb.cur = _audio[name];
  try { hb.cur.currentTime = 0; hb.cur.play().catch(() => {}); } catch (e) {}
}
function stopHeartbeat() { heartbeat(null); }
let CURRENT_LINE_AUDIO = null;
/* v70: one voice at a time across ALL modules (line/CPR/weather/dialogue) */
window.C7Voice = { cur: null,
  register(a) { if (this.cur && this.cur !== a) { try { this.cur.pause(); } catch (e) {} } this.cur = a; return a; },
  stop() { if (this.cur) { try { this.cur.pause(); this.cur.currentTime = 0; } catch (e) {} this.cur = null; } if (CURRENT_LINE_AUDIO) stopLineAudio(); } };
function stopLineAudio() {
  if (CURRENT_LINE_AUDIO) {
    try { CURRENT_LINE_AUDIO.pause(); CURRENT_LINE_AUDIO.currentTime = 0; } catch (e) {}
    CURRENT_LINE_AUDIO = null;
  }
  hideSkipChip();
  const hw = el('sceneHaneenWrap'); if (hw) hw.classList.remove('speaking');
}
function lineAudio(lineId) {
  if (!lineId || !RECORDED.has(lineId) || SETTINGS.muted) return null;
  stopLineAudio(); // Haneen speaks one line at a time — never two voices together
  const a = new Audio('audio/' + lineId + '.mp3');
  CURRENT_LINE_AUDIO = a; if (window.C7Voice) C7Voice.register(a);
  a.addEventListener('playing', () => { ambDuck(true); showSkipChip(); });
  a.addEventListener('ended', () => { ambDuck(false); hideSkipChip(); });
  a.addEventListener('pause', () => hideSkipChip());
  a.addEventListener('playfailed', () => { ambDuck(false); hideSkipChip(); });
  const pr = a.play(); if (pr && pr.catch) pr.catch(() => { try { a.dispatchEvent(new Event('playfailed')); } catch (e) {} });
  return a;
}
/* =============== voice-line skip (Aya playtest feedback, 2026-12-10) ===============
   «صوتها مش جذاب… مخليني عاوزاها تخلص عشان أروح المرحلة اللي بعدها» — while any
   voice line plays, the player can end it NOW: the «تخطي الصوت ⏭» chip (shown
   only during playback) or a tap on the speech bubble settles the line EXACTLY
   as if it had finished naturally: the typewriter jumps to the full text, the
   speaking expression settles, and every gate waiting on the line's end (the
   feedback «next» button, intro-line advance) is released through the SAME
   'ended' event those gates already listen to. Skipping counts as finishing —
   the engine rule (a line's text changes only when its voice finishes) holds.
   CURRENT_TW tracks the live typewriter session so skip can settle it too. */
let CURRENT_TW = null;
function showSkipChip() { const c = el('voiceSkip'); if (c) c.classList.remove('hidden'); }
function hideSkipChip() { const c = el('voiceSkip'); if (c) c.classList.add('hidden'); }
function skipLine() {
  if (CURRENT_TW) { const tw = CURRENT_TW; CURRENT_TW = null; try { tw.finish(); } catch (e) {} }
  // «تخطي الصوت» also fast-forwards a playing visual consequence to its end-state
  if (window.C7Consequences) { try { C7Consequences.finishCurrent(); } catch (e) {} }
  if (window.C7FS) { try { C7FS.finishCurrent(); } catch (e) {} }
  const a = CURRENT_LINE_AUDIO;
  hideSkipChip();
  if (!a) return;
  try { a._skipped = true; } catch (e) {}
  const hw = el('sceneHaneenWrap'); if (hw) hw.classList.remove('speaking');
  try { a.pause(); } catch (e) {}
  // fire the real end-state: onended handlers + 'ended' listeners (unlock,
  // advance, ambience un-duck) run exactly as on a natural finish. If a gate
  // starts the next line synchronously, its own chip wiring takes over.
  try { a.dispatchEvent(new Event('ended')); } catch (e) {}
}
try { document.addEventListener('DOMContentLoaded', () => { const c = el('voiceSkip'); if (c) c.addEventListener('click', ev => { ev.stopPropagation(); skipLine(); }); }); } catch (e) {}

/* =============== sfx & ambience =============== */
const _sfx = {};
function sfx(name, vol) {
  if (SETTINGS.muted) return null;
  if (!_sfx[name]) { const a = new Audio('sfx/' + name + '.mp3'); a.preload = 'auto'; _sfx[name] = a; }
  const a = _sfx[name];
  try { a.volume = vol == null ? 0.9 : vol; a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  return a;
}
let AMB = {name: null, audio: null, vol: 0.5};
function amb(name, vol) {
  if (AMB.name === name && AMB.audio) return;
  ambStop();
  if (!name || SETTINGS.muted) return;
  const a = new Audio('sfx/' + name + '.mp3'); a.loop = true; a.volume = 0; a.preload = 'auto';
  AMB = {name, audio: a, vol: vol == null ? 0.5 : vol};
  const p = a.play(); if (p && p.catch) p.catch(() => {});
  let v = 0;
  const iv = setInterval(() => { if (AMB.audio !== a) { clearInterval(iv); return; } v = Math.min(AMB.vol, v + 0.05); try { a.volume = v; } catch (e) {} if (v >= AMB.vol) clearInterval(iv); }, 120);
}
function ambStop() { if (AMB.audio) { try { AMB.audio.pause(); } catch (e) {} } AMB = {name: null, audio: null, vol: 0.5}; }
function ambDuck(on) { if (AMB.audio) { try { AMB.audio.volume = on ? AMB.vol * 0.3 : AMB.vol; } catch (e) {} } }
/* =============== per-episode sound design (WS2, 2026-12-04) ===============
   Every episode: one seamless ambient bed (sfx/sfx-<ep>-<slug>.mp3, see
   sfx/SOURCES.md) + 1-3 event SFX at key beats. Ambience is the priority.
   Startling SFX are skipped on the calm difficulty; beds always play. */
const EP_AMB = {
  s1e1: {a: 'sfx-s1e1-hall', v: 0.40}, s1e2: {a: 'sfx-s1e2-village', v: 0.42},
  s1e3: {a: 'sfx-s1e3-highway', v: 0.40}, s1e4: {a: 'sfx-s1e4-fire', v: 0.46},
  s1e5: {a: 'sfx-s1e5-marathon', v: 0.44}, s1e6: {a: 'sfx-s1e6-office', v: 0.32},
  s2e1: {a: 'sfx-s2e1-rain', v: 0.50}, s2e2: {a: 'sfx-s2e2-wind', v: 0.46},
  s2e3: {a: 'sfx-s2e3-yard', v: 0.44}, s2e4: {a: 'sfx-s2e4-rush', v: 0.50},
  s2e5: {a: 'sfx-s2e5-drips', v: 0.36}, s2e6: {a: 'sfx-s2e6-shelter', v: 0.44},
  s3e1: {a: 'sfx-s3e1-ops', v: 0.36}, s3e2: {a: 'sfx-s3e2-ringroad', v: 0.42},
  s3e3a: {a: 'sfx-s3e3a-fireroar', v: 0.50}, s3e4a: {a: 'sfx-s3e4a-ambbay', v: 0.44},
  s3e5a: {a: 'sfx-s3e5a-hoses', v: 0.48}, s3e3b: {a: 'sfx-s3e3b-dripfuel', v: 0.36},
  s3e4b: {a: 'sfx-s3e4b-traffic', v: 0.44}, s3e5b: {a: 'sfx-s3e5b-nightcalm', v: 0.36},
  s3e6: {a: 'sfx-s3e6-dawn', v: 0.38},
  s4e1: {a: 'sfx-s4e1-office', v: 0.40}, s4e2: {a: 'sfx-s4e2-schoolyard', v: 0.46},
  s4e3: {a: 'sfx-s4e3-street', v: 0.42}, s4e4: {a: 'sfx-s4e4-digging', v: 0.40},
  s4e5: {a: 'sfx-s4e5-rescue', v: 0.46}, s4e6: {a: 'sfx-s4e6-nightstreet', v: 0.34},
  s4e7: {a: 'sfx-s4e7-camp', v: 0.44}, s4e8: {a: 'sfx-s4e8-coord', v: 0.36}
};
/* scene-establishing hits at episode start: [sfx name, volume, delay ms] */
const EP_INTRO_SFX = {
  /* s1e1: NO intro hit — the old applause cue (sfx-ev-applause) was removed
     2026-12-09 (owner: no clapping anywhere); the hall crowd-murmur bed stays. */
  s1e3: [['sfx-ev-crash', 0.55, 500], ['sfx-ev-glass', 0.40, 1150], ['sfx-ev-sirenpass', 0.30, 2200]],
  s1e5: [['sfx-ev-whistle', 0.40, 800]],
  s1e6: [['sfx-ev-phonebuzz', 0.35, 1000], ['sfx-ev-shutter', 0.30, 2100]],
  s2e1: [['sfx-ev-thunderclap', 0.50, 1200], ['sfx-ev-radio', 0.35, 2600]],
  s2e2: [['sfx-ev-radio', 0.30, 1500]],
  s2e3: [['sfx-ev-sirenpass', 0.25, 1300]],
  s2e4: [['sfx-ev-splash', 0.35, 1200]],
  s2e5: [['sfx-ev-breathing', 0.30, 1500]],
  s3e1: [['sfx-ev-radio', 0.45, 700]],
  s3e2: [['sfx-ev-horns', 0.25, 1500]],
  s3e3a: [['sfx-ev-explosion', 0.45, 900]],
  s3e4a: [['sfx-ev-sirenpass', 0.35, 800]],
  s3e5a: [['sfx-ev-whistle', 0.35, 900]],
  s3e4b: [['sfx-ev-horns', 0.30, 900], ['sfx-ev-engine', 0.30, 2000]],
  s3e6: [['sfx-ev-radio', 0.35, 1200]],
  s4e1: [['sfx-ev-quake', 0.80, 600], ['sfx-ev-rubble', 0.50, 2400]],
  s4e2: [['sfx-ev-schoolbell', 0.45, 700], ['sfx-ev-whistle', 0.30, 1800]],
  s4e3: [['sfx-ev-rubble', 0.40, 1100]],
  s4e4: [['sfx-ev-pickaxe', 0.35, 1300]],
  s4e5: [['sfx-ev-excavator', 0.40, 900]],
  s4e6: [['sfx-ev-aftershock', 0.50, 1400]],
  s4e8: [['sfx-ev-printer', 0.35, 1000], ['sfx-ev-stamp', 0.40, 2300]]
};
/* physical-event SFX on a decision outcome (only where the event matches) */
const EP_OUTCOME_SFX = {
  s1e4: {ok: [['sfx-ev-extinguisher', 0.50]]},
  s1e5: {ok: [['sfx-ev-splash', 0.40]]},
  s2e4: {ok: [['sfx-ev-rope', 0.45], ['sfx-ev-splash', 0.35]]},
  s3e3a: {ok: [['sfx-ev-sand', 0.45]], bad: [['sfx-ev-explosion', 0.40]]},
  s3e5a: {ok: [['sfx-ev-hose', 0.40]]},
  s3e3b: {ok: [['sfx-ev-sand', 0.40]]},
  s3e4b: {bad: [['sfx-ev-engine', 0.40]]},
  s3e5b: {ok: [['sfx-ev-chains', 0.40]]},
  s4e4: {ok: [['sfx-ev-pickaxe', 0.40]]},
  s4e5: {ok: [['sfx-ev-excavator', 0.35]]},
  s4e8: {ok: [['sfx-ev-stamp', 0.45]]}
};
const EP_OUTRO_SFX = {
  /* applause outros (ex-s1e1, ex-s4e8) removed 2026-12-09 — no clapping anywhere */
  s3e6: [['sfx-ev-doorclose', 0.35]]
};
const STARTLING_SFX = new Set(['sfx-ev-crash', 'sfx-ev-glass', 'sfx-ev-quake', 'sfx-ev-aftershock', 'sfx-ev-explosion', 'sfx-ev-thunderclap']);
function epSfx(name, vol) { // event SFX with calm-difficulty gating (beds are never gated)
  if (SETTINGS.difficulty === 'calm' && STARTLING_SFX.has(name)) return null;
  return sfx(name, vol);
}
function playEpIntro(epId) {
  (EP_INTRO_SFX[epId] || []).forEach(([n, v, d]) => setTimeout(() => {
    if (EP && EP.ep.id === epId) epSfx(n, v); // episode may have been quit meanwhile
  }, d));
}
let ALARM_ON = false;
function alarm(on) {
  if (on === ALARM_ON) return; ALARM_ON = on;
  if (on) {
    if (!_sfx.alarm) { const a = new Audio('sfx/alarm.mp3'); a.loop = true; a.preload = 'auto'; _sfx.alarm = a; }
    if (!SETTINGS.muted) { try { _sfx.alarm.volume = 0.3; _sfx.alarm.currentTime = 0; const p = _sfx.alarm.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  } else if (_sfx.alarm) { try { _sfx.alarm.pause(); } catch (e) {} }
}

/* =============== typewriter =============== */
function typewrite(node, text, lineId) {
  if (node._tw) { clearTimeout(node._tw); node._tw = null; }
  node.textContent = '';
  const __aud = lineAudio(lineId);
  // living-scene Haneen: speaking state while HER line is voiced or typed (scene mode only renders her)
  const __hw = el('sceneHaneenWrap');
  const __mine = __hw && typeof HANEEN_LINES !== 'undefined' && HANEEN_LINES.has(lineId);
  if (__mine) {
    if (__aud) {
      __aud.addEventListener('playing', () => __hw.classList.add('speaking'));
      ['ended', 'pause', 'playfailed'].forEach(ev => __aud.addEventListener(ev, () => __hw.classList.remove('speaking')));
    } else __hw.classList.add('speaking'); // silent Haneen line: she "speaks" for the length of the typing
  }
  let i = 0;
  const full = text || '';
  let per = 26; // ms per char when there is no voice to follow
  if (__aud) {
    const setPace = () => { if (isFinite(__aud.duration) && __aud.duration > 0) per = Math.max(16, (__aud.duration * 880) / Math.max(full.length, 1)); };
    if (isFinite(__aud.duration) && __aud.duration > 0) setPace(); else __aud.addEventListener('loadedmetadata', setPace, { once: true });
  }
  const finish = () => {
    if (node._tw) { clearTimeout(node._tw); node._tw = null; }
    node.textContent = full;
    if (__mine && !__aud) __hw.classList.remove('speaking');
    if (CURRENT_TW && CURRENT_TW.node === node) CURRENT_TW = null;
  };
  const step = () => { if (i < full.length) { i++; node.textContent = full.slice(0, i); node._tw = setTimeout(step, per); } else { node._tw = null; if (__mine && !__aud) __hw.classList.remove('speaking'); if (CURRENT_TW && CURRENT_TW.node === node) CURRENT_TW = null; } };
  step();
  CURRENT_TW = {node, aud: __aud, finish};
  // tapping the speech text settles the whole line (text + voice) — see skipLine()
  node.onclick = () => skipLine();
  return __aud;
}
function bubbleHTML(img, who) {
  return `<div class="haneen-row"><img src="assets/${img || 'haneen-full.webp'}" alt="القائدة حنين">
    <div class="bubble"><div class="who">${who || 'القائدة حنين'}</div><div class="txt"></div></div></div>`;
}
const HANEEN_LINES = new Set(['H-001','H-002','H-003','H-004','H-005','H-006','H-007','H-010','H-011','H-012','H-013','H-014','H-015','H-020','H-021','H-022','H-023','H-024','H-030','H-031','H-032','H-033','H-034','H-040','H-041','H-055','H-056','H-058','H-059','H-060','H-061','H-062','H-063','H-064','H-090',
/* season 3 core lines — Haneen's voice, pending her recording (silent slots for now) */
'H-300','H-301','H-302','H-303','H-304','H-316','H-326','H-327','H-336','H-346','H-352','H-353','H-356','H-366','H-376','H-386','H-396',
/* season 4 core lines — Haneen's voice, pending her recording (silent slots for now) */
'H-400','H-401','H-402','H-403','H-404','H-416','H-426','H-436','H-442','H-443','H-446','H-456','H-466','H-476','H-486']);
/* season 2 decision replies: real volunteer Gharam (2026-12-20, pack 03,
   36/36 recordings) — her avatar + name replace the generic volunteer. */
const GHARAM_LINES = new Set(['H-210','H-211','H-212','H-213','H-214','H-215','H-220','H-221','H-222','H-223','H-224','H-225','H-230','H-231','H-232','H-233','H-234','H-235','H-240','H-241','H-242','H-243','H-244','H-245','H-260','H-261','H-262','H-263','H-264','H-265','H-292','H-293','H-294','H-295','H-296','H-297']);
/* season 3 decision replies: real volunteer Nour — her avatar + name, pose by outcome (even code = correct, odd = wrong) */
const NOUR_LINES = new Set(['H-310','H-311','H-312','H-313','H-314','H-315','H-320','H-321','H-322','H-323','H-324','H-325','H-330','H-331','H-332','H-333','H-334','H-335','H-340','H-341','H-342','H-343','H-344','H-345','H-350','H-351','H-354','H-355','H-360','H-361','H-362','H-363','H-364','H-365','H-370','H-371','H-372','H-373','H-374','H-375','H-380','H-381','H-382','H-383','H-384','H-385','H-390','H-391','H-392','H-393','H-394','H-395']);
/* season 4 decision replies: real volunteer Rahma (2026-12-20, 46/46 recordings)
   — her avatar + name replace the generic volunteer. */
const RAHMA_LINES = new Set(['H-410','H-411','H-412','H-413','H-414','H-415','H-420','H-421','H-422','H-423','H-424','H-425','H-430','H-431','H-432','H-433','H-434','H-435','H-440','H-441','H-444','H-445','H-450','H-451','H-452','H-453','H-454','H-455','H-460','H-461','H-462','H-463','H-464','H-465','H-470','H-471','H-472','H-473','H-474','H-475','H-480','H-481','H-482','H-483','H-484','H-485']);
const MALAK_LINES = new Set(['H-110','H-111','H-112','H-113','H-114','H-115','H-120','H-121','H-122','H-123','H-124','H-125','H-130','H-131','H-132','H-133','H-134','H-135','H-140','H-141','H-142','H-143','H-144','H-145','H-150','H-151','H-152','H-153','H-154','H-155','H-160','H-161','H-162','H-163','H-164','H-165']);
const POSE_EMPATHY = { gharam: 'gharam-empathy.webp', nour: 'nour-empathy.webp', rahma: 'rahma-empathy.webp', malak: 'malak-empathy.webp' };
function poseFor(char, line, ok) {
  const t = (line && line.text) || '', tone = (line && line.tone) || '';
  const hash = ((line && line.id) || '').split('').reduce((x, c) => x + c.charCodeAt(0), 0);
  let pose;
  if (/خايف|خوف|تعب|صعب|معلش|حزين|مصدوم|قلق|وجع|ألم/.test(t) || /دافية|حنونة|متعاطفة/.test(tone)) pose = POSE_EMPATHY[char] || char + '-calm.webp';
  else if (/بسرعة|فورًا|فورا|دلوقتي حالًا|عاجل/.test(t)) pose = char + '-urgent.webp';
  else if (!ok && /اوعى|لأ|غلط|ممنوع|خطر|إياك/.test(t)) pose = char === 'hana' ? 'hana-firm.webp' : char + '-warning.webp';
  else if (/برافو|ممتاز|رائع|فخور|أحسنت/.test(t) || /فخورة|فرحانة/.test(tone)) pose = char + '-celebrate.webp';
  else if (/لأن|عشان|يعني|السبب/.test(t)) pose = char + '-explain.webp';
  else if (/اسمع|ركّز|ركز|خد بالك/.test(t)) pose = char + '-listen.webp';
  else if (ok) pose = char + '-' + ['approve', 'celebrate', 'explain'][hash % 3] + '.webp';
  else pose = char + '-' + ['warning', 'urgent', 'listen'][hash % 3] + '.webp';
  return pose;
}
function setBubble(container, line, img, opts) {
  const mine = HANEEN_LINES.has(line.id);
  const nour = NOUR_LINES.has(line.id);
  const nourOk = nour && parseInt(line.id.slice(2), 10) % 2 === 0;
  const gharam = GHARAM_LINES.has(line.id);
  const gharamOk = gharam && parseInt(line.id.slice(2), 10) % 2 === 0;
  const rahma = RAHMA_LINES.has(line.id);
  const malak = MALAK_LINES.has(line.id);
  const malakOk = malak && parseInt(line.id.slice(2), 10) % 2 === 0;
  const rahmaOk = rahma && parseInt(line.id.slice(2), 10) % 2 === 0;
  /* real volunteers are the face of their section (Mohamed, 2026-12-13):
     an explicit avatar img (reema-/hassan-/nour-*) is honoured with the
     volunteer's own name — never the generic volunteer image/label. */
  const vol = !mine && !nour && !gharam && !rahma && !malak && img ? (/^reema-/.test(img) ? ['ريما — متطوعة المواقف السريعة','ريما']
    : /^hassan-/.test(img) ? ['حسن — متطوع التدريب الحر','حسن']
    : /^nour-/.test(img) ? ['نور — متطوعة الموسم الثالث','نور']
    : /^gharam-/.test(img) ? ['غرام — متطوعة الموسم الثاني','غرام']
    : /^rahma-/.test(img) ? ['رحمة — متطوعة الموسم الرابع','رحمة']
    : /^malak-/.test(img) ? ['ملك — متطوعة الموسم الأول','ملك']
    : /^weekly-/.test(img) ? ['متطوعة المهمة الأسبوعية','متطوعة المهمة الأسبوعية'] : null) : null;
  container.innerHTML = bubbleHTML(mine ? img : nour ? poseFor('nour', line, nourOk) : gharam ? poseFor('gharam', line, gharamOk) : rahma ? poseFor('rahma', line, rahmaOk) : malak ? poseFor('malak', line, malakOk) : vol ? img : 'volunteer.webp',
    mine ? 'القائدة حنين' : nour ? 'نور — متطوعة الموسم الثالث' : gharam ? 'غرام — متطوعة الموسم الثاني' : rahma ? 'رحمة — متطوعة الموسم الرابع' : malak ? 'ملك — متطوعة الموسم الأول' : vol ? vol[0] : 'متطوعة الهلال الأحمر');
  if (nour || gharam || rahma || malak || vol) { const im = container.querySelector('.haneen-row img'); if (im) im.alt = nour ? 'نور' : gharam ? 'غرام' : rahma ? 'رحمة' : malak ? 'ملك' : vol[1]; }
  const aud = typewrite(container.querySelector('.txt'), line.text, (opts && opts.silent) ? null : line.id);
  // tapping the speech bubble itself also settles the line (skip) — the bubble
  // is never a decision surface, so this cannot eat a two-tap decision
  const bub = container.querySelector('.bubble');
  if (bub) { bub.style.cursor = 'pointer'; bub.addEventListener('click', () => skipLine()); }
  return aud;
}
/* PRIVACY (Mohamed, 2026-12-09): the full identification «ق. حنين المنجي — قائدة
   المهمة» is shown ONLY inside the leader's own signed-in session (membership
   573). Everyone else — guests, other members, the pre-login welcome stage —
   sees the short «القائدة حنين». The swap therefore happens only after login,
   gated on isLeader(); the static markup and all default renders stay short. */
function leaderWhoFull(container) {
  if (!isLeader()) return;
  const w = container && container.querySelector('.who');
  if (w && w.textContent === 'القائدة حنين') w.textContent = LEADER_NAME + ' — ' + LEADER_TITLE;
}
/* Same swap for the welcome/auth stage figure, in case the auth screen is
   shown again inside her own session (e.g. the claim form after login). */
function applyLeaderWelcome() {
  if (!isLeader()) return;
  const cap = document.querySelector('.haneen-fig [data-leader-full]');
  if (cap) cap.textContent = LEADER_NAME;
  const img = document.querySelector('.haneen-fig img');
  if (img) img.alt = LEADER_NAME;
}
function lineById(id) { return DATA.lines[id] || {id, text: ''}; }

/* =============== screens =============== */
const SCREENS = ['scr-auth', 'scr-leader', 'scr-home', 'scr-play', 'scr-free', 'scr-sim', 'scr-board', 'scr-card', 'scr-library', 'scr-review'];
function show(id) {
  if (id !== 'scr-play') { sceneOff(); if (window.C7FS) C7FS.exit(); } // leaving the player always tears the living scene down
  SCREENS.forEach(s => { const n = el(s); if (n) n.classList.toggle('hidden', s !== id); });
  stopHeartbeat(); ambStop(); alarm(false); stopSimTimer();
  // v8 shell: keep the tab panels + bottom tab bar in sync with the visible screen
  if (id === 'scr-board') HOME_TAB = 'board';
  else if (id === 'scr-home' && HOME_TAB === 'board') HOME_TAB = 'home';
  if (id === 'scr-home' || id === 'scr-board') { syncPanels(); }
  syncTabbar();
  window.scrollTo(0, 0);
}

/* =============== v8 home tab shell =============== */
let HOME_TAB = 'home';
function syncPanels() {
  ['home', 'seasons', 'training', 'profile'].forEach(k => {
    const p = el('panel-' + k); if (p) p.classList.toggle('hidden', k !== HOME_TAB);
  });
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === HOME_TAB));
}
function syncTabbar() {
  const tb = el('tabbar'); if (!tb) return;
  const shell = ['scr-home', 'scr-board'].some(id => { const s = el(id); return s && !s.classList.contains('hidden'); });
  tb.classList.toggle('hidden', !shell);
  document.body.classList.toggle('has-tabbar', shell);
}
function setTab(t) {
  HOME_TAB = t;
  if (t === 'board') {
    show('scr-board');
    document.querySelectorAll('[data-board]').forEach(x => x.classList.toggle('on', x.dataset.board === 'all'));
    loadBoard('all');
  } else {
    show('scr-home');
  }
  syncPanels(); syncTabbar();
  window.scrollTo(0, 0);
}
function wireTabs() {
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => b.onclick = () => { snd('click'); setTab(b.dataset.tab); });
}

/* =============== persistence =============== */
function saveLocal() { if (ME) localStorage.setItem('code7-progress-' + ME.userId, JSON.stringify(P)); }
async function syncUp() {
  if (!ME) return;
  saveLocal();
  const row = {
    user_id: ME.userId, player_type: ME.type, display_name: ME.name, phone: ME.phone || null,
    total_points: totalPoints(), episodes: P.episodes, current_ep: P.current_ep,
    free_points: P.free_points || 0, streak_count: P.streak_count || 0,
    streak_last: P.streak_last, daily_last: P.daily_last, seen_seasons: P.seen_seasons || [],
    updated_at: new Date().toISOString()
  };
  try { await sb.from('game_progress').upsert(row); } catch (e) { /* offline: local copy stands */ }
}
async function loadProgress(userId) {
  let server = null;
  try {
    const r = await sb.from('game_progress').select('*').eq('user_id', userId).maybeSingle();
    if (r.data) server = r.data;
  } catch (e) {}
  const local = JSON.parse(localStorage.getItem('code7-progress-' + userId) || 'null');
  if (server) {
    const sp = {episodes: server.episodes || {}, current_ep: server.current_ep || 's1e1',
      free_points: server.free_points || 0, streak_count: server.streak_count || 0,
      streak_last: server.streak_last, daily_last: server.daily_last || null, seen_seasons: server.seen_seasons || []};
    const localPts = local ? Object.values(local.episodes || {}).reduce((s, e) => s + (e.points || 0), 0) + (local.free_points || 0) : -1;
    const serverPts = Object.values(sp.episodes).reduce((s, e) => s + (e.points || 0), 0) + sp.free_points;
    P = Object.assign(defaultProgress(), localPts > serverPts ? local : sp);
    ME.type = server.player_type; ME.name = server.display_name; ME.phone = server.phone;
    return true;
  }
  if (local) { P = Object.assign(defaultProgress(), local); return true; }
  P = defaultProgress();
  return false;
}
function touchStreak() {
  const t = todayStr();
  if (P.streak_last === t) return null;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const gap = P.streak_last && P.streak_last !== y;
  P.streak_count = (P.streak_last === y) ? (P.streak_count || 0) + 1 : 1;
  P.streak_last = t;
  if (gap && P.streak_count === 1) { try { sessionStorage.setItem('c7-pending-greet', 'H-058'); } catch (e) {} return null; } /* v70: welcome-back belongs to entry, never to a result screen */
  if (P.streak_count === 3) return lineById('H-055');
  if (P.streak_count === 7) return lineById('H-056');
  return null;
}

/* =============== learning loop (WS4, 2026-12-04) ===============
   Structured debrief + spaced-retrieval review queue.
   STORAGE VERDICT: game_progress has a FIXED column set and syncUp() builds
   an explicit row (user_id, player_type, display_name, phone, total_points,
   episodes, current_ep, free_points, streak_count, streak_last, daily_last,
   seen_seasons, updated_at) — there is no generic JSON column, so review /
   debrief data CANNOT ride Supabase without a schema change. It therefore
   lives in a dedicated localStorage store keyed by userId
   ('code7-learning-<userId>': {review:{}, debrief:{}}), mirrored onto
   P.review / P.debrief in memory for convenience. Local-only by design. */
const REVIEW_INTERVALS = [1, 3, 7, 21]; // stage -> days until due again; a correct review at the last stage graduates the item
const COMMITMENTS = ['هبدأ بتأمين المكان قبل أي إسعاف', 'هراجع الفرز قبل ما أتحرك', 'هسمع أكتر قبل ما أقرر'];
let LEARNING = {review: {}, debrief: {}};
function learningKey() { return 'code7-learning-' + (ME && ME.userId ? ME.userId : 'guest'); }
function loadLearning() {
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(learningKey()) || 'null'); } catch (e) {}
  LEARNING = {review: (stored && stored.review) || {}, debrief: (stored && stored.debrief) || {}};
  // older progress copies may carry review/debrief from saveLocal — adopt them if the store is empty
  if (P) {
    if (!Object.keys(LEARNING.review).length && P.review) LEARNING.review = P.review;
    if (!Object.keys(LEARNING.debrief).length && P.debrief) LEARNING.debrief = P.debrief;
    P.review = LEARNING.review; P.debrief = LEARNING.debrief;
  }
}
function saveLearning() {
  if (P) { P.review = LEARNING.review; P.debrief = LEARNING.debrief; }
  try { localStorage.setItem(learningKey(), JSON.stringify(LEARNING)); } catch (e) {}
  saveLocal();
}
function dueDateStr(days) { return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10); }
function findEpisode(epId) { return allEpisodes().find(e => e.id === epId) || null; }
function findDecision(epId, decN) {
  const ep = findEpisode(epId); if (!ep) return null;
  return ep.decisions.find(d => (d.n || 0) === decN) || ep.decisions[decN - 1] || null;
}
/* a wrong (or timed-out) episode decision enters / resets the review queue */
function queueReview(epId, decN) {
  const key = epId + ':' + decN;
  LEARNING.review[key] = {ep: epId, dec: decN, stage: 0, due: dueDateStr(REVIEW_INTERVALS[0])};
}
/* due items, resolved against current data; stale items are dropped silently */
function dueReviewItems() {
  const t = todayStr(), out = [];
  let dirty = false;
  Object.keys(LEARNING.review).forEach(key => {
    const it = LEARNING.review[key];
    if (!it || it.due > t) return;
    const ep = findEpisode(it.ep), d = findDecision(it.ep, it.dec);
    if (!ep || !d) { delete LEARNING.review[key]; dirty = true; return; }
    out.push({key, ep: it.ep, dec: it.dec, stage: it.stage || 0, epObj: ep, decObj: d});
  });
  if (dirty) saveLearning();
  return out;
}

/* =============== auth =============== */
/* REGISTRATION FREEZE (Mohamed, 2026-12-11): «محدش هيدخل اللعبة غير اللي
   دخلوا بس» — ALL new account creation (visitor + volunteer) is closed;
   only existing accounts may log in. To reopen registration later, flip
   this ONE flag to true — UI entry points and signup handlers follow it. */
const REGISTRATION_OPEN = false;
/* Approved-number exceptions: membership 502 (Mohamed, 2026-12-17) and
   membership 676 رحمة عمر (Mohamed, 2026-12-20) may create volunteer
   accounts while general registration stays frozen. Each number must ALSO
   exist active and unclaimed in membership_registry
   (check_membership/claim_membership enforce that server-side); this list
   only lifts the client freeze. */
const REGISTRATION_ALLOWLIST = ['502', '676'];
const REGISTRATION_CLOSED_MSG = 'التسجيل مقفول حاليًا — الدخول للحسابات المسجلة فقط';
function normalizeMembershipNo(v) {
  return String(v || '').trim()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/\D/g, '');
}
function registrationAllowedFor(no) {
  return REGISTRATION_OPEN || REGISTRATION_ALLOWLIST.includes(normalizeMembershipNo(no));
}
function applyRegistrationFreeze() {
  if (REGISTRATION_OPEN) return;
  /* Volunteer signup stays reachable so the allowlisted number can register;
     the handler rejects every other number. Visitor signup stays closed. */
  ['tabVisNew', 'visNew'].forEach(id => { const n = el(id); if (n) n.classList.add('hidden'); });
  const visOld = el('visOld'); if (visOld) visOld.classList.remove('hidden');
  const tOld = el('tabVisOld'), tNew = el('tabVisNew');
  if (tOld) tOld.classList.add('on');
  if (tNew) { tNew.classList.remove('on'); tNew.onclick = () => {}; }
  ['authMain', 'authVolunteer', 'authVisitor'].forEach(id => {
    const host = el(id);
    if (!host || host.querySelector('.reg-closed-note')) return;
    const note = document.createElement('div');
    note.className = 'reg-closed-note';
    note.textContent = '🔒 التسجيل مقفول حاليًا — متاح فقط لرقم عضوية معتمد من إدارة الفرع، والدخول للحسابات المسجلة.';
    note.style.cssText = 'margin:12px 0 4px;padding:10px 12px;border:1px solid rgba(200,16,46,.55);background:rgba(200,16,46,.12);border-radius:12px;font-weight:800;font-size:14.5px;line-height:1.8;text-align:center';
    host.insertBefore(note, host.children[1] || null);
  });
}
function msg(node, text, ok) { node.textContent = text || ''; node.className = 'msg ' + (ok ? 'ok' : 'err'); }
/* Auth-flow safety net (2026-12-09): supabase-js sets NO request timeout, so on
   a weak connection a stalled call left the signup/claim buttons disabled
   forever with zero feedback («بيغيب ومبيردش»). Every auth-flow call now races
   a 20s timeout, and every handler restores its button in a finally block. */
function withTimeout(p, ms) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('c7-timeout')), ms || 20000))]);
}
/* check_membership returns a SETOF row, so supabase-js hands back an ARRAY.
   The website parses it exactly this way; the game used to read `.ok` /
   `.full_name` straight off the array, so its not-found guard NEVER fired
   and a number missing from the registry sailed through signup. */
function membershipRow(res) {
  if (!res || res.error || !res.data) return null;
  const row = Array.isArray(res.data) ? res.data[0] : res.data;
  return row || null;
}
function visitorEmail(phone) { return 'v' + String(phone).replace(/\D/g, '') + '@' + VISITOR_DOMAIN; }

async function enterGame() {
  loadLearning();
  await syncUp();
  applyLeaderWelcome();
  renderHome();
  /* Special welcome page (Mohamed, 2026-12-09): ONLY the leader's own session
     (membership 573) lands on scr-leader first. Once per browser session —
     the flag keeps tab switches / re-renders from re-triggering it, and it is
     cleared on logout so her next login welcomes her again. */
  let welcomed = false;
  try { welcomed = !!sessionStorage.getItem('c7-leader-welcomed'); } catch (e) {}
  if (isLeader() && !welcomed) show('scr-leader'); else show('scr-home');
}
async function makeVolunteerRow(user, profile) {
  let name = (profile && (profile.full_name || profile.name)) || '';
  if (!name && profile && profile.membership_no) {
    try { const r = await sb.rpc('check_membership', {p_no: String(profile.membership_no)}); const row = membershipRow(r); if (row && row.full_name) name = row.full_name; } catch (e) {}
  }
  ME = {userId: user.id, type: 'volunteer', name: name || 'متطوع الهلال', phone: (profile && profile.phone) || null, membership: (profile && profile.membership_no) || null};
  const had = await loadProgress(user.id);
  ME.type = 'volunteer';
  if (!had) P = defaultProgress();
  if (name) ME.name = name;
  await enterGame();
}
function showRecovery() {
  INTRO_DEAD = true; try { stopLineAudio(); } catch (e) {}
  const g = el('btnStartIntro'); if (g) g.remove();
  ['authMain', 'authVisitor', 'authVolunteer'].forEach(id => { const n = el(id); if (n) n.classList.add('hidden'); });
  el('authRecovery').classList.remove('hidden');
  show('scr-auth');
}
async function routeAfterLogin(user) {
  if (RECOVERY_MODE) { showRecovery(); return; }
  INTRO_DEAD = true; stopLineAudio();
  const gate0 = el('btnStartIntro'); if (gate0) gate0.remove();
  const had = await loadProgress(user.id);
  if (had && ME.type) { await enterGame(); return; }
  let profile = null;
  try { const r = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle(); profile = r.data; } catch (e) {}
  if (profile && profile.membership_no) { await makeVolunteerRow(user, profile); return; }
  if ((user.email || '').endsWith('@' + VISITOR_DOMAIN)) {
    ME = {userId: user.id, type: 'visitor', name: 'زائر', phone: null};
    P = defaultProgress();
    await enterGame(); return;
  }
  ME = {userId: user.id, type: 'volunteer', name: '', phone: null};
  el('authMain').classList.add('hidden');
  el('authVisitor').classList.add('hidden');
  el('authVolunteer').classList.remove('hidden');
  el('volLoggedOut').classList.add('hidden');
  el('volSignup').classList.add('hidden');
  el('volClaim').classList.remove('hidden');
  show('scr-auth');
}

function wireAuth() {
  el('btnIamVolunteer').onclick = () => { snd('click'); el('authMain').classList.add('hidden'); el('authVisitor').classList.add('hidden'); el('authVolunteer').classList.remove('hidden'); };
  el('btnIamVisitor').onclick = () => { snd('click'); el('authMain').classList.add('hidden'); el('authVolunteer').classList.add('hidden'); el('authVisitor').classList.remove('hidden'); };
  document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => {
    el('authVolunteer').classList.add('hidden'); el('authVisitor').classList.add('hidden'); el('authMain').classList.remove('hidden');
  });
  el('linkVolSignup').onclick = () => { el('volLoggedOut').classList.add('hidden'); el('volSignup').classList.remove('hidden'); };

  el('btnVolLogin').onclick = async () => {
    const email = el('vEmail').value.trim(), pass = el('vPass').value;
    if (!email || !pass) return msg(el('volMsg'), 'اكتب البريد وكلمة السر.');
    el('btnVolLogin').disabled = true;
    const r = await withTimeout(sb.auth.signInWithPassword({email, password: pass})).catch(() => null);
    el('btnVolLogin').disabled = false;
    if (!r) return msg(el('volMsg'), 'الدخول ما كملش — الاتصال ضعيف أو بطيء، حاول تاني.');
    if (r.error) return msg(el('volMsg'), 'الدخول ما تمش: تأكد من البريد وكلمة السر.');
    routeAfterLogin(r.data.user);
  };
  el('linkForgot').onclick = () => { el('volReset').classList.toggle('hidden'); const em = el('vEmail').value.trim(); if (em) el('rEmail').value = em; };
  el('btnSendReset').onclick = async () => {
    const email = el('rEmail').value.trim();
    if (!email) return msg(el('resetMsg'), 'اكتب بريدك الإلكتروني.');
    el('btnSendReset').disabled = true;
    const r = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname});
    el('btnSendReset').disabled = false;
    if (r.error) return msg(el('resetMsg'), 'ما اتبعتش — تأكد من البريد وحاول تاني.');
    msg(el('resetMsg'), '✅ اتبعت لينك الاستعادة على بريدك. افتحه من نفس الجهاز وكمّل.');
  };
  el('btnSavePass').onclick = async () => {
    const p1 = el('recPass').value, p2 = el('recPass2').value;
    if (p1.length < 6) return msg(el('recMsg'), 'كلمة السر ٦ أحرف على الأقل.');
    if (p1 !== p2) return msg(el('recMsg'), 'كلمتا السر مش زي بعض.');
    el('btnSavePass').disabled = true;
    const r = await sb.auth.updateUser({password: p1});
    el('btnSavePass').disabled = false;
    if (r.error) return msg(el('recMsg'), 'اللينك منتهي أو استُخدم قبل كده — اطلب لينك استعادة جديد من صفحة الدخول.');
    RECOVERY_MODE = false;
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    el('authRecovery').classList.add('hidden');
    if (r.data && r.data.user) routeAfterLogin(r.data.user);
  };
  el('btnVolSignup').onclick = async () => {
    const email = el('sEmail').value.trim(), pass = el('sPass').value,
          no = normalizeMembershipNo(el('sMemberNo').value), phone = el('sPhone').value.trim();
    if (!registrationAllowedFor(no)) return msg(el('signupMsg'), REGISTRATION_CLOSED_MSG);
    if (!email || pass.length < 6 || !no || !phone) return msg(el('signupMsg'), 'كمّل كل الخانات، وكلمة السر ٦ أحرف على الأقل.');
    const btn = el('btnVolSignup'); btn.disabled = true;
    msg(el('signupMsg'), 'بنتحقق من رقم العضوية…', true);
    try {
      const chk = await withTimeout(sb.rpc('check_membership', {p_no: no})).catch(() => null);
      if (!chk) return msg(el('signupMsg'), 'ما قدرناش نتحقق من الرقم — الاتصال ضعيف أو بطيء، حاول تاني.');
      if (chk.error) return msg(el('signupMsg'), 'حصلت مشكلة وإحنا بنتحقق من الرقم — حاول تاني بعد شوية.');
      const row = membershipRow(chk);
      if (!row || !row.found) return msg(el('signupMsg'), 'رقم العضوية ده مش موجود في سجل عضويات الفرع. اتأكد إنك كاتبه صح، ولو متأكد إنه صح تواصل مع إدارة الفرع عشان يضيفوه للسجل.');
      if (!row.is_active) return msg(el('signupMsg'), 'رقم العضوية ده موجود في السجل، لكن عضويته مش مفعّلة حاليًا. تواصل مع إدارة الفرع لتفعيلها وبعدين ارجع كمّل تسجيلك.');
      if (row.claimed) return msg(el('signupMsg'), 'رقم العضوية ده مرتبط بحساب تاني بالفعل. لو ده حسابك سجّل دخولك، ولو مش حسابك تواصل مع إدارة الفرع.');
      msg(el('signupMsg'), 'العضوية تمام — بنعمل حسابك…', true);
      const r = await withTimeout(sb.auth.signUp({email, password: pass})).catch(() => null);
      if (!r) return msg(el('signupMsg'), 'إنشاء الحساب ما كملش — الاتصال ضعيف أو بطيء، حاول تاني.');
      if (r.error) return msg(el('signupMsg'), 'الحساب ما اتعملش: ' + (r.error.message.includes('already') ? 'البريد ده مسجل قبل كده، جرّب الدخول.' : 'حصلت مشكلة، جرّب تاني.'));
      /* claim_membership answers a plain boolean: true = linked. Anything else
         (false / null / error) is a FAILED claim — the old code only checked
         .error, so a false answer was silently treated as success. */
      const cl = await withTimeout(sb.rpc('claim_membership', {p_no: no, p_phone: phone})).catch(() => null);
      if (!cl || cl.error || cl.data !== true) return msg(el('signupMsg'), 'الحساب اتعمل بس ربط العضوية ما كمّلش. ادخل وسنربطه من جوه.');
      const user = r.data.user || (await sb.auth.getUser()).data.user;
      if (user) routeAfterLogin(user); else msg(el('signupMsg'), 'الحساب اتعمل. ادخل دلوقتي من زر دخول المتطوعين.', true);
    } catch (e) {
      msg(el('signupMsg'), 'حصلت مشكلة غير متوقعة — حاول تاني، ولو اتكررت بلّغ إدارة الفرع.');
    } finally { btn.disabled = false; }
  };
  el('btnVolClaim').onclick = async () => {
    const no = el('cMemberNo').value.trim(), phone = el('cPhone').value.trim();
    if (!no || !phone) return msg(el('claimMsg'), 'اكتب رقم العضوية والتليفون.');
    const btn = el('btnVolClaim'); btn.disabled = true;
    msg(el('claimMsg'), 'بنربط عضويتك…', true);
    try {
      const chk = await withTimeout(sb.rpc('check_membership', {p_no: no})).catch(() => null);
      if (!chk) return msg(el('claimMsg'), 'ما قدرناش نتحقق من الرقم — الاتصال ضعيف أو بطيء، حاول تاني.');
      if (chk.error) return msg(el('claimMsg'), 'حصلت مشكلة وإحنا بنتحقق من الرقم — حاول تاني بعد شوية.');
      const row = membershipRow(chk);
      if (!row || !row.found) return msg(el('claimMsg'), 'رقم العضوية ده مش موجود في سجل عضويات الفرع. اتأكد إنك كاتبه صح، ولو متأكد إنه صح تواصل مع إدارة الفرع عشان يضيفوه للسجل.');
      if (!row.is_active) return msg(el('claimMsg'), 'رقم العضوية ده موجود في السجل، لكن عضويته مش مفعّلة حاليًا. تواصل مع إدارة الفرع لتفعيلها وبعدين ارجع كمّل الربط.');
      const cl = await withTimeout(sb.rpc('claim_membership', {p_no: no, p_phone: phone})).catch(() => null);
      if (!cl || cl.error || cl.data !== true) return msg(el('claimMsg'), 'الربط ما تمش: الرقم ممكن يكون مرتبط بحساب تاني بالفعل. لو ده رقمك راجع إدارة الفرع.');
      const user = (await sb.auth.getUser()).data.user;
      if (!user) return msg(el('claimMsg'), 'جلستك انتهت — سجّل دخولك تاني وكمّل الربط.');
      let profile = null;
      try { const r = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle(); profile = r.data; } catch (e) {}
      makeVolunteerRow(user, profile || {membership_no: no, phone});
    } catch (e) {
      msg(el('claimMsg'), 'حصلت مشكلة غير متوقعة — حاول تاني، ولو اتكررت بلّغ إدارة الفرع.');
    } finally { btn.disabled = false; }
  };

  el('tabVisNew').onclick = () => { el('tabVisNew').classList.add('on'); el('tabVisOld').classList.remove('on'); el('visNew').classList.remove('hidden'); el('visOld').classList.add('hidden'); };
  el('tabVisOld').onclick = () => { el('tabVisOld').classList.add('on'); el('tabVisNew').classList.remove('on'); el('visOld').classList.remove('hidden'); el('visNew').classList.add('hidden'); };
  el('btnVisSignup').onclick = async () => {
    if (!REGISTRATION_OPEN) return msg(el('visNewMsg'), REGISTRATION_CLOSED_MSG);
    const name = el('gName').value.trim(), phone = el('gPhone').value.trim(), pin = el('gPin').value;
    if (name.length < 3) return msg(el('visNewMsg'), 'اكتب اسمك (٣ أحرف على الأقل).');
    if (!/^0\d{10}$/.test(phone.replace(/\s/g, ''))) return msg(el('visNewMsg'), 'رقم التليفون لازم يكون ١١ رقم ويبدأ بـ ٠.');
    if (pin.length < 6) return msg(el('visNewMsg'), 'الرقم السري لازم ٦ أحرف/أرقام على الأقل.');
    el('btnVisSignup').disabled = true;
    const r = await sb.auth.signUp({email: visitorEmail(phone), password: pin});
    el('btnVisSignup').disabled = false;
    if (r.error) return msg(el('visNewMsg'), r.error.message.includes('already') ? 'الرقم ده مسجل قبل كده — ادخل من «عندي حساب».' : 'التسجيل ما تمش، جرّب تاني.');
    ME = {userId: r.data.user.id, type: 'visitor', name, phone};
    P = defaultProgress();
    await enterGame();
  };
  el('btnVisLogin').onclick = async () => {
    const phone = el('gPhone2').value.trim(), pin = el('gPin2').value;
    if (!phone || !pin) return msg(el('visOldMsg'), 'اكتب التليفون والرقم السري.');
    el('btnVisLogin').disabled = true;
    const r = await sb.auth.signInWithPassword({email: visitorEmail(phone), password: pin});
    el('btnVisLogin').disabled = false;
    if (r.error) return msg(el('visOldMsg'), 'الدخول ما تمش: تأكد من الرقم والرقم السري.');
    ME = {userId: r.data.user.id, type: 'visitor', name: 'زائر', phone};
    const had = await loadProgress(r.data.user.id);
    if (!had) { ME.name = 'زائر'; P = defaultProgress(); }
    await enterGame();
  };
  el('btnLogout').onclick = async () => { try { sessionStorage.removeItem('c7-leader-welcomed'); } catch (e) {} await sb.auth.signOut(); location.reload(); };
  const lg = el('btnLeaderGo');
  if (lg) lg.onclick = () => { snd('click'); try { sessionStorage.setItem('c7-leader-welcomed', '1'); } catch (e) {} show('scr-home'); };
  applyRegistrationFreeze();
}

/* =============== home =============== */
function renderHome() {
  if (!ME) return;
  const ri = rankInfo(totalPoints());
  const av = el('pcAvatar');
  if (!av.querySelector('img')) av.textContent = (ME.name || 'متطوع').trim().charAt(0) || 'م';
  av.className = 'medallion r' + ri.level + (av.querySelector('img') ? ' has-photo' : '');
  el('pcRankBadge').textContent = ri.level === 0 ? '☆' : '★'.repeat(ri.level);
  el('pcName').textContent = ME.name || 'متطوع';
  el('pcMeta').textContent = (ME.type === 'volunteer' ? 'متطوع — الهلال الأحمر' : 'زائر');
  el('pcRankChip').textContent = 'الرتبة: ' + rankFor(totalPoints());
  el('pcRankFill').style.width = ri.pct + '%';
  el('pcRankNext').textContent = ri.next
    ? 'باقي ' + AR(ri.next.at - totalPoints()) + ' نقطة على رتبة «' + ri.next.name + '»'
    : '🏆 وصلت لأعلى رتبة — قائد فريق';
  /* v59: western digits on the home stat cards — Arabic-Indic ٠ reads as
     a dot at card size, so a real 0 looked like a missing value. */
  el('pcPoints').textContent = String(totalPoints());
  el('pcStars').textContent = totalStars() + ' / ' + (allEpisodes().length * 3);
  el('pcStreak').textContent = String(P.streak_count || 0);
  // v8 hero: progress ring around the medallion + backdrop = the current episode's scene
  const ring = el('pcRing'); if (ring) ring.style.setProperty('--p', ri.pct);
  const hart = el('heroArt'); if (hart) { hart.style.opacity = ''; hart.src = 'assets/scenes/' + (P.current_ep || 's1e1') + '.webp'; }
  // v8 resume CTA: straight back into the current episode
  const rb = el('btnResume');
  if (rb) {
    const cur = findEpisode(P.current_ep);
    if (cur && epUnlocked(cur)) {
      const started = Object.keys(P.episodes).length > 0;
      rb.innerHTML = (started ? '▶ كمّل اللعب' : '▶ ابدأ اللعب') + `<small>الحلقة ${AR(cur.num)}: ${cur.title} — الموسم ${AR(cur.season.num)}</small>`;
      rb.onclick = () => { snd('click'); const s = DATA.seasons[cur.season.num - 1]; const e2 = s.episodes.find(x => x.id === cur.id); startEpisode(s, e2); };
    } else if (cur) {
      rb.innerHTML = '🎬 شوف الحلقات<small>حلقتك الجاية مستنياك في تبويب المواسم</small>';
      rb.onclick = () => { snd('click'); setTab('seasons'); };
    } else {
      rb.innerHTML = '🏆 خلّصت كل الحلقات<small>العب أي حلقة تاني من تبويب المواسم</small>';
      rb.onclick = () => { snd('click'); setTab('seasons'); };
    }
  }
  el('btnMute').textContent = SETTINGS.muted ? '🔇' : '🔊';
  document.querySelectorAll('#diffRow button').forEach(b => b.classList.toggle('on', b.dataset.diff === SETTINGS.difficulty));
  // home bubble: streak / daily / welcome lines
  let line = null;
  try { const pg = sessionStorage.getItem('c7-pending-greet'); if (pg) { line = lineById(pg); sessionStorage.removeItem('c7-pending-greet'); } } catch (e) {}
  if (!line && P.daily_last !== todayStr() && seasonDone(1)) line = lineById('H-080');
  if (!line) line = pick([lineById('H-013'), lineById('H-014'), lineById('H-015')]);
  el('homeBubble').innerHTML = '';
  const wrap = document.createElement('div');
  el('homeBubble').appendChild(wrap);
  /* v70: entry greeting speaks ONCE per session; returning home / re-render is text-only */
  let greetSilent = false;
  try { greetSilent = !!sessionStorage.getItem('c7-greeted'); if (!greetSilent) sessionStorage.setItem('c7-greeted', '1'); } catch (e) {}
  setBubble(wrap, line, 'haneen-welcome.webp', { silent: greetSilent });
  leaderWhoFull(wrap);
  // WS4: spaced-retrieval card — only when something is due today or overdue
  const rSlot = el('reviewSlot');
  if (rSlot) {
    rSlot.innerHTML = '';
    const due = dueReviewItems();
    if (due.length) {
      const rc = document.createElement('div'); rc.className = 'card review-due-card';
      const rdDots = `<div class="rd-dots">${due.slice(0, 10).map(() => '<i></i>').join('')}${due.length > 10 ? `<i class="more">+${AR(due.length - 10)}</i>` : ''}</div>`;
      rc.innerHTML = `<h3>🔁 مراجعة ما فات</h3><p style="line-height:1.9; margin:4px 0 0">عندك ${AR(due.length)} ${due.length === 1 ? 'قرار' : 'قرارات'} محتاجة مراجعة النهاردة — المراجعة السريعة دي اللي بتثبّت المعلومة.</p>${rdDots}`;
      const rb = document.createElement('button'); rb.className = 'btn btn-gold'; rb.textContent = 'ابدأ المراجعة';
      rb.onclick = () => { snd('click'); startReview(); };
      rc.appendChild(rb);
      rSlot.appendChild(rc);
    }
  }
  // journey
  const j = el('journey'); j.innerHTML = '';
  // Display rule (Mohamed, 2026-11-28): episode lists appear only for seasons up to
  // and including the one the player is currently in (first not-fully-completed
  // season). Later seasons render as name only — no episode rows at all.
  let curSi = DATA.seasons.findIndex((s, i) => !seasonDone(i + 1));
  if (curSi < 0) curSi = DATA.seasons.length - 1;
  DATA.seasons.forEach((s, si) => {
    const locked = !isOwner() && si > 0 && !seasonDone(si);
    const sDone = s.episodes.filter(e => epDone(e.id)).length;
    const sStars = s.episodes.reduce((a, e) => a + (P.episodes[e.id] ? P.episodes[e.id].stars || 0 : 0), 0);
    const sMax = s.episodes.length * 3;
    const h = document.createElement('div');
    h.className = 'season-banner' + (locked ? ' locked' : '');
    h.innerHTML = `<img class="art" src="assets/scenes/${s.episodes[0].id}.webp" alt="" loading="lazy" onerror="this.remove()">
      <div class="sb-shade"></div>
      <div class="sb-body"><div class="sb-title">الموسم ${AR(s.num)}: «${s.title}»</div>
      <div class="sb-meta">${sDone ? 'خلّصت ' + AR(sDone) + ' من ' + AR(s.episodes.length) + ' حلقات' : 'لسه ما بدأتش'} · ★ ${AR(sStars)} من ${AR(sMax)}</div>
      <div class="sb-bar"><i style="width:${sMax ? Math.round(sStars / sMax * 100) : 0}%"></i></div>
      ${s.num===1?'<span style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:3px 12px 3px 4px;font-weight:800;font-size:13px"><img src="assets/malak-approve.webp" alt="ملك" style="width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:top center">الشارة — مع ملك</span>':''}${s.num===2?'<span style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:3px 12px 3px 4px;font-weight:800;font-size:13px"><img src="assets/gharam-approve.webp" alt="غرام" style="width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:top center">السيل — مع غرام</span>':''}${s.num===3?'<span style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:3px 12px 3px 4px;font-weight:800;font-size:13px"><img src="assets/nour-approve.webp" alt="نور" style="width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:top center">ليلة على الدائري — مع نور</span>':''}${s.num===4?'<span style="display:inline-flex;align-items:center;gap:7px;margin-top:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:3px 12px 3px 4px;font-weight:800;font-size:13px"><img src="assets/rahma-approve.webp" alt="رحمة" style="width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:top center">٣:٠٩ — مع رحمة</span>':''}${locked ? '<span class="sb-lock">🔒 بيفتح بعد الموسم اللي قبله</span>' : ''}</div>`;
    j.appendChild(h);
    if (si > curSi && !isOwner()) return; // name-only season: banner above, no episode rows
    // v8: episodes as a journey path — node state + cinematic card per episode
    const path = document.createElement('div'); path.className = 'jpath';
    s.episodes.forEach(ep => {
      const b = document.createElement('button');
      const un = epUnlocked(ep) && !locked;
      const done = epDone(ep.id);
      const isCur = P.current_ep === ep.id && un;
      b.className = 'jnode' + (done ? ' done' : (isCur ? ' cur' : '')) + (!un ? ' locked' : '');
      const st = done ? P.episodes[ep.id].stars : 0;
      const dot = done ? '✓' : isCur ? '▶' : !un ? '🔒' : AR(ep.num);
      b.innerHTML = `<span class="jdot">${dot}</span>
        <span class="jcard"><span class="thumb"><img src="assets/scenes/${ep.id}.webp" alt="" loading="lazy" onerror="this.remove()"></span>
        <span class="t"><b>الحلقة ${AR(ep.num)}: ${ep.title}${ep.path ? ` <span style="color:#c9a44e; font-size:12px">${ep.path === 'a' ? '· مسار النار 🔥' : '· مسار التسرب 💧'}</span>` : ''}</b><span>${done ? 'خلصتها — العبها تاني لتحسين نتيجتك' : un ? 'جاهزة للعب' : 'مقفولة'}</span></span>
        ${done ? `<span class="stars"><span class="on">${'★'.repeat(st)}</span><span class="off">${'☆'.repeat(3 - st)}</span></span>` : (isCur ? '<span class="jnext">التالي</span>' : '')}</span>`;
      if (un) b.onclick = () => { snd('click'); startEpisode(s, ep); };
      path.appendChild(b);
    });
    j.appendChild(path);
  });
  const free = seasonDone(1) || isOwner();
  el('btnFree').disabled = !free;
  el('freeNote').textContent = free ? 'مواقف سريعة من بنك التدريب' : 'بيتفتح بعد الموسم الأول';
}
function wireHome() {
  el('btnMute').onclick = () => { SETTINGS.muted = !SETTINGS.muted; saveSettings(); if (SETTINGS.muted) { stopHeartbeat(); ambStop(); alarm(false); stopLineAudio(); } el('btnMute').textContent = SETTINGS.muted ? '🔇' : '🔊'; };
  document.querySelectorAll('#diffRow button').forEach(b => b.onclick = () => {
    SETTINGS.difficulty = b.dataset.diff; saveSettings(); snd('click');
    document.querySelectorAll('#diffRow button').forEach(x => x.classList.toggle('on', x === b));
    const id = SETTINGS.difficulty === 'calm' ? 'H-010' : SETTINGS.difficulty === 'pressure' ? 'H-011' : 'H-012';
    const wrap = el('homeBubble'); wrap.innerHTML = ''; setBubble(wrap, lineById(id), 'haneen-focus.webp'); leaderWhoFull(wrap);
  });
  el('btnFree').onclick = () => { snd('click'); openFree(); };
  el('btnSim').onclick = () => { snd('click'); openSim(); };
  el('btnQuitSim').onclick = () => { stopSimTimer(); renderHome(); show('scr-home'); };
  const bb = el('btnBoard'); if (bb) bb.onclick = () => { snd('click'); setTab('board'); }; // v8: board lives on the الترتيب tab when no home button exists
  el('btnCard').onclick = () => { snd('click'); show('scr-card'); drawCard(); };
  // v12 result-card tilt + shine follows the finger (reduced-motion safe)
  (() => {
    const stage = el('cardStage'), tilt = el('cardTilt');
    if (!stage || !tilt) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = (e) => {
      const r = stage.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width - .5) * 2;
      const py = ((e.clientY - r.top) / r.height - .5) * 2;
      tilt.style.transform = 'rotateY(' + (px * 6).toFixed(2) + 'deg) rotateX(' + (-py * 6).toFixed(2) + 'deg)';
      const sh = tilt.querySelector('.card-shine');
      if (sh) { sh.style.animation = 'none'; sh.style.backgroundPosition = (50 - px * 55) + '% ' + (50 - py * 55) + '%'; }
    };
    const reset = () => { tilt.style.transform = ''; };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointerup', reset);
    stage.addEventListener('pointercancel', reset);
  })();
  el('btnLibrary').onclick = () => { snd('click'); renderLibrary(); show('scr-library'); };
  document.querySelectorAll('[data-home]').forEach(b => b.onclick = () => { renderHome(); show('scr-home'); });
  document.querySelectorAll('[data-board]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-board]').forEach(x => x.classList.toggle('on', x === b));
    loadBoard(b.dataset.board);
  });
  el('btnDownloadCard').onclick = () => {
    if (typeof CARD_FINAL === 'function' && CARD_FINAL) CARD_FINAL();
    el('cardCanvas').toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'code7-card.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  };
  el('btnShareCard').onclick = () => {
    if (typeof CARD_FINAL === 'function' && CARD_FINAL) CARD_FINAL();
    el('cardCanvas').toBlob(async blob => {
      const file = new File([blob], 'code7-card.png', {type: 'image/png'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        try { await navigator.share({files: [file], title: 'CODE 7'}); } catch (e) {}
      } else el('btnDownloadCard').click();
    });
  };
  wireTabs();
}

/* =============== episode engine =============== */
let EP = null; // active episode state
function renderMeters() {
  el('meters').innerHTML = Object.keys(METERS).map(k => {
    const v = Math.max(0, EP.meters[k]);
    return `<div class="meter ${v <= 34 ? 'low' : ''}">${METERS[k]} — ${AR(v)}٪<div class="bar"><div class="fill" style="width:${v}%"></div></div></div>`;
  }).join('');
}
function startEpisode(season, ep) {
  EP = {season, ep, idx: 0, meters: {cas: 100, trust: 100, team: 100, prin: 100},
        wrongs: 0, points: 0, correctCount: 0, hintUsed: false, failed: false, timer: null, remain: 0,
        log: [], pendingChosen: null,
        snapshots: {}, sealedIdx: null, sealedByLiving: false, livingLost: 0};
  EP.sceneMode = SCENE_EPISODES.has(ep.id); // living scene is scoped to s3e1 only
  EP.vitalsKind = VITALS_KIND[ep.id] || null;
  EP.vitals = EP.vitalsKind ? 100 : null;
  el('vitalsLabel').textContent = EP.vitalsKind === 'psych' ? 'الحالة النفسية للمصاب' : 'حالة المصاب';
  el('vitalsPanel').classList.toggle('psych', EP.vitalsKind === 'psych');
  updateVitals();
  // living companions panel + live-weather flood risk for this run (both guarded)
  if (window.C7Living) { try { C7Living.start(ep, EP); } catch (e) {} }
  EP.wxRisk = 'low';
  if (window.C7Weather && ep.id.charAt(0) === 's' && ep.id.charAt(1) === '2') { try { EP.wxRisk = C7Weather.riskForEpisode(ep.id) || 'low'; } catch (e) {} }
  el('playTitle').textContent = `الموسم ${AR(season.num)} — الحلقة ${AR(ep.num)}`;
  show('scr-play');
  if (EP.sceneMode) { clearActionLayer(); sceneOn(); } else sceneOff();
  const rv = el('bgRain');
  if (rv) { const on = season.num === 2; rv.hidden = !on; if (on) { const pr = rv.play(); if (pr && pr.catch) pr.catch(() => {}); } else { rv.pause(); } }
  // ambience: per-episode bed from the sound-design map (WS2) + scene-establishing SFX
  const ambSpec = EP_AMB[ep.id];
  if (ambSpec) amb(ambSpec.a, ambSpec.v); else amb('wind', 0.38);
  playEpIntro(ep.id);
  renderMeters();
  const body = el('playBody'); body.innerHTML = '';
  // Samia's live-conditions briefing tops every flood-season episode (weather only)
  if (window.C7Weather && season.num === 2) {
    try { const wxDiv = document.createElement('div'); body.appendChild(wxDiv); C7Weather.renderBriefing(wxDiv, {context: 'episode'}); } catch (e) {}
  }
  if (season.num === 1) {
    const mStrip = document.createElement('div');
    mStrip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:2px 0 8px"><img src="assets/malak-approve.webp" alt="ملك" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">ملك معاك</b><div style="font-size:13px;color:var(--muted)">متطوعة الموسم الأول — هترد عليك بصوتها بعد قرارك</div></div></div>';
    body.appendChild(mStrip);
  }
  if (season.num === 2) {
    const gStrip = document.createElement('div');
    gStrip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:2px 0 8px"><img src="assets/gharam-approve.webp" alt="غرام" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">غرام معاك</b><div style="font-size:13px;color:var(--muted)">متطوعة الموسم الثاني — هترد عليك بصوتها بعد قرارك</div></div></div>';
    body.appendChild(gStrip);
  }
  if (season.num === 4) {
    const rStrip = document.createElement('div');
    rStrip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:2px 0 8px"><img src="assets/rahma-approve.webp" alt="رحمة" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">رحمة معاك</b><div style="font-size:13px;color:var(--muted)">متطوعة الموسم الرابع — هترد عليك بصوتها بعد قرارك</div></div></div>';
    body.appendChild(rStrip);
  }
  const introLines = [];
  const firstInSeason = !P.seen_seasons.includes(season.id);
  if (firstInSeason) { introLines.push(...season.introLines); P.seen_seasons.push(season.id); }
  introLines.push(...(ep.introLines || []));
  if (ep.scene) { if (!EP.sceneMode) sceneFig(body, `assets/scenes/${ep.id}.webp`); const sc = document.createElement('div'); sc.className = 'scene-txt'; sc.textContent = ep.scene; body.appendChild(sc); }
  const beginIntro = () => {
  const btn = document.createElement('button'); btn.className = 'btn btn-red'; btn.textContent = 'ابدأ الحلقة';
  btn.onclick = () => { snd('click'); btn.remove(); renderDecision(); };
  if (introLines.length) {
    // play Haneen's intro lines as stacked chat bubbles, one after another
    let step = 0;
    const playNext = () => {
      if (step >= introLines.length || !document.body.contains(btn)) return;
      const w = document.createElement('div'); body.insertBefore(w, btn);
      const aud = setBubble(w, introLines[step], 'haneen-focus.webp');
      const wait = Math.max(2400, introLines[step].text.length * 46);
      step++;
      if (aud) {
        let advanced = false, ended = false, minDone = false;
        const adv = () => { if (!advanced) { advanced = true; playNext(); } };
        const tryAdv = () => { if (ended && (minDone || aud._skipped)) adv(); };
        aud.onended = () => { ended = true; tryAdv(); };
        setTimeout(() => { minDone = true; tryAdv(); }, Math.min(wait, 2600));
        let fbTimer = setTimeout(adv, wait + 9000); // safety net only — the voice decides when we move on
        aud.onloadedmetadata = () => { clearTimeout(fbTimer); fbTimer = setTimeout(adv, (aud.duration || 0) * 1000 + 2500); };
        aud.addEventListener('playfailed', () => { clearTimeout(fbTimer); fbTimer = setTimeout(adv, wait); });
      } else {
        setTimeout(playNext, wait);
      }
    };
    body.appendChild(btn);
    playNext();
  } else {
    body.appendChild(btn);
  }
  };
  // cinematic season intro (Phase 1): first episode of a season opens with the
  // animated season card; the intro-lines flow starts when it finishes/skips
  if (firstInSeason && window.C7Intro) { try { C7Intro.play(season, beginIntro); } catch (e) { beginIntro(); } }
  else beginIntro();
  el('btnQuitEp').onclick = () => { stopEpTimer(); if (window.C7Living) { try { C7Living.stop(); } catch (e) {} } const r2 = el('bgRain'); if (r2) { r2.pause(); r2.hidden = true; } renderHome(); show('scr-home'); };
}
function stopEpTimer() { if (EP && EP.timer) { clearInterval(EP.timer); EP.timer = null; } stopHeartbeat(); stopLineAudio(); alarm(false); if (window.C7CPR) { try { C7CPR.stop(); } catch (e) {} } }

/* =============== casualty vitals (live state the player can see) =============== */
const VITALS_KIND = { s1e3: 'life', s1e4: 'life', s1e5: 'life', s2e3: 'life', s2e4: 'life', s2e5: 'psych', s3e4a: 'life', s3e4b: 'psych', s4e4: 'life' };
/* CPR full simulation (Mohamed 2026-12-10): decisions whose correct action IS
   CPR (episode id -> decision index). Picking the CPR action runs the full
   C7CPR sim in-scene first; the sim's outcome resolves the decision through
   the exact same applyOutcome path (revived = correct, died = incorrect with
   vitals at zero) — same points/meters/stars, no double-counting. */
const CPR_DECISIONS = { s1e3: 2, s2e3: 2 };
function updateVitals() {
  const p = el('vitalsPanel'); if (!p) return;
  if (!EP || EP.vitals == null) { p.classList.add('hidden'); return; }
  p.classList.remove('hidden');
  const v = Math.max(0, Math.round(EP.vitals));
  const fill = el('vitalsFill');
  fill.style.width = v + '%';
  fill.style.background = v >= 55 ? 'var(--ok)' : v >= 30 ? '#f5a623' : 'var(--bad)';
  p.classList.toggle('crit', v < 30);
  const meta = el('vitalsMeta');
  if (EP.vitalsKind === 'psych') {
    meta.textContent = 'التوتر: ' + (v >= 55 ? 'منخفض' : v >= 30 ? 'متوسط' : 'عالٍ جدًا');
  } else {
    const bpm = v >= 55 ? Math.round(72 + (100 - v) * 0.5) : Math.round(40 + v * 0.6);
    meta.textContent = bpm + ' نبضة/دقيقة';
    const ecg = el('vitalsEcg');
    ecg.style.animationDuration = v >= 55 ? '1s' : v >= 30 ? '0.6s' : '0.38s';
    ecg.style.stroke = v >= 55 ? '#2ecc71' : v >= 30 ? '#f5a623' : '#e63946';
  }
}

function renderDecision() {
  stopLineAudio();
  if (window.C7Hotspots) C7Hotspots.clearAll();
  const ep = EP.ep, d = ep.decisions[EP.idx];
  // decisive-moment replay: snapshot the full run state at the START of every
  // decision, so a failure can rewind to the exact decision that sealed it
  if (EP.snapshots) EP.snapshots[EP.idx] = {meters: {...EP.meters}, vitals: EP.vitals,
    points: EP.points, wrongs: EP.wrongs, correctCount: EP.correctCount, logLen: EP.log.length};
  EP.hintUsed = false;
  EP.vehActive = false;
  EP._cprSimPlayed = false; EP._cprJustSimmed = false; // fresh decision: the CPR sim may run (again after a decisive-replay rewind)
  const isAction = false; // s3e1 decision 2 renders as plain choice buttons like every other decision (owner's call, 2026-12-04): the vehicle-drag action was rejected and is no longer routed to — buildVehicleDecision below stays unused
  if (!isAction) clearActionLayer();
  renderMeters();
  /* full-screen episodes (Mohamed 2026-12-10/11): play inside the scene;
     s3e1's living-scene layer yields to the full-screen surface */
  if (window.C7FS && C7FS.has(ep.id)) { if (EP.sceneMode) sceneOff(); return C7FS.renderDecision(); }
  const body = el('playBody'); body.innerHTML = '';
  const diff = DIFFS[SETTINGS.difficulty];
  // a living image for every decision (scene mode: the live scene replaces the still)
  let decFig = null;
  if (!EP.sceneMode) decFig = sceneFig(body, `assets/scenes/${ep.id}-d${EP.idx + 1}.webp`);
  if ((ep.id === 's2e1' || ep.id === 's2e2') && Math.random() < 0.3) setTimeout(() => epSfx('sfx-ev-thunderclap', 0.30), 900);
  if (EP.idx === 0 && ep.scene) { const sc = document.createElement('div'); sc.className = 'scene-txt'; sc.textContent = ep.scene; body.appendChild(sc); }
  const q = document.createElement('div'); q.className = 'dec-prompt';
  q.textContent = `قرار ${AR(EP.idx + 1)} من ${AR(ep.decisions.length)}: ${d.prompt}`;
  body.appendChild(q);
  // timer
  let timerWrap = null, timerFill = null, timerNum = null;
  if (diff.secs > 0) {
    timerWrap = document.createElement('div'); timerWrap.className = 'timer-wrap';
    timerFill = document.createElement('div'); timerFill.className = 'timer-fill';
    timerWrap.appendChild(timerFill); body.appendChild(timerWrap);
    timerNum = document.createElement('div'); timerNum.className = 'timer-num'; body.appendChild(timerNum);
  }
  const optsWrap = document.createElement('div'); body.appendChild(optsWrap);
  if (isAction) {
    buildVehicleDecision(body, d);
  } else {
    const order = shuffle(d.options.map((t, i) => ({t, i})));
    const optBtns = {};
    order.forEach(o => {
      const b = document.createElement('button');
      b.className = 'opt'; b.textContent = o.t;
      b.onclick = () => chooseOption(o.i, b, optsWrap);
      // two-tap (Mohamed 2026-12-09): the text fallback follows the same rule
      // as the scene hotspots — first tap previews the action, second confirms
      if (window.C7TT) C7TT.arm(b, {key: 'ep:' + ep.id + ':' + EP.idx + ':' + o.i, action: o.t,
        valid: () => EP && EP.ep === ep && !b.disabled});
      optsWrap.appendChild(b);
      optBtns[o.i] = b;
    });
    // in-scene TAP hotspots (Phase 2): tapping the referent in the image picks the
    // same option through the exact same path; text buttons always remain as fallback
    if (window.C7Hotspots) {
      try {
        const pick = i => { const bb = optBtns[i]; if (bb && !bb.disabled) chooseOption(i, bb, optsWrap); };
        if (EP.sceneMode) C7Hotspots.attach({container: el('sceneStage'), epId: ep.id, decIdx: EP.idx, actions: d.options, onPick: pick});
        else if (decFig) C7Hotspots.attach({container: decFig, epId: ep.id, decIdx: EP.idx, actions: d.options, onPick: pick});
      } catch (e) {}
    }
    // «مشهد حي»: when in-scene hotspots exist, they are primary — demote the
    // text buttons behind a small toggle (fallback stays one tap away)
    try {
      if (window.C7Hotspots && C7Hotspots.has(ep.id, EP.idx)) {
        optsWrap.style.display = 'none';
        const tog = document.createElement('button');
        tog.className = 'btn btn-ghost small';
        tog.textContent = '✋ الاختيارات نصيًا';
        tog.style.marginTop = '10px';
        tog.onclick = () => {
          snd('click');
          const showOpts = optsWrap.style.display === 'none';
          optsWrap.style.display = showOpts ? '' : 'none';
          tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
        };
        body.insertBefore(tog, optsWrap);
      }
    } catch (e) {}
  }
  if (SETTINGS.difficulty === 'calm') {
    const hb2 = document.createElement('button');
    hb2.className = 'btn btn-ghost small'; hb2.style.marginTop = '12px'; hb2.textContent = '💡 تلميح (−٣ نقاط)';
    hb2.onclick = () => {
      EP.hintUsed = true; hb2.remove(); snd('click');
      const hint = pick([lineById('H-045'), lineById('H-046'), lineById('H-047')]);
      const w = document.createElement('div'); w.style.marginTop = '12px'; body.appendChild(w);
      setBubble(w, hint, 'haneen-focus.webp');
    };
    body.appendChild(hb2);
  }
  // feedback placeholder
  const fb = document.createElement('div'); fb.className = 'feedback'; fb.id = 'epFeedback'; body.appendChild(fb);
  // timer run
  if (diff.secs > 0) {
    EP.remain = diff.secs * 10; // tenths
    heartbeat('normal');
    EP.timer = setInterval(() => {
      EP.remain--;
      if (EP.vitals != null) {
        EP.vitals = Math.max(0, EP.vitals - (SETTINGS.difficulty === 'nightmare' ? 0.16 : 0.09) * (EP.wxRisk === 'high' ? 1.5 : EP.wxRisk === 'watch' ? 1.25 : 1));
        updateVitals();
        alarm(EP.vitals < 30 && EP.vitals > 0);
        if (EP.vitals <= 0) { stopEpTimer(); snd('flatline'); if (EP.vehActive) resolveVehicle(false, true); else chooseOption(-1, null, optsWrap); return; }
      }
      const frac = EP.remain / (diff.secs * 10);
      if (timerFill) { timerFill.style.width = (frac * 100) + '%'; timerFill.style.background = frac < 0.25 ? 'var(--bad)' : 'var(--red)'; }
      if (timerNum) timerNum.textContent = Math.ceil(EP.remain / 10) + 's';
      heartbeat(frac > 0.5 ? 'normal' : frac > 0.25 ? 'slow' : 'dying');
      if (EP.remain <= 0) { stopEpTimer(); snd('flatline'); if (EP.vehActive) resolveVehicle(false, true); else chooseOption(-1, null, optsWrap); }
    }, 100);
  }
}
function chooseOption(chosen, btn, optsWrap) {
  EP.pendingChosen = chosen;
  if (window.C7Hotspots) C7Hotspots.clearAll();
  if (window.C7TT) C7TT.clear(); // drop any text-option two-tap preview (incl. timeout path)
  stopEpTimer();
  const d = EP.ep.decisions[EP.idx];
  const timedOut = chosen === -1;
  const correct = !timedOut && chosen === d.correct;
  // mark options
  [...optsWrap.children].forEach(b => {
    b.disabled = true;
    const txt = b.textContent;
    const origIdx = d.options.indexOf(txt);
    if (origIdx === d.correct) { b.classList.add('picked-ok'); b.insertAdjacentHTML('beforeend', ' <span class="tag" style="color:var(--ok)">✓ الصح</span>'); }
    else if (b === btn) { b.classList.add('picked-bad'); b.insertAdjacentHTML('beforeend', ' <span class="tag" style="color:var(--bad)">✗ اختيارك</span>'); }
    else b.classList.add('dim');
  });
  /* CPR decisions: choosing to start CPR runs the FULL simulation in-scene
     before the outcome resolves — the player's own hands decide whether this
     casualty lives. The sim awards nothing itself; its verdict flows into
     the unchanged applyOutcome below (revived -> correct; died -> incorrect
     with the casualty's vitals at zero, so the episode's own «فقدناه» +
     decisive-moment replay path fires exactly as designed). */
  if (correct && window.C7CPR && CPR_DECISIONS[EP.ep.id] === EP.idx && !EP._cprSimPlayed) {
    EP._cprSimPlayed = true;
    const host = document.createElement('div');
    if (window.C7FS && C7FS.has(EP.ep.id)) host.className = 'fs-cpr-host';
    const fbEl = el('epFeedback');
    if (fbEl && fbEl.parentNode) fbEl.parentNode.insertBefore(host, fbEl); else el('playBody').appendChild(host);
    /* هنا is the CPR volunteer everywhere the sim runs (Mohamed 2026-12-20):
       her face/name/real voice coach the sim; the episode's own season
       volunteer still owns the decision reaction around it. */
    C7CPR.start(host, { variant: 'episode', syncVitals: true,
      speaker: {name: 'هنا — متطوعة الإنعاش', neutral: 'hana-calm.webp', serious: 'hana-warning.webp', proud: 'hana-approve.webp', celebrate: 'hana-celebrate.webp'}
    }, res => {
      EP._cprJustSimmed = true; // the sim WAS the visible consequence — don't replay the spec animation too
      if (host.className === 'fs-cpr-host') host.remove(); // FS overlay must yield to feedback + next
      if (res.outcome === 'revived') applyOutcome(true, false);
      else { if (EP.vitals != null) EP.vitals = 0; applyOutcome(false, false); }
    });
    try { host.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
    return;
  }
  applyOutcome(correct, timedOut);
}
/* the vehicle action (s3e1 decision 2) resolves through the exact same outcome path as a card pick */
function resolveVehicle(success, timedOut) {
  if (!EP || EP.vehDone) return;
  EP.vehDone = true; EP.vehActive = false;
  EP.pendingChosen = null; // action resolution: no option index was picked
  stopEpTimer();
  document.querySelectorAll('.scene-veh').forEach(n => n.classList.add('placed'));
  applyOutcome(!!success, !!timedOut);
}
/* shared outcome: points, meters, vitals, feedback line, fail checks, next button.
   Used by card picks (chooseOption) and by the vehicle action (resolveVehicle) alike. */
function applyOutcome(correct, timedOut) {
  const d = EP.ep.decisions[EP.idx];
  // WS4 decision log (foundation for the debrief + review queue): no behaviour change
  if (EP.log) EP.log.push({epId: EP.ep.id, decN: d.n || (EP.idx + 1), prompt: d.prompt,
    chosenIdx: EP.pendingChosen == null ? null : EP.pendingChosen,
    correctIdx: d.correct, correct: !!correct, timedOut: !!timedOut});
  const diff = DIFFS[SETTINGS.difficulty];
  let gained = 0;
  if (correct) {
    gained = 10;
    if (diff.secs > 0) gained += Math.round(5 * Math.max(0, EP.remain) / (diff.secs * 10));
    if (EP.hintUsed) gained = Math.max(0, gained - 3);
    EP.points += gained; EP.correctCount++;
    snd('correct');
  } else {
    EP.wrongs++;
    EP.meters[d.meter] = Math.max(0, EP.meters[d.meter] - 34);
    if (!timedOut) snd('wrong');
    if (EP.vitalsKind === 'life') { if (!timedOut) { sfx(Math.random() < 0.6 ? 'scream' : 'gasp', 0.85); sfx('impact', 0.45); } else sfx('gasp', 0.6); }
    else if (EP.vitalsKind === 'psych' && !timedOut) sfx('gasp', 0.7);
    renderMeters();
  }
  // WS2: physical-event SFX for this episode's outcome, where one matches
  const ocSfx = EP_OUTCOME_SFX[EP.ep.id];
  if (ocSfx) (correct ? (ocSfx.ok || []) : (ocSfx.bad || [])).forEach(([n, v]) => epSfx(n, v));
  let vitalsDead = false;
  if (EP.vitals != null) {
    EP.vitals = Math.max(0, Math.min(100, EP.vitals + (correct ? 6 : -16)));
    updateVitals();
    vitalsDead = EP.vitals <= 0;
    // casualty deterioration beat: a radio call goes out as the casualty slips
    if (!correct && !vitalsDead && EP.vitals <= 35) epSfx('sfx-ev-radio', 0.25);
  }
  // living companions (Phase-expansion): the same outcome moves their states too
  if (window.C7Living) { try { C7Living.onOutcome(correct, EP); } catch (e) {} }
  if (vitalsDead) { alarm(false); snd('flatline'); }
  const fb = el('epFeedback');
  const line = timedOut ? pick([lineById('H-040'), lineById('H-041')]) : (correct ? d.okLine : d.badLine);
  const fbAud = setBubble(fb, line, correct ? 'haneen-proud.webp' : 'haneen-serious.webp');
  const info = document.createElement('p');
  info.style.cssText = 'font-weight:800; margin:10px 2px 0';
  if (window.C7FS && C7FS.has(EP.ep.id)) info.className = 'fs-info-hide';
  info.textContent = correct ? `قرار صح ✅ +${AR(gained)} نقطة` : (timedOut ? 'الوقت خلص ⏱ القرار ده راح عليك' : 'قرار غلط ✗ العدادات اتأثرت');
  fb.appendChild(info);
  if (vitalsDead) info.textContent = EP.vitalsKind === 'psych' ? 'الحالة النفسية انهارت تمامًا… الحلقة انتهت' : 'حالة المصاب وصلت صفر… فقدناه';
  // fail conditions
  const meterDead = Object.values(EP.meters).some(v => v <= 0);
  const nightmareFail = SETTINGS.difficulty === 'nightmare' && EP.wrongs >= 2;
  // decisive-moment replay: the first outcome that seals the episode's fate
  if ((meterDead || nightmareFail || vitalsDead) && EP.sealedIdx == null) EP.sealedIdx = EP.idx;
  const next = document.createElement('button');
  next.className = 'btn ' + ((meterDead || nightmareFail || vitalsDead) ? 'btn-dark' : 'btn-red');
  const isLast = EP.idx >= EP.ep.decisions.length - 1;
  next.textContent = (meterDead || nightmareFail || vitalsDead) ? 'شوف نتيجة الحلقة' : isLast ? 'خلاصة الحلقة' : 'القرار اللي بعده';
  next.onclick = () => {
    snd('click');
    if (meterDead || nightmareFail || vitalsDead) return finishEpisode(true);
    if (isLast) return finishEpisode(false);
    EP.idx++; renderDecision();
  };
  fb.appendChild(next);
  /* visual consequence («النتيجة المرئية», S1E4 pilot): when a consequence
     spec exists for this decision, the scene itself plays what the choice
     did, and the next button waits for BOTH the feedback voice line and
     the consequence animation. Episodes without specs behave exactly as
     before (voice gate only). */
  let consFound = null;
  const cprSimmed = !!EP._cprJustSimmed; EP._cprJustSimmed = false;
  try {
    if (window.C7FS && C7FS.has(EP.ep.id) && !cprSimmed) {
      consFound = { fs: true, f: { spec: { dur: 2400 } } };
    } else if (window.C7Consequences && !cprSimmed) {
      const f2 = C7Consequences.specFor(EP.ep.id, EP.idx, EP.pendingChosen, !!timedOut);
      let figEl = el('playBody') && el('playBody').querySelector('.scene-fig');
      if (!figEl && EP.sceneMode) figEl = sceneConsFig();
      if (f2 && figEl) consFound = { f: f2, fig: figEl };
    }
  } catch (e) { consFound = null; }
  let audDone = !fbAud, consDone = !consFound;
  const tryUnlock = () => { if (audDone && consDone) next.disabled = false; };
  if (fbAud || consFound) {
    next.disabled = true;
    if (fbAud) {
      const audFinish = () => { if (!audDone) { audDone = true; tryUnlock(); } };
      fbAud.onended = audFinish;
      fbAud.addEventListener('playfailed', () => setTimeout(audFinish, Math.max(2400, (LINES[line] || '').length * 46)));
      setTimeout(audFinish, (isFinite(fbAud.duration) && fbAud.duration ? fbAud.duration * 1000 : 9000) + 2500);
    }
    if (consFound) {
      try {
        if (consFound.fs) C7FS.playConsequence(EP.pendingChosen, !!timedOut, () => { consDone = true; tryUnlock(); });
        else C7Consequences.play(consFound.fig, consFound.f, { avatarEl: fb, onDone: () => { consDone = true; tryUnlock(); } });
        /* absolute safety: an animation can never trap the player */
        setTimeout(() => { consDone = true; tryUnlock(); }, consFound.f.spec.dur + 4000);
      } catch (e) { consDone = true; tryUnlock(); }
    }
  }
}
/* =============== decisive-moment replay (إعادة اللحظة الحاسمة) ===============
   When a casualty is lost or the episode fails, offer a teaching recap of the
   exact decision that sealed the outcome, then rewind the run to that decision
   (state restored from the per-decision snapshot) and let the player retry. */
function sealedDecisionIdx() {
  if (!EP) return null;
  if (EP.sealedIdx != null && EP.snapshots && EP.snapshots[EP.sealedIdx]) return EP.sealedIdx;
  // fallback: the last wrong / timed-out decision in this run's log
  const wrong = (EP.log || []).filter(en => !en.correct);
  if (wrong.length) { const idx = (wrong[wrong.length - 1].decN || 1) - 1; if (EP.snapshots && EP.snapshots[idx]) return idx; }
  return null;
}
function offerReplayButton(parent) {
  const idx = sealedDecisionIdx();
  if (idx == null) return;
  const b = document.createElement('button');
  b.className = 'btn btn-gold'; b.id = 'btnDecisiveReplay';
  b.textContent = '⏪ إعادة اللحظة الحاسمة — شوف القرار اللي حسم النتيجة';
  b.onclick = () => { snd('click'); showReplayRecap(idx); };
  parent.appendChild(b);
}
function showReplayRecap(idx) {
  stopEpTimer(); alarm(false);
  const ep = EP.ep, d = ep.decisions[idx];
  const entry = (EP.log || []).find(en => (en.decN || 0) === idx + 1) || {};
  const body = el('playBody'); body.innerHTML = '';
  const head = document.createElement('div'); head.className = 'card';
  head.innerHTML = '<h3>⏪ اللحظة الحاسمة — قرار ' + AR(idx + 1) + '</h3>' +
    '<p style="line-height:2; margin:6px 0">' + esc(d.prompt) + '</p>';
  body.appendChild(head);
  const w = document.createElement('div'); w.style.marginTop = '12px'; body.appendChild(w);
  const chosenTxt = entry.timedOut ? 'الوقت خلص من غير ما تختار — والتردد في اللحظات دي بيحسم زي القرار الغلط.'
    : (entry.chosenIdx != null && d.options[entry.chosenIdx]) ? 'قرارك كان: «' + d.options[entry.chosenIdx] + '»' : '';
  const teach = (d.okLine && d.okLine.text) ? d.okLine.text : '';
  setBubble(w, {id: '', text: (chosenTxt ? chosenTxt + '\n' : '') +
    'الاختيار اللي كان هيغيّر النتيجة: «' + d.options[d.correct] + '».' + (teach ? '\n' + teach : '')}, 'haneen-serious.webp');
  const rb = document.createElement('button'); rb.className = 'btn btn-red'; rb.id = 'btnReplayRetry';
  rb.textContent = '🔁 ارجع للقرار ده وحاول تاني';
  rb.onclick = () => { snd('click'); restoreFromSnapshot(idx); };
  body.appendChild(rb);
  const hb = document.createElement('button'); hb.className = 'btn btn-ghost'; hb.textContent = 'رجوع للرحلة';
  hb.onclick = () => { if (window.C7Living) C7Living.stop(); renderHome(); show('scr-home'); };
  body.appendChild(hb);
}
function restoreFromSnapshot(idx) {
  const snap = EP.snapshots && EP.snapshots[idx];
  if (!snap) { startEpisode(EP.season, EP.ep); return; }
  EP.meters = {...snap.meters};
  EP.vitals = snap.vitals;
  EP.points = snap.points; EP.wrongs = snap.wrongs; EP.correctCount = snap.correctCount;
  EP.log.length = snap.logLen;
  EP.idx = idx; EP.failed = false; EP.sealedIdx = null; EP.sealedByLiving = false; EP.livingLost = 0;
  EP.pendingChosen = null;
  // living companions rewind with the run (fresh states, as at that decision)
  if (window.C7Living) { try { C7Living.start(EP.ep, EP); } catch (e) {} }
  // restore the season-2 rain bed that finishEpisode paused
  const rv = el('bgRain');
  if (rv) { const on = EP.season.num === 2; rv.hidden = !on; if (on) { const pr = rv.play(); if (pr && pr.catch) pr.catch(() => {}); } }
  const ambSpec = EP_AMB[EP.ep.id];
  if (ambSpec) amb(ambSpec.a, ambSpec.v); else amb('wind', 0.38);
  updateVitals(); renderMeters();
  renderDecision();
}

async function finishEpisode(failed) {
  const rvF = el('bgRain'); if (rvF) { rvF.pause(); rvF.hidden = true; }
  stopEpTimer(); ambStop(); alarm(false);
  const ep = EP.ep;
  // freeze the living companions and keep their outcome line for the summary
  let livingSummary = '';
  if (window.C7Living) { try { livingSummary = (typeof C7Living.summaryHTML === 'function') ? C7Living.summaryHTML() : ''; C7Living.stop(); } catch (e) {} }
  const body = el('playBody'); body.innerHTML = '';
  const wrap = document.createElement('div'); body.appendChild(wrap);
  if (failed) {
    EP.failed = true;
    if (window.C7FS && C7FS.has(ep.id)) { C7FS.renderFail(); return; }
    setBubble(wrap, lineById('H-064'), 'haneen-serious.webp');
    const box = document.createElement('div'); box.className = 'fail-box';
    box.innerHTML = `<div class="big">💔</div><p style="line-height:1.9">الحلقة وقفت هنا — ${SETTINGS.difficulty === 'nightmare' && EP.wrongs >= 2 ? 'غلطتين في مستوى الكابوس بيعيدوا الحلقة.' : 'عداد من العدادات وصل صفر.'}<br>المحاولة دي مش هتتحسب. راجع وارجع أقوى.</p>`;
    body.appendChild(box);
    const r = document.createElement('button'); r.className = 'btn btn-red'; r.textContent = 'إعادة الحلقة';
    r.onclick = () => startEpisode(EP.season, ep);
    const h = document.createElement('button'); h.className = 'btn btn-ghost'; h.textContent = 'رجوع للرحلة';
    h.onclick = () => { renderHome(); show('scr-home'); };
    body.appendChild(r); offerReplayButton(body); body.appendChild(h);
    return;
  }
  // stars
  let stars = EP.correctCount === 3 ? 3 : EP.correctCount === 2 ? 2 : EP.correctCount === 1 ? 1 : 0;
  const minMeter = Math.min(...Object.values(EP.meters));
  if (stars === 3 && minMeter <= 34) stars = 2;
  if (stars === 2 && minMeter <= 34 && EP.correctCount === 2) stars = 1;
  const oldRank = rankFor(totalPoints());
  const prev = P.episodes[ep.id];
  const rating0 = careerRating(EP.correctCount, ep.decisions.length, minMeter, EP.hintUsed);
  const improved = !prev || EP.points > prev.points;
  if (improved) P.episodes[ep.id] = {stars: Math.max(stars, prev ? prev.stars : 0), points: EP.points, rating: Math.max(rating0, prev && prev.rating ? prev.rating : 0)};
  else if (prev) { if (stars > prev.stars) prev.stars = stars; if (rating0 > (prev.rating || 0)) prev.rating = rating0; }
  if (ep.id === 's3e2') s3AssignPath(); // the branch event just happened — the first path is drawn now
  const nx = nextEpisodeId(ep.id);
  if (nx && (!prev || improved || P.current_ep === ep.id)) P.current_ep = nx;
  const streakLine = touchStreak();
  // WS4: every wrong / timed-out decision of this run enters the spaced-retrieval queue
  (EP.log || []).forEach(en => { if (!en.correct) queueReview(en.epId, en.decN); });
  saveLearning();
  await syncUp();
  const newRank = rankFor(totalPoints());
  const rating = rating0;
  const seasonEnd = !nx || nx.slice(0, 2) !== ep.id.slice(0, 2);
  /* full-screen pilot: episode end = image cards + interaction, no article */
  if (window.C7FS && C7FS.has(ep.id)) {
    const outroFs = ep.outroLines && ep.outroLines.length ? ep.outroLines[0] : null;
    const starLineFs = stars === 3 ? lineById('H-060') : stars === 2 ? lineById('H-061') : stars === 1 ? lineById('H-062') : lineById('H-063');
    const lastEpFs = EP.season.episodes[EP.season.episodes.length - 1];
    C7FS.renderEnd({ stars, rating, improved, nx, outro: outroFs, starLine: starLineFs,
      streakLine, newRank, oldRank, livingSummary, seasonEnd,
      golden: ep.golden || null,
      oath: (ep.id === 's1e6' && EP.season.oath) ? EP.season.oath.filter(o => !['H-170', 'H-174'].includes(o.id)) : null,
      discuss: (lastEpFs && lastEpFs.id === ep.id && EP.season.discuss) ? EP.season.discuss : null });
    if (window.C7Career) { try { C7Career.record(ep, rating, stars, EP.meters, !prev); } catch (e) {} }
    (EP_OUTRO_SFX[ep.id] || []).forEach(([n, v]) => epSfx(n, v));
    snd('success'); if (stars >= 2) sfx('cheer', 0.45);
    return;
  }
  // outro lines + summary
  const outro = ep.outroLines && ep.outroLines.length ? ep.outroLines[0] : null;
  const starLine = stars === 3 ? lineById('H-060') : stars === 2 ? lineById('H-061') : stars === 1 ? lineById('H-062') : lineById('H-063');
  setBubble(wrap, outro || starLine, stars >= 2 ? 'haneen-celebrate.webp' : 'haneen-welcome.webp');
  const sum = document.createElement('div'); sum.className = 'card';
  sum.innerHTML = `<div class="stars-big">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="summary-nums">
      <div class="stat"><b>${AR(EP.points)}</b><span>نقطة في المحاولة</span></div>
      <div class="stat"><b>${AR(EP.correctCount)} / ${AR(ep.decisions.length)}</b><span>قرارات صح</span></div>
      <div class="stat"><b>${AR(totalPoints())}</b><span>إجمالي نقاطك</span></div>
    </div>
    <p style="margin:12px 0 0; font-weight:800">🎖 تقييم المسيرة: ${AR(rating)} / ١٠ — ${careerTitle(rating)}</p>
    ${seasonEnd && !isOwner() ? '<p style="color:var(--gold,#c9a44e); margin:8px 0 0">🏁 خلّصت موسم كامل! خد استراحة وارجع بكرة — الاستمرارية بتزوّد الستريك.</p>' : ''}
    ${improved ? '<p style="color:var(--ok); font-weight:700; margin:10px 0 0">دي أحسن محاولة ليك في الحلقة دي ✅</p>' : '<p style="color:var(--muted); margin:10px 0 0">نتيجتك المحفوظة أعلى من المحاولة دي — العب تاني وحسّنها.</p>'}`;
  if (livingSummary) { const lp = document.createElement('p'); lp.style.cssText = 'font-weight:800; margin:10px 0 0'; lp.textContent = livingSummary; sum.appendChild(lp); }
  body.appendChild(sum);
  renderMetersInto(sum);
  // WS4: structured debrief «الخلاصة» — every decision, what happened, and why
  if (EP.log && EP.log.length) {
    const dc2 = document.createElement('div'); dc2.className = 'card debrief-card';
    // decision path strip: the run as a journey of nodes, not a list (v11 immersion)
    const dbNodes = '<div class="db-nodes">' + EP.log.map((en, ni) =>
      (ni ? `<span class="db-link${en.correct ? ' ok' : ''}"></span>` : '') +
      `<span class="db-node ${en.timedOut ? 'to' : en.correct ? 'ok' : 'bad'}">${en.timedOut ? '⏱' : en.correct ? '✓' : '✗'}</span>`).join('') + '</div>' +
      '<p class="db-cap">مسار قراراتك في الحلقة دي — كل عقدة هي قرار اتاخد، ومراجعته بالتفصيل تحت.</p>';
    dc2.innerHTML = '<h3>📝 الخلاصة — راجع قراراتك</h3>' + dbNodes + EP.log.map(en => {
      const dd = findDecision(en.epId, en.decN) || EP.ep.decisions[en.decN - 1];
      if (!dd) return '';
      const fbTxt = en.correct ? (dd.okLine && dd.okLine.text) : (dd.badLine && dd.badLine.text);
      const res = en.timedOut ? '⏱ الوقت خلص' : en.correct ? '✅ صح' : '✗ غلط';
      const short = en.prompt.length > 90 ? en.prompt.slice(0, 90) + '…' : en.prompt;
      return `<div class="debrief-row"><div class="debrief-head"><span>${esc(short)}</span><b>${res}</b></div>` +
        (!en.correct ? `<p class="debrief-correct">الصح: ${esc(dd.options[dd.correct])}</p>` : '') +
        (fbTxt ? `<p class="debrief-why">${esc(fbTxt)}</p>` : '') + '</div>';
    }).join('');
    // one self-commitment tap — light, optional, never blocks finishing the episode
    const cm = document.createElement('div'); cm.className = 'commit-box';
    cm.innerHTML = '<p style="font-weight:800; margin:10px 0 4px">حاجة واحدة هعملها بشكل مختلف المرة الجاية:</p>';
    const cmRow = document.createElement('div');
    COMMITMENTS.forEach((c, ci) => {
      const b = document.createElement('button');
      b.className = 'commit-chip' + (LEARNING.debrief[ep.id] === ci ? ' on' : '');
      b.textContent = c;
      b.onclick = () => {
        LEARNING.debrief[ep.id] = ci; saveLearning(); snd('click');
        cmRow.querySelectorAll('.commit-chip').forEach((x, xi) => x.classList.toggle('on', xi === ci));
      };
      cmRow.appendChild(b);
    });
    cm.appendChild(cmRow);
    dc2.appendChild(cm);
    body.appendChild(dc2);
  }
  if (ep.card) {
    const kc = document.createElement('div'); kc.className = 'know-card';
    kc.innerHTML = `<h4>📖 بطاقة معرفة جديدة: ${esc(ep.card.title)}</h4><ul>${ep.card.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul><p style="font-size:12.5px; color:#c9a44e; margin:8px 0 0">اتحفظت في مكتبة المعرفة بتاعتك.</p>`;
    body.appendChild(kc);
  }
  if (ep.golden) {
    const gc = document.createElement('div'); gc.className = 'card review-card';
    gc.innerHTML = `<div class="rv"><span>السطر الذهبي</span><p class="gold-line">${esc(ep.golden)}</p></div>`;
    body.appendChild(gc);
  }
  // open discussion question at a season finale (data-driven: season.discuss)
  const lastEp = EP.season.episodes[EP.season.episodes.length - 1];
  if (lastEp && lastEp.id === ep.id && EP.season.discuss) {
    const dc = document.createElement('div'); dc.className = 'card';
    dc.innerHTML = `<h3>💬 سؤال نقاش مفتوح</h3><p style="line-height:2; margin:6px 0">${esc(EP.season.discuss)}</p>`;
    body.appendChild(dc);
  }
  if (EP.season.num === 1) {
    const mw = document.createElement('div'); mw.style.marginTop = '12px'; body.appendChild(mw);
    setBubble(mw, {id: null, text: stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.'}, stars >= 2 ? 'malak-celebrate.webp' : 'malak-calm.webp');
    const _mw = mw.querySelector('.who'); if (_mw) _mw.textContent = 'ملك — متطوعة الموسم الأول';
    const _mi = mw.querySelector('.haneen-row img'); if (_mi) _mi.alt = 'ملك';
  }
  if (EP.season.num === 2) {
    const gw = document.createElement('div'); gw.style.marginTop = '12px'; body.appendChild(gw);
    setBubble(gw, {id: null, text: stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.'}, stars >= 2 ? 'gharam-celebrate.webp' : 'gharam-calm.webp');
    const _gw = gw.querySelector('.who'); if (_gw) _gw.textContent = 'غرام — متطوعة الموسم الثاني';
    const _gi = gw.querySelector('.haneen-row img'); if (_gi) _gi.alt = 'غرام';
  }
  if (EP.season.num === 4) {
    const rw = document.createElement('div'); rw.style.marginTop = '12px'; body.appendChild(rw);
    setBubble(rw, {id: null, text: stars >= 2 ? 'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.' : 'حلقة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.'}, stars >= 2 ? 'rahma-celebrate.webp' : 'rahma-calm.webp');
    const _rw = rw.querySelector('.who'); if (_rw) _rw.textContent = 'رحمة — متطوعة الموسم الرابع';
    const _ri = rw.querySelector('.haneen-row img'); if (_ri) _ri.alt = 'رحمة';
  }
  if (streakLine) { const w2 = document.createElement('div'); w2.style.marginTop = '12px'; body.appendChild(w2); setBubble(w2, streakLine, 'haneen-celebrate.webp'); }
  if (newRank !== oldRank) {
    const w3 = document.createElement('div'); w3.style.marginTop = '12px'; body.appendChild(w3);
    const rl = newRank === 'متطوع نشط' ? lineById('H-070') : newRank === 'مسعف ميداني' ? lineById('H-071') : lineById('H-072');
    setBubble(w3, rl, 'haneen-celebrate.webp');
    snd('success');
  }
  // season oath after s1e6
  if (ep.id === 's1e6' && EP.season.oath) {
    const oc = document.createElement('div'); oc.className = 'card';
    oc.innerHTML = '<h3>وعد الموسم الأول</h3>' + EP.season.oath.filter(o => !['H-170', 'H-174'].includes(o.id)).map(o => `<p style="line-height:2; margin:6px 0">✋ ${o.text}</p>`).join('');
    body.appendChild(oc);
  }
  if (window.C7Career) { try { C7Career.record(ep, rating, stars, EP.meters, !prev); } catch (e) {} }
  // a companion casualty was lost on a passed episode: still offer the replay
  if (EP.livingLost > 0) {
    const lw = document.createElement('div'); lw.className = 'card';
    lw.innerHTML = '<p style="line-height:2; margin:0">الحلقة عدّت، بس فقدنا مصاب من اللي كانوا معاك في المشهد. تقدر ترجع للحظة اللي اتحسمت فيها حالته وتتعلم منها.</p>';
    body.appendChild(lw);
    offerReplayButton(body);
  }
  const done = document.createElement('button'); done.className = 'btn btn-red'; done.textContent = nx ? 'كمّل الرحلة' : 'رجوع للرحلة';
  done.onclick = () => { renderHome(); show('scr-home'); };
  body.appendChild(done);
  (EP_OUTRO_SFX[ep.id] || []).forEach(([n, v]) => epSfx(n, v)); // WS2 episode outro beat
  snd('success'); if (stars >= 2) sfx('cheer', 0.45);
}
function renderMetersInto(parent) {
  const m = document.createElement('div'); m.className = 'meters'; m.style.marginTop = '14px';
  m.innerHTML = Object.keys(METERS).map(k => {
    const v = Math.max(0, EP.meters[k]);
    return `<div class="meter ${v <= 34 ? 'low' : ''}">${METERS[k]} — ${AR(v)}٪<div class="bar"><div class="fill" style="width:${v}%"></div></div></div>`;
  }).join('');
  parent.appendChild(m);
}

/* =============== living scene mode — s3e1 «البلاغ» only ===============
   The episode plays INSIDE the tanker scene: full-bleed photo, animated
   smoke / emergency-light glow / embers, Haneen standing in the scene,
   dialogue + decisions overlaid as plain choice buttons — decision 2
   included (a vehicle-drag action for it was built, rejected by the owner,
   and unrouted on 2026-12-04; its code remains below, unused).
   All texts, voices, meters and outcome logic come
   from the episode data unchanged (applyOutcome is shared with cards).
   Anchors are image fractions run through a cover-fit transform, so the
   target zone/vehicle/danger zone track the photo at any screen aspect. */
const SCENE_EPISODES = new Set(['s3e1']);
const SCENE_IMG = {w: 1600, h: 900, focalX: 0.60, focalY: 0.40};
const VEH_ZONE = {fx: .565, fy: .550, rx: .040, ry: .052}; // the fend-off spot: on the road before the tanker, off the spill, at a safe distance
const VEH_DANGER = {cx: .630, cy: .400, rx: .170, ry: .115}; // tanker body + spill core — parking in/near it is danger
const VEH_HOME = {fx: .620, fy: .905}; // staging point on the near road
function vehWidthFrac(fy) { return 0.098 + Math.max(0, fy - 0.52) * 0.17; } // perspective: the vehicle grows as it comes nearer
let SCENE_ON = false;

function sceneTransform() {
  const st = el('sceneStage'); const r = st.getBoundingClientRect();
  const s = Math.max(r.width / SCENE_IMG.w, r.height / SCENE_IMG.h);
  const w = SCENE_IMG.w * s, h = SCENE_IMG.h * s;
  let ox = SCENE_IMG.focalX * w - r.width / 2; ox = Math.max(0, Math.min(w - r.width, ox));
  let oy = SCENE_IMG.focalY * h - r.height / 2; oy = Math.max(0, Math.min(h - r.height, oy));
  return {w, h, ox, oy, rw: r.width, rh: r.height};
}
function fracToPx(fx, fy, t) { return {x: fx * t.w - t.ox, y: fy * t.h - t.oy}; }
function pxToFrac(px, py, t) { return {fx: (px + t.ox) / t.w, fy: (py + t.oy) / t.h}; }

function buildSceneFx() {
  const smoke = el('sceneSmoke'); smoke.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div'); p.className = 'sc-puff';
    const sz = 60 + Math.random() * 80;
    p.style.width = sz + 'px'; p.style.height = (sz * .62) + 'px';
    p.style.setProperty('--drift', (Math.random() * 60 - 10) + 'px');
    p.style.animationDuration = (7 + Math.random() * 5) + 's';
    p.style.animationDelay = (-Math.random() * 9) + 's';
    p.dataset.fx = .56 + Math.random() * .16; p.dataset.fy = .30 + Math.random() * .05;
    smoke.appendChild(p);
  }
  const emb = el('sceneEmbers'); emb.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div'); p.className = 'sc-ember';
    const sz = 3 + Math.random() * 3.5;
    p.style.width = sz + 'px'; p.style.height = sz + 'px';
    p.style.setProperty('--drift', (Math.random() * 44 - 22) + 'px');
    p.style.animationDuration = (2.6 + Math.random() * 2.6) + 's';
    p.style.animationDelay = (-Math.random() * 4) + 's';
    p.dataset.fx = .52 + Math.random() * .2; p.dataset.fy = .44 + Math.random() * .04;
    emb.appendChild(p);
  }
}
function layoutScene() {
  if (!SCENE_ON) return;
  const t = sceneTransform();
  const bg = el('sceneBg');
  bg.style.width = t.w + 'px'; bg.style.height = t.h + 'px';
  bg.style.left = (-t.ox) + 'px'; bg.style.top = (-t.oy) + 'px';
  const truck = fracToPx(.285, .275, t); // the fire truck's light bar in the photo
  document.querySelectorAll('.sc-glow').forEach(g => { g.style.left = (truck.x - 90) + 'px'; g.style.top = (truck.y - 60) + 'px'; });
  document.querySelectorAll('.sc-puff, .sc-ember').forEach(p => {
    const pt = fracToPx(parseFloat(p.dataset.fx), parseFloat(p.dataset.fy), t);
    p.style.left = (pt.x - p.offsetWidth / 2) + 'px'; p.style.top = (pt.y - p.offsetHeight / 2) + 'px';
  });
  document.querySelectorAll('.scene-veh-ring').forEach(r => {
    const pt = fracToPx(VEH_ZONE.fx, VEH_ZONE.fy, t);
    r.style.left = pt.x + 'px'; r.style.top = (pt.y - 4) + 'px';
    r.style.width = (VEH_ZONE.rx * 2 * t.w) + 'px'; r.style.height = (VEH_ZONE.ry * t.h) + 'px';
  });
  document.querySelectorAll('.scene-veh-ghost').forEach(g => {
    const pt = fracToPx(VEH_ZONE.fx, VEH_ZONE.fy, t);
    g.style.left = pt.x + 'px'; g.style.top = pt.y + 'px';
    g.style.width = (vehWidthFrac(VEH_ZONE.fy) * t.w) + 'px';
  });
  if (EP && EP.vehState && EP.vehState.node) {
    const v = EP.vehState;
    const pt = fracToPx(v.fx, v.fy, t);
    v.node.style.left = pt.x + 'px'; v.node.style.top = pt.y + 'px';
    v.node.style.width = (vehWidthFrac(v.fy) * t.w) + 'px';
    v.node.style.transform = 'translate(-50%,-100%) rotate(' + (v.parked ? -7 : 0) + 'deg)';
  }
}
/* visual consequences in scene mode (rollout, 2026-12-10): the stage has no
   .scene-fig, so the consequence canvas gets a wrapper matched to the live
   backdrop's exact geometry — spec anchors stay in image fractions and the
   stage's overflow clips the off-window parts. Cleared at each outcome so
   canvases never stack across decisions. */
function sceneConsFig() {
  const st = el('sceneStage'), bg = el('sceneBg');
  if (!st || !bg) return null;
  let w = st.querySelector('.cons-fig');
  if (!w) {
    w = document.createElement('div');
    w.className = 'cons-fig';
    w.style.cssText = 'position:absolute;pointer-events:none;z-index:3';
    st.appendChild(w);
  }
  w.innerHTML = '';
  w.style.left = bg.style.left; w.style.top = bg.style.top;
  w.style.width = bg.style.width; w.style.height = bg.style.height;
  return w;
}
function sceneOn() {
  const scr = el('scr-play'); if (!scr) return;
  SCENE_ON = true;
  scr.classList.add('scene-on');
  buildSceneFx();
  requestAnimationFrame(layoutScene);
}
function sceneOff() {
  SCENE_ON = false;
  const scr = el('scr-play'); if (scr) scr.classList.remove('scene-on');
  clearActionLayer();
}
function clearActionLayer() {
  const tg = el('sceneTarget'), vh = el('sceneVehicle');
  if (tg) tg.innerHTML = '';
  if (vh) vh.innerHTML = '';
  if (EP) { EP.vehState = null; EP.vehActive = false; }
}
window.addEventListener('resize', layoutScene);

/* ---- decision 2 as an action: park the crew vehicle in its fend-off spot before the tanker ---- */
function buildVehicleDecision(body, d) {
  EP.vehActive = true; EP.vehDone = false;
  EP.vehState = {fx: VEH_HOME.fx, fy: VEH_HOME.fy, home: {fx: VEH_HOME.fx, fy: VEH_HOME.fy}, parked: false, node: null};
  EP.vehBad = 0;
  const ui = document.createElement('div');
  ui.innerHTML = `<p class="veh-hint">🚑 اسحب عربية الفريق ووقّفها في العلامة المضيئة قبل الحادث — وقفة حماية على مسافة أمان من الناقلة، وبعيد عن بقعة الوقود المتسربة.</p>`;
  body.appendChild(ui);
  const warn = document.createElement('div'); warn.id = 'vehWarn'; body.appendChild(warn);
  const target = el('sceneTarget'); target.innerHTML = '';
  const ring = document.createElement('div'); ring.className = 'scene-veh-ring'; target.appendChild(ring);
  const ghost = document.createElement('img');
  ghost.className = 'scene-veh-ghost'; ghost.src = 'assets/vehicle.webp'; ghost.alt = ''; ghost.draggable = false;
  target.appendChild(ghost);
  const layer = el('sceneVehicle'); layer.innerHTML = '';
  const node = document.createElement('div'); node.className = 'scene-veh';
  node.innerHTML = '<div class="veh-ground"></div><img src="assets/vehicle.webp" alt="" draggable="false">';
  layer.appendChild(node); EP.vehState.node = node;
  wireVehicleDrag(node);
  layoutScene();
}
function wireVehicleDrag(node) {
  node.addEventListener('pointerdown', e => {
    if (!EP || EP.vehDone || !EP.vehState || EP.vehState.parked) return;
    e.preventDefault();
    try { node.setPointerCapture(e.pointerId); } catch (err) {}
    node.classList.add('drag');
    const st = el('sceneStage').getBoundingClientRect();
    const move = ev => {
      const px = ev.clientX - st.left, py = ev.clientY - st.top;
      node.style.left = px + 'px'; node.style.top = py + 'px';
      const t = sceneTransform();
      const f = pxToFrac(px, py, t);
      node.style.width = (vehWidthFrac(f.fy) * t.w) + 'px'; // perspective while dragging
    };
    const up = ev => {
      node.classList.remove('drag');
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
      dropVehicle(ev.clientX - st.left, ev.clientY - st.top);
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
  });
}
function dropVehicle(px, py) {
  if (!EP || EP.vehDone || !EP.vehState) return;
  const v = EP.vehState; if (!v || v.parked) return;
  const t = sceneTransform();
  const f = pxToFrac(px, py, t);
  v.fx = f.fx; v.fy = f.fy;
  // the one correct park: inside the marked fend-off zone before the tanker
  const zz = ((f.fx - VEH_ZONE.fx) / VEH_ZONE.rx) ** 2 + ((f.fy - VEH_ZONE.fy) / VEH_ZONE.ry) ** 2;
  if (zz <= 1) {
    v.parked = true; v.fx = VEH_ZONE.fx; v.fy = VEH_ZONE.fy;
    v.node.classList.add('placed');
    const ring = document.querySelector('.scene-veh-ring'); if (ring) ring.classList.add('filled');
    const ghost = document.querySelector('.scene-veh-ghost'); if (ghost) ghost.classList.add('filled');
    snd('click');
    layoutScene();
    setTimeout(() => resolveVehicle(true, false), 600);
    return;
  }
  // any other park is a bad one: inside/near the tanker danger ellipse, downstream on the
  // spreading fuel, or too far away to shield the team — H-313 warning; two bad parks fail
  EP.vehBad++;
  snd('wrong');
  const st = el('sceneStage'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake');
  v.fx = v.home.fx; v.fy = v.home.fy; layoutScene();
  if (EP.vehBad >= 2) { resolveVehicle(false, false); return; }
  const warn = el('vehWarn');
  if (warn) setBubble(warn, EP.ep.decisions[EP.idx].badLine, 'haneen-serious.webp');
}

/* =============== free training =============== */
let FREE = null;
function openFree() {
  show('scr-free');
  const body = el('freeBody'); body.innerHTML = '';
  const intro = document.createElement('div'); body.appendChild(intro);
  setBubble(intro, {id: null, text: 'أنا حسن، معاك في التدريب الحر: مواقف سريعة من بنك التدريب. كل إجابة صح بتزوّد نقاطك، والغلط هنا للتعلم بس.'}, 'hassan-approve.webp'); const _w=intro.querySelector('.who'); if(_w)_w.textContent='حسن — متطوع التدريب الحر'; const _hi=intro.querySelector('.haneen-row img'); if(_hi){_hi.src='assets/hassan-approve.webp'; _hi.alt='حسن'; _hi.style.width='118px'; _hi.style.height='158px';}
  const cats = DATA.bank.meta.categories;
  const zone = document.createElement('div'); zone.className = 'tr-zone'; zone.textContent = '🎯 اختار قسمك مع حسن'; body.appendChild(zone);
  Object.keys(cats).filter(k => k !== 'all').forEach(k => {
    const pool = DATA.bank.scenarios.filter(s => s.cat === k);
    const b = document.createElement('button'); b.className = 'tr-tile';
    b.innerHTML = `<img class="art" src="assets/scenes/bank-${pool[0].id}.webp" alt=""><span class="shade"></span><span class="in"><span class="ttl">${cats[k]}</span><span class="row"><span class="tr-chip">${AR(pool.length)} موقف</span><span class="tr-play">▶</span></span></span>`;
    b.onclick = () => { snd('click'); startFreeRun(pool, cats[k]); };
    body.appendChild(b);
  });
  const rnd = document.createElement('button'); rnd.className = 'btn btn-red';
  rnd.textContent = '🎲 مهمة عشوائية — ٥ مواقف من كل الأقسام';
  rnd.onclick = () => startFreeRun(DATA.bank.scenarios, 'مهمة عشوائية');
  body.appendChild(rnd);
  const daily = document.createElement('button'); daily.className = 'btn btn-gold';
  const doneToday = !isOwner() && P.daily_last === todayStr();
  daily.textContent = doneToday ? '✅ اختبار اليوم خلص — ارجع بكرة' : '⭐ اختبار اليوم — ٣ مواقف وبونص لو كله صح';
  daily.disabled = doneToday;
  daily.onclick = () => startDaily();
  body.appendChild(daily);
}
function startDaily() {
  const seed = isOwner() ? Date.now() : todayStr().split('').reduce((s, c) => s + c.charCodeAt(0), 0);
  const pool = DATA.bank.scenarios.slice();
  const chosen = [];
  let x = seed;
  while (chosen.length < 3 && pool.length) { x = (x * 37 + 11) % pool.length; chosen.push(pool.splice(x, 1)[0]); }
  startFreeRun(chosen, 'اختبار اليوم', true);
}
function startFreeRun(pool, title, isDaily) {
  const qs = shuffle(pool).slice(0, isDaily ? 3 : 5);
  FREE = {qs, idx: 0, gained: 0, correctCount: 0, title, isDaily: !!isDaily};
  renderFreeQ();
}
function renderFreeQ() {
  const body = el('freeBody'); body.innerHTML = '';
  const s = FREE.qs[FREE.idx];
  const head = document.createElement('p'); head.className = 'q-count';
  head.textContent = `${FREE.title} — موقف ${AR(FREE.idx + 1)} من ${AR(FREE.qs.length)}`;
  body.appendChild(head);
  const hStrip = document.createElement('div');
  hStrip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:2px 0 8px"><img src="assets/hassan-approve.webp" alt="حسن" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">حسن معاك</b><div style="font-size:13px;color:var(--muted)">متطوع التدريب الحر — هيرد عليك بصوته بعد قرارك</div></div></div>';
  body.appendChild(hStrip.firstChild);
  const bfig = document.createElement('div'); bfig.className = 'scene-fig';
  bfig.innerHTML = `<img src="assets/scenes/bank-${s.id}.webp" alt="">`;
  body.appendChild(bfig);
  const sc = document.createElement('div'); sc.className = 'scene-txt'; sc.textContent = s.s; body.appendChild(sc);
  const q = document.createElement('div'); q.className = 'dec-prompt'; q.textContent = s.q; body.appendChild(q);
  const wrap = document.createElement('div'); body.appendChild(wrap);
  const fb = document.createElement('div'); fb.className = 'feedback'; body.appendChild(fb);
  if (s.type === 'o') return renderOrdering(s, wrap, fb);
  const options = s.type === 'p' ? DATA.bank.principles.slice() : shuffle(s.options.map((t, i) => ({t, ok: i === 0})));
  const rendered = s.type === 'p' ? options.map(t => ({t, ok: t === s.k})) : options;
  rendered.forEach((o, ri) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = o.t;
    if (window.C7TT) C7TT.arm(b, {key: 'bank:' + FREE.idx + ':' + s.id + ':' + ri, action: o.t,
      valid: () => FREE && FREE.qs[FREE.idx] === s && !b.disabled});
    b.onclick = () => {
      [...wrap.children].forEach(x => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
      b.classList.add(o.ok ? 'picked-ok' : 'picked-bad');
      if (o.ok) { FREE.gained += 3; FREE.correctCount++; snd('correct'); }
      else { snd('wrong'); if (s.cat === 'aid') sfx('impact', 0.4); [...wrap.children].forEach(x => { if (x.textContent === rendered.find(r => r.ok).t) x.classList.add('picked-ok'); }); }
      freeFeedback(s, o.ok, fb);
    };
    wrap.appendChild(b);
  });
  // scenify (2026-12-09): bank decisions play in-scene on the situation
  // image; the text buttons stay as the «الاختيارات نصيًا» fallback. The
  // rendered options are shuffled, so the authored spots (keyed by original
  // option index) are remapped to rendered positions here.
  try {
    if (window.C7Hotspots && C7Hotspots.has('bank-' + s.id, 0)) {
      const authored = C7Hotspots.data['bank-' + s.id][0];
      const spots = [];
      rendered.forEach((o, ri) => {
        const oi = s.type === 'p' ? DATA.bank.principles.indexOf(o.t) : s.options.indexOf(o.t);
        const a = authored.find(sp => sp.i === oi);
        if (a) spots.push({i: ri, x: a.x, y: a.y, w: a.w, h: a.h, label: a.label, cap: a.cap});
      });
      if (spots.length === rendered.length) {
        C7Hotspots.attach({container: bfig, spots, actions: rendered.map(o => o.t), onPick: i => {
          const btn = [...wrap.children][i];
          if (btn && !btn.disabled) btn.click();
        }});
        wrap.style.display = 'none';
        const tog = document.createElement('button');
        tog.className = 'btn btn-ghost small';
        tog.textContent = '✋ الاختيارات نصيًا';
        tog.style.marginTop = '10px';
        tog.onclick = () => {
          snd('click');
          const showOpts = wrap.style.display === 'none';
          wrap.style.display = showOpts ? '' : 'none';
          tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
        };
        bfig.after(tog);
        const hint = document.createElement('p'); hint.className = 'q-count';
        hint.textContent = 'دوس على العنصر المناسب في المشهد — أول دوسة معاينة، والتانية تأكيد.';
        tog.after(hint);
      }
    }
  } catch (e) { /* text buttons remain the fallback */ }
}
function renderOrdering(s, wrap, fb) {
  const placed = [];
  const chips = document.createElement('div'); wrap.appendChild(chips);
  const pool = document.createElement('div'); pool.style.marginTop = '10px'; wrap.appendChild(pool);
  let errors = 0;
  shuffle(s.options.map((t, i) => ({t, i}))).forEach(o => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = o.t;
    // two-tap: every tap here commits (places the step or scores an error),
    // so the chip tap itself is gated — first tap previews the next step
    if (window.C7TT) C7TT.arm(b, {key: 'bord:' + FREE.idx + ':' + s.id + ':' + o.i, label: 'الخطوة الجاية', action: o.t,
      valid: () => FREE && FREE.qs[FREE.idx] === s});
    b.onclick = () => {
      if (o.i === placed.length) {
        placed.push(o.t); b.remove();
        const c = document.createElement('span'); c.className = 'order-chip done'; c.textContent = `${AR(placed.length)}. ${o.t}`;
        chips.appendChild(c); snd('click');
        if (placed.length === s.options.length) {
          const ok = errors <= 1;
          if (ok) { FREE.gained += 5; FREE.correctCount++; snd('correct'); } else snd('wrong');
          freeFeedback(s, ok, fb, errors);
        }
      } else { errors++; b.classList.add('picked-bad'); setTimeout(() => b.classList.remove('picked-bad'), 350); snd('wrong'); }
    };
    pool.appendChild(b);
  });
  const note = document.createElement('p'); note.className = 'q-count';
  note.textContent = 'دوس على الخطوات بالترتيب الصح.';
  wrap.appendChild(note);
}
function freeFeedback(s, ok, fb, errors) {
  const bankId = 'BANK-' + String(s.id).padStart(2, '0');
  if (RECORDED.has(bankId + '-W')) {
    // real volunteer recording (pack 12): explanation, then the golden rule
    const aud = setBubble(fb, {id: bankId + '-W', text: s.w}, ok ? 'hassan-approve.webp' : 'hassan-warning.webp');
    const who = fb.querySelector('.who'); if (who) who.textContent = 'حسن — متطوع التدريب الحر';
    const him = fb.querySelector('.haneen-row img');
    const pose = ok ? 'hassan-approve.webp' : 'hassan-warning.webp';
    if (him) { him.src = 'assets/' + pose; him.alt = 'حسن'; }
    if (aud) aud.addEventListener('ended', () => { if (fb.isConnected) { if (him) him.src = 'assets/hassan-explain.webp'; lineAudio(bankId + '-G'); } }, {once: true});
  } else {
    const line = ok ? pick([lineById('H-020'), lineById('H-021'), lineById('H-022'), lineById('H-023'), lineById('H-024')])
                    : pick([lineById('H-030'), lineById('H-031'), lineById('H-032'), lineById('H-034')]);
    setBubble(fb, line, ok ? 'haneen-proud.webp' : 'haneen-serious.webp');
  }
  const why = document.createElement('div'); why.className = 'scene-txt';
  why.innerHTML = `<b>${ok ? '✅ صح' : '✗ مش بالظبط'}${errors ? ` — غلطات ترتيب: ${AR(errors)}` : ''}</b><br>${s.w}<br><b style="color:var(--red)">${s.g}</b>`;
  fb.appendChild(why);
  const next = document.createElement('button');
  next.className = 'btn btn-red';
  const last = FREE.idx >= FREE.qs.length - 1;
  next.textContent = last ? 'النتيجة' : 'الموقف اللي بعده';
  next.onclick = async () => {
    stopLineAudio();
    snd('click');
    if (!last) { FREE.idx++; renderFreeQ(); return; }
    if (FREE.isDaily) {
      if (FREE.correctCount === FREE.qs.length) FREE.gained += 15;
      P.daily_last = todayStr();
    }
    const _td = todayStr(); if (!P.free_day || P.free_day.d !== _td) P.free_day = {d: _td, g: 0};
    FREE.gained = isOwner() ? FREE.gained : Math.max(0, Math.min(FREE.gained, FREE_DAILY_CAP - P.free_day.g)); P.free_day.g += FREE.gained;
    P.free_points = (P.free_points || 0) + FREE.gained;
    touchStreak();
    await syncUp();
    el('freeBody').innerHTML = '';
    const w = document.createElement('div'); el('freeBody').appendChild(w);
    setBubble(w, {id:null, text: FREE.correctCount >= FREE.qs.length - 1 ? 'برافو يا بطل، أداء يفرّح. كمّل بنفس التركيز.' : 'جولة للتعلم، والغلط هنا أرخص من الغلط في الميدان. العب تاني.'}, 'hassan-celebrate.webp'); const _hw=w.querySelector('.who'); if(_hw)_hw.textContent='حسن — متطوع التدريب الحر'; const _hi2=w.querySelector('.haneen-row img'); if(_hi2){_hi2.src='assets/'+(FREE.correctCount>=FREE.qs.length-1?'hassan-celebrate.webp':'hassan-calm.webp'); _hi2.alt='حسن';}
    const sum = document.createElement('div'); sum.className = 'card';
    sum.innerHTML = `<h3>${FREE.title} — خلصت</h3><div class="summary-nums">
      <div class="stat"><b>${AR(FREE.gained)}</b><span>نقطة جديدة</span></div>
      <div class="stat"><b>${AR(FREE.correctCount)} / ${AR(FREE.qs.length)}</b><span>إجابات صح</span></div>
      <div class="stat"><b>${AR(totalPoints())}</b><span>إجمالي نقاطك</span></div></div>`;
    el('freeBody').appendChild(sum);
    const back = document.createElement('button'); back.className = 'btn btn-red'; back.textContent = 'رجوع للتدريب الحر';
    back.onclick = () => openFree();
    el('freeBody').appendChild(back);
    snd('success');
  };
  fb.appendChild(next);
}

/* =============== quick situations — محاكاة المتطوع (sim mode) ===============
   The 14 situations from the trainer guide (data/sim.json), added as a new mode.
   Score is session-local by design (plus a per-device best in localStorage):
   it is NOT written into the Supabase progress row, so existing points,
   episodes and leaderboards are untouched. */
let SIM = null, SIM_TIMER = null;
const SIM_LEVEL = xp => xp >= 900 ? 'قائد ميدان' : xp >= 550 ? 'مسعف' : xp >= 250 ? 'متطوع' : 'مبتدئ';
function stopSimTimer() { if (SIM_TIMER) { clearInterval(SIM_TIMER); SIM_TIMER = null; } }
function simBest() { try { return JSON.parse(localStorage.getItem('code7-sim-best') || '{}'); } catch (e) { return {}; } }
function simImgSlot(parent, s) {
  const fig = document.createElement('div'); fig.className = 'scene-fig sim-fig';
  const ph = document.createElement('div'); ph.className = 'sim-ph';
  ph.innerHTML = '<img src="assets/logo.png" alt="">';
  fig.appendChild(ph); parent.appendChild(fig);
  if (s.img) {
    const im = new Image(); im.alt = '';
    im.onload = () => { if (ph.parentNode) ph.remove(); fig.appendChild(im); };
    im.src = s.img; // assets/sim/sim-NN.webp — drops in later; placeholder holds the layout
  }
  return fig;
}
/* story-mode image slot with the same graceful placeholder as the sim mode:
   logo placeholder until (and unless) the real image file exists */
function sceneFig(parent, src) {
  const fig = document.createElement('div'); fig.className = 'scene-fig sim-fig';
  const ph = document.createElement('div'); ph.className = 'sim-ph';
  ph.innerHTML = '<img src="assets/logo.png" alt="">';
  fig.appendChild(ph); parent.appendChild(fig);
  const im = new Image(); im.alt = '';
  // NOTE: clear only the placeholder, never innerHTML='' — in-scene hotspot
  // markers (hotspots.js) are appended to this figure synchronously by
  // renderDecision and must survive the image load (fix verified 2026-12-09).
  im.onload = () => { fig.querySelectorAll(':scope > .sim-ph').forEach(n => n.remove()); fig.prepend(im); try { if (window.C7FX) C7FX.attach(fig, src); } catch (e) {} };
  im.src = src;
  return fig;
}
function openSim() {
  stopSimTimer();
  show('scr-sim');
  const body = el('simBody'); body.innerHTML = '';
  const intro = document.createElement('div'); body.appendChild(intro);
  setBubble(intro, {id: null, text: 'أنا ريما، معاك في المواقف السريعة: خد القرار الصح قبل ما الوقت يخلص، وبعد كل موقف هقولك النتيجة والبروتوكول الصح والسطر الذهبي بصوتي.'}, 'reema-approve.webp'); const _rw=intro.querySelector('.who'); if(_rw)_rw.textContent='ريما — متطوعة المواقف السريعة'; const _ri=intro.querySelector('.haneen-row img'); if(_ri){_ri.src='assets/reema-approve.webp'; _ri.alt='ريما'; _ri.style.width='118px'; _ri.style.height='158px';}
  if (!DATA.sim) {
    const c = document.createElement('div'); c.className = 'card';
    c.innerHTML = '<p style="line-height:1.9">المواقف لسه بتتحمّل — تأكد من الاتصال وارجع تاني.</p>';
    body.appendChild(c); return;
  }
  const cats = DATA.sim.meta.categories;
  const best = simBest();
  const zone = document.createElement('div'); zone.className = 'tr-zone'; zone.textContent = '⚡ اختار قسمك مع ريما'; body.appendChild(zone);
  Object.keys(cats).filter(k => k !== 'all').forEach(k => {
    const pool = DATA.sim.scenarios.filter(s => s.cat === k);
    const b = document.createElement('button'); b.className = 'tr-tile';
    b.innerHTML = `<img class="art" src="${pool[0].img || 'assets/sim/cover.webp'}" alt=""><span class="shade"></span><span class="in"><span class="ttl">${cats[k]}</span><span class="row"><span class="tr-chip">${AR(pool.length)} مواقف${best[k] ? ' · أحسن نتيجة ' + AR(best[k]) : ''}</span><span class="tr-play">▶</span></span></span>`;
    b.onclick = () => { snd('click'); startSimRun(k); };
    body.appendChild(b);
  });
  const mix = document.createElement('button'); mix.className = 'btn btn-red';
  mix.textContent = '⭐ ' + cats.all + ' — ٦ مواقف من كل الأقسام' + (best.all ? ' (أحسن نتيجة: ' + AR(best.all) + ' نقطة)' : '');
  mix.onclick = () => { snd('click'); startSimRun('all'); };
  body.appendChild(mix);
  const note = document.createElement('p'); note.className = 'footer-note';
  note.textContent = 'نقاط الوضع ده بتتحسب جوّه الجولة وبتتسجل أحسن نتيجة على جهازك.';
  body.appendChild(note);
}
function startSimRun(key) {
  const cats = DATA.sim.meta.categories;
  const pool = key === 'all' ? shuffle(DATA.sim.scenarios).slice(0, 6)
                             : shuffle(DATA.sim.scenarios.filter(s => s.cat === key));
  SIM = {key, title: cats[key], pool, i: 0, xp: 0, stars: 0, streak: 0, best: 0, res: [], done: false, timer: null};
  renderSimQ();
}
function simHUD() {
  return `<div class="card" style="margin-top:0"><div class="stat-row" style="margin-top:0">
    <div class="stat"><b id="simXp">${AR(SIM.xp)}</b><span>النقاط</span></div>
    <div class="stat"><b id="simLv">${SIM_LEVEL(SIM.xp)}</b><span>المستوى</span></div>
    <div class="stat"><b id="simSt">${AR(SIM.streak)}</b><span>السلسلة 🔥</span></div>
    <div class="stat"><b id="simSr">${AR(SIM.stars)}</b><span>النجوم ⭐</span></div>
  </div></div>`;
}
function renderSimQ() {
  stopSimTimer();
  const body = el('simBody'); body.innerHTML = '';
  const s = SIM.pool[SIM.i];
  SIM.cur = s; SIM.done = false;
  SIM.tot = s.type === 'o' ? 35 : 20; SIM.left = SIM.tot;
  const hud = document.createElement('div'); hud.innerHTML = simHUD(); body.appendChild(hud.firstChild);
  const rStrip = document.createElement('div');
  rStrip.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin:10px 0 2px"><img src="assets/reema-approve.webp" alt="ريما" style="width:52px;height:64px;object-fit:cover;object-position:top center;border-radius:12px;border:2px solid var(--red)"><div><b style="color:var(--red-hi)">ريما معاك</b><div style="font-size:13px;color:var(--muted)">متطوعة المواقف السريعة — هترد عليك بصوتها بعد قرارك</div></div></div>';
  body.appendChild(rStrip.firstChild);
  const nodes = document.createElement('div'); nodes.className = 'sim-nodes';
  nodes.innerHTML = SIM.pool.map((_, j) => `<i class="${j < SIM.i ? (SIM.res[j] ? 'y' : 'n') : j === SIM.i ? 'now' : ''}">${AR(j + 1)}</i>`).join('');
  body.appendChild(nodes);
  simImgSlot(body, s);
  const sc = document.createElement('div'); sc.className = 'scene-txt';
  sc.innerHTML = `<small style="color:var(--red-hi); font-weight:800">${DATA.sim.meta.categories[s.cat]}</small><br>${s.s}`;
  body.appendChild(sc);
  const q = document.createElement('div'); q.className = 'dec-prompt';
  q.textContent = s.q || 'أنهي مبدأ ده؟';
  body.appendChild(q);
  const tw = document.createElement('div'); tw.className = 'timer-wrap';
  const tf = document.createElement('div'); tf.className = 'timer-fill'; tf.id = 'simTimerFill';
  tw.appendChild(tf); body.appendChild(tw);
  const tn = document.createElement('div'); tn.className = 'timer-num'; tn.id = 'simTimerNum';
  tn.textContent = AR(SIM.tot); body.appendChild(tn);
  const wrap = document.createElement('div'); body.appendChild(wrap);
  const fb = document.createElement('div'); fb.className = 'feedback'; fb.id = 'simFb'; body.appendChild(fb);
  if (s.type === 'o') renderSimOrdering(s, wrap, fb); else renderSimChoices(s, wrap, fb);
  SIM_TIMER = setInterval(() => {
    if (el('scr-sim').classList.contains('hidden')) { stopSimTimer(); return; }
    SIM.left = Math.max(0, SIM.left - 0.1);
    const frac = SIM.left / SIM.tot;
    const f = el('simTimerFill'), n = el('simTimerNum');
    if (f) { f.style.width = (frac * 100) + '%'; f.style.background = frac <= 0.25 ? 'var(--bad)' : 'var(--red)'; }
    if (n) n.textContent = AR(Math.ceil(SIM.left));
    if (SIM.left <= 0) simJudge(null, fb);
  }, 100);
}
function renderSimChoices(s, wrap, fb) {
  const raw = s.type === 'p' ? [s.k, ...shuffle(DATA.sim.principles.filter(x => x !== s.k)).slice(0, 3)] : s.options;
  const opts = shuffle(raw.map((t, i) => ({t, ok: s.type === 'p' ? t === s.k : i === 0})));
  SIM.opts = opts;
  opts.forEach((o, oi) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = o.t;
    if (window.C7TT) C7TT.arm(b, {key: 'sim:' + SIM.i + ':' + s.id + ':' + oi, action: o.t,
      valid: () => SIM && SIM.cur === s && !SIM.done && !b.disabled});
    b.onclick = () => simJudge(o.ok, fb, b);
    wrap.appendChild(b);
  });
  SIM.optsWrap = wrap;
  // «مشهد حي» for sims: choice-type sims with an image + hotspot data play
  // in-scene; the text buttons demote behind the same toggle as episodes
  try {
    if (s.type === 'c' && s.img && window.C7Hotspots && C7Hotspots.has('sim-' + s.id, 0)) {
      const fig = wrap.parentElement ? wrap.parentElement.querySelector('.sim-fig') : null;
      if (fig) {
        C7Hotspots.attach({container: fig, epId: 'sim-' + s.id, decIdx: 0, actions: s.options, onPick: i => {
          const target = s.options[i];
          const b = [...wrap.children].find(x => x.textContent === target);
          if (b) b.click();
        }});
        wrap.style.display = 'none';
        const tog = document.createElement('button');
        tog.className = 'btn btn-ghost small';
        tog.textContent = '✋ الاختيارات نصيًا';
        tog.style.marginTop = '10px';
        tog.onclick = () => {
          snd('click');
          const showOpts = wrap.style.display === 'none';
          wrap.style.display = showOpts ? '' : 'none';
          tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
        };
        wrap.parentElement.insertBefore(tog, wrap);
      }
    }
    // scenify (2026-12-09): principle sims (type p) also play in-scene. Their
    // rendered options are a shuffled subset of the 7 principles, so spots
    // are built at render time from the per-principle zone table.
    if (s.type === 'p' && s.img && window.C7Hotspots && C7Hotspots.simPZones) {
      const zones = C7Hotspots.simPZones['sim-' + s.id];
      const fig = wrap.parentElement ? wrap.parentElement.querySelector('.sim-fig') : null;
      if (zones && fig) {
        const spots = [];
        opts.forEach((o, ri) => {
          const z = zones[o.t];
          if (z) spots.push({i: ri, x: z.x, y: z.y, w: z.w, h: z.h, label: o.t, cap: 'بتختار مبدأ ' + o.t});
        });
        if (spots.length === opts.length) {
          C7Hotspots.attach({container: fig, spots, actions: opts.map(o => o.t), onPick: i => {
            const b = [...wrap.children][i];
            if (b) b.click();
          }});
          wrap.style.display = 'none';
          const tog = document.createElement('button');
          tog.className = 'btn btn-ghost small';
          tog.textContent = '✋ الاختيارات نصيًا';
          tog.style.marginTop = '10px';
          tog.onclick = () => {
            snd('click');
            const showOpts = wrap.style.display === 'none';
            wrap.style.display = showOpts ? '' : 'none';
            tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
          };
          wrap.parentElement.insertBefore(tog, wrap);
        }
      }
    }
  } catch (e) {}
}
function renderSimOrdering(s, wrap, fb) {
  SIM.placed = [];
  const slots = document.createElement('div'); slots.className = 'sim-slots'; slots.id = 'simSlots';
  wrap.appendChild(slots);
  const pool = document.createElement('div'); pool.className = 'sim-pool'; wrap.appendChild(pool);
  const items = shuffle(s.options.map((t, i) => ({t, i})));
  const draw = () => {
    slots.innerHTML = '';
    SIM.placed.forEach((x, n) => {
      const c = document.createElement('button'); c.className = 'order-chip'; c.style.cursor = 'pointer';
      c.innerHTML = `<span class="chip-num">${AR(n + 1)}</span>${x.t}`;
      c.onclick = () => { if (SIM.done) return; SIM.placed.splice(n, 1); draw(); };
      slots.appendChild(c);
    });
    pool.innerHTML = '';
    items.filter(x => !SIM.placed.includes(x)).forEach(x => {
      const b = document.createElement('button'); b.className = 'opt'; b.textContent = x.t;
      b.onclick = () => { if (SIM.done) return; SIM.placed.push(x); snd('click'); draw(); };
      pool.appendChild(b);
    });
    cf.disabled = SIM.placed.length !== s.options.length;
  };
  const cf = document.createElement('button');
  cf.className = 'btn btn-red'; cf.textContent = 'تأكيد الترتيب'; cf.disabled = true;
  // two-tap: placing chips is reversible composition (tap a placed chip to
  // remove it) — the COMMIT here is the confirm button, so the gate sits on it
  if (window.C7TT) C7TT.arm(cf, {key: 'simord:' + SIM.i + ':' + s.id, action: 'تأكيد الترتيب الحالي والحكم عليه',
    valid: () => SIM && SIM.cur === s && !SIM.done && !cf.disabled});
  cf.onclick = () => simJudge(SIM.placed.every((x, n) => x.i === n), fb, cf);
  wrap.appendChild(cf);
  SIM.confirmBtn = cf;
  draw();
}
function simJudge(ok, fb, elBtn) {
  if (!SIM || SIM.done) return;
  SIM.done = true; stopSimTimer();
  if (window.C7TT) C7TT.clear(); // timeout path: drop any two-tap preview
  const s = SIM.cur, late = ok === null;
  const isOk = ok === true;
  const frac = Math.max(0, SIM.left) / SIM.tot;
  let pts = 0, stars = 0;
  if (isOk) {
    SIM.streak++; SIM.best = Math.max(SIM.best, SIM.streak);
    pts = 100 + Math.round(frac * 50) + Math.min(SIM.streak - 1, 3) * 10;
    stars = frac > 0.5 ? 3 : frac > 0.2 ? 2 : 1;
    snd('correct');
  } else { SIM.streak = 0; snd(late ? 'flatline' : 'wrong'); }
  SIM.xp += pts; SIM.stars += stars; SIM.res.push(isOk);
  // lock the answer area and mark the correct answer
  if (s.type === 'o') {
    if (SIM.confirmBtn) SIM.confirmBtn.style.display = 'none';
    const slots = el('simSlots');
    if (slots) [...slots.children].forEach((c, n) => { c.style.background = SIM.placed[n] && SIM.placed[n].i === n ? 'var(--ok)' : 'var(--bad)'; c.style.color = '#fff'; });
  } else if (SIM.optsWrap) {
    [...SIM.optsWrap.children].forEach((b, i) => {
      b.disabled = true;
      if (SIM.opts[i].ok) b.classList.add('picked-ok');
      else if (b === elBtn) b.classList.add('picked-bad');
      else b.classList.add('dim');
    });
  }
  const xpN = el('simXp'), lvN = el('simLv'), stN = el('simSt'), srN = el('simSr');
  if (xpN) xpN.textContent = AR(SIM.xp); if (lvN) lvN.textContent = SIM_LEVEL(SIM.xp);
  if (stN) stN.textContent = AR(SIM.streak); if (srN) srN.textContent = AR(SIM.stars);
  const last = SIM.i >= SIM.pool.length - 1;
  // Reema — real volunteer recording (pack 13): explanation, then golden rule
  const simId = 'SIM-' + String(s.id).padStart(2, '0');
  if (RECORDED.has(simId + '-W')) {
    const rb = document.createElement('div'); fb.appendChild(rb);
    const aud = setBubble(rb, {id: simId + '-W', text: s.w}, 'reema-approve.webp');
    const who = rb.querySelector('.who'); if (who) who.textContent = 'ريما — متطوعة المواقف السريعة';
    const her = rb.querySelector('.haneen-row img');
    if (her) { her.src = 'assets/' + (isOk ? 'reema-approve.webp' : 'reema-warning.webp'); her.alt = 'ريما'; }
    if (aud) aud.addEventListener('ended', () => { if (rb.isConnected) { if (her) her.src = 'assets/reema-explain.webp'; lineAudio(simId + '-G'); } }, {once: true});
  }
  const card = document.createElement('div');
  card.className = 'card review-card';
  card.innerHTML = `<h3>${late ? '⏱ الوقت خلص' : isOk ? '✅ قرار صح' : '✗ قرار محتاج مراجعة'}</h3>
    <div class="rv"><span>النتيجة</span><p>${isOk ? '+' + AR(pts) + ' نقطة، و' + AR(stars) + ' نجوم' : 'من غير نقاط في الموقف ده'}</p></div>
    <div class="rv"><span>البروتوكول الصح</span><p>${s.w}${s.type === 'o' && !isOk ? '<br>الترتيب الصح: ' + s.options.join(' ← ') : ''}</p></div>
    <div class="rv"><span>السطر الذهبي</span><p class="gold-line">${s.g}</p></div>`;
  const next = document.createElement('button');
  next.className = 'btn btn-red'; next.textContent = last ? 'شوف النتيجة' : 'الموقف التالي';
  next.onclick = () => { stopLineAudio(); snd('click'); SIM.i++; last ? simEnd() : renderSimQ(); };
  card.appendChild(next);
  fb.appendChild(card);
  card.scrollIntoView({behavior: 'smooth', block: 'nearest'});
}
function simEnd() {
  stopSimTimer();
  const body = el('simBody'); body.innerHTML = '';
  const n = SIM.pool.length, acc = SIM.res.filter(Boolean).length;
  const rt = SIM.stars / (3 * n), rating = rt >= 0.75 ? 3 : rt >= 0.45 ? 2 : 1;
  const best = simBest();
  if (!best[SIM.key] || SIM.xp > best[SIM.key]) { best[SIM.key] = SIM.xp; try { localStorage.setItem('code7-sim-best', JSON.stringify(best)); } catch (e) {} }
  const _rb=document.createElement('div'); body.appendChild(_rb); setBubble(_rb,{id:null,text:acc>=Math.ceil(n*0.7)?'برافو يا بطل، قراراتك كانت في مكانها. كمّل كده.':'جولة صعبة، بس كل غلطة هنا درس قبل الميدان الحقيقي. العب تاني وهتفرق.'},'reema-celebrate.webp'); const _rw2=_rb.querySelector('.who'); if(_rw2)_rw2.textContent='ريما — متطوعة المواقف السريعة'; const _ri2=_rb.querySelector('.haneen-row img'); if(_ri2){_ri2.src='assets/'+(acc>=Math.ceil(n*0.7)?'reema-celebrate.webp':'reema-calm.webp'); _ri2.alt='ريما';}
  const sum = document.createElement('div'); sum.className = 'card'; sum.style.marginTop = '0';
  sum.innerHTML = `<p class="q-count" style="margin-top:0">نتيجة ${SIM.title}</p>
    <div style="font-size:56px; font-weight:800; color:var(--gold); line-height:1.2">${AR(SIM.xp)}</div>
    <p style="color:var(--muted); margin:4px 0 0">نقطة · المستوى: <b style="color:var(--ink)">${SIM_LEVEL(SIM.xp)}</b></p>
    <div class="stars-big">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</div>
    <p style="line-height:1.9; margin:6px 0 0">${AR(acc)} من ${AR(n)} صح، وأفضل سلسلة ${AR(SIM.best)}.</p>
    <ul style="list-style:none; padding:0; margin:14px 0 0; display:grid; gap:7px">${SIM.pool.map((z, j) => `<li style="display:flex; justify-content:space-between; gap:10px; background:#121215; border:1px solid var(--line); border-radius:11px; padding:9px 12px; font-size:14.5px"><span>${DATA.sim.meta.categories[z.cat]}</span><b style="color:${SIM.res[j] ? 'var(--ok)' : 'var(--bad)'}">${SIM.res[j] ? 'صح' : 'غلط'}</b></li>`).join('')}</ul>`;
  body.appendChild(sum);
  // open discussion question — the guide ends every category run with one
  const dq = DATA.sim.meta.discuss || {};
  const qs = SIM.key === 'all' ? Object.keys(dq).map(k => dq[k]) : (dq[SIM.key] ? [dq[SIM.key]] : []);
  if (qs.length) {
    const dc = document.createElement('div'); dc.className = 'discuss-card';
    dc.innerHTML = `<h4>🗣 سؤال للنقاش</h4>${qs.map(t => `<p>${t}</p>`).join('')}<p style="font-size:12.5px; color:#c9a44e">التعلم الحقيقي بيحصل في النقاش بعد اللعب — خد السؤال ده مع فريقك أو مدربك.</p>`;
    body.appendChild(dc);
  }
  const re = document.createElement('button'); re.className = 'btn btn-red'; re.textContent = 'العب تاني';
  re.onclick = () => { snd('click'); startSimRun(SIM.key); };
  const menu = document.createElement('button'); menu.className = 'btn btn-ghost'; menu.textContent = 'كل المهام';
  menu.onclick = () => { snd('click'); openSim(); };
  body.appendChild(re); body.appendChild(menu);
  snd('success');
}

/* =============== spaced-retrieval review session «مراجعة ما فات» (WS4) ===============
   Training only: answers here NEVER touch episode stars, points or career —
   they only move items through the queue stages [1, 3, 7, 21 days]. */
let REVIEW = null;
function startReview() {
  const items = dueReviewItems();
  if (!items.length) { renderHome(); show('scr-home'); return; }
  REVIEW = {items, idx: 0, graduated: 0, answered: 0};
  show('scr-review');
  renderReviewQ();
}
function renderReviewQ() {
  const body = el('reviewBody'); body.innerHTML = '';
  const it = REVIEW.items[REVIEW.idx];
  const head = document.createElement('p'); head.className = 'q-count';
  head.textContent = `مراجعة ما فات — قرار ${AR(REVIEW.idx + 1)} من ${AR(REVIEW.items.length)} · من حلقة «${it.epObj.title}»`;
  body.appendChild(head);
  const rfig = sceneFig(body, `assets/scenes/${it.ep}-d${it.dec}.webp`);
  const q = document.createElement('div'); q.className = 'dec-prompt'; q.textContent = it.decObj.prompt;
  body.appendChild(q);
  const wrap = document.createElement('div'); body.appendChild(wrap);
  const fb = document.createElement('div'); fb.className = 'feedback'; body.appendChild(fb);
  shuffle(it.decObj.options.map((t, i) => ({t, i}))).forEach(o => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = o.t;
    if (window.C7TT) C7TT.arm(b, {key: 'rev:' + REVIEW.idx + ':' + it.key + ':' + o.i, action: o.t,
      valid: () => REVIEW && REVIEW.items[REVIEW.idx] === it && !b.disabled});
    b.onclick = () => answerReview(o.i, b, wrap, fb);
    wrap.appendChild(b);
  });
  // scenify (2026-12-09): a review question replays an episode decision, so
  // it gets that decision's own scene hotspots; text stays behind the toggle.
  try {
    const decIdx = it.dec - 1;
    if (window.C7Hotspots && C7Hotspots.has(it.ep, decIdx)) {
      const acts = [];
      it.decObj.options.forEach((t, i) => { acts[i] = t; });
      C7Hotspots.attach({container: rfig, epId: it.ep, decIdx, actions: acts, onPick: i => {
        const btn = [...wrap.children].find(x => x.textContent === acts[i]);
        if (btn && !btn.disabled) btn.click();
      }});
      wrap.style.display = 'none';
      const tog = document.createElement('button');
      tog.className = 'btn btn-ghost small';
      tog.textContent = '✋ الاختيارات نصيًا';
      tog.style.marginTop = '10px';
      tog.onclick = () => {
        snd('click');
        const showOpts = wrap.style.display === 'none';
        wrap.style.display = showOpts ? '' : 'none';
        tog.textContent = showOpts ? 'إخفاء الاختيارات النصية' : '✋ الاختيارات نصيًا';
      };
      rfig.after(tog);
    }
  } catch (e) { /* text buttons remain the fallback */ }
}
function answerReview(chosen, btn, wrap, fb) {
  const it = REVIEW.items[REVIEW.idx];
  const d = it.decObj;
  const correct = chosen === d.correct;
  [...wrap.children].forEach(b => {
    b.disabled = true;
    const origIdx = d.options.indexOf(b.textContent);
    if (origIdx === d.correct) { b.classList.add('picked-ok'); b.insertAdjacentHTML('beforeend', ' <span class="tag" style="color:var(--ok)">✓ الصح</span>'); }
    else if (b === btn) { b.classList.add('picked-bad'); b.insertAdjacentHTML('beforeend', ' <span class="tag" style="color:var(--bad)">✗ اختيارك</span>'); }
    else b.classList.add('dim');
  });
  if (correct) snd('correct'); else snd('wrong');
  // advance / reset the queue item
  const cur = LEARNING.review[it.key];
  if (cur) {
    if (correct) {
      const ns = (cur.stage || 0) + 1;
      if (ns >= REVIEW_INTERVALS.length) { delete LEARNING.review[it.key]; REVIEW.graduated++; }
      else { cur.stage = ns; cur.due = dueDateStr(REVIEW_INTERVALS[ns]); }
    } else { cur.stage = 0; cur.due = dueDateStr(REVIEW_INTERVALS[0]); }
    saveLearning();
  }
  REVIEW.answered++;
  const line = correct ? d.okLine : d.badLine;
  if (line) setBubble(fb, line, correct ? 'haneen-proud.webp' : 'haneen-serious.webp'); // plays its recorded audio via lineAudio when available
  const info = document.createElement('p');
  info.style.cssText = 'font-weight:800; margin:10px 2px 0';
  info.textContent = correct ? 'قرار صح ✅ — القرار ده اتقدّم خطوة في جدول المراجعة' : 'قرار غلط ✗ — هراجعه معاك تاني بكرة';
  fb.appendChild(info);
  const next = document.createElement('button');
  next.className = 'btn btn-red';
  const last = REVIEW.idx >= REVIEW.items.length - 1;
  next.textContent = last ? 'خلّص المراجعة' : 'القرار اللي بعده';
  next.onclick = () => { snd('click'); REVIEW.idx++; last ? endReview() : renderReviewQ(); };
  fb.appendChild(next);
}
function endReview() {
  stopLineAudio();
  const body = el('reviewBody'); body.innerHTML = '';
  const w = document.createElement('div'); body.appendChild(w);
  setBubble(w, lineById('H-060'), 'haneen-celebrate.webp');
  const sum = document.createElement('div'); sum.className = 'card';
  sum.innerHTML = `<h3>خلصت مراجعة اليوم ✅</h3><div class="summary-nums">
    <div class="stat"><b>${AR(REVIEW.answered)}</b><span>قرار اتراجع</span></div>
    <div class="stat"><b>${AR(REVIEW.graduated)}</b><span>اتخرّج من المراجعة 🎓</span></div>
    <div class="stat"><b>${AR(Object.keys(LEARNING.review).length)}</b><span>لسه في القائمة</span></div></div>
    <p style="line-height:1.9; margin:10px 0 0">المراجعة دي تدريب بس — ما بتغيّرش نجوم ولا نقاط. ارجع بكرة واللي لسه محتاج تثبيت هتلاقيه مستنيك.</p>`;
  body.appendChild(sum);
  const back = document.createElement('button'); back.className = 'btn btn-red'; back.textContent = 'رجوع للرحلة';
  back.onclick = () => { snd('click'); renderHome(); show('scr-home'); };
  body.appendChild(back);
  snd('success');
}

/* =============== leaderboard =============== */
async function loadBoard(tab) {
  const body = el('boardBody');
  body.textContent = 'جارٍ التحميل…';
  let rows = [];
  try {
    const r = await sb.from('game_leaderboard').select('*').order('total_points', {ascending: false}).limit(60);
    if (r.data) rows = r.data;
  } catch (e) {}
  if (tab !== 'all') rows = rows.filter(r => r.player_type === tab);
  rows = rows.slice(0, 10);
  if (!rows.length) { body.innerHTML = '<div class="empty-ill"><div class="ei">🏆</div><p>لسه مفيش نتائج في اللوحة دي — كن أول اسم يظهر هنا 🏆</p></div>'; return; }
  const medals = ['🥇', '🥈', '🥉'];
  const myPhoto = (window.C7Profile && ME) ? window.C7Profile.photo() : null;
  const isMine = r => !!ME && r.display_name === ME.name && +r.total_points === totalPoints();
  // the leader's own entry (membership 573 signed in) carries her title; the public
  // view exposes no membership numbers, so her row is matched by name+points like isMine
  const isLeaderRow = r => isLeader() && maskName(r) === String(ME.name || '').trim() && +r.total_points === totalPoints();
  const nameCell = (r, mine) => `${mine && myPhoto ? `<img class="lb-av" src="${myPhoto}" alt="">` : ''}${esc(maskName(r))} <span class="badge ${r.player_type === 'volunteer' ? 'vol' : ''}">${r.player_type === 'volunteer' ? 'متطوع' : 'زائر'}</span>${isLeaderRow(r) ? ` <span class="badge leader">🎖 ${LEADER_TITLE}</span>` : ''}`;
  // podium for the top 3, ranked rows for the rest (v11 immersion)
  const top = rows.slice(0, 3), rest = rows.slice(3);
  const podOrder = [top[1], top[0], top[2]].filter(Boolean); // 2nd, 1st, 3rd — winner in the middle
  const podCls = r => r === top[0] ? 'p1' : r === top[1] ? 'p2' : 'p3';
  body.innerHTML =
    `<div class="podium">${podOrder.map(r => `<div class="pod ${podCls(r)}${isMine(r) ? ' me' : ''}"><div class="pm">${medals[rows.indexOf(r)]}</div><div class="pn">${nameCell(r, isMine(r))}</div><div class="pp">${AR(r.total_points)} نقطة</div><div class="pbase"></div></div>`).join('')}</div>` +
    (rest.length ? `<div class="lb-rows">${rest.map((r, j) => {
      const mine = isMine(r);
      return `<div class="lb-row${mine ? ' me' : ''}"><span class="rk">${AR(j + 4)}</span><span class="nm">${nameCell(r, mine)}</span><span class="pts">${AR(r.total_points)}</span></div>`;
    }).join('')}</div>` : '') +
    `<p style="color:var(--muted); font-size:12.5px; line-height:1.9">اللوحة بتعرض الاسم وعدد النقاط بس، من غير أي بيانات خاصة.</p>`;
}

/* =============== library =============== */
function renderLibrary() {
  const body = el('libraryBody'); body.innerHTML = '';
  const cards = [];
  let totalCards = 0;
  DATA.seasons.forEach(s => s.episodes.forEach(ep => { if (ep.card) { totalCards++; if (epDone(ep.id)) cards.push({ep, s}); } }));
  if (!cards.length) {
    body.innerHTML = '<div class="card"><div class="empty-ill"><div class="ei">📚</div><p>لسه ما فتحتش بطاقات. بطاقات المعرفة بتتفتح لما تخلص حلقات معينة في القصة — أول بطاقة مستنياك في الحلقة الأولى من الموسم الأول 📖</p></div></div>';
    return;
  }
  // collection header: progress ring + count (v11 immersion)
  const pct = totalCards ? Math.round(cards.length / totalCards * 100) : 0;
  const head = document.createElement('div'); head.className = 'card'; head.style.marginTop = '0';
  head.innerHTML = `<div class="lib-head"><div class="lib-ring" style="--p:${pct}"><i>📚</i></div><div class="lt"><b>مجموعتك: ${AR(cards.length)} من ${AR(totalCards)} بطاقة</b><span>كل بطاقة فتحتها هي معلومة أنقذت بيها حد — كمّل الرحلة واجمع الباقي.</span></div></div>`;
  body.appendChild(head);
  // cards grouped under their season (v11 immersion)
  let lastSeason = null;
  cards.forEach(({ep, s}) => {
    if (s !== lastSeason) {
      lastSeason = s;
      const n = cards.filter(c => c.s === s).length;
      const sh = document.createElement('div'); sh.className = 'lib-season';
      sh.innerHTML = `الموسم ${AR(s.num)} «${esc(s.title)}»<span class="cnt">${AR(n)} ${n === 1 ? 'بطاقة' : 'بطاقات'}</span>`;
      body.appendChild(sh);
    }
    const kc = document.createElement('div'); kc.className = 'know-card';
    kc.innerHTML = `<img class="kc-art" src="assets/scenes/${ep.id}.webp" alt="" loading="lazy" onerror="this.remove()"><div class="kc-in"><h4>📖 ${esc(ep.card.title)}</h4><p style="font-size:12px; color:#c9a44e; margin:0 0 6px">من «${ep.title}» — الموسم ${AR(s.num)}</p><ul>${ep.card.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
    body.appendChild(kc);
  });
}

/* =============== result card — achievement card redo (2026-12-11) ===============
   FUT-style prestige card: player is the hero. No Ez / no JARVIS branding. */
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
let CARD_ANIM = null;          // rAF id while the entrance animation runs
let CARD_FINAL = null;         // () => draws the final static frame (export-safe)
async function drawCard() {
  const cv = el('cardCanvas'), ctx = cv.getContext('2d');
  const W = 1080, H = 1350;
  try { await document.fonts.ready; } catch (e) {}
  const prof = window.C7Profile || null;
  const photoSrc = prof ? prof.photo() : null;
  const [logo, han, me3] = await Promise.all([
    loadImg('assets/logo.png'), loadImg('assets/haneen-full.webp'),
    photoSrc ? loadImg(photoSrc) : Promise.resolve(null)]);
  const pts = totalPoints(), st = totalStars(), maxSt = Math.max(1, allEpisodes().length * 3);
  const epsDone = Object.keys(P.episodes || {}).length, epsTotal = allEpisodes().length;
  const badgeCount = prof ? prof.badges().filter(x => x.unlocked).length : 0;
  const topB = prof ? prof.topBadges(4) : [];
  const rank = rankFor(pts);
  const title = prof ? prof.title() : rank;
  // material tiers: bronze -> silver -> gold -> black-gold elite
  const tier = pts >= 400 ? 3 : pts >= 240 ? 2 : pts >= 100 ? 1 : 0;
  const MAT = [
    { acc: '#c08a52', hi: '#e6c39a', deep: '#6e4a26', bg0: '#1c110a', bg1: '#0d0906', glow: 'rgba(192,138,82,' },
    { acc: '#c9cfda', hi: '#f2f5fa', deep: '#7d8595', bg0: '#14161c', bg1: '#090a0d', glow: 'rgba(201,207,218,' },
    { acc: '#d9a441', hi: '#ffe9a8', deep: '#8a6420', bg0: '#1d1206', bg1: '#0c0803', glow: 'rgba(217,164,65,' },
    { acc: '#e8b84b', hi: '#fff3c4', deep: '#9a741f', bg0: '#12060a', bg1: '#050505', glow: 'rgba(232,184,75,' }
  ][tier];
  const RED = '#e8112d';
  const chamfer = (c, x, y, w, h, cut) => {
    c.beginPath();
    c.moveTo(x + cut, y); c.lineTo(x + w - cut, y); c.lineTo(x + w, y + cut);
    c.lineTo(x + w, y + h - cut); c.lineTo(x + w - cut, y + h); c.lineTo(x + cut, y + h);
    c.lineTo(x, y + h - cut); c.lineTo(x, y + cut); c.closePath();
  };
  const accGrad = (c, x0, y0, x1, y1) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, MAT.hi); g.addColorStop(.42, MAT.acc); g.addColorStop(.68, MAT.deep); g.addColorStop(1, MAT.hi);
    return g;
  };

  /* ---------- static layer ---------- */
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const b = base.getContext('2d');
  b.save(); chamfer(b, 6, 6, W - 12, H - 12, 54); b.clip();
  // material background
  const bg = b.createLinearGradient(0, 0, W * .7, H);
  bg.addColorStop(0, MAT.bg0); bg.addColorStop(.55, '#0a0508'); bg.addColorStop(1, MAT.bg1);
  b.fillStyle = bg; b.fillRect(0, 0, W, H);
  // brushed-metal diagonal texture (seeded)
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  b.save(); b.translate(W / 2, H / 2); b.rotate(-0.42);
  for (let i = 0; i < 340; i++) {
    const y = (rnd() - .5) * 2100;
    b.strokeStyle = rnd() > .5 ? 'rgba(255,255,255,' + (0.012 + rnd() * 0.03) + ')' : 'rgba(0,0,0,' + (0.05 + rnd() * 0.10) + ')';
    b.lineWidth = rnd() > .85 ? 2.2 : 1;
    b.beginPath(); b.moveTo(-1200, y); b.lineTo(1200, y + (rnd() - .5) * 26); b.stroke();
  }
  b.restore();
  // diagonal sheen band
  const sheen = b.createLinearGradient(0, H, W, 0);
  sheen.addColorStop(.30, 'rgba(255,255,255,0)'); sheen.addColorStop(.47, MAT.glow + '0.07)');
  sheen.addColorStop(.53, 'rgba(255,255,255,0.045)'); sheen.addColorStop(.66, 'rgba(255,255,255,0)');
  b.fillStyle = sheen; b.fillRect(0, 0, W, H);
  // red aura behind the hero
  const aura = b.createRadialGradient(700, 400, 60, 700, 400, 720);
  aura.addColorStop(0, 'rgba(232,17,45,.34)'); aura.addColorStop(.55, 'rgba(232,17,45,.10)'); aura.addColorStop(1, 'rgba(232,17,45,0)');
  b.fillStyle = aura; b.fillRect(0, 0, W, H);
  // ghost numeral 7
  b.save();
  b.font = '800 980px Almarai, sans-serif'; b.textAlign = 'center';
  b.transform(1, 0, -0.08, 1, 70, 0);
  b.fillStyle = MAT.glow + '0.04)'; b.fillText('7', 760, 880);
  b.lineWidth = 2; b.strokeStyle = MAT.glow + '0.10)'; b.strokeText('7', 760, 880);
  b.restore();

  /* hero photo: large, feather-blended, duotone-graded */
  const hero = document.createElement('canvas'); hero.width = 760; hero.height = 860;
  const hc = hero.getContext('2d');
  if (me3) {
    const sc = Math.max(760 / me3.width, 860 / me3.height);
    const dw = me3.width * sc, dh = me3.height * sc;
    hc.filter = 'contrast(1.10) saturate(0.78) brightness(1.02)';
    hc.drawImage(me3, (760 - dw) / 2, Math.min(0, (860 - dh) * 0.18), dw, dh);
    hc.filter = 'none';
    // duotone grade: deep-red shadows, warm highlights
    hc.globalCompositeOperation = 'multiply';
    const dm = hc.createLinearGradient(0, 0, 0, 860);
    dm.addColorStop(0, '#f5e9e2'); dm.addColorStop(.55, '#c9a49b'); dm.addColorStop(1, '#5c1a22');
    hc.fillStyle = dm; hc.fillRect(0, 0, 760, 860);
    hc.globalCompositeOperation = 'screen';
    const ds = hc.createRadialGradient(380, 240, 40, 380, 240, 560);
    ds.addColorStop(0, 'rgba(255,214,170,.20)'); ds.addColorStop(1, 'rgba(255,214,170,0)');
    hc.fillStyle = ds; hc.fillRect(0, 0, 760, 860);
    hc.globalCompositeOperation = 'source-over';
  } else {
    // no photo: crescent emblem hero
    const cg = hc.createRadialGradient(380, 380, 40, 380, 380, 420);
    cg.addColorStop(0, 'rgba(232,17,45,.30)'); cg.addColorStop(1, 'rgba(232,17,45,0)');
    hc.fillStyle = cg; hc.fillRect(0, 0, 760, 860);
    hc.save(); hc.translate(380, 400);
    hc.beginPath(); hc.arc(0, 0, 210, 0, Math.PI * 2); hc.arc(128, -34, 162, 0, Math.PI * 2);
    hc.fillStyle = RED; hc.fill('evenodd');
    hc.restore();
  }
  // feather mask: fade left + bottom into the card
  hc.globalCompositeOperation = 'destination-in';
  const fm = hc.createLinearGradient(0, 0, 760, 0);
  fm.addColorStop(0, 'rgba(0,0,0,0)'); fm.addColorStop(.30, 'rgba(0,0,0,1)'); fm.addColorStop(1, 'rgba(0,0,0,1)');
  hc.fillStyle = fm; hc.fillRect(0, 0, 760, 860);
  const fm2 = hc.createLinearGradient(0, 0, 0, 860);
  fm2.addColorStop(0, 'rgba(0,0,0,1)'); fm2.addColorStop(.52, 'rgba(0,0,0,1)'); fm2.addColorStop(1, 'rgba(0,0,0,0)');
  hc.fillStyle = fm2; hc.fillRect(0, 0, 760, 860);
  const fm3 = hc.createLinearGradient(0, 0, 0, 860);
  fm3.addColorStop(0, 'rgba(0,0,0,0)'); fm3.addColorStop(.16, 'rgba(0,0,0,1)'); fm3.addColorStop(1, 'rgba(0,0,0,1)');
  hc.fillStyle = fm3; hc.fillRect(0, 0, 760, 860);
  const fm4 = hc.createLinearGradient(0, 0, 760, 0);
  fm4.addColorStop(0, 'rgba(0,0,0,1)'); fm4.addColorStop(.93, 'rgba(0,0,0,1)'); fm4.addColorStop(1, 'rgba(0,0,0,0)');
  hc.fillStyle = fm4; hc.fillRect(0, 0, 760, 860);
  hc.globalCompositeOperation = 'source-over';
  b.drawImage(hero, 320, 24);
  // floor shadow under hero
  const fs = b.createRadialGradient(720, 852, 30, 720, 852, 360);
  fs.addColorStop(0, 'rgba(0,0,0,.55)'); fs.addColorStop(1, 'rgba(0,0,0,0)');
  b.save(); b.translate(720, 852); b.scale(1, .16); b.translate(-720, -852);
  b.fillStyle = fs; b.fillRect(340, 500, 760, 720); b.restore();

  /* top-right: CODE 7 mark, small and tasteful */
  if (logo) {
    b.save();
    b.beginPath(); b.arc(972, 118, 56, 0, Math.PI * 2);
    b.fillStyle = 'rgba(8,8,10,.72)'; b.fill();
    b.lineWidth = 2.4; b.strokeStyle = accGrad(b, 916, 62, 1028, 174); b.stroke();
    b.beginPath(); b.arc(972, 118, 50, 0, Math.PI * 2); b.clip();
    b.drawImage(logo, 922, 68, 100, 100);
    b.restore();
  }
  b.textAlign = 'right'; b.fillStyle = 'rgba(255,255,255,.66)';
  b.font = '700 25px Almarai, sans-serif';
  b.fillText('بطاقة إنجاز', 1028, 212);

  /* rating block (top-left, FUT-style) — score number is dynamic */
  b.textAlign = 'left';
  b.fillStyle = 'rgba(255,255,255,.72)'; b.font = '700 27px Almarai, sans-serif';
  b.fillText('نقطة', 66, 306);
  const rule = b.createLinearGradient(62, 0, 330, 0);
  rule.addColorStop(0, MAT.acc); rule.addColorStop(1, MAT.glow + '0)');
  b.fillStyle = rule; b.fillRect(62, 330, 268, 3);
  b.fillStyle = accGrad(b, 62, 350, 62, 410);
  b.font = '800 52px Almarai, sans-serif';
  b.fillText(rank, 62, 408);
  b.fillStyle = 'rgba(255,255,255,.78)'; b.font = '700 28px Almarai, sans-serif';
  b.fillText(ME.type === 'volunteer' ? 'متطوع الهلال الأحمر' : 'زائر', 64, 452);
  if (title && title !== rank) {
    b.fillStyle = MAT.hi; b.font = '700 27px Almarai, sans-serif';
    b.fillText('«' + title + '»', 64, 494);
  }
  // crescent mark under rating block
  b.save(); b.translate(96, 566);
  b.beginPath(); b.arc(0, 0, 34, 0, Math.PI * 2); b.arc(23, -6, 26, 0, Math.PI * 2);
  b.fillStyle = RED; b.fill('evenodd');
  b.restore();

  const vd = b.createLinearGradient(0, 110, 0, 780);
  vd.addColorStop(0, 'rgba(255,255,255,0)'); vd.addColorStop(.25, MAT.glow + '0.35)');
  vd.addColorStop(.8, MAT.glow + '0.12)'); vd.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = vd; b.fillRect(338, 110, 2, 670);

  /* name band */
  b.textAlign = 'right';
  b.shadowColor = 'rgba(0,0,0,.75)'; b.shadowBlur = 18; b.shadowOffsetY = 5;
  b.fillStyle = '#ffffff';
  let nameSize = 88;
  const nm = ME.name || '';
  b.font = '800 ' + nameSize + 'px Almarai, sans-serif';
  while (b.measureText(nm).width > 900 && nameSize > 44) { nameSize -= 4; b.font = '800 ' + nameSize + 'px Almarai, sans-serif'; }
  b.fillText(nm, 1014, 934);
  b.shadowBlur = 0; b.shadowOffsetY = 0;
  const nr = b.createLinearGradient(1014, 0, 66, 0);
  nr.addColorStop(0, MAT.acc); nr.addColorStop(.55, RED); nr.addColorStop(1, 'rgba(232,17,45,0)');
  b.fillStyle = nr; b.fillRect(66, 958, 948, 4);

  /* stats grid (FUT attributes) */
  const stats = [
    ['النقاط', AR(pts)], ['النجوم', AR(st) + ' / ' + AR(maxSt)],
    ['الأوسمة', AR(badgeCount)], ['الحلقات', AR(epsDone) + ' / ' + AR(epsTotal)]
  ];
  const cellW = 948 / 4, sy = 990;
  stats.forEach(([label, val], i) => {
    const cx = 1014 - cellW * i - cellW / 2;   // RTL order
    b.textAlign = 'center';
    b.fillStyle = '#ffffff'; b.font = '800 54px Almarai, sans-serif';
    b.fillText(val, cx, sy + 58);
    b.fillStyle = MAT.glow + '0.95)'; b.font = '700 26px Almarai, sans-serif';
    b.fillText(label, cx, sy + 100);
    if (i < 3) {
      b.strokeStyle = 'rgba(255,255,255,.14)'; b.lineWidth = 1.6;
      b.beginPath(); b.moveTo(1014 - cellW * (i + 1), sy + 8); b.lineTo(1014 - cellW * (i + 1), sy + 92); b.stroke();
    }
  });
  b.strokeStyle = 'rgba(255,255,255,.12)'; b.lineWidth = 1.4;
  b.beginPath(); b.moveTo(66, sy + 126); b.lineTo(1014, sy + 126); b.stroke();

  /* footer */
  b.textAlign = 'center';
  b.fillStyle = '#ff4658'; b.font = '800 30px Almarai, sans-serif';
  b.fillText('كل ثانية بتفرق… وكل قرار صح معناه نبضة بتكمل', W / 2, 1304);
  b.fillStyle = 'rgba(255,255,255,.82)'; b.font = '700 27px Almarai, sans-serif';
  b.fillText('الهلال الأحمر المصري — فرع جنوب سيناء', W / 2, 1338);

  /* leader seal (small, certificate-style) */
  if (han) {
    const sx = 132, sySeal = 1178, sr = 46;
    b.save();
    b.shadowColor = 'rgba(0,0,0,.6)'; b.shadowBlur = 16; b.shadowOffsetY = 5;
    b.beginPath(); b.arc(sx, sySeal, sr + 7, 0, Math.PI * 2); b.fillStyle = '#0b0608'; b.fill();
    b.restore();
    b.beginPath(); b.arc(sx, sySeal, sr + 7, 0, Math.PI * 2);
    b.lineWidth = 3; b.strokeStyle = accGrad(b, sx - sr, sySeal - sr, sx + sr, sySeal + sr); b.stroke();
    b.beginPath(); b.arc(sx, sySeal, sr + 1, 0, Math.PI * 2);
    b.lineWidth = 1.4; b.strokeStyle = 'rgba(232,17,45,.85)'; b.stroke();
    b.save(); b.beginPath(); b.arc(sx, sySeal, sr, 0, Math.PI * 2); b.clip();
    const crop = Math.min(han.width, han.height * 0.42);
    b.drawImage(han, (han.width - crop) / 2, 0, crop, crop, sx - sr, sySeal - sr, sr * 2, sr * 2);
    b.restore();
    b.textAlign = 'center'; b.fillStyle = MAT.hi; b.font = '700 21px Almarai, sans-serif';
    b.fillText('القائدة حنين', sx, sySeal + sr + 32);
  }
  b.restore(); // un-clip chamfer

  /* frame: double hairline, chamfered */
  chamfer(b, 6, 6, W - 12, H - 12, 54);
  b.lineWidth = 4; b.strokeStyle = accGrad(b, 0, 0, W, H); b.stroke();
  chamfer(b, 22, 22, W - 44, H - 44, 44);
  b.lineWidth = 1.3; b.strokeStyle = MAT.glow + '0.40)'; b.stroke();
  // corner ticks
  b.strokeStyle = MAT.hi; b.lineWidth = 3; b.lineCap = 'round';
  [[34, 92, 34, 34, 92, 34], [W - 92, 34, W - 34, 34, W - 34, 92],
   [W - 34, H - 92, W - 34, H - 34, W - 92, H - 34], [92, H - 34, 34, H - 34, 34, H - 92]
  ].forEach(([x1, y1, x2, y2, x3, y3]) => {
    b.beginPath(); b.moveTo(x1, y1); b.lineTo(x2, y2); b.lineTo(x3, y3); b.stroke();
  });

  /* ---------- dynamic layer: score count-up + badges + shine ---------- */
  const drawScore = (val) => {
    const txt = AR(Math.round(val));
    ctx.save(); ctx.textAlign = 'left';
    ctx.font = '800 ' + (txt.length < 2 ? 280 : 196) + 'px Almarai, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(0, 84, 0, 282);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.58, MAT.hi); g.addColorStop(1, MAT.acc);
    ctx.fillStyle = g;
    ctx.fillText(txt, 58, 280);
    ctx.restore();
  };
  const drawBadges = (prog) => {
    const by = 1178;
    if (!topB.length) {
      ctx.save(); ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = '700 27px Almarai, sans-serif';
      ctx.fillText('أوسمتك جاية — العب واجمعها', W / 2 + 60, by + 14);
      ctx.restore(); return;
    }
    const gap = 34, disc = 40;
    ctx.font = '700 25px Almarai, sans-serif';
    const widths = topB.map(x => Math.max(disc * 2, ctx.measureText(x.name).width + 14));
    const totalW = widths.reduce((a, c) => a + c, 0) + gap * (topB.length - 1);
    let bx = W / 2 + 70 + totalW / 2;   // RTL, shifted right of the leader seal
    topB.forEach((bd, i) => {
      bx -= widths[i];
      const p = Math.min(1, Math.max(0, prog * 1.7 - i * 0.22));
      if (p > 0) {
        const ease = 1 - Math.pow(1 - p, 3);
        const cx = bx + widths[i] / 2, cy = by + (1 - ease) * 26;
        ctx.save(); ctx.globalAlpha = ease;
        // ribbon tails
        ctx.fillStyle = '#8f0a1e';
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy + 26); ctx.lineTo(cx - 4, cy + 26); ctx.lineTo(cx - 10, cy + 58); ctx.lineTo(cx - 24, cy + 50); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 17, cy + 26); ctx.lineTo(cx + 4, cy + 26); ctx.lineTo(cx + 10, cy + 58); ctx.lineTo(cx + 24, cy + 50); ctx.closePath(); ctx.fill();
        // medal disc
        ctx.beginPath(); ctx.arc(cx, cy, disc, 0, Math.PI * 2);
        const mg = ctx.createRadialGradient(cx - 14, cy - 16, 6, cx, cy, disc + 4);
        mg.addColorStop(0, '#17100a'); mg.addColorStop(1, '#050505');
        ctx.fillStyle = mg; ctx.fill();
        ctx.lineWidth = 3.4; ctx.strokeStyle = accGrad(ctx, cx - disc, cy - disc, cx + disc, cy + disc); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, disc - 8, 0, Math.PI * 2);
        ctx.lineWidth = 1.2; ctx.strokeStyle = MAT.glow + '0.45)'; ctx.stroke();
        ctx.textAlign = 'center'; ctx.font = '38px Almarai, sans-serif';
        ctx.fillText(bd.icon, cx, cy + 14);
        ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = '700 25px Almarai, sans-serif';
        ctx.fillText(bd.name, cx, cy + 88);
        ctx.restore();
      }
      bx -= gap;
    });
  };
  const frame = (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);
    drawScore(pts * (1 - Math.pow(1 - Math.min(1, t * 1.2), 3)));
    drawBadges(Math.min(1, Math.max(0, (t - 0.3) / 0.7)));
    if (t < 1) {   // single tasteful shine sweep
      ctx.save(); chamfer(ctx, 6, 6, W - 12, H - 12, 54); ctx.clip();
      const x = -420 + (W + 840) * t;
      const sg = ctx.createLinearGradient(x, 0, x + 340, H * .55);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,240,205,.10)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  };
  CARD_FINAL = () => { if (CARD_ANIM) cancelAnimationFrame(CARD_ANIM); CARD_ANIM = null; frame(1); };
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) { CARD_FINAL(); return; }
  const t0 = performance.now(), DUR = 1400;
  const tick = (now) => {
    const t = Math.min(1, (now - t0) / DUR);
    frame(t);
    if (t < 1) CARD_ANIM = requestAnimationFrame(tick);
    else { CARD_ANIM = null; frame(1); }
  };
  if (CARD_ANIM) cancelAnimationFrame(CARD_ANIM);
  CARD_ANIM = requestAnimationFrame(tick);
}

/* =============== boot =============== */
let INTRO_DEAD = false;
async function boot() {
  wireAuth(); wireHome();
  if (RECOVERY_MODE) showRecovery();
  try {
    const [s, l, b] = await Promise.all([
      fetch('data/seasons.json', { cache: 'no-store' }).then(r => r.json()),
      fetch('data/lines.json', { cache: 'no-store' }).then(r => r.json()),
      fetch('data/bank.json', { cache: 'no-store' }).then(r => r.json())
    ]);
    DATA.seasons = s.seasons; DATA.lines = l; DATA.bank = b;
    // quick-situations data is an add-on: if it fails to load, the rest of the game must still work
    try { DATA.sim = await fetch('data/sim.json', { cache: 'no-store' }).then(r => r.json()); } catch (e) { DATA.sim = null; }
  } catch (e) {
    el('introTxt').textContent = 'محتاج اتصال بالإنترنت أول مرة عشان أحمل اللعبة.';
    return;
  }
  // intro typewriter: H-001..H-007 — starts ONLY from the start gate (browsers block autoplay audio)
  const seq = ['H-001', 'H-002', 'H-003', 'H-004', 'H-005', 'H-006', 'H-007'].map(lineById);
  let i = 0;
  const node = el('introTxt');
  // living Haneen (SadTalker clips): during the intro she speaks as a real talking video;
  // any failure falls back silently to the classic audio path for that line.
  // HOLD-BACK (standing): the clip set stays EMPTY in the shipped build — living-Haneen
  // production is not approved yet (H-001 sample rejected 2026-12-09); the intro uses
  // the classic audio path for every line until Mohamed approves the clips.
  const INTRO_CLIPS = new Set([]);
  const vid = el('introVid');
  const hrow = document.querySelector('.haneen-row');
  const stepIntro = () => {
    if (INTRO_DEAD) return;
    if (i >= seq.length) { if (hrow) hrow.classList.remove('live'); if (vid) { try { vid.pause(); } catch (e) {} vid.style.display = 'none'; } return; }
    const line = seq[i]; i++;
    const aud = typewrite(node, line.text, line.id);
    const wait = Math.max(2600, line.text.length * 46);
    let done = false;
    const adv = () => { if (!done) { done = true; stepIntro(); } };
    const useAudio = () => {
      if (!aud) { setTimeout(adv, wait); return; }
      aud.onended = adv;
      let fb = setTimeout(adv, wait + 9000);
      aud.onloadedmetadata = () => { clearTimeout(fb); fb = setTimeout(adv, (aud.duration || 0) * 1000 + 2500); };
      aud.addEventListener('playfailed', () => { clearTimeout(fb); fb = setTimeout(adv, wait); });
    };
    if (vid && INTRO_CLIPS.has(line.id)) {
      if (aud) { try { aud.pause(); aud.currentTime = 0; } catch (e) {} }
      try { vid.muted = !!(typeof SETTINGS !== 'undefined' && SETTINGS.muted); } catch (e) {}
      vid.src = 'living-haneen/intro/' + line.id + '.mp4';
      if (hrow) hrow.classList.add('live');
      vid.style.display = 'block';
      let fell = false;
      const fall = () => {
        if (fell || done) return; fell = true;
        vid.style.display = 'none'; if (hrow) hrow.classList.remove('live');
        try { ambDuck(false); } catch (e) {}
        if (aud) { try { aud.currentTime = 0; const p = aud.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
        useAudio();
      };
      vid.onerror = fall;
      vid.onended = () => { try { ambDuck(false); } catch (e) {} adv(); };
      const pr = vid.play(); if (pr && pr.catch) pr.catch(fall);
      try { ambDuck(true); } catch (e) {}
      setTimeout(() => { if (!done && !fell && vid.readyState < 2) fall(); }, 7000);
      setTimeout(adv, wait + 14000);
    } else useAudio();
  };
  const gate = el('btnStartIntro');
  if (gate) gate.onclick = () => { gate.remove(); snd('click'); stepIntro(); };
  else stepIntro();
  // existing session?
  try {
    const sess = (await sb.auth.getSession()).data.session;
    if (sess && sess.user) { ME = {userId: sess.user.id, type: null, name: '', phone: null}; routeAfterLogin(sess.user); }
  } catch (e) {}
}
document.addEventListener('DOMContentLoaded', boot);

/* =============== PWA service worker (WS4) — defensive: a failure here can never break the game =============== */
try {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
    });
  }
} catch (e) {}
