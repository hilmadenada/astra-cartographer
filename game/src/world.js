import { ANOMALY, ANOMALY_KINDS, ASTEROID, ASTORM, BOSS, BOSS_DRONES, CARGO, CHAIN_ARCS, CODEX, COMET, DEPOT, DIFFICULTY, DRONES, FLARE, FUEL, GATE, GHOST, HULL_HIT, INVULNERABLE, KALA_PLANETS, MINE, MINER, OLD_STATION, ORE_PICKUP, PLANETS, RELAY, RUSH2, SCORE, SHIP, SPEEDRUN, STATION, SUN, TOTAL_PLANETS, UPGRADES, VIEW, VORTEX, WORLD, START, flarePhase } from './config.js';
import { createRandom, range } from './random.js';
import { CRAFT_TRACKS, forge, laserCooldownMult, laserRangeMult, speedMult, thrustMult } from './upgrades.js';
const { cos, sin, hypot, max, min, floor, exp, atan2, round, abs, sign } = Math;
const TAU = Math.PI * 2;
export const EVENT_SCAN = 1, EVENT_HIT = 2, EVENT_PICKUP = 4, EVENT_OVER = 8, EVENT_WIN = 16, EVENT_FUEL_LOW = 32, EVENT_DOCK = 64, EVENT_FIRE = 128, EVENT_BREAK = 256, EVENT_BUY = 512, EVENT_COMET = 1024, EVENT_ANOMALY = 2048, EVENT_WARP = 4096, EVENT_DRONE = 8192, EVENT_DRONE_HIT = 16384, EVENT_BOSS = 32768, EVENT_BOSS_HIT = 65536, EVENT_BOSS_DEFEAT = 131072, EVENT_VORTEX = 262144, EVENT_SALVAGE = 524288, EVENT_SHIELD = 1048576, EVENT_STORM = 2097152, EVENT_GHOST = 4194304, EVENT_CARGO = 8388608, EVENT_RELAY = 16777216, EVENT_FRAG = 33554432, EVENT_MINE = 67108864, EVENT_MINER = 134217728, EVENT_DEPOT = 268435456;
const LASER_SPEED = 900, LASER_RANGE = 520, FIRE_COOLDOWN = 0.18, SUN_HEAT = 5;
function tf(kind, seed) {
 const rnd = createRandom(seed), R = (a, b) => a + rnd() * (b - a);
 const dt = (n, a, b) => { const o = []; for (let i = 0; i < n; i++) { const r = R(a, b), g = R(0, TAU), d = R(0, max(0, 0.92 - r)); o.push([cos(g) * d, sin(g) * d, r]); } return o; };
 if (kind === 'lava') { const c = []; for (let k = 0; k < 3; k++) { let x = R(-0.7, 0.1), y = R(-0.6, 0.3); const l = []; for (let j = 0; j < 5; j++) { l.push([x, y]); x = max(-0.75, min(0.75, x + R(0.18, 0.42))); y = max(-0.75, min(0.75, y + R(-0.28, 0.28))); } c.push(l); } return { cracks: c, dark: dt(2, 0.2, 0.35) }; }
 if (kind === 'gas' || kind === 'dust') { const b = []; for (let i = 0; i < (kind === 'gas' ? 5 : 4); i++) b.push([R(-0.8, 0.8), R(0.1, 0.24), R(0.14, 0.34), rnd() < 0.5 ? 0 : 1]); if (kind === 'gas') return { bands: b, storm: [R(-0.4, 0.4), R(-0.3, 0.4), R(0.30, 0.44), R(0.17, 0.3)] }; return { bands: b, dark: dt(2, 0.18, 0.3) }; }
 if (kind === 'ocean') return { vortex: [R(-0.25, 0.25), R(-0.25, 0.25), R(0, TAU)], dots: dt(6, 0.04, 0.09) };
 if (kind === 'ice') return { craters: dt(7, 0.07, 0.22) };
 if (kind === 'relic') return { craters: dt(4, 0.08, 0.2), rings: [R(0.3, 0.4), R(0.6, 0.7), R(0.85, 0.95)] };
 if (kind === 'spore') { const a = []; for (let c = 0; c < 3; c++) { const x = R(-0.55, 0.55), y = R(-0.55, 0.55); for (let k = 0, n = 4 + floor(rnd() * 2); k < n; k++) a.push([x + R(-0.14, 0.14), y + R(-0.14, 0.14), R(0.05, 0.11)]); } return { dots: a }; }
 return { dark: dt(2, 0.2, 0.3) };
}
export function createWorld(rn, opts = {}) {
 const s = {};
 let fT = 0, fW = false, dk = false;
 let df = DIFFICULTY[opts.difficulty] ?? DIFFICULTY.normal;
 let sr = opts.speedrun === true;
 let ru = false;
 const r = (a, b) => range(rn, a, b);
 function reset() {
  fT = 0; fW = false; dk = false;
  s.time = 0; s.over = false; s.won = false; s.cause = ''; s.score = 0; s.bonus = 0; s.flareWarned = false;
  s.difficulty = df.id; s.anomalyInterval = df.anomalyInterval; s.speedrun = sr; s.rush = ru;
  s.seruniTime = null;
  s.system = 'seruni'; s.systemName = 'SERUNI'; s.sunColor = '#ffc857';
  s.sunTex = tf('gas', 0x5a11);
  s.gate = { ...GATE };
  s.warpFlash = 0;
  s.trail = []; s.bossShots = []; s.boss = null; s.bossDefeated = false; s.bossHintShown = false; s.rushKills = 0;
  s.vortex = { ...VORTEX, armed: true }; s.bossDrones = [];
  s.storm = { ...ASTORM, rocks: [], ores: [] };
  const srn = createRandom(0xA570);
  for (let i = 0; i < ASTORM.rocks; i += 1) s.storm.rocks.push({ a: srn() * TAU, r: 26 + srn() * (ASTORM.radius - 46), w: 0.08 + srn() * 0.14, size: 9 + srn() * 13, rot: srn() * TAU, spin: (srn() - 0.5) * 0.5, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] });
  for (let i = 0; i < ASTORM.ores; i += 1) s.storm.ores.push({ a: srn() * TAU, r: 30 + srn() * 40, taken: false });
  s.oldStation = { ...OLD_STATION, salvaged: false, progress: 0, hinted: false };
  s.ghost = { ...GHOST, looted: false, progress: 0, hinted: false };
  s.cargo = { ...CARGO, looted: false, progress: 0, hinted: false };
  s.relay = { ...RELAY, looted: false, progress: 0, hinted: false };
  s.miner = { ...MINER, looted: false, progress: 0, hinted: false };
  s.depot = { ...DEPOT, looted: false, hinted: false };
  s.mines = MINE.offsets.map((o, i) => ({ x: MINE.x + o[0], y: MINE.y + o[1], hp: 1, i }));
  s.minesHit = 0;
  s.codex = {};
  s.ship = { x: SUN.x + 420, y: SUN.y - 260, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: START.fuel, hull: df.hullMax, ore: START.ore, data: START.data, fuelMax: 100, hullMax: df.hullMax, upgrades: { tank: false, shield: false, laser: false, scanner: false }, craft: { engine: 0, laser: 0, hull: 0 }, invulnerable: 0, relicShield: false, thrusting: false };
  s.shake = 0; s.docked = false; s.craftOpen = false; s.comet = null; s.cometTimer = 40; s.comet2 = null; s.cometTimer2 = 0; s.comet2Plan = null; s.moteTimer = 5;
  s.anomaly = null; s.anomalyTimer = ANOMALY.firstAt; s.anomalyKind = 0; s.anomalyScanning = false;
  s.planets = PLANETS.map((p, i) => ({ ...p, discovered: false, scanProgress: 0, x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit, tex: tf(p.kind, 0x51f7 + i * 7919) }));
  s.planetsKala = KALA_PLANETS.map((p, i) => ({ ...p, discovered: false, scanProgress: 0, x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit, tex: tf(p.kind, 0x9e37 + i * 7919) }));
  s.planetsOther = s.planetsKala;
  s.anomaliesResolved = 0; s.chainActive = false; s.chainArc = 0; s.chainStep = 0; s.chainArcsDone = 0;
  s.drones = []; s.droneTimer = DRONES.respawn;
  for (const home of DRONES.homePlanets) mD(home);
  s.station = { ...STATION, x: 0, y: 0 };
  mS(0);
  s.asteroids = [];
  for (let i = 0; i < ASTEROID.count; i++) { const a = r(0, TAU), rr = r(780, 1280); const rock = { x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, vx: -sin(a) * ASTEROID.speed * r(0.5, 1), vy: cos(a) * ASTEROID.speed * r(0.5, 1), radius: r(ASTEROID.minRadius, ASTEROID.maxRadius), spin: r(-0.6, 0.6), rot: r(0, TAU), hasOre: rn() < ASTEROID.oreChance, verts: [] }; const n = 7 + floor(rn() * 4); for (let v = 0; v < n; v++) rock.verts.push(r(0.72, 1.18)); s.asteroids.push(rock); }
  for (let i = 0; i < 8; i++) { const a = r(0, TAU), rr = r(380, 700); s.asteroids.push({ x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, vx: -sin(a) * 14, vy: cos(a) * 14, radius: r(10, 20), spin: r(-0.6, 0.6), rot: r(0, TAU), hasOre: rn() < 0.7, verts: [1, 0.85, 1.1, 0.8, 1.05, 0.9, 1] }); }
  s.pickups = []; s.lasers = []; s.particles = []; s.log = [];
  s.waypoint = null; s.targetPlanet = -1; s.scanning = -1;
  s.camera = { x: s.ship.x - 490, y: s.ship.y - 240 };
  s.stars = [];
  for (let layer = 0; layer < 3; layer++) { const count = [140, 90, 50][layer]; for (let i = 0; i < count; i++) s.stars.push({ x: rn() * WORLD.width, y: rn() * WORLD.height, layer, size: r(0.8, 1.8 + layer * 0.5), tw: r(0, TAU) }); }
  s.starsFar = [];
  for (let i = 0; i < 160; i++) s.starsFar.push({ x: rn() * WORLD.width, y: rn() * WORLD.height, size: r(3, 4.5), tw: r(0, TAU) });
  s.dust = [];
  for (let i = 0; i < 200; i++) s.dust.push({ x: rn() * WORLD.width, y: rn() * WORLD.height, size: r(2.5, 6), a: r(0.12, 0.3), drift: r(2, 9), tw: r(0, TAU) });
  s.beltRocks = [];
  for (let i = 0; i < 640; i++) { const a = r(0, TAU), rr = r(800, 1260); s.beltRocks.push({ x: SUN.x + cos(a) * rr, y: SUN.y + sin(a) * rr, size: r(4, 9), shade: rn(), rot: r(0, TAU) }); }
  const nr = createRandom(0x2eb1);
  s.nebulae = ['90, 60, 160', '30, 120, 130', '170, 60, 110'].map((c, i) => ({ x: (0.12 + i * 0.36 + nr() * 0.08) * (VIEW.width + 200), y: (0.1 + i * 0.3 + nr() * 0.15) * (VIEW.height + 200), r: 560 + nr() * 200, c, a: 0.44 + nr() * 0.08, drift: 1 + nr() * 2 }));
  lg('Misi dimulai — petakan sepuluh dunia Seruni dan Kala.');
  lg('Terbang dengan WASD / panah. Klik planet untuk menargetkannya.');
  lg('Gerbang Warp di timur laut mengarah ke Sistem Kala — tiga dunia baru.');
  if (ru) rushSetup();
 }
 // SERBU PENJAGA: skip the charting run — straight into the boss duel in
 // Kala, posed exactly like the 2-play staging in shots.js: the ship tucks
 // behind Tara on the ship-to-sun line, the boss already awake at phase 1
 // with its 2 escorts, the Relic Shield on.
 function rushSetup() {
  s.system = 'kala'; s.systemName = 'KALA'; s.sunColor = '#ff8a5c';
  sP();
  const tara = s.planets[2], sh = s.ship;
  const sunDist = hypot(tara.x - SUN.x, tara.y - SUN.y) || 1;
  sh.x = tara.x + (tara.x - SUN.x) / sunDist * (tara.size + 45);
  sh.y = tara.y + (tara.y - SUN.y) / sunDist * (tara.size + 45);
  sh.vx = 0; sh.vy = 0;
  s.boss = { x: tara.x + BOSS.orbit + 20, y: tara.y, angle: 0, hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5, telegraph: 0, aimX: 0, aimY: 0, vulnerable: false };
  sh.angle = atan2(s.boss.y - sh.y, s.boss.x - sh.x);
  mE();
  sh.relicShield = true;
  // Spawn protection: a belt rock (or an escort) can sit on the spawn point
  // and eat the Relic Shield in the first frame, before the player can
  // react — the duel must start fair. 1.5 s, exactly the boss's first
  // telegraph, so the protection ends as the boss opens fire.
  sh.invulnerable = 1.5;
  s.camera.x = s.boss.x - 640; s.camera.y = s.boss.y - 180;
 }
 function mD(home) { const p = s.planets[home]; if (!p) return; const a = r(0, TAU); s.drones.push({ x: p.x + cos(a) * 150, y: p.y + sin(a) * 150, vx: 0, vy: 0, home, hp: DRONES.hp, cooldown: 0, aggro: false, warned: false, orbit: r(0, TAU) }); }
 function mE() { const b = s.boss; s.bossDrones = []; for (let k = 0; k < BOSS_DRONES.count; k++) { const angle = k * Math.PI + 0.6; s.bossDrones.push({ angle, hp: DRONES.hp, cooldown: 0, x: b.x + cos(angle) * BOSS_DRONES.orbit, y: b.y + sin(angle) * BOSS_DRONES.orbit }); } }
 function lg(t) { s.log.push({ t: s.time, text: t }); if (s.log.length > 40) s.log.shift(); }
 function cx(id) { if (s.codex[id]) return; const entry = CODEX.find((e) => e.id === id); if (!entry) return; s.codex[id] = true; lg(`📖 Codex baru: ${entry.title}.`); }
 function sk(x, y, color, n = 8) {
  for (let i = 0; i < n; i++) { const a = r(0, TAU), sp = r(180, 320); s.particles.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: 0.22, max: 0.22, color, size: 2 }); }
 }
 function mS(dt) { s.station.angle += STATION.speed * dt; s.station.x = SUN.x + cos(s.station.angle) * STATION.orbit; s.station.y = SUN.y + sin(s.station.angle) * STATION.orbit; }
 function pp(p) { return { x: SUN.x + cos(p.angle) * p.orbit, y: SUN.y + sin(p.angle) * p.orbit }; }
 function sP() { const w = s.planets; s.planets = s.planetsOther; s.planetsOther = w; }
 function bu(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) { const a = r(0, TAU), sp = r(speed * 0.3, speed); s.particles.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, life: r(0.3, 0.8), max: 0.8, color, size: r(1.5, 3.5) }); }
 }
 function sc() { return s.ship.data * SCORE.perData + s.ship.ore * SCORE.perOre + floor(s.ship.fuel) * SCORE.fuelBonus + max(0, SCORE.timePar - floor(s.time)) + (s.bossDefeated ? BOSS.award : 0) + (s.rushKills >= 2 ? BOSS.award : 0) + s.bonus; }
 // Flare shelter.
 function sl() { const sh = s.ship, dx = SUN.x - sh.x, dy = SUN.y - sh.y, d = hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; for (const p of s.planets) { const px = p.x - sh.x, py = p.y - sh.y, t = px * ux + py * uy; if (t < 0 || t > d) continue; if (hypot(px - ux * t, py - uy * t) < p.size) return true; } return false; }
 function step(dt, ct, at) {
  let events = 0;
  s.time += dt;
  const sh = s.ship;
  const over = (c, m) => { s.over = true; s.cause = c; s.score = sc(); lg(m); return events | EVENT_OVER; };
  const ds = (o) => hypot(sh.x - o.x, sh.y - o.y);
  const shk = (v) => { s.shake = max(s.shake, v); };
  const hb = (n, sp) => bu(sh.x, sh.y, '#ff6b6b', n, sp);
  // Relic Shield.
  const ab = () => { if (!sh.relicShield) return false; sh.relicShield = false; sh.invulnerable = 0.8; shk(0.4); bu(sh.x, sh.y, '#ffc857', 18, 200); events |= EVENT_SHIELD; lg('Perisai Relik menahan serangan!'); return true; };
  const ht = (dm, ev, msg, c, om, cd, bn = 12, bs = 180, sk = 0.4, iv = 0.8) => { if (cd) cd.cooldown = DRONES.cooldown; if (ab()) return 0; sh.hull -= dm; sh.invulnerable = iv; shk(sk); hb(bn, bs); events |= ev; lg(msg); if (sh.hull <= 0) { hb(40, 300); return over(c, om); } return 0; };
  const pt = (x, y, vx, vy, li, col, sz) => { s.particles.push({ x, y, vx, vy, life: li, max: li, color: col, size: sz }); };
  const dO = (x, y, v = ASTEROID.oreValue) => { for (let k = 0; k < 2; k++) s.pickups.push({ x: x + r(-14, 14), y: y + r(-14, 14), vx: r(-40, 40), vy: r(-40, 40), value: v, kind: 'ore' }); };
  for (const p of s.planets) { p.angle += p.speed * dt; const pos = pp(p); p.x = pos.x; p.y = pos.y; }
  mS(dt);
  for (const a of s.asteroids) { a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt; if (a.x < 60 || a.x > WORLD.width - 60) a.vx *= -1; if (a.y < 60 || a.y > WORLD.height - 60) a.vy *= -1; }
  if (at) { sh.vx *= 0.98; sh.vy *= 0.98; uC(dt, true); return 0; }
  if (s.over || s.won) { uF(dt); uC(dt, false); return 0; }
  let tx = ct.thrust.x, ty = ct.thrust.y;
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
  const th = mag > 0.05 && sh.fuel > 0;
  if (th) {
   sh.vx += tx * SHIP.thrust * thrustMult(sh.craft.engine) * dt; sh.vy += ty * SHIP.thrust * thrustMult(sh.craft.engine) * dt;
   sh.fuel = max(0, sh.fuel - FUEL.thrustPerSecond * df.fuelBurn * dt);
   if (hypot(sh.vx, sh.vy) > 12) sh.angle = atan2(sh.vy, sh.vx);
   s.trail.push({ x: sh.x - cos(sh.angle) * 16, y: sh.y - sin(sh.angle) * 16, life: 0.65, max: 0.65 });
   if (s.trail.length > 40) s.trail.shift();
   if (rn() < 0.6) pt(sh.x - cos(sh.angle) * 16, sh.y - sin(sh.angle) * 16, -cos(sh.angle) * 60 + r(-20, 20), -sin(sh.angle) * 60 + r(-20, 20), 0.35, '#ffb347', 2.5);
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
  sh.thrusting = th;
  if (sh.invulnerable > 0) sh.invulnerable -= dt;
  if (!fW && sh.fuel <= FUEL.lowWarning) {
   fW = true;
   events |= EVENT_FUEL_LOW;
   lg('Peringatan: bahan bakar menipis — cari Stasiun Surya.');
  }
  if (sh.fuel <= 0) return over('fuel', 'Bahan bakar habis — kapal terdampar di kehampaan.');
  const sunD = ds(SUN);
  if (sunD < SUN.radius + 50) {
   sh.hull -= SUN_HEAT * dt;
   if (rn() < 0.1) bu(sh.x, sh.y, '#ff9f43', 2, 60);
   if (sh.hull <= 0) return over('sun', 'Kapal terbakar oleh korona Seruni.');
  }
  // Suar Surya.
  const fp = flarePhase(s.time);
  if (fp === 1 && !s.flareWarned) { s.flareWarned = true; lg('Peringatan: Suar Surya — berlindung di balik planet!'); }
  if (fp !== 1) s.flareWarned = false;
  if (fp === 2 && !sl()) {
   sh.hull -= FLARE.damage * dt;
   if (sh.hull <= 0) return over('flare', 'Kapal hangus oleh Suar Surya — berlindung di balik planet.');
  }
  fT -= dt;
  const lR = (sh.upgrades.laser ? LASER_RANGE * 1.5 : LASER_RANGE) * laserRangeMult(sh.craft.laser);
  const lC = (sh.upgrades.laser ? 0.10 : FIRE_COOLDOWN) * laserCooldownMult(sh.craft.laser);
  if (ct.firing && ct.fireAt && fT <= 0 && sh.fuel > 0) {
   fT = lC;
   const dx = ct.fireAt.x - sh.x, dy = ct.fireAt.y - sh.y, d = hypot(dx, dy) || 1;
   s.lasers.push({ x: sh.x + dx / d * 20, y: sh.y + dy / d * 20, vx: dx / d * LASER_SPEED, vy: dy / d * LASER_SPEED, life: lR / LASER_SPEED });
   events |= EVENT_FIRE;
  }
  // Laser vs a drone list.
  const hD = (list, l, px, py, kill) => { for (let j = list.length - 1; j >= 0; j--) { const d = list[j]; if (!sH(px, py, l.x, l.y, d.x, d.y, 20)) continue; d.hp -= 1; bu(d.x, d.y, '#ff6b6b', 10, 140); sk(l.x, l.y, '#aefcff'); if (d.hp <= 0) { bu(d.x, d.y, '#ff6b6b', 26, 240); shk(0.3); kill(d, j); } return true; } return false; };
  for (let i = s.lasers.length - 1; i >= 0; i--) {
   const l = s.lasers[i], px = l.x, py = l.y;
   l.x += l.vx * dt; l.y += l.vy * dt; l.life -= dt;
   let de = l.life <= 0;
   if (!de) { for (let j = s.asteroids.length - 1; j >= 0; j--) { const a = s.asteroids[j]; if (sH(px, py, l.x, l.y, a.x, a.y, a.radius + 4)) { de = true; bu(a.x, a.y, '#c9a37e', 14, 160); sk(l.x, l.y, '#aefcff'); if (a.hasOre) dO(a.x, a.y); else if (rn() < 0.3) s.pickups.push({ x: a.x, y: a.y, vx: 0, vy: 0, value: 20, kind: 'fuel' }); s.asteroids.splice(j, 1); shk(0.22); events |= EVENT_BREAK; break; } } }
   if (!de && s.system === 'seruni') de = hD(s.drones, l, px, py, (d, j) => { sh.ore += DRONES.oreReward; s.droneTimer = DRONES.respawn; s.drones.splice(j, 1); events |= EVENT_DRONE; lg(`Drone bajak laut hancur! +${DRONES.oreReward} bijih dari reruntuhannya.`); });
   if (!de && s.bossDrones.length) de = hD(s.bossDrones, l, px, py, (d, j) => { dO(d.x, d.y); s.bossDrones.splice(j, 1); events |= EVENT_DRONE; lg('Drone pengawal hancur! Bijih berjatuhan dari reruntuhannya.'); });
   if (!de && s.system === 'kala' && s.mines.length) de = hD(s.mines, l, px, py, (m, j) => { dO(m.x, m.y, MINE.ore / 2); s.mines.splice(j, 1); s.minesHit |= 1 << m.i; events |= EVENT_MINE; cx('minefield'); lg('Ranjau dihancurkan! +2 bijih dari reruntuhannya.'); });
   if (!de && s.boss) { const b = s.boss; if (sH(px, py, l.x, l.y, b.x, b.y, BOSS.radius + 4)) { de = true; const dmg = b.vulnerable ? BOSS.vulnerableMult : 1; b.hp -= dmg; sk(l.x, l.y, '#ffd166', 10); bu(b.x, b.y, '#ffd166', 8, 120); if (b.hp <= 0) { bu(b.x, b.y, '#ffd166', 40, 320); bu(b.x, b.y, '#c084fc', 26, 240); shk(0.5); if (s.rush && s.rushKills === 0) { s.bossDefeated = true; s.rushKills = 1; sh.fuel = min(100, sh.fuel + RUSH2.refuel); s.boss = { x: b.x, y: b.y, angle: b.angle, hp: RUSH2.hp, phase: 2, mode: 'orbit', timer: 1.5, telegraph: 0, aimX: 0, aimY: 0, vulnerable: false, rush2: true }; mE(); s.bossShots = []; events |= EVENT_BOSS_DEFEAT; lg('👑 PENJAGA KEDUA bangkit — lebih cepat dan lebih ganas! Inti penjaga pertama mengisi +40 bahan bakar.'); } else { s.bossDefeated = true; if (s.rush) s.rushKills = 2; s.boss = null; s.bossShots = []; s.bossDrones = []; events |= EVENT_BOSS_DEFEAT; lg(`👑 PENJAGA RELIK DIKALAHKAN! Cincin Kala menyerahkan rahasia terakhirnya. +${BOSS.award} skor.`); if (s.rush) { s.won = true; s.score = sc(); events |= EVENT_WIN; } } } } }
   if (de) s.lasers.splice(i, 1);
  }
  if (sh.invulnerable <= 0) {
   for (const a of s.asteroids) {
    const d = ds(a);
    if (d < a.radius + SHIP.radius - 2) {
     const nx = (sh.x - a.x) / (d || 1), ny = (sh.y - a.y) / (d || 1);
     sh.vx = nx * 260; sh.vy = ny * 260;
     const hr = ht(HULL_HIT, EVENT_HIT, 'Tabrakan asteroid! Lambung rusak.', 'hull', 'Lambung hancur — kapal karam.', null, 16, 200, 0.6, INVULNERABLE);
     if (hr) return hr;
     break;
    } else if (d < a.radius + SHIP.radius + 26 && speed > 200 && !a.grazed) {
     a.grazed = true;
     s.bonus += 5;
     sk(sh.x, sh.y, '#aefcff', 4);
     shk(0.12);
     lg('Nyaris tabrakan! +5 skor.');
    }
   }
   // Minefield: a mine costs 12 hull like an asteroid hit — and stays armed.
   if (s.system === 'kala') for (const m of s.mines) if (ds(m) < MINE.radius + SHIP.radius - 2) { const hr = ht(HULL_HIT, EVENT_MINE, 'Ranjau meledak! Lambung rusak.', 'mine', 'Kapal hancur di Medan Ranjau.', null); if (hr) return hr; break; }
  }
  // Badai Asteroid.
  if (s.system === 'kala' && s.storm && sh.invulnerable <= 0 && ds(s.storm) < ASTORM.radius) {
   const hr = ht(ASTORM.damage, EVENT_STORM, `Badai Asteroid menghantam lambung! -${ASTORM.damage}.`, 'storm', 'Kapal hancur di Badai Asteroid.', null);
   if (hr) return hr;
  }
  // Storm gold.
  if (s.system === 'kala' && s.storm) for (const o of s.storm.ores) { if (o.taken) continue; const ox = s.storm.x + cos(o.a) * o.r, oy = s.storm.y + sin(o.a) * o.r; if (ds({ x: ox, y: oy }) < ORE_PICKUP.collect) { o.taken = true; sh.ore += ASTORM.oreValue; events |= EVENT_PICKUP; sk(ox, oy, '#ffc857', 8); lg(`Emas Badai diambil! +${ASTORM.oreValue} bijih.`); } }
  s.moteTimer -= dt;
  if (s.moteTimer <= 0 && s.pickups.length < 12) { s.moteTimer = 4; const a = r(0, TAU), d = r(240, 420); s.pickups.push({ x: sh.x + cos(a) * d, y: sh.y + sin(a) * d, vx: 0, vy: 0, value: 2, kind: 'ore' }); }
  for (let i = s.pickups.length - 1; i >= 0; i--) { const p = s.pickups[i]; if (p.life !== undefined && (p.life -= dt) <= 0) { s.pickups.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; p.vy *= 0.98; const d = ds(p); if (d < ORE_PICKUP.magnet) { p.vx += (sh.x - p.x) / (d || 1) * 300 * dt; p.vy += (sh.y - p.y) / (d || 1) * 300 * dt; } if (d < ORE_PICKUP.collect) { if (p.kind !== 'fuel') { sh.ore += p.value; lg(`+${p.value} bijih bijih.`); } else { sh.fuel = min(sh.fuelMax, sh.fuel + p.value); fW = sh.fuel <= FUEL.lowWarning; lg(`+${p.value} bahan bakar dari tangki hanyut.`); } events |= EVENT_PICKUP; if (p.kind === 'frag') events |= EVENT_FRAG; sk(p.x, p.y, '#ffc857', 5); s.pickups.splice(i, 1); } }
  const stD = ds(s.station);
  s.docked = s.system === 'seruni' && stD < SHIP.dockRange;
  if (s.docked) { if (!dk) { dk = true; events |= EVENT_DOCK; lg('Merapat ke Stasiun Surya — pengisian bahan bakar. Bengkel buka: tekan 1-4 untuk upgrade.'); } sh.fuel = min(sh.fuelMax, sh.fuel + 25 * dt); if (sh.fuel > FUEL.lowWarning) fW = false; if (ct.buy) { const up = UPGRADES.find((u) => u.key === ct.buy); if (up && !sh.upgrades[up.id] && sh.ore >= up.cost) { sh.ore -= up.cost; sh.upgrades[up.id] = true; if (up.id === 'tank') { sh.fuelMax += 50; sh.fuel = min(sh.fuelMax, sh.fuel + 50); } if (up.id === 'shield') { sh.hullMax += 50; sh.hull = min(sh.hullMax, sh.hull + 50); } events |= EVENT_BUY; bu(s.station.x, s.station.y, '#ffc857', 18, 160); lg(`Upgrade terpasang: ${up.name} — ${up.desc}.`); } } } else dk = false;
  if (s.craftOpen && ct.buy) {
   const t = CRAFT_TRACKS.find((x) => x.key === ct.buy);
   if (t) { const lvl = forge(sh, t); if (lvl > 0) { events |= EVENT_BUY; bu(sh.x, sh.y, '#ffc857', 18, 160); lg(`Ditempa: ${t.name} Mk ${lvl} — ${t.desc}.`); } }
  }
  // Tail sheds +2 ore.
  const dr = (c) => { c.drop = (c.drop || 0) - dt; if (c.drop <= 0) { c.drop = COMET.fragEvery; s.pickups.push({ x: c.x - sign(c.vx) * 30, y: c.y + sin(c.x * 0.05) * 6, vx: -c.vx * 0.06, vy: cos(c.x * 0.03) * 8, value: max(1, round(COMET.fragOre * df.cometMult)), kind: 'frag', life: COMET.fragLife }); } };
  // Catch a comet.
  const cc = (c, col, id, nm) => { const d = ds(c); if (d < COMET.collectRadius) { const dR = round(COMET.rewardData * df.cometMult), oR = round(COMET.rewardOre * df.cometMult); sh.data += dR; sh.ore += oR; shk(0.25); bu(c.x, c.y, col, 26, 220); events |= EVENT_COMET; cx(id); lg(`${nm} ditangkap! +${dR} data, +${oR} bijih.`); return 1; } if (c.x < -120 || c.x > WORLD.width + 120 || c.y < -120 || c.y > WORLD.height + 120) return 2; return 0; };
  if (!s.comet) { s.cometTimer -= dt; if (s.cometTimer <= 0) { const a = r(0, TAU), fL = rn() < 0.5; s.comet = { x: fL ? 80 : WORLD.width - 80, y: SUN.y + sin(a) * 700, vx: (fL ? 1 : -1) * COMET.speed, vy: cos(a) * 90, drop: 0 }; s.comet2Plan = { x: fL ? WORLD.width - 80 : 80, y: SUN.y - sin(a) * 700, vx: (fL ? -1 : 1) * COMET.speed, vy: -cos(a) * 90 }; s.cometTimer2 = COMET.twinGap; lg('☄ Komet Emas melintas! Terbang menembusnya untuk bonus data dan bijih.'); } } else {
   const c = s.comet;
   c.x += c.vx * dt; c.y += c.vy * dt;
   dr(c);
   if (rn() < 0.5) pt(c.x - sign(c.vx) * 14, c.y + r(-8, 8), -c.vx * 0.1, r(-10, 10), 0.7, '#ffd97a', 2.5);
   if (cc(c, '#ffd97a', 'comet', 'Komet Emas')) { s.comet = null; s.cometTimer = COMET.interval; }
  }
  // Komet Kembar.
  if (!s.comet2 && s.comet2Plan) { s.cometTimer2 -= dt; if (s.cometTimer2 <= 0) { s.comet2 = { ...s.comet2Plan, drop: 0, puff: 0 }; s.comet2Plan = null; lg('☄ Komet Perak melintas! Kembarannya si Emas — terbang menembusnya juga.'); } } else if (s.comet2) {
   const c2 = s.comet2;
   c2.x += c2.vx * dt; c2.y += c2.vy * dt;
   dr(c2);
   c2.puff += 1;
   if (c2.puff % 2 === 0) pt(c2.x - sign(c2.vx) * 14, c2.y + sin(c2.x * 0.11) * 8, -c2.vx * 0.1, cos(c2.x * 0.07) * 10, 0.7, '#dfe6f2', 2.5);
   if (cc(c2, '#dfe6f2', 'comet2', 'Komet Perak')) s.comet2 = null;
  }
  function fA() { const an = s.anomaly; const sD = an.chain ? CHAIN_ARCS[an.chainArc].steps[an.chainStep] : null; if (an.kind === 'signal') { const gain = sD ? sD.data : ANOMALY.rewardSignalData; sh.data += gain; lg(`Sinyal terurai! +${gain} data — peta bintang kuno.`); } else if (an.kind === 'debris') { const gain = sD ? sD.ore : ANOMALY.rewardDebrisOre; sh.ore += gain; sh.relicShield = true; lg(`Puing Kuno diambil! +${gain} bijih — Perisai Relik aktif!`); } else { const gain = sD ? sD.data : ANOMALY.rewardStormData; sh.data += gain; sh.hull = max(1, sh.hull - ANOMALY.stormHullCost); lg(`Badai ditunggangi! +${gain} data, lambung -${ANOMALY.stormHullCost}.`); } bu(an.x, an.y, '#c084fc', 24, 200); shk(0.2); events |= EVENT_ANOMALY; if (an.chain) { s.chainStep += 1; if (s.chainStep >= 3) { const arc = CHAIN_ARCS[an.chainArc]; sh.data += arc.finalBonus.data; sh.ore += arc.finalBonus.ore; s.chainActive = false; s.chainStep = 0; s.chainArc += 1; s.chainArcsDone += 1; bu(an.x, an.y, '#ffd97a', 30, 260); lg(arc.finalText); } else lg(`Rantai ${CHAIN_ARCS[an.chainArc].name} berlanjut — langkah ${s.chainStep + 1}/3 segera muncul.`); } else s.anomaliesResolved += 1; s.anomaly = null; s.anomalyScanning = false; s.anomalyTimer = s.anomalyInterval; }
  function mA() { let def, ch = false, cA = 0, cS = 0; if (s.chainActive) { const arc = CHAIN_ARCS[s.chainArc % CHAIN_ARCS.length]; def = arc.steps[s.chainStep]; ch = true; cA = s.chainArc % CHAIN_ARCS.length; cS = s.chainStep; } else if (s.anomaliesResolved > 0 && s.anomaliesResolved % 3 === 2) { const arc = CHAIN_ARCS[s.chainArc % CHAIN_ARCS.length]; s.chainActive = true; s.chainStep = 0; def = arc.steps[0]; ch = true; cA = s.chainArc % CHAIN_ARCS.length; lg(`⛓ Rantai dimulai: ${arc.name} — tiga langkah berurutan, hadiah makin besar!`); } else { def = ANOMALY_KINDS[s.anomalyKind % ANOMALY_KINDS.length]; s.anomalyKind += 1; } let ax = SUN.x, ay = SUN.y; for (let tries = 0; tries < 6; tries++) { const a = r(0, TAU), rr = r(450, 1100); ax = SUN.x + cos(a) * rr; ay = SUN.y + sin(a) * rr; ax = max(120, min(WORLD.width - 120, ax)); ay = max(120, min(WORLD.height - 120, ay)); if (hypot(ax - sh.x, ay - sh.y) > 350) break; } s.anomaly = { kind: def.kind, name: def.name, hint: def.hint, x: ax, y: ay, age: 0, progress: 0, chain: ch, chainArc: cA, chainStep: cS, reward: def.kind==='debris'?(ch?def.ore:ANOMALY.rewardDebrisOre):0 }; s.anomalyScanning = false; lg(`◈ Anomali terdeteksi: ${def.name} — ${def.hint}.`); }
  if (!s.anomaly) { s.anomalyTimer -= dt; if (s.anomalyTimer <= 0) mA(); } else { const an = s.anomaly; an.age += dt; if (an.age >= ANOMALY.lifetime) { if (an.chain) { s.chainActive = false; s.chainStep = 0; lg(`Rantai ${CHAIN_ARCS[an.chainArc].name} terputus — langkahnya memudar.`); } else lg(`Anomali ${an.name} memudar sebelum sempat diselesaikan.`); s.anomaly = null; s.anomalyScanning = false; s.anomalyTimer = s.anomalyInterval; } else if (an.kind === 'signal') {
    const d = ds(an), spd = hypot(sh.vx, sh.vy);
    if (s.anomalyScanning) {
     if (d > ANOMALY.scanRange + 30) s.anomalyScanning = false;
     else if (spd > SHIP.scanMaxSpeed) an.progress = max(0, an.progress - dt / ANOMALY.scanTime * 0.5);
     else {
      an.progress += dt / ANOMALY.scanTime;
      if (rn() < 0.3) pt(an.x + r(-30, 30), an.y + r(-30, 30), 0, -14, 0.6, '#c084fc', 2);
      if (an.progress >= 1) fA();
     }
    }
   } else {
    const d = ds(an), radius = an.kind === 'debris' ? ANOMALY.debrisRadius : ANOMALY.stormRadius;
    if (d < radius) fA();
   }
  }
  const gateD = ds(s.gate);
  if (gateD < GATE.radius) {
   const tK = s.system === 'seruni';
   s.system = tK ? 'kala' : 'seruni';
   s.systemName = tK ? 'KALA' : 'SERUNI';
   s.sunColor = tK ? '#ff8a5c' : '#ffc857';
   sP();
   s.anomaly = null;
   s.anomalyScanning = false;
   s.scanning = -1;
   s.targetPlanet = -1;
   s.waypoint = null;
   sh.x = SUN.x + 420; sh.y = SUN.y - 260; sh.vx = 0; sh.vy = 0;
   s.camera.x = sh.x - 490; s.camera.y = sh.y - 240;
   bu(s.gate.x, s.gate.y, '#57d6ff', 30, 260);
   shk(0.3);
   s.warpFlash = 0.7;
   events |= EVENT_WARP;
   cx('gate');
   lg(tK ? '✦ GERBANG WARP — memasuki Sistem Kala! Tiga dunia baru menanti dipetakan.' : '✦ GERBANG WARP — kembali ke Sistem Seruni.');
  }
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
     bu(v.x, v.y, '#7df9ff', 20, 200);
     events |= EVENT_VORTEX;
     lg(`Pusaran Gravitasi! Slingshot +${VORTEX.data} data.`);
    }
   } else if (vd > VORTEX.pullRange) v.armed = true;
  }
  // Old Station.
  if (s.system === 'kala' && s.oldStation && !s.oldStation.salvaged) {
   const o = s.oldStation, od = ds(o);
   if (od < OLD_STATION.salvageRange && !o.hinted) { o.hinted = true; lg('✦ Stasiun Tua terdeteksi — tahan E di dekatnya untuk membongkar.'); }
   if (od < OLD_STATION.salvageRange && ct.scan) {
    const spd = hypot(sh.vx, sh.vy);
    if (spd > SHIP.scanMaxSpeed) o.progress = max(0, o.progress - dt / OLD_STATION.salvageTime * 0.5);
    else {
     o.progress += dt / OLD_STATION.salvageTime;
     if (rn() < 0.3) pt(o.x + r(-40, 40), o.y + r(-20, 20), 0, -14, 0.6, '#ffb347', 2);
     if (o.progress >= 1) {
      o.salvaged = true; o.progress = 0;
      sh.ore += OLD_STATION.ore; sh.data += OLD_STATION.data;
      bu(o.x, o.y, '#ffb347', 24, 200);
      shk(0.2);
      events |= EVENT_SALVAGE;
      cx('station');
      lg(`Stasiun Tua dibongkar! +${OLD_STATION.ore} bijih, +${OLD_STATION.data} data.`);
     }
    }
   } else if (o.progress > 0) o.progress = max(0, o.progress - dt * 0.5);
  }
  // Seruni loot.
  const loot = (st, C, ev, col, em, nm, pl, cs) => {
   if (!st || st.looted) return 0;
   const d = ds(st);
   if (d >= C.lootRange) { if (st.progress > 0) st.progress = max(0, st.progress - dt * 0.5); return 0; }
   if (!st.hinted) { st.hinted = true; lg(`${em} ${nm} — tahan E untuk menaikinya.`); }
   if (!ct.scan) { if (st.progress > 0) st.progress = max(0, st.progress - dt * 0.5); return 0; }
   if (hypot(sh.vx, sh.vy) > SHIP.scanMaxSpeed) { st.progress = max(0, st.progress - dt / C.lootTime * 0.5); return 0; }
   st.progress += dt / C.lootTime;
   if (st.progress < 1) return 0;
   st.looted = true; st.progress = 0;
   sh.ore += C.ore;
   bu(st.x, st.y, col, 24, 200);
   shk(0.2);
   events |= ev;
   lg(`${nm} dijarah! +${C.ore} bijih dari ${pl}.`);
   return ht(C.hullCost, ev, `${nm} menggores lambung! -${C.hullCost}.`, cs, `Kapal hancur di ${nm}.`, null);
  };
  if (s.system === 'seruni') {
   let hr = loot(s.ghost, GHOST, EVENT_GHOST, '#9fe8f5', '👻', 'Kapal Hantu', 'palka', 'ghost');
   if (hr) return hr;
   hr = loot(s.cargo, CARGO, EVENT_CARGO, '#ffd166', '📦', 'Kapal Kargo', 'kontainer', 'cargo');
   if (hr) return hr;
   hr = loot(s.relay, RELAY, EVENT_RELAY, '#c9a7ff', '📡', 'Menara Relai', 'antena', 'relay');
   if (hr) return hr;
  }
  // Kala loot: the derelict miner — never in a rush run, the duel stays pure.
  if (s.system === 'kala' && !s.rush) {
   const hr = loot(s.miner, MINER, EVENT_MINER, '#7ee787', '⛏️', 'Kapal Penambang', 'palka bijih', 'miner');
   if (s.miner.looted) cx('miner');
   if (hr) return hr;
  }
  // Kala fuel: the depot — fly through it once for +40 fuel, never in a rush run.
  if (s.system === 'kala' && !s.rush && !s.depot.looted) {
   const dp = ds(s.depot);
   if (dp < DEPOT.radius) {
    s.depot.looted = true;
    sh.fuel = min(sh.fuelMax, sh.fuel + DEPOT.fuel);
    if (sh.fuel > FUEL.lowWarning) fW = false;
    bu(s.depot.x, s.depot.y, '#57d6ff', 24, 200);
    shk(0.2);
    events |= EVENT_DEPOT;
    cx('depot');
    lg(`Depot Bahan Bakar ditembus! +${DEPOT.fuel} bahan bakar.`);
   } else if (dp < 200 && !s.depot.hinted) {
    s.depot.hinted = true;
    lg('✦ Depot Bahan Bakar terdeteksi — terbang menembusnya untuk mengisi tangki.');
   }
  }
  if (s.system === 'seruni') {
   for (let i = s.drones.length - 1; i >= 0; i--) {
    const d = s.drones[i];
    if (d.cooldown > 0) d.cooldown -= dt;
    const home = s.planets[d.home], dS = ds(d);
    if (dS < DRONES.aggroRange) {
     if (!d.aggro) {
      d.aggro = true;
      if (!d.warned) { d.warned = true; lg('⚠ Drone bajak laut mendekat — larilah, atau hancurkan dengan laser!'); }
     }
     const ux = (sh.x - d.x) / (dS || 1), uy = (sh.y - d.y) / (dS || 1);
     d.vx = ux * DRONES.speed; d.vy = uy * DRONES.speed;
     d.x += d.vx * dt; d.y += d.vy * dt;
     if (dS < DRONES.hitRange && d.cooldown <= 0 && sh.invulnerable <= 0) {
      const hr = ht(DRONES.damage, EVENT_DRONE_HIT, `Drone bajak laut menembak! Lambung -${DRONES.damage}.`, 'drone', 'Kapal ditembak jatuh oleh bajak laut.', d);
      if (hr) return hr;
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
     mD(DRONES.homePlanets[s.drones.length % DRONES.homePlanets.length]);
     s.droneTimer = DRONES.respawn;
    }
   }
  }
  if (s.system === 'kala') {
   const tara = s.planets[2];
   if (tara && !tara.discovered && !s.bossDefeated && !s.boss) {
    const dTara = ds(tara);
    if (dTara < BOSS.awakenRange) {
     s.boss = { x: tara.x + BOSS.orbit, y: tara.y, angle: 0, hp: BOSS.hp, phase: 1, mode: 'orbit', timer: 1.5, telegraph: 0, aimX: 0, aimY: 0, vulnerable: false };
     mE();
     events |= EVENT_BOSS;
     cx('guardian');
     lg('👑 PENJAGA RELIK terbangun! Ia menjaga cincin Tara — kalahkan dengan laser!');
    }
   }
   const b = s.boss;
   if (b) {
    const ph = b.rush2 ? (b.hp > BOSS.phase3Hp ? 2 : 3) : (b.hp > BOSS.phase2Hp ? 1 : b.hp > BOSS.phase3Hp ? 2 : 3);
    if (ph !== b.phase) {
     b.phase = ph;
     bu(b.x, b.y, '#ffd166', 24, 220);
     lg(ph === 2 ? 'Penjaga Relik mengamuk — fase 2! Waspadai tembakan terarahnya.' : 'Penjaga Relik mengamuk — fase terakhir! Serangannya makin cepat.');
    }
    if (b.mode === 'telegraph') {
     b.telegraph -= dt;
     b.vulnerable = true;
     if (b.telegraph <= 0) {
      b.vulnerable = false;
      b.mode = 'orbit';
      b.timer = ph === 3 ? BOSS.aimInterval * 0.7 : BOSS.aimInterval;
      const base = atan2(b.aimY - b.y, b.aimX - b.x);
      if (ph === 1 || ph === 3) {
       for (const off of [-0.35, 0, 0.35]) s.bossShots.push({ x: b.x, y: b.y, vx: cos(base + off) * BOSS.burstSpeed, vy: sin(base + off) * BOSS.burstSpeed, life: 6 });
      }
      if (ph >= 2) {
       const dx = b.aimX - b.x, dy = b.aimY - b.y, d = hypot(dx, dy) || 1;
       s.bossShots.push({ x: b.x, y: b.y, vx: dx / d * BOSS.aimSpeed, vy: dy / d * BOSS.aimSpeed, life: 6 });
      }
     }
    } else {
     b.angle += BOSS.speed * dt * (b.rush2 ? RUSH2.speedMult : 1) * (ph === 3 ? 1.6 : 1);
     b.x = tara.x + cos(b.angle) * BOSS.orbit;
     b.y = tara.y + sin(b.angle) * BOSS.orbit;
     b.timer -= dt;
     if (b.timer <= 0) { b.mode = 'telegraph'; b.telegraph = BOSS.aimTelegraph; b.aimX = sh.x; b.aimY = sh.y; }
    }
   }
   if (b) {
    for (let i = s.bossDrones.length - 1; i >= 0; i--) {
     const d = s.bossDrones[i];
     d.angle += BOSS_DRONES.speed * dt;
     d.x = b.x + cos(d.angle) * BOSS_DRONES.orbit;
     d.y = b.y + sin(d.angle) * BOSS_DRONES.orbit;
     if (d.cooldown > 0) d.cooldown -= dt;
     const dd = ds(d);
     if (dd < DRONES.hitRange && d.cooldown <= 0 && sh.invulnerable <= 0) {
      const hr = ht(DRONES.damage, EVENT_DRONE_HIT, `Drone pengawal menembak! Lambung -${DRONES.damage}.`, 'boss', 'Kapal dihancurkan oleh Penjaga Relik.', d);
      if (hr) return hr;
     }
    }
   }
   for (let i = s.bossShots.length - 1; i >= 0; i--) {
    const bs = s.bossShots[i];
    bs.x += bs.vx * dt; bs.y += bs.vy * dt; bs.life -= dt;
    let de = bs.life <= 0 || bs.x < 0 || bs.x > WORLD.width || bs.y < 0 || bs.y > WORLD.height;
    if (!de && sh.invulnerable <= 0) {
     const d = ds(bs);
     if (d < SHIP.radius + 6) {
      de = true;
      const hr = ht(BOSS.damage, EVENT_BOSS_HIT, `Penjaga Relik menembak! Lambung -${BOSS.damage}.`, 'boss', 'Kapal dihancurkan oleh Penjaga Relik.', null);
      if (hr) return hr;
     }
    }
    if (de) s.bossShots.splice(i, 1);
   }
  }
  if (ct.scan) {
   let best = -1, bD = Infinity;
   s.planets.forEach((p, i) => {
    if (p.discovered) return;
    const d = ds(p) - p.size;
    if (d < SHIP.scanRange && d < bD) { best = i; bD = d; }
   });
   if (best >= 0) { s.scanning = best; s.targetPlanet = best; s.waypoint = null; }
   else if (s.anomaly && s.anomaly.kind === 'signal') {
    const an = s.anomaly, d = ds(an);
    if (d < ANOMALY.scanRange) s.anomalyScanning = true;
   }
  }
  if (s.scanning >= 0) {
   const p = s.planets[s.scanning], d = ds(p) - p.size, spd = hypot(sh.vx, sh.vy);
   if (d > SHIP.scanRange + 40 || p.discovered) {
    s.scanning = -1;
   } else if (spd > SHIP.scanMaxSpeed) {
    p.scanProgress = max(0, p.scanProgress - dt / SHIP.scanTime * 0.5);
   } else {
    sh.vx *= exp(-1.2 * dt); sh.vy *= exp(-1.2 * dt);
    const sT = SHIP.scanTime / (sh.upgrades.scanner ? 2 : 1);
    if (p.name === 'Tara' && !s.bossDefeated) {
     if (!s.bossHintShown) { s.bossHintShown = true; lg('Penjaga Relik menghalangi pemindaian Tara — kalahkan dulu dengan laser!'); }
    } else {
     p.scanProgress += dt / sT;
    }
    if (rn() < 0.25) pt(p.x + r(-p.size, p.size), p.y + r(-p.size, p.size), 0, -14, 0.6, '#57d6ff', 2);
    if (p.scanProgress >= 1) {
     p.discovered = true;
     p.scanProgress = 0;
     s.scanning = -1;
     sh.data += 10;
     sh.fuel = max(0, sh.fuel - FUEL.scanCost);
     shk(0.15);
     events |= EVENT_SCAN;
     lg(`Dunia ${p.name} terpetakan! ${p.resource} — ${p.note}`);
     cx(p.name.toLowerCase());
     if (s.seruniTime === null) {
      const sn = s.system === 'seruni' ? s.planets : s.planetsOther;
      if (sn.every((q) => q.discovered)) s.seruniTime = s.time;
     }
     if (s.planets.every((q) => q.discovered) && s.planetsOther.every((q) => q.discovered)) {
      s.won = true;
      s.score = sc();
      lg('PETA BINTANG LENGKAP — kesepuluh dunia Seruni dan Kala terpetakan!');
      return events | EVENT_WIN;
     }
    }
   }
  }
  uF(dt);
  uC(dt, false);
  return events;
 }
 function sH(x1, y1, x2, y2, mx, my, r) { const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy; let t = len2 === 0 ? 0 : ((mx - x1) * dx + (my - y1) * dy) / len2; t = max(0, min(1, t)); const nx = x1 + t * dx, ny = y1 + t * dy; return hypot(mx - nx, my - ny) < r; }
 function uF(dt) {
  if (s.shake > 0) s.shake = max(0, s.shake - dt * 1.6);
  if (s.warpFlash > 0) s.warpFlash = max(0, s.warpFlash - dt);
  for (let i = s.trail.length - 1; i >= 0; i--) { const t = s.trail[i]; t.life -= dt; if (t.life <= 0) s.trail.splice(i, 1); }
  for (let i = s.particles.length - 1; i >= 0; i--) { const p = s.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) s.particles.splice(i, 1); }
 }
 function uC(dt, at) {
  const px = at ? s.ship.x - 800 : s.ship.x - 490;
  const py = at ? s.ship.y - 70 : s.ship.y - 240;
  const k = at ? 0.2 : 1 - exp(-6 * dt);
  s.camera.x += (px - s.camera.x) * k;
  s.camera.y += (py - s.camera.y) * k;
  s.camera.x = max(-140, min(WORLD.width - 1140, s.camera.x));
  s.camera.y = max(-140, min(WORLD.height - 340, s.camera.y));
 }
 reset();
 return {
  state: s,
  reset,
  step,
  log: lg,
  discovered() {
   return s.planets.filter((p) => p.discovered).length + s.planetsOther.filter((p) => p.discovered).length;
  },
  totalPlanets: TOTAL_PLANETS,
  score: sc,
  setDifficulty(id) {
   if (DIFFICULTY[id]) { df = DIFFICULTY[id]; s.difficulty = df.id; s.anomalyInterval = df.anomalyInterval; }
  },
  setSpeedrun(v) {
   sr = v === true;
   s.speedrun = sr;
  },
  setRush(v) {
   ru = v === true;
   s.rush = ru;
  },
  speedrunResult() {
   if (!s.speedrun) return null;
   return { time: floor(s.time), seruniTime: s.seruniTime === null ? null : floor(s.seruniTime), parSeruni: SPEEDRUN.parSeruni, parTotal: SPEEDRUN.parTotal, under: s.time <= SPEEDRUN.parTotal, delta: floor(s.time) - SPEEDRUN.parTotal };
  },
  serialize() {
   const sn = s.system === 'seruni' ? s.planets : s.planetsOther;
   const kl = s.system === 'seruni' ? s.planetsOther : s.planets;
   return {
    v: 1, difficulty: s.difficulty, system: s.system, time: floor(s.time), bonus: s.bonus,
    ship: { x: s.ship.x, y: s.ship.y, vx: s.ship.vx, vy: s.ship.vy, fuel: s.ship.fuel, hull: s.ship.hull, ore: s.ship.ore, data: s.ship.data, fuelMax: s.ship.fuelMax, hullMax: s.ship.hullMax, relicShield: s.ship.relicShield, upgrades: { ...s.ship.upgrades }, craft: { ...s.ship.craft } },
    seruni: sn.map((p) => p.discovered),
    kala: kl.map((p) => p.discovered),
    anomaliesResolved: s.anomaliesResolved, chainArcsDone: s.chainArcsDone, bossDefeated: s.bossDefeated, oldStationSalvaged: s.oldStation.salvaged, ghostLooted: s.ghost.looted, cargoLooted: s.cargo.looted, relayLooted: s.relay.looted, minerLooted: s.miner.looted, depotUsed: s.depot.looted, minesHit: s.minesHit, codex: { ...s.codex }, speedrun: s.speedrun, rush: s.rush, rushKills: s.rushKills, seruniTime: s.seruniTime,
   };
  },
  loadSave(save) {
   if (!save || save.v !== 1 || !Array.isArray(save.seruni) || !Array.isArray(save.kala) || !save.ship || typeof save.time !== 'number') return false;
   df = DIFFICULTY[save.difficulty] ?? DIFFICULTY.normal;
   s.difficulty = df.id;
   s.anomalyInterval = df.anomalyInterval;
   ru = save.rush === true;
   reset();
   s.system = save.system === 'kala' ? 'kala' : 'seruni';
   s.systemName = s.system === 'kala' ? 'KALA' : 'SERUNI';
   s.sunColor = s.system === 'kala' ? '#ff8a5c' : '#ffc857';
   // A rush save already swapped to Kala inside rushSetup (via reset) — a
   // second swap would strand the boss on a Seruni planet. (r98)
   if (s.system === 'kala' && !ru) sP();
   const sn = s.system === 'seruni' ? s.planets : s.planetsOther;
   const kl = s.system === 'seruni' ? s.planetsOther : s.planets;
   sn.forEach((p, i) => { p.discovered = !!save.seruni[i]; });
   kl.forEach((p, i) => { p.discovered = !!save.kala[i]; });
   const sv = save.ship;
   s.ship.x = sv.x; s.ship.y = sv.y; s.ship.vx = sv.vx ?? 0; s.ship.vy = sv.vy ?? 0;
   s.ship.fuel = min(sv.fuelMax ?? 100, sv.fuel);
   s.ship.hull = min(sv.hullMax ?? 100, sv.hull);
   s.ship.ore = sv.ore; s.ship.data = sv.data;
   s.ship.fuelMax = sv.fuelMax ?? 100;
   s.ship.hullMax = sv.hullMax ?? 100;
   s.ship.upgrades = { tank: false, shield: false, laser: false, scanner: false, ...sv.upgrades };
   s.ship.craft = { engine: 0, laser: 0, hull: 0, ...sv.craft };
   s.ship.relicShield = sv.relicShield === true;
   s.time = save.time;
   s.bonus = save.bonus ?? 0;
   s.anomaliesResolved = save.anomaliesResolved ?? 0;
   s.chainArcsDone = save.chainArcsDone ?? 0;
   s.bossDefeated = save.bossDefeated === true;
   s.rushKills = save.rushKills ?? 0;
   s.codex = (save.codex && typeof save.codex === 'object') ? { ...save.codex } : {};
   sr = save.speedrun === true;
   s.speedrun = sr;
   s.seruniTime = typeof save.seruniTime === 'number' ? save.seruniTime : null;
   if (kl[2] && kl[2].discovered) s.bossDefeated = true;
   if (save.oldStationSalvaged) s.oldStation.salvaged = true;
   if (save.ghostLooted) s.ghost.looted = true;
   if (save.cargoLooted) s.cargo.looted = true;
   if (save.relayLooted) s.relay.looted = true;
   if (save.minerLooted) s.miner.looted = true;
   if (save.depotUsed) s.depot.looted = true;
   if (save.minesHit) { s.minesHit = save.minesHit; s.mines = s.mines.filter((m) => !(save.minesHit & (1 << m.i))); }
   s.camera.x = s.ship.x - 490;
   s.camera.y = s.ship.y - 240;
   lg(`Perjalanan dilanjutkan — ${this.discovered()}/${TOTAL_PLANETS} dunia sudah terpetakan.`);
   return true;
  },
 };
}
