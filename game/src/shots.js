// Shot scenes (?shot=...): the autopilot flies the real rules to pose each frame.
import { ANOMALY, BOSS, BOSS_DRONES, COMET, DRONES, FLARE, SHIP, STEP, SUN, UPGRADES } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const c0 = () => ({ thrust: { x: 0, y: 0 }, firing: !1, fireAt: null, scan: !1, click: null });
const deb = (x, y) => ({ kind: 'debris', name: 'Puing Kuno', hint: 'Terbang menembusnya untuk mengambil relik', x, y, age: 0, progress: 0, chain: !1, chainArc: 0, chainStep: 0, reward: ANOMALY.rewardDebrisOre });
const { cos, sin, hypot, atan2 } = Math;

const SS = 6;
const EL = 600;
const SA = STEP;

function nU(state) {
  let best = -1;
  let bestDist = Infinity;
  state.planets.forEach((planet, i) => {
    if (planet.discovered) return;
    const dist = hypot(state.ship.x - planet.x, state.ship.y - planet.y);
    if (dist < bestDist) { best = i; bestDist = dist; }
  });
  return best;
}

function nA(state, maxD) {
  let best = null;
  let bestDist = maxD;
  for (const rock of state.asteroids) {
    const dist = hypot(state.ship.x - rock.x, state.ship.y - rock.y);
    if (dist < bestDist) { best = rock; bestDist = dist; }
  }
  return best;
}

/** One autopilot step's controls: thrust stays with the world's waypoint steering. */
function ap(world) {
  const state = world.state;
  const ship = state.ship;
  const ctl = c0();

  // The boss guards Tara: duel first from ~300 px (laser reaches 420), ahead of any scan hold.
  if (state.system === 'kala' && state.boss) {
    const boss = state.boss;
    const dist = hypot(ship.x - boss.x, ship.y - boss.y);
    state.targetPlanet = -1;
    if (dist > 320) {
      state.waypoint = { x: boss.x, y: boss.y };
    } else if (dist < 240) {
      state.waypoint = { x: ship.x + (ship.x - boss.x), y: ship.y + (ship.y - boss.y) };
    } else {
      state.waypoint = null;
    }
    ctl.firing = !0;
    ctl.fireAt = { x: boss.x, y: boss.y };
    return ctl;
  }

  if (state.scanning >= 0) return ctl; // stay near-still while the scan runs

  // Docked: buy the cheapest affordable upgrade not owned yet (one per step).
  if (state.docked) {
    for (const id of ['laser', 'scanner', 'tank', 'shield']) {
      const upgrade = UPGRADES.find((x) => x.id === id);
      if (upgrade && !ship.upgrades[id] && ship.ore >= upgrade.cost) {
        ctl.buy = upgrade.key;
        return ctl;
      }
    }
  }

  // A drone closing in gets shot first (Seruni only; Kala uses the boss check above).
  if (state.system === 'seruni') {
    for (const drone of state.drones) {
      const dist = hypot(ship.x - drone.x, ship.y - drone.y);
      if (dist < 300) {
        ctl.firing = !0;
        ctl.fireAt = { x: drone.x, y: drone.y };
        return ctl;
      }
    }
  }

  if (ship.fuel < 38) {
    // Low fuel: in Kala head home through the gate (no station there).
    state.targetPlanet = -1;
    state.waypoint = state.system === 'kala'
      ? { x: state.gate.x, y: state.gate.y }
      : { x: state.station.x, y: state.station.y };
    return ctl;
  }
  // Seruni charted: fly to the gate and cross into Kala.
  if (state.system === 'seruni' && state.planets.every((planet) => planet.discovered)) {
    state.targetPlanet = -1;
    state.waypoint = { x: state.gate.x, y: state.gate.y };
    return ctl;
  }
  const target = nU(state);
  if (target < 0) return ctl;
  const planet = state.planets[target];
  const dist = hypot(ship.x - planet.x, ship.y - planet.y) - planet.size;
  state.targetPlanet = target;
  if (dist < SHIP.scanRange - 10) {
    ctl.scan = !0;
    // Brake: cancel the waypoint and hold position for the scan.
    state.waypoint = null;
    state.targetPlanet = target;
  }
  const rock = nA(state, 420);
  if (rock && dist > SHIP.scanRange) {
    ctl.firing = !0;
    ctl.fireAt = { x: rock.x, y: rock.y };
  }
  return ctl;
}

