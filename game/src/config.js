// Every tuning number and colour in one place (playfield 1280x480, world 3200x2000).
export const VIEW = { width: 1280, height: 480 };
export const WORLD = { width: 3200, height: 2000 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 280, // px/s^2
  maxSpeed: 350,
  drag: 0.45, // velocity lost per second when not thrusting
  turn: 0,
  scanRange: 170,
  scanTime: 1.8, // seconds held near a planet to chart it
  scanMaxSpeed: 150,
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
  minRadius: 12,
  maxRadius: 36,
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

/** The golden comet: a rare bonus crossing the system. Fly through it for data + ore.
 * Its tail sheds +2 ore fragments every 0.7 s — chase them before they fade in 8 s.
 * Twenty-five seconds later its silver twin follows the mirrored diagonal. */
export const COMET = { interval: 50, twinGap: 25, speed: 300, rewardData: 15, rewardOre: 10, collectRadius: 52, fragOre: 2, fragEvery: 0.7, fragLife: 8 };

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

/** Suar Surya: fixed-cycle flare — 3 s warning, 8 s burn; a planet between ship and sun is shelter. */
export const FLARE = { period: 75, warnAt: 57, start: 60, duration: 8, damage: 4 };
export function flarePhase(t){const p=t%FLARE.period;return p>=FLARE.start&&p<FLARE.start+FLARE.duration?2:p>=FLARE.warnAt&&p<FLARE.start?1:0;}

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

/** The Kala system: three worlds past the warp gate, each with its own resource and story. */
export const KALA_PLANETS = [
  { name: 'Nara',   orbit: 420,  size: 36, color: '#7fe8ff', dark: '#2a7a9a', speed: 0.018, angle: 1.1,  kind: 'ice',   resource: 'Kristal Kala',  note: 'Kristal biru yang tumbuh dari es — menyimpan cahaya Bintang Kala.' },
  { name: 'Vayu',   orbit: 680,  size: 52, color: '#c78bfa', dark: '#5e2f8a', speed: 0.012, angle: 3.6,  kind: 'gas',   resource: 'Gas Badai',      note: 'Raksasa gas ungu; badai petirnya tak pernah berhenti.' },
  { name: 'Tara',   orbit: 980,  size: 30, color: '#ffd166', dark: '#8a6a1a', speed: 0.009, angle: 5.0,  kind: 'relic', resource: 'Cincin Kala',    note: 'Piringan cincin emas — peninggalan lain peradaban yang hilang.' },
];

/** Worlds to chart in total: seven in Seruni, three in Kala. */
export const TOTAL_PLANETS = PLANETS.length + KALA_PLANETS.length;

/** The warp gate: fly into it to cross between the Seruni and Kala systems. */
export const GATE = { x: 2960, y: 320, radius: 70 };

/** Difficulty modes, picked on the title screen and kept between visits. */
export const DIFFICULTY = {
  easy:   { id: 'easy',   label: 'MUDAH',  fuelBurn: 0.7, hullMax: 125, anomalyInterval: 35, cometMult: 1.25, desc: 'Bahan bakar irit, lambung kuat' },
  normal: { id: 'normal', label: 'NORMAL', fuelBurn: 1.0, hullMax: 100, anomalyInterval: 45, cometMult: 1.0,  desc: 'Seimbang — seperti biasa' },
  hard:   { id: 'hard',   label: 'SULIT',  fuelBurn: 1.4, hullMax: 80,  anomalyInterval: 60, cometMult: 0.8,  desc: 'Bahan bakar boros, lambung rapuh' },
};
export const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

/** Chained anomaly arcs: three-step story missions with escalating rewards. */
export const CHAIN_ARCS = [
  {
    id: 'penjaga', name: 'Sinyal Penjaga Kuno',
    steps: [
      { kind: 'signal', name: 'Sinyal Penjaga 1/3', hint: 'Dekati lalu tahan E untuk mengurai sinyal', data: 20, ore: 0 },
      { kind: 'signal', name: 'Sinyal Penjaga 2/3', hint: 'Sinyal berikutnya lebih kuat — tahan E', data: 30, ore: 0 },
      { kind: 'debris', name: 'Inti Penjaga 3/3', hint: 'Terbang menembusnya untuk mengambil inti', data: 0, ore: 18 },
    ],
    finalBonus: { data: 25, ore: 0 },
    finalText: 'Rantai selesai: Penjaga Kuno memberi peta bintangnya! +25 data.',
  },
  {
    id: 'armada', name: 'Puing Armada Hilang',
    steps: [
      { kind: 'debris', name: 'Puing Armada 1/3', hint: 'Terbang menembusnya untuk mengambil relik', data: 0, ore: 12 },
      { kind: 'signal', name: 'Sinyal Armada 2/3', hint: 'Dekati lalu tahan E untuk mengurai sinyal', data: 25, ore: 0 },
      { kind: 'storm', name: 'Badai Armada 3/3', hint: 'Terbang menembusnya: +data, tapi lambung terkikis', data: 15, ore: 0 },
    ],
    finalBonus: { data: 0, ore: 15 },
    finalText: 'Rantai selesai: kargo Armada Hilang ditemukan! +15 bijih.',
  },
  {
    id: 'badai', name: 'Badai Berantai',
    steps: [
      { kind: 'storm', name: 'Badai Berantai 1/3', hint: 'Terbang menembusnya: +data, tapi lambung terkikis', data: 15, ore: 0 },
      { kind: 'debris', name: 'Puing Badai 2/3', hint: 'Terbang menembusnya untuk mengambil relik', data: 0, ore: 16 },
      { kind: 'signal', name: 'Mata Badai 3/3', hint: 'Dekati lalu tahan E untuk mengurai sinyal', data: 35, ore: 0 },
    ],
    finalBonus: { data: 20, ore: 0 },
    finalText: 'Rantai selesai: mata badai menyerahkan datanya! +20 data.',
  },
];

/** Pirate drones: slow hunters guarding Bima and Mahesa; 3 laser hits wreck one. */
export const DRONES = {
  count: 2,
  homePlanets: [1, 3], // Bima and Mahesa
  speed: 70,
  aggroRange: 320,
  hitRange: 42,
  damage: 6,
  cooldown: 1.5, // seconds between a drone's shots
  hp: 3, // laser hits to destroy one
  oreReward: 8,
  respawn: 45, // seconds until a destroyed drone is replaced
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'astra-cartographer.best';

/** Whether the first-run guide has been shown (this browser only). */
export const GUIDE_KEY = 'astra-cartographer.seen-guide';

/** A saved run checkpoint (this browser only). */
export const SAVE_KEY = 'astra-cartographer.save';

/** The difficulty picked on the title screen (this browser only). */
export const DIFF_KEY = 'astra-cartographer.difficulty';

/** The Continue button on the title screen, in logical (1280x480) coordinates. */
export const TITLE_CONTINUE = { x: 440, y: 344, w: 400, h: 34 };

/** SERBU PENJAGA (Boss Rush): a second launch choice on the title screen —
 * press B or click the card to duel the Penjaga Relik at once, no charting.
 * The card sits in the empty left column of the title frame. */
export const RUSH = { key: 'B', label: 'SERBU PENJAGA' };
export const TITLE_RUSH = { x: 64, y: 300, w: 352, h: 116 };

/** PENJAGA KEDUA (r98): in a rush run the first guardian's fall raises a
 * second one — phase 2 from the start, faster orbit, fresh escorts. The
 * fallen guardian's core refills +40 fuel so the doubled duel stays
 * winnable on the same fuel gauge. */
export const RUSH2 = { hp: 9, refuel: 40, speedMult: 1.3 };

/** The final boss: "Penjaga Relik" (the Relic Guardian), guarding Tara in Kala. */
export const BOSS = {
  name: 'Penjaga Relik',
  hp: 9,
  radius: 34,
  orbit: 120, // distance from Tara it circles at
  speed: 0.5, // orbital speed (radians/s)
  damage: 8, // hull lost per boss shot
  award: 200, // score bonus for defeating it
  awakenRange: 420, // ship within this of Tara wakes it
  // Phases: 1 (hp 7-9) radial bursts; 2 (4-6) aimed bolts; 3 (1-3) both, faster.
  phase2Hp: 6, // hp <= 6 enters phase 2
  phase3Hp: 3, // hp <= 3 enters phase 3
  burstInterval: 2.2,
  burstSpeed: 120,
  aimTelegraph: 0.9, // seconds the aim line shows before the bolt fires
  aimSpeed: 260,
  aimInterval: 2.6,
  vulnerableMult: 2, // laser hits during a telegraph deal double damage
  renderScale: 2,
};

/** The Old Station in Kala: a derelict station drifting in the far south-west,
 * past Tara's orbit — far enough that the autopilot's routes never pass it.
 * Fly close and hold E to salvage it once per run: +18 ore, +10 data. */
export const OLD_STATION = { x: SUN.x - 1400, y: SUN.y + 800, size: 52, ore: 18, data: 10, salvageTime: 2, salvageRange: 110 };

/** The gravity vortex in Kala: a visible swirl that pulls the ship; crossing
 * its rim slingshots the ship tangentially and grants +12 data. */
export const VORTEX = {
  x: SUN.x - 360, // fixed point in Kala, between Nara's and Vayu's orbits
  y: SUN.y + 410,
  radius: 85, // the visible disc; the slingshot rim is radius + 30
  pullRange: 320, // the pull fades to zero at this distance
  pull: 260, // max pull acceleration (px/s^2), weaker than full thrust
  boost: 220, // tangential slingshot kick (px/s)
  data: 12, // data bonus per rim crossing
};

/** Asteroid Storm (Kala): rock field in a red ring; hull battered inside, shield absorbs one hit; 3 gold ores (+10) deep inside. */
export const ASTORM = { x: SUN.x - 900, y: SUN.y + 620, radius: 110, damage: 8, rocks: 9, oreValue: 10, ores: 3 };

/** Kapal Hantu (Seruni): hold E to board once — +25 ore, -1 hull (shield absorbs). */
export const GHOST = { x: SUN.x - 700, y: SUN.y - 550, size: 46, ore: 25, hullCost: 1, lootTime: 2, lootRange: 110 };

/** Kapal Kargo (Seruni): hold E to board once — +40 ore, -2 hull, 3 s (shield absorbs). */
export const CARGO = { x: SUN.x + 650, y: SUN.y + 515, size: 52, ore: 40, hullCost: 2, lootTime: 3, lootRange: 110 };

/** Menara Relai (Seruni): a derelict comms relay, its dish still turning —
 * hold E to board once. +30 ore, -1 hull, 4 s (shield absorbs): the dish
 * array is slow to align, so the hold is the longest of the three wrecks,
 * but the scrape is light — the best ore per hull, the worst ore per second. */
export const RELAY = { x: SUN.x - 650, y: SUN.y + 515, size: 48, ore: 30, hullCost: 1, lootTime: 4, lootRange: 110 };

/** Medan Ranjau (Kala): five red mines drifting in the far south-east,
 * off the autopilot's routes to Nara, Vayu and Tara. One laser hit pops
 * a mine: two +1 ore pickups spill out (+2 total). Flying into one costs
 * 12 hull, like an asteroid hit — the mine stays armed. */
export const MINE = { x: SUN.x + 1250, y: SUN.y + 600, radius: 14, ore: 2, offsets: [[0, 0], [-95, -55], [95, -60], [-75, 75], [85, 65]] };

/** Kapal Penambang (Kala): a derelict mining freighter drifting in the far
 * north-west, beyond Tara's orbit — 632 px clear of every autopilot leg.
 * Hold E to board once: +35 ore, -2 hull, 3 s (shield absorbs). */
export const MINER = { x: SUN.x - 1400, y: SUN.y - 800, size: 50, ore: 35, hullCost: 2, lootTime: 3, lootRange: 110 };

/** Depot Bahan Bakar (Kala): a derelict fuel tank in the far south, 605 px
 * clear of every autopilot leg (both RNG fields), 463 px from the storm.
 * Fly through it once: +40 fuel. Never in a rush run. */
export const DEPOT = { x: SUN.x - 575, y: SUN.y + 950, size: 48, fuel: 40, radius: 40 };

/** Galangan Darurat (Seruni): a derelict drydock frame due east of the sun,
 * the closest achievable point to the NE quadrant that satisfies every
 * fixed-object rule — 791 px from the gate, 626+ px from the wrecks.
 * No point in NE Seruni clears 600 px from the autopilot legs (best is
 * 370 px); this one keeps 340 px in seed 1 and 125+ px across seeds 1–12,
 * 3.1x the 40 px fly-through radius. Hull is not scored, so even a
 * fly-through could never change the end score. Fly through it once:
 * +25 hull. Never triggers in a rush run (rush never leaves Kala). */
export const DOCKYARD = { x: SUN.x + 1080, y: SUN.y + 60, size: 48, hull: 25, radius: 40 };

/** The Relic Guardian's escort drones: two small drones orbiting the boss.
 * They reuse the pirate drones' hull, shot and ore reward. */
export const BOSS_DRONES = {
  count: 2,
  orbit: 110, // distance from the boss they circle at (just outside its ring)
  speed: 0.9, // orbital speed (radians/s)
};

/** The codex: one lore entry per world, plus the gate, the comet and the guardian. */
export const CODEX = [
  { id: 'aruna', title: 'Aruna — Dunia Lava', text: 'Lautan lava Aruna tidak pernah benar-benar tenang. Para kartografer pertama mencatat bahwa bijih besinya murni karena gunung apinya meletus dalam irama — sekali setiap sebelas tahun, seperti detak jantung.' },
  { id: 'bima', title: 'Bima — Dunia Debu', text: 'Badai debu merah Bima menyembunyikan kristal yang berdenyut pelan. Konon, kristal itu adalah serpihan dari bulan yang hancur saat Seruni masih muda.' },
  { id: 'srikandi', title: 'Srikandi — Samudra Hijau', text: 'Samudra Srikandi berpendar hijau karena alga bio-lume yang menyimpan cahaya bintang di siang hari dan melepaskannya di malam hari. Airnya bisa diminum — dan bercahaya di dalam gelas.' },
  { id: 'mahesa', title: 'Mahesa — Raksasa Gas', text: 'Raksasa gas Mahesa menyimpan Helium-3 di awannya, bahan bakar yang membuat koloni jauh bisa bertahan. Badainya lebih besar dari seluruh planet Aruna.' },
  { id: 'candra', title: 'Candra — Bulan Es', text: 'Bulan es Candra adalah cermin Seruni: permukaannya yang mengilap memantulkan cahaya matahari ke sudut-sudut gelap sistem ini. Es air murninya cukup untuk seribu koloni.' },
  { id: 'laras', title: 'Laras — Hutan Spora', text: 'Hutan spora ungu Laras bernyanyi dalam frekuensi rendah — terlalu rendah untuk telinga manusia, tapi kapal yang lewat merekamnya sebagai musik. Para ilmuwan masih memperdebatkan apakah itu bahasa.' },
  { id: 'wisanggeni', title: 'Wisanggeni — Piringan Kuno', text: 'Piringan batu Wisanggeni adalah peninggalan peradaban yang hilang. Tidak ada yang tahu siapa yang mengukirnya — tapi ukirannya menunjukkan peta sepuluh dunia, termasuk tiga dunia yang belum ditemukan saat itu.' },
  { id: 'nara', title: 'Nara — Kristal Kala', text: 'Kristal Kala di Nara tumbuh dari es, dan setiap kristal menyimpan satu detik cahaya Bintang Kala. Mengumpulkannya terasa seperti mengumpulkan kenangan matahari.' },
  { id: 'vayu', title: 'Vayu — Raksasa Badai', text: 'Badai petir Vayu tidak pernah berhenti. Di tengah badai itu, gas yang terkumpul bisa mengisi tangki sebuah armada — kalau ada yang berani terbang cukup dekat.' },
  { id: 'tara', title: 'Tara — Cincin Emas', text: 'Cincin emas Tara adalah makam sekaligus perpustakaan. Di tengahnya bersemayam Penjaga Relik — makhluk terakhir dari peradaban yang mengukir Wisanggeni.' },
  { id: 'gate', title: 'Gerbang Warp', text: 'Gerbang ini lebih tua dari stasiun mana pun. Tidak ada yang membangunnya; ia ditemukan mengambang di timur laut Seruni, berdenyut seperti jantung yang menunggu.' },
  { id: 'comet', title: 'Komet Emas', text: 'Komet ini melintas setiap lima puluh detik — tidak, setiap lima puluh tahun. Waktu di sekitarnya berjalan aneh, dan para kartografer memanfaatkan itu untuk mengumpulkan data.' },
  { id: 'comet2', title: 'Komet Perak', text: 'Kembaran Komet Emas di diagonal berlawanan, dua puluh lima detik di belakangnya. Ada yang bilang keduanya satu komet yang sama, dilihat dari dua waktu berbeda.' },
  { id: 'guardian', title: 'Penjaga Relik', text: 'Penjaga terakhir dari peradaban cincin. Ia tidak menyerang karena benci, melainkan karena tugas: hanya kartografer yang layak yang boleh membaca cincin Kala.' },
  { id: 'station', title: 'Stasiun Tua', text: 'Stasiun Tua melayang di sabuk luar Kala, ditinggalkan awaknya entah kapan. Lambungnya berkarat dan satu panel suryanya patah — tapi gudangnya masih menyimpan bijih dan data. Bongkar dengan hati-hati.' },
  { id: 'minefield', title: 'Medan Ranjau', text: 'Ranjau-ranjau tua dari perang yang dilupakan, mengambang di sudut tenggara Kala. Laser bisa meledakkannya dari jauh — tiap ranjau meninggalkan dua bijih. Terbanglah pelan, atau jangan terbang ke sana sama sekali.' },
  { id: 'miner', title: 'Kapal Penambang', text: 'Kapal penambang tua yang ditinggalkan awaknya di barat laut Kala, jauh dari semua rute. Palka bijihnya retak tapi masih penuh — tiga puluh lima bijih menunggu siapa pun yang berani menaikinya, dengan harga dua titik lambung.' },
  { id: 'depot', title: 'Depot Bahan Bakar', text: 'Tangki bahan bakar tua yang ditinggalkan armada survei di selatan Kala, jauh dari semua rute. Empat puluh bahan bakar menunggu siapa pun yang terbang menembusnya — sekali saja, sebelum tangkinya kering.' },
  { id: 'dockyard', title: 'Galangan Darurat', text: 'Galangan darurat tua yang ditinggalkan armada perbaikan di timur Seruni — kru terakhir yang merawat kapal-kapal survei. Terbang menembus rangkanya dan lambungmu diperbaiki dua puluh lima titik, sekali saja, sebelum perancahnya runtuh.' },
];

/** Speedrun challenge: a run timer with par times, shown on the win screen. */
export const SPEEDRUN = {
  parSeruni: 300, // 5:00 to chart Seruni's seven worlds
  parTotal: 420, // 7:00 to chart all ten worlds
  bestKey: 'astra-cartographer.speedrun-best',
  toggleKey: 'astra-cartographer.speedrun',
};
