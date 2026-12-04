// All painting: the starfield, the Seruni system, the ship, the HUD bar, the discovery-log
// panel, the minimap and the title / pause / end screens. One canvas, fixed 1280x480 logical
// size, scaled to the window by CSS. Pure drawing: it reads state, changes nothing.
import { BOSS, CODEX, DIFFICULTY_ORDER, SHIP, SPEEDRUN, SUN, TITLE_CONTINUE, UPGRADES, VIEW, WORLD, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL_X = 980;
const HUD_H = 38;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.space2);
    g.addColorStop(1, PALETTE.space);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const cam = state.camera;
    // A far layer of big, soft stars that barely moves with the camera.
    for (const s of state.starsFar || []) {
      let x = (s.x - cam.x * 0.06) % VIEW.width;
      let y = (s.y - cam.y * 0.06) % VIEW.height;
      if (x < 0) x += VIEW.width;
      if (y < 0) y += VIEW.height;
      const tw = 0.4 + 0.3 * Math.sin(state.time * 0.9 + s.tw);
      ctx.globalAlpha = tw * 0.28;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of state.stars) {
      const par = 0.15 + s.layer * 0.22;
      let x = (s.x - cam.x * par) % VIEW.width;
      let y = (s.y - cam.y * par) % VIEW.height;
      if (x < 0) x += VIEW.width;
      if (y < 0) y += VIEW.height;
      const tw = 0.55 + 0.45 * Math.sin(state.time * 1.5 + s.tw);
      ctx.globalAlpha = tw * (0.4 + s.layer * 0.25);
      ctx.fillStyle = s.layer === 2 ? '#cfe0ff' : '#ffffff';
      ctx.fillRect(x, y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // Three distant nebulae in different hues, fixed to the world so they parallax slowly.
    const nebs = [
      { dx: 0, dy: 0, r: 260, c: '90, 60, 160', a: 0.20 },
      { dx: 620, dy: 260, r: 220, c: '30, 120, 130', a: 0.16 },
      { dx: 1150, dy: -140, r: 200, c: '170, 60, 110', a: 0.13 },
    ];
    for (const n of nebs) {
      const nx = (700 + n.dx - cam.x * 0.08) % (VIEW.width + 600) - 300;
      const ny = (120 + n.dy - cam.y * 0.08) % (VIEW.height + 400) - 200;
      const neb = ctx.createRadialGradient(nx, ny, 10, nx, ny, n.r);
      neb.addColorStop(0, `rgba(${n.c}, ${n.a})`);
      neb.addColorStop(1, `rgba(${n.c}, 0)`);
      ctx.fillStyle = neb;
      ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
    }
    // Two distant spiral galaxies: tiny glowing cores with a faint tilted disc.
    for (const [gx, gy, gr] of [[1050, 90, 14], [240, 400, 10]]) {
      const x = (gx - cam.x * 0.05) % (VIEW.width + 200) - 100;
      const y = (gy - cam.y * 0.05) % (VIEW.height + 120) - 60;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.fillStyle = 'rgba(200, 210, 255, 0.20)';
      ctx.beginPath();
      ctx.ellipse(0, 0, gr * 2.2, gr * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240, 244, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, gr * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // A few bright stars get a cross flare so the field sparkles.
    for (const s of state.stars) {
      if (s.layer !== 2 || s.size < 1.6) continue;
      const par = 0.15 + s.layer * 0.22;
      let x = (s.x - cam.x * par) % VIEW.width;
      let y = (s.y - cam.y * par) % VIEW.height;
      if (x < 0) x += VIEW.width;
      if (y < 0) y += VIEW.height;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(state.time * 2 + s.tw);
      ctx.strokeStyle = '#cfe0ff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Screen-shake offsets (visual only): trauma^2, summed sines so it never buzzes.
  let shx = 0;
  let shy = 0;

  function toScreen(state, x, y) {
    return { x: x - state.camera.x + shx, y: y - state.camera.y + shy };
  }

  /** '#rrggbb' + alpha -> rgba() string. */
  function hexA(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  /** Surface detail per world kind, clipped to the planet disc. */
  function drawPlanetSurface(p, pos) {
    const s = p.size;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, s, 0, Math.PI * 2);
    ctx.clip();
    if (p.kind === 'lava') {
      // Glowing lava cracks.
      ctx.strokeStyle = 'rgba(255, 220, 120, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos.x - s * 0.7, pos.y - s * 0.1);
      ctx.lineTo(pos.x - s * 0.2, pos.y + s * 0.25);
      ctx.lineTo(pos.x + s * 0.3, pos.y - s * 0.2);
      ctx.lineTo(pos.x + s * 0.75, pos.y + s * 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x - s * 0.4, pos.y - s * 0.7);
      ctx.lineTo(pos.x - s * 0.1, pos.y - s * 0.35);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(pos.x + s * 0.45, pos.y + s * 0.55, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'dust') {
      // Horizontal dust bands.
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(pos.x - s, pos.y - s * 0.45, s * 2, s * 0.22);
      ctx.fillRect(pos.x - s, pos.y + s * 0.15, s * 2, s * 0.3);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(pos.x - s, pos.y - s * 0.15, s * 2, s * 0.14);
    } else if (p.kind === 'ocean') {
      // Bioluminescent dots on the green sea.
      ctx.fillStyle = 'rgba(190, 255, 220, 0.8)';
      for (const [dx, dy, r] of [[-0.35, 0.2, 3], [0.3, -0.3, 2.5], [0.1, 0.45, 2], [0.5, 0.25, 1.8], [-0.1, -0.55, 2.2]]) {
        ctx.beginPath();
        ctx.arc(pos.x + dx * s, pos.y + dy * s, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.beginPath();
      ctx.arc(pos.x - s * 0.3, pos.y + s * 0.2, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'gas') {
      // Cream bands across the giant.
      ctx.fillStyle = 'rgba(255, 240, 200, 0.28)';
      ctx.fillRect(pos.x - s, pos.y - s * 0.55, s * 2, s * 0.2);
      ctx.fillRect(pos.x - s, pos.y + s * 0.05, s * 2, s * 0.26);
      ctx.fillStyle = 'rgba(120, 70, 20, 0.30)';
      ctx.beginPath();
      ctx.ellipse(pos.x + s * 0.25, pos.y + s * 0.45, s * 0.3, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ice') {
      // Bright craters on the ice moon.
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const [dx, dy, r] of [[-0.3, -0.2, 4], [0.35, 0.15, 3], [0.05, 0.5, 2.5], [-0.5, 0.4, 2]]) {
        ctx.beginPath();
        ctx.arc(pos.x + dx * s, pos.y + dy * s, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      ctx.arc(pos.x + s * 0.3, pos.y - s * 0.35, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spore') {
      // Glowing purple spores.
      ctx.fillStyle = 'rgba(230, 180, 255, 0.85)';
      for (const [dx, dy, r] of [[-0.4, 0.1, 3], [0.25, -0.35, 2.5], [0.45, 0.3, 2], [-0.05, 0.5, 1.8], [0.1, -0.05, 2.6]]) {
        ctx.beginPath();
        ctx.arc(pos.x + dx * s, pos.y + dy * s, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'relic') {
      // Concentric carved rings of the ancient disc.
      ctx.strokeStyle = 'rgba(90, 90, 90, 0.6)';
      ctx.lineWidth = 2;
      for (const rr2 of [0.35, 0.65, 0.9]) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, s * rr2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60, 60, 60, 0.5)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(pos.x - s * 0.3, pos.y + s * 0.2, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWorld(state) {
    const cam = state.camera;
    // Trauma-based shake for this frame (decays in the world step).
    const sh = state.shake || 0;
    shx = sh * sh * 11 * Math.sin(state.time * 47);
    shy = sh * sh * 11 * Math.sin(state.time * 39 + 1.7);
    // Orbit paths.
    ctx.strokeStyle = 'rgba(140, 170, 220, 0.13)';
    ctx.lineWidth = 1;
    for (const p of state.planets) {
      const c = toScreen(state, SUN.x, SUN.y);
      ctx.beginPath();
      ctx.arc(c.x, c.y, p.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The sun, with a breathing glow — gold in Seruni, ember-red in Kala.
    const sun = toScreen(state, SUN.x, SUN.y);
    const pulse = 1 + 0.03 * Math.sin(state.time * 0.8);
    const sunColor = state.sunColor || '#ffc857';
    const glow = ctx.createRadialGradient(sun.x, sun.y, SUN.radius * 0.4, sun.x, sun.y, SUN.radius * 2.1 * pulse);
    glow.addColorStop(0, hexA(sunColor, 0.55));
    glow.addColorStop(0.5, hexA(sunColor, 0.18));
    glow.addColorStop(1, hexA(sunColor, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - SUN.radius * 2.2, sun.y - SUN.radius * 2.2, SUN.radius * 4.4, SUN.radius * 4.4);
    const sg = ctx.createRadialGradient(sun.x - 20, sun.y - 20, 10, sun.x, sun.y, SUN.radius);
    sg.addColorStop(0, '#fff3c4');
    sg.addColorStop(0.55, sunColor);
    sg.addColorStop(1, hexA(sunColor, 0.9));
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, SUN.radius, 0, Math.PI * 2);
    ctx.fill();
    // Solar flares: rotating spikes whose length breathes with time.
    ctx.strokeStyle = hexA(sunColor, 0.5);
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + state.time * 0.15;
      const len = SUN.radius + 14 + 12 * Math.sin(state.time * 1.3 + i * 2.1);
      ctx.beginPath();
      ctx.moveTo(sun.x + Math.cos(a) * (SUN.radius - 6), sun.y + Math.sin(a) * (SUN.radius - 6));
      ctx.lineTo(sun.x + Math.cos(a) * len, sun.y + Math.sin(a) * len);
      ctx.stroke();
    }

    // The warp gate: a swirling ring at the north-east corner, the door to Kala.
    {
      const g = toScreen(state, state.gate.x, state.gate.y);
      const swirl = 1 + 0.12 * Math.sin(state.time * 2.4);
      ctx.strokeStyle = 'rgba(87, 214, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 8]);
      ctx.lineDashOffset = -state.time * 40;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 46 * swirl, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 34 * swirl, 0, Math.PI * 2);
      ctx.stroke();
      const gg = ctx.createRadialGradient(g.x, g.y, 2, g.x, g.y, 46);
      gg.addColorStop(0, 'rgba(87, 214, 255, 0.35)');
      gg.addColorStop(1, 'rgba(87, 214, 255, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9fd8ef';
      ctx.fillText(state.system === 'seruni' ? '✦ GERBANG WARP → KALA' : '✦ GERBANG WARP → SERUNI', g.x, g.y - 56);
      ctx.textAlign = 'left';
    }

    // Solar station — it orbits Seruni's sun only, so it shows in Seruni alone.
    if (state.system === 'seruni') {
      const st = toScreen(state, state.station.x, state.station.y);
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(state.time * 0.4);
      ctx.fillStyle = '#9fb6dd';
      ctx.fillRect(-16, -3, 32, 6);
      ctx.fillStyle = '#57d6ff';
      ctx.fillRect(-26, -8, 10, 16);
      ctx.fillRect(16, -8, 10, 16);
      ctx.restore();
      ctx.fillStyle = '#57d6ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 10px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9fd8ef';
      ctx.fillText('STASIUN SURYA', st.x, st.y + 30);
      ctx.textAlign = 'left';
    }

    // Planets.
    for (const p of state.planets) {
      const pos = toScreen(state, p.x, p.y);
      if (pos.x < -120 || pos.x > VIEW.width + 120 || pos.y < -120 || pos.y > VIEW.height + 120) continue;
      if (p.name === 'Mahesa') {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(-0.35);
        ctx.strokeStyle = 'rgba(216, 162, 74, 0.55)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.55, p.size * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // Atmosphere halo in the world's own colour.
      const halo = ctx.createRadialGradient(pos.x, pos.y, p.size * 0.9, pos.x, pos.y, p.size * 1.45);
      halo.addColorStop(0, 'rgba(255,255,255,0)');
      halo.addColorStop(0.75, hexA(p.color, 0.10));
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.size * 1.45, 0, Math.PI * 2);
      ctx.fill();
      const pg = ctx.createRadialGradient(pos.x - p.size * 0.35, pos.y - p.size * 0.35, p.size * 0.1, pos.x, pos.y, p.size);
      pg.addColorStop(0, p.color);
      pg.addColorStop(1, p.dark);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      // Per-world surface: each kind reads differently at a glance.
      drawPlanetSurface(p, pos);
      // Scan ring while a scan is running.
      if (state.scanning >= 0 && state.planets[state.scanning] === p) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.size + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.scanProgress);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(87, 214, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.size + 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Label + charted mark.
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = p.discovered ? PALETTE.green : '#ffffff';
      ctx.fillText(`${p.discovered ? '✓ ' : ''}${p.name.toUpperCase()}`, pos.x, pos.y - p.size - 8);
      if (!p.discovered) {
        ctx.font = `10px ${FONT}`;
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(p.resource, pos.x, pos.y + p.size + 14);
      }
    }

    // Asteroids.
    for (const a of state.asteroids) {
      const pos = toScreen(state, a.x, a.y);
      if (pos.x < -60 || pos.x > VIEW.width + 60 || pos.y < -60 || pos.y > VIEW.height + 60) continue;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(a.rot);
      ctx.beginPath();
      a.verts.forEach((v, i) => {
        const ang = (i / a.verts.length) * Math.PI * 2;
        const r = a.radius * v;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      });
      ctx.closePath();
      ctx.fillStyle = a.hasOre ? '#8a6f52' : '#5d6472';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (a.hasOre) {
        ctx.fillStyle = '#ffc857';
        ctx.beginPath();
        ctx.arc(a.radius * 0.2, -a.radius * 0.15, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-a.radius * 0.3, a.radius * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Pickups.
    for (const p of state.pickups) {
      const pos = toScreen(state, p.x, p.y);
      const bob = Math.sin(state.time * 5 + p.x) * 2;
      if (p.kind === 'ore') {
        ctx.fillStyle = '#ffc857';
        ctx.save();
        ctx.translate(pos.x, pos.y + bob);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
      } else {
        ctx.fillStyle = '#57d6ff';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y + bob, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#04060f';
        ctx.font = `700 9px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('F', pos.x, pos.y + bob + 3);
      }
    }

    // Lasers.
    ctx.strokeStyle = '#7df9ff';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#57d6ff';
    ctx.shadowBlur = 8;
    for (const l of state.lasers) {
      const a = toScreen(state, l.x, l.y);
      const b = toScreen(state, l.x - l.vx * 0.03, l.y - l.vy * 0.03);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Particles.
    for (const p of state.particles) {
      const pos = toScreen(state, p.x, p.y);
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The golden comet: glowing head, fading tail along its flight path.
    if (state.comet) {
      const c = state.comet;
      const cp = toScreen(state, c.x, c.y);
      const tail = 90;
      const tx = cp.x - Math.sign(c.vx) * tail;
      const ty = cp.y - (c.vy / Math.abs(c.vx)) * tail;
      const cg = ctx.createLinearGradient(cp.x, cp.y, tx, ty);
      cg.addColorStop(0, 'rgba(255, 217, 122, 0.9)');
      cg.addColorStop(1, 'rgba(255, 217, 122, 0)');
      ctx.strokeStyle = cg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      const cglow = ctx.createRadialGradient(cp.x, cp.y, 2, cp.x, cp.y, 26);
      cglow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
      cglow.addColorStop(0.4, 'rgba(255, 200, 90, 0.5)');
      cglow.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = cglow;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd97a';
      ctx.fillText('☄ KOMET EMAS', cp.x, cp.y - 32);
      ctx.textAlign = 'left';
    }

    // Side-mission anomaly: a pulsing violet ring with a kind glyph and label.
    if (state.anomaly) {
      const an = state.anomaly;
      const ap = toScreen(state, an.x, an.y);
      const pulse = 1 + 0.15 * Math.sin(state.time * 3);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 30 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 44 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      const aglow = ctx.createRadialGradient(ap.x, ap.y, 2, ap.x, ap.y, 30);
      aglow.addColorStop(0, 'rgba(216, 180, 254, 0.7)');
      aglow.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = aglow;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9d5ff';
      ctx.font = `700 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(an.kind === 'signal' ? '?' : an.kind === 'debris' ? '◆' : '≋', ap.x, ap.y + 6);
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = '#d8b4fe';
      ctx.fillText(`◈ ${an.name.toUpperCase()}`, ap.x, ap.y - 40);
      ctx.textAlign = 'left';
      // Resolve progress ring for a signal anomaly being scanned.
      if (an.kind === 'signal' && an.progress > 0) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * an.progress);
        ctx.stroke();
      }
    }

    // Pirate drones: small red hunters with a warning ring when they close in.
    if (state.system === 'seruni') {
      for (const d of state.drones) {
        const dp = toScreen(state, d.x, d.y);
        if (dp.x < -60 || dp.x > VIEW.width + 60 || dp.y < -60 || dp.y > VIEW.height + 60) continue;
        if (d.aggro) {
          ctx.strokeStyle = 'rgba(255, 107, 107, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 26 + 3 * Math.sin(state.time * 6), 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ff6b6b';
          ctx.font = `800 14px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('!', dp.x, dp.y - 22);
          ctx.textAlign = 'left';
        }
        ctx.save();
        ctx.translate(dp.x, dp.y);
        ctx.rotate(Math.atan2(state.ship.y - d.y, state.ship.x - d.x));
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // Health pips: three laser hits wreck one.
        for (let h = 0; h < 3; h += 1) {
          ctx.fillStyle = h < d.hp ? '#ff6b6b' : 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          ctx.arc(dp.x - 8 + h * 8, dp.y + 18, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = `700 9px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff9a9a';
        ctx.fillText('BAJAK LAUT', dp.x, dp.y + 30);
        ctx.textAlign = 'left';
      }
    }

    // The Relic Guardian: a big angular sentinel circling Tara, core exposed
    // while it telegraphs its next attack.
    if (state.boss) {
      const b = state.boss;
      const bp = toScreen(state, b.x, b.y);
      // Telegraph: a dashed aim line to the locked shot position.
      if (b.mode === 'telegraph') {
        const ap = toScreen(state, b.aimX, b.aimY);
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.8)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -state.time * 80;
        ctx.beginPath();
        ctx.moveTo(bp.x, bp.y);
        ctx.lineTo(ap.x, ap.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.6)';
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, 18 + 4 * Math.sin(state.time * 8), 0, Math.PI * 2);
        ctx.stroke();
      }
      // Rotating outer ring.
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(state.time * 0.6);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, BOSS.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);
      // Angular body.
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(Math.atan2(state.ship.y - b.y, state.ship.x - b.x));
      const body = ctx.createLinearGradient(-BOSS.radius, 0, BOSS.radius, 0);
      body.addColorStop(0, '#8a6a1a');
      body.addColorStop(0.5, '#ffd166');
      body.addColorStop(1, '#8a6a1a');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(BOSS.radius, 0);
      ctx.lineTo(0, -BOSS.radius * 0.75);
      ctx.lineTo(-BOSS.radius * 0.8, 0);
      ctx.lineTo(0, BOSS.radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 180, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      // Core: dim while armoured, blazing while telegraphing (the weak point).
      const coreGlow = b.vulnerable ? 0.95 : 0.45;
      const core = ctx.createRadialGradient(bp.x, bp.y, 1, bp.x, bp.y, 16);
      core.addColorStop(0, `rgba(255, 240, 200, ${coreGlow})`);
      core.addColorStop(0.5, `rgba(255, 209, 102, ${coreGlow * 0.6})`);
      core.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.vulnerable ? '#fff6d8' : '#ffd166';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, b.vulnerable ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      // Health bar: 9 segments.
      const bw = 72;
      const bx = bp.x - bw / 2;
      const by = bp.y - BOSS.radius - 26;
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      rr(ctx, bx, by, bw, 7, 3.5);
      ctx.fill();
      for (let h = 0; h < BOSS.hp; h += 1) {
        ctx.fillStyle = h < b.hp ? '#ffd166' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(bx + 2 + h * ((bw - 4) / BOSS.hp), by + 1.5, (bw - 4) / BOSS.hp - 2, 4);
      }
      ctx.font = `800 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`👑 PENJAGA RELIK · FASE ${b.phase}`, bp.x, by - 6);
      ctx.textAlign = 'left';
    }
    // Boss bolts: glowing red orbs.
    for (const s of state.bossShots || []) {
      const sp = toScreen(state, s.x, s.y);
      const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, 12);
      sg.addColorStop(0, 'rgba(255, 220, 220, 0.95)');
      sg.addColorStop(0.4, 'rgba(255, 107, 107, 0.6)');
      sg.addColorStop(1, 'rgba(255, 107, 107, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scan beam: a live line from the ship to the world being charted.
    if (state.scanning >= 0) {
      const p = state.planets[state.scanning];
      const pp = toScreen(state, p.x, p.y);
      const ship = state.ship;
      const sp0 = toScreen(state, ship.x, ship.y);
      ctx.save();
      ctx.strokeStyle = 'rgba(87, 214, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#57d6ff';
      ctx.shadowBlur = 10;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -state.time * 60;
      ctx.beginPath();
      ctx.moveTo(sp0.x, sp0.y);
      ctx.lineTo(pp.x, pp.y);
      ctx.stroke();
      ctx.restore();
    }

    // Waypoint marker.
    if (state.waypoint) {
      const w = toScreen(state, state.waypoint.x, state.waypoint.y);
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(w.x, w.y, 12 + 2 * Math.sin(state.time * 4), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(w.x - 18, w.y);
      ctx.lineTo(w.x - 6, w.y);
      ctx.moveTo(w.x + 6, w.y);
      ctx.lineTo(w.x + 18, w.y);
      ctx.moveTo(w.x, w.y - 18);
      ctx.lineTo(w.x, w.y - 6);
      ctx.moveTo(w.x, w.y + 6);
      ctx.lineTo(w.x, w.y + 18);
      ctx.stroke();
    }

    // Engine trail: fading embers behind the ship.
    for (const t of state.trail || []) {
      const tp = toScreen(state, t.x, t.y);
      ctx.globalAlpha = Math.max(0, t.life / t.max) * 0.55;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, 1 + 2.5 * (t.life / t.max), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The ship.
    const ship = state.ship;
    const sp = toScreen(state, ship.x, ship.y);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (ship.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const fl = 12 + 6 * Math.sin(state.time * 30);
      const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
      fg.addColorStop(0, '#ffe08a');
      fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-14 - fl, 0);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dfe8fa';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#57d6ff';
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(87, 214, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -11);
    ctx.lineTo(-14, -7);
    ctx.moveTo(-10, 11);
    ctx.lineTo(-14, 7);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // An edge arrow toward the targeted planet while it is off-screen, with its distance.
  function drawTargetArrow(state) {
    if (state.targetPlanet < 0) return;
    const p = state.planets[state.targetPlanet];
    if (p.discovered) return;
    const pos = toScreen(state, p.x, p.y);
    if (pos.x > 0 && pos.x < PANEL_X && pos.y > HUD_H && pos.y < VIEW.height - 22) return;
    const cx = 490;
    const cy = 240;
    const ang = Math.atan2(pos.y - cy, pos.x - cx);
    const ex = Math.max(24, Math.min(PANEL_X - 24, cx + Math.cos(ang) * 430));
    const ey = Math.max(HUD_H + 24, Math.min(VIEW.height - 46, cy + Math.sin(ang) * 190));
    const d = Math.max(0, Math.round(Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.size));
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${p.name.toUpperCase()} · ${d}`, ex, ey + 22);
    ctx.textAlign = 'left';
  }

  function drawHUD(state, best) {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, HUD_H);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, HUD_H, VIEW.width, 1);
    const ship = state.ship;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText('ASTRA CARTOGRAPHER', 12, HUD_H / 2 + 1);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `10px ${FONT}`;
    ctx.fillText(`SISTEM ${state.systemName || 'SERUNI'}`, 12, HUD_H - 8);

    let x = 210;
    function label(text, w) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText(text, x, 11);
      x += w;
      return x;
    }
    function value(text) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText(text, x, 26);
    }
    // Fuel.
    label('BAHAN BAKAR', 118);
    bar(ctx, x, 15, 84, 9, ship.fuel / ship.fuelMax, ship.fuel <= 25 ? PALETTE.red : PALETTE.accent);
    ctx.fillStyle = ship.fuel <= 25 ? PALETTE.red : PALETTE.text;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`${Math.ceil(ship.fuel)}`, x + 90, 20);
    x += 128;
    // Hull.
    label('LAMBUNG', 92);
    bar(ctx, x, 15, 70, 9, ship.hull / ship.hullMax, ship.hull <= 30 ? PALETTE.red : PALETTE.green);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`${Math.max(0, Math.ceil(ship.hull))}`, x + 76, 20);
    x += 108;
    // Ore.
    label('BIJIH', 64);
    value(`⛏ ${ship.ore}`);
    x += 64;
    // Data.
    label('DATA', 56);
    value(`◈ ${ship.data}`);
    x += 56;
    // Chart progress, across both systems.
    const found = state.planets.filter((p) => p.discovered).length
      + (state.planetsOther || []).filter((p) => p.discovered).length;
    label('PETA', 52);
    value(`${found}/10`);
    x += 56;
    // Time + score.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText(state.speedrun ? 'SPEEDRUN' : 'WAKTU', x, 11);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(fmtTime(state.time), x, 26);
    x += 62;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('SKOR', x, 11);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 14px ${FONT}`;
    const shown = state.over || state.won ? state.score : Math.floor(state.ship.data * 10 + state.ship.ore * 5);
    ctx.fillText(String(shown), x, 26);
    // Owned upgrades: four pips, gold when bought.
    const owned = ['tank', 'shield', 'laser', 'scanner'].filter((id) => state.ship.upgrades[id]).length;
    x += 52;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 10px ${FONT}`;
    ctx.fillText('UPG', x, 11);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = i < owned ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 8 + i * 13, 24, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Difficulty badge.
    const diffLabel = { easy: 'MUDAH', normal: 'NORMAL', hard: 'SULIT' }[state.difficulty] || 'NORMAL';
    ctx.fillStyle = state.difficulty === 'hard' ? PALETTE.red : state.difficulty === 'easy' ? PALETTE.green : PALETTE.muted;
    ctx.font = `800 10px ${FONT}`;
    ctx.fillText(diffLabel, x + 62, 20);
    void best;
  }

  function drawPanel(state, ui = {}) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(PANEL_X, HUD_H + 1, VIEW.width - PANEL_X, VIEW.height - HUD_H - 1);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(PANEL_X, HUD_H + 1, 1, VIEW.height - HUD_H - 1);
    const px = PANEL_X + 12;
    const pw = VIEW.width - PANEL_X - 24;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Objective.
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(ui.daily ? '✦ TANTANGAN HARIAN' : '✦ MISI', px, HUD_H + 20);
    const found = state.planets.filter((p) => p.discovered).length
      + (state.planetsOther || []).filter((p) => p.discovered).length;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `12px ${FONT}`;
    const objective = state.won
      ? 'Peta bintang lengkap!'
      : ui.daily
        ? `Tantangan harian — ${found}/${ui.daily.planets} dunia · ${state.ship.ore}/${ui.daily.ore} bijih.`
        : found === 0
          ? 'Terbang ke planet, tekan E untuk memindai.'
          : `Petakan ${10 - found} dunia lagi untuk melengkapi peta.`;
    wrapText(objective, px, HUD_H + 38, pw, 15);
    let y = HUD_H + 62;
    // Target info.
    if (state.targetPlanet >= 0 && !state.planets[state.targetPlanet].discovered) {
      const p = state.planets[state.targetPlanet];
      const d = Math.max(0, Math.round(Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.size));
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText('◎ TARGET', px, y);
      y += 16;
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(`${p.name} — ${p.resource}`, px, y);
      y += 16;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(`Jarak ${d} · dalam jangkauan: ${d < SHIP.scanRange ? 'YA — tekan E' : 'mendekat…'}`, px, y);
      y += 8;
    }
    if (state.scanning >= 0) {
      y += 14;
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText('MEMINDAI…', px, y);
      y += 8;
      bar(ctx, px, y, pw, 8, state.planets[state.scanning].scanProgress, PALETTE.accent);
      y += 14;
    }

    // Active anomaly side mission.
    if (state.anomaly && !state.won && !state.over) {
      const an = state.anomaly;
      const ad = Math.max(0, Math.round(Math.hypot(state.ship.x - an.x, state.ship.y - an.y)));
      y += 12;
      ctx.fillStyle = '#c084fc';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText('◈ ANOMALI', px, y);
      y += 16;
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`${an.name} — jarak ${ad}`, px, y);
      y += 15;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      const hintLines = wrapText(an.hint, px, y, pw, 13, 2);
      y += hintLines * 13;
      if (an.kind === 'signal' && an.progress > 0) {
        y += 4;
        bar(ctx, px, y, pw, 8, an.progress, '#c084fc');
        y += 8;
      }
      y += 4;
    }

    // Active chained arc: which step of the three is running.
    if (state.chainActive && state.anomaly && state.anomaly.chain) {
      y += 12;
      ctx.fillStyle = '#ffd97a';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`⛓ RANTAI ${state.anomaly.chainStep + 1}/3`, px, y);
      y += 15;
      ctx.fillStyle = PALETTE.text;
      ctx.font = `11px ${FONT}`;
      const cl = wrapText(`Langkah ${state.anomaly.chainStep + 1} dari 3 — selesaikan untuk bonus akhir.`, px, y, pw, 13, 2);
      y += cl * 13;
      y += 4;
    }

    // Warp gate hint once Seruni is fully charted.
    if (state.system === 'seruni' && state.planets.every((p) => p.discovered) && !state.won) {
      y += 12;
      ctx.fillStyle = '#57d6ff';
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText('✦ GERBANG WARP', px, y);
      y += 15;
      ctx.fillStyle = PALETTE.text;
      ctx.font = `11px ${FONT}`;
      const gl = wrapText('Seruni lengkap! Terbang ke gerbang di timur laut untuk ke Sistem Kala.', px, y, pw, 13, 2);
      y += gl * 13;
      y += 4;
    }

    // Station workshop: spend ore on upgrades while docked (keys 1-4).
    if (state.docked && !state.won && !state.over) {
      y += 12;
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText('⚙ BENGKEL STASIUN — tekan 1-4', px, y);
      y += 6;
      ctx.fillStyle = PALETTE.panelEdge;
      ctx.fillRect(px, y, pw, 1);
      y += 15;
      ctx.font = `11px ${FONT}`;
      for (const u of UPGRADES) {
        const owned = state.ship.upgrades[u.id];
        const afford = state.ship.ore >= u.cost;
        ctx.fillStyle = owned ? PALETTE.green : afford ? PALETTE.text : PALETTE.muted;
        ctx.fillText(`[${u.key}] ${u.name} — ${owned ? '✓ TERPASANG' : `${u.cost} bijih`}`, px, y);
        y += 15;
      }
      y += 2;
    }

    // Discovery log.
    y += 12;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText('▤ LOG PENEMUAN', px, y);
    y += 6;
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(px, y, pw, 1);
    y += 16;
    const entries = state.log.slice(-6);
    ctx.font = `11px ${FONT}`;
    for (const e of entries) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(fmtTime(e.t), px, y);
      ctx.fillStyle = PALETTE.log;
      const lines = wrapText(e.text, px + 34, y, pw - 34, 13, 2);
      y += 4 + lines * 13;
      if (y > VIEW.height - 178) break;
    }

    // Minimap.
    const my = VIEW.height - 158;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText('⌖ PETA SISTEM', px, my);
    const mw = pw;
    const mh = 118;
    const mx = px;
    const myy = my + 8;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, mx, myy, mw, mh, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = '#ffc857';
    ctx.beginPath();
    ctx.arc(mx + SUN.x * sx, myy + SUN.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const p of state.planets) {
      ctx.fillStyle = p.discovered ? PALETTE.green : '#8b93a3';
      ctx.beginPath();
      ctx.arc(mx + p.x * sx, myy + p.y * sy, p.discovered ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.system === 'seruni') {
      ctx.fillStyle = '#57d6ff';
      ctx.fillRect(mx + state.station.x * sx - 2, myy + state.station.y * sy - 2, 4, 4);
    }
    // Warp gate marker on the minimap.
    ctx.strokeStyle = '#57d6ff';
    ctx.beginPath();
    ctx.arc(mx + state.gate.x * sx, myy + state.gate.y * sy, 4, 0, Math.PI * 2);
    ctx.stroke();
    if (state.anomaly) {
      ctx.fillStyle = '#c084fc';
      ctx.save();
      ctx.translate(mx + state.anomaly.x * sx, myy + state.anomaly.y * sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, myy + state.ship.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, myy + state.ship.y * sy, 6, 0, Math.PI * 2);
    ctx.stroke();
    // Camera frame on the minimap.
    ctx.strokeStyle = 'rgba(87, 214, 255, 0.5)';
    ctx.strokeRect(mx + state.camera.x * sx, myy + state.camera.y * sy, 980 * sx, VIEW.height * sy);
  }

  // Wrap `text` into at most `maxLines` lines; returns how many lines were drawn.
  function wrapText(text, x, y, maxW, lh, maxLines = 99) {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    let lines = 1;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = w;
        yy += lh;
        lines += 1;
        if (lines >= maxLines) {
          // Last line: ellipsize what is left.
          let tail = line;
          while (tail.length > 1 && ctx.measureText(`${tail}…`).width > maxW) tail = tail.slice(0, -1);
          ctx.fillText(`${tail}…`, x, yy);
          return lines;
        }
      } else line = test;
    }
    ctx.fillText(line, x, yy);
    return lines;
  }

  function drawHint(state) {
    ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
    ctx.fillRect(0, VIEW.height - 22, PANEL_X, 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD / Panah — terbang   ·   Klik — autopilot ke titik   ·   E — pindai planet   ·   Spasi / tahan klik — laser tambang   ·   1–4 — upgrade di stasiun   ·   P — jeda   ·   M — suara', 12, VIEW.height - 11);
    ctx.textBaseline = 'alphabetic';
    if (state.ship.fuel <= 25 && !state.over && !state.won) {
      ctx.fillStyle = PALETTE.red;
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('⚠ BAHAN BAKAR MENIPIS — MERAPAT KE STASIUN SURYA', 490, HUD_H + 22);
      ctx.textAlign = 'left';
    }
  }

  // First-run guide: a centred panel over the play screen, dismissed with Space / click.
  function drawGuide() {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const bw = 680;
    const bh = 340;
    const bx = (VIEW.width - bw) / 2;
    const by = 64;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('✦ PANDUAN AWAL — SS LONTARA', VIEW.width / 2, by + 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `14px ${FONT}`;
    const lines = [
      'Tujuan: petakan kesepuluh dunia Seruni dan Kala sebelum bahan bakar habis.',
      'WASD / Panah — terbang  ·  Klik — autopilot ke titik / target planet',
      'E — pindai planet (tahan diam, kecepatan rendah)  ·  Spasi — laser tambang',
      'Merapat ke Stasiun Surya untuk isi bahan bakar dan beli upgrade (tombol 1–4).',
      'Tangkap Komet Emas (+data, +bijih) dan selesaikan anomali untuk bonus.',
      'Gerbang Warp di timur laut membuka Sistem Kala — tiga dunia baru.',
      'Drone bajak laut menjaga Bima dan Mahesa — 3 tembakan laser menghancurkannya.',
      'Kemajuan tersimpan otomatis; tekan C di layar judul untuk melanjutkan.',
      'P — jeda  ·  M — suara (termasuk musik latar).',
    ];
    let y = by + 74;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 26;
    }
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText('— TEKAN SPASI / KLIK UNTUK MULAI —', VIEW.width / 2, by + bh - 28);
    ctx.textAlign = 'left';
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(title, VIEW.width / 2, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    let y = 206;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 24;
    }
  }

  // The codex: unlocked lore entries in two columns, locked ones as "???".
  function drawCodex(state) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const bw = 900;
    const bh = 440;
    const bx = (VIEW.width - bw) / 2;
    const by = 20;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('📖 CODEX — CATATAN PENJELAJAH', VIEW.width / 2, by + 36);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    const unlocked = CODEX.filter((e) => state.codex && state.codex[e.id]).length;
    ctx.fillText(`${unlocked}/${CODEX.length} entri ditemukan — petakan dunia, tangkap komet, dan kalahkan Penjaga Relik untuk melengkapinya.`, VIEW.width / 2, by + 58);
    ctx.textAlign = 'left';
    const colW = (bw - 72) / 2;
    const leftX = bx + 24;
    const rightX = bx + 24 + colW + 24;
    CODEX.forEach((entry, i) => {
      const col = i < 7 ? 0 : 1;
      const row = i < 7 ? i : i - 7;
      const x = col === 0 ? leftX : rightX;
      const y = by + 82 + row * 46;
      const isOpen = state.codex && state.codex[entry.id];
      ctx.fillStyle = isOpen ? PALETTE.gold : PALETTE.muted;
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(isOpen ? entry.title : '??? — belum ditemukan', x, y);
      ctx.fillStyle = isOpen ? PALETTE.log : 'rgba(147, 163, 196, 0.6)';
      ctx.font = `11px ${FONT}`;
      wrapText(isOpen ? entry.text : 'Teruslah menjelajah — entri ini menanti ditemukan.', x, y + 15, colW, 13, 2);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 14px ${FONT}`;
    ctx.fillText('— K / ESC / KLIK UNTUK MENUTUP —', VIEW.width / 2, by + bh - 16);
    ctx.textAlign = 'left';
  }

  function draw(screen, state, best, ui = {}) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawBackground(state);
    if (ui.codexOpen) {
      // The codex reads over the world behind it, from the title or play screen.
      drawWorld(state);
      drawCodex(state);
      return;
    }
    if (screen === SCREEN_TITLE) {
      drawWorld(state);
      // Dim the world a touch so the title reads.
      ctx.fillStyle = 'rgba(3, 5, 14, 0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `800 52px ${FONT}`;
      ctx.fillText('ASTRA', VIEW.width / 2, 118);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('CARTOGRAPHER', VIEW.width / 2, 168);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `600 16px ${FONT}`;
      ctx.fillText('Petakan kesepuluh dunia Seruni dan Kala — sebelum bahan bakarmu habis.', VIEW.width / 2, 200);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `14px ${FONT}`;
      ctx.fillText('WASD / Panah — terbang      Klik — autopilot      E — pindai planet      Spasi — laser tambang', VIEW.width / 2, 246);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText('Tambang asteroid untuk bijih. Merapat ke Stasiun Surya untuk mengisi bahan bakar.', VIEW.width / 2, 268);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 14px ${FONT}`;
      ctx.fillText('✦ Baru: Tantangan Harian [T] — satu misi baru setiap hari, target dan skor terbaiknya tersimpan!', VIEW.width / 2, 292);
      // Difficulty picker: keys 1-3, the saved choice highlighted.
      const diffId = ui.difficulty || 'normal';
      ctx.font = `700 14px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      const diffLabel = 'KESULITAN: ';
      const diffW = ctx.measureText(diffLabel).width;
      let dx = VIEW.width / 2 - 190;
      ctx.fillText(diffLabel, dx, 322);
      dx += diffW + 6;
      DIFFICULTY_ORDER.forEach((id, i) => {
        const label = `[${i + 1}] ${id === 'easy' ? 'MUDAH' : id === 'hard' ? 'SULIT' : 'NORMAL'}`;
        const w = ctx.measureText(label).width;
        ctx.fillStyle = id === diffId ? PALETTE.gold : PALETTE.muted;
        ctx.fillText(label, dx, 322);
        dx += w + 24;
      });
      const srLabel = `[R] SPEEDRUN: ${ui.speedrun ? 'ON' : 'OFF'}`;
      ctx.fillStyle = ui.speedrun ? PALETTE.gold : PALETTE.muted;
      ctx.fillText(srLabel, dx + 8, 322);
      // Continue button, when a checkpoint exists.
      const save = ui.save || null;
      const launchY = save ? 404 : 372;
      if (save) {
        ctx.fillStyle = 'rgba(87, 214, 255, 0.12)';
        rr(ctx, TITLE_CONTINUE.x, TITLE_CONTINUE.y, TITLE_CONTINUE.w, TITLE_CONTINUE.h, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `700 14px ${FONT}`;
        const found = (save.seruni || []).filter(Boolean).length + (save.kala || []).filter(Boolean).length;
        ctx.fillText(`▶ LANJUTKAN [C] — ${found}/10 dunia · Sistem ${save.system === 'kala' ? 'KALA' : 'SERUNI'}`, VIEW.width / 2, TITLE_CONTINUE.y + 22);
      }
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText('— TEKAN SPASI / KLIK UNTUK MELUNCUR —', VIEW.width / 2, launchY);
      if (best > 0) {
        ctx.fillStyle = PALETTE.gold;
        ctx.font = `700 14px ${FONT}`;
        ctx.fillText(`Skor terbaik: ${best}`, VIEW.width / 2, launchY + 28);
      }
      if (ui.today) {
        const bestTxt = ui.todayBest > 0 ? `terbaik ${ui.todayBest}` : 'belum ada skor hari ini';
        const streakTxt = ui.todayStreak > 0 ? ` · streak ${ui.todayStreak} hari` : '';
        ctx.fillStyle = PALETTE.gold;
        ctx.font = `700 13px ${FONT}`;
        ctx.fillText(`[T] TANTANGAN HARIAN — ${ui.today.label}: ${ui.today.planets} dunia, ${ui.today.ore} bijih · ${bestTxt}${streakTxt} · hari baru ${ui.dailyClock || ''}`, VIEW.width / 2, 460);
      }
      ctx.textAlign = 'left';
      return;
    }
    drawWorld(state);
    drawTargetArrow(state);
    drawHUD(state, best);
    drawPanel(state, ui);
    drawHint(state);
    if (screen === SCREEN_PLAY && state.guide) drawGuide();
    if (screen === SCREEN_PAUSED) {
      overlay('JEDA', ['Permainan dijeda.', 'Tekan P atau Spasi untuk melanjutkan.'], PALETTE.accent);
    } else if (screen === SCREEN_OVER) {
      const cause = state.cause === 'fuel'
        ? 'Bahan bakar habis — kapal terdampar di kehampaan.'
        : state.cause === 'sun'
          ? 'Kapal terbakar oleh korona Seruni.'
          : state.cause === 'drone'
            ? 'Kapal ditembak jatuh oleh bajak laut.'
            : state.cause === 'boss'
              ? 'Kapal dihancurkan oleh Penjaga Relik.'
              : 'Lambung hancur — kapal karam di sabuk asteroid.';
      const charted = state.planets.filter((p) => p.discovered).length
        + (state.planetsOther || []).filter((p) => p.discovered).length;
      const overLines = [cause, `Dunia terpetakan: ${charted}/10   ·   Skor: ${state.score}   ·   Terbaik: ${best}`];
      if (ui.daily) overLines.push(`Tantangan harian: ${charted}/${ui.daily.planets} dunia · ${state.ship.ore}/${ui.daily.ore} bijih — target belum tercapai.`);
      overLines.push('Tekan Spasi / klik untuk mencoba lagi.');
      overlay('MISI GAGAL', overLines, PALETTE.red);
    } else if (screen === SCREEN_WIN) {
      const lines = [
        ui.daily
          ? `Tantangan harian ${ui.daily.label} selesai — target tercapai!`
          : 'Kesepuluh dunia Seruni dan Kala terpetakan. Kamu Kartografer Bintang sejati.',
        `Skor: ${state.score}   ·   Bijih: ${state.ship.ore}   ·   Waktu: ${fmtTime(state.time)}   ·   Terbaik: ${best}`,
      ];
      if (ui.daily) {
        lines.push(`Bonus harian +${ui.daily.bonus} skor · terbaik hari ini: ${ui.dailyBest} · streak ${ui.todayStreak} hari.`);
      }
      if (state.bossDefeated) {
        lines.push('👑 Penjaga Relik tumbang — cincin Kala menyerahkan rahasia terakhirnya. Inilah akhir yang sejati.');
      }
      if (state.speedrun) {
        const par = SPEEDRUN.parTotal;
        const under = state.time <= par;
        const delta = fmtTime(Math.abs(Math.floor(state.time) - par));
        lines.push(`SPEEDRUN: ${fmtTime(state.time)} vs par ${fmtTime(par)} — ${under ? `di bawah par ${delta}!` : `di atas par ${delta}.`}`);
        if (state.seruniTime !== null) lines.push(`Parsial Seruni: ${fmtTime(state.seruniTime)} vs par ${fmtTime(SPEEDRUN.parSeruni)}`);
        if (ui.bestSpeedrun != null) lines.push(`Waktu speedrun terbaik (${state.difficulty}): ${fmtTime(ui.bestSpeedrun)}`);
      }
      lines.push('Tekan Spasi / klik untuk menjelajah lagi.');
      overlay(ui.daily ? 'TANTANGAN HARIAN SELESAI!' : 'PETA BINTANG LENGKAP!', lines, PALETTE.gold);
    }
    // Warp transition flash: a white-cyan radial bloom that fades after the gate.
    if (state.warpFlash > 0) {
      const a = Math.min(0.45, state.warpFlash * 0.6);
      const flash = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 40, VIEW.width / 2, VIEW.height / 2, 760);
      flash.addColorStop(0, `rgba(255, 255, 255, ${a})`);
      flash.addColorStop(0.5, `rgba(87, 214, 255, ${a * 0.6})`);
      flash.addColorStop(1, 'rgba(87, 214, 255, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    ctx.textAlign = 'left';
  }

  return { draw };
}
