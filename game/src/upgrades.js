// Salvage Crafting (Bengkel Salvage): forge mined ore into leveled ship upgrades.
// Three tracks, three levels each, bought anywhere with the craft panel open (U),
// keys 5/6/7. Ore is the salvage — asteroids, drone wrecks and the comet all pay
// it, and every level spends it. Pure functions of the ship state: no random, no
// clock, so a run stays deterministic.
export const CRAFT_TRACKS = [
  { key: '5', id: 'engine', name: 'Mesin Salvage', costs: [12, 22, 34], desc: 'Daya dorong +12%, kecepatan maks +8% per tingkat' },
  { key: '6', id: 'laser', name: 'Laser Salvage', costs: [10, 18, 30], desc: 'Jangkauan +25%, jeda tembak −15% per tingkat' },
  { key: '7', id: 'hull', name: 'Lambung Salvage', costs: [10, 18, 30], desc: 'Lambung maks +25, pulih 25 saat ditempa' },
];
export const CRAFT_MAX = 3;
/** Cost of a track's next level, or null when it is maxed out. */
export function craftCost(track, level) {
  return level >= CRAFT_MAX ? null : track.costs[level];
}
/** Engine multipliers per level: thrust +12%, top speed +8%. */
export function thrustMult(level) { return 1.12 ** level; }
export function speedMult(level) { return 1.08 ** level; }
/** Laser multipliers per level: range +25%, cooldown −15%. */
export function laserRangeMult(level) { return 1 + 0.25 * level; }
export function laserCooldownMult(level) { return 0.85 ** level; }
/**
 * Forge a track's next level: deducts the ore, raises the level, and (hull)
 * raises max hull by 25 and heals 25. Returns the new level, or -1 when it
 * cannot be forged (maxed out or not enough ore).
 */
export function forge(ship, track) {
  const level = ship.craft[track.id] ?? 0;
  if (level >= CRAFT_MAX) return -1;
  const cost = track.costs[level];
  if (ship.ore < cost) return -1;
  ship.ore -= cost;
  ship.craft[track.id] = level + 1;
  if (track.id === 'hull') {
    ship.hullMax += 25;
    ship.hull = Math.min(ship.hullMax, ship.hull + 25);
  }
  return level + 1;
}
