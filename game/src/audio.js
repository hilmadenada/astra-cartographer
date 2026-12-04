// Tiny synthesized sound effects (WebAudio, no files): scan chirps, pickups, hits, laser
// zaps and a win arpeggio — plus a slow generative ambient music loop (soft pads and
// sparse sparkles, no files, no network). Created lazily on the first user gesture so
// browsers allow it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicOn = false;
  let musicTimer = null;
  let musicBus = null;
  let chordIndex = 0;
  let nextChordAt = 0;
  let nextTwinkleAt = 0;

  // Two generative tracks: Seruni (bright Cmaj7-Am7-Fmaj7-G6 pads, pentatonic
  // sparkles) and Kala (darker Am-F-Dm-E, slower, minor-pentatonic sparkles,
  // heavier lowpass) — the track follows the system the ship is in.
  const TRACKS = {
    seruni: {
      chords: [
        [130.81, 164.81, 196.00, 246.94],
        [110.00, 130.81, 164.81, 196.00],
        [87.31, 130.81, 174.61, 220.00],
        [98.00, 146.83, 196.00, 246.94],
      ],
      twinkle: [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50],
      chordEvery: 4,
      filter: 900,
    },
    kala: {
      chords: [
        [110.00, 130.81, 164.81, 196.00],
        [87.31, 130.81, 174.61, 220.00],
        [73.42, 110.00, 146.83, 174.61],
        [82.41, 123.47, 164.81, 207.65],
      ],
      twinkle: [440.00, 523.25, 587.33, 659.25, 783.99],
      chordEvery: 5,
      filter: 600,
    },
  };
  let track = 'seruni';
  let filterNode = null;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slide = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // One soft pad note: two slightly detuned oscillators with a slow swell in and out.
  function padNote(freq, t0, dur, vol) {
    const c = ctx;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 1.6);
    gain.gain.setValueAtTime(vol, Math.max(t0 + 1.7, t0 + dur - 1.6));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    gain.connect(musicBus);
    for (const detune of [1, 1.005]) {
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * detune, t0);
      osc.connect(gain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }
  }

  // One high sparkle: a sine note that blooms and fades over ~2 s.
  function twinkleNote(freq, t0) {
    const c = ctx;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.035, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
    osc.connect(gain).connect(musicBus);
    osc.start(t0);
    osc.stop(t0 + 2);
  }

  // Look-ahead scheduler: every 400 ms, queue whatever starts in the next second.
  function scheduleMusic() {
    if (!musicOn || !ctx) return;
    const t = TRACKS[track];
    const now = ctx.currentTime;
    if (nextChordAt < now + 1.0) {
      const chord = t.chords[chordIndex % t.chords.length];
      chordIndex += 1;
      const t0 = Math.max(now + 0.05, nextChordAt);
      for (const f of chord) padNote(f, t0, 5.2, 0.045);
      nextChordAt = t0 + t.chordEvery;
    }
    if (nextTwinkleAt < now + 1.0) {
      const t0 = Math.max(now + 0.05, nextTwinkleAt);
      twinkleNote(t.twinkle[Math.floor(Math.random() * t.twinkle.length)], t0);
      nextTwinkleAt = t0 + 2 + Math.random() * 3;
    }
  }

  function startMusic() {
    if (musicOn) return;
    const c = ensure();
    if (!c) return;
    musicOn = true;
    musicBus = c.createGain();
    musicBus.gain.value = muted ? 0 : 1;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = TRACKS[track].filter;
    filterNode = filter;
    musicBus.connect(filter);
    filter.connect(c.destination);
    nextChordAt = c.currentTime + 0.1;
    nextTwinkleAt = c.currentTime + 1.5;
    musicTimer = setInterval(scheduleMusic, 400);
  }

  /** Switch the music track to the system the ship is in ('seruni' or 'kala'). */
  function setSystem(id) {
    const next = id === 'kala' ? 'kala' : 'seruni';
    if (next === track) return;
    track = next;
    chordIndex = 0;
    if (ctx) nextChordAt = ctx.currentTime + 0.1;
    if (filterNode && ctx) filterNode.frequency.setTargetAtTime(TRACKS[track].filter, ctx.currentTime, 0.5);
  }

  return {
    unlock() { ensure(); startMusic(); },
    setSystem,
    /** The music track currently playing ('seruni' or 'kala'). */
    track() { return track; },
    toggleMute() {
      muted = !muted;
      if (musicBus) musicBus.gain.value = muted ? 0 : 1;
      return muted;
    },
    isMuted() { return muted; },
    isMusicPlaying() { return musicOn && ctx !== null && !muted; },
    scan() { tone(880, 0.12, 'sine', 0.12); tone(1320, 0.16, 'sine', 0.1, 0.09); },
    pickup() { tone(660, 0.08, 'triangle', 0.12); tone(990, 0.1, 'triangle', 0.1, 0.06); },
    hit() { tone(140, 0.25, 'sawtooth', 0.16, 0, -80); },
    fire() { tone(920, 0.07, 'square', 0.05, 0, -500); },
    breakRock() { tone(220, 0.14, 'triangle', 0.12, 0, -120); },
    dock() { tone(520, 0.1, 'sine', 0.1); tone(780, 0.14, 'sine', 0.1, 0.08); },
    fuelLow() { tone(330, 0.18, 'square', 0.08); tone(330, 0.18, 'square', 0.08, 0.22); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.12, i * 0.11)); },
    buy() { tone(660, 0.09, 'triangle', 0.13); tone(880, 0.09, 'triangle', 0.13, 0.07); tone(1320, 0.16, 'sine', 0.11, 0.14); },
    comet() { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.14, 'sine', 0.09, i * 0.06)); },
    anomaly() { [392, 523, 659].forEach((f, i) => tone(f, 0.18, 'sine', 0.1, i * 0.08)); },
    over() { [392, 311, 233].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.16)); },
  };
}
