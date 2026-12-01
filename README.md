# OJEK RUSH — Jakarta

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sholaah/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sholaah/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Entry for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): an original top-down arcade game set in Jakarta. You ride an ojek (motorbike taxi) through five lanes of traffic — angkot, bajaj, TransJakarta buses, trucks — picking up six named passengers (Bu Ratna the teacher, Sinta the late student, Mbak Ayu the nurse…) and dropping them at their destinations for fares and tips. Near-misses pay, boosting doubles your score, fuel runs out if you dawdle, and every crash tells you exactly what hit you.

- **Controls:** ← → / A D steer, ↑ gas, ↓ brake, Space boost; mouse steers, click boosts. P pause, R instant restart, M mute.
- **Structure:** score top-center, helmets (lives) top-right, shift top-left, fuel bottom-left, passenger card bottom-right.
- **Depth:** 5 shifts (morning → rush hour → rain → night market → overtime), 7 vehicle types, 6 passengers with stories, 16 feats, combo multiplier, tip system.
- **Tech:** plain static files under `game/` (canvas 2D, no libraries, no network), synthesized WebAudio sound, deterministic staged screenshots via `?shot=start|play|rush|end&seed=N`.

Run it: serve `game/` with any static server and open `index.html`. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
