// The Seruni system: one ship, seven chartable worlds, an asteroid belt, a solar station,
// fuel, hull, ore and a discovery log. The world advances in fixed steps; the renderer only
// paints what is here. Nothing here touches the DOM.
import { ANOMALY, ANOMALY_KINDS, ASTEROID, BOSS, CHAIN_ARCS, CODEX, COMET, DIFFICULTY, DRONES, FUEL, GATE, HULL_HIT, INVULNERABLE, KALA_PLANETS, ORE_PICKUP, PLANETS, SCORE, SHIP, SPEEDRUN, STATION, SUN, TOTAL_PLANETS, UPGRADES, VIEW, WORLD, START } from './config.js';
import { createRandom, range } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_FUEL_LOW = 32;
export const EVENT_DOCK = 64;
export const EVENT_FIRE = 128;
export const EVENT_BREAK = 256;
export const EVENT_BUY = 512;
export const EVENT_COMET = 1024;
export const EVENT_ANOMALY = 2048;
export const EVENT_WARP = 4096;
export const EVENT_DRONE = 8192;
export const EVENT_DRONE_HIT = 16384;
export const EVENT_BOSS = 32768;
export const EVENT_BOSS_HIT = 65536;
export const EVENT_BOSS_DEFEAT = 131072;

const LASER_SPEED = 900;
const LASER_RANGE = 520;
const FIRE_COOLDOWN = 0.18;
const SUN_HEAT = 5; // hull lost per second inside the sun's heat ring

/** Seeded surface texture per world kind, built once at creation: craters on the
 *  rocky and ice worlds, curved cloud bands on the giants, lava cracks on Aruna,
 *  spore clusters on Laras and a storm vortex on Srikandi. All values are fractions
 *  of the planet's radius, so the same texture reads at any zoom. Deterministic
 *  per world — it uses its own generator, never the world's main random stream. */
function textureFor(kind, seed) {
  const rnd = createRandom(seed);
  const R = (a, b) => a + rnd() * (b - a);
  const dots = (n, r0, r1) => {
    const a = [];
    for (let i = 0; i < n; i += 1) {
      const r = R(r0, r1);
      const ang = R(0, Math.PI * 2);
      const rad = R(0, Math.max(0, 0.92 - r));
      a.push([Math.cos(ang) * rad, Math.sin(ang) * rad, r]);
    }
    return a;
  };
  if (kind === 'lava') {
    const cracks = [];
    for (let c = 0; c < 3; c += 1) {
      let x = R(-0.7, 0.1);
      let y = R(-0.6, 0.3);
      const line = [];
      for (let k = 0; k < 5; k += 1) {
        line.push([x, y]);
        x = Math.max(-0.75, Math.min(0.75, x + R(0.18, 0.42)));
        y = Math.max(-0.75, Math.min(0.75, y + R(-0.28, 0.28)));
      }
      cracks.push(line);
    }
    return { cracks, dark: dots(2, 0.2, 0.35) };
  }
  if (kind === 'gas' || kind === 'dust') {
    const bands = [];
    for (let i = 0; i < (kind === 'gas' ? 5 : 4); i += 1) bands.push([R(-0.8, 0.8), R(0.1, 0.24), R(0.14, 0.34), rnd() < 0.5 ? 0 : 1]);
    if (kind === 'gas') return { bands, storm: [R(-0.4, 0.4), R(-0.3, 0.4), R(0.30, 0.44), R(0.17, 0.3)] };
    return { bands, dark: dots(2, 0.18, 0.3) };
  }
  if (kind === 'ocean') return { vortex: [R(-0.25, 0.25), R(-0.25, 0.25), R(0, Math.PI * 2)], dots: dots(6, 0.04, 0.09) };
  if (kind === 'ice') return { craters: dots(7, 0.07, 0.22) };
  if (kind === 'relic') return { craters: dots(4, 0.08, 0.2), rings: [R(0.3, 0.4), R(0.6, 0.7), R(0.85, 0.95)] };
  if (kind === 'spore') {
    const a = [];
    for (let c = 0; c < 3; c += 1) {
      const cx = R(-0.55, 0.55);
      const cy = R(-0.55, 0.55);
      for (let k = 0, n = 4 + Math.floor(rnd() * 2); k < n; k += 1) a.push([cx + R(-0.14, 0.14), cy + R(-0.14, 0.14), R(0.05, 0.11)]);
    }
    return { dots: a };
  }
  return { dark: dots(2, 0.2, 0.3) };
}

