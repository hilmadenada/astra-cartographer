// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between five screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the star system. ?shot=start|play|survey|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, DIFF_KEY, GUIDE_KEY, SAVE_KEY, SPEEDRUN, STEP, TITLE_CONTINUE, TITLE_RUSH } from './config.js';
import { dailyBest, dailyBrief, dailyClock, dailyComplete, dailyCountdown, dailyGoalText, dailyKey, dailyMarkDone, dailyProgress, dailySaveBest, dailyStreak, dailySummary } from './daily.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ANOMALY, EVENT_BOSS, EVENT_BOSS_DEFEAT, EVENT_BOSS_HIT, EVENT_BREAK, EVENT_BUY, EVENT_COMET, EVENT_DOCK, EVENT_DRONE, EVENT_DRONE_HIT, EVENT_FIRE, EVENT_FUEL_LOW, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_SALVAGE, EVENT_SCAN, EVENT_VORTEX, EVENT_WARP, EVENT_WIN } from './world.js';
import { ACTION_CODEX, ACTION_CONFIRM, ACTION_CONTINUE, ACTION_CRAFT, ACTION_DAILY, ACTION_MUTE, ACTION_PAUSE, ACTION_RUSH, ACTION_SCAN, ACTION_SPEEDRUN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
// Test hook: ?anomaly=fast makes the first side mission appear after 2 s.
const anomalyFast = params.get('anomaly') === 'fast';

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** The difficulty picked on the title screen, kept between visits. */
function readDifficulty() {
  try {
    const d = window.localStorage.getItem(DIFF_KEY);
    return d === 'easy' || d === 'hard' ? d : 'normal';
  } catch {
    return 'normal';
  }
}
function saveDifficulty(id) {
  try {
    window.localStorage.setItem(DIFF_KEY, id);
  } catch {
    // Storage off: the choice lasts this visit only.
  }
}

/** A run checkpoint: read, written every few seconds of play, cleared on a win. */
function readSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const save = JSON.parse(raw);
    return save && save.v === 1 ? save : null;
  } catch {
    return null;
  }
}
function saveSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage off: no checkpoint this visit.
  }
}
function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}

let world = createWorld(createRandom(seed), { difficulty: readDifficulty() });
const renderer = createRenderer(canvas);
const audio = createAudio();
// Debug handles for the automated playtest (harmless in normal play).
window.__world = world;
window.__audio = audio;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function readGuide() {
  try {
    return window.localStorage.getItem(GUIDE_KEY) === '1';
  } catch {
    return true; // Storage off: never show the guide rather than nagging every run.
  }
}

function saveGuide() {
  try {
    window.localStorage.setItem(GUIDE_KEY, '1');
  } catch {
    // Storage off: the guide shows again next visit; harmless.
  }
}

/** The speedrun toggle on the title screen, kept between visits. */
function readSpeedrun() {
  try {
    return window.localStorage.getItem(SPEEDRUN.toggleKey) === '1';
  } catch {
    return false;
  }
}
function saveSpeedrun(v) {
  try {
    window.localStorage.setItem(SPEEDRUN.toggleKey, v ? '1' : '0');
  } catch {
    // Storage off: the toggle lasts this visit only.
  }
}

