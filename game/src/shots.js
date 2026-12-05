// Staged ?shot=start|play|survey|end scenes: the autopilot plays the real rules forward
// from a fresh world, so the frame is what a real game looks like, same seed, same frame.
import { COMET, SHIP, STEP, UPGRADES } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 110;
const SURVEY_SECONDS = 260;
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
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Play until two worlds are charted and the ship is closing on the next one, so the
    // frame shows a planet worth reaching, a live log and real resource figures.
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      if (world.discovered() >= 2) {
        const next = nearestUndiscovered(world.state);
        if (next >= 0) {
          const p = world.state.planets[next];
          const d = Math.hypot(world.state.ship.x - p.x, world.state.ship.y - p.y);
          if (d < 700) break;
        }
      }
    }
    // Stage the golden comet in frame, ahead of the ship, so the action shot shows it.
    if (!world.state.over && !world.state.won) {
      const ship = world.state.ship;
      world.state.comet = { x: ship.x + 300, y: ship.y - 80, vx: -COMET.speed, vy: 40 };
      world.log('☄ Komet Emas melintas! Terbang menembusnya untuk bonus data dan bijih.');
      const dr = world.state.drones[0];
      if (dr) { dr.x = ship.x + 260; dr.y = ship.y - 100; }
      // The salvage-craft panel, open with one forged engine level and ore
      // enough for the next, so the action shot shows the new mechanic.
      ship.ore = Math.max(ship.ore, 34);
      ship.craft.engine = 1;
      world.state.craftOpen = true;
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'survey') {
    // Play until three worlds are charted, then hold a scan on the next one so the frame
    // shows the scan ring, a full log and real resource figures.
    let scanned = 0;
    for (let i = 0; i < SURVEY_SECONDS / SAMPLE; i += 1) {
      const events = world.step(SAMPLE, autopilot(world), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      scanned = world.discovered();
      if (scanned >= 3 && world.state.scanning >= 0) {
        // Let the scan run a little so the ring is clearly visible, then freeze the frame.
        for (let j = 0; j < 2.5 / SAMPLE; j += 1) {
          world.step(SAMPLE, { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null }, false);
        }
        break;
      }
    }
    // One ore mote in frame, ahead-right of the ship, so the bigger mote reads here too.
    if (!world.state.over && !world.state.won) {
      const ship = world.state.ship;
      // Shift ship + scanned world right, so the beam fills the frame's middle.
      ship.x += 300;
      const p = world.state.planets[world.state.scanning];
      if (p) p.x += 300;
      world.state.pickups.push({ x: ship.x + 380, y: ship.y + 40, vx: 0, vy: 0, value: 2, kind: 'ore' });
      // A small asteroid cluster in the frame's empty left third, so the survey
      // shot has rock to look at besides nebula wash (screen x 67–247).
      const cluster = [[-380, -90, 22], [-290, -40, 16], [-430, 70, 28], [-250, 110, 14], [-340, 150, 19]];
      for (const [dx, dy, r] of cluster) {
        world.state.asteroids.push({ x: ship.x + dx, y: ship.y + dy, vx: 0, vy: 0, radius: r, spin: 0, rot: dx * 0.01, hasOre: r > 20, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] });
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play until the chart is complete (or the limit), for the victory screen.
  runFor(world, END_LIMIT_SECONDS, autopilot);
  if (world.state.won) return { screen: SCREEN_WIN, best: world.state.score };
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
