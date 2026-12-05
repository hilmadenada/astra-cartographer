// Seruni system, rewritten compact: one ship, seven chartable worlds in Seruni
// plus three in Kala past the warp gate, belt, station, drones and the Relic
// Guardian. Fixed 1/60 s steps; the renderer only paints what lives here.
import { ANOMALY, ANOMALY_KINDS, ASTEROID, BOSS, BOSS_DRONES, CHAIN_ARCS, CODEX, COMET, DIFFICULTY, DRONES, FUEL, GATE, HULL_HIT, INVULNERABLE, KALA_PLANETS, ORE_PICKUP, PLANETS, SCORE, SHIP, SPEEDRUN, STATION, SUN, TOTAL_PLANETS, UPGRADES, VIEW, VORTEX, WORLD, START } from './config.js';
import { createRandom, range } from './random.js';
import { CRAFT_TRACKS, forge, laserCooldownMult, laserRangeMult, speedMult, thrustMult } from './upgrades.js';
const { cos, sin, hypot, max, min, floor, exp, atan2, round, abs, sign } = Math;
const TAU = Math.PI * 2;

export const EVENT_SCAN = 1, EVENT_HIT = 2, EVENT_PICKUP = 4, EVENT_OVER = 8, EVENT_WIN = 16, EVENT_FUEL_LOW = 32, EVENT_DOCK = 64, EVENT_FIRE = 128, EVENT_BREAK = 256, EVENT_BUY = 512, EVENT_COMET = 1024, EVENT_ANOMALY = 2048, EVENT_WARP = 4096, EVENT_DRONE = 8192, EVENT_DRONE_HIT = 16384, EVENT_BOSS = 32768, EVENT_BOSS_HIT = 65536, EVENT_BOSS_DEFEAT = 131072, EVENT_VORTEX = 262144;
const LASER_SPEED = 900, LASER_RANGE = 520, FIRE_COOLDOWN = 0.18, SUN_HEAT = 5;

// Seeded surface texture per world kind, own generator per world — never the
// main random stream, so textures never disturb the run's determinism.
function textureFor(kind, seed) {
  const rnd = createRandom(seed), R = (a, b) => a + rnd() * (b - a);
  const dots = (n, a, b) => { const o = []; for (let i = 0; i < n; i++) { const r = R(a, b), g = R(0, TAU), d = R(0, max(0, 0.92 - r)); o.push([cos(g) * d, sin(g) * d, r]); } return o; };
  if (kind === 'lava') {
    const c = [];
    for (let k = 0; k < 3; k++) { let x = R(-0.7, 0.1), y = R(-0.6, 0.3); const l = []; for (let j = 0; j < 5; j++) { l.push([x, y]); x = max(-0.75, min(0.75, x + R(0.18, 0.42))); y = max(-0.75, min(0.75, y + R(-0.28, 0.28))); } c.push(l); }
    return { cracks: c, dark: dots(2, 0.2, 0.35) };
  }
  if (kind === 'gas' || kind === 'dust') {
    const b = []; for (let i = 0; i < (kind === 'gas' ? 5 : 4); i++) b.push([R(-0.8, 0.8), R(0.1, 0.24), R(0.14, 0.34), rnd() < 0.5 ? 0 : 1]);
    if (kind === 'gas') return { bands: b, storm: [R(-0.4, 0.4), R(-0.3, 0.4), R(0.30, 0.44), R(0.17, 0.3)] };
    return { bands: b, dark: dots(2, 0.18, 0.3) };
  }
  if (kind === 'ocean') return { vortex: [R(-0.25, 0.25), R(-0.25, 0.25), R(0, TAU)], dots: dots(6, 0.04, 0.09) };
  if (kind === 'ice') return { craters: dots(7, 0.07, 0.22) };
  if (kind === 'relic') return { craters: dots(4, 0.08, 0.2), rings: [R(0.3, 0.4), R(0.6, 0.7), R(0.85, 0.95)] };
  if (kind === 'spore') {
    const a = [];
    for (let c = 0; c < 3; c++) { const x = R(-0.55, 0.55), y = R(-0.55, 0.55); for (let k = 0, n = 4 + floor(rnd() * 2); k < n; k++) a.push([x + R(-0.14, 0.14), y + R(-0.14, 0.14), R(0.05, 0.11)]); }
    return { dots: a };
  }
  return { dark: dots(2, 0.2, 0.3) };
}