/** The best speedrun time for one difficulty, in seconds (0 = none yet). */
function readBestSpeedrun(diffId) {
  try {
    return Number.parseInt(window.localStorage.getItem(`${SPEEDRUN.bestKey}:${diffId}`) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBestSpeedrun(value, diffId) {
  try {
    window.localStorage.setItem(`${SPEEDRUN.bestKey}:${diffId}`, String(value));
  } catch {
    // Storage off: the best time lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(scene.screen, world.state, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let difficulty = readDifficulty();
  let speedrun = readSpeedrun();
  let bestSpeedrun = readBestSpeedrun(difficulty);
  // The daily challenge: today's brief while a daily run is on, else null.
  let daily = null;
  let dailyBestToday = dailyBest(window.localStorage, dailyKey(new Date()));
  let dailyStreakToday = dailyStreak(window.localStorage, dailyKey(new Date()));
  let codexOpen = false;
  let save = readSave();
  let accumulator = 0;
  let last = performance.now();
  let scanQueued = false;
  // A checkpoint is written every few seconds of play (and the run's save is
  // cleared on a win, so Continue never offers a finished run).
  let saveTimer = 0;
  // First-run guide: shown once, over the play screen, until Space / click or 15 s.
  let guide = false;
  let guideTime = 0;
  // Debug handle for the automated playtest (harmless in normal play).
  window.__ui = {
    get codexOpen() { return codexOpen; },
    get craftOpen() { return world.state.craftOpen; },
    get speedrun() { return speedrun; },
    get bestSpeedrun() { return bestSpeedrun; },
    get daily() { return daily; },
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function dismissGuide() {
    guide = false;
    saveGuide();
    announce('Playing. Chart all seven worlds of the Seruni system.');
  }

  function startGame() {
    world.setDifficulty(difficulty);
    world.setSpeedrun(speedrun);
    world.setRush(false);
    world.reset();
    clearSave();
    save = null;
    saveTimer = 0;
    accumulator = 0;
    scanQueued = false;
    guide = !readGuide();
    guideTime = 0;
    if (anomalyFast) world.state.anomalyTimer = 2;
    screen = SCREEN_PLAY;
    announce(guide ? 'Panduan awal. Tekan Spasi atau klik untuk mulai bermain.' : 'Playing. Chart all ten worlds of the Seruni and Kala systems.');
  }

  function continueGame() {
    if (!save) return;
    if (!world.loadSave(save)) {
      save = null;
      clearSave();
      announce('Checkpoint tidak bisa dibaca — mulai dari awal.');
      return;
    }
    saveTimer = 0;
    accumulator = 0;
    scanQueued = false;
    guide = false;
    if (anomalyFast) world.state.anomalyTimer = 2;
    screen = SCREEN_PLAY;
    announce('Perjalanan dilanjutkan. Chart the remaining worlds.');
  }

  /** A fresh world from one seed, so a daily run plays the same system for everyone that day. */
  function freshWorld(seedValue) {
    world = createWorld(createRandom(seedValue), { difficulty });
    window.__world = world;
  }

  /** Start today's daily challenge: a fresh world from the day's seed, normal rules, daily target. */
  function startDaily() {
    daily = dailyBrief(dailyKey(new Date()));
    dailyBestToday = dailyBest(window.localStorage, daily.key);
    dailyStreakToday = dailyStreak(window.localStorage, daily.key);
    freshWorld(daily.seed);
    world.setDifficulty(difficulty);
    world.setSpeedrun(false);
    world.reset();
    clearSave();
    save = null;
    saveTimer = 0;
    accumulator = 0;
    scanQueued = false;
    guide = !readGuide();
    guideTime = 0;
    if (anomalyFast) world.state.anomalyTimer = 2;
    screen = SCREEN_PLAY;
    announce(`Tantangan harian ${daily.label}: ${dailyGoalText(daily)}`);
  }

  /** Start a SERBU PENJAGA run: straight into the boss duel in Kala — no
   * charting, no guide, no checkpoint. Like a daily run it clears the saved
   * main-run checkpoint. */
  function startRush() {
    daily = null;
    world.setDifficulty(difficulty);
    world.setSpeedrun(false);
    world.setRush(true);
    world.reset();
    clearSave();
    save = null;
    saveTimer = 0;
    accumulator = 0;
    scanQueued = false;
    guide = false;
    screen = SCREEN_PLAY;
    announce('Serbu Penjaga — dua penjaga menanti. Kalahkan keduanya sebelum bahan bakar habis.');
  }

  /** Bank a daily run's score as today's best, when it beats it. */
  function bankDailyBest() {
    if (!daily) return;
    if (world.state.score > dailyBestToday) {
      dailyBestToday = world.state.score;
      dailySaveBest(window.localStorage, daily.key, dailyBestToday);
    }
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    bankDailyBest();
    audio.over();
    announce(`Mission failed. Score ${world.state.score}. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_WIN;
    clearSave();
    save = null;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    // A speedrun win records the best time for this difficulty.
    if (world.state.speedrun) {
      const t = Math.floor(world.state.time);
      const prev = readBestSpeedrun(world.state.difficulty);
      if (prev === 0 || t < prev) {
        bestSpeedrun = t;
        saveBestSpeedrun(t, world.state.difficulty);
      }
    }
    // A daily win banks today's best, marks the day finished and grows the streak.
    if (daily) {
      bankDailyBest();
      dailyMarkDone(window.localStorage, daily.key);
      dailyStreakToday = dailyStreak(window.localStorage, daily.key);
    }
    audio.win();
    announce(world.state.rush
      ? `Kedua Penjaga tumbang! Skor ${world.state.score}.`
      : daily
      ? `Tantangan harian selesai! Skor ${world.state.score}. Terbaik hari ini ${dailyBestToday}. Streak ${dailyStreakToday} hari.`
      : `Star chart complete! Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (guide) {
      // While the first-run guide is up, only Space / Enter dismisses it.
      if (actions & ACTION_CONFIRM) dismissGuide();
      return;
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CODEX) {
      codexOpen = !codexOpen;
      announce(codexOpen ? 'Codex dibuka.' : 'Codex ditutup.');
    }
    if (codexOpen) return; // While the codex is open, nothing else responds.
    // The salvage-craft panel (U) opens anywhere mid-run; keys 5-7 forge inside it.
    if (actions & ACTION_CRAFT && screen === SCREEN_PLAY) {
      world.state.craftOpen = !world.state.craftOpen;
      announce(world.state.craftOpen ? 'Bengkel Salvage dibuka — tekan 5/6/7 untuk menempa.' : 'Bengkel Salvage ditutup.');
    }
    if (actions & ACTION_SCAN) scanQueued = true;
    // On the title screen, keys 1-3 pick a difficulty and launch at it;
    // R toggles the speedrun challenge; C resumes the saved checkpoint.
    if (screen === SCREEN_TITLE) {
      const buy = input.takeBuy();
      if (buy === '1' || buy === '2' || buy === '3') {
        difficulty = buy === '1' ? 'easy' : buy === '3' ? 'hard' : 'normal';
        saveDifficulty(difficulty);
        bestSpeedrun = readBestSpeedrun(difficulty);
        audio.unlock();
        startGame();
        return;
      }
      if (actions & ACTION_DAILY) {
        audio.unlock();
        startDaily();
        return;
      }
      if (actions & ACTION_RUSH) {
        audio.unlock();
        startRush();
        return;
      }
      if (actions & ACTION_SPEEDRUN) {
        speedrun = !speedrun;
        saveSpeedrun(speedrun);
        bestSpeedrun = readBestSpeedrun(difficulty);
        announce(speedrun ? 'Speedrun aktif — par total 7:00.' : 'Speedrun nonaktif.');
      }
      if ((actions & ACTION_CONTINUE) && save) {
        audio.unlock();
        continueGame();
        return;
      }
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (guide) {
      dismissGuide();
      return;
    }
    if (codexOpen) {
      codexOpen = false;
      announce('Codex ditutup.');
      return;
    }
    if (screen === SCREEN_TITLE) {
      audio.unlock();
      // The rush card launches a boss duel; Continue resumes the checkpoint; anywhere else starts fresh.
      if (click.x >= TITLE_RUSH.x && click.x <= TITLE_RUSH.x + TITLE_RUSH.w
        && click.y >= TITLE_RUSH.y && click.y <= TITLE_RUSH.y + TITLE_RUSH.h) {
        startRush();
      } else if (save
        && click.x >= TITLE_CONTINUE.x && click.x <= TITLE_CONTINUE.x + TITLE_CONTINUE.w
        && click.y >= TITLE_CONTINUE.y && click.y <= TITLE_CONTINUE.y + TITLE_CONTINUE.h) {
        continueGame();
      } else {
        startGame();
      }
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
      audio.unlock();
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // Click a planet to target it; anywhere else sets an autopilot waypoint.
    const wx = click.x + world.state.camera.x;
    const wy = click.y + world.state.camera.y;
    let hit = -1;
    world.state.planets.forEach((p, i) => {
      if (Math.hypot(wx - p.x, wy - p.y) < p.size + 22) hit = i;
    });
    if (hit >= 0) {
      world.state.targetPlanet = hit;
      world.state.waypoint = { x: world.state.planets[hit].x, y: world.state.planets[hit].y };
      announce(`Target: ${world.state.planets[hit].name}. Fly close and press E to scan.`);
    } else {
      world.state.targetPlanet = -1;
      world.state.waypoint = { x: wx, y: wy };
    }
  }

  function playEvents(events) {
    if (events & EVENT_SCAN) audio.scan();
    if (daily && (events & EVENT_SCAN)) world.log(dailySummary(daily, dailyProgress(world.state)));
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.ship.hull <= 30 ? 'Hull critical!' : 'Asteroid hit!');
    }
    if (events & EVENT_FIRE) audio.fire();
    if (events & EVENT_BREAK) audio.breakRock();
    if (events & EVENT_DOCK) audio.dock();
    if (events & EVENT_FUEL_LOW) audio.fuelLow();
    if (events & EVENT_BUY) { audio.buy(); announce('Upgrade terpasang!'); }
    if (events & EVENT_COMET) { audio.comet(); announce('Komet Emas ditangkap!'); }
    if (events & EVENT_VORTEX) { audio.comet(); announce('Pusaran Gravitasi! Slingshot +12 data.'); }
    if (events & EVENT_ANOMALY) { audio.anomaly(); announce('Anomali diselesaikan! Bonus masuk.'); }
    if (events & EVENT_SALVAGE) { audio.anomaly(); announce('Stasiun Tua dibongkar! +18 bijih, +10 data.'); }
    if (events & EVENT_WARP) { audio.comet(); announce(`Gerbang Warp! Memasuki Sistem ${world.state.systemName}.`); }
    if (events & EVENT_DRONE) { audio.breakRock(); announce('Drone bajak laut hancur! +8 bijih.'); }
    if (events & EVENT_DRONE_HIT) { audio.hit(); announce('Drone menembak! Lambung -6.'); }
    if (events & EVENT_BOSS) { audio.anomaly(); announce('Penjaga Relik terbangun! Kalahkan dengan laser.'); }
    if (events & EVENT_BOSS_HIT) { audio.hit(); announce('Penjaga Relik menembak! Lambung -8.'); }
    if (events & EVENT_BOSS_DEFEAT) { audio.comet(); announce('Penjaga Relik dikalahkan! +200 skor.'); }
  }

  function step() {
    if (guide) return; // The world waits while the first-run guide is up.
    if (codexOpen && screen === SCREEN_PLAY) return; // The world waits while the codex is open.
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { thrust: { x: 0, y: 0 }, firing: false, fireAt: null, scan: false, click: null }, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const pointer = input.pointer;
    const controls = {
      thrust: input.thrust(),
      firing: input.firing(),
      fireAt: { x: pointer.x + world.state.camera.x, y: pointer.y + world.state.camera.y },
      scan: scanQueued,
      buy: input.takeBuy(),
      click: null,
    };
    scanQueued = false;
    const events = world.step(STEP, controls, false);
    playEvents(events);
    if (events & EVENT_WIN) winGame();
    else if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(world.state.ship.hull <= 30 ? 'Hull critical!' : 'Asteroid hit!');
    // A daily run is won the moment its target is met, not at ten worlds.
    if (daily && screen === SCREEN_PLAY && !world.state.over && !world.state.won) {
      const prog = dailyProgress(world.state);
      if (dailyComplete(prog, daily)) {
        world.state.won = true;
        world.state.score = world.score() + daily.bonus;
        winGame();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dtMs = now - last;
    last = now;
    accumulator += Math.min(dtMs / 1000, MAX_FRAME);
    if (guide) {
      guideTime += dtMs / 1000;
      if (guideTime >= 15) dismissGuide();
    }
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Checkpoint autosave while playing: the run survives a closed tab.
    // A rush run never writes one, so it can never overwrite the main run.
    if (screen === SCREEN_PLAY && !world.state.rush && !world.state.over && !world.state.won) {
      saveTimer += dtMs / 1000;
      if (saveTimer >= 5) {
        saveTimer = 0;
        save = world.serialize();
        saveSave(save);
      }
    }
    world.state.guide = guide;
    // The music follows the system: Seruni's bright track, Kala's darker one.
    audio.setSystem(world.state.system);
    const present = new Date();
    const today = dailyBrief(dailyKey(present));
    const left = dailyCountdown(present);
    renderer.draw(screen, world.state, best, {
      difficulty, save, speedrun, codexOpen, bestSpeedrun: bestSpeedrun || null,
      daily, today, todayBest: dailyBestToday, todayStreak: dailyStreakToday,
      dailyLeft: left, dailyClock: dailyClock(left),
    });
  }

  // Leaving the tab pauses a running game rather than letting it drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Astra Cartographer. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