function rF(world, secs, pilot) {
  for (let i = 0; i < secs / SA; i++) {
    const evt = world.step(SA, pilot ? pilot(world) : c0(), !1);
    if (evt & (EVENT_OVER | EVENT_WIN)) return evt;
  }
  return 0;
}

/** Pose `world` as the named scene; return the screen and best score. */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    for (let i = 0; i < SS / STEP; i++) {
      world.step(STEP, c0(), !0);
    }
    // Title backdrop: the boss at (1150,120) and a gold vortex at (1020,340), in Kala.
    const state = world.state;
    state.system = 'kala';
    state.boss = { x: state.camera.x + 1150, y: state.camera.y + 120, hp: 3, phase: 3, mode: 'telegraph', aimX: state.ship.x, aimY: state.ship.y, vulnerable: !0 };
    state.vortex.x = state.camera.x + 1020;
    state.vortex.y = state.camera.y + 340;
    state.vortex.sling = !0;
    // The Puing Kuno gold ring sits in the title frame at screen (830,60).
    const ship = state.ship;
    ship.x = state.camera.x + 830;
    ship.y = state.camera.y + 60;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.PI;
    state.boss.aimX = ship.x;
    state.boss.aimY = ship.y;
    state.anomaly = deb(ship.x - 30, ship.y);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Fly the real run to Kala, wake the Guardian, then pose the boss fight.
    for (let i = 0; i < EL / SA; i++) {
      const evt = world.step(SA, ap(world), !1);
      if (evt & (EVENT_OVER | EVENT_WIN)) break;
      if (world.state.system === 'kala' && world.state.boss) break;
    }
    if (!world.state.over && !world.state.won && world.state.system === 'kala') {
      const state = world.state;
      const ship = state.ship;
      const tara = state.planets[2];
      // The boss guards Tara: wake it here if the run ended before it woke.
      if (!state.boss) {
        state.boss = { x: tara.x + BOSS.orbit, y: tara.y, angle: 0, hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5, telegraph: 0, aimX: 0, aimY: 0, vulnerable: !1 };
        state.bossDefeated = !1;
        state.bossShots = [];
      }
      const boss = state.boss;
      // Pose the fight: boss centre-right (~640,~180), Tara's ring left of it.
      boss.x = tara.x + BOSS.orbit + 20;
      boss.y = tara.y;
      boss.angle = 0;
      boss.hp = 3; // six hits in: final phase, HP bar 3/9
      boss.phase = 3;
      // Telegraph: core exposed, aim line locked on the ship.
      boss.mode = 'telegraph';
      boss.telegraph = BOSS.aimTelegraph;
      boss.vulnerable = !0;
      // Shelter: the ship tucks behind Tara on the ship-to-sun line.
      const sunDist = hypot(tara.x - SUN.x, tara.y - SUN.y) || 1;
      ship.x = tara.x + (tara.x - SUN.x) / sunDist * (tara.size + 45);
      ship.y = tara.y + (tara.y - SUN.y) / sunDist * (tara.size + 45);
      ship.vx = 0;
      ship.vy = 0;
      ship.angle = atan2(boss.y - ship.y, boss.x - ship.x);
      boss.aimX = ship.x;
      boss.aimY = ship.y;
      // The Relic Shield is live in the boss duel (Puing Kuno relic).
      ship.relicShield = !0;
      // Camera pinned on the boss: boss centre-right, ship behind Tara.
      state.camera.x = boss.x - 640;
      state.camera.y = boss.y - 180;
      state.shake = 0;
      // The ship's laser mid-flight to the boss (two segments, rapid fire).
      const dx = boss.x - ship.x;
      const dy = boss.y - ship.y;
      const dist = hypot(dx, dy) || 1;
      const unitX = dx / dist;
      const unitY = dy / dist;
      state.lasers = [180, 90].map((k) => ({ x: ship.x + unitX * k, y: ship.y + unitY * k, vx: unitX * 900, vy: unitY * 900, life: .25 }));
      // A spent radial burst arcing toward the ship.
      const burstAng = atan2(ship.y - boss.y, ship.x - boss.x);
      state.bossShots = [-.35, 0, .35].map((off) => ({
        x: boss.x + cos(burstAng + off) * 110,
        y: boss.y + sin(burstAng + off) * 110,
        vx: cos(burstAng + off) * BOSS.burstSpeed,
        vy: sin(burstAng + off) * BOSS.burstSpeed,
        life: 6,
      }));
      // Two escorts at clear orbit angles (upper-right, directly below).
      state.bossDrones = [-.6, 1.5].map((a) => ({ angle: a, hp: DRONES.hp, cooldown: 0, x: boss.x + cos(a) * BOSS_DRONES.orbit, y: boss.y + sin(a) * BOSS_DRONES.orbit }));
      // Lower escort mid-shot: its fire path is clear of boss, laser and vortex.
      const escort1 = state.bossDrones[1];
      const shotX = ship.x - escort1.x;
      const shotY = ship.y - escort1.y;
      const shotDist = hypot(shotX, shotY) || 1;
      state.bossShots.push({ x: escort1.x + shotX / shotDist * 90, y: escort1.y + shotY / shotDist * 90, vx: shotX / shotDist * BOSS.burstSpeed, vy: shotY / shotDist * BOSS.burstSpeed, life: 6, drone: !0 });
      // Ore spilled from a wrecked escort, by the upper drone.
      const escort0 = state.bossDrones[0];
      for (let k = 0; k < 2; k++) state.pickups.push({ x: escort0.x + 44 + k * 17, y: escort0.y + 12 + k * 16, vx: 0, vy: 0, value: 4, kind: 'ore' });
      // The wreck the ore spilled from: a dim cracked escort under it.
      state.wreck = { x: escort0.x + 48, y: escort0.y + 44 };
      // Gravity vortex in the boss frame, lower-right of the boss.
      state.vortex.x = tara.x + 320;
      state.vortex.y = tara.y + 140;
      state.vortex.sling = !0; // show the slingshot path in the still
      // Ghost Ship in the boss frame, lower-left (staged only).
      state.ghost.x = state.camera.x + 220;
      state.ghost.y = state.camera.y + 380;
      state.ghost.staged = !0;
      // Cargo hauler in the boss frame too, upper-left.
      state.cargo.x = state.camera.x + 160;
      state.cargo.y = state.camera.y + 90;
      state.cargo.staged = !0;
      // Relay tower in the boss frame too, upper-right (clear of the boss,
      // the vortex, the ship, and the right-side mission panel).
      state.relay.x = state.camera.x + 880;
      state.relay.y = state.camera.y + 130;
      state.relay.staged = !0;
      // Minefield in the boss frame too, mid-left (clear of the boss,
      // the vortex, the ship, the three wrecks, and both comets).
      state.mines = [[300, 350], [360, 380], [400, 335]].map(([x, y], i) => ({ x: state.camera.x + x, y: state.camera.y + y, hp: 1, i }));
      // Kapal Penambang in the boss frame too, bottom-right (clear of the
      // boss, vortex, ship, the three wrecks, the mines, and both comets).
      state.miner.x = state.camera.x + 900;
      state.miner.y = state.camera.y + 420;
      state.miner.staged = !0;
      // Depot Bahan Bakar in the boss frame too, bottom-centre-right (clear
      // of the boss, vortex, ship, the three wrecks, the mines, the miner,
      // and both comets; label clear of the mission panel at x 980).
      state.depot.x = state.camera.x + 750;
      state.depot.y = state.camera.y + 430;
      state.depot.staged = !0;
      // Galangan Darurat in the boss frame too, upper-centre-left (clear of
      // the boss, vortex, ship, Tara, the three wrecks, the mines, the
      // miner, the depot, and both comets; label at y 136, clear of the HUD
      // bar and of the mission panel at x 980; frame clear of the cargo's
      // hull-control box and of the comet's label-control strip — at
      // (300,100) the frame's blended pixels read as rust in the cargo box,
      // and at (300,140) the label read as gold in the comet strip).
      state.dockyard.x = state.camera.x + 300;
      state.dockyard.y = state.camera.y + 180;
      state.dockyard.staged = !0;
      // Golden comet crossing mid-frame with a trail of ore fragments
      // behind it (clear of the boss, vortex, ship, and the three wrecks).
      state.pickups = state.pickups.filter((p) => p.kind !== 'frag');
      state.comet = { x: state.camera.x + 400, y: state.camera.y + 240, vx: COMET.speed, vy: 0, drop: COMET.fragEvery };
      for (let k = 0; k < 4; k++) state.pickups.push({ x: state.comet.x - 50 - k * 40, y: state.comet.y + (k % 2 ? 8 : -8), vx: 0, vy: 0, value: COMET.fragOre, kind: 'frag', life: COMET.fragLife });
      // Silver twin in the lower-middle (520,400), flying left on the
      // opposite diagonal — clear of the boss, vortex rim, ship, the three
      // wrecks, the gold comet, and the slingshot arc sample itself.
      state.comet2 = { x: state.camera.x + 520, y: state.camera.y + 400, vx: -COMET.speed, vy: -90, drop: COMET.fragEvery, puff: 0 };
      for (let k = 0; k < 4; k++) state.pickups.push({ x: state.comet2.x + 50 + k * 40, y: state.comet2.y + (k % 2 ? 8 : -8), vx: 0, vy: 0, value: COMET.fragOre, kind: 'frag', life: COMET.fragLife });
      // Gold sparks where the laser bites the boss.
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        state.particles.push({
          x: boss.x - BOSS.radius * BOSS.renderScale + cos(ang) * 6, y: boss.y + sin(ang) * 6,
          vx: cos(ang) * 120, vy: sin(ang) * 120,
          life: .22, max: .22, color: '#ffd166', size: 2,
        });
      }
      // Fresh engine embers behind the posed ship (M2 trail draws 2x).
      for (let k = 0; k < 5; k++) {
        const trailOff = 16 + k * 12;
        state.trail.push({ x: ship.x - cos(ship.angle) * trailOff, y: ship.y - sin(ship.angle) * trailOff, life: .65, max: .65 });
      }
      // Two forged levels (M2·L2), ore 34 left (buys M3/L3), craft panel OPEN.
      ship.ore = Math.max(ship.ore, 34);
      ship.craft.engine = 2;
      ship.craft.laser = 2;
      state.craftOpen = !0;
      state.logCollapsed = !0; // fold the log in the boss frame
      state.mapCollapsed = !0; // fold the map in the boss frame too
      state.hintCollapsed = !0; // fold the bottom hint bar in the boss frame
      state.shipScale = 1.5; // stage the ship ~1.5x in the boss frame (render-only)
      state.dataCollapsed = !0; // fold the DATA field in the boss frame
      // Suar Surya mid-flare: pin the clock 3 s into the burn.
      state.time = Math.floor(state.time / FLARE.period) * FLARE.period + FLARE.start + 3;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'survey') {
    // Play the real run into Kala and scan a world there (beam plus vortex).
    for (let i = 0; i < EL / SA; i++) {
      const evt = world.step(SA, ap(world), !1);
      if (evt & (EVENT_OVER | EVENT_WIN)) break;
      if (world.state.system === 'kala' && world.state.scanning >= 0) {
        // Stop the ship and hold 0.5 s so the ring draws (under the 0.9 s scan).
        world.state.ship.vx = 0;
        world.state.ship.vy = 0;
        for (let j = 0; j < .5 / SA; j++) {
          world.step(SA, c0(), !1);
        }
        break;
      }
    }
    if (!world.state.over && !world.state.won && world.state.system === 'kala') {
      const ship = world.state.ship;
      // Pose the vortex ahead-right of the ship, clear of beam and panel.
      world.state.vortex.x = ship.x + 360;
      world.state.vortex.y = ship.y + 60;
      world.state.vortex.sling = !0; // the slingshot reads in the survey frame too
      // Warp gate posed so its ring edge passes through the ship.
      world.state.gate.x = ship.x + 33;
      world.state.gate.y = ship.y - 33;
      world.state.pickups.push({ x: ship.x + 380, y: ship.y - 140, vx: 0, vy: 0, value: 2, kind: 'ore' });
      // Asteroid cluster in the frame's empty left third (x 67–247).
      const cluster1 = [[-380, -90, 22], [-290, -40, 16], [-430, 70, 28], [-250, 110, 14], [-340, 150, 19]];
      for (const [offX, offY, rockR] of cluster1) {
        world.state.asteroids.push({ x: ship.x + offX, y: ship.y + offY, vx: 0, vy: 0, radius: rockR, spin: 0, rot: offX * .01, hasOre: rockR > 20, verts: [1, .85, 1.1, .8, 1.05, .9, 1] });
      }
      // Second asteroid cluster, top-right corner (x 636–838, y 57–213).
      const cluster2 = [[180, -170, 24], [280, -150, 16], [330, -115, 22], [200, -60, 14], [150, -110, 21]];
      for (const [offX, offY, rockR] of cluster2) {
        world.state.asteroids.push({ x: ship.x + offX, y: ship.y + offY, vx: 0, vy: 0, radius: rockR, spin: 0, rot: offX * .01, hasOre: rockR > 20, verts: [1, .85, 1.1, .8, 1.05, .9, 1] });
      }
      world.state.pickups.push({ x: ship.x + 225, y: ship.y - 115, vx: 0, vy: 0, value: 2, kind: 'ore' });
      // Old Station docked, salvage COMPLETE (amber arc, dimmed hull).
      world.state.oldStation.x = ship.x + 60;
      world.state.oldStation.y = ship.y + 80;
      world.state.oldStation.progress = 1;
      world.state.oldStation.salvaged = !0;
      ship.angle = Math.PI; // face the ring
      // No shield in the survey frame — the autopilot may have picked one
      // up mid-run, but only the boss frame shows it.
      ship.relicShield = !1;
      // Ship INSIDE the Puing Kuno ring (dist 30, inside the 44 trigger).
      world.state.anomaly = deb(ship.x - 30, ship.y);
      world.state.storm.x = ship.x - 360; // Badai Asteroid fills the empty lower-left quadrant
      world.state.storm.y = ship.y + 100; // whole ring in frame (was cut at 481>480)
      for (const ore of world.state.storm.ores) ore.taken = !1; // the survey frame shows all 3 storm ores, even if the autopilot flew through the ring
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play until the chart is complete (or the limit), for the victory screen.
  rF(world, EL, ap);
  if (world.state.won) {
    // Ship carrying the relic in the victory frame (640,380).
    const state = world.state;
    state.ship.x = state.camera.x + 640;
    state.ship.y = state.camera.y + 380;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.PI;
    state.shake = 0;
    state.trail = [];
    // The shield STAYS in the victory frame (gold ring).
    state.ship.relicShield = !0;
    state.anomaly = deb(state.ship.x - 30, state.ship.y);
    return { screen: SCREEN_WIN, best: world.state.score };
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