export function createWorld(random, opts = {}) {
  const s = {};
  let fireTimer = 0, fuelWarned = false, docked = false;
  let diff = DIFFICULTY[opts.difficulty] ?? DIFFICULTY.normal;
  let speedrun = opts.speedrun === true;
  const r = (a, b) => range(random, a, b);

  function reset() {
    fireTimer = 0; fuelWarned = false; docked = false;
    s.time = 0; s.over = false; s.won = false; s.cause = ''; s.score = 0; s.bonus = 0;
    s.difficulty = diff.id; s.anomalyInterval = diff.anomalyInterval; s.speedrun = speedrun;
    s.seruniTime = null;
    s.system = 'seruni'; s.systemName = 'SERUNI'; s.sunColor = '#ffc857';
    s.sunTex = textureFor('gas', 0x5a11);
    s.gate = { ...GATE };
    s.warpFlash = 0;
    s.trail = []; s.bossShots = []; s.boss = null; s.bossDefeated = false; s.bossHintShown = false;
    s.vortex = { ...VORTEX, armed: true }; s.bossDrones = [];
    s.codex = {};
    s.ship = { x: SUN.x + 420, y: SUN.y - 260, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: START.fuel, hull: diff.hullMax, ore: START.ore, data: START.data, fuelMax: 100, hullMax: diff.hullMax, upgrades: { tank: false, shield: false, laser: false, scanner: false }, craft: { engine: 0, laser: 0, hull: 0 }, invulnerable: 0, thrusting: false };
    s.shake = 0; s.docked = false; s.craftOpen = false; s.comet = null; s.cometTimer = 40; s.moteTimer = 5;
    s.anomaly = null; s.anomalyTimer = ANOMALY.firstAt; s.anomalyKind = 0; s.anomalyScanning = false;
    s.planets = PLANETS.map((p, i) => ({ ...p, discovered: false, scanProgress: 0, x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit, tex: textureFor(p.kind, 0x51f7 + i * 7919) }));
    s.planetsKala = KALA_PLANETS.map((p, i) => ({ ...p, discovered: false, scanProgress: 0, x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit, tex: textureFor(p.kind, 0x9e37 + i * 7919) }));
    s.planetsOther = s.planetsKala;
    s.anomaliesResolved = 0; s.chainActive = false; s.chainArc = 0; s.chainStep = 0; s.chainArcsDone = 0;
    s.drones = []; s.droneTimer = DRONES.respawn;
    for (const home of DRONES.homePlanets) spawnDrone(home);
    s.station = { ...STATION, x: 0, y: 0 };
    moveStation(0);
    s.asteroids = [];
    for (let i = 0; i < ASTEROID.count; i++) {
      const a = r(0, TAU), rr = r(780, 1280);
      const rock = { x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, vx: -sin(a) * ASTEROID.speed * r(0.5, 1), vy: cos(a) * ASTEROID.speed * r(0.5, 1), radius: r(ASTEROID.minRadius, ASTEROID.maxRadius), spin: r(-0.6, 0.6), rot: r(0, TAU), hasOre: random() < ASTEROID.oreChance, verts: [] };
      const n = 7 + floor(random() * 4);
      for (let v = 0; v < n; v++) rock.verts.push(r(0.72, 1.18));
      s.asteroids.push(rock);
    }
    for (let i = 0; i < 8; i++) {
      const a = r(0, TAU), rr = r(380, 700);
      s.asteroids.push({ x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, vx: -sin(a) * 14, vy: cos(a) * 14, radius: r(10, 20), spin: r(-0.6, 0.6), rot: r(0, TAU), hasOre: random() < 0.7, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] });
    }
    s.pickups = []; s.lasers = []; s.particles = []; s.log = [];
    s.waypoint = null; s.targetPlanet = -1; s.scanning = -1;
    s.camera = { x: s.ship.x - 490, y: s.ship.y - 240 };
    s.stars = [];
    for (let layer = 0; layer < 3; layer++) { const count = [140, 90, 50][layer]; for (let i = 0; i < count; i++) s.stars.push({ x: random() * WORLD.width, y: random() * WORLD.height, layer, size: r(0.8, 1.8 + layer * 0.5), tw: r(0, TAU) }); }
    s.starsFar = [];
    for (let i = 0; i < 160; i++) s.starsFar.push({ x: random() * WORLD.width, y: random() * WORLD.height, size: r(3, 4.5), tw: r(0, TAU) });
    s.dust = [];
    for (let i = 0; i < 200; i++) s.dust.push({ x: random() * WORLD.width, y: random() * WORLD.height, size: r(2.5, 6), a: r(0.12, 0.3), drift: r(2, 9), tw: r(0, TAU) });
    s.beltRocks = [];
    for (let i = 0; i < 640; i++) { const a = r(0, TAU), rr = r(800, 1260); s.beltRocks.push({ x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, size: r(4, 9), shade: random(), rot: r(0, TAU) }); }
    const nr = createRandom(0x2eb1);
    s.nebulae = ['90, 60, 160', '30, 120, 130', '170, 60, 110'].map((c, i) => ({ x: (0.12 + i * 0.36 + nr() * 0.08) * (VIEW.width + 200), y: (0.1 + i * 0.3 + nr() * 0.15) * (VIEW.height + 200), r: 560 + nr() * 200, c, a: 0.44 + nr() * 0.08, drift: 1 + nr() * 2 }));
    log('Misi dimulai — petakan sepuluh dunia Seruni dan Kala.');
    log('Terbang dengan WASD / panah. Klik planet untuk menargetkannya.');
    log('Gerbang Warp di timur laut mengarah ke Sistem Kala — tiga dunia baru.');
  }

  function spawnDrone(home) {
    const p = s.planets[home];
    if (!p) return;
    const a = r(0, TAU);
    s.drones.push({ x: p.x + cos(a) * 150, y: p.y + sin(a) * 150, vx: 0, vy: 0, home, hp: DRONES.hp, cooldown: 0, aggro: false, warned: false, orbit: r(0, TAU) });
  }

  // The Guardian's escorts: two drones orbiting the boss, spawned when it wakes.
  function spawnBossDrones() {
    const b = s.boss;
    s.bossDrones = [];
    for (let k = 0; k < BOSS_DRONES.count; k++) {
      const angle = k * Math.PI + 0.6;
      s.bossDrones.push({ angle, hp: DRONES.hp, cooldown: 0, x: b.x + cos(angle) * BOSS_DRONES.orbit, y: b.y + sin(angle) * BOSS_DRONES.orbit });
    }
  }

  function log(text) {
    s.log.push({ t: s.time, text });
    if (s.log.length > 40) s.log.shift();
  }

  function unlockCodex(id) {
    if (s.codex[id]) return;
    const entry = CODEX.find((e) => e.id === id);
    if (!entry) return;
    s.codex[id] = true;
    log(`📖 Codex baru: ${entry.title}.`);
  }

  function sparks(x, y, color, n = 8) {
    for (let i = 0; i < n; i++) { const a = r(0, TAU), sp = r(180, 320); s.particles.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: 0.22, max: 0.22, color, size: 2 }); }
  }

  function moveStation(dt) {
    s.station.angle += STATION.speed * dt;
    s.station.x = SUN.x + cos(s.station.angle) * STATION.orbit;
    s.station.y = SUN.y + sin(s.station.angle) * STATION.orbit;
  }

  function planetPos(p) {
    return { x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit };
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) { const a = r(0, TAU), sp = r(speed * 0.3, speed); s.particles.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: r(0.3, 0.8), max: 0.8, color, size: r(1.5, 3.5) }); }
  }

  function score() {
    return s.ship.data * SCORE.perData + s.ship.ore * SCORE.perOre + floor(s.ship.fuel) * SCORE.fuelBonus + max(0, SCORE.timePar - floor(s.time)) + (s.bossDefeated ? BOSS.award : 0) + s.bonus;
  }

  function step(dt, controls, attract) {
    let events = 0;
    s.time += dt;
    const sh = s.ship;
    const over = (c, m) => { s.over = true; s.cause = c; s.score = score(); log(m); return events | EVENT_OVER; };
    for (const p of s.planets) { p.angle += p.speed * dt; const pos = planetPos(p); p.x = pos.x; p.y = pos.y; }
    moveStation(dt);
    for (const a of s.asteroids) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
      if (a.x < 60 || a.x > WORLD.width - 60) a.vx *= -1;
      if (a.y < 60 || a.y > WORLD.height - 60) a.vy *= -1;
    }
    if (attract) {
      sh.vx *= 0.98; sh.vy *= 0.98;
      updateCamera(dt, true);
      return 0;
    }
    if (s.over || s.won) {
      updateParticles(dt);
      updateCamera(dt, false);
      return 0;
    }
    // Steering: manual thrust, or the autopilot toward a waypoint / target planet.
    let tx = controls.thrust.x, ty = controls.thrust.y;
    if (tx === 0 && ty === 0 && s.waypoint) {
      const dx = s.waypoint.x - sh.x, dy = s.waypoint.y - sh.y, d = hypot(dx, dy);
      if (d < 26) { s.waypoint = null; s.targetPlanet = -1; }
      else {
        const want = min(SHIP.maxSpeed * speedMult(sh.craft.engine), d * 1.6), ux = dx / d, uy = dy / d, along = sh.vx * ux + sh.vy * uy, steer = max(0, want - along);
        tx = ux * min(1, steer / 60 + 0.25); ty = uy * min(1, steer / 60 + 0.25);
      }
    }
    if (s.targetPlanet >= 0) {
      const p = s.planets[s.targetPlanet], dx = sh.x - p.x, dy = sh.y - p.y, d = hypot(dx, dy) || 1, stand = p.size + 90;
      s.waypoint = { x: p.x + dx / d * stand, y: p.y + dy / d * stand };
    }
    const mag = hypot(tx, ty);
    if (mag > 1) { tx /= mag; ty /= mag; }
    const thrusting = mag > 0.05 && sh.fuel > 0;
    if (thrusting) {
      sh.vx += tx * SHIP.thrust * thrustMult(sh.craft.engine) * dt; sh.vy += ty * SHIP.thrust * thrustMult(sh.craft.engine) * dt;
      sh.fuel = max(0, sh.fuel - FUEL.thrustPerSecond * diff.fuelBurn * dt);
      if (hypot(sh.vx, sh.vy) > 12) sh.angle = atan2(sh.vy, sh.vx);
      s.trail.push({ x: sh.x - cos(sh.angle) * 16, y: sh.y - sin(sh.angle) * 16, life: 0.65, max: 0.65 });
      if (s.trail.length > 40) s.trail.shift();
      if (random() < 0.6) s.particles.push({ x: sh.x - cos(sh.angle) * 16, y: sh.y - sin(sh.angle) * 16, vx: -cos(sh.angle) * 60 + r(-20, 20), vy: -sin(sh.angle) * 60 + r(-20, 20), life: 0.35, max: 0.35, color: '#ffb347', size: 2.5 });
    }
    const drag = exp(-SHIP.drag * dt);
    sh.vx *= drag; sh.vy *= drag;
    const speed = hypot(sh.vx, sh.vy);
    const top = SHIP.maxSpeed * speedMult(sh.craft.engine);
    if (speed > top) { sh.vx = sh.vx / speed * top; sh.vy = sh.vy / speed * top; }
    sh.x += sh.vx * dt; sh.y += sh.vy * dt;
    if (sh.x < 40) { sh.x = 40; sh.vx = abs(sh.vx) * 0.6; }
    if (sh.x > WORLD.width - 40) { sh.x = WORLD.width - 40; sh.vx = -abs(sh.vx) * 0.6; }
    if (sh.y < 40) { sh.y = 40; sh.vy = abs(sh.vy) * 0.6; }
    if (sh.y > WORLD.height - 40) { sh.y = WORLD.height - 40; sh.vy = -abs(sh.vy) * 0.6; }
    sh.thrusting = thrusting;
    if (sh.invulnerable > 0) sh.invulnerable -= dt;
    if (!fuelWarned && sh.fuel <= FUEL.lowWarning) {
      fuelWarned = true;
      events |= EVENT_FUEL_LOW;
      log('Peringatan: bahan bakar menipis — cari Stasiun Surya.');
    }
    if (sh.fuel <= 0) return over('fuel', 'Bahan bakar habis — kapal terdampar di kehampaan.');
    // Sun heat.
    const sunD = hypot(sh.x - SUN.x, sh.y - SUN.y);
    if (sunD < SUN.radius + 50) {
      sh.hull -= SUN_HEAT * dt;
      if (random() < 0.1) burst(sh.x, sh.y, '#ff9f43', 2, 60);
      if (sh.hull <= 0) return over('sun', 'Kapal terbakar oleh korona Seruni.');
    }
    // Mining laser (Laser Berat: longer reach, faster fire).
    fireTimer -= dt;
    const laserRange = (sh.upgrades.laser ? LASER_RANGE * 1.5 : LASER_RANGE) * laserRangeMult(sh.craft.laser);
    const laserCooldown = (sh.upgrades.laser ? 0.10 : FIRE_COOLDOWN) * laserCooldownMult(sh.craft.laser);
    if (controls.firing && controls.fireAt && fireTimer <= 0 && sh.fuel > 0) {
      fireTimer = laserCooldown;
      const dx = controls.fireAt.x - sh.x, dy = controls.fireAt.y - sh.y, d = hypot(dx, dy) || 1;
      s.lasers.push({ x: sh.x + dx / d * 20, y: sh.y + dy / d * 20, vx: dx / d * LASER_SPEED, vy: dy / d * LASER_SPEED, life: laserRange / LASER_SPEED });
      events |= EVENT_FIRE;
    }
    for (let i = s.lasers.length - 1; i >= 0; i--) {
      const l = s.lasers[i], px = l.x, py = l.y;
      l.x += l.vx * dt; l.y += l.vy * dt; l.life -= dt;
      let dead = l.life <= 0;
      if (!dead) {
        for (let j = s.asteroids.length - 1; j >= 0; j--) {
          const a = s.asteroids[j];
          if (segHitsCircle(px, py, l.x, l.y, a.x, a.y, a.radius + 4)) {
            dead = true;
            burst(a.x, a.y, '#c9a37e', 14, 160);
            sparks(l.x, l.y, '#aefcff');
            if (a.hasOre) {
              for (let k = 0; k < 2; k++) s.pickups.push({ x: a.x + r(-14, 14), y: a.y + r(-14, 14), vx: r(-40, 40), vy: r(-40, 40), value: ASTEROID.oreValue, kind: 'ore' });
            } else if (random() < 0.3) {
              s.pickups.push({ x: a.x, y: a.y, vx: 0, vy: 0, value: 20, kind: 'fuel' });
            }
            s.asteroids.splice(j, 1);
            s.shake = max(s.shake, 0.22);
            events |= EVENT_BREAK;
            break;
          }
        }
      }
      if (!dead && s.system === 'seruni') {
        for (let j = s.drones.length - 1; j >= 0; j--) {
          const d = s.drones[j];
          if (segHitsCircle(px, py, l.x, l.y, d.x, d.y, 20)) {
            dead = true;
            d.hp -= 1;
            burst(d.x, d.y, '#ff6b6b', 10, 140);
            sparks(l.x, l.y, '#aefcff');
            if (d.hp <= 0) {
              burst(d.x, d.y, '#ff6b6b', 26, 240);
              s.shake = max(s.shake, 0.3);
              sh.ore += DRONES.oreReward;
              s.droneTimer = DRONES.respawn;
              s.drones.splice(j, 1);
              events |= EVENT_DRONE;
              log(`Drone bajak laut hancur! +${DRONES.oreReward} bijih dari reruntuhannya.`);
            }
            break;
          }
        }
      }
      if (!dead && s.bossDrones.length) {
        for (let j = s.bossDrones.length - 1; j >= 0; j--) {
          const d = s.bossDrones[j];
          if (segHitsCircle(px, py, l.x, l.y, d.x, d.y, 20)) {
            dead = true;
            d.hp -= 1;
            burst(d.x, d.y, '#ff6b6b', 10, 140);
            sparks(l.x, l.y, '#aefcff');
            if (d.hp <= 0) {
              burst(d.x, d.y, '#ff6b6b', 26, 240);
              s.shake = max(s.shake, 0.3);
              for (let k = 0; k < 2; k++) s.pickups.push({ x: d.x + r(-14, 14), y: d.y + r(-14, 14), vx: r(-40, 40), vy: r(-40, 40), value: ASTEROID.oreValue, kind: 'ore' });
              s.bossDrones.splice(j, 1);
              events |= EVENT_DRONE;
              log('Drone pengawal hancur! Bijih berjatuhan dari reruntuhannya.');
            }
            break;
          }
        }
      }
      if (!dead && s.boss) {
        const b = s.boss;
        if (segHitsCircle(px, py, l.x, l.y, b.x, b.y, BOSS.radius + 4)) {
          dead = true;
          const dmg = b.vulnerable ? BOSS.vulnerableMult : 1;
          b.hp -= dmg;
          sparks(l.x, l.y, '#ffd166', 10);
          burst(b.x, b.y, '#ffd166', 8, 120);
          if (b.hp <= 0) {
            burst(b.x, b.y, '#ffd166', 40, 320);
            burst(b.x, b.y, '#c084fc', 26, 240);
            s.shake = max(s.shake, 0.5);
            s.bossDefeated = true;
            s.boss = null;
            s.bossShots = [];
            s.bossDrones = [];
            events |= EVENT_BOSS_DEFEAT;
            log(`👑 PENJAGA RELIK DIKALAHKAN! Cincin Kala menyerahkan rahasia terakhirnya. +${BOSS.award} skor.`);
          }
        }
      }
      if (dead) s.lasers.splice(i, 1);
    }
    // Asteroid collisions.
    if (sh.invulnerable <= 0) {
      for (const a of s.asteroids) {
        const d = hypot(sh.x - a.x, sh.y - a.y);
        if (d < a.radius + SHIP.radius - 2) {
          sh.hull -= HULL_HIT;
          sh.invulnerable = INVULNERABLE;
          s.shake = 0.6;
          const nx = (sh.x - a.x) / (d || 1), ny = (sh.y - a.y) / (d || 1);
          sh.vx = nx * 260; sh.vy = ny * 260;
          burst(sh.x, sh.y, '#ff6b6b', 16, 200);
          events |= EVENT_HIT;
          log('Tabrakan asteroid! Lambung rusak.');
          if (sh.hull <= 0) { burst(sh.x, sh.y, '#ff6b6b', 40, 300); return over('hull', 'Lambung hancur — kapal karam.'); }
          break;
        } else if (d < a.radius + SHIP.radius + 26 && speed > 200 && !a.grazed) {
          a.grazed = true;
          s.bonus += 5;
          sparks(sh.x, sh.y, '#aefcff', 4);
          s.shake = max(s.shake, 0.12);
          log('Nyaris tabrakan! +5 skor.');
        }
      }
    }
    // Drifting ore motes: the void always holds something ahead to grab.
    s.moteTimer -= dt;
    if (s.moteTimer <= 0 && s.pickups.length < 12) {
      s.moteTimer = 4;
      const a = r(0, TAU), d = r(240, 420);
      s.pickups.push({ x: sh.x + cos(a) * d, y: sh.y + sin(a) * d, vx: 0, vy: 0, value: 2, kind: 'ore' });
    }
    // Pickups.
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const p = s.pickups[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98;
      const d = hypot(sh.x - p.x, sh.y - p.y);
      if (d < ORE_PICKUP.magnet) { p.vx += (sh.x - p.x) / (d || 1) * 300 * dt; p.vy += (sh.y - p.y) / (d || 1) * 300 * dt; }
      if (d < ORE_PICKUP.collect) {
        if (p.kind === 'ore') { sh.ore += p.value; log(`+${p.value} bijih bijih.`); }
        else { sh.fuel = min(sh.fuelMax, sh.fuel + p.value); fuelWarned = sh.fuel <= FUEL.lowWarning; log(`+${p.value} bahan bakar dari tangki hanyut.`); }
        events |= EVENT_PICKUP;
        sparks(p.x, p.y, '#ffc857', 5);
        s.pickups.splice(i, 1);
      }
    }
    // Docking / refuel at the solar station, and the workshop (keys 1-4).
    const stD = hypot(sh.x - s.station.x, sh.y - s.station.y);
    s.docked = s.system === 'seruni' && stD < SHIP.dockRange;
    if (s.docked) {
      if (!docked) { docked = true; events |= EVENT_DOCK; log('Merapat ke Stasiun Surya — pengisian bahan bakar. Bengkel buka: tekan 1-4 untuk upgrade.'); }
      sh.fuel = min(sh.fuelMax, sh.fuel + 25 * dt);
      if (sh.fuel > FUEL.lowWarning) fuelWarned = false;
      if (controls.buy) {
        const up = UPGRADES.find((u) => u.key === controls.buy);
        if (up && !sh.upgrades[up.id] && sh.ore >= up.cost) {
          sh.ore -= up.cost;
          sh.upgrades[up.id] = true;
          if (up.id === 'tank') { sh.fuelMax += 50; sh.fuel = min(sh.fuelMax, sh.fuel + 50); }
          if (up.id === 'shield') { sh.hullMax += 50; sh.hull = min(sh.hullMax, sh.hull + 50); }
          events |= EVENT_BUY;
          burst(s.station.x, s.station.y, '#ffc857', 18, 160);
          log(`Upgrade terpasang: ${up.name} — ${up.desc}.`);
        }
      }
    } else docked = false;
    // Salvage crafting: forge ore into leveled upgrades (panel U, keys 5-7).
    // The station workshop (keys 1-4) above is untouched.
    if (s.craftOpen && controls.buy) {
      const t = CRAFT_TRACKS.find((x) => x.key === controls.buy);
      if (t) { const lvl = forge(sh, t); if (lvl > 0) { events |= EVENT_BUY; burst(sh.x, sh.y, '#ffc857', 18, 160); log(`Ditempa: ${t.name} Mk ${lvl} — ${t.desc}.`); } }
    }
    // The golden comet: a rare bonus crossing the system.
    if (!s.comet) {
      s.cometTimer -= dt;
      if (s.cometTimer <= 0) {
        const a = r(0, TAU), fromLeft = random() < 0.5;
        s.comet = { x: fromLeft ? 80 : WORLD.width - 80, y: SUN.y + sin(a) * 700, vx: (fromLeft ? 1 : -1) * COMET.speed, vy: cos(a) * 90 };
        log('☄ Komet Emas melintas! Terbang menembusnya untuk bonus data dan bijih.');
      }
    } else {
      const c = s.comet;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (random() < 0.5) s.particles.push({ x: c.x - sign(c.vx) * 14, y: c.y + r(-8, 8), vx: -c.vx * 0.1, vy: r(-10, 10), life: 0.7, max: 0.7, color: '#ffd97a', size: 2.5 });
      const cd = hypot(sh.x - c.x, sh.y - c.y);
      if (cd < COMET.collectRadius) {
        const dataReward = round(COMET.rewardData * diff.cometMult), oreReward = round(COMET.rewardOre * diff.cometMult);
        sh.data += dataReward; sh.ore += oreReward;
        s.shake = max(s.shake, 0.25);
        burst(c.x, c.y, '#ffd97a', 26, 220);
        events |= EVENT_COMET;
        unlockCodex('comet');
        log(`Komet Emas ditangkap! +${dataReward} data, +${oreReward} bijih.`);
        s.comet = null;
        s.cometTimer = COMET.interval;
      } else if (c.x < -120 || c.x > WORLD.width + 120 || c.y < -120 || c.y > WORLD.height + 120) {
        s.comet = null;
        s.cometTimer = COMET.interval;
      }
    }
    // Side-mission anomalies: one at a time, rotating kinds, with chained arcs.
    function resolveAnomaly() {
      const an = s.anomaly;
      const stepDef = an.chain ? CHAIN_ARCS[an.chainArc].steps[an.chainStep] : null;
      if (an.kind === 'signal') {
        const gain = stepDef ? stepDef.data : ANOMALY.rewardSignalData;
        sh.data += gain;
        log(`Sinyal terurai! +${gain} data — peta bintang kuno.`);
      } else if (an.kind === 'debris') {
        const gain = stepDef ? stepDef.ore : ANOMALY.rewardDebrisOre;
        sh.ore += gain;
        log(`Puing Kuno diambil! +${gain} bijih — relik peradaban lama.`);
      } else {
        const gain = stepDef ? stepDef.data : ANOMALY.rewardStormData;
        sh.data += gain;
        sh.hull = max(1, sh.hull - ANOMALY.stormHullCost);
        log(`Badai ditunggangi! +${gain} data, lambung -${ANOMALY.stormHullCost}.`);
      }
      burst(an.x, an.y, '#c084fc', 24, 200);
      s.shake = max(s.shake, 0.2);
      events |= EVENT_ANOMALY;
      if (an.chain) {
        s.chainStep += 1;
        if (s.chainStep >= 3) {
          const arc = CHAIN_ARCS[an.chainArc];
          sh.data += arc.finalBonus.data;
          sh.ore += arc.finalBonus.ore;
          s.chainActive = false; s.chainStep = 0; s.chainArc += 1; s.chainArcsDone += 1;
          burst(an.x, an.y, '#ffd97a', 30, 260);
          log(arc.finalText);
        } else {
          log(`Rantai ${CHAIN_ARCS[an.chainArc].name} berlanjut — langkah ${s.chainStep + 1}/3 segera muncul.`);
        }
      } else {
        s.anomaliesResolved += 1;
      }
      s.anomaly = null;
      s.anomalyScanning = false;
      s.anomalyTimer = s.anomalyInterval;
    }
    function spawnAnomaly() {
      let def, chain = false, chainArc = 0, chainStep = 0;
      if (s.chainActive) {
        const arc = CHAIN_ARCS[s.chainArc % CHAIN_ARCS.length];
        def = arc.steps[s.chainStep];
        chain = true; chainArc = s.chainArc % CHAIN_ARCS.length; chainStep = s.chainStep;
      } else if (s.anomaliesResolved > 0 && s.anomaliesResolved % 3 === 2) {
        const arc = CHAIN_ARCS[s.chainArc % CHAIN_ARCS.length];
        s.chainActive = true; s.chainStep = 0;
        def = arc.steps[0];
        chain = true; chainArc = s.chainArc % CHAIN_ARCS.length;
        log(`⛓ Rantai dimulai: ${arc.name} — tiga langkah berurutan, hadiah makin besar!`);
      } else {
        def = ANOMALY_KINDS[s.anomalyKind % ANOMALY_KINDS.length];
        s.anomalyKind += 1;
      }
      let ax = SUN.x, ay = SUN.y;
      for (let tries = 0; tries < 6; tries++) {
        const a = r(0, TAU), rr = r(450, 1100);
        ax = SUN.x + cos(a) * rr;
        ay = SUN.y + sin(a) * rr;
        ax = max(120, min(WORLD.width - 120, ax));
        ay = max(120, min(WORLD.height - 120, ay));
        if (hypot(ax - sh.x, ay - sh.y) > 350) break;
      }
      s.anomaly = { kind: def.kind, name: def.name, hint: def.hint, x: ax, y: ay, age: 0, progress: 0, chain, chainArc, chainStep };
      s.anomalyScanning = false;
      log(`◈ Anomali terdeteksi: ${def.name} — ${def.hint}.`);
    }
    if (!s.anomaly) {
      s.anomalyTimer -= dt;
      if (s.anomalyTimer <= 0) spawnAnomaly();
    } else {
      const an = s.anomaly;
      an.age += dt;
      if (an.age >= ANOMALY.lifetime) {
        if (an.chain) { s.chainActive = false; s.chainStep = 0; log(`Rantai ${CHAIN_ARCS[an.chainArc].name} terputus — langkahnya memudar.`); }
        else log(`Anomali ${an.name} memudar sebelum sempat diselesaikan.`);
        s.anomaly = null;
        s.anomalyScanning = false;
        s.anomalyTimer = s.anomalyInterval;
      } else if (an.kind === 'signal') {
        const d = hypot(sh.x - an.x, sh.y - an.y), spd = hypot(sh.vx, sh.vy);
        if (s.anomalyScanning) {
          if (d > ANOMALY.scanRange + 30) s.anomalyScanning = false;
          else if (spd > SHIP.scanMaxSpeed) an.progress = max(0, an.progress - dt / ANOMALY.scanTime * 0.5);
          else {
            an.progress += dt / ANOMALY.scanTime;
            if (random() < 0.3) s.particles.push({ x: an.x + r(-30, 30), y: an.y + r(-30, 30), vx: 0, vy: -14, life: 0.6, max: 0.6, color: '#c084fc', size: 2 });
            if (an.progress >= 1) resolveAnomaly();
          }
        }
      } else {
        const d = hypot(sh.x - an.x, sh.y - an.y), radius = an.kind === 'debris' ? ANOMALY.debrisRadius : ANOMALY.stormRadius;
        if (d < radius) resolveAnomaly();
      }
    }
    // The warp gate: fly into it to cross between Seruni and Kala.
    const gateD = hypot(sh.x - s.gate.x, sh.y - s.gate.y);
    if (gateD < GATE.radius) {
      const toKala = s.system === 'seruni';
      s.system = toKala ? 'kala' : 'seruni';
      s.systemName = toKala ? 'KALA' : 'SERUNI';
      s.sunColor = toKala ? '#ff8a5c' : '#ffc857';
      const swap = s.planets;
      s.planets = s.planetsOther;
      s.planetsOther = swap;
      s.anomaly = null;
      s.anomalyScanning = false;
      s.scanning = -1;
      s.targetPlanet = -1;
      s.waypoint = null;
      sh.x = SUN.x + 420; sh.y = SUN.y - 260; sh.vx = 0; sh.vy = 0;
      s.camera.x = sh.x - 490; s.camera.y = sh.y - 240;
      burst(s.gate.x, s.gate.y, '#57d6ff', 30, 260);
      s.shake = max(s.shake, 0.3);
      s.warpFlash = 0.7;
      events |= EVENT_WARP;
      unlockCodex('gate');
      log(toKala ? '✦ GERBANG WARP — memasuki Sistem Kala! Tiga dunia baru menanti dipetakan.' : '✦ GERBANG WARP — kembali ke Sistem Seruni.');
    }
    // Gravity vortex (Kala only): pulls the ship; crossing its rim slingshots
    // the ship tangentially and grants bonus data.
    if (s.system === 'kala' && s.vortex) {
      const v = s.vortex, dx = v.x - sh.x, dy = v.y - sh.y, vd = hypot(dx, dy) || 1;
      if (vd < VORTEX.pullRange && vd > v.radius * 0.4) {
        const pull = VORTEX.pull * (1 - vd / VORTEX.pullRange);
        sh.vx += dx / vd * pull * dt; sh.vy += dy / vd * pull * dt;
      }
      if (vd < v.radius + 30) {
        if (v.armed) {
          v.armed = false;
          sh.vx += -dy / vd * VORTEX.boost; sh.vy += dx / vd * VORTEX.boost;
          sh.data += VORTEX.data;
          burst(v.x, v.y, '#7df9ff', 20, 200);
          events |= EVENT_VORTEX;
          log(`Pusaran Gravitasi! Slingshot +${VORTEX.data} data.`);
        }
      } else if (vd > VORTEX.pullRange) v.armed = true;
    }
    // Pirate drones: they hunt near Bima and Mahesa, and only in Seruni.
    if (s.system === 'seruni') {
      for (let i = s.drones.length - 1; i >= 0; i--) {
        const d = s.drones[i];
        if (d.cooldown > 0) d.cooldown -= dt;
        const home = s.planets[d.home], dShip = hypot(sh.x - d.x, sh.y - d.y);
        if (dShip < DRONES.aggroRange) {
          if (!d.aggro) {
            d.aggro = true;
            if (!d.warned) { d.warned = true; log('⚠ Drone bajak laut mendekat — larilah, atau hancurkan dengan laser!'); }
          }
          const ux = (sh.x - d.x) / (dShip || 1), uy = (sh.y - d.y) / (dShip || 1);
          d.vx = ux * DRONES.speed; d.vy = uy * DRONES.speed;
          d.x += d.vx * dt; d.y += d.vy * dt;
          if (dShip < DRONES.hitRange && d.cooldown <= 0 && sh.invulnerable <= 0) {
            d.cooldown = DRONES.cooldown;
            sh.hull -= DRONES.damage;
            sh.invulnerable = 0.8;
            s.shake = max(s.shake, 0.4);
            burst(sh.x, sh.y, '#ff6b6b', 12, 180);
            events |= EVENT_DRONE_HIT;
            log(`Drone bajak laut menembak! Lambung -${DRONES.damage}.`);
            if (sh.hull <= 0) { burst(sh.x, sh.y, '#ff6b6b', 40, 300); return over('drone', 'Kapal ditembak jatuh oleh bajak laut.'); }
          }
        } else {
          d.aggro = false;
          d.orbit += dt * 0.25;
          const tx = home.x + cos(d.orbit) * 150, ty = home.y + sin(d.orbit) * 150, dx = tx - d.x, dy = ty - d.y, dd = hypot(dx, dy) || 1;
          d.vx = dx / dd * 50; d.vy = dy / dd * 50;
          d.x += d.vx * dt; d.y += d.vy * dt;
        }
      }
      if (s.drones.length < DRONES.count) {
        s.droneTimer -= dt;
        if (s.droneTimer <= 0) {
          spawnDrone(DRONES.homePlanets[s.drones.length % DRONES.homePlanets.length]);
          s.droneTimer = DRONES.respawn;
        }
      }
    }
    // The final boss: the Relic Guardian wakes when the ship nears Tara.
    if (s.system === 'kala') {
      const tara = s.planets[2];
      if (tara && !tara.discovered && !s.bossDefeated && !s.boss) {
        const dTara = hypot(sh.x - tara.x, sh.y - tara.y);
        if (dTara < BOSS.awakenRange) {
          s.boss = { x: tara.x + BOSS.orbit, y: tara.y, angle: 0, hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5, telegraph: 0, aimX: 0, aimY: 0, vulnerable: false };
          spawnBossDrones();
          events |= EVENT_BOSS;
          unlockCodex('guardian');
          log('👑 PENJAGA RELIK terbangun! Ia menjaga cincin Tara — kalahkan dengan laser!');
        }
      }
      const b = s.boss;
      if (b) {
        const phase = b.hp > BOSS.phase2Hp ? 1 : b.hp > BOSS.phase3Hp ? 2 : 3;
        if (phase !== b.phase) {
          b.phase = phase;
          burst(b.x, b.y, '#ffd166', 24, 220);
          log(phase === 2 ? 'Penjaga Relik mengamuk — fase 2! Waspadai tembakan terarahnya.' : 'Penjaga Relik mengamuk — fase terakhir! Serangannya makin cepat.');
        }
        if (b.mode === 'telegraph') {
          b.telegraph -= dt;
          b.vulnerable = true;
          if (b.telegraph <= 0) {
            b.vulnerable = false;
            b.mode = 'orbit';
            b.timer = phase === 3 ? BOSS.aimInterval * 0.7 : BOSS.aimInterval;
            const base = atan2(b.aimY - b.y, b.aimX - b.x);
            if (phase === 1 || phase === 3) {
              for (const off of [-0.35, 0, 0.35]) s.bossShots.push({ x: b.x, y: b.y, vx: cos(base + off) * BOSS.burstSpeed, vy: sin(base + off) * BOSS.burstSpeed, life: 6 });
            }
            if (phase >= 2) {
              const dx = b.aimX - b.x, dy = b.aimY - b.y, d = hypot(dx, dy) || 1;
              s.bossShots.push({ x: b.x, y: b.y, vx: dx / d * BOSS.aimSpeed, vy: dy / d * BOSS.aimSpeed, life: 6 });
            }
          }
        } else {
          b.angle += BOSS.speed * dt * (phase === 3 ? 1.6 : 1);
          b.x = tara.x + cos(b.angle) * BOSS.orbit;
          b.y = tara.y + sin(b.angle) * BOSS.orbit;
          b.timer -= dt;
          if (b.timer <= 0) { b.mode = 'telegraph'; b.telegraph = BOSS.aimTelegraph; b.aimX = sh.x; b.aimY = sh.y; }
        }
      }
      // The Guardian's escorts orbit it and shoot at close range (same shot as
      // the pirate drones: -6 hull, 1.5 s cooldown). They never respawn.
      if (b) {
        for (let i = s.bossDrones.length - 1; i >= 0; i--) {
          const d = s.bossDrones[i];
          d.angle += BOSS_DRONES.speed * dt;
          d.x = b.x + cos(d.angle) * BOSS_DRONES.orbit;
          d.y = b.y + sin(d.angle) * BOSS_DRONES.orbit;
          if (d.cooldown > 0) d.cooldown -= dt;
          const dd = hypot(sh.x - d.x, sh.y - d.y);
          if (dd < DRONES.hitRange && d.cooldown <= 0 && sh.invulnerable <= 0) {
            d.cooldown = DRONES.cooldown;
            sh.hull -= DRONES.damage;
            sh.invulnerable = 0.8;
            s.shake = max(s.shake, 0.4);
            burst(sh.x, sh.y, '#ff6b6b', 12, 180);
            events |= EVENT_DRONE_HIT;
            log(`Drone pengawal menembak! Lambung -${DRONES.damage}.`);
            if (sh.hull <= 0) { burst(sh.x, sh.y, '#ff6b6b', 40, 300); return over('boss', 'Kapal dihancurkan oleh Penjaga Relik.'); }
          }
        }
      }
      for (let i = s.bossShots.length - 1; i >= 0; i--) {
        const bs = s.bossShots[i];
        bs.x += bs.vx * dt; bs.y += bs.vy * dt; bs.life -= dt;
        let dead = bs.life <= 0 || bs.x < 0 || bs.x > WORLD.width || bs.y < 0 || bs.y > WORLD.height;
        if (!dead && sh.invulnerable <= 0) {
          const d = hypot(sh.x - bs.x, sh.y - bs.y);
          if (d < SHIP.radius + 6) {
            dead = true;
            sh.hull -= BOSS.damage;
            sh.invulnerable = 0.8;
            s.shake = max(s.shake, 0.4);
            burst(sh.x, sh.y, '#ff6b6b', 12, 180);
            events |= EVENT_BOSS_HIT;
            log(`Penjaga Relik menembak! Lambung -${BOSS.damage}.`);
            if (sh.hull <= 0) { burst(sh.x, sh.y, '#ff6b6b', 40, 300); return over('boss', 'Kapal dihancurkan oleh Penjaga Relik.'); }
          }
        }
        if (dead) s.bossShots.splice(i, 1);
      }
    }
    // Scanning planets.
    if (controls.scan) {
      let best = -1, bestD = Infinity;
      s.planets.forEach((p, i) => {
        if (p.discovered) return;
        const d = hypot(sh.x - p.x, sh.y - p.y) - p.size;
        if (d < SHIP.scanRange && d < bestD) { best = i; bestD = d; }
      });
      if (best >= 0) { s.scanning = best; s.targetPlanet = best; s.waypoint = null; }
      else if (s.anomaly && s.anomaly.kind === 'signal') {
        const an = s.anomaly, d = hypot(sh.x - an.x, sh.y - an.y);
        if (d < ANOMALY.scanRange) s.anomalyScanning = true;
      }
    }
    if (s.scanning >= 0) {
      const p = s.planets[s.scanning], d = hypot(sh.x - p.x, sh.y - p.y) - p.size, spd = hypot(sh.vx, sh.vy);
      if (d > SHIP.scanRange + 40 || p.discovered) {
        s.scanning = -1;
      } else if (spd > SHIP.scanMaxSpeed) {
        p.scanProgress = max(0, p.scanProgress - dt / SHIP.scanTime * 0.5);
      } else {
        sh.vx *= exp(-1.2 * dt); sh.vy *= exp(-1.2 * dt);
        const scanTime = SHIP.scanTime / (sh.upgrades.scanner ? 2 : 1);
        if (p.name === 'Tara' && !s.bossDefeated) {
          if (!s.bossHintShown) { s.bossHintShown = true; log('Penjaga Relik menghalangi pemindaian Tara — kalahkan dulu dengan laser!'); }
        } else {
          p.scanProgress += dt / scanTime;
        }
        if (random() < 0.25) s.particles.push({ x: p.x + r(-p.size, p.size), y: p.y + r(-p.size, p.size), vx: 0, vy: -14, life: 0.6, max: 0.6, color: '#57d6ff', size: 2 });
        if (p.scanProgress >= 1) {
          p.discovered = true;
          p.scanProgress = 0;
          s.scanning = -1;
          sh.data += 10;
          sh.fuel = max(0, sh.fuel - FUEL.scanCost);
          s.shake = max(s.shake, 0.15);
          events |= EVENT_SCAN;
          log(`Dunia ${p.name} terpetakan! ${p.resource} — ${p.note}`);
          unlockCodex(p.name.toLowerCase());
          if (s.seruniTime === null) {
            const seruni = s.system === 'seruni' ? s.planets : s.planetsOther;
            if (seruni.every((q) => q.discovered)) s.seruniTime = s.time;
          }
          if (s.planets.every((q) => q.discovered) && s.planetsOther.every((q) => q.discovered)) {
            s.won = true;
            s.score = score();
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

  function segHitsCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : (cx - x1) * dx + (cy - y1) * dy;
    t = len2 === 0 ? 0 : t / len2;
    t = max(0, min(1, t));
    const nx = x1 + t * dx, ny = y1 + t * dy;
    return hypot(cx - nx, cy - ny) < r;
  }

  function updateParticles(dt) {
    if (s.shake > 0) s.shake = max(0, s.shake - dt * 1.6);
    if (s.warpFlash > 0) s.warpFlash = max(0, s.warpFlash - dt);
    for (let i = s.trail.length - 1; i >= 0; i--) { const t = s.trail[i]; t.life -= dt; if (t.life <= 0) s.trail.splice(i, 1); }
    for (let i = s.particles.length - 1; i >= 0; i--) { const p = s.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) s.particles.splice(i, 1); }
  }

  function updateCamera(dt, attract) {
    const cx = attract ? s.ship.x - 800 : s.ship.x - 490;
    const cy = attract ? s.ship.y - 70 : s.ship.y - 240;
    const k = attract ? 0.2 : 1 - exp(-6 * dt);
    s.camera.x += (cx - s.camera.x) * k;
    s.camera.y += (cy - s.camera.y) * k;
    s.camera.x = max(-140, min(WORLD.width - 1140, s.camera.x));
    s.camera.y = max(-140, min(WORLD.height - 340, s.camera.y));
  }

  reset();
  return {
    state: s,
    reset,
    step,
    log,
    discovered() {
      return s.planets.filter((p) => p.discovered).length + s.planetsOther.filter((p) => p.discovered).length;
    },
    totalPlanets: TOTAL_PLANETS,
    score,
    setDifficulty(id) {
      if (DIFFICULTY[id]) { diff = DIFFICULTY[id]; s.difficulty = diff.id; s.anomalyInterval = diff.anomalyInterval; }
    },
    setSpeedrun(v) {
      speedrun = v === true;
      s.speedrun = speedrun;
    },
    speedrunResult() {
      if (!s.speedrun) return null;
      return { time: floor(s.time), seruniTime: s.seruniTime === null ? null : floor(s.seruniTime), parSeruni: SPEEDRUN.parSeruni, parTotal: SPEEDRUN.parTotal, under: s.time <= SPEEDRUN.parTotal, delta: floor(s.time) - SPEEDRUN.parTotal };
    },
    serialize() {
      const seruni = s.system === 'seruni' ? s.planets : s.planetsOther;
      const kala = s.system === 'seruni' ? s.planetsOther : s.planets;
      return {
        v: 1, difficulty: s.difficulty, system: s.system, time: floor(s.time), bonus: s.bonus,
        ship: { x: s.ship.x, y: s.ship.y, vx: s.ship.vx, vy: s.ship.vy, fuel: s.ship.fuel, hull: s.ship.hull, ore: s.ship.ore, data: s.ship.data, fuelMax: s.ship.fuelMax, hullMax: s.ship.hullMax, upgrades: { ...s.ship.upgrades }, craft: { ...s.ship.craft } },
        seruni: seruni.map((p) => p.discovered),
        kala: kala.map((p) => p.discovered),
        anomaliesResolved: s.anomaliesResolved, chainArcsDone: s.chainArcsDone, bossDefeated: s.bossDefeated, codex: { ...s.codex }, speedrun: s.speedrun, seruniTime: s.seruniTime,
      };
    },
    loadSave(save) {
      if (!save || save.v !== 1 || !Array.isArray(save.seruni) || !Array.isArray(save.kala) || !save.ship || typeof save.time !== 'number') return false;
      diff = DIFFICULTY[save.difficulty] ?? DIFFICULTY.normal;
      s.difficulty = diff.id;
      s.anomalyInterval = diff.anomalyInterval;
      reset();
      s.system = save.system === 'kala' ? 'kala' : 'seruni';
      s.systemName = s.system === 'kala' ? 'KALA' : 'SERUNI';
      s.sunColor = s.system === 'kala' ? '#ff8a5c' : '#ffc857';
      if (s.system === 'kala') {
        const swap = s.planets;
        s.planets = s.planetsOther;
        s.planetsOther = swap;
      }
      const seruni = s.system === 'seruni' ? s.planets : s.planetsOther;
      const kala = s.system === 'seruni' ? s.planetsOther : s.planets;
      seruni.forEach((p, i) => { p.discovered = !!save.seruni[i]; });
      kala.forEach((p, i) => { p.discovered = !!save.kala[i]; });
      const sv = save.ship;
      s.ship.x = sv.x; s.ship.y = sv.y; s.ship.vx = sv.vx ?? 0; s.ship.vy = sv.vy ?? 0;
      s.ship.fuel = min(sv.fuelMax ?? 100, sv.fuel);
      s.ship.hull = min(sv.hullMax ?? 100, sv.hull);
      s.ship.ore = sv.ore; s.ship.data = sv.data;
      s.ship.fuelMax = sv.fuelMax ?? 100;
      s.ship.hullMax = sv.hullMax ?? 100;
      s.ship.upgrades = { tank: false, shield: false, laser: false, scanner: false, ...sv.upgrades };
      s.ship.craft = { engine: 0, laser: 0, hull: 0, ...sv.craft };
      s.time = save.time;
      s.bonus = save.bonus ?? 0;
      s.anomaliesResolved = save.anomaliesResolved ?? 0;
      s.chainArcsDone = save.chainArcsDone ?? 0;
      s.bossDefeated = save.bossDefeated === true;
      s.codex = (save.codex && typeof save.codex === 'object') ? { ...save.codex } : {};
      speedrun = save.speedrun === true;
      s.speedrun = speedrun;
      s.seruniTime = typeof save.seruniTime === 'number' ? save.seruniTime : null;
      if (kala[2] && kala[2].discovered) s.bossDefeated = true;
      s.camera.x = s.ship.x - 490;
      s.camera.y = s.ship.y - 240;
      log(`Perjalanan dilanjutkan — ${this.discovered()}/${TOTAL_PLANETS} dunia sudah terpetakan.`);
      return true;
    },
  };
}