export function createWorld(random, opts = {}) {
  const state = {};
  let fireTimer = 0;
  let fuelWarned = false;
  let docked = false;
  // Difficulty shapes fuel burn, hull, anomaly pace and comet value; it can be
  // changed from the title screen between runs, and a loaded save restores its own.
  let diff = DIFFICULTY[opts.difficulty] ?? DIFFICULTY.normal;
  // Speedrun challenge: the title-screen toggle survives a reset like the difficulty.
  let speedrun = opts.speedrun === true;

  function reset() {
    fireTimer = 0;
    fuelWarned = false;
    docked = false;
    state.time = 0;
    state.over = false;
    state.won = false;
    state.cause = '';
    state.score = 0;
    state.bonus = 0;
    state.difficulty = diff.id;
    state.anomalyInterval = diff.anomalyInterval;
    state.speedrun = speedrun;
    state.seruniTime = null; // game time when Seruni's seventh world was charted
    state.system = 'seruni';
    state.systemName = 'SERUNI';
    state.sunColor = '#ffc857';
    state.sunTex = textureFor('gas', 0x5a11); // seeded bands on the sun
    state.gate = { ...GATE };
    state.warpFlash = 0; // seconds left of the warp transition flash
    state.trail = []; // engine-trail points behind the ship
    state.bossShots = [];
    state.boss = null; // the Relic Guardian, once it wakes at Tara
    state.bossDefeated = false;
    state.bossHintShown = false;
    state.codex = {}; // unlocked lore entries, by CODEX id
    state.ship = {
      x: SUN.x + 420, y: SUN.y - 260, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: START.fuel, hull: diff.hullMax, ore: START.ore, data: START.data,
      fuelMax: 100, hullMax: diff.hullMax,
      upgrades: { tank: false, shield: false, laser: false, scanner: false },
      invulnerable: 0, thrusting: false,
    };
    state.shake = 0;
    state.docked = false;
    state.comet = null;
    state.cometTimer = 40; // the golden comet first crosses ~40 s into a run
    state.moteTimer = 5;
    state.anomaly = null;
    state.anomalyTimer = ANOMALY.firstAt; // the first side mission appears ~30 s in
    state.anomalyKind = 0; // kinds rotate: signal, debris, storm, signal, ...
    state.anomalyScanning = false;
    state.planets = PLANETS.map((p, i) => ({
      ...p, angle: p.angle, discovered: false, scanProgress: 0,
      x: SUN.x + Math.cos(p.angle) * p.orbit, y: SUN.y + Math.sin(p.angle) * p.orbit,
      tex: textureFor(p.kind, 0x51f7 + i * 7919),
    }));
    // The Kala system waits past the warp gate: same sun's heart, three new worlds.
    state.planetsKala = KALA_PLANETS.map((p, i) => ({
      ...p, angle: p.angle, discovered: false, scanProgress: 0,
      x: SUN.x + Math.cos(p.angle) * p.orbit, y: SUN.y + Math.sin(p.angle) * p.orbit,
      tex: textureFor(p.kind, 0x9e37 + i * 7919),
    }));
    state.planetsOther = state.planetsKala;
    // Chained anomaly arcs: every third resolved anomaly starts the next arc.
    state.anomaliesResolved = 0;
    state.chainActive = false;
    state.chainArc = 0; // which arc starts next
    state.chainStep = 0; // step inside the active arc (0-2)
    state.chainArcsDone = 0;
    // Pirate drones guard Bima and Mahesa.
    state.drones = [];
    state.droneTimer = DRONES.respawn;
    for (const home of DRONES.homePlanets) spawnDrone(home);
    state.station = { ...STATION, x: 0, y: 0 };
    moveStation(0);
    state.asteroids = [];
    for (let i = 0; i < ASTEROID.count; i += 1) {
      const a = range(random, 0, Math.PI * 2);
      const r = range(random, 780, 1280);
      const rock = {
        x: SUN.x + Math.cos(a) * r, y: SUN.y + Math.sin(a) * r,
        vx: -Math.sin(a) * ASTEROID.speed * range(random, 0.5, 1),
        vy: Math.cos(a) * ASTEROID.speed * range(random, 0.5, 1),
        radius: range(random, ASTEROID.minRadius, ASTEROID.maxRadius),
        spin: range(random, -0.6, 0.6), rot: range(random, 0, Math.PI * 2),
        hasOre: random() < ASTEROID.oreChance,
        verts: [],
      };
      const n = 7 + Math.floor(random() * 4);
      for (let v = 0; v < n; v += 1) rock.verts.push(range(random, 0.72, 1.18));
      state.asteroids.push(rock);
    }
    // A few stray rocks nearer the inner worlds, for early mining.
    for (let i = 0; i < 8; i += 1) {
      const a = range(random, 0, Math.PI * 2);
      const r = range(random, 380, 700);
      state.asteroids.push({
        x: SUN.x + Math.cos(a) * r, y: SUN.y + Math.sin(a) * r,
        vx: -Math.sin(a) * 14, vy: Math.cos(a) * 14,
        radius: range(random, 10, 20), spin: range(random, -0.6, 0.6),
        rot: range(random, 0, Math.PI * 2), hasOre: random() < 0.7, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1],
      });
    }
    state.pickups = [];
    state.lasers = [];
    state.particles = [];
    state.log = [];
    state.waypoint = null;
    state.targetPlanet = -1;
    state.scanning = -1;
    state.camera = { x: state.ship.x - 490, y: state.ship.y - 240 };
    state.stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const count = [140, 90, 50][layer];
      for (let i = 0; i < count; i += 1) {
        state.stars.push({ x: random() * WORLD.width, y: random() * WORLD.height, layer, size: range(random, 0.6, 1.4 + layer * 0.5), tw: range(random, 0, Math.PI * 2) });
      }
    }
    // A far layer of big, soft stars that barely moves — depth behind the field.
    state.starsFar = [];
    for (let i = 0; i < 160; i += 1) {
      state.starsFar.push({ x: random() * WORLD.width, y: random() * WORLD.height, size: range(random, 2, 3.5), tw: range(random, 0, Math.PI * 2) });
    }
    // Drifting dust: soft motes on the slowest parallax layer, depth behind the stars.
    state.dust = [];
    for (let i = 0; i < 200; i += 1) {
      state.dust.push({
        x: random() * WORLD.width, y: random() * WORLD.height,
        size: range(random, 2.5, 6), a: range(random, 0.12, 0.3),
        drift: range(random, 2, 9), tw: range(random, 0, Math.PI * 2),
      });
    }
    // The belt's dense rock field: small varied stones along the band, scenery only.
    // They never collide and never move — the band is a place, not a hazard.
    state.beltRocks = [];
    for (let i = 0; i < 640; i += 1) {
      const a = range(random, 0, Math.PI * 2);
      const r = range(random, 800, 1260);
      state.beltRocks.push({
        x: SUN.x + Math.cos(a) * r, y: SUN.y + Math.sin(a) * r,
        size: range(random, 3, 8), shade: random(), rot: range(random, 0, Math.PI * 2),
      });
    }
    // Seeded nebulae: three soft clouds on the deepest layer, scenery only.
    // Tile positions (a screen-sized tile), own generator — never the main stream.
    const nr = createRandom(0x2eb1);
    state.nebulae = ['90, 60, 160', '30, 120, 130', '170, 60, 110'].map((c, i) => ({
      x: (0.12 + i * 0.36 + nr() * 0.08) * (VIEW.width + 200),
      y: (0.1 + i * 0.3 + nr() * 0.15) * (VIEW.height + 200),
      r: 560 + nr() * 200, c, a: 0.44 + nr() * 0.08, drift: 1 + nr() * 2,
    }));
    log('Misi dimulai — petakan sepuluh dunia Seruni dan Kala.');
    log('Terbang dengan WASD / panah. Klik planet untuk menargetkannya.');
    log('Gerbang Warp di timur laut mengarah ke Sistem Kala — tiga dunia baru.');
  }

  /** A pirate drone appears near its home planet, hunting for the ship. */
  function spawnDrone(home) {
    const p = state.planets[home];
    if (!p) return;
    const a = range(random, 0, Math.PI * 2);
    state.drones.push({
      x: p.x + Math.cos(a) * 150, y: p.y + Math.sin(a) * 150,
      vx: 0, vy: 0, home, hp: DRONES.hp, cooldown: 0, aggro: false, warned: false,
      orbit: range(random, 0, Math.PI * 2),
    });
  }

  function log(text) {
    state.log.push({ t: state.time, text });
    if (state.log.length > 40) state.log.shift();
  }

  /** Unlock a codex lore entry the first time its subject is found. */
  function unlockCodex(id) {
    if (state.codex[id]) return;
    const entry = CODEX.find((e) => e.id === id);
    if (!entry) return;
    state.codex[id] = true;
    log(`📖 Codex baru: ${entry.title}.`);
  }

  /** Bright, fast hit sparks where a laser connects (short life, high speed). */
  function sparks(x, y, color, n = 8) {
    for (let i = 0; i < n; i += 1) {
      const a = range(random, 0, Math.PI * 2);
      const s = range(random, 180, 320);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.22, max: 0.22, color, size: 2 });
    }
  }

  function moveStation(dt) {
    state.station.angle += STATION.speed * dt;
    state.station.x = SUN.x + Math.cos(state.station.angle) * STATION.orbit;
    state.station.y = SUN.y + Math.sin(state.station.angle) * STATION.orbit;
  }

  function planetPos(p) {
    return { x: SUN.x + Math.cos(p.angle) * p.orbit, y: SUN.y + Math.sin(p.angle) * p.orbit };
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = range(random, 0, Math.PI * 2);
      const s = range(random, speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: range(random, 0.3, 0.8), max: 0.8, color, size: range(random, 1.5, 3.5) });
    }
  }

  function score() {
    const timeBonus = Math.max(0, SCORE.timePar - Math.floor(state.time)) * 1;
    return state.ship.data * SCORE.perData + state.ship.ore * SCORE.perOre
      + Math.floor(state.ship.fuel) * SCORE.fuelBonus + timeBonus
      + (state.bossDefeated ? BOSS.award : 0) + state.bonus;
  }

  function step(dt, controls, attract) {
    let events = 0;
    state.time += dt;
    const ship = state.ship;

    // Planets and station keep orbiting, in attract mode too.
    for (const p of state.planets) {
      p.angle += p.speed * dt;
      const pos = planetPos(p);
      p.x = pos.x;
      p.y = pos.y;
    }
    moveStation(dt);
    for (const a of state.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.spin * dt;
      if (a.x < 60 || a.x > WORLD.width - 60) a.vx *= -1;
      if (a.y < 60 || a.y > WORLD.height - 60) a.vy *= -1;
    }

    if (attract) {
      // Title-screen drift: the ship hangs near Aruna while the camera slowly pans.
      ship.vx *= 0.98;
      ship.vy *= 0.98;
      updateCamera(dt, true);
      return 0;
    }
    if (state.over || state.won) {
      updateParticles(dt);
      updateCamera(dt, false);
      return 0;
    }

    // --- steering: manual thrust, or the autopilot toward a waypoint / target planet ---
    let tx = controls.thrust.x;
    let ty = controls.thrust.y;
    if (tx === 0 && ty === 0 && state.waypoint) {
      const dx = state.waypoint.x - ship.x;
      const dy = state.waypoint.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < 26) {
        state.waypoint = null;
        state.targetPlanet = -1;
      } else {
        const want = Math.min(SHIP.maxSpeed, d * 1.6);
        const ux = dx / d;
        const uy = dy / d;
        // Steer toward the waypoint, braking when the velocity points past it.
        const along = ship.vx * ux + ship.vy * uy;
        const steer = Math.max(0, want - along);
        tx = ux * Math.min(1, steer / 60 + 0.25);
        ty = uy * Math.min(1, steer / 60 + 0.25);
      }
    }
    if (state.targetPlanet >= 0) {
      // Hold off at a standoff from the planet's edge, not on top of it: the ship stops
      // close enough to scan, with the world still visible beside it.
      const p = state.planets[state.targetPlanet];
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const stand = p.size + 90;
      state.waypoint = { x: p.x + (dx / d) * stand, y: p.y + (dy / d) * stand };
    }
    const mag = Math.hypot(tx, ty);
    if (mag > 1) { tx /= mag; ty /= mag; }
    const thrusting = mag > 0.05 && ship.fuel > 0;
    if (thrusting) {
      ship.vx += tx * SHIP.thrust * dt;
      ship.vy += ty * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - FUEL.thrustPerSecond * diff.fuelBurn * dt);
      if (Math.hypot(ship.vx, ship.vy) > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
      // Exhaust puffs, plus a fading engine trail behind the ship.
      state.trail.push({ x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16, life: 0.45, max: 0.45 });
      if (state.trail.length > 28) state.trail.shift();
      if (random() < 0.6) {
        state.particles.push({
          x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
          vx: -Math.cos(ship.angle) * 60 + range(random, -20, 20),
          vy: -Math.sin(ship.angle) * 60 + range(random, -20, 20),
          life: 0.35, max: 0.35, color: '#ffb347', size: 2.5,
        });
      }
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Soft bounce off the charted edge of the system.
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.6; }
    if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.6; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.6; }
    if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.6; }
    ship.thrusting = thrusting;
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    if (!fuelWarned && ship.fuel <= FUEL.lowWarning) {
      fuelWarned = true;
      events |= EVENT_FUEL_LOW;
      log('Peringatan: bahan bakar menipis — cari Stasiun Surya.');
    }
    if (ship.fuel <= 0) {
      state.over = true;
      state.cause = 'fuel';
      state.score = score();
      log('Bahan bakar habis — kapal terdampar di kehampaan.');
      return events | EVENT_OVER;
    }

    // --- sun heat ---
    const sunD = Math.hypot(ship.x - SUN.x, ship.y - SUN.y);
    if (sunD < SUN.radius + 50) {
      ship.hull -= SUN_HEAT * dt;
      if (random() < 0.1) burst(ship.x, ship.y, '#ff9f43', 2, 60);
      if (ship.hull <= 0) {
        state.over = true;
        state.cause = 'sun';
        state.score = score();
        log('Kapal terbakar oleh korona Seruni.');
        return events | EVENT_OVER;
      }
    }

    // --- mining laser (Laser Berat: longer reach, faster fire) ---
    fireTimer -= dt;
    const laserRange = ship.upgrades.laser ? LASER_RANGE * 1.5 : LASER_RANGE;
    const laserCooldown = ship.upgrades.laser ? 0.10 : FIRE_COOLDOWN;
    if (controls.firing && controls.fireAt && fireTimer <= 0 && ship.fuel > 0) {
      fireTimer = laserCooldown;
      const dx = controls.fireAt.x - ship.x;
      const dy = controls.fireAt.y - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      state.lasers.push({ x: ship.x + (dx / d) * 20, y: ship.y + (dy / d) * 20, vx: (dx / d) * LASER_SPEED, vy: (dy / d) * LASER_SPEED, life: laserRange / LASER_SPEED });
      events |= EVENT_FIRE;
    }
    for (let i = state.lasers.length - 1; i >= 0; i -= 1) {
      const l = state.lasers[i];
      const px = l.x;
      const py = l.y;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.life -= dt;
      let dead = l.life <= 0;
      if (!dead) {
        for (let j = state.asteroids.length - 1; j >= 0; j -= 1) {
          const a = state.asteroids[j];
          // Segment test (previous tip to new tip): a fast laser must not tunnel
          // through a small rock between two steps.
          if (segHitsCircle(px, py, l.x, l.y, a.x, a.y, a.radius + 4)) {
            dead = true;
            burst(a.x, a.y, '#c9a37e', 14, 160);
            sparks(l.x, l.y, '#aefcff');
            if (a.hasOre) {
              for (let k = 0; k < 2; k += 1) {
                state.pickups.push({ x: a.x + range(random, -14, 14), y: a.y + range(random, -14, 14), vx: range(random, -40, 40), vy: range(random, -40, 40), value: ASTEROID.oreValue, kind: 'ore' });
              }
            } else if (random() < 0.3) {
              state.pickups.push({ x: a.x, y: a.y, vx: 0, vy: 0, value: 20, kind: 'fuel' });
            }
            state.asteroids.splice(j, 1);
            state.shake = Math.max(state.shake, 0.22);
            events |= EVENT_BREAK;
            break;
          }
        }
      }
      if (!dead && state.system === 'seruni') {
        // The same beam can break a pirate drone: three hits wreck it.
        for (let j = state.drones.length - 1; j >= 0; j -= 1) {
          const d = state.drones[j];
          if (segHitsCircle(px, py, l.x, l.y, d.x, d.y, 20)) {
            dead = true;
            d.hp -= 1;
            burst(d.x, d.y, '#ff6b6b', 10, 140);
            sparks(l.x, l.y, '#aefcff');
            if (d.hp <= 0) {
              burst(d.x, d.y, '#ff6b6b', 26, 240);
              state.shake = Math.max(state.shake, 0.3);
              ship.ore += DRONES.oreReward;
              state.droneTimer = DRONES.respawn;
              state.drones.splice(j, 1);
              events |= EVENT_DRONE;
              log(`Drone bajak laut hancur! +${DRONES.oreReward} bijih dari reruntuhannya.`);
            }
            break;
          }
        }
      }
      if (!dead && state.boss) {
        // The same beam can wound the Relic Guardian: hits during a telegraph
        // strike its exposed core for double damage.
        const b = state.boss;
        if (segHitsCircle(px, py, l.x, l.y, b.x, b.y, BOSS.radius + 4)) {
          dead = true;
          const dmg = b.vulnerable ? BOSS.vulnerableMult : 1;
          b.hp -= dmg;
          sparks(l.x, l.y, '#ffd166', 10);
          burst(b.x, b.y, '#ffd166', 8, 120);
          if (b.hp <= 0) {
            burst(b.x, b.y, '#ffd166', 40, 320);
            burst(b.x, b.y, '#c084fc', 26, 240);
            state.shake = Math.max(state.shake, 0.5);
            state.bossDefeated = true;
            state.boss = null;
            state.bossShots = [];
            events |= EVENT_BOSS_DEFEAT;
            log(`👑 PENJAGA RELIK DIKALAHKAN! Cincin Kala menyerahkan rahasia terakhirnya. +${BOSS.award} skor.`);
          }
          // A laser hit on the boss needs no event: the sparks and burst are the feedback.
        }
      }
      if (dead) state.lasers.splice(i, 1);
    }

    // --- asteroid collisions ---
    if (ship.invulnerable <= 0) {
      for (const a of state.asteroids) {
        const d = Math.hypot(ship.x - a.x, ship.y - a.y);
        if (d < a.radius + SHIP.radius - 2) {
          ship.hull -= HULL_HIT;
          ship.invulnerable = INVULNERABLE;
          state.shake = 0.6;
          const nx = (ship.x - a.x) / (d || 1);
          const ny = (ship.y - a.y) / (d || 1);
          ship.vx = nx * 260;
          ship.vy = ny * 260;
          burst(ship.x, ship.y, '#ff6b6b', 16, 200);
          events |= EVENT_HIT;
          log('Tabrakan asteroid! Lambung rusak.');
          if (ship.hull <= 0) {
            state.over = true;
            state.cause = 'hull';
            state.score = score();
            burst(ship.x, ship.y, '#ff6b6b', 40, 300);
            log('Lambung hancur — kapal karam.');
            return events | EVENT_OVER;
          }
          break;
        } else if (d < a.radius + SHIP.radius + 26 && speed > 200 && !a.grazed) {
          a.grazed = true;
          state.bonus += 5;
          sparks(ship.x, ship.y, '#aefcff', 4);
          state.shake = Math.max(state.shake, 0.12);
          log('Nyaris tabrakan! +5 skor.');
        }
      }
    }

    // Drifting ore motes: the void always holds something ahead to grab.
    state.moteTimer -= dt;
    if (state.moteTimer <= 0 && state.pickups.length < 12) {
      state.moteTimer = 4;
      const a = range(random, 0, Math.PI * 2);
      const d = range(random, 240, 420);
      state.pickups.push({ x: ship.x + Math.cos(a) * d, y: ship.y + Math.sin(a) * d, vx: 0, vy: 0, value: 2, kind: 'ore' });
    }

    // --- pickups ---
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const p = state.pickups[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      const d = Math.hypot(ship.x - p.x, ship.y - p.y);
      if (d < ORE_PICKUP.magnet) {
        p.vx += ((ship.x - p.x) / (d || 1)) * 300 * dt;
        p.vy += ((ship.y - p.y) / (d || 1)) * 300 * dt;
      }
      if (d < ORE_PICKUP.collect) {
        if (p.kind === 'ore') {
          ship.ore += p.value;
          log(`+${p.value} bijih ${pickupsOreName()}.`);
        } else {
          ship.fuel = Math.min(ship.fuelMax, ship.fuel + p.value);
          fuelWarned = ship.fuel <= FUEL.lowWarning;
          log(`+${p.value} bahan bakar dari tangki hanyut.`);
        }
        events |= EVENT_PICKUP;
        sparks(p.x, p.y, '#ffc857', 5);
        state.pickups.splice(i, 1);
      }
    }

    // --- docking / refuel at the solar station, and the workshop (keys 1-4) ---
    // The station orbits Seruni's sun only: in Kala there is nowhere to dock,
    // so the player must watch the fuel gauge — or warp home.
    const stD = Math.hypot(ship.x - state.station.x, ship.y - state.station.y);
    state.docked = state.system === 'seruni' && stD < SHIP.dockRange;
    if (state.docked) {
      if (!docked) {
        docked = true;
        events |= EVENT_DOCK;
        log('Merapat ke Stasiun Surya — pengisian bahan bakar. Bengkel buka: tekan 1-4 untuk upgrade.');
      }
      ship.fuel = Math.min(ship.fuelMax, ship.fuel + 25 * dt);
      if (ship.fuel > FUEL.lowWarning) fuelWarned = false;
      // Buy an upgrade with mined ore (one press = one purchase).
      if (controls.buy) {
        const up = UPGRADES.find((u) => u.key === controls.buy);
        if (up && !ship.upgrades[up.id] && ship.ore >= up.cost) {
          ship.ore -= up.cost;
          ship.upgrades[up.id] = true;
          if (up.id === 'tank') { ship.fuelMax += 50; ship.fuel = Math.min(ship.fuelMax, ship.fuel + 50); }
          if (up.id === 'shield') { ship.hullMax += 50; ship.hull = Math.min(ship.hullMax, ship.hull + 50); }
          events |= EVENT_BUY;
          burst(state.station.x, state.station.y, '#ffc857', 18, 160);
          log(`Upgrade terpasang: ${up.name} — ${up.desc}.`);
        }
      }
    } else docked = false;

    // --- the golden comet: a rare bonus crossing the system ---
    if (!state.comet) {
      state.cometTimer -= dt;
      if (state.cometTimer <= 0) {
        const a = range(random, 0, Math.PI * 2);
        const fromLeft = random() < 0.5;
        state.comet = {
          x: fromLeft ? 80 : WORLD.width - 80,
          y: SUN.y + Math.sin(a) * 700,
          vx: (fromLeft ? 1 : -1) * COMET.speed,
          vy: Math.cos(a) * 90,
        };
        log('☄ Komet Emas melintas! Terbang menembusnya untuk bonus data dan bijih.');
      }
    } else {
      const c = state.comet;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (random() < 0.5) {
        state.particles.push({ x: c.x - Math.sign(c.vx) * 14, y: c.y + range(random, -8, 8), vx: -c.vx * 0.1, vy: range(random, -10, 10), life: 0.7, max: 0.7, color: '#ffd97a', size: 2.5 });
      }
      const cd = Math.hypot(ship.x - c.x, ship.y - c.y);
      if (cd < COMET.collectRadius) {
        const dataReward = Math.round(COMET.rewardData * diff.cometMult);
        const oreReward = Math.round(COMET.rewardOre * diff.cometMult);
        ship.data += dataReward;
        ship.ore += oreReward;
        state.shake = Math.max(state.shake, 0.25);
        burst(c.x, c.y, '#ffd97a', 26, 220);
        events |= EVENT_COMET;
        unlockCodex('comet');
        log(`Komet Emas ditangkap! +${dataReward} data, +${oreReward} bijih.`);
        state.comet = null;
        state.cometTimer = COMET.interval;
      } else if (c.x < -120 || c.x > WORLD.width + 120 || c.y < -120 || c.y > WORLD.height + 120) {
        state.comet = null;
        state.cometTimer = COMET.interval;
      }
    }

    // --- side-mission anomalies: one at a time, rotating kinds, with chained arcs ---
    function resolveAnomaly() {
      const an = state.anomaly;
      // A chain step pays its own escalating reward; an ordinary anomaly pays base.
      const stepDef = an.chain ? CHAIN_ARCS[an.chainArc].steps[an.chainStep] : null;
      if (an.kind === 'signal') {
        const gain = stepDef ? stepDef.data : ANOMALY.rewardSignalData;
        ship.data += gain;
        log(`Sinyal terurai! +${gain} data — peta bintang kuno.`);
      } else if (an.kind === 'debris') {
        const gain = stepDef ? stepDef.ore : ANOMALY.rewardDebrisOre;
        ship.ore += gain;
        log(`Puing Kuno diambil! +${gain} bijih — relik peradaban lama.`);
      } else {
        const gain = stepDef ? stepDef.data : ANOMALY.rewardStormData;
        ship.data += gain;
        ship.hull = Math.max(1, ship.hull - ANOMALY.stormHullCost);
        log(`Badai ditunggangi! +${gain} data, lambung -${ANOMALY.stormHullCost}.`);
      }
      burst(an.x, an.y, '#c084fc', 24, 200);
      state.shake = Math.max(state.shake, 0.2);
      events |= EVENT_ANOMALY;
      if (an.chain) {
        // The chain advances: the next spawn is the arc's next step.
        state.chainStep += 1;
        if (state.chainStep >= 3) {
          const arc = CHAIN_ARCS[an.chainArc];
          ship.data += arc.finalBonus.data;
          ship.ore += arc.finalBonus.ore;
          state.chainActive = false;
          state.chainStep = 0;
          state.chainArc += 1; // the next arc starts on the next chain
          state.chainArcsDone += 1;
          burst(an.x, an.y, '#ffd97a', 30, 260);
          log(arc.finalText);
        } else {
          log(`Rantai ${CHAIN_ARCS[an.chainArc].name} berlanjut — langkah ${state.chainStep + 1}/3 segera muncul.`);
        }
      } else {
        state.anomaliesResolved += 1;
      }
      state.anomaly = null;
      state.anomalyScanning = false;
      state.anomalyTimer = state.anomalyInterval;
    }
    function spawnAnomaly() {
      // Every third resolved anomaly opens a chained arc instead of a lone one.
      let def;
      let chain = false;
      let chainArc = 0;
      let chainStep = 0;
      if (state.chainActive) {
        // Mid-chain: the next step of the arc already in progress.
        const arc = CHAIN_ARCS[state.chainArc % CHAIN_ARCS.length];
        def = arc.steps[state.chainStep];
        chain = true;
        chainArc = state.chainArc % CHAIN_ARCS.length;
        chainStep = state.chainStep;
      } else if (state.anomaliesResolved > 0 && state.anomaliesResolved % 3 === 2) {
        const arc = CHAIN_ARCS[state.chainArc % CHAIN_ARCS.length];
        state.chainActive = true;
        state.chainStep = 0;
        def = arc.steps[0];
        chain = true;
        chainArc = state.chainArc % CHAIN_ARCS.length;
        log(`⛓ Rantai dimulai: ${arc.name} — tiga langkah berurutan, hadiah makin besar!`);
      } else {
        def = ANOMALY_KINDS[state.anomalyKind % ANOMALY_KINDS.length];
        state.anomalyKind += 1;
      }
      // A spot away from the ship (a trip, not a freebie) and clear of the sun.
      let ax = SUN.x;
      let ay = SUN.y;
      for (let tries = 0; tries < 6; tries += 1) {
        const a = range(random, 0, Math.PI * 2);
        const r = range(random, 450, 1100);
        ax = SUN.x + Math.cos(a) * r;
        ay = SUN.y + Math.sin(a) * r;
        ax = Math.max(120, Math.min(WORLD.width - 120, ax));
        ay = Math.max(120, Math.min(WORLD.height - 120, ay));
        if (Math.hypot(ax - ship.x, ay - ship.y) > 350) break;
      }
      state.anomaly = { kind: def.kind, name: def.name, hint: def.hint, x: ax, y: ay, age: 0, progress: 0, chain, chainArc, chainStep };
      state.anomalyScanning = false;
      log(`◈ Anomali terdeteksi: ${def.name} — ${def.hint}.`);
    }
    if (!state.anomaly) {
      state.anomalyTimer -= dt;
      if (state.anomalyTimer <= 0) spawnAnomaly();
    } else {
      const an = state.anomaly;
      an.age += dt;
      if (an.age >= ANOMALY.lifetime) {
        if (an.chain) {
          state.chainActive = false;
          state.chainStep = 0;
          log(`Rantai ${CHAIN_ARCS[an.chainArc].name} terputus — langkahnya memudar.`);
        } else {
          log(`Anomali ${an.name} memudar sebelum sempat diselesaikan.`);
        }
        state.anomaly = null;
        state.anomalyScanning = false;
        state.anomalyTimer = state.anomalyInterval;
      } else if (an.kind === 'signal') {
        // Resolve like a scan: hold E near it, slow enough for the beam to hold.
        const d = Math.hypot(ship.x - an.x, ship.y - an.y);
        const spd = Math.hypot(ship.vx, ship.vy);
        if (state.anomalyScanning) {
          if (d > ANOMALY.scanRange + 30) state.anomalyScanning = false;
          else if (spd > SHIP.scanMaxSpeed) an.progress = Math.max(0, an.progress - (dt / ANOMALY.scanTime) * 0.5);
          else {
            an.progress += dt / ANOMALY.scanTime;
            if (random() < 0.3) {
              state.particles.push({ x: an.x + range(random, -30, 30), y: an.y + range(random, -30, 30), vx: 0, vy: -14, life: 0.6, max: 0.6, color: '#c084fc', size: 2 });
            }
            if (an.progress >= 1) resolveAnomaly();
          }
        }
      } else {
        const d = Math.hypot(ship.x - an.x, ship.y - an.y);
        const radius = an.kind === 'debris' ? ANOMALY.debrisRadius : ANOMALY.stormRadius;
        if (d < radius) resolveAnomaly();
      }
    }

    // --- the warp gate: fly into it to cross between Seruni and Kala ---
    const gateD = Math.hypot(ship.x - state.gate.x, ship.y - state.gate.y);
    if (gateD < GATE.radius) {
      const toKala = state.system === 'seruni';
      state.system = toKala ? 'kala' : 'seruni';
      state.systemName = toKala ? 'KALA' : 'SERUNI';
      state.sunColor = toKala ? '#ff8a5c' : '#ffc857';
      // The other system's worlds take the stage; the ones left behind freeze in place.
      const swap = state.planets;
      state.planets = state.planetsOther;
      state.planetsOther = swap;
      state.anomaly = null;
      state.anomalyScanning = false;
      state.scanning = -1;
      state.targetPlanet = -1;
      state.waypoint = null;
      ship.x = SUN.x + 420;
      ship.y = SUN.y - 260;
      ship.vx = 0;
      ship.vy = 0;
      state.camera.x = ship.x - 490;
      state.camera.y = ship.y - 240;
      burst(state.gate.x, state.gate.y, '#57d6ff', 30, 260);
      state.shake = Math.max(state.shake, 0.3);
      state.warpFlash = 0.7;
      events |= EVENT_WARP;
      unlockCodex('gate');
      log(toKala
        ? '✦ GERBANG WARP — memasuki Sistem Kala! Tiga dunia baru menanti dipetakan.'
        : '✦ GERBANG WARP — kembali ke Sistem Seruni.');
    }

    // --- pirate drones: they hunt near Bima and Mahesa, and only in Seruni ---
    if (state.system === 'seruni') {
      for (let i = state.drones.length - 1; i >= 0; i -= 1) {
        const d = state.drones[i];
        if (d.cooldown > 0) d.cooldown -= dt;
        const home = state.planets[d.home];
        const dShip = Math.hypot(ship.x - d.x, ship.y - d.y);
        if (dShip < DRONES.aggroRange) {
          // Closing in: slow, and loudly telegraphed, so the player can run or fight.
          if (!d.aggro) {
            d.aggro = true;
            if (!d.warned) {
              d.warned = true;
              log('⚠ Drone bajak laut mendekat — larilah, atau hancurkan dengan laser!');
            }
          }
          const ux = (ship.x - d.x) / (dShip || 1);
          const uy = (ship.y - d.y) / (dShip || 1);
          d.vx = ux * DRONES.speed;
          d.vy = uy * DRONES.speed;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (dShip < DRONES.hitRange && d.cooldown <= 0 && ship.invulnerable <= 0) {
            d.cooldown = DRONES.cooldown;
            ship.hull -= DRONES.damage;
            ship.invulnerable = 0.8;
            state.shake = Math.max(state.shake, 0.4);
            burst(ship.x, ship.y, '#ff6b6b', 12, 180);
            events |= EVENT_DRONE_HIT;
            log(`Drone bajak laut menembak! Lambung -${DRONES.damage}.`);
            if (ship.hull <= 0) {
              state.over = true;
              state.cause = 'drone';
              state.score = score();
              burst(ship.x, ship.y, '#ff6b6b', 40, 300);
              log('Kapal ditembak jatuh oleh bajak laut.');
              return events | EVENT_OVER;
            }
          }
        } else {
          // Out of range: drift back to guarding its home world.
          d.aggro = false;
          d.orbit += dt * 0.25;
          const tx = home.x + Math.cos(d.orbit) * 150;
          const ty = home.y + Math.sin(d.orbit) * 150;
          const dx = tx - d.x;
          const dy = ty - d.y;
          const dd = Math.hypot(dx, dy) || 1;
          d.vx = (dx / dd) * 50;
          d.vy = (dy / dd) * 50;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
        }
      }
      // A destroyed drone is replaced after a while, so the belt stays dangerous.
      if (state.drones.length < DRONES.count) {
        state.droneTimer -= dt;
        if (state.droneTimer <= 0) {
          spawnDrone(DRONES.homePlanets[state.drones.length % DRONES.homePlanets.length]);
          state.droneTimer = DRONES.respawn;
        }
      }
    }

    // --- the final boss: the Relic Guardian wakes when the ship nears Tara ---
    if (state.system === 'kala') {
      const tara = state.planets[2];
      if (tara && !tara.discovered && !state.bossDefeated && !state.boss) {
        const dTara = Math.hypot(ship.x - tara.x, ship.y - tara.y);
        if (dTara < BOSS.awakenRange) {
          state.boss = {
            x: tara.x + BOSS.orbit, y: tara.y, angle: 0,
            hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5,
            telegraph: 0, aimX: 0, aimY: 0, vulnerable: false,
          };
          events |= EVENT_BOSS;
          unlockCodex('guardian');
          log('👑 PENJAGA RELIK terbangun! Ia menjaga cincin Tara — kalahkan dengan laser!');
        }
      }
      const b = state.boss;
      if (b) {
        const phase = b.hp > BOSS.phase2Hp ? 1 : b.hp > BOSS.phase3Hp ? 2 : 3;
        if (phase !== b.phase) {
          b.phase = phase;
          burst(b.x, b.y, '#ffd166', 24, 220);
          log(phase === 2
            ? 'Penjaga Relik mengamuk — fase 2! Waspadai tembakan terarahnya.'
            : 'Penjaga Relik mengamuk — fase terakhir! Serangannya makin cepat.');
        }
        if (b.mode === 'telegraph') {
          // Hold still, core exposed: laser hits now count double.
          b.telegraph -= dt;
          b.vulnerable = true;
          if (b.telegraph <= 0) {
            b.vulnerable = false;
            b.mode = 'orbit';
            b.timer = phase === 3 ? BOSS.aimInterval * 0.7 : BOSS.aimInterval;
            const base = Math.atan2(b.aimY - b.y, b.aimX - b.x);
            if (phase === 1 || phase === 3) {
              // Radial burst: three bolts fanning around the angle to the ship.
              for (const off of [-0.35, 0, 0.35]) {
                state.bossShots.push({ x: b.x, y: b.y, vx: Math.cos(base + off) * BOSS.burstSpeed, vy: Math.sin(base + off) * BOSS.burstSpeed, life: 6 });
              }
            }
            if (phase >= 2) {
              // Aimed bolt at the locked position.
              const dx = b.aimX - b.x;
              const dy = b.aimY - b.y;
              const d = Math.hypot(dx, dy) || 1;
              state.bossShots.push({ x: b.x, y: b.y, vx: (dx / d) * BOSS.aimSpeed, vy: (dy / d) * BOSS.aimSpeed, life: 6 });
            }
          }
        } else {
          // Orbit Tara, then pause to telegraph the next attack.
          b.angle += BOSS.speed * dt * (phase === 3 ? 1.6 : 1);
          b.x = tara.x + Math.cos(b.angle) * BOSS.orbit;
          b.y = tara.y + Math.sin(b.angle) * BOSS.orbit;
          b.timer -= dt;
          if (b.timer <= 0) {
            b.mode = 'telegraph';
            b.telegraph = BOSS.aimTelegraph;
            b.aimX = ship.x;
            b.aimY = ship.y;
          }
        }
      }
      // Boss bolts drift on and hurt the ship on contact (never one-shot).
      for (let i = state.bossShots.length - 1; i >= 0; i -= 1) {
        const s = state.bossShots[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        let dead = s.life <= 0 || s.x < 0 || s.x > WORLD.width || s.y < 0 || s.y > WORLD.height;
        if (!dead && ship.invulnerable <= 0) {
          const d = Math.hypot(ship.x - s.x, ship.y - s.y);
          if (d < SHIP.radius + 6) {
            dead = true;
            ship.hull -= BOSS.damage;
            ship.invulnerable = 0.8;
            state.shake = Math.max(state.shake, 0.4);
            burst(ship.x, ship.y, '#ff6b6b', 12, 180);
            events |= EVENT_BOSS_HIT;
            log(`Penjaga Relik menembak! Lambung -${BOSS.damage}.`);
            if (ship.hull <= 0) {
              state.over = true;
              state.cause = 'boss';
              state.score = score();
              burst(ship.x, ship.y, '#ff6b6b', 40, 300);
              log('Kapal dihancurkan oleh Penjaga Relik.');
              return events | EVENT_OVER;
            }
          }
        }
        if (dead) state.bossShots.splice(i, 1);
      }
    }

    // --- scanning planets ---
    if (controls.scan) {
      let best = -1;
      let bestD = Infinity;
      state.planets.forEach((p, i) => {
        if (p.discovered) return;
        const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.size;
        if (d < SHIP.scanRange && d < bestD) { best = i; bestD = d; }
      });
      if (best >= 0) {
        state.scanning = best;
        state.targetPlanet = best;
        state.waypoint = null;
      } else if (state.anomaly && state.anomaly.kind === 'signal') {
        // No planet in range: E starts resolving a signal anomaly instead.
        const an = state.anomaly;
        const d = Math.hypot(ship.x - an.x, ship.y - an.y);
        if (d < ANOMALY.scanRange) state.anomalyScanning = true;
      }
    }
    if (state.scanning >= 0) {
      const p = state.planets[state.scanning];
      const d = Math.hypot(ship.x - p.x, ship.y - p.y) - p.size;
      const spd = Math.hypot(ship.vx, ship.vy);
      if (d > SHIP.scanRange + 40 || p.discovered) {
        state.scanning = -1;
      } else if (spd > SHIP.scanMaxSpeed) {
        // Too fast to hold the scan beam: the lock slips and progress decays.
        p.scanProgress = Math.max(0, p.scanProgress - (dt / SHIP.scanTime) * 0.5);
      } else {
        // Settling: extra drag while the beam holds, so the ship comes to rest.
        ship.vx *= Math.exp(-1.2 * dt);
        ship.vy *= Math.exp(-1.2 * dt);
        const scanTime = SHIP.scanTime / (ship.upgrades.scanner ? 2 : 1);
        // Tara is guarded: the scan cannot advance while the Relic Guardian lives.
        if (p.name === 'Tara' && !state.bossDefeated) {
          if (!state.bossHintShown) {
            state.bossHintShown = true;
            log('Penjaga Relik menghalangi pemindaian Tara — kalahkan dulu dengan laser!');
          }
        } else {
          p.scanProgress += dt / scanTime;
        }
        if (random() < 0.25) {
          state.particles.push({ x: p.x + range(random, -p.size, p.size), y: p.y + range(random, -p.size, p.size), vx: 0, vy: -14, life: 0.6, max: 0.6, color: '#57d6ff', size: 2 });
        }
        if (p.scanProgress >= 1) {
          p.discovered = true;
          p.scanProgress = 0;
          state.scanning = -1;
          ship.data += 10;
          ship.fuel = Math.max(0, ship.fuel - FUEL.scanCost);
          state.shake = Math.max(state.shake, 0.15);
          events |= EVENT_SCAN;
          log(`Dunia ${p.name} terpetakan! ${p.resource} — ${p.note}`);
          unlockCodex(p.name.toLowerCase());
          // First time Seruni's seven are all charted, note the split time.
          if (state.seruniTime === null) {
            const seruni = state.system === 'seruni' ? state.planets : state.planetsOther;
            if (seruni.every((q) => q.discovered)) state.seruniTime = state.time;
          }
          if (state.planets.every((q) => q.discovered) && state.planetsOther.every((q) => q.discovered)) {
            state.won = true;
            state.score = score();
            log('PETA BINTANG LENGKAP — kesepuluh dunia Seruni dan Kala terpetakan!');
            return events | EVENT_WIN;
          }
        }
      }
    }

    updateParticles(dt);
    updateCamera(dt, false);
    return events;
  }

  function pickupsOreName() {
    return 'bijih';
  }

  /** Does the segment (x1,y1)-(x2,y2) pass within r of (cx,cy)? */
  function segHitsCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((cx - x1) * dx + (cy - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const nx = x1 + t * dx;
    const ny = y1 + t * dy;
    return Math.hypot(cx - nx, cy - ny) < r;
  }

  function updateParticles(dt) {
    // Screen shake decays in real step time (visual only — it never moves bodies).
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
    if (state.warpFlash > 0) state.warpFlash = Math.max(0, state.warpFlash - dt);
    for (let i = state.trail.length - 1; i >= 0; i -= 1) {
      const t = state.trail[i];
      t.life -= dt;
      if (t.life <= 0) state.trail.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  function updateCamera(dt, attract) {
    // The camera keeps the ship centred in the left (play) part of the view.
    // On the title screen (attract) it frames the sun instead, so the cover shot
    // shows the flaring sun with the ship and the system around it.
    const cx = attract ? state.ship.x - 800 : state.ship.x - 490;
    const cy = attract ? state.ship.y - 70 : state.ship.y - 240;
    const k = attract ? 0.2 : 1 - Math.exp(-6 * dt);
    state.camera.x += (cx - state.camera.x) * k;
    state.camera.y += (cy - state.camera.y) * k;
    state.camera.x = Math.max(-140, Math.min(WORLD.width - 1140, state.camera.x));
    state.camera.y = Math.max(-140, Math.min(WORLD.height - 340, state.camera.y));
  }

  reset();
  return {
    state,
    reset,
    step,
    log,
    /** Worlds charted so far, across both systems. */
    discovered() {
      return state.planets.filter((p) => p.discovered).length
        + state.planetsOther.filter((p) => p.discovered).length;
    },
    /** Worlds to chart in total (Seruni + Kala). */
    totalPlanets: TOTAL_PLANETS,
    score,
    /** Switch difficulty; the next reset() (a new run) plays at it. */
    setDifficulty(id) {
      if (DIFFICULTY[id]) {
        diff = DIFFICULTY[id];
        state.difficulty = diff.id;
        state.anomalyInterval = diff.anomalyInterval;
      }
    },
    /** Switch the speedrun challenge on or off; the next reset() plays at it. */
    setSpeedrun(v) {
      speedrun = v === true;
      state.speedrun = speedrun;
    },
    /** Speedrun timing vs the par times, or null when the challenge is off. */
    speedrunResult() {
      if (!state.speedrun) return null;
      return {
        time: Math.floor(state.time),
        seruniTime: state.seruniTime === null ? null : Math.floor(state.seruniTime),
        parSeruni: SPEEDRUN.parSeruni,
        parTotal: SPEEDRUN.parTotal,
        under: state.time <= SPEEDRUN.parTotal,
        delta: Math.floor(state.time) - SPEEDRUN.parTotal,
      };
    },
    /** A checkpoint of this run, for the Continue button (plain JSON, no timers). */
    serialize() {
      const seruni = state.system === 'seruni' ? state.planets : state.planetsOther;
      const kala = state.system === 'seruni' ? state.planetsOther : state.planets;
      return {
        v: 1,
        difficulty: state.difficulty,
        system: state.system,
        time: Math.floor(state.time),
        bonus: state.bonus,
        ship: {
          x: state.ship.x, y: state.ship.y, vx: state.ship.vx, vy: state.ship.vy,
          fuel: state.ship.fuel, hull: state.ship.hull, ore: state.ship.ore, data: state.ship.data,
          fuelMax: state.ship.fuelMax, hullMax: state.ship.hullMax,
          upgrades: { ...state.ship.upgrades },
        },
        seruni: seruni.map((p) => p.discovered),
        kala: kala.map((p) => p.discovered),
        anomaliesResolved: state.anomaliesResolved,
        chainArcsDone: state.chainArcsDone,
        bossDefeated: state.bossDefeated,
        codex: { ...state.codex },
        speedrun: state.speedrun,
        seruniTime: state.seruniTime,
      };
    },
    /** Restore a checkpoint made by serialize(); returns false when it is not one. */
    loadSave(save) {
      if (!save || save.v !== 1 || !Array.isArray(save.seruni) || !Array.isArray(save.kala)
        || !save.ship || typeof save.time !== 'number') return false;
      diff = DIFFICULTY[save.difficulty] ?? DIFFICULTY.normal;
      state.difficulty = diff.id;
      state.anomalyInterval = diff.anomalyInterval;
      reset();
      state.system = save.system === 'kala' ? 'kala' : 'seruni';
      state.systemName = state.system === 'kala' ? 'KALA' : 'SERUNI';
      state.sunColor = state.system === 'kala' ? '#ff8a5c' : '#ffc857';
      if (state.system === 'kala') {
        const swap = state.planets;
        state.planets = state.planetsOther;
        state.planetsOther = swap;
      }
      const seruni = state.system === 'seruni' ? state.planets : state.planetsOther;
      const kala = state.system === 'seruni' ? state.planetsOther : state.planets;
      seruni.forEach((p, i) => { p.discovered = !!save.seruni[i]; });
      kala.forEach((p, i) => { p.discovered = !!save.kala[i]; });
      const s = save.ship;
      state.ship.x = s.x;
      state.ship.y = s.y;
      state.ship.vx = s.vx ?? 0;
      state.ship.vy = s.vy ?? 0;
      state.ship.fuel = Math.min(s.fuelMax ?? 100, s.fuel);
      state.ship.hull = Math.min(s.hullMax ?? 100, s.hull);
      state.ship.ore = s.ore;
      state.ship.data = s.data;
      state.ship.fuelMax = s.fuelMax ?? 100;
      state.ship.hullMax = s.hullMax ?? 100;
      state.ship.upgrades = { tank: false, shield: false, laser: false, scanner: false, ...s.upgrades };
      state.time = save.time;
      state.bonus = save.bonus ?? 0;
      state.anomaliesResolved = save.anomaliesResolved ?? 0;
      state.chainArcsDone = save.chainArcsDone ?? 0;
      state.bossDefeated = save.bossDefeated === true;
      state.codex = (save.codex && typeof save.codex === 'object') ? { ...save.codex } : {};
      speedrun = save.speedrun === true;
      state.speedrun = speedrun;
      state.seruniTime = typeof save.seruniTime === 'number' ? save.seruniTime : null;
      // A checkpoint from before the guardian existed that already charted Tara
      // counts as having beaten it — the win it earned stands.
      if (kala[2] && kala[2].discovered) state.bossDefeated = true;
      state.camera.x = state.ship.x - 490;
      state.camera.y = state.ship.y - 240;
      log(`Perjalanan dilanjutkan — ${this.discovered()}/${TOTAL_PLANETS} dunia sudah terpetakan.`);
      return true;
    },
  };
}
