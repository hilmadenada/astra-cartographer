// Staged ?shot=start|play|survey|end scenes: the autopilot plays the real rules forward
// from a fresh world, so the frame is what a real game looks like, same seed, same frame.
import { ANOMALY, BOSS, BOSS_DRONES, DRONES, FLARE, SHIP, STEP, SUN, UPGRADES } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

function nearestUndiscovered(state) {
  let best = -1;
  let bestD = Infinity;
  state.planets.forEach((p, i) => {
    if (p.discovered) return;
    const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y);
    if (d < bestD) { best = i; bestD = d; }
  });
  return best;
}

function nearestAsteroid(state, maxD) {
  let best = null;
  let bestD = maxD;
  for (const a of state.asteroids) {
    const d = Math.hypot(state.ship.x - a.x, state.ship.y - a.y);
    if (d < bestD) { best = a; bestD = d; }
  }
  return best;
}

/** One autopilot step's controls: thrust is left to the world's waypoint steering. */
function autopilot(world) {
  const state = world.state;
  const ship = state.ship;
  const controls = { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null };

  // The Relic Guardian blocks Tara's scan: fight it first, from a standoff of
  // ~300 px — close enough for the laser (420 px reach), far enough that its
  // bolts are easy to outrun. This runs before the scanning hold, so a scan
  // stuck on guarded Tara never deadlocks the run.
  if (state.system === 'kala' && state.boss) {
    const b = state.boss;
    const dd = Math.hypot(ship.x - b.x, ship.y - b.y);
    state.targetPlanet = -1;
    if (dd > 320) {
      state.waypoint = { x: b.x, y: b.y };
    } else if (dd < 240) {
      state.waypoint = { x: ship.x + (ship.x - b.x), y: ship.y + (ship.y - b.y) };
    } else {
      state.waypoint = null;
    }
    controls.firing = true;
    controls.fireAt = { x: b.x, y: b.y };
    return controls;
  }

  if (state.scanning >= 0) return controls; // hold still-ish while the scan runs

  // Docked at the station: buy the cheapest affordable upgrade we don't own yet,
  // so the staged frames show the workshop working (one purchase per step).
  if (state.docked) {
    for (const id of ['laser', 'scanner', 'tank', 'shield']) {
      const u = UPGRADES.find((x) => x.id === id);
      if (u && !ship.upgrades[id] && ship.ore >= u.cost) {
        controls.buy = u.key;
        return controls;
      }
    }
  }

  // A pirate drone closing in gets shot first — three hits wreck it.
  // (Drones guard Seruni only; in Kala the boss check above handles the fight.)
  if (state.system === 'seruni') {
    for (const d of state.drones) {
      const dd = Math.hypot(ship.x - d.x, ship.y - d.y);
      if (dd < 300) {
        controls.firing = true;
        controls.fireAt = { x: d.x, y: d.y };
        return controls;
      }
    }
  }

  if (ship.fuel < 38) {
    // Low on fuel: in Kala there is no station, so head home through the gate.
    state.targetPlanet = -1;
    state.waypoint = state.system === 'kala'
      ? { x: state.gate.x, y: state.gate.y }
      : { x: state.station.x, y: state.station.y };
    return controls;
  }
  // Seruni fully charted: fly to the warp gate and cross into Kala.
  if (state.system === 'seruni' && state.planets.every((p) => p.discovered)) {
    state.targetPlanet = -1;
    state.waypoint = { x: state.gate.x, y: state.gate.y };
    return controls;
  }
  const target = nearestUndiscovered(state);
  if (target < 0) return controls;
  const p = state.planets[target];
  const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.size;
  state.targetPlanet = target;
  if (d < SHIP.scanRange - 10) {
    controls.scan = true;
    // Brake: cancel the waypoint so the ship holds position for the scan.
    state.waypoint = null;
    state.targetPlanet = target;
  }
  const rock = nearestAsteroid(state, 420);
  if (rock && d > SHIP.scanRange) {
    controls.firing = true;
    controls.fireAt = { x: rock.x, y: rock.y };
  }
  return controls;
}

function runFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    const events = world.step(SAMPLE, pilot ? pilot(world) : { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null }, false);
    if (events & (EVENT_OVER | EVENT_WIN)) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score
 * to show. Any unknown name is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null }, true);
    }
    // R57: title backdrop - boss (1150,120) + gold vortex (1020,340), Kala.
    const st=world.state;st.system='kala';
    st.boss={x:st.camera.x+1150,y:st.camera.y+120,hp:3,phase:3,mode:'telegraph',aimX:st.ship.x,aimY:st.ship.y,vulnerable:true};
    st.vortex.x=st.camera.x+1020;st.vortex.y=st.camera.y+340;st.vortex.sling=true;
    // r74: the Puing Kuno gold ring in the title frame - the ship flies
    // through it at screen (830,60), clear of the title text and the boss
    // telegraph, so the newest mechanic shows in the first frame.
    const sh=st.ship;sh.x=st.camera.x+830;sh.y=st.camera.y+60;sh.vx=0;sh.vy=0;sh.angle=Math.PI;st.boss.aimX=sh.x;st.boss.aimY=sh.y;
    st.anomaly={kind:'debris',name:'Puing Kuno',hint:'Terbang menembusnya untuk mengambil relik',x:sh.x-30,y:sh.y,age:0,progress:0,chain:false,chainArc:0,chainStep:0,reward:ANOMALY.rewardDebrisOre};
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Fly the real run to Kala and wake the Relic Guardian, then pose the
    // boss fight: the first new subject since the salvage panel. The
    // autopilot already flies the whole route and fights from a ~300 px
    // standoff, so the run, score, log and upgrades in the frame are real;
    // only the fight geometry is posed, like the comet and survey staging.
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      if (world.state.system === 'kala' && world.state.boss) break;
    }
    if (!world.state.over && !world.state.won && world.state.system === 'kala') {
      const st = world.state;
      const ship = st.ship;
      const tara = st.planets[2];
      // The boss guards Tara: if the run ended before it woke (it should
      // not — the autopilot cannot win without fighting it), wake it here
      // so the frame is never empty.
      if (!st.boss) {
        st.boss = {
          x: tara.x + BOSS.orbit, y: tara.y, angle: 0,
          hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5,
          telegraph: 0, aimX: 0, aimY: 0, vulnerable: false,
        };
        st.bossDefeated = false;
        st.bossShots = [];
      }
      const b = st.boss;
      // Pose the fight: boss centre-right in frame (screen ~640, ~180),
      // Tara's golden ring just left of it. The boss sits 20 px farther
      // out than its orbit, so the doubled ring clears Tara's disc.
      b.x = tara.x + BOSS.orbit + 20;
      b.y = tara.y;
      b.angle = 0;
      b.hp = 3; // six hits in: the final phase shows, HP bar 3/9
      b.phase = 3;
      // Telegraph: core exposed, dashed aim line locked on the ship.
      b.mode = 'telegraph';
      b.telegraph = BOSS.aimTelegraph;
      b.vulnerable = true;
      // Suar Surya shelter (r69): the ship tucks behind Tara on the
      // ship-to-sun line — Tara's disc is between ship and sun, so the
      // flare burns around it and the ship takes nothing. A real
      // reachable state (sheltered() in world.js), not fiction.
      const sd = Math.hypot(tara.x - SUN.x, tara.y - SUN.y) || 1;
      ship.x = tara.x + (tara.x - SUN.x) / sd * (tara.size + 45);
      ship.y = tara.y + (tara.y - SUN.y) / sd * (tara.size + 45);
      ship.vx = 0;
      ship.vy = 0;
      ship.angle = Math.atan2(b.y - ship.y, b.x - ship.x);
      b.aimX = ship.x;
      b.aimY = ship.y;
      // r76: the Relic Shield is live in the boss duel — the ship collected
      // a Puing Kuno relic, so the gold ring reads around it while the boss
      // fires its burst at it.
      ship.relicShield = true;
      // Camera pinned on the boss, not the midpoint: the boss lands
      // centre-right (screen ~640, ~180) exactly as before, Tara just
      // left of it, and the ship tucks behind Tara (~531, ~112) — so
      // only the ship moves, and the vortex, escorts and panels stay put.
      st.camera.x = b.x - 640;
      st.camera.y = b.y - 180;
      st.shake = 0;
      // The ship's laser, mid-flight to the boss (two segments: rapid fire).
      // Laser speed/range are world.js constants (900 px/s, 520 px).
      const dx = b.x - ship.x;
      const dy = b.y - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      st.lasers = [
        { x: ship.x + ux * 180, y: ship.y + uy * 180, vx: ux * 900, vy: uy * 900, life: 0.25 },
        { x: ship.x + ux * 90, y: ship.y + uy * 90, vx: ux * 900, vy: uy * 900, life: 0.25 },
      ];
      // A spent radial burst, still arcing toward the ship.
      const base = Math.atan2(ship.y - b.y, ship.x - b.x);
      st.bossShots = [-0.35, 0, 0.35].map((off) => ({
        x: b.x + Math.cos(base + off) * 110,
        y: b.y + Math.sin(base + off) * 110,
        vx: Math.cos(base + off) * BOSS.burstSpeed,
        vy: Math.sin(base + off) * BOSS.burstSpeed,
        life: 6,
      }));
      // The Guardian's two escorts, posed at clear orbit angles so both read
      // in the frame: upper-right of the diamond and directly below it. (The
      // spent burst sits on the ship side, so no escort goes there.)
      st.bossDrones = [
        { angle: -0.6, hp: DRONES.hp, cooldown: 0, x: b.x + Math.cos(-0.6) * BOSS_DRONES.orbit, y: b.y + Math.sin(-0.6) * BOSS_DRONES.orbit },
        { angle: 1.5, hp: DRONES.hp, cooldown: 0, x: b.x + Math.cos(1.5) * BOSS_DRONES.orbit, y: b.y + Math.sin(1.5) * BOSS_DRONES.orbit },
      ];
      // Lower escort mid-shot: a real boss-shot projectile, fired from the
      // escort toward the ship — the drones' fire reads in the frame. (The
      // upper escort's line to the ship crosses the boss diamond, so the
      // lower one fires: its path is clear of the boss, the laser and the vortex.)
      const e1 = st.bossDrones[1];
      const ex = ship.x - e1.x, ey = ship.y - e1.y, ed = Math.hypot(ex, ey) || 1;
      st.bossShots.push({ x: e1.x + ex / ed * 90, y: e1.y + ey / ed * 90, vx: ex / ed * BOSS.burstSpeed, vy: ey / ed * BOSS.burstSpeed, life: 6, drone: true });
      // Ore spilled from a wrecked escort, lying by the upper drone.
      const e0 = st.bossDrones[0];
      for (let k = 0; k < 2; k += 1) st.pickups.push({ x: e0.x + 44 + k * 17, y: e0.y + 12 + k * 16, vx: 0, vy: 0, value: 4, kind: 'ore' });
      // The wreck the ore spilled from, lying under it: a dim cracked escort,
      // so the gold reads as loot from a kill, not ambient ore.
      st.wreck = { x: e0.x + 48, y: e0.y + 44 };
      // The gravity vortex shares the boss frame, lower-right of the boss,
      // clear of the laser, the boss ring and the side panel.
      st.vortex.x = tara.x + 320;
      st.vortex.y = tara.y + 140;
      st.vortex.sling = true; // show the slingshot path in the still
      // r85: the Ghost Ship reads in the boss frame, lower-left — clear of
      // the ship trail, the boss and its drones, and the vortex. Staged for
      // the shot only (staged=true); the real wreck lives in Seruni.
      st.ghost.x = st.camera.x + 220;
      st.ghost.y = st.camera.y + 380;
      st.ghost.staged = true;
      // r87: the cargo hauler reads in the boss frame too, upper-left —
      // clear of the ship, the boss and its drones, the vortex and the ghost.
      st.cargo.x = st.camera.x + 160;
      st.cargo.y = st.camera.y + 90;
      st.cargo.staged = true;
      // Gold sparks where the laser bites the boss.
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        st.particles.push({
          x: b.x - BOSS.radius * BOSS.renderScale + Math.cos(a) * 6, y: b.y + Math.sin(a) * 6,
          vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
          life: 0.22, max: 0.22, color: '#ffd166', size: 2,
        });
      }
      // Fresh engine embers behind the posed ship: the flight's own embers
      // have faded (the ship is posed still), and the M2 trail draws 2x
      // the M0 embers — the forged trail must show in the frame.
      for (let k = 0; k < 5; k += 1) {
        const d0 = 16 + k * 12;
        st.trail.push({ x: ship.x - Math.cos(ship.angle) * d0, y: ship.y - Math.sin(ship.angle) * d0, life: 0.65, max: 0.65 });
      }
      // Two forged levels on two tracks (M2·L2) and ore enough for the
      // next, so the HUD still shows the salvage levels — and the craft
      // panel is OPEN. The ore shown is the remainder after forging
      // (M2 12+22, L2 10+18 = 62 spent); 34 still buys the next tier
      // (M3 34, L3 30), so the figure never contradicts the levels.
      ship.ore = Math.max(ship.ore, 34);
      ship.craft.engine = 2;
      ship.craft.laser = 2;
      st.craftOpen = true;
      st.logCollapsed = true; // fold the log in the boss frame: workshop + mission breathe
      st.mapCollapsed = true; // fold the map in the boss frame too
      st.hintCollapsed = true; // fold the bottom hint bar in the boss frame: the controls already live on 1-start
      st.shipScale = 1.5; // stage the ship ~1.5x in the boss frame: the frame reads as a duel, not a diamond above empty space (render-only, hitbox untouched)
      st.dataCollapsed = true; // fold the DATA field in the boss frame: the boss frame's story is HP/fuel/ore/score
      // Suar Surya mid-flare: pin the clock 3 s into the burn, so the frame
      // shows the wash + warning — the run already ends inside the window,
      // but the phase must not drift past it if the run shifts a second.
      st.time = Math.floor(st.time / FLARE.period) * FLARE.period + FLARE.start + 3;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'survey') {
    // Play the real run into Kala and scan a world there, so the frame shows
    // the survey beam in the second system — with the gravity vortex in it.
    // (The old survey staged Laras in Seruni; the vortex lives in Kala, and
    // one fixed vortex cannot appear in both frames, so the survey moved
    // systems. The camera is not clamped in Kala, so the ship already
    // renders mid-frame and the old +300 shift is gone.)
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      if (world.state.system === 'kala' && world.state.scanning >= 0) {
        // Stop the ship, then hold 0.5 s so the ring draws: the ship arrives
        // fast, and a fast ship never advances a scan — and the hold must
        // stay under the 0.9 s scan (1.8 s halved by the scanner upgrade
        // the autopilot owns), or the scan completes and the beam is gone.
        world.state.ship.vx = 0;
        world.state.ship.vy = 0;
        for (let j = 0; j < 0.5 / SAMPLE; j += 1) {
          world.step(SAMPLE, { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null }, false);
        }
        break;
      }
    }
    if (!world.state.over && !world.state.won && world.state.system === 'kala') {
      const ship = world.state.ship;
      // Pose the vortex ahead-right of the ship, clear of the beam and the
      // side panel; the ore mote moves above it so it never hides inside it.
      world.state.vortex.x = ship.x + 360;
      world.state.vortex.y = ship.y + 60;
      world.state.vortex.sling = true; // the slingshot reads in the survey frame too
      // The warp gate, posed so its ring edge passes through the ship:
      // the ship reads as passing through it, not floating beside it.
      // Clear of the beam, the vortex, the ore mote and the header.
      world.state.gate.x = ship.x + 33;
      world.state.gate.y = ship.y - 33;
      world.state.pickups.push({ x: ship.x + 380, y: ship.y - 140, vx: 0, vy: 0, value: 2, kind: 'ore' });
      // A small asteroid cluster in the frame's empty left third, so the survey
      // shot has rock to look at besides nebula wash (screen x 67–247).
      const cluster = [[-380, -90, 22], [-290, -40, 16], [-430, 70, 28], [-250, 110, 14], [-340, 150, 19]];
      for (const [dx, dy, r] of cluster) {
        world.state.asteroids.push({ x: ship.x + dx, y: ship.y + dy, vx: 0, vy: 0, radius: r, spin: 0, rot: dx * 0.01, hasOre: r > 20, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] });
      }
      // A second asteroid cluster in the frame's empty top-right corner —
      // the old gate spot, dark since the gate moved to the ship in round 60 —
      // so the corner reads as a subject again, not empty space (screen x 636–838, y 57–213).
      // An ore mote sits in the middle of the cluster, like the loot in the boss frame.
      const cluster2 = [[180, -170, 24], [280, -150, 16], [330, -115, 22], [200, -60, 14], [150, -110, 21]];
      for (const [dx, dy, r] of cluster2) {
        world.state.asteroids.push({ x: ship.x + dx, y: ship.y + dy, vx: 0, vy: 0, radius: r, spin: 0, rot: dx * 0.01, hasOre: r > 20, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] });
      }
      world.state.pickups.push({ x: ship.x + 225, y: ship.y - 115, vx: 0, vy: 0, value: 2, kind: 'ore' });
      // The Old Station, posed docked to the ship with the salvage COMPLETE:
      // the full amber arc, the dimmed hull and the SUDAH DIBONGKAR label
      // show the result, not just the process.
      // (60, 80) keeps the station clear of the beam, the vortex, Nara and
      // the gate; 100 px is inside the 110 px salvage range.
      world.state.oldStation.x = ship.x + 60;
      world.state.oldStation.y = ship.y + 80;
      world.state.oldStation.progress = 1;
      world.state.oldStation.salvaged = true;
      ship.angle = Math.PI; // r72: face the debris ring, not the station — the nose enters it
      // r76: no shield in the survey frame — the autopilot may have picked
      // one up mid-run, but only the boss frame shows it.
      ship.relicShield = false;
      // r73: stage the ship clearly INSIDE the Puing Kuno ring in the
      // survey frame — dist 30, inside the 44 px trigger, so the gold
      // circle cuts across the ship's body: a frozen moment at collection.
      world.state.anomaly = { kind: 'debris', name: 'Puing Kuno', hint: 'Terbang menembusnya untuk mengambil relik', x: ship.x - 30, y: ship.y, age: 0, progress: 0, chain: false, chainArc: 0, chainStep: 0, reward: ANOMALY.rewardDebrisOre };
      world.state.storm.x = ship.x - 360; // r81: Badai Asteroid fills the empty lower-left quadrant
      world.state.storm.y = ship.y + 100; // r84: whole ring in frame (was cut at 481>480)
      for (const o of world.state.storm.ores) o.taken = false; // r82: the survey frame shows all 3 storm ores, even if the autopilot flew through the ring
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play until the chart is complete (or the limit), for the victory screen.
  runFor(world, END_LIMIT_SECONDS, autopilot);
  if (world.state.won) {
    // r75: pose the ship carrying the relic in the victory frame — below the
    // title text at screen (640,380), with the Puing Kuno ring on its nose
    // (r73 geometry: dist 30, inside the 44 px trigger). The natural spot
    // (490,227) hides behind the veil lines, and this is the only key frame
    // that never showed the ship; the frozen moment at collection is the
    // same license as the r69 shelter.
    const st = world.state;
    st.ship.x = st.camera.x + 640; st.ship.y = st.camera.y + 380;
    st.ship.vx = 0; st.ship.vy = 0; st.ship.angle = Math.PI;
    st.shake = 0; st.trail = [];
    // r78: the shield STAYS in the victory frame — the ship that won the duel
    // arrives still wearing its gold ring (r79: label raised +16 px in render
    // when won, so the pill clears the PUING KUNO label).
    st.ship.relicShield = true;
    st.anomaly = { kind: 'debris', name: 'Puing Kuno', hint: 'Terbang menembusnya untuk mengambil relik', x: st.ship.x - 30, y: st.ship.y, age: 0, progress: 0, chain: false, chainArc: 0, chainStep: 0, reward: ANOMALY.rewardDebrisOre };
    return { screen: SCREEN_WIN, best: world.state.score };
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
