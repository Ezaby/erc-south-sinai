# CODE 7 — Sound Sources (WS2 per-episode sound design, 2026-12-04)

Licence policy for this workstream: **Public Domain / CC0 / CC BY only** (no SA/NC/ND).
Every file below was built by `launch-prep/ws2/build_sfx.py` (numpy + ffmpeg):
ambient beds are 26 s seamless loops (3 s wrap crossfade), mono, 48 kbps MP3,
normalised to ≈ −26 dBFS RMS with −7 dB peak headroom (they sit under voice;
the engine ducks them to 30 % during lines). Event SFX are trimmed tight,
64 kbps MP3, ≈ −15 dBFS RMS / −3 dB peak.

## Real recordings used (Wikimedia Commons)

| Base recording | Author | Licence | Source URL | Used in |
|---|---|---|---|---|
| Nosferatu thunderclap | Richard Humphries | CC BY 4.0 | https://upload.wikimedia.org/wikipedia/commons/a/ac/Nosferatu_thunderclap_-_Richard_Humphries.wav | `sfx-ev-thunderclap.mp3` (loudest 4.5 s); low rumble layer in `sfx-s2e1-rain.mp3` |
| Underwater sound of a river | Thomas Bresson | CC BY 4.0 | https://upload.wikimedia.org/wikipedia/commons/2/24/Underwater_sound_of_a_river.mp3 | layers in `sfx-s2e3-yard`, `sfx-s2e4-rush`, `sfx-ev-splash` |
| Playground swings | Gravity Sound | CC BY 4.0 | https://upload.wikimedia.org/wikipedia/commons/5/5f/Playground_swings_%28Gravity_Sound%29.wav | beds `sfx-s2e6-shelter`, `sfx-s4e2-schoolyard`, `sfx-s4e7-camp` (low-passed, low level) |
| Folha de S. Paulo 6pm Siren | Vrsooo | CC0 | https://upload.wikimedia.org/wikipedia/commons/f/f8/Folha_de_S._Paulo_6pm_Siren.wav | `sfx-ev-sirenpass.mp3` (7 s swell segment, pass-by envelope); distant layer in `sfx-s2e3-yard` |
| Static B | Oreocooke | CC0 | https://upload.wikimedia.org/wikipedia/commons/7/77/Static_B.wav | static bursts in `sfx-s3e1-ops`; base of `sfx-ev-radio` |
| Glass breaking | Gravity Sound | CC BY 4.0 | https://upload.wikimedia.org/wikipedia/commons/a/af/Glass_breaking_%28Gravity_Sound%29.wav | `sfx-ev-glass.mp3`; layer in `sfx-ev-crash` |
| Referee whistle blow, gymnasium | SpliceSound | CC0 | https://upload.wikimedia.org/wikipedia/commons/7/7d/218318_splicesound_referee-whistle-blow-gymnasium.wav | `sfx-ev-whistle.mp3` |
| Applause-2 | Sandermotions | CC0 | https://upload.wikimedia.org/wikipedia/commons/6/6d/277021_sandermotions_applause-2.wav | `sfx-ev-applause.mp3` |
| Car Horn | 15HPanska_Ruttner_Jan | CC0 | https://upload.wikimedia.org/wikipedia/commons/8/8c/Car_Horn.wav | `sfx-ev-horns.mp3`; layers in `sfx-s3e4b-traffic` |

Attribution for CC BY works is given here per licence terms.

## Game's pre-existing sfx used as layers (already shipped with CODE 7)

`sfx/rain.mp3` (s2e1 bed), `sfx/wind.mp3` (s1e2/s2e2 pitch-shifted/s2e5/s3e5b/s4e3/s4e6),
`sfx/flood.mp3` (s2e4), `sfx/crowd.mp3` (low-passed murmur in most crowd beds),
`sfx/siren.mp3` (s3e4a passes), `sfx/cheer.mp3` (swells in s1e5). EQ/level/loop processing only.

## Procedurally synthesised (no external source — generated in build_sfx.py)

Filtered brown/white noise, sine partials and envelopes, per the task's documented
fallback for sounds that could not be fetched in an allowed licence:
- Beds: `sfx-s1e3-highway` & `sfx-s3e2-ringroad` & traffic layers (procedural traffic:
  brown-noise rumble + band-limited pass-by swells), `sfx-s1e4-fire` & `sfx-s3e3a-fireroar`
  (brown noise + random crackle pops; roar adds slow tremolo), `sfx-s1e6-office`,
  `sfx-s4e1-office`, `sfx-s4e8-coord` (room tone + sparse key clicks; s4e8 adds printer
  bursts baked at low level via the event file at intro), `sfx-s2e5-drips` &
  `sfx-s3e3b-dripfuel` (pitch-decaying sine drips over a quiet floor), `sfx-s3e5a-hoses`
  (band-passed noise spray + low fire), `sfx-s3e6-dawn` (sine-sweep bird chirps, sparse,
  over a low city floor), `sfx-s4e4-digging` (pick-hit pattern over night rumble),
  `sfx-s4e5-rescue` (diesel machinery chug + pick hits), room-tone components elsewhere.
- Event SFX: `sfx-ev-crash` (noise/sine impact + real glass layer), `sfx-ev-extinguisher`
  (band noise burst), `sfx-ev-radio` (real CC0 static + procedural beeps, **no speech**),
  `sfx-ev-splash`, `sfx-ev-rope` (creak sweep), `sfx-ev-quake` & `sfx-ev-aftershock`
  (low brown rumble), `sfx-ev-rubble`, `sfx-ev-pickaxe`, `sfx-ev-excavator`,
  `sfx-ev-schoolbell` (struck sine partials), `sfx-ev-stamp`, `sfx-ev-printer`,
  `sfx-ev-explosion` (small distant pop), `sfx-ev-engine`, `sfx-ev-chains` (metal pings
  over rumble), `sfx-ev-sand`, `sfx-ev-hose`, `sfx-ev-breathing` (slow filtered-noise
  swells), `sfx-ev-phonebuzz`, `sfx-ev-shutter`, `sfx-ev-doorclose`.

## Rejected during sourcing (checked, NOT used)

- CC BY-SA recordings found for rain/fire/siren/bell/water/baby-cry/dog-bark — outside
  the PD/CC0/CC-BY-only policy of this workstream.
- A "traffic" FLAC that spectrogram inspection showed to be a BioAcoustica **cricket**
  recording; "earthquake"/"digging" files that were **spoken-word pronunciation** clips;
  a 528 s film soundtrack for "car crash" (speech content). All rejected on content, not
  just licence — crash/rumble/digging were synthesised instead.
- No crying/screaming recordings were added: per the design list's sensitivity note,
  distress sounds stay with the game's existing short, distant gasp/scream cues.

## File inventory

29 ambient beds `sfx-s<season>e<ep>-<slug>.mp3` (one per episode incl. s3 path variants
s3e3a/s3e4a/s3e5a and s3e3b/s3e4b/s3e5b) + 28 event files `sfx-ev-*.mp3`.
Total added: **5.04 MB** (manifest with per-file sizes: `launch-prep/ws2/manifest.json`).
