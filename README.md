[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hilmadenada/astra-cartographer/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hilmadenada/astra-cartographer/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200

# Astra Cartographer

**Make the best space exploration game** — make.fun bounty
`best-space-exploration-game-20261204-1200` · $175 prize pool, 50 paid places ·
no entry fee · entries open 4 Dec 2026 19:00 WIB, close 7 Dec 2026 19:00 WIB.

> Status: **submitted for round 1 on 5 Dec 2026 12:42 WIB (submission 01a244b9-ba39-73c0-bb0a-2d935fb126cf); round-2 improvements in progress.** Nothing paid yet.
> The repo must be created after the competition opens (4 Dec 19:00 WIB); the
> submit decision belongs to Tuan Hilma after an AI-judge evaluation (≥50% rule).

## The game

You are the cartographer-ship **SS Lontara**, mapping the ten worlds of the
**Seruni and Kala systems** before your fuel runs out. Fly a real Newtonian ship (thrust,
inertia, drag) between orbiting planets, hold a scan beam on each world to chart
it, mine asteroids with a laser for ore, dodge the belt, and refuel at the solar
station **Stasiun Surya**. Chart all seven worlds of Seruni, then fly through
the warp gate into the ember-red Kala system and chart its three worlds to
complete the star chart.

Original idea, art, sounds and names — nothing copied from a commercial game.
All art is drawn in code on canvas; all sound is synthesized WebAudio. No
network requests: the game is static files only.

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Thrust (8 directions, inertia + drag) |
| Mouse click | Autopilot to that point — click a planet to target it |
| E | Start a scan (hold still near a planet; the beam needs low speed) |
| Space / hold mouse | Fire the mining laser toward the cursor |
| 1–4 | Buy an upgrade at Stasiun Surya (while docked): 1 Tangki Cadangan, 2 Perisai Lambung, 3 Laser Berat, 4 Pemindai Cepat |
| U, then 5–7 | Open the Salvage Workshop (Bengkel Salvage) anywhere and forge mined ore into leveled upgrades: 5 Mesin Salvage, 6 Laser Salvage, 7 Lambung Salvage — 3 levels each |
| 1–3 | Pick a difficulty on the title screen: 1 Mudah, 2 Normal, 3 Sulit |
| R | Toggle Speedrun mode on the title screen (timed run vs par 5:00 / 7:00) |
| T | Start today's Daily Challenge from the title screen (the same mission for everyone that day) |
| K | Open / close the Codex (lore entries for every world, the gate, the comet, the guardian) |
| C | Continue a saved run (when a checkpoint exists) |
| P / Esc | Pause |
| M | Mute |

**Win:** chart all 10 planets — Seruni: Aruna, Bima, Srikandi, Mahesa, Candra,
Laras, Wisanggeni; Kala: Nara, Vayu, Tara. **Lose:** fuel runs out, hull hits
0%, or you burn up in the sun. **Final boss:** "Penjaga Relik" guards Tara —
defeat it with the laser (3 phases, telegraphed attacks, double damage during
telegraphs) to unlock Tara's scan, +200 score and the true ending.

**Upgrades:** spend mined ore at the station workshop — bigger fuel tank and
hull, a heavier laser, and a faster scanner. **Golden comet:** a bright comet
crosses the system about every 50 seconds; fly through it for +15 data and
+10 ore (scaled by difficulty). **Anomalies:** a side mission appears about
every 45 seconds — Sinyal Misterius (hold E near it, +20 data), Puing Kuno
(fly through, +12 ore), Badai Magnetik (fly through, +15 data, −5 hull). Every
third resolved anomaly starts a **3-step chain arc** with escalating rewards
and a final bonus. **Warp gate:** once Seruni is fully charted, fly into the
gate to reach the Kala system (Nara, Vayu, Tara) — the station stays in Seruni,
so plan your fuel. **Pirate drones:** two slow drones guard Bima and Mahesa;
they telegraph their approach and shoot for −6 hull, but 3 laser hits destroy
one for +8 ore. **Difficulty:** Mudah / Normal / Sulit on the title screen —
fuel burn, hull, anomaly pace and comet value (saved between visits). **Save /
continue:** progress is checkpointed every 5 s; the title screen offers
LANJUTKAN [C] when a checkpoint exists. **Music:** a generative ambient
loop starts on your first input — a bright track in Seruni, a darker one in
Kala, switching on warp; M mutes everything. **First run:** a guide
overlay explains the goal and controls; Space / click dismisses it.
**Codex:** K opens 13 lore entries
(one per world, plus the warp gate, the comet and the guardian) that unlock as
you play. **Speedrun:** R on the title screen starts a timed run — the win
screen shows your time against the par times (Seruni 5:00, total 7:00) and
your best time per difficulty. **Daily Challenge:** T on the title screen
starts today's mission — the date picks the seed, so everyone plays the same
system; chart 4–6 worlds and mine 30–60 ore in one run for a +150 bonus, with
the day's best score and win streak saved in the browser. **Polish:** parallax far stars, an engine
trail, hit sparks on laser impacts, and a warp flash on crossing the gate.

**Resources:** Bahan Bakar (fuel — burned by thrust, refilled at the station or
from drifting tanks), Lambung (hull — asteroid hits and sun heat), Bijih (ore —
mined from asteroids), Data (+10 per charted world). Score = data × 10 +
ore × 5 + fuel bonus + time bonus.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots are staged deterministically with `?shot=start|play|survey|end&seed=1`
(see `shots.json`); retake them with `node ../tools/shots.mjs`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`main.ts` copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`. Two runs produce
byte-identical output (verified with `diff -r`).

## Files

- `game/index.html` — the page (canvas 1280×480 logical, scaled to window)
- `game/src/config.js` — all tuning numbers, planets, palette
- `game/src/world.js` — simulation: ship physics, planets, asteroids, scanning, fuel, log
- `game/src/render.js` — canvas painting: HUD, discovery log, minimap, screens
- `game/src/input.js` — keyboard + pointer
- `game/src/audio.js` — synthesized sound effects and the ambient music loop (WebAudio, no files)
- `game/src/shots.js` — autopilot that stages the four screenshot scenes (play shot stages the Golden Comet in frame)
- `game/src/main.js` — boot + fixed-step loop + screens + first-run guide
- `game/src/daily.js` — Daily Challenge: date-seeded target, countdown, best score and win streak
- `tests/logic.mjs` — 141 Node logic tests (upgrades, comet, shake, scan, fuel, docking, collision, autopilot win, anomalies, audio, difficulty, chain arcs, warp, save/continue, drones, boss, codex, speedrun, polish, daily challenge)
- `game/src/random.js` — seeded RNG (mulberry32)
- `screenshots/` — 4 real renders: title, flight, scanning, victory
- `shots.json` — the four screenshot scenes
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `LICENSE` (MIT)
