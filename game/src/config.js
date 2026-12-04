// Every tuning number and colour in one place. The playfield is a fixed 1280x480 logical
// area; the renderer scales it to the window, so no rule depends on the screen size. The
// world itself is much bigger (WORLD 3200x2000) and the camera follows the ship.
export const VIEW = { width: 1280, height: 480 };
export const WORLD = { width: 3200, height: 2000 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 240, // px/s^2
  maxSpeed: 300,
  drag: 0.45, // velocity lost per second when not thrusting
  turn: 0, // the ship points along its velocity; no separate turning
  scanRange: 170,
  scanTime: 2.2, // seconds held near a planet to chart it
  scanMaxSpeed: 150, // the ship must be slower than this for a scan to progress
  dockRange: 90, // distance to the solar station that refuels
};

export const START = {
  fuel: 100,
  hull: 100,
  ore: 0,
  data: 0,
};

export const FUEL = {
  thrustPerSecond: 3.0, // fuel burned while thrusting
  scanCost: 2,
  shotCost: 0,
  lowWarning: 25,
};

export const HULL_HIT = 12; // hull lost on an asteroid collision
export const INVULNERABLE = 1.2; // seconds after a hit

export const ASTEROID = {
  count: 42,
  minRadius: 10,
  maxRadius: 30,
  speed: 26,
  oreChance: 0.55, // chance an asteroid drops ore when broken
  oreValue: 6, // ore units per pickup
};

export const ORE_PICKUP = { radius: 8, magnet: 130, collect: 26 };

/** The Seruni system: seven worlds to chart, each with its own resource and story. */
export const PLANETS = [
  { name: 'Aruna',   orbit: 330,  size: 34, color: '#e07840', dark: '#8a3d16', speed: 0.020, angle: 0.6,  kind: 'lava',  resource: 'Besi Vulkanik',  note: 'Lautan lava yang tenang — bijih besi murni di dataran basalt.' },
  { name: 'Bima',    orbit: 520,  size: 46, color: '#c94f5e', dark: '#6e2430', speed: 0.014, angle: 2.4,  kind: 'dust',  resource: 'Kristal Merah',  note: 'Badai debu merah menyembunyikan kristal yang berdenyut pelan.' },
  { name: 'Srikandi',orbit: 720,  size: 40, color: '#4fae8f', dark: '#1f5c48', speed: 0.011, angle: 4.2,  kind: 'ocean', resource: 'Alga Bio-Lume',  note: 'Samudra hijau berpendar — alga yang menyimpan cahaya bintang.' },
  { name: 'Mahesa',  orbit: 940,  size: 58, color: '#d8a24a', dark: '#7a5518', speed: 0.008, angle: 1.2,  kind: 'gas',   resource: 'Gas Helium-3',   note: 'Raksasa gas keemasan; awannya kaya Helium-3.' },
  { name: 'Candra',  orbit: 1150, size: 30, color: '#a8c8e8', dark: '#4a6a8a', speed: 0.006, angle: 5.3,  kind: 'ice',   resource: 'Es Air Murni',    note: 'Bulan es yang berkilau — air beku untuk koloni jauh.' },
  { name: 'Laras',   orbit: 1330, size: 36, color: '#9a7fd0', dark: '#4e3678', speed: 0.005, angle: 3.1,  kind: 'spore', resource: 'Spore Ungu',     note: 'Hutan spora ungu bernyanyi dalam frekuensi rendah.' },
  { name: 'Wisanggeni', orbit: 1500, size: 26, color: '#e8e8e8', dark: '#7a7a7a', speed: 0.004, angle: 0.1, kind: 'relic', resource: 'Relik Kuno',    note: 'Piringan batu kuno — peninggalan peradaban yang hilang.' },
];

/** Station workshop: spend mined ore (keys 1-4) while docked at Stasiun Surya. */
export const UPGRADES = [
  { key: '1', id: 'tank',    name: 'Tangki Cadangan', cost: 12, desc: 'Bahan bakar maks +50' },
  { key: '2', id: 'shield',  name: 'Perisai Lambung', cost: 12, desc: 'Lambung maks +50' },
  { key: '3', id: 'laser',   name: 'Laser Berat',     cost: 10, desc: 'Jangkauan +50%, tembak lebih cepat' },
  { key: '4', id: 'scanner', name: 'Pemindai Cepat',  cost: 10, desc: 'Pindai 2× lebih cepat' },
];

/** The golden comet: a rare bonus crossing the system. Fly through it for data + ore. */
export const COMET = { interval: 50, speed: 300, rewardData: 15, rewardOre: 10, collectRadius: 52 };

/** Side-mission anomalies: one appears about every 45 s, stays ~40 s, then fades. */
export const ANOMALY = {
  interval: 45, // seconds between spawns
  firstAt: 30, // the first anomaly appears ~30 s into a run
  lifetime: 40, // seconds before an unresolved anomaly fades away
  scanTime: 1.5, // hold E near a signal anomaly to resolve it
  scanRange: 110,
  debrisRadius: 44, // fly through a debris anomaly to collect it
  stormRadius: 60, // fly through a storm anomaly to ride it (costs hull)
  rewardSignalData: 20,
  rewardDebrisOre: 12,
  rewardStormData: 15,
  stormHullCost: 5,
};

/** Anomaly kinds, in spawn rotation order. */
export const ANOMALY_KINDS = [
  { kind: 'signal', name: 'Sinyal Misterius', hint: 'Dekati lalu tahan E untuk mengurai sinyal' },
  { kind: 'debris', name: 'Puing Kuno', hint: 'Terbang menembusnya untuk mengambil relik' },
  { kind: 'storm', name: 'Badai Magnetik', hint: 'Terbang menembusnya: +data, tapi lambung terkikis' },
];

/** The sun at the system's heart, and the solar refuelling station orbiting it. */
export const SUN = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 110 };
export const STATION = { orbit: 230, size: 16, speed: 0.03, angle: 3.8 };

export const SCORE = { perData: 10, perOre: 5, fuelBonus: 2, timePar: 420 };

export const PALETTE = {
  space: '#04060f',
  space2: '#0a1030',
  panel: 'rgba(8, 14, 34, 0.88)',
  panelEdge: '#2a3f66',
  text: '#e8eefc',
  muted: '#93a3c4',
  accent: '#57d6ff',
  gold: '#ffc857',
  green: '#6fe3a5',
  red: '#ff6b6b',
  orange: '#ff9f43',
  ship: '#e8eefc',
  flame: '#ffb347',
  log: '#b8c6e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'astra-cartographer.best';

/** Whether the first-run guide has been shown (this browser only). */
export const GUIDE_KEY = 'astra-cartographer.seen-guide';
